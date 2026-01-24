import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { auth } from '@/lib/auth';
import { getISOWeek, getYear } from 'date-fns';

// GET - pobierz zadania planera dla danego tygodnia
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
    const rok = parseInt(searchParams.get('rok') || String(getYear(new Date())));
    const tydzien = parseInt(searchParams.get('tydzien') || String(getISOWeek(new Date())));

    // Pobierz zadania z bazy
    const zadaniaDb = await (prisma as any).zadanieTygodniowe.findMany({
      where: {
        uzytkownikId: konto.uzytkownikId,
        rok,
        tydzien,
      },
      orderBy: [{ dzienTygodnia: 'asc' }, { kolejnosc: 'asc' }],
    });

    // Pobierz projekty powiązane dla nazw i kolorów
    const projektIds = [...new Set(zadaniaDb.filter((z: any) => z.projektId).map((z: any) => z.projektId))];
    const projekty = projektIds.length > 0
      ? await prisma.projekt.findMany({
          where: { id: { in: projektIds as string[] } },
          select: { id: true, nazwa: true, klient: true },
        })
      : [];

    const projektyMap = new Map(projekty.map((p) => [p.id, p]));

    // Transformuj zadania
    const zadania = zadaniaDb.map((z: any) => {
      const projekt = z.projektId ? projektyMap.get(z.projektId) : null;
      // Jeśli powiazanyTyp = 'czesc', to powiazanyId to czescId
      const czescId = z.powiazanyTyp === 'czesc' ? z.powiazanyId : null;
      const czescNazwa = z.powiazanyTyp === 'czesc' ? z.powiazanaNazwa : null;
      
      return {
        id: z.id,
        tytul: z.tytul,
        opis: z.opis,
        priorytet: z.priorytet,
        status: z.status,
        kategoria: z.kategoria,
        termin: z.termin?.toISOString(),
        czasSzacowany: z.czasSzacowany,
        powiazanyId: z.powiazanyId,
        powiazanyTyp: z.powiazanyTyp,
        powiazanaNazwa: z.powiazanaNazwa,
        powiazanyUrl: z.powiazanyUrl,
        czescId, // ID części (jeśli audyt części)
        czescNazwa, // nazwa części
        rok: z.rok,
        tydzien: z.tydzien,
        dzienTygodnia: z.dzienTygodnia,
        kolejnosc: z.kolejnosc,
        projektId: z.projektId,
        projektNazwa: projekt?.nazwa,
        createdAt: z.createdAt?.toISOString(),
        updatedAt: z.updatedAt?.toISOString(),
      };
    });

    return NextResponse.json({ zadania });
  } catch (error) {
    console.error('Błąd pobierania zadań planera:', error);
    return NextResponse.json({ error: 'Błąd serwera' }, { status: 500 });
  }
}

// POST - utwórz nowe zadanie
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
      tytul,
      opis,
      priorytet = 'normalny',
      status = 'do_zrobienia',
      kategoria = 'inne',
      termin,
      czasSzacowany,
      powiazanyId,
      powiazanyTyp,
      powiazanaNazwa,
      powiazanyUrl,
      rok,
      tydzien,
      dzienTygodnia,
      kolejnosc = 0,
      projektId,
      czescId, // ID części projektu
      czescNazwa, // nazwa części
    } = body;

    if (!tytul || !rok || !tydzien) {
      return NextResponse.json({ error: 'Brak wymaganych pól' }, { status: 400 });
    }

    // Jeśli podano czescId, użyj go jako powiazanyId z powiazanyTyp = 'czesc'
    const finalPowiazanyId = czescId || powiazanyId;
    const finalPowiazanyTyp = czescId ? 'czesc' : powiazanyTyp;
    const finalPowiazanaNazwa = czescNazwa || powiazanaNazwa;

    const noweZadanie = await (prisma as any).zadanieTygodniowe.create({
      data: {
        tytul,
        opis,
        priorytet,
        status,
        kategoria,
        termin: termin ? new Date(termin) : null,
        czasSzacowany,
        powiazanyId: finalPowiazanyId,
        powiazanyTyp: finalPowiazanyTyp,
        powiazanaNazwa: finalPowiazanaNazwa,
        powiazanyUrl,
        rok,
        tydzien,
        dzienTygodnia,
        kolejnosc,
        projektId,
        uzytkownikId: konto.uzytkownikId,
      },
    });

    // Jeśli powiazanyTyp = 'czesc', to powiazanyId to czescId
    const respCzescId = noweZadanie.powiazanyTyp === 'czesc' ? noweZadanie.powiazanyId : null;
    const respCzescNazwa = noweZadanie.powiazanyTyp === 'czesc' ? noweZadanie.powiazanaNazwa : null;

    return NextResponse.json({
      id: noweZadanie.id,
      tytul: noweZadanie.tytul,
      opis: noweZadanie.opis,
      priorytet: noweZadanie.priorytet,
      status: noweZadanie.status,
      kategoria: noweZadanie.kategoria,
      termin: noweZadanie.termin?.toISOString(),
      czasSzacowany: noweZadanie.czasSzacowany,
      powiazanyId: noweZadanie.powiazanyId,
      powiazanyTyp: noweZadanie.powiazanyTyp,
      powiazanaNazwa: noweZadanie.powiazanaNazwa,
      powiazanyUrl: noweZadanie.powiazanyUrl,
      czescId: respCzescId,
      czescNazwa: respCzescNazwa,
      rok: noweZadanie.rok,
      tydzien: noweZadanie.tydzien,
      dzienTygodnia: noweZadanie.dzienTygodnia,
      kolejnosc: noweZadanie.kolejnosc,
      projektId: noweZadanie.projektId,
      createdAt: noweZadanie.createdAt?.toISOString(),
      updatedAt: noweZadanie.updatedAt?.toISOString(),
    }, { status: 201 });
  } catch (error) {
    console.error('Błąd tworzenia zadania:', error);
    return NextResponse.json({ error: 'Błąd serwera' }, { status: 500 });
  }
}

// PATCH - aktualizuj zadanie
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
    const { id, ...updates } = body;

    if (!id) {
      return NextResponse.json({ error: 'Brak ID zadania' }, { status: 400 });
    }

    // Sprawdź czy zadanie należy do użytkownika
    const istniejace = await (prisma as any).zadanieTygodniowe.findFirst({
      where: { id, uzytkownikId: konto.uzytkownikId },
    });

    if (!istniejace) {
      return NextResponse.json({ error: 'Nie znaleziono zadania' }, { status: 404 });
    }

    // Przygotuj dane do aktualizacji
    const dataToUpdate: any = {};

    if (updates.tytul !== undefined) dataToUpdate.tytul = updates.tytul;
    if (updates.opis !== undefined) dataToUpdate.opis = updates.opis;
    if (updates.priorytet !== undefined) dataToUpdate.priorytet = updates.priorytet;
    if (updates.status !== undefined) {
      dataToUpdate.status = updates.status;
      if (updates.status === 'wykonane') {
        dataToUpdate.dataWykonania = new Date();
        dataToUpdate.wykonanePrzez = konto.uzytkownikId;
      }
    }
    if (updates.kategoria !== undefined) dataToUpdate.kategoria = updates.kategoria;
    if (updates.termin !== undefined) dataToUpdate.termin = updates.termin ? new Date(updates.termin) : null;
    if (updates.czasSzacowany !== undefined) dataToUpdate.czasSzacowany = updates.czasSzacowany;
    if (updates.czasSpedzony !== undefined) dataToUpdate.czasSpedzony = updates.czasSpedzony;
    if (updates.dzienTygodnia !== undefined) dataToUpdate.dzienTygodnia = updates.dzienTygodnia;
    if (updates.kolejnosc !== undefined) dataToUpdate.kolejnosc = updates.kolejnosc;
    if (updates.powiazanyUrl !== undefined) dataToUpdate.powiazanyUrl = updates.powiazanyUrl;

    const zaktualizowane = await (prisma as any).zadanieTygodniowe.update({
      where: { id },
      data: dataToUpdate,
    });

    return NextResponse.json({
      id: zaktualizowane.id,
      status: zaktualizowane.status,
      dzienTygodnia: zaktualizowane.dzienTygodnia,
      kolejnosc: zaktualizowane.kolejnosc,
      updatedAt: zaktualizowane.updatedAt?.toISOString(),
    });
  } catch (error) {
    console.error('Błąd aktualizacji zadania:', error);
    return NextResponse.json({ error: 'Błąd serwera' }, { status: 500 });
  }
}

// DELETE - usuń zadanie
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

    const body = await request.json();
    const { id } = body;

    if (!id) {
      return NextResponse.json({ error: 'Brak ID zadania' }, { status: 400 });
    }

    // Sprawdź czy zadanie należy do użytkownika
    const istniejace = await (prisma as any).zadanieTygodniowe.findFirst({
      where: { id, uzytkownikId: konto.uzytkownikId },
    });

    if (!istniejace) {
      return NextResponse.json({ error: 'Nie znaleziono zadania' }, { status: 404 });
    }

    await (prisma as any).zadanieTygodniowe.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Błąd usuwania zadania:', error);
    return NextResponse.json({ error: 'Błąd serwera' }, { status: 500 });
  }
}
