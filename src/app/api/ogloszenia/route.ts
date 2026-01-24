import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { auth } from '@/lib/auth';

// GET - pobierz ogłoszenia
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const limit = parseInt(searchParams.get('limit') || '10');
    const offset = parseInt(searchParams.get('offset') || '0');

    const now = new Date();

    const ogloszenia = await prisma.ogloszenie.findMany({
      where: {
        aktywneOd: { lte: now },
        OR: [
          { aktywneDo: null },
          { aktywneDo: { gte: now } }
        ]
      },
      include: {
        autor: {
          select: { id: true, imie: true, nazwisko: true, kolor: true }
        }
      },
      orderBy: [
        { przypiete: 'desc' },
        { createdAt: 'desc' }
      ],
      take: limit,
      skip: offset
    });

    return NextResponse.json(ogloszenia.map(o => ({
      id: o.id,
      typ: o.typ,
      tytul: o.tytul,
      tresc: o.tresc,
      autor: o.autor,
      przypiete: o.przypiete,
      polubienia: JSON.parse(o.polubienia || '[]'),
      liczbaPolubien: o.liczbaPolubien,
      data: o.createdAt,
    })));

  } catch (error) {
    console.error('Error fetching announcements:', error);
    return NextResponse.json({ error: 'Błąd pobierania ogłoszeń' }, { status: 500 });
  }
}

// POST - utwórz ogłoszenie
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
    const { typ = 'informacja', tytul, tresc, przypiete = false, aktywneDo } = body;

    if (!tytul || !tresc) {
      return NextResponse.json({ error: 'Tytuł i treść są wymagane' }, { status: 400 });
    }

    const ogloszenie = await prisma.ogloszenie.create({
      data: {
        autorId: konto.uzytkownikId,
        typ,
        tytul,
        tresc,
        przypiete,
        aktywneDo: aktywneDo ? new Date(aktywneDo) : null,
      },
      include: {
        autor: {
          select: { id: true, imie: true, nazwisko: true, kolor: true }
        }
      }
    });

    return NextResponse.json({
      id: ogloszenie.id,
      typ: ogloszenie.typ,
      tytul: ogloszenie.tytul,
      tresc: ogloszenie.tresc,
      autor: ogloszenie.autor,
      przypiete: ogloszenie.przypiete,
      data: ogloszenie.createdAt,
    }, { status: 201 });

  } catch (error) {
    console.error('Error creating announcement:', error);
    return NextResponse.json({ error: 'Błąd tworzenia ogłoszenia' }, { status: 500 });
  }
}

// PATCH - polub ogłoszenie
export async function PATCH(request: NextRequest) {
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
    const { ogloszenieId, akcja } = body;

    if (!ogloszenieId) {
      return NextResponse.json({ error: 'ID ogłoszenia jest wymagane' }, { status: 400 });
    }

    const ogloszenie = await prisma.ogloszenie.findUnique({
      where: { id: ogloszenieId }
    });

    if (!ogloszenie) {
      return NextResponse.json({ error: 'Nie znaleziono ogłoszenia' }, { status: 404 });
    }

    const polubienia: string[] = JSON.parse(ogloszenie.polubienia || '[]');

    if (akcja === 'polub') {
      if (!polubienia.includes(konto.uzytkownikId)) {
        polubienia.push(konto.uzytkownikId);
      }
    } else if (akcja === 'odlub') {
      const index = polubienia.indexOf(konto.uzytkownikId);
      if (index > -1) {
        polubienia.splice(index, 1);
      }
    }

    await prisma.ogloszenie.update({
      where: { id: ogloszenieId },
      data: {
        polubienia: JSON.stringify(polubienia),
        liczbaPolubien: polubienia.length
      }
    });

    return NextResponse.json({ 
      success: true, 
      liczbaPolubien: polubienia.length,
      polubione: polubienia.includes(konto.uzytkownikId)
    });

  } catch (error) {
    console.error('Error updating announcement:', error);
    return NextResponse.json({ error: 'Błąd aktualizacji ogłoszenia' }, { status: 500 });
  }
}
