import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { auth } from '@/lib/auth';

// GET - pobierz prośby o zamianę zmian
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
    const typ = searchParams.get('typ'); // 'moje' | 'do_mnie' | 'wszystkie'

    const where: any = {};

    if (typ === 'moje') {
      where.proponującyId = konto.uzytkownikId;
    } else if (typ === 'do_mnie') {
      where.drugaOsobaId = konto.uzytkownikId;
    } else {
      // Pokaż wszystkie gdzie user jest zaangażowany
      where.OR = [
        { proponującyId: konto.uzytkownikId },
        { drugaOsobaId: konto.uzytkownikId },
      ];
    }

    if (status) {
      where.status = status;
    }

    const zamiany = await prisma.zamianaZmiany.findMany({
      where,
      include: {
        proponujący: { select: { id: true, imie: true, nazwisko: true } },
        drugaOsoba: { select: { id: true, imie: true, nazwisko: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 30,
    });

    return NextResponse.json(zamiany.map(z => ({
      id: z.id,
      status: z.status,
      proponujacy: z.proponujący ? `${z.proponujący.imie} ${z.proponujący.nazwisko}` : null,
      drugaOsoba: z.drugaOsoba ? `${z.drugaOsoba.imie} ${z.drugaOsoba.nazwisko}` : null,
      powod: z.powod,
      utworzono: z.createdAt,
    })));

  } catch (error) {
    console.error('Error fetching shift swaps:', error);
    return NextResponse.json({ error: 'Błąd pobierania zamian' }, { status: 500 });
  }
}

// POST - utwórz prośbę o zamianę zmiany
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
      przypisanieProszacegoId, 
      zamieniajacyId, 
      przypisanieZamieniajacegoId, 
      powod 
    } = body;

    if (!przypisanieProszacegoId || !zamieniajacyId) {
      return NextResponse.json({ error: 'Brakujące dane' }, { status: 400 });
    }

    // Sprawdź czy przypisanie należy do użytkownika
    const przypisanie = await prisma.przypisanie.findUnique({
      where: { id: przypisanieProszacegoId },
    });

    if (!przypisanie || przypisanie.uzytkownikId !== konto.uzytkownikId) {
      return NextResponse.json({ error: 'To nie Twoje przypisanie' }, { status: 403 });
    }

    // Sprawdź czy nie ma już prośby dla tego przypisania
    const istniejaca = await prisma.zamianaZmiany.findFirst({
      where: {
        przypisanieProponującegoId: przypisanieProszacegoId,
        status: 'propozycja',
      }
    });

    if (istniejaca) {
      return NextResponse.json({ error: 'Już istnieje prośba dla tej zmiany' }, { status: 400 });
    }

    const zamiana = await prisma.zamianaZmiany.create({
      data: {
        proponującyId: konto.uzytkownikId!,
        drugaOsobaId: zamieniajacyId,
        przypisanieProponującegoId: przypisanieProszacegoId,
        przypisanieDrugiejOsobyId: przypisanieZamieniajacegoId,
        powod,
        status: 'propozycja',
      }
    });

    return NextResponse.json({
      id: zamiana.id,
      status: 'utworzono',
      message: 'Prośba o zamianę została wysłana',
    });

  } catch (error) {
    console.error('Error creating shift swap:', error);
    return NextResponse.json({ error: 'Błąd tworzenia prośby' }, { status: 500 });
  }
}

// PATCH - odpowiedz na prośbę o zamianę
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
    const { zamianaId, akceptuj, odpowiedz } = body;

    if (!zamianaId || akceptuj === undefined) {
      return NextResponse.json({ error: 'Brakujące dane' }, { status: 400 });
    }

    const zamiana = await prisma.zamianaZmiany.findUnique({
      where: { id: zamianaId },
    });

    if (!zamiana) {
      return NextResponse.json({ error: 'Nie znaleziono prośby' }, { status: 404 });
    }

    // Tylko osoba, do której skierowana jest prośba, może odpowiedzieć
    if (zamiana.drugaOsobaId !== konto.uzytkownikId) {
      return NextResponse.json({ error: 'To nie do Ciebie' }, { status: 403 });
    }

    if (zamiana.status !== 'propozycja') {
      return NextResponse.json({ error: 'Prośba została już rozpatrzona' }, { status: 400 });
    }

    if (akceptuj) {
      // Wykonaj zamianę przypisań
      await prisma.$transaction(async (tx) => {
        // Zamień pracowników w przypisaniach
        if (zamiana.przypisanieProponującegoId && zamiana.przypisanieDrugiejOsobyId) {
          // Mamy dwa przypisania - zamień pracowników
          await tx.przypisanie.update({
            where: { id: zamiana.przypisanieProponującegoId },
            data: { uzytkownikId: zamiana.drugaOsobaId },
          });
          await tx.przypisanie.update({
            where: { id: zamiana.przypisanieDrugiejOsobyId },
            data: { uzytkownikId: zamiana.proponującyId },
          });
        } else if (zamiana.przypisanieProponującegoId) {
          // Tylko jedno przypisanie - przeniesienie do drugiej osoby
          await tx.przypisanie.update({
            where: { id: zamiana.przypisanieProponującegoId },
            data: { uzytkownikId: zamiana.drugaOsobaId },
          });
        }

        // Aktualizuj status
        await tx.zamianaZmiany.update({
          where: { id: zamianaId },
          data: {
            status: 'zaakceptowana',
            dataOdpowiedziDrugiejOsoby: new Date(),
          }
        });

        // XP za pomoc koledze!
        await (tx as any).statystykiUzytkownika.upsert({
          where: { uzytkownikId: zamiana.drugaOsobaId },
          update: { xp: { increment: 15 } },
          create: { uzytkownikId: zamiana.drugaOsobaId, xp: 15 },
        });

        await (tx as any).historiaXP.create({
          data: {
            uzytkownikId: zamiana.drugaOsobaId,
            typ: 'ZAMIANA_ZMIANY',
            xp: 15,
            opis: 'Pomoc koledze - zamiana zmiany',
          }
        });
      });

      return NextResponse.json({
        status: 'zaakceptowana',
        message: 'Zamiana zmiany została zaakceptowana',
      });
    } else {
      // Odrzuć
      await prisma.zamianaZmiany.update({
        where: { id: zamianaId },
        data: {
          status: 'odrzucona',
          dataOdpowiedziDrugiejOsoby: new Date(),
        }
      });

      return NextResponse.json({
        status: 'odrzucona',
        message: 'Prośba o zamianę została odrzucona',
      });
    }

  } catch (error) {
    console.error('Error updating shift swap:', error);
    return NextResponse.json({ error: 'Błąd aktualizacji prośby' }, { status: 500 });
  }
}
