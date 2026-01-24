import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { auth } from '@/lib/auth';

// Mapowanie poziomów na numery
const poziomDoNumeru: { [key: string]: number } = {
  'stazysta': 1,
  'junior': 2,
  'regular': 3,
  'senior': 4,
  'expert': 5,
  'master': 6,
};

// Prosty cache w pamięci dla często używanych danych
const cache = new Map<string, { data: any; timestamp: number }>();
const CACHE_TTL = 30000; // 30 sekund

function getCached<T>(key: string): T | null {
  const cached = cache.get(key);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return cached.data as T;
  }
  return null;
}

function setCache(key: string, data: any): void {
  cache.set(key, { data, timestamp: Date.now() });
}

// GET - pobierz dane dashboardu dla zalogowanego użytkownika
export async function GET(request: NextRequest) {
  const startTime = Date.now();
  
  try {
    const session = await auth();
    
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Nie zalogowany' }, { status: 401 });
    }

    // Pobierz konto z uzytkownikiem w jednym zapytaniu (już jest w sesji!)
    const uzytkownikId = (session.user as any).uzytkownikId;
    const kontoId = (session.user as any).id;
    
    if (!uzytkownikId) {
      // Fallback - znajdź konto jeśli nie ma w sesji
      const konto = await prisma.konto.findUnique({
        where: { email: session.user.email },
        select: { uzytkownikId: true, rola: true }
      });
      
      if (!konto?.uzytkownikId) {
        return NextResponse.json({ error: 'Nie znaleziono profilu użytkownika' }, { status: 404 });
      }
    }

    const userId = uzytkownikId || '';
    if (!userId) {
      return NextResponse.json({ error: 'Brak ID użytkownika' }, { status: 400 });
    }

    // Aktualny tydzień - oblicz raz
    const now = new Date();
    const startOfYear = new Date(now.getFullYear(), 0, 1);
    const days = Math.floor((now.getTime() - startOfYear.getTime()) / (24 * 60 * 60 * 1000));
    const aktualnyKW = Math.ceil((days + startOfYear.getDay() + 1) / 7);
    const aktualnyRok = now.getFullYear();
    const dzisiajStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const dzisiajKoniec = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);

    // ZOPTYMALIZOWANE: Połączone zapytania - mniej wywołań do bazy
    const [
      uzytkownikWithStats,
      przypisaniaTygodnie,
      aktywneDane,
    ] = await Promise.all([
      // 1. Użytkownik + statystyki + odznaki w jednym
      prisma.uzytkownik.findUnique({
        where: { id: userId },
        include: {
          kwalifikacje: true,
          statystyki: true,
          przyznaneOdznaki: {
            include: { odznaka: true },
            orderBy: { dataZdobycia: 'desc' },
            take: 10
          },
          kudosOtrzymane: {
            include: {
              odUzytkownika: {
                select: { id: true, imie: true, nazwisko: true, kolor: true }
              }
            },
            orderBy: { createdAt: 'desc' },
            take: 5
          },
        }
      }),

      // 2. Przypisania - oba tygodnie w jednym zapytaniu
      prisma.przypisanie.findMany({
        where: {
          uzytkownikId: userId,
          rok: aktualnyRok,
          tydzien: { in: [aktualnyKW, aktualnyKW + 1] }
        },
        include: {
          projekt: { select: { id: true, nazwa: true, klient: true } }
        }
      }),

      // 3. Obecność + ogłoszenia + alerty - dane "aktywne"
      Promise.all([
        (prisma as any).wpisObecnosci.findFirst({
          where: {
            uzytkownikId: userId,
            data: { gte: dzisiajStart, lt: dzisiajKoniec }
          },
          include: { projekt: { select: { id: true, nazwa: true } } }
        }),
        
        // Ogłoszenia - cache'owane (te same dla wszystkich)
        (async () => {
          const cached = getCached<any[]>('ogloszenia');
          if (cached) return cached;
          
          const data = await (prisma as any).ogloszenie.findMany({
            orderBy: [{ przypiete: 'desc' }, { createdAt: 'desc' }],
            include: { autor: { select: { id: true, imie: true, nazwisko: true, kolor: true } } },
            take: 5
          });
          setCache('ogloszenia', data);
          return data;
        })(),
        
        // Alerty - cache'owane
        (async () => {
          const cached = getCached<any[]>('alerty');
          if (cached) return cached;
          
          const data = await prisma.alertSystemowy.findMany({
            where: {
              aktywny: true,
              dataOd: { lte: now },
              OR: [{ dataDo: null }, { dataDo: { gte: now } }]
            },
            orderBy: [{ przypiety: 'desc' }, { createdAt: 'desc' }],
            take: 5
          });
          setCache('alerty', data);
          return data;
        })(),
        
        // Wszystkie odznaki - cache'owane
        (async () => {
          const cached = getCached<any[]>('odznaki');
          if (cached) return cached;
          
          const data = await (prisma as any).odznaka.findMany();
          setCache('odznaki', data);
          return data;
        })(),
      ]),
    ]);

    // Rozdziel dane
    const [wpisObecnosciDzis, ogloszenia, alertyAktywne, wszystkieOdznaki] = aktywneDane;
    const uzytkownik = uzytkownikWithStats;
    const statystyki = uzytkownikWithStats?.statystyki;
    const przyznaneOdznaki = uzytkownikWithStats?.przyznaneOdznaki || [];
    const kudosyOtrzymane = uzytkownikWithStats?.kudosOtrzymane || [];
    
    // Rozdziel przypisania na tygodnie
    const przypisaniaTegoTygodnia = przypisaniaTygodnie.filter(p => p.tydzien === aktualnyKW);
    const przypisaniaNastepnegoTygodnia = przypisaniaTygodnie.filter(p => p.tydzien === aktualnyKW + 1);

    // Oblicz ranking - z cache
    let pozycjaRankingu = 0;
    const cachedRanking = getCached<any[]>('ranking');
    if (cachedRanking) {
      pozycjaRankingu = cachedRanking.findIndex((s: any) => s.uzytkownikId === userId) + 1;
    } else {
      const allStats = await (prisma as any).statystykiUzytkownika.findMany({
        orderBy: { xp: 'desc' },
        select: { uzytkownikId: true, xp: true },
        take: 20
      });
      setCache('ranking', allStats);
      pozycjaRankingu = allStats.findIndex((s: any) => s.uzytkownikId === userId) + 1;
    }

    // Nowe odznaki (nieobejrzane)
    const noweOdznaki = przyznaneOdznaki.filter((o: any) => !o.zobaczona);
    
    const executionTime = Date.now() - startTime;
    console.log(`Dashboard API: ${executionTime}ms`);

    return NextResponse.json({
      // Dane użytkownika
      uzytkownik: {
        id: uzytkownik?.id,
        imie: uzytkownik?.imie,
        nazwisko: uzytkownik?.nazwisko,
        email: uzytkownik?.email,
        kolor: uzytkownik?.kolor,
        stanowisko: uzytkownik?.stanowisko,
        rola: (session.user as any).rola,
      },

      // Gamifikacja - dostosowana do komponentu
      gamifikacja: {
        xp: statystyki?.xp || 0,
        poziom: poziomDoNumeru[statystyki?.poziom || 'stazysta'] || 1,
        xpDoNastepnego: 100 - ((statystyki?.xp || 0) % 100),
        aktualnyStreak: statystyki?.aktualnyStreak || 0,
        najdluzszyStreak: statystyki?.najdluzszyStreak || 0,
        czasPracyMiesiac: statystyki?.czasPracyMiesiac || 0,
        czasPracyRok: statystyki?.czasPracyRok || 0,
        dniObecnosci: statystyki?.dniObecnosci || 0,
        ukonczonychAudytow: statystyki?.przeprowadzoneAudyty || 0,
        nadanychKudosow: statystyki?.kudosyDane || 0,
        otrzymanychKudosow: statystyki?.kudosyOtrzymane || 0,
        pozycjaRankingu,
      },

      // Odznaki - płaska lista dla komponentu
      odznaki: przyznaneOdznaki.map((o: any) => ({
        id: o.id,
        nazwa: o.odznaka.nazwa,
        opis: o.odznaka.opis,
        ikona: o.odznaka.ikona,
        kolor: o.odznaka.kolor,
        przyznano: o.dataZdobycia.toISOString(),
        nowa: !o.zobaczona,
        wyroznienie: o.wyrozoniona,
      })),

      // Wszystkie dostępne odznaki
      // Wszystkie dostępne odznaki - użyj cache'owanych danych
      wszystkieOdznaki: (wszystkieOdznaki || []).map((b: any) => ({
        id: b.id,
        nazwa: b.nazwa,
        opis: b.opis,
        ikona: b.ikona,
        kolor: b.kolor,
        wymaganie: b.warunek || '',
        zdobyta: przyznaneOdznaki.some((po: any) => po.odznakaId === b.id),
      })),

      // Kudosy - płaska lista dla komponentu
      kudosOtrzymane: kudosyOtrzymane.map((k: any) => ({
        id: k.id,
        typ: k.typ,
        wiadomosc: k.wiadomosc,
        odKogo: k.odUzytkownika ? `${k.odUzytkownika.imie} ${k.odUzytkownika.nazwisko}` : 'Nieznany',
        data: k.createdAt.toISOString(),
      })),

      // Grafik - przekształcenie przypisań na daty tygodnia
      grafikTenTydzien: przypisaniaTegoTygodnia.map((p: any) => {
        // Oblicz datę z roku i tygodnia
        const startOfYear = new Date(p.rok, 0, 1);
        const daysToAdd = (p.tydzien - 1) * 7 - startOfYear.getDay() + 1;
        const weekStart = new Date(p.rok, 0, 1 + daysToAdd);
        
        return {
          id: p.id,
          data: weekStart.toISOString(),
          zmiana: p.zmiana,
          typZadania: p.typZadania,
          projekt: p.projekt?.nazwa || 'Nieznany',
        };
      }),

      grafikNastepnyTydzien: przypisaniaNastepnegoTygodnia.map((p: any) => {
        const startOfYear = new Date(p.rok, 0, 1);
        const daysToAdd = (p.tydzien - 1) * 7 - startOfYear.getDay() + 1;
        const weekStart = new Date(p.rok, 0, 1 + daysToAdd);
        
        return {
          id: p.id,
          data: weekStart.toISOString(),
          zmiana: p.zmiana,
          typZadania: p.typZadania,
          projekt: p.projekt?.nazwa || 'Nieznany',
        };
      }),

      // Obecność dziś
      obecnosc: {
        dzisiaj: wpisObecnosciDzis ? {
          status: wpisObecnosciDzis.status,
          zmiana: wpisObecnosciDzis.zmiana,
          godzinaRozpoczecia: wpisObecnosciDzis.godzinaRozpoczecia?.toISOString(),
          godzinaZakonczenia: wpisObecnosciDzis.godzinaZakonczenia?.toISOString(),
          projekt: wpisObecnosciDzis.projekt,
        } : null,
        statystyki: {
          obecneDni: statystyki?.dniObecnosci || 0,
          nieobecneDni: statystyki?.dniNieobecnosci || 0,
          dni: (statystyki?.dniObecnosci || 0) + (statystyki?.dniNieobecnosci || 0),
        }
      },

      // Statystyki pracy
      statystyki: {
        dniObecnosci: statystyki?.dniObecnosci || 0,
        dniNieobecnosci: statystyki?.dniNieobecnosci || 0,
        wykonaneChecklisty: statystyki?.wykonaneChecklisty || 0,
        przeprowadzoneAudyty: statystyki?.przeprowadzoneAudyty || 0,
        dodaneDokumenty: statystyki?.dodaneDokumenty || 0,
        czasPracyMiesiac: statystyki?.czasPracyMiesiac || 0,
        nadgodzinyMiesiac: statystyki?.nadgodzinyMiesiac || 0,
        urlopyDostepne: (statystyki?.urlopyRoczneDostepne || 26) - (statystyki?.urlopyWykorzystane || 0),
        urlopyWykorzystane: statystyki?.urlopyWykorzystane || 0,
      },

      // Ogłoszenia - z obsługą polubień użytkownika
      ogloszenia: await Promise.all(ogloszenia.map(async (o: any) => {
        // Sprawdź czy użytkownik polubił to ogłoszenie (uproszczona wersja)
        return {
          id: o.id,
          typ: o.typ,
          tytul: o.tytul,
          tresc: o.tresc,
          priorytet: o.typ === 'ostrzezenie' ? 'wysoki' : 'normalny',
          autor: o.autor ? `${o.autor.imie} ${o.autor.nazwisko}` : 'System',
          data: o.createdAt.toISOString(),
          polubienia: o.liczbaPolubień,
          polubione: false, // TODO: sprawdzić czy user polubił
        };
      })),

      // Alerty systemowe - dostosowane do komponentu
      alerty: alertyAktywne.map((a: any) => ({
        id: a.id,
        typ: a.poziom,
        tytul: a.tytul,
        tresc: a.tresc,
        data: a.createdAt.toISOString(),
        przeczytane: false, // TODO: obsługa przeczytanych
      })),

      // Dodatkowe info
      zamianyOczekujace: 0, // TODO: zamiany zmian
      wniosekUrlopOczekujacy: false, // TODO: sprawdzić wnioski

      // Meta
      meta: {
        aktualnyRok,
        aktualnyTydzien: aktualnyKW,
        dataPobrania: new Date().toISOString(),
      }
    });

  } catch (error) {
    console.error('Error fetching dashboard:', error);
    return NextResponse.json({ error: 'Błąd pobierania danych dashboardu' }, { status: 500 });
  }
}
