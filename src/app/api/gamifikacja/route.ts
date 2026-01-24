import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { auth } from '@/lib/auth';

// GET - pobierz dane gamifikacji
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
    const zakres = searchParams.get('zakres') || 'moje'; // 'moje' | 'ranking' | 'odznaki'

    if (zakres === 'ranking') {
      // Ranking wszystkich użytkowników
      const ranking = await (prisma as any).statystykiUzytkownika.findMany({
        orderBy: { xp: 'desc' },
        include: {
          uzytkownik: {
            select: { id: true, imie: true, nazwisko: true, kolor: true, stanowisko: true }
          }
        },
        take: 20
      });

      return NextResponse.json({
        ranking: ranking.map((s: any, i: number) => ({
          pozycja: i + 1,
          uzytkownik: s.uzytkownik,
          xp: s.xp,
          poziom: s.poziom,
          streak: s.aktualnyStreak,
        }))
      });
    }

    if (zakres === 'odznaki') {
      // Wszystkie dostępne odznaki
      const wszystkieOdznaki = await (prisma as any).odznaka.findMany({
        where: { ukryta: false },
        orderBy: { kategoria: 'asc' }
      });

      const przyznane = await (prisma as any).przyznanaOdznaka.findMany({
        where: { uzytkownikId: konto.uzytkownikId },
        select: { odznakaId: true }
      });

      const przyznanIds = new Set(przyznane.map((p: any) => p.odznakaId));

      return NextResponse.json({
        odznaki: wszystkieOdznaki.map((o: any) => ({
          id: o.id,
          kod: o.kod,
          nazwa: o.nazwa,
          opis: o.opis,
          ikona: o.ikona,
          kolor: o.kolor,
          kategoria: o.kategoria,
          rzadkosc: o.rzadkosc,
          xpNagroda: o.xpNagroda,
          zdobyta: przyznanIds.has(o.id),
        }))
      });
    }

    // Moje statystyki gamifikacji
    const [statystyki, przyznaneOdznaki, historiaXP] = await Promise.all([
      (prisma as any).statystykiUzytkownika.findUnique({
        where: { uzytkownikId: konto.uzytkownikId }
      }),
      (prisma as any).przyznanaOdznaka.findMany({
        where: { uzytkownikId: konto.uzytkownikId },
        include: { odznaka: true },
        orderBy: { dataZdobycia: 'desc' }
      }),
      (prisma as any).historiaXP.findMany({
        where: { uzytkownikId: konto.uzytkownikId },
        orderBy: { createdAt: 'desc' },
        take: 20
      })
    ]);

    // Oblicz pozycję w rankingu
    const wyzej = await (prisma as any).statystykiUzytkownika.count({
      where: { xp: { gt: statystyki?.xp || 0 } }
    });

    // Oblicz XP do następnego poziomu
    const poziomy = {
      stazysta: { min: 0, max: 99 },
      junior: { min: 100, max: 499 },
      regular: { min: 500, max: 1499 },
      senior: { min: 1500, max: 3999 },
      expert: { min: 4000, max: 9999 },
      master: { min: 10000, max: Infinity }
    };

    const aktualnyPoziom = statystyki?.poziom || 'stazysta';
    const xp = statystyki?.xp || 0;
    const poziomInfo = poziomy[aktualnyPoziom as keyof typeof poziomy];
    const nastepnyPoziomNazwa = Object.keys(poziomy)[Object.keys(poziomy).indexOf(aktualnyPoziom) + 1] || 'master';
    const nastepnyPoziom = poziomy[nastepnyPoziomNazwa as keyof typeof poziomy];
    const xpDoNastepnego = nastepnyPoziom ? nastepnyPoziom.min - xp : 0;
    const postep = poziomInfo ? Math.min(100, ((xp - poziomInfo.min) / (poziomInfo.max - poziomInfo.min + 1)) * 100) : 100;

    return NextResponse.json({
      xp,
      poziom: aktualnyPoziom,
      nastepnyPoziom: nastepnyPoziomNazwa,
      xpDoNastepnego,
      postepProcent: Math.round(postep),
      pozycjaRankingu: wyzej + 1,
      streak: {
        aktualny: statystyki?.aktualnyStreak || 0,
        najdluzszy: statystyki?.najdluzszyStreak || 0,
        ostatniDzien: statystyki?.ostatniDzienStreaka,
      },
      odznaki: przyznaneOdznaki.map((o: any) => ({
        id: o.id,
        kod: o.odznaka.kod,
        nazwa: o.odznaka.nazwa,
        opis: o.odznaka.opis,
        ikona: o.odznaka.ikona,
        kolor: o.odznaka.kolor,
        rzadkosc: o.odznaka.rzadkosc,
        dataZdobycia: o.dataZdobycia,
        wyrozoniona: o.wyrozoniona,
        zobaczona: o.zobaczona,
      })),
      historia: historiaXP.map((h: any) => ({
        id: h.id,
        typ: h.typ,
        xp: h.xp,
        opis: h.opis,
        data: h.createdAt,
      }))
    });

  } catch (error) {
    console.error('Error fetching gamification:', error);
    return NextResponse.json({ error: 'Błąd pobierania danych gamifikacji' }, { status: 500 });
  }
}

// POST - oznacz odznakę jako zobaczoną lub wyróżnioną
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
    const { akcja, odznakaId, przyznanaOdznakaId } = body;

    if (akcja === 'oznacz_zobaczona') {
      // Oznacz odznakę jako zobaczoną
      await (prisma as any).przyznanaOdznaka.updateMany({
        where: {
          uzytkownikId: konto.uzytkownikId,
          zobaczona: false
        },
        data: { zobaczona: true }
      });

      return NextResponse.json({ success: true });
    }

    if (akcja === 'wyroznij') {
      // Wyróżnij odznakę (max 3)
      const wyrozonione = await (prisma as any).przyznanaOdznaka.count({
        where: {
          uzytkownikId: konto.uzytkownikId,
          wyrozoniona: true
        }
      });

      if (wyrozonione >= 3) {
        return NextResponse.json({ error: 'Możesz mieć max 3 wyróżnione odznaki' }, { status: 400 });
      }

      await (prisma as any).przyznanaOdznaka.update({
        where: { id: przyznanaOdznakaId },
        data: { wyrozoniona: true }
      });

      return NextResponse.json({ success: true });
    }

    if (akcja === 'usun_wyroznienie') {
      await (prisma as any).przyznanaOdznaka.update({
        where: { id: przyznanaOdznakaId },
        data: { wyrozoniona: false }
      });

      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: 'Nieznana akcja' }, { status: 400 });

  } catch (error) {
    console.error('Error updating gamification:', error);
    return NextResponse.json({ error: 'Błąd aktualizacji' }, { status: 500 });
  }
}
