import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { auth } from '@/lib/auth';

// GET - pobierz kanały
export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Nieautoryzowany' }, { status: 401 });
    }

    const konto = await prisma.konto.findUnique({
      where: { email: session.user.email },
    });

    if (!konto) {
      return NextResponse.json({ error: 'Konto nie znalezione' }, { status: 404 });
    }

    const { searchParams } = new URL(request.url);
    const typ = searchParams.get('typ');
    const archiwum = searchParams.get('archiwum') === 'true';

    const where: any = {
      OR: [
        { typ: 'ogolny' },
        { czlonkowie: { some: { kontoId: konto.id } } },
      ],
      archiwum,
    };

    if (typ) {
      where.typ = typ;
    }

    const kanaly = await prisma.kanalWiadomosci.findMany({
      where,
      include: {
        _count: {
          select: { wiadomosci: true, czlonkowie: true },
        },
        projekt: {
          select: { id: true, nazwa: true },
        },
        czlonkowie: {
          where: { kontoId: konto.id },
          select: { ostatnioOdczytane: true, wyciszony: true, administrator: true },
        },
      },
      orderBy: { updatedAt: 'desc' },
    });

    // Policz nieprzeczytane
    const kanalyWithUnread = await Promise.all(kanaly.map(async (kanal) => {
      const ostatnioOdczytane = kanal.czlonkowie[0]?.ostatnioOdczytane;
      const nieprzeczytane = ostatnioOdczytane
        ? await prisma.wiadomosc.count({
            where: {
              kanalId: kanal.id,
              createdAt: { gt: ostatnioOdczytane },
              autorId: { not: konto.id },
            },
          })
        : kanal._count.wiadomosci;

      return {
        id: kanal.id,
        nazwa: kanal.nazwa,
        opis: kanal.opis,
        typ: kanal.typ,
        ikona: kanal.ikona,
        kolor: kanal.kolor,
        tylkoOdczyt: kanal.tylkoOdczyt,
        archiwum: kanal.archiwum,
        projekt: kanal.projekt,
        liczbaWiadomosci: kanal._count.wiadomosci,
        liczbaCzlonkow: kanal._count.czlonkowie,
        nieprzeczytane,
        wyciszony: kanal.czlonkowie[0]?.wyciszony || false,
        administrator: kanal.czlonkowie[0]?.administrator || false,
        createdAt: kanal.createdAt,
        updatedAt: kanal.updatedAt,
      };
    }));

    return NextResponse.json(kanalyWithUnread);
  } catch (error) {
    console.error('Błąd pobierania kanałów:', error);
    return NextResponse.json({ error: 'Błąd serwera' }, { status: 500 });
  }
}

// POST - utwórz nowy kanał lub rozpocznij prywatną konwersację
export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Nieautoryzowany' }, { status: 401 });
    }

    const konto = await prisma.konto.findUnique({
      where: { email: session.user.email },
      include: {
        uzytkownik: {
          select: { imie: true, nazwisko: true },
        },
      },
    });

    if (!konto) {
      return NextResponse.json({ error: 'Konto nie znalezione' }, { status: 404 });
    }

    const body = await request.json();
    const { nazwa, opis, typ, ikona, kolor, projektId, czlonkowieIds, tylkoOdczyt, odbiorcaId } = body;

    // Specjalna obsługa prywatnych konwersacji (1 na 1)
    if (typ === 'prywatny' && odbiorcaId) {
      // Sprawdź czy istnieje już prywatny kanał między tymi użytkownikami
      const istniejacyKanal = await prisma.kanalWiadomosci.findFirst({
        where: {
          typ: 'prywatny',
          AND: [
            { czlonkowie: { some: { kontoId: konto.id } } },
            { czlonkowie: { some: { kontoId: odbiorcaId } } },
          ],
        },
        include: {
          _count: {
            select: { wiadomosci: true, czlonkowie: true },
          },
          czlonkowie: {
            include: {
              konto: {
                include: {
                  uzytkownik: { select: { imie: true, nazwisko: true } },
                },
              },
            },
          },
        },
      });

      if (istniejacyKanal) {
        // Zwróć istniejący kanał
        const drugiCzlonek = istniejacyKanal.czlonkowie.find(c => c.kontoId !== konto.id);
        const nazwaKanalu = drugiCzlonek?.konto.uzytkownik
          ? `${drugiCzlonek.konto.uzytkownik.imie} ${drugiCzlonek.konto.uzytkownik.nazwisko || ''}`.trim()
          : drugiCzlonek?.konto.email || 'Prywatna konwersacja';

        return NextResponse.json({
          id: istniejacyKanal.id,
          nazwa: nazwaKanalu,
          typ: istniejacyKanal.typ,
          tylkoOdczyt: istniejacyKanal.tylkoOdczyt,
          liczbaWiadomosci: istniejacyKanal._count.wiadomosci,
          liczbaCzlonkow: istniejacyKanal._count.czlonkowie,
          nieprzeczytane: 0,
          wyciszony: false,
          istniejacy: true,
          createdAt: istniejacyKanal.createdAt,
          updatedAt: istniejacyKanal.updatedAt,
        });
      }

      // Pobierz dane odbiorcy do nazwy kanału
      const odbiorca = await prisma.konto.findUnique({
        where: { id: odbiorcaId },
        include: {
          uzytkownik: { select: { imie: true, nazwisko: true } },
        },
      });

      if (!odbiorca) {
        return NextResponse.json({ error: 'Odbiorca nie znaleziony' }, { status: 404 });
      }

      const nazwaKanalu = odbiorca.uzytkownik
        ? `${odbiorca.uzytkownik.imie} ${odbiorca.uzytkownik.nazwisko || ''}`.trim()
        : odbiorca.email;

      // Stwórz nowy prywatny kanał
      const nowyKanal = await prisma.kanalWiadomosci.create({
        data: {
          nazwa: nazwaKanalu,
          typ: 'prywatny',
          tylkoOdczyt: false,
          utworzonyPrzez: konto.id,
          czlonkowie: {
            create: [
              { kontoId: konto.id, mozePisac: true, administrator: true },
              { kontoId: odbiorcaId, mozePisac: true, administrator: true },
            ],
          },
        },
        include: {
          _count: {
            select: { wiadomosci: true, czlonkowie: true },
          },
        },
      });

      return NextResponse.json({
        id: nowyKanal.id,
        nazwa: nazwaKanalu,
        typ: nowyKanal.typ,
        tylkoOdczyt: nowyKanal.tylkoOdczyt,
        liczbaWiadomosci: nowyKanal._count.wiadomosci,
        liczbaCzlonkow: nowyKanal._count.czlonkowie,
        nieprzeczytane: 0,
        wyciszony: false,
        istniejacy: false,
        createdAt: nowyKanal.createdAt,
        updatedAt: nowyKanal.updatedAt,
      }, { status: 201 });
    }

    // Standardowe tworzenie kanału
    if (!nazwa?.trim()) {
      return NextResponse.json({ error: 'Nazwa kanału jest wymagana' }, { status: 400 });
    }

    // Tylko admin/manager może tworzyć kanały ogólne i zespołowe
    if ((typ === 'ogolny' || typ === 'zespolowy') && !['admin', 'manager'].includes(konto.rola)) {
      return NextResponse.json(
        { error: 'Brak uprawnień do tworzenia tego typu kanału' },
        { status: 403 }
      );
    }

    // Stwórz kanał
    const kanal = await prisma.kanalWiadomosci.create({
      data: {
        nazwa: nazwa.trim(),
        opis: opis?.trim() || null,
        typ: typ || 'zespolowy',
        ikona: ikona || null,
        kolor: kolor || null,
        projektId: projektId || null,
        tylkoOdczyt: tylkoOdczyt || false,
        utworzonyPrzez: konto.id,
        // Dodaj twórcę jako admina kanału
        czlonkowie: {
          create: [
            {
              kontoId: konto.id,
              mozePisac: true,
              administrator: true,
            },
            // Dodaj pozostałych członków
            ...(czlonkowieIds || []).filter((id: string) => id !== konto.id).map((id: string) => ({
              kontoId: id,
              mozePisac: true,
              administrator: false,
            })),
          ],
        },
      },
      include: {
        _count: {
          select: { wiadomosci: true, czlonkowie: true },
        },
        projekt: {
          select: { id: true, nazwa: true },
        },
      },
    });

    return NextResponse.json(kanal, { status: 201 });
  } catch (error) {
    console.error('Błąd tworzenia kanału:', error);
    return NextResponse.json({ error: 'Błąd serwera' }, { status: 500 });
  }
}
