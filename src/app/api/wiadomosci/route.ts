import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { auth } from '@/lib/auth';

// GET - pobierz wiadomości z kanału
export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Nieautoryzowany' }, { status: 401 });
    }

    const konto = await prisma.konto.findUnique({
      where: { email: session.user.email },
    });

    if (!konto) {
      return NextResponse.json({ error: 'Konto nie znalezione' }, { status: 404 });
    }

    const { searchParams } = new URL(request.url);
    const kanalId = searchParams.get('kanalId');
    const limit = parseInt(searchParams.get('limit') || '50');
    const cursor = searchParams.get('cursor'); // ID ostatniej wiadomości dla paginacji

    // Jeśli nie podano kanału, pobierz wszystkie kanały użytkownika
    if (!kanalId) {
      const kanaly = await prisma.kanalWiadomosci.findMany({
        where: {
          OR: [
            { typ: 'ogolny' },
            { czlonkowie: { some: { kontoId: konto.id } } },
          ],
          archiwum: false,
        },
        include: {
          _count: {
            select: { wiadomosci: true, czlonkowie: true },
          },
          wiadomosci: {
            take: 1,
            orderBy: { createdAt: 'desc' },
            include: {
              autor: {
                select: { id: true, email: true, uzytkownik: { select: { imie: true, nazwisko: true } } },
              },
            },
          },
          czlonkowie: {
            where: { kontoId: konto.id },
            select: { ostatnioOdczytane: true, wyciszony: true },
          },
        },
        orderBy: { updatedAt: 'desc' },
      });

      // Policz nieprzeczytane wiadomości per kanał
      const kanalyWithUnread = await Promise.all(kanaly.map(async (kanal) => {
        const ostatnioOdczytane = kanal.czlonkowie[0]?.ostatnioOdczytane;
        const niepreczytane = ostatnioOdczytane
          ? await prisma.wiadomosc.count({
              where: {
                kanalId: kanal.id,
                createdAt: { gt: ostatnioOdczytane },
                autorId: { not: konto.id },
              },
            })
          : kanal._count.wiadomosci;

        return {
          id: kanal.id,
          nazwa: kanal.nazwa,
          opis: kanal.opis,
          typ: kanal.typ,
          ikona: kanal.ikona,
          kolor: kanal.kolor,
          tylkoOdczyt: kanal.tylkoOdczyt,
          projektId: kanal.projektId,
          liczbaWiadomosci: kanal._count.wiadomosci,
          liczbaCzlonkow: kanal._count.czlonkowie,
          nieprzeczytane: niepreczytane,
          wyciszony: kanal.czlonkowie[0]?.wyciszony || false,
          ostatniaWiadomosc: kanal.wiadomosci[0] || null,
          createdAt: kanal.createdAt,
          updatedAt: kanal.updatedAt,
        };
      }));

      return NextResponse.json({ kanaly: kanalyWithUnread });
    }

    // Pobierz wiadomości z konkretnego kanału
    const where: any = { kanalId };
    if (cursor) {
      where.id = { lt: cursor };
    }

    const wiadomosci = await prisma.wiadomosc.findMany({
      where,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        autor: {
          select: {
            id: true,
            email: true,
            uzytkownik: {
              select: { imie: true, nazwisko: true },
            },
          },
        },
        odpowiedzNa: {
          select: {
            id: true,
            tresc: true,
            autor: {
              select: {
                email: true,
                uzytkownik: { select: { imie: true } },
              },
            },
          },
        },
        zalaczniki: {
          select: {
            id: true,
            nazwa: true,
            mimeType: true,
            rozmiar: true,
            miniatura: true,
            dokumentId: true,
          },
        },
        reakcje: {
          select: {
            emotikon: true,
            kontoId: true,
          },
        },
        wzmianki: {
          select: {
            kontoId: true,
            konto: {
              select: {
                email: true,
                uzytkownik: { select: { imie: true } },
              },
            },
          },
        },
        _count: {
          select: { odpowiedzi: true },
        },
      },
    });

    // Oznacz kanał jako odczytany
    await prisma.czlonekKanalu.updateMany({
      where: {
        kanalId,
        kontoId: konto.id,
      },
      data: {
        ostatnioOdczytane: new Date(),
      },
    });

    // Transformuj reakcje do łatwiejszego formatu
    const wiadomosciWithReakcje = wiadomosci.map((w) => {
      const reakcjeMap: Record<string, string[]> = {};
      w.reakcje.forEach((r) => {
        if (!reakcjeMap[r.emotikon]) {
          reakcjeMap[r.emotikon] = [];
        }
        reakcjeMap[r.emotikon].push(r.kontoId);
      });

      return {
        ...w,
        reakcje: reakcjeMap,
        liczbaOdpowiedzi: w._count.odpowiedzi,
      };
    });

    return NextResponse.json({
      wiadomosci: wiadomosciWithReakcje.reverse(), // Chronologicznie
      hasMore: wiadomosci.length === limit,
    });
  } catch (error) {
    console.error('Błąd pobierania wiadomości:', error);
    return NextResponse.json(
      { error: 'Błąd serwera' },
      { status: 500 }
    );
  }
}

// POST - wyślij nową wiadomość
export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Nieautoryzowany' }, { status: 401 });
    }

    const konto = await prisma.konto.findUnique({
      where: { email: session.user.email },
    });

    if (!konto) {
      return NextResponse.json({ error: 'Konto nie znalezione' }, { status: 404 });
    }

    const body = await request.json();
    const { kanalId, tresc, odpowiedzNaId, priorytet, wzmianki, zalaczniki } = body;

    if (!kanalId || !tresc?.trim()) {
      return NextResponse.json(
        { error: 'Kanał i treść są wymagane' },
        { status: 400 }
      );
    }

    // Sprawdź czy użytkownik może pisać w kanale
    const kanal = await prisma.kanalWiadomosci.findUnique({
      where: { id: kanalId },
      include: {
        czlonkowie: {
          where: { kontoId: konto.id },
        },
      },
    });

    if (!kanal) {
      return NextResponse.json({ error: 'Kanał nie znaleziony' }, { status: 404 });
    }

    if (kanal.tylkoOdczyt && konto.rola !== 'admin' && konto.rola !== 'manager') {
      return NextResponse.json(
        { error: 'Nie masz uprawnień do pisania w tym kanale' },
        { status: 403 }
      );
    }

    // Stwórz wiadomość
    const wiadomosc = await prisma.wiadomosc.create({
      data: {
        tresc: tresc.trim(),
        kanalId,
        autorId: konto.id,
        odpowiedzNaId: odpowiedzNaId || null,
        priorytet: priorytet || 'normalny',
        wzmianki: wzmianki?.length
          ? {
              create: wzmianki.map((kontoId: string) => ({
                kontoId,
              })),
            }
          : undefined,
        zalaczniki: zalaczniki?.length
          ? {
              create: zalaczniki.map((z: any) => ({
                nazwa: z.nazwa,
                nazwaPliku: z.nazwaPliku,
                mimeType: z.mimeType,
                rozmiar: z.rozmiar,
                sciezka: z.sciezka,
                miniatura: z.miniatura,
                dokumentId: z.dokumentId,
              })),
            }
          : undefined,
      },
      include: {
        autor: {
          select: {
            id: true,
            email: true,
            uzytkownik: { select: { imie: true, nazwisko: true } },
          },
        },
        odpowiedzNa: {
          select: {
            id: true,
            tresc: true,
            autor: {
              select: { email: true, uzytkownik: { select: { imie: true } } },
            },
          },
        },
        zalaczniki: true,
        wzmianki: {
          include: {
            konto: {
              select: { email: true, uzytkownik: { select: { imie: true } } },
            },
          },
        },
      },
    });

    // Aktualizuj timestamp kanału
    await prisma.kanalWiadomosci.update({
      where: { id: kanalId },
      data: { updatedAt: new Date() },
    });

    // TODO: Wyślij powiadomienia do wspomnianych użytkowników

    return NextResponse.json(wiadomosc, { status: 201 });
  } catch (error) {
    console.error('Błąd wysyłania wiadomości:', error);
    return NextResponse.json(
      { error: 'Błąd serwera' },
      { status: 500 }
    );
  }
}
