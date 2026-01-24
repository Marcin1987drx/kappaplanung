import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import prisma from '@/lib/prisma';
import bcrypt from 'bcryptjs';

export async function PUT(request: Request) {
  try {
    const session = await auth();
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Nie zalogowany' }, { status: 401 });
    }

    const body = await request.json();
    const { obecneHaslo, noweHaslo } = body;

    if (!obecneHaslo || !noweHaslo) {
      return NextResponse.json({ error: 'Brak wymaganych danych' }, { status: 400 });
    }

    // Find account
    const konto = await prisma.konto.findUnique({
      where: { id: session.user.id },
    });

    if (!konto) {
      return NextResponse.json({ error: 'Konto nie znalezione' }, { status: 404 });
    }

    // Verify current password
    const isValid = await bcrypt.compare(obecneHaslo, konto.hasloHash);
    if (!isValid) {
      return NextResponse.json({ error: 'Nieprawidłowe obecne hasło' }, { status: 400 });
    }

    // Validate new password
    if (noweHaslo.length < 8) {
      return NextResponse.json({ error: 'Hasło musi mieć co najmniej 8 znaków' }, { status: 400 });
    }

    // Hash and save new password
    const hasloHash = await bcrypt.hash(noweHaslo, 12);
    await prisma.konto.update({
      where: { id: session.user.id },
      data: { hasloHash },
    });

    // Log the action
    await prisma.logAktywnosci.create({
      data: {
        typAkcji: 'ZMIANA_HASLA',
        modul: 'UZYTKOWNICY',
        opis: 'Użytkownik zmienił hasło',
        kontoId: session.user.id,
        adresIP: request.headers.get('x-forwarded-for') || 'unknown',
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error changing password:', error);
    return NextResponse.json({ error: 'Błąd serwera' }, { status: 500 });
  }
}
