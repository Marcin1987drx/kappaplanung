import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

// GET - pobierz powiadomienia użytkownika
export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: 'Nie zalogowano' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const tylkoNieprzeczytane = searchParams.get('nieprzeczytane') === 'true';
    const limit = parseInt(searchParams.get('limit') || '50');

    const where: { kontoId: string; przeczytane?: boolean } = {
      kontoId: session.user.id,
    };

    if (tylkoNieprzeczytane) {
      where.przeczytane = false;
    }

    const [powiadomienia, licznikNieprzeczytanych] = await Promise.all([
      prisma.powiadomienie.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: limit,
      }),
      prisma.powiadomienie.count({
        where: { kontoId: session.user.id, przeczytane: false },
      }),
    ]);

    return NextResponse.json({
      powiadomienia,
      nieprzeczytane: licznikNieprzeczytanych,
    });
  } catch (error) {
    console.error('Błąd pobierania powiadomień:', error);
    return NextResponse.json({ error: 'Błąd pobierania powiadomień' }, { status: 500 });
  }
}

// POST - utwórz nowe powiadomienie (systemowe lub dla użytkownika)
export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: 'Nie zalogowano' }, { status: 401 });
    }

    const body = await request.json();
    const { typ, tytul, tresc, link, kontoId, typZasobu, idZasobu } = body;

    // Tylko admin/manager może tworzyć powiadomienia dla innych
    if (kontoId && kontoId !== session.user.id) {
      if (!['admin', 'manager'].includes(session.user.rola)) {
        return NextResponse.json({ error: 'Brak uprawnień' }, { status: 403 });
      }
    }

    const powiadomienie = await prisma.powiadomienie.create({
      data: {
        typ: typ || 'INFO',
        tytul,
        tresc,
        link,
        typZasobu,
        idZasobu,
        kontoId: kontoId || session.user.id,
      },
    });

    return NextResponse.json(powiadomienie);
  } catch (error) {
    console.error('Błąd tworzenia powiadomienia:', error);
    return NextResponse.json({ error: 'Błąd tworzenia powiadomienia' }, { status: 500 });
  }
}

// PUT - oznacz powiadomienia jako przeczytane
export async function PUT(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: 'Nie zalogowano' }, { status: 401 });
    }

    const body = await request.json();
    const { ids, wszystkie } = body;

    if (wszystkie) {
      // Oznacz wszystkie jako przeczytane
      await prisma.powiadomienie.updateMany({
        where: { kontoId: session.user.id, przeczytane: false },
        data: { przeczytane: true, dataPrzeczytania: new Date() },
      });
    } else if (ids && Array.isArray(ids)) {
      // Oznacz wybrane jako przeczytane
      await prisma.powiadomienie.updateMany({
        where: { 
          id: { in: ids }, 
          kontoId: session.user.id,
        },
        data: { przeczytane: true, dataPrzeczytania: new Date() },
      });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Błąd aktualizacji powiadomień:', error);
    return NextResponse.json({ error: 'Błąd aktualizacji powiadomień' }, { status: 500 });
  }
}

// DELETE - usuń stare powiadomienia
export async function DELETE(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: 'Nie zalogowano' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const starszeNiz = parseInt(searchParams.get('starszeNizDni') || '30');

    const dataGraniczna = new Date();
    dataGraniczna.setDate(dataGraniczna.getDate() - starszeNiz);

    const result = await prisma.powiadomienie.deleteMany({
      where: {
        kontoId: session.user.id,
        przeczytane: true,
        createdAt: { lt: dataGraniczna },
      },
    });

    return NextResponse.json({ usunieto: result.count });
  } catch (error) {
    console.error('Błąd usuwania powiadomień:', error);
    return NextResponse.json({ error: 'Błąd usuwania powiadomień' }, { status: 500 });
  }
}
