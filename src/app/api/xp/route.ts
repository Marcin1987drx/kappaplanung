import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { auth } from '@/lib/auth';
import { NAGRODY_XP, znajdzPoziomDlaXP, pobierzNastepnyPoziom } from '@/data/poziomy-xp';

// Funkcja do dodawania XP użytkownikowi
export async function dodajXP(
  uzytkownikId: string,
  typ: string,
  xp: number,
  opis: string,
  powiazanyId?: string,
  powiazanyTyp?: string
): Promise<{ noweXP: number; nowyPoziom: number; awans: boolean; nowyTytul?: string }> {
  // Pobierz lub utwórz statystyki użytkownika
  let statystyki = await (prisma as any).statystykiUzytkownika.findUnique({
    where: { uzytkownikId }
  });

  if (!statystyki) {
    statystyki = await (prisma as any).statystykiUzytkownika.create({
      data: { uzytkownikId, xp: 0 }
    });
  }

  const stareXP = statystyki.xp;
  const noweXP = stareXP + xp;
  
  // Sprawdź poziomy
  const staryPoziom = znajdzPoziomDlaXP(stareXP);
  const nowyPoziom = znajdzPoziomDlaXP(noweXP);
  const awans = nowyPoziom.poziom > staryPoziom.poziom;

  // Aktualizuj statystyki
  await (prisma as any).statystykiUzytkownika.update({
    where: { uzytkownikId },
    data: { 
      xp: noweXP,
      // Aktualizuj poziom tekstowy jeśli awans
      ...(awans && { poziom: mapujPoziomNaEnum(nowyPoziom.kategoria) })
    }
  });

  // Zapisz w historii XP
  await (prisma as any).historiaXP.create({
    data: {
      uzytkownikId,
      typ,
      xp,
      opis,
      powiazanyId,
      powiazanyTyp,
    }
  });

  // Jeśli awans - dodaj dodatkowe XP za awans
  if (awans && typ !== 'AWANS_POZIOMU') {
    await (prisma as any).historiaXP.create({
      data: {
        uzytkownikId,
        typ: 'AWANS_POZIOMU',
        xp: NAGRODY_XP.AWANS_POZIOMU,
        opis: `Awans na poziom ${nowyPoziom.poziom}: ${nowyPoziom.nazwaKompletna}`,
      }
    });

    // Dodaj powiadomienie o awansie
    const konto = await prisma.konto.findFirst({
      where: { uzytkownikId }
    });

    if (konto) {
      await prisma.powiadomienie.create({
        data: {
          kontoId: konto.id,
          typ: 'SUKCES',
          tytul: '🎉 Awans na nowy poziom!',
          tresc: `Gratulacje! Osiągnąłeś poziom ${nowyPoziom.poziom}: ${nowyPoziom.nazwaKompletna}. ${nowyPoziom.ikona}`,
          link: '/profil'
        }
      });
    }
  }

  return {
    noweXP,
    nowyPoziom: nowyPoziom.poziom,
    awans,
    nowyTytul: awans ? nowyPoziom.nazwaKompletna : undefined
  };
}

// Mapuj kategorię na enum bazy danych
function mapujPoziomNaEnum(kategoria: string): string {
  const mapowanie: Record<string, string> = {
    poczatkujacy: 'stazysta',
    pomocnik: 'junior',
    specjalista: 'regular',
    ekspert: 'senior',
    mistrz: 'expert',
    legenda: 'master',
  };
  return mapowanie[kategoria] || 'stazysta';
}

// GET - pobierz historię XP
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
    const limit = parseInt(searchParams.get('limit') || '20');
    const offset = parseInt(searchParams.get('offset') || '0');
    const uzytkownikId = searchParams.get('uzytkownikId') || konto.uzytkownikId;

    // Pobierz historię XP
    const historia = await (prisma as any).historiaXP.findMany({
      where: { uzytkownikId },
      orderBy: { createdAt: 'desc' },
      take: limit,
      skip: offset,
    });

    // Pobierz statystyki
    const statystyki = await (prisma as any).statystykiUzytkownika.findUnique({
      where: { uzytkownikId }
    });

    // Oblicz poziom i postęp
    const poziomInfo = znajdzPoziomDlaXP(statystyki?.xp || 0);
    const nastepnyPoziom = pobierzNastepnyPoziom(poziomInfo.poziom);

    return NextResponse.json({
      historia,
      statystyki: {
        xp: statystyki?.xp || 0,
        poziom: poziomInfo.poziom,
        nazwaKompletna: poziomInfo.nazwaKompletna,
        ikona: poziomInfo.ikona,
        kolor: poziomInfo.kolor,
        kategoria: poziomInfo.kategoria,
        opis: poziomInfo.opis,
        xpWObecnym: statystyki?.xp - poziomInfo.xpWymagane || 0,
        xpDoNastepnego: nastepnyPoziom ? nastepnyPoziom.xpWymagane - (statystyki?.xp || 0) : 0,
        postep: nastepnyPoziom 
          ? Math.min(100, Math.floor(((statystyki?.xp - poziomInfo.xpWymagane) / (nastepnyPoziom.xpWymagane - poziomInfo.xpWymagane)) * 100))
          : 100,
        nastepnyPoziom: nastepnyPoziom ? {
          poziom: nastepnyPoziom.poziom,
          nazwaKompletna: nastepnyPoziom.nazwaKompletna,
          xpWymagane: nastepnyPoziom.xpWymagane,
        } : null,
      }
    });
  } catch (error) {
    console.error('Błąd API XP:', error);
    return NextResponse.json({ error: 'Błąd serwera' }, { status: 500 });
  }
}

// POST - dodaj XP (wewnętrzne użycie lub admin)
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
    const { 
      uzytkownikId = konto.uzytkownikId, // Domyślnie dla siebie
      typ, 
      xp, 
      opis, 
      powiazanyId, 
      powiazanyTyp 
    } = body;

    // Tylko admin może dodawać XP innym użytkownikom
    if (uzytkownikId !== konto.uzytkownikId && konto.rola !== 'admin') {
      return NextResponse.json({ error: 'Brak uprawnień' }, { status: 403 });
    }

    // Użyj predefiniowanej nagrody lub podanej wartości
    let xpDoZdobycia = xp;
    if (!xp && typ && NAGRODY_XP[typ as keyof typeof NAGRODY_XP]) {
      xpDoZdobycia = NAGRODY_XP[typ as keyof typeof NAGRODY_XP];
    }

    if (!xpDoZdobycia || xpDoZdobycia <= 0) {
      return NextResponse.json({ error: 'Nieprawidłowa wartość XP' }, { status: 400 });
    }

    const wynik = await dodajXP(
      uzytkownikId,
      typ || 'RECZNE',
      xpDoZdobycia,
      opis || `Dodano ${xpDoZdobycia} XP`,
      powiazanyId,
      powiazanyTyp
    );

    return NextResponse.json({
      success: true,
      ...wynik,
      message: wynik.awans 
        ? `🎉 Awans na ${wynik.nowyTytul}! Masz teraz ${wynik.noweXP} XP.`
        : `Zdobyto ${xpDoZdobycia} XP. Masz teraz ${wynik.noweXP} XP.`
    });
  } catch (error) {
    console.error('Błąd dodawania XP:', error);
    return NextResponse.json({ error: 'Błąd serwera' }, { status: 500 });
  }
}
