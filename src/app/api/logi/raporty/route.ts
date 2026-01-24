import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { generujRaportAudytowy } from '@/lib/audit-logger';
import { sprawdzDostep } from '@/lib/auth-service';
import { prisma } from '@/lib/prisma';

// GET - pobierz wszystkie raporty audytowe
export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: 'Nie zalogowano' }, { status: 401 });
    }

    const maDostep = await sprawdzDostep(session.user.id, 'raporty', 'odczyt');
    if (!maDostep) {
      return NextResponse.json({ error: 'Brak uprawnień' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const strona = parseInt(searchParams.get('strona') || '1');
    const naStrone = parseInt(searchParams.get('naStrone') || '20');

    const [raporty, total] = await Promise.all([
      prisma.raportAudytowy.findMany({
        orderBy: { createdAt: 'desc' },
        skip: (strona - 1) * naStrone,
        take: naStrone,
      }),
      prisma.raportAudytowy.count(),
    ]);

    return NextResponse.json({
      raporty: raporty.map(r => ({
        ...r,
        statystykiPerModul: JSON.parse(r.statystykiPerModul),
        statystykiPerUzytkownik: JSON.parse(r.statystykiPerUzytkownik),
        anomalie: r.anomalie ? JSON.parse(r.anomalie) : null,
      })),
      paginacja: {
        strona,
        naStrone,
        total,
        stron: Math.ceil(total / naStrone),
      },
    });
  } catch (error) {
    console.error('Błąd pobierania raportów:', error);
    return NextResponse.json({ error: 'Błąd pobierania raportów' }, { status: 500 });
  }
}

// POST - generuj nowy raport audytowy
export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: 'Nie zalogowano' }, { status: 401 });
    }

    const maDostep = await sprawdzDostep(session.user.id, 'raporty', 'zapis');
    if (!maDostep) {
      return NextResponse.json({ error: 'Brak uprawnień' }, { status: 403 });
    }

    const body = await request.json();
    const { dataOd, dataDo } = body;

    if (!dataOd || !dataDo) {
      return NextResponse.json(
        { error: 'Data od i data do są wymagane' },
        { status: 400 }
      );
    }

    const raport = await generujRaportAudytowy(
      new Date(dataOd),
      new Date(dataDo),
      `${session.user.imie} ${session.user.nazwisko}`
    );

    return NextResponse.json({
      ...raport,
      statystykiPerModul: JSON.parse(raport.statystykiPerModul),
      statystykiPerUzytkownik: JSON.parse(raport.statystykiPerUzytkownik),
      anomalie: raport.anomalie ? JSON.parse(raport.anomalie) : null,
    });
  } catch (error) {
    console.error('Błąd generowania raportu:', error);
    return NextResponse.json({ error: 'Błąd generowania raportu' }, { status: 500 });
  }
}
