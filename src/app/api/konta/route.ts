import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { sprawdzDostep, utworzKonto, zmienRole, zarzadzajBlokada } from '@/lib/auth-service';
import { logCRUD } from '@/lib/audit-logger';

// GET - pobierz listę kont (admin/manager)
export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: 'Nie zalogowano' }, { status: 401 });
    }

    const maDostep = await sprawdzDostep(session.user.id, 'uzytkownicy', 'odczyt');
    if (!maDostep) {
      return NextResponse.json({ error: 'Brak uprawnień' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const strona = parseInt(searchParams.get('strona') || '1');
    const naStrone = parseInt(searchParams.get('naStrone') || '20');
    const szukaj = searchParams.get('szukaj') || undefined;
    const rola = searchParams.get('rola') || undefined;
    const status = searchParams.get('status') || undefined;

    const where: Record<string, unknown> = {};

    if (szukaj) {
      where.OR = [
        { email: { contains: szukaj } },
        { uzytkownik: { imie: { contains: szukaj } } },
        { uzytkownik: { nazwisko: { contains: szukaj } } },
      ];
    }

    if (rola) where.rola = rola;
    if (status) where.statusKonta = status;

    const [konta, total] = await Promise.all([
      prisma.konto.findMany({
        where,
        include: {
          uzytkownik: {
            select: {
              id: true,
              imie: true,
              nazwisko: true,
              telefon: true,
              stanowisko: true,
              status: true,
              kolor: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip: (strona - 1) * naStrone,
        take: naStrone,
      }),
      prisma.konto.count({ where }),
    ]);

    // Ukryj wrażliwe dane
    const bezpieczneKonta = konta.map(({ hasloHash, sekret2FA, tokenAktywacyjny, tokenResetuHasla, ...rest }) => rest);

    return NextResponse.json({
      konta: bezpieczneKonta,
      paginacja: {
        strona,
        naStrone,
        total,
        stron: Math.ceil(total / naStrone),
      },
    });
  } catch (error) {
    console.error('Błąd pobierania kont:', error);
    return NextResponse.json({ error: 'Błąd pobierania kont' }, { status: 500 });
  }
}

// POST - utwórz nowe konto (admin/manager)
export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: 'Nie zalogowano' }, { status: 401 });
    }

    const maDostep = await sprawdzDostep(session.user.id, 'uzytkownicy', 'zapis');
    if (!maDostep) {
      return NextResponse.json({ error: 'Brak uprawnień' }, { status: 403 });
    }

    const body = await request.json();
    const { email, haslo, rola, imie, nazwisko, telefon, stanowisko } = body;

    // Tylko admin może tworzyć konta admin
    if (rola === 'admin' && session.user.rola !== 'admin') {
      return NextResponse.json({ error: 'Tylko admin może tworzyć konta administratorów' }, { status: 403 });
    }

    const { konto, tokenAktywacyjny } = await utworzKonto(
      { email, haslo, rola, imie, nazwisko, telefon, stanowisko },
      session.user.id
    );

    return NextResponse.json({
      success: true,
      konto: {
        id: konto.id,
        email: konto.email,
        rola: konto.rola,
        statusKonta: konto.statusKonta,
        uzytkownik: konto.uzytkownik,
      },
      // Tylko w development
      ...(process.env.NODE_ENV === 'development' && { tokenAktywacyjny }),
    });
  } catch (error) {
    console.error('Błąd tworzenia konta:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Błąd tworzenia konta' },
      { status: 500 }
    );
  }
}
