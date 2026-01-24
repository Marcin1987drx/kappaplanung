import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { auth } from '@/lib/auth';

// Typy aktywności
export type TypAktywnosci = 
  | 'kudos'
  | 'odznaka'
  | 'poziom_up'
  | 'audyt_zakonczony'
  | 'dokument_dodany'
  | 'projekt_zakonczony'
  | 'streak'
  | 'checklista'
  | 'obecnosc'
  | 'ogloszenie'
  | 'gratulacje'
  | 'komentarz';

interface Aktywnosc {
  id: string;
  typ: TypAktywnosci;
  uzytkownikId: string;
  uzytkownikImie: string;
  uzytkownikNazwisko?: string;
  uzytkownikKolor?: string;
  tresc: string;
  trescDodatkowa?: string;
  powiazanyId?: string;
  powiazanyTyp?: string;
  powiazanaNazwa?: string;
  odUzytkownikaId?: string;
  odUzytkownikaImie?: string;
  reakcje: { typ: string; liczba: number; mojaReakcja: boolean }[];
  komentarze: { id: string; autorId: string; autorImie: string; autorNazwisko?: string; tresc: string; data: string }[];
  liczbaKomentarzy: number;
  data: string;
  publiczne: boolean;
}

// GET - pobierz activity feed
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
    const limit = Math.min(parseInt(searchParams.get('limit') || '20'), 50);
    const offset = parseInt(searchParams.get('offset') || '0');
    const typ = searchParams.get('typ'); // Filtr typu

    // Zbierz aktywności z różnych źródeł
    const aktywnosci: Aktywnosc[] = [];
    
    // 1. Kudosy
    const kudosy = await (prisma as any).kudos.findMany({
      where: { publiczne: true },
      include: {
        odUzytkownika: { select: { id: true, imie: true, nazwisko: true, kolor: true } },
        dlaUzytkownika: { select: { id: true, imie: true, nazwisko: true, kolor: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });

    for (const kudos of kudosy) {
      aktywnosci.push({
        id: `kudos_${kudos.id}`,
        typ: 'kudos',
        uzytkownikId: kudos.dlaUzytkownikaId,
        uzytkownikImie: kudos.dlaUzytkownika.imie,
        uzytkownikNazwisko: kudos.dlaUzytkownika.nazwisko,
        uzytkownikKolor: kudos.dlaUzytkownika.kolor,
        tresc: getKudosText(kudos.typ),
        trescDodatkowa: kudos.wiadomosc,
        odUzytkownikaId: kudos.odUzytkownikaId,
        odUzytkownikaImie: `${kudos.odUzytkownika.imie} ${kudos.odUzytkownika.nazwisko}`,
        reakcje: [],
        komentarze: [],
        liczbaKomentarzy: 0,
        data: kudos.createdAt.toISOString(),
        publiczne: true,
      });
    }

    // 2. Historia XP (awanse, odznaki, streaki)
    const historiaXP = await (prisma as any).historiaXP.findMany({
      where: {
        typ: { in: ['AWANS_POZIOMU', 'ODZNAKA_ZDOBYTA', 'STREAK_TYGODNIOWY', 'STREAK_MIESIECZNY', 'STREAK_365_DNI'] }
      },
      include: {
        uzytkownik: { select: { id: true, imie: true, nazwisko: true, kolor: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });

    for (const xp of historiaXP) {
      let typ: TypAktywnosci = 'poziom_up';
      if (xp.typ === 'ODZNAKA_ZDOBYTA') typ = 'odznaka';
      else if (xp.typ.startsWith('STREAK')) typ = 'streak';

      aktywnosci.push({
        id: `xp_${xp.id}`,
        typ,
        uzytkownikId: xp.uzytkownikId,
        uzytkownikImie: xp.uzytkownik.imie,
        uzytkownikNazwisko: xp.uzytkownik.nazwisko,
        uzytkownikKolor: xp.uzytkownik.kolor,
        tresc: xp.opis,
        reakcje: [],
        komentarze: [],
        liczbaKomentarzy: 0,
        data: xp.createdAt.toISOString(),
        publiczne: true,
      });
    }

    // 3. Zakończone audyty
    const audyty = await prisma.audyt.findMany({
      where: { status: 'zakonczony' },
      include: {
        checklista: { select: { nazwa: true } },
      },
      orderBy: { updatedAt: 'desc' },
      take: limit,
    });

    for (const audyt of audyty) {
      if (audyt.audytorId) {
        const audytor = await prisma.uzytkownik.findUnique({
          where: { id: audyt.audytorId },
          select: { id: true, imie: true, nazwisko: true, kolor: true },
        });

        if (audytor) {
          aktywnosci.push({
            id: `audyt_${audyt.id}`,
            typ: 'audyt_zakonczony',
            uzytkownikId: audytor.id,
            uzytkownikImie: audytor.imie,
            uzytkownikNazwisko: audytor.nazwisko || undefined,
            uzytkownikKolor: audytor.kolor,
            tresc: `zakończył audyt`,
            powiazanyId: audyt.id,
            powiazanyTyp: 'audyt',
            powiazanaNazwa: audyt.checklista.nazwa,
            reakcje: [],
            komentarze: [],
            liczbaKomentarzy: 0,
            data: audyt.updatedAt.toISOString(),
            publiczne: true,
          });
        }
      }
    }

    // 4. Ogłoszenia
    const ogloszenia = await prisma.ogloszenie.findMany({
      include: {
        autor: { select: { id: true, imie: true, nazwisko: true, kolor: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });

    for (const ogl of ogloszenia) {
      aktywnosci.push({
        id: `ogl_${ogl.id}`,
        typ: 'ogloszenie',
        uzytkownikId: ogl.autorId,
        uzytkownikImie: ogl.autor.imie,
        uzytkownikNazwisko: ogl.autor.nazwisko || undefined,
        uzytkownikKolor: ogl.autor.kolor,
        tresc: `opublikował ogłoszenie: ${ogl.tytul}`,
        trescDodatkowa: ogl.tresc.substring(0, 200) + (ogl.tresc.length > 200 ? '...' : ''),
        powiazanyId: ogl.id,
        powiazanyTyp: 'ogloszenie',
        reakcje: [],
        komentarze: [],
        liczbaKomentarzy: 0,
        data: ogl.createdAt.toISOString(),
        publiczne: true,
      });
    }

    // Sortuj wszystkie aktywności po dacie
    aktywnosci.sort((a, b) => new Date(b.data).getTime() - new Date(a.data).getTime());

    // Filtruj po typie jeśli podano
    let filtrowaneAktywnosci = aktywnosci;
    if (typ && typ !== 'wszystko') {
      filtrowaneAktywnosci = aktywnosci.filter(a => a.typ === typ);
    }

    // Zastosuj paginację
    const wynik = filtrowaneAktywnosci.slice(offset, offset + limit);

    return NextResponse.json({
      aktywnosci: wynik,
      meta: {
        total: filtrowaneAktywnosci.length,
        limit,
        offset,
        hasMore: offset + limit < filtrowaneAktywnosci.length,
      }
    });
  } catch (error) {
    console.error('Błąd API Activity Feed:', error);
    return NextResponse.json({ error: 'Błąd serwera' }, { status: 500 });
  }
}

// POST - dodaj reakcję lub komentarz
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
    const { aktywnoscId, akcja, tresc, typ } = body;

    if (akcja === 'reakcja') {
      // TODO: Zapisz reakcję do bazy danych
      // Na razie zwracamy sukces
      return NextResponse.json({ success: true, message: 'Reakcja dodana' });
    }

    if (akcja === 'komentarz') {
      // TODO: Zapisz komentarz do bazy danych
      // Na razie zwracamy sukces
      return NextResponse.json({ 
        success: true, 
        message: 'Komentarz dodany',
        komentarz: {
          id: `kom_${Date.now()}`,
          autorId: konto.uzytkownikId,
          autorImie: (session.user as any).imie || 'Użytkownik',
          tresc,
          data: new Date().toISOString(),
        }
      });
    }

    return NextResponse.json({ error: 'Nieznana akcja' }, { status: 400 });
  } catch (error) {
    console.error('Błąd API Activity Feed:', error);
    return NextResponse.json({ error: 'Błąd serwera' }, { status: 500 });
  }
}

// Pomocnicze funkcje
function getKudosText(typ: string): string {
  const teksty: Record<string, string> = {
    dziekuje: 'otrzymał podziękowanie',
    swietna_robota: 'otrzymał kudos za świetną robotę!',
    pomocna_dlon: 'otrzymał kudos za pomocną dłoń',
    inspiracja: 'został doceniony jako inspiracja dla zespołu',
    team_player: 'otrzymał kudos jako świetny gracz zespołowy',
    problem_solver: 'został doceniony za rozwiązywanie problemów',
  };
  return teksty[typ] || 'otrzymał kudos';
}
