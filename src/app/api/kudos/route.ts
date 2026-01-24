import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { auth } from '@/lib/auth';

// GET - pobierz kudosy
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
    const typ = searchParams.get('typ'); // 'otrzymane' | 'wyslane' | 'wszystkie'
    const limit = parseInt(searchParams.get('limit') || '20');

    let where: any = {};

    if (typ === 'otrzymane') {
      where.dlaUzytkownikaId = konto.uzytkownikId;
    } else if (typ === 'wyslane') {
      where.odUzytkownikaId = konto.uzytkownikId;
    } else {
      // wszystkie - publiczne kudosy
      where.publiczne = true;
    }

    const kudosy = await (prisma as any).kudos.findMany({
      where,
      include: {
        odUzytkownika: {
          select: { id: true, imie: true, nazwisko: true, kolor: true }
        },
        dlaUzytkownika: {
          select: { id: true, imie: true, nazwisko: true, kolor: true }
        }
      },
      orderBy: { createdAt: 'desc' },
      take: limit
    });

    return NextResponse.json(kudosy.map((k: any) => ({
      id: k.id,
      typ: k.typ,
      wiadomosc: k.wiadomosc,
      od: k.odUzytkownika,
      dla: k.dlaUzytkownika,
      publiczne: k.publiczne,
      data: k.createdAt,
    })));

  } catch (error) {
    console.error('Error fetching kudos:', error);
    return NextResponse.json({ error: 'Błąd pobierania kudosów' }, { status: 500 });
  }
}

// POST - wyślij kudos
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
    const { dlaUzytkownikaId, typ, wiadomosc, publiczne = true } = body;

    if (!dlaUzytkownikaId || !typ) {
      return NextResponse.json({ error: 'Brak wymaganych pól' }, { status: 400 });
    }

    // Nie można dawać kudosów sobie
    if (dlaUzytkownikaId === konto.uzytkownikId) {
      return NextResponse.json({ error: 'Nie możesz dać kudos sobie' }, { status: 400 });
    }

    // Sprawdź czy odbiorca istnieje
    const odbiorca = await prisma.uzytkownik.findUnique({
      where: { id: dlaUzytkownikaId }
    });

    if (!odbiorca) {
      return NextResponse.json({ error: 'Nie znaleziono odbiorcy' }, { status: 404 });
    }

    // Utwórz kudos
    const kudos = await (prisma as any).kudos.create({
      data: {
        odUzytkownikaId: konto.uzytkownikId,
        dlaUzytkownikaId,
        typ,
        wiadomosc,
        publiczne,
      },
      include: {
        odUzytkownika: {
          select: { id: true, imie: true, nazwisko: true, kolor: true }
        },
        dlaUzytkownika: {
          select: { id: true, imie: true, nazwisko: true, kolor: true }
        }
      }
    });

    // Aktualizuj statystyki obu użytkowników
    await Promise.all([
      (prisma as any).statystykiUzytkownika.upsert({
        where: { uzytkownikId: konto.uzytkownikId },
        update: { kudosyDane: { increment: 1 } },
        create: {
          uzytkownikId: konto.uzytkownikId,
          kudosyDane: 1
        }
      }),
      (prisma as any).statystykiUzytkownika.upsert({
        where: { uzytkownikId: dlaUzytkownikaId },
        update: {
          kudosyOtrzymane: { increment: 1 },
          xp: { increment: 10 } // +10 XP za otrzymanie kudos
        },
        create: {
          uzytkownikId: dlaUzytkownikaId,
          kudosyOtrzymane: 1,
          xp: 10
        }
      }),
      // Dodaj historię XP
      (prisma as any).historiaXP.create({
        data: {
          uzytkownikId: dlaUzytkownikaId,
          typ: 'KUDOS_OTRZYMANE',
          xp: 10,
          opis: `Otrzymano kudos od ${kudos.odUzytkownika.imie}`,
          powiazanyId: kudos.id,
          powiazanyTyp: 'kudos'
        }
      })
    ]);

    return NextResponse.json({
      id: kudos.id,
      typ: kudos.typ,
      wiadomosc: kudos.wiadomosc,
      od: kudos.odUzytkownika,
      dla: kudos.dlaUzytkownika,
      data: kudos.createdAt,
    }, { status: 201 });

  } catch (error) {
    console.error('Error creating kudos:', error);
    return NextResponse.json({ error: 'Błąd tworzenia kudos' }, { status: 500 });
  }
}
