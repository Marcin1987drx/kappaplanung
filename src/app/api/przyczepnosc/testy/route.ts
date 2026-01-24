import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// GET - pobierz wszystkie testy
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const szablonId = searchParams.get('szablonId');
    const status = searchParams.get('status');
    const kwartal = searchParams.get('kwartal');
    const rok = searchParams.get('rok');
    const dataOd = searchParams.get('dataOd');
    const dataDo = searchParams.get('dataDo');

    const where: Record<string, unknown> = {};
    
    if (szablonId) where.szablonId = szablonId;
    if (status) where.status = status;
    if (kwartal) where.kwartal = parseInt(kwartal);
    if (rok) where.rok = parseInt(rok);
    
    if (dataOd || dataDo) {
      where.dataTestu = {};
      if (dataOd) (where.dataTestu as Record<string, Date>).gte = new Date(dataOd);
      if (dataDo) (where.dataTestu as Record<string, Date>).lte = new Date(dataDo);
    }

    const testy = await prisma.testPrzyczepnosci.findMany({
      where,
      include: {
        szablon: {
          select: {
            id: true,
            nazwa: true,
            sapNumer: true,
            material: true,
            strona: true,
            tolerancjaGraniczna: true,
            tolerancjaOstrzegawcza: true,
            jednostka: true
          }
        },
        wyniki: {
          include: {
            punkt: {
              select: {
                id: true,
                nazwa: true,
                kolejnosc: true
              }
            }
          },
          orderBy: {
            punkt: { kolejnosc: 'asc' }
          }
        }
      },
      orderBy: { dataTestu: 'desc' }
    });

    return NextResponse.json(testy);
  } catch (error) {
    console.error('Błąd pobierania testów:', error);
    return NextResponse.json(
      { error: 'Wystąpił błąd podczas pobierania testów' },
      { status: 500 }
    );
  }
}

// POST - utwórz nowy test
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      szablonId,
      wykonawcaId,
      dataTestu,
      kwartal,
      rok,
      numerPartii,
      komentarz,
      wyniki
    } = body;

    if (!szablonId) {
      return NextResponse.json(
        { error: 'ID szablonu jest wymagane' },
        { status: 400 }
      );
    }

    // Pobierz szablon z tolerancjami
    const szablon = await prisma.szablonCzesciPrzyczepnosc.findUnique({
      where: { id: szablonId },
      include: {
        punktyPomiarowe: true
      }
    });

    if (!szablon) {
      return NextResponse.json(
        { error: 'Szablon nie został znaleziony' },
        { status: 404 }
      );
    }

    // Oblicz status dla każdego wyniku
    const wynikiZeStatusem = wyniki?.map((w: { punktId: string; wartosc: number; komentarz?: string; dodatkowy?: boolean }) => {
      let status: 'OK' | 'OSTRZEZENIE' | 'NOK' = 'OK';
      if (w.wartosc < szablon.tolerancjaGraniczna) {
        status = 'NOK';
      } else if (w.wartosc < szablon.tolerancjaOstrzegawcza) {
        status = 'OSTRZEZENIE';
      }
      return {
        punktId: w.punktId,
        wartosc: w.wartosc,
        status,
        komentarz: w.komentarz,
        dodatkowy: w.dodatkowy || false
      };
    }) || [];

    // Oblicz statystyki
    const wartosci = wynikiZeStatusem.map((w: { wartosc: number }) => w.wartosc);
    const srednia = wartosci.length > 0 ? wartosci.reduce((a: number, b: number) => a + b, 0) / wartosci.length : null;
    const minimum = wartosci.length > 0 ? Math.min(...wartosci) : null;
    const maksimum = wartosci.length > 0 ? Math.max(...wartosci) : null;

    // Określ wynik ogólny
    let wynikOgolny: 'OK' | 'OSTRZEZENIE' | 'NOK' = 'OK';
    if (wynikiZeStatusem.some((w: { status: string }) => w.status === 'NOK')) {
      wynikOgolny = 'NOK';
    } else if (wynikiZeStatusem.some((w: { status: string }) => w.status === 'OSTRZEZENIE')) {
      wynikOgolny = 'OSTRZEZENIE';
    }

    const test = await prisma.testPrzyczepnosci.create({
      data: {
        szablonId,
        wykonawcaId,
        dataTestu: dataTestu ? new Date(dataTestu) : new Date(),
        status: wyniki?.length > 0 ? 'zakonczony' : 'zaplanowany',
        kwartal: kwartal || Math.ceil((new Date().getMonth() + 1) / 3),
        rok: rok || new Date().getFullYear(),
        numerPartii,
        komentarz,
        wynikOgolny: wyniki?.length > 0 ? wynikOgolny : null,
        srednia,
        minimum,
        maksimum,
        wyniki: wynikiZeStatusem.length > 0 ? {
          create: wynikiZeStatusem
        } : undefined
      },
      include: {
        szablon: true,
        wyniki: {
          include: {
            punkt: true
          }
        }
      }
    });

    return NextResponse.json(test, { status: 201 });
  } catch (error) {
    console.error('Błąd tworzenia testu:', error);
    return NextResponse.json(
      { error: 'Wystąpił błąd podczas tworzenia testu' },
      { status: 500 }
    );
  }
}
