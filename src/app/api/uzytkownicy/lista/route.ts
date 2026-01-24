import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { auth } from '@/lib/auth';

// GET - Pobierz listę wszystkich użytkowników do pisania
export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Brak autoryzacji' }, { status: 401 });
    }

    // Pobierz aktualne konto
    const currentKonto = await prisma.konto.findUnique({
      where: { email: session.user.email },
    });

    if (!currentKonto) {
      return NextResponse.json({ error: 'Nie znaleziono konta' }, { status: 404 });
    }

    // Pobierz wszystkie aktywne konta z uzytkownikami oprócz siebie
    const konta = await prisma.konto.findMany({
      where: {
        statusKonta: 'aktywne',
        email: { not: session.user.email },
        uzytkownik: { isNot: null },
      },
      include: {
        uzytkownik: {
          select: {
            id: true,
            imie: true,
            nazwisko: true,
            stanowisko: true,
          },
        },
      },
      orderBy: [
        { uzytkownik: { imie: 'asc' } },
      ],
    });

    // Dla każdego użytkownika sprawdź czy istnieje już prywatny kanał
    const uzytkownicyZKanalami = await Promise.all(
      konta.filter(k => k.uzytkownik).map(async (k) => {
        // Szukaj prywatnego kanału między obecnym użytkownikiem a tym użytkownikiem
        const istniejacyKanal = await prisma.kanalWiadomosci.findFirst({
          where: {
            typ: 'prywatny',
            AND: [
              { czlonkowie: { some: { kontoId: currentKonto.id } } },
              { czlonkowie: { some: { kontoId: k.id } } },
            ],
          },
          select: {
            id: true,
            nazwa: true,
            _count: {
              select: {
                wiadomosci: true,
              },
            },
          },
        });

        return {
          id: k.uzytkownik!.id,
          imie: k.uzytkownik!.imie,
          nazwisko: k.uzytkownik!.nazwisko || '',
          stanowisko: k.uzytkownik!.stanowisko,
          kontoId: k.id,
          email: k.email,
          rola: k.rola,
          istniejacyKanalId: istniejacyKanal?.id || null,
          liczbaWiadomosci: istniejacyKanal?._count.wiadomosci || 0,
        };
      })
    );

    return NextResponse.json(uzytkownicyZKanalami);
  } catch (error) {
    console.error('Błąd pobierania użytkowników:', error);
    return NextResponse.json(
      { error: 'Błąd serwera' },
      { status: 500 }
    );
  }
}
