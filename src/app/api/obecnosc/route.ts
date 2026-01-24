import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { auth } from '@/lib/auth';

// GET - pobierz wpisy obecności
export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Nie zalogowany' }, { status: 401 });
    }

    const konto = await prisma.konto.findUnique({
      where: { email: session.user.email },
    });

    if (!konto?.uzytkownikId) {
      return NextResponse.json({ error: 'Nie znaleziono profilu' }, { status: 404 });
    }

    const searchParams = request.nextUrl.searchParams;
    const dataOd = searchParams.get('dataOd');
    const dataDo = searchParams.get('dataDo');
    const uzytkownikId = searchParams.get('uzytkownikId') || konto.uzytkownikId;

    // Sprawdź uprawnienia - admin/manager może widzieć innych
    const czyMozeWidziecInnych = ['admin', 'manager'].includes(konto.rola);
    const queryUzytkownikId = czyMozeWidziecInnych ? uzytkownikId : konto.uzytkownikId;

    const where: any = { uzytkownikId: queryUzytkownikId };

    if (dataOd) {
      where.data = { ...where.data, gte: new Date(dataOd) };
    }
    if (dataDo) {
      where.data = { ...where.data, lte: new Date(dataDo) };
    }

    const wpisy = await prisma.wpisObecnosci.findMany({
      where,
      include: {
        projekt: { select: { id: true, nazwa: true } }
      },
      orderBy: { data: 'desc' },
      take: 31 // Max miesiąc
    });

    return NextResponse.json(wpisy.map(w => ({
      id: w.id,
      data: w.data,
      status: w.status,
      zmiana: w.zmiana,
      godzinaRozpoczecia: w.godzinaRozpoczecia,
      godzinaZakonczenia: w.godzinaZakonczenia,
      przerwaMint: w.przerwaMint,
      projekt: w.projekt,
      uwagi: w.uwagi,
      zweryfikowane: w.zweryfikowane,
    })));

  } catch (error) {
    console.error('Error fetching attendance:', error);
    return NextResponse.json({ error: 'Błąd pobierania obecności' }, { status: 500 });
  }
}

// POST - rejestruj czas pracy (start/stop)
export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Nie zalogowany' }, { status: 401 });
    }

    const konto = await prisma.konto.findUnique({
      where: { email: session.user.email },
    });

    if (!konto?.uzytkownikId) {
      return NextResponse.json({ error: 'Nie znaleziono profilu' }, { status: 404 });
    }

    const body = await request.json();
    const { akcja, zmiana, projektId, uwagi } = body;

    const dzisiaj = new Date();
    const dataStart = new Date(dzisiaj.getFullYear(), dzisiaj.getMonth(), dzisiaj.getDate());
    const dataEnd = new Date(dzisiaj.getFullYear(), dzisiaj.getMonth(), dzisiaj.getDate() + 1);

    // Znajdź dzisiejszy wpis
    let wpis = await prisma.wpisObecnosci.findFirst({
      where: {
        uzytkownikId: konto.uzytkownikId,
        data: { gte: dataStart, lt: dataEnd }
      }
    });

    if (akcja === 'start') {
      if (wpis?.godzinaRozpoczecia && !wpis.godzinaZakonczenia) {
        return NextResponse.json({ error: 'Zmiana już rozpoczęta' }, { status: 400 });
      }

      if (!wpis) {
        wpis = await prisma.wpisObecnosci.create({
          data: {
            uzytkownikId: konto.uzytkownikId,
            data: dataStart,
            status: 'obecny',
            godzinaRozpoczecia: new Date(),
            zmiana: zmiana || 1,
            projektId,
            uwagi,
          }
        });
      } else {
        wpis = await prisma.wpisObecnosci.update({
          where: { id: wpis.id },
          data: {
            godzinaRozpoczecia: new Date(),
            status: 'obecny',
            zmiana: zmiana || wpis.zmiana,
            projektId: projektId || wpis.projektId,
          }
        });
      }

      // Aktualizuj streak
      await aktualizujStreak(konto.uzytkownikId);

      return NextResponse.json({
        id: wpis.id,
        status: 'rozpoczeto',
        godzinaRozpoczecia: wpis.godzinaRozpoczecia,
      });
    }

    if (akcja === 'stop') {
      if (!wpis || !wpis.godzinaRozpoczecia) {
        return NextResponse.json({ error: 'Zmiana nie została rozpoczęta' }, { status: 400 });
      }

      if (wpis.godzinaZakonczenia) {
        return NextResponse.json({ error: 'Zmiana już zakończona' }, { status: 400 });
      }

      const godzinaZakonczenia = new Date();
      const czasPracyMint = Math.round(
        (godzinaZakonczenia.getTime() - wpis.godzinaRozpoczecia.getTime()) / 60000
      ) - (wpis.przerwaMint || 0);

      wpis = await prisma.wpisObecnosci.update({
        where: { id: wpis.id },
        data: {
          godzinaZakonczenia,
        }
      });

      // Aktualizuj statystyki czasu pracy
      await prisma.statystykiUzytkownika.upsert({
        where: { uzytkownikId: konto.uzytkownikId },
        update: {
          czasPracyMiesiac: { increment: czasPracyMint },
          czasPracyRok: { increment: czasPracyMint },
          dniObecnosci: { increment: 1 },
          xp: { increment: 10 }, // +10 XP za obecność
        },
        create: {
          uzytkownikId: konto.uzytkownikId,
          czasPracyMiesiac: czasPracyMint,
          czasPracyRok: czasPracyMint,
          dniObecnosci: 1,
          xp: 10,
        }
      });

      // Dodaj historię XP
      await prisma.historiaXP.create({
        data: {
          uzytkownikId: konto.uzytkownikId,
          typ: 'OBECNOSC_DZIENNA',
          xp: 10,
          opis: `Obecność w dniu ${dataStart.toLocaleDateString('pl-PL')}`,
        }
      });

      return NextResponse.json({
        id: wpis.id,
        status: 'zakonczono',
        godzinaZakonczenia: wpis.godzinaZakonczenia,
        czasPracyMint,
      });
    }

    return NextResponse.json({ error: 'Nieznana akcja' }, { status: 400 });

  } catch (error) {
    console.error('Error recording attendance:', error);
    return NextResponse.json({ error: 'Błąd rejestracji obecności' }, { status: 500 });
  }
}

// Funkcja do aktualizacji streaka
async function aktualizujStreak(uzytkownikId: string) {
  const stats = await prisma.statystykiUzytkownika.findUnique({
    where: { uzytkownikId }
  });

  const dzisiaj = new Date();
  dzisiaj.setHours(0, 0, 0, 0);

  const ostatni = stats?.ostatniDzienStreaka;
  
  if (!ostatni) {
    // Pierwszy dzień
    await prisma.statystykiUzytkownika.upsert({
      where: { uzytkownikId },
      update: {
        aktualnyStreak: 1,
        najdluzszyStreak: Math.max(1, stats?.najdluzszyStreak || 0),
        ostatniDzienStreaka: dzisiaj,
      },
      create: {
        uzytkownikId,
        aktualnyStreak: 1,
        najdluzszyStreak: 1,
        ostatniDzienStreaka: dzisiaj,
      }
    });
    return;
  }

  const ostatniDate = new Date(ostatni);
  ostatniDate.setHours(0, 0, 0, 0);

  const diffDays = Math.floor((dzisiaj.getTime() - ostatniDate.getTime()) / (24 * 60 * 60 * 1000));

  if (diffDays === 0) {
    // Już zarejestrowany dziś
    return;
  }

  if (diffDays === 1) {
    // Kontynuacja streaka
    const nowyStreak = (stats?.aktualnyStreak || 0) + 1;
    await prisma.statystykiUzytkownika.update({
      where: { uzytkownikId },
      data: {
        aktualnyStreak: nowyStreak,
        najdluzszyStreak: Math.max(nowyStreak, stats?.najdluzszyStreak || 0),
        ostatniDzienStreaka: dzisiaj,
      }
    });

    // Bonus za tydzień streaka
    if (nowyStreak === 7) {
      await prisma.historiaXP.create({
        data: {
          uzytkownikId,
          typ: 'STREAK_TYGODNIOWY',
          xp: 50,
          opis: 'Seria 7 dni z rzędu!',
        }
      });
      await prisma.statystykiUzytkownika.update({
        where: { uzytkownikId },
        data: { xp: { increment: 50 } }
      });
    }
  } else {
    // Streak przerwany
    await prisma.statystykiUzytkownika.update({
      where: { uzytkownikId },
      data: {
        aktualnyStreak: 1,
        ostatniDzienStreaka: dzisiaj,
      }
    });
  }
}
