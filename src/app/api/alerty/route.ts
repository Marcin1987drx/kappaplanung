import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { auth } from '@/lib/auth';

// GET - pobierz aktywne alerty dla użytkownika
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
    const wszystkie = searchParams.get('wszystkie') === 'true';
    const now = new Date();

    // Podstawowe filtry
    const whereBase: any = {
      aktywny: true,
      dataOd: { lte: now },
      OR: [
        { dataDo: null },
        { dataDo: { gte: now } },
      ],
    };

    // Filtruj po roli użytkownika
    const alerty = await prisma.alertSystemowy.findMany({
      where: whereBase,
      include: {
        autor: {
          select: {
            email: true,
            uzytkownik: { select: { imie: true, nazwisko: true } },
          },
        },
        potwierdzenia: {
          where: { kontoId: konto.id },
          select: {
            dataPrzeczytania: true,
            dataPotwierdzenia: true,
          },
        },
        _count: {
          select: { potwierdzenia: true },
        },
      },
      orderBy: [
        { przypiety: 'desc' },
        { poziom: 'desc' },
        { createdAt: 'desc' },
      ],
    });

    // Filtruj alerty dla konkretnej roli/konta
    const alertyFiltered = alerty.filter((alert) => {
      // Sprawdź filtr ról
      if (alert.dlaRol) {
        try {
          const role = JSON.parse(alert.dlaRol);
          if (Array.isArray(role) && role.length > 0 && !role.includes(konto.rola)) {
            return false;
          }
        } catch {}
      }

      // Sprawdź filtr kont
      if (alert.dlaKont) {
        try {
          const konta = JSON.parse(alert.dlaKont);
          if (Array.isArray(konta) && konta.length > 0 && !konta.includes(konto.id)) {
            return false;
          }
        } catch {}
      }

      // Jeśli nie wszystkie, pokaż tylko nieprzeczytane/niepotwierdzone
      if (!wszystkie) {
        const potwierdzenie = alert.potwierdzenia[0];
        if (potwierdzenie) {
          // Jeśli alert wymaga potwierdzenia, sprawdź czy potwierdzony
          if (alert.wymagaPotwierdzenia && potwierdzenie.dataPotwierdzenia) {
            return false;
          }
          // Jeśli nie wymaga potwierdzenia, ale został przeczytany
          if (!alert.wymagaPotwierdzenia && potwierdzenie.dataPrzeczytania) {
            return false;
          }
        }
      }

      return true;
    });

    // Formatuj odpowiedź
    const result = alertyFiltered.map((alert) => ({
      id: alert.id,
      tytul: alert.tytul,
      tresc: alert.tresc,
      trescHTML: alert.trescHTML,
      poziom: alert.poziom,
      wymagaPotwierdzenia: alert.wymagaPotwierdzenia,
      przypiety: alert.przypiety,
      linkUrl: alert.linkUrl,
      linkTekst: alert.linkTekst,
      autor: alert.autor,
      liczbaWyswietlen: alert.liczbaWyswietlen,
      liczbaPotwierdzonych: alert._count.potwierdzenia,
      przeczytany: !!alert.potwierdzenia[0]?.dataPrzeczytania,
      potwierdzony: !!alert.potwierdzenia[0]?.dataPotwierdzenia,
      dataOd: alert.dataOd,
      dataDo: alert.dataDo,
      createdAt: alert.createdAt,
    }));

    return NextResponse.json(result);
  } catch (error) {
    console.error('Błąd pobierania alertów:', error);
    return NextResponse.json({ error: 'Błąd serwera' }, { status: 500 });
  }
}

// POST - utwórz nowy alert (tylko admin/manager)
export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Nieautoryzowany' }, { status: 401 });
    }

    const konto = await prisma.konto.findUnique({
      where: { email: session.user.email },
    });

    if (!konto || !['admin', 'manager'].includes(konto.rola)) {
      return NextResponse.json(
        { error: 'Brak uprawnień do tworzenia alertów' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const {
      tytul,
      tresc,
      poziom,
      wymagaPotwierdzenia,
      przypiety,
      dataOd,
      dataDo,
      dlaRol,
      dlaKont,
      linkUrl,
      linkTekst,
    } = body;

    if (!tytul?.trim() || !tresc?.trim()) {
      return NextResponse.json(
        { error: 'Tytuł i treść są wymagane' },
        { status: 400 }
      );
    }

    const alert = await prisma.alertSystemowy.create({
      data: {
        tytul: tytul.trim(),
        tresc: tresc.trim(),
        poziom: poziom || 'info',
        wymagaPotwierdzenia: wymagaPotwierdzenia || false,
        przypiety: przypiety || false,
        dataOd: dataOd ? new Date(dataOd) : new Date(),
        dataDo: dataDo ? new Date(dataDo) : null,
        dlaRol: dlaRol ? JSON.stringify(dlaRol) : null,
        dlaKont: dlaKont ? JSON.stringify(dlaKont) : null,
        linkUrl: linkUrl || null,
        linkTekst: linkTekst || null,
        autorId: konto.id,
      },
      include: {
        autor: {
          select: {
            email: true,
            uzytkownik: { select: { imie: true, nazwisko: true } },
          },
        },
      },
    });

    return NextResponse.json(alert, { status: 201 });
  } catch (error) {
    console.error('Błąd tworzenia alertu:', error);
    return NextResponse.json({ error: 'Błąd serwera' }, { status: 500 });
  }
}
