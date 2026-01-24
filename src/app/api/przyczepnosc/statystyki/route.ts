import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// GET - pobierz statystyki przyczepności
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const szablonId = searchParams.get('szablonId');
    const kwartal = searchParams.get('kwartal');
    const rok = searchParams.get('rok');
    const dataOd = searchParams.get('dataOd');
    const dataDo = searchParams.get('dataDo');

    const whereTest: Record<string, unknown> = {
      status: 'zakonczony'
    };
    
    if (szablonId) whereTest.szablonId = szablonId;
    if (kwartal) whereTest.kwartal = parseInt(kwartal);
    if (rok) whereTest.rok = parseInt(rok);
    
    if (dataOd || dataDo) {
      whereTest.dataTestu = {};
      if (dataOd) (whereTest.dataTestu as Record<string, Date>).gte = new Date(dataOd);
      if (dataDo) (whereTest.dataTestu as Record<string, Date>).lte = new Date(dataDo);
    }

    // Pobierz wszystkie testy
    const testy = await prisma.testPrzyczepnosci.findMany({
      where: whereTest,
      include: {
        szablon: {
          select: {
            id: true,
            nazwa: true,
            sapNumer: true,
            material: true,
            tolerancjaGraniczna: true,
            tolerancjaOstrzegawcza: true
          }
        },
        wyniki: true
      }
    });

    // Oblicz statystyki ogólne
    const wszystkieWyniki = testy.flatMap(t => t.wyniki);
    const wszystkieWartosci = wszystkieWyniki.map(w => w.wartosc);

    const statystykiOgolne = {
      liczbaTestow: testy.length,
      liczbaWynikow: wszystkieWyniki.length,
      srednia: wszystkieWartosci.length > 0 
        ? wszystkieWartosci.reduce((a, b) => a + b, 0) / wszystkieWartosci.length 
        : 0,
      minimum: wszystkieWartosci.length > 0 ? Math.min(...wszystkieWartosci) : 0,
      maksimum: wszystkieWartosci.length > 0 ? Math.max(...wszystkieWartosci) : 0,
      odchylenieStandardowe: obliczOdchylenieStandardowe(wszystkieWartosci),
      liczbaOK: wszystkieWyniki.filter(w => w.status === 'OK').length,
      liczbaOstrzezen: wszystkieWyniki.filter(w => w.status === 'OSTRZEZENIE').length,
      liczbaNOK: wszystkieWyniki.filter(w => w.status === 'NOK').length
    };

    // Statystyki per szablon
    const szablony = await prisma.szablonCzesciPrzyczepnosc.findMany({
      where: { aktywny: true },
      include: {
        testyPrzyczepnosci: {
          where: whereTest,
          include: {
            wyniki: true
          }
        }
      }
    });

    const statystykiPerSzablon = szablony.map(szablon => {
      const wynikiSzablonu = szablon.testyPrzyczepnosci.flatMap(t => t.wyniki);
      const wartosciSzablonu = wynikiSzablonu.map(w => w.wartosc);

      return {
        szablonId: szablon.id,
        nazwa: szablon.nazwa,
        sapNumer: szablon.sapNumer,
        material: szablon.material,
        tolerancjaGraniczna: szablon.tolerancjaGraniczna,
        tolerancjaOstrzegawcza: szablon.tolerancjaOstrzegawcza,
        liczbaTestow: szablon.testyPrzyczepnosci.length,
        liczbaWynikow: wynikiSzablonu.length,
        srednia: wartosciSzablonu.length > 0 
          ? wartosciSzablonu.reduce((a, b) => a + b, 0) / wartosciSzablonu.length 
          : null,
        minimum: wartosciSzablonu.length > 0 ? Math.min(...wartosciSzablonu) : null,
        maksimum: wartosciSzablonu.length > 0 ? Math.max(...wartosciSzablonu) : null,
        odchylenieStandardowe: obliczOdchylenieStandardowe(wartosciSzablonu),
        liczbaOK: wynikiSzablonu.filter(w => w.status === 'OK').length,
        liczbaOstrzezen: wynikiSzablonu.filter(w => w.status === 'OSTRZEZENIE').length,
        liczbaNOK: wynikiSzablonu.filter(w => w.status === 'NOK').length,
        // Cp i Cpk (wskaźniki zdolności procesu)
        cp: obliczCp(wartosciSzablonu, szablon.tolerancjaGraniczna, szablon.tolerancjaOstrzegawcza * 1.5),
        cpk: obliczCpk(wartosciSzablonu, szablon.tolerancjaGraniczna, szablon.tolerancjaOstrzegawcza * 1.5)
      };
    });

    // Trend czasowy (ostatnie 12 miesięcy)
    const terazMiesiac = new Date().getMonth();
    const terazRok = new Date().getFullYear();
    const trendCzasowy = [];

    for (let i = 11; i >= 0; i--) {
      let miesiac = terazMiesiac - i;
      let rokTrend = terazRok;
      if (miesiac < 0) {
        miesiac += 12;
        rokTrend -= 1;
      }

      const dataOdTrend = new Date(rokTrend, miesiac, 1);
      const dataDoTrend = new Date(rokTrend, miesiac + 1, 0);

      const testyMiesiaca = testy.filter(t => {
        const dataTestu = new Date(t.dataTestu);
        return dataTestu >= dataOdTrend && dataTestu <= dataDoTrend;
      });

      const wynikiMiesiaca = testyMiesiaca.flatMap(t => t.wyniki);
      const wartosciMiesiaca = wynikiMiesiaca.map(w => w.wartosc);

      trendCzasowy.push({
        miesiac: miesiac + 1,
        rok: rokTrend,
        etykieta: `${miesiac + 1}/${rokTrend}`,
        liczbaTestow: testyMiesiaca.length,
        srednia: wartosciMiesiaca.length > 0 
          ? wartosciMiesiaca.reduce((a, b) => a + b, 0) / wartosciMiesiaca.length 
          : null,
        liczbaOK: wynikiMiesiaca.filter(w => w.status === 'OK').length,
        liczbaOstrzezen: wynikiMiesiaca.filter(w => w.status === 'OSTRZEZENIE').length,
        liczbaNOK: wynikiMiesiaca.filter(w => w.status === 'NOK').length
      });
    }

    return NextResponse.json({
      statystykiOgolne,
      statystykiPerSzablon,
      trendCzasowy
    });
  } catch (error) {
    console.error('Błąd pobierania statystyk:', error);
    return NextResponse.json(
      { error: 'Wystąpił błąd podczas pobierania statystyk' },
      { status: 500 }
    );
  }
}

// Funkcje pomocnicze do obliczeń statystycznych
function obliczOdchylenieStandardowe(wartosci: number[]): number | null {
  if (wartosci.length < 2) return null;
  
  const srednia = wartosci.reduce((a, b) => a + b, 0) / wartosci.length;
  const sumKwadratow = wartosci.reduce((sum, val) => sum + Math.pow(val - srednia, 2), 0);
  return Math.sqrt(sumKwadratow / (wartosci.length - 1));
}

function obliczCp(wartosci: number[], dolnaGranica: number, gornaGranica: number): number | null {
  if (wartosci.length < 2) return null;
  
  const sigma = obliczOdchylenieStandardowe(wartosci);
  if (!sigma || sigma === 0) return null;
  
  return (gornaGranica - dolnaGranica) / (6 * sigma);
}

function obliczCpk(wartosci: number[], dolnaGranica: number, gornaGranica: number): number | null {
  if (wartosci.length < 2) return null;
  
  const srednia = wartosci.reduce((a, b) => a + b, 0) / wartosci.length;
  const sigma = obliczOdchylenieStandardowe(wartosci);
  if (!sigma || sigma === 0) return null;
  
  const cpupper = (gornaGranica - srednia) / (3 * sigma);
  const cplower = (srednia - dolnaGranica) / (3 * sigma);
  
  return Math.min(cpupper, cplower);
}
