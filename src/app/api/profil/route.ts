import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import prisma from '@/lib/prisma';

export async function GET() {
  try {
    const session = await auth();
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Nie zalogowany' }, { status: 401 });
    }

    // Find account with user data
    const konto = await prisma.konto.findUnique({
      where: { id: session.user.id },
      include: {
        uzytkownik: true,
      },
    });

    if (!konto) {
      return NextResponse.json({ error: 'Konto nie znalezione' }, { status: 404 });
    }

    return NextResponse.json({
      id: konto.id,
      email: konto.email,
      rola: konto.rola,
      imie: konto.uzytkownik?.imie || '',
      nazwisko: konto.uzytkownik?.nazwisko || '',
      telefon: konto.uzytkownik?.telefon || '',
      stanowisko: konto.uzytkownik?.stanowisko || '',
      kolor: konto.uzytkownik?.kolor || '#3b82f6',
    });
  } catch (error) {
    console.error('Error fetching profile:', error);
    return NextResponse.json({ error: 'Błąd serwera' }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const session = await auth();
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Nie zalogowany' }, { status: 401 });
    }

    const body = await request.json();
    const { imie, nazwisko, telefon, stanowisko } = body;

    // Find account
    const konto = await prisma.konto.findUnique({
      where: { id: session.user.id },
      include: { uzytkownik: true },
    });

    if (!konto) {
      return NextResponse.json({ error: 'Konto nie znalezione' }, { status: 404 });
    }

    // Update user data
    if (konto.uzytkownikId) {
      await prisma.uzytkownik.update({
        where: { id: konto.uzytkownikId },
        data: {
          imie: imie || undefined,
          nazwisko: nazwisko || undefined,
          telefon: telefon || undefined,
          stanowisko: stanowisko || undefined,
        },
      });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error updating profile:', error);
    return NextResponse.json({ error: 'Błąd serwera' }, { status: 500 });
  }
}
