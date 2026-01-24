import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { auth } from '@/lib/auth';

// GET - pobierz wnioski urlopowe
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
    const status = searchParams.get('status');
    const wszystkie = searchParams.get('wszystkie') === 'true';

    // Admin/manager widzi wszystkie, pracownik tylko swoje
    const czyMozeWidziecWszystkie = ['admin', 'manager'].includes(konto.rola);
    
    const where: any = {};
    
    if (!wszystkie || !czyMozeWidziecWszystkie) {
      where.wnioskujacyId = konto.uzytkownikId;
    }

    if (status) {
      where.status = status;
    }

    const wnioski = await prisma.wniosekUrlopowy.findMany({
      where,
      include: {
        wnioskujacy: { select: { id: true, imie: true, nazwisko: true } },
        rozpatrujacy: { select: { id: true, imie: true, nazwisko: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    return NextResponse.json(wnioski.map(w => ({
      id: w.id,
      typ: w.typUrlopu,
      dataOd: w.dataOd,
      dataDo: w.dataDo,
      powod: w.powod,
      status: w.status,
      komentarzZatwierdzajacego: w.komentarzRozpatrujacego,
      uzytkownik: w.wnioskujacy ? `${w.wnioskujacy.imie} ${w.wnioskujacy.nazwisko}` : null,
      zatwierdzajacy: w.rozpatrujacy ? `${w.rozpatrujacy.imie} ${w.rozpatrujacy.nazwisko}` : null,
      dataZatwierdzenia: w.dataRozpatrzenia,
      utworzono: w.createdAt,
    })));

  } catch (error) {
    console.error('Error fetching vacation requests:', error);
    return NextResponse.json({ error: 'Błąd pobierania wniosków' }, { status: 500 });
  }
}

// POST - złóż wniosek urlopowy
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
    const { typ, dataOd, dataDo, powod } = body;

    if (!typ || !dataOd || !dataDo) {
      return NextResponse.json({ error: 'Brakujące dane' }, { status: 400 });
    }

    // Sprawdź czy nie ma nakładających się wniosków
    const istniejacy = await prisma.wniosekUrlopowy.findFirst({
      where: {
        wnioskujacyId: konto.uzytkownikId,
        status: { not: 'odrzucony' },
        OR: [
          { dataOd: { lte: new Date(dataDo) }, dataDo: { gte: new Date(dataOd) } },
        ]
      }
    });

    if (istniejacy) {
      return NextResponse.json({ error: 'Masz już wniosek w tym okresie' }, { status: 400 });
    }

    // Oblicz liczbę dni
    const start = new Date(dataOd);
    const end = new Date(dataDo);
    const diffTime = Math.abs(end.getTime() - start.getTime());
    const liczbaDni = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;

    const wniosek = await prisma.wniosekUrlopowy.create({
      data: {
        wnioskujacyId: konto.uzytkownikId!,
        typUrlopu: typ,
        dataOd: new Date(dataOd),
        dataDo: new Date(dataDo),
        liczbaDni,
        powod,
        status: 'oczekujacy',
      }
    });

    return NextResponse.json({
      id: wniosek.id,
      status: 'utworzono',
      message: 'Wniosek urlopowy został złożony',
    });

  } catch (error) {
    console.error('Error creating vacation request:', error);
    return NextResponse.json({ error: 'Błąd tworzenia wniosku' }, { status: 500 });
  }
}

// PATCH - aktualizuj status wniosku (zatwierdzenie/odrzucenie)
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

    // Tylko admin/manager może zatwierdzać
    if (!['admin', 'manager'].includes(konto.rola)) {
      return NextResponse.json({ error: 'Brak uprawnień' }, { status: 403 });
    }

    const body = await request.json();
    const { wniosekId, status, komentarz } = body;

    if (!wniosekId || !status) {
      return NextResponse.json({ error: 'Brakujące dane' }, { status: 400 });
    }

    if (!['zatwierdzony', 'odrzucony'].includes(status)) {
      return NextResponse.json({ error: 'Nieprawidłowy status' }, { status: 400 });
    }

    const wniosek = await prisma.wniosekUrlopowy.update({
      where: { id: wniosekId },
      data: {
        status,
        rozpatrujacyId: konto.uzytkownikId,
        dataRozpatrzenia: new Date(),
        komentarzRozpatrujacego: komentarz,
      }
    });

    return NextResponse.json({
      id: wniosek.id,
      status: wniosek.status,
      message: status === 'zatwierdzony' ? 'Wniosek zatwierdzony' : 'Wniosek odrzucony',
    });

  } catch (error) {
    console.error('Error updating vacation request:', error);
    return NextResponse.json({ error: 'Błąd aktualizacji wniosku' }, { status: 500 });
  }
}

// DELETE - anuluj wniosek (tylko własny i oczekujący)
export async function DELETE(request: NextRequest) {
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
    const wniosekId = searchParams.get('id');

    if (!wniosekId) {
      return NextResponse.json({ error: 'Brak ID wniosku' }, { status: 400 });
    }

    const wniosek = await prisma.wniosekUrlopowy.findUnique({
      where: { id: wniosekId },
    });

    if (!wniosek) {
      return NextResponse.json({ error: 'Nie znaleziono wniosku' }, { status: 404 });
    }

    // Tylko właściciel może anulować, tylko oczekujące
    if (wniosek.wnioskujacyId !== konto.uzytkownikId) {
      return NextResponse.json({ error: 'To nie Twój wniosek' }, { status: 403 });
    }

    if (wniosek.status !== 'oczekujacy') {
      return NextResponse.json({ error: 'Można anulować tylko oczekujące wnioski' }, { status: 400 });
    }

    await prisma.wniosekUrlopowy.delete({
      where: { id: wniosekId },
    });

    return NextResponse.json({
      status: 'anulowano',
      message: 'Wniosek został anulowany',
    });

  } catch (error) {
    console.error('Error deleting vacation request:', error);
    return NextResponse.json({ error: 'Błąd usuwania wniosku' }, { status: 500 });
  }
}
