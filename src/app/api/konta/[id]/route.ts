import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { sprawdzDostep, zmienRole, zarzadzajBlokada } from '@/lib/auth-service';
import { logCRUD } from '@/lib/audit-logger';

// GET - pobierz szczegóły konta
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: 'Nie zalogowano' }, { status: 401 });
    }

    const { id } = await params;

    // Użytkownik może zobaczyć swoje konto lub mieć uprawnienia do zarządzania
    const czyWlasneKonto = session.user.id === id;
    if (!czyWlasneKonto) {
      const maDostep = await sprawdzDostep(session.user.id, 'uzytkownicy', 'odczyt');
      if (!maDostep) {
        return NextResponse.json({ error: 'Brak uprawnień' }, { status: 403 });
      }
    }

    const konto = await prisma.konto.findUnique({
      where: { id },
      include: {
        uzytkownik: true,
        ustawieniaDostepuModulow: true,
      },
    });

    if (!konto) {
      return NextResponse.json({ error: 'Nie znaleziono konta' }, { status: 404 });
    }

    // Ukryj wrażliwe dane
    const { hasloHash, sekret2FA, tokenAktywacyjny, tokenResetuHasla, ...bezpieczneKonto } = konto;

    return NextResponse.json(bezpieczneKonto);
  } catch (error) {
    console.error('Błąd pobierania konta:', error);
    return NextResponse.json({ error: 'Błąd pobierania konta' }, { status: 500 });
  }
}

// PUT - aktualizuj konto
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: 'Nie zalogowano' }, { status: 401 });
    }

    const { id } = await params;
    const body = await request.json();

    // Użytkownik może edytować swoje ustawienia lub mieć uprawnienia
    const czyWlasneKonto = session.user.id === id;
    if (!czyWlasneKonto) {
      const maDostep = await sprawdzDostep(session.user.id, 'uzytkownicy', 'zapis');
      if (!maDostep) {
        return NextResponse.json({ error: 'Brak uprawnień' }, { status: 403 });
      }
    }

    const { rola, statusKonta, motyw, jezyk, powiadomieniaEmail, powiadomieniaInApp, blokuj, powodBlokady } = body;

    // Zmiana roli - tylko admin
    if (rola !== undefined) {
      await zmienRole(id, rola, session.user.id);
    }

    // Blokada - tylko admin/manager
    if (blokuj !== undefined) {
      await zarzadzajBlokada(id, blokuj, session.user.id, powodBlokady);
    }

    // Aktualizacja innych pól
    const updateData: Record<string, unknown> = {};
    if (motyw !== undefined) updateData.motyw = motyw;
    if (jezyk !== undefined) updateData.jezyk = jezyk;
    if (powiadomieniaEmail !== undefined) updateData.powiadomieniaEmail = powiadomieniaEmail;
    if (powiadomieniaInApp !== undefined) updateData.powiadomieniaInApp = powiadomieniaInApp;

    if (Object.keys(updateData).length > 0) {
      await prisma.konto.update({
        where: { id },
        data: updateData,
      });

      await logCRUD({
        kontoId: session.user.id,
        emailUzytkownika: session.user.email,
        imieNazwisko: `${session.user.imie} ${session.user.nazwisko}`,
        rola: session.user.rola,
        akcja: 'AKTUALIZACJA',
        modul: 'UZYTKOWNICY',
        typZasobu: 'Konto',
        idZasobu: id,
        stanPo: updateData,
      });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Błąd aktualizacji konta:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Błąd aktualizacji konta' },
      { status: 500 }
    );
  }
}

// DELETE - usuń konto (admin only)
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: 'Nie zalogowano' }, { status: 401 });
    }

    if (session.user.rola !== 'admin') {
      return NextResponse.json({ error: 'Tylko admin może usuwać konta' }, { status: 403 });
    }

    const { id } = await params;

    // Nie można usunąć własnego konta
    if (session.user.id === id) {
      return NextResponse.json({ error: 'Nie można usunąć własnego konta' }, { status: 400 });
    }

    const konto = await prisma.konto.findUnique({
      where: { id },
      include: { uzytkownik: true },
    });

    if (!konto) {
      return NextResponse.json({ error: 'Nie znaleziono konta' }, { status: 404 });
    }

    // Usuń konto (użytkownik pozostaje w systemie)
    await prisma.konto.delete({
      where: { id },
    });

    await logCRUD({
      kontoId: session.user.id,
      emailUzytkownika: session.user.email,
      imieNazwisko: `${session.user.imie} ${session.user.nazwisko}`,
      rola: session.user.rola,
      akcja: 'USUNIECIE',
      modul: 'UZYTKOWNICY',
      typZasobu: 'Konto',
      idZasobu: id,
      nazwaZasobu: konto.email,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Błąd usuwania konta:', error);
    return NextResponse.json({ error: 'Błąd usuwania konta' }, { status: 500 });
  }
}
