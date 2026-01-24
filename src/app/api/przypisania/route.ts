import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { TypZadania } from '@prisma/client';

// GET - pobierz wszystkie przypisania (opcjonalnie filtruj po roku/tygodniu)
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const rok = searchParams.get('rok');
    const tydzien = searchParams.get('tydzien');
    const uzytkownikId = searchParams.get('uzytkownikId');
    const projektId = searchParams.get('projektId');

    const where: any = {};
    if (rok) where.rok = parseInt(rok);
    if (tydzien) where.tydzien = parseInt(tydzien);
    if (uzytkownikId) where.uzytkownikId = uzytkownikId;
    if (projektId) where.projektId = projektId;

    const przypisania = await prisma.przypisanie.findMany({
      where,
      include: {
        projekt: true,
        uzytkownik: true,
        czesc: true,
      },
      orderBy: [{ rok: 'asc' }, { tydzien: 'asc' }],
    });

    const transformed = przypisania.map((p) => ({
      id: p.id,
      projektId: p.projektId,
      uzytkownikId: p.uzytkownikId,
      rok: p.rok,
      tydzien: p.tydzien,
      zmiana: p.zmiana,
      typZadania: p.typZadania,
      czescId: p.czescId,
      komentarz: p.komentarz,
      // Dodatkowe dane dla wygody frontendu
      projekt: p.projekt ? {
        id: p.projekt.id,
        nazwa: p.projekt.nazwa,
        klient: p.projekt.klient,
      } : null,
      uzytkownik: p.uzytkownik ? {
        id: p.uzytkownik.id,
        imie: p.uzytkownik.imie,
        nazwisko: p.uzytkownik.nazwisko,
        kolor: p.uzytkownik.kolor,
      } : null,
      czesc: p.czesc ? {
        id: p.czesc.id,
        nazwa: p.czesc.nazwa,
      } : null,
    }));

    return NextResponse.json(transformed);
  } catch (error) {
    console.error('Error fetching assignments:', error);
    return NextResponse.json({ error: 'Błąd pobierania przypisań' }, { status: 500 });
  }
}

// POST - dodaj nowe przypisanie
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    console.log('📝 Tworzenie przypisania:', JSON.stringify(body));

    const przypisanie = await prisma.przypisanie.create({
      data: {
        projektId: body.projektId,
        uzytkownikId: body.uzytkownikId,
        rok: body.rok,
        tydzien: body.tydzien,
        zmiana: body.zmiana || 1,
        typZadania: body.typZadania as TypZadania,
        czescId: body.czescId,
        komentarz: body.komentarz,
      },
    });

    console.log('✅ Zapisano przypisanie:', przypisanie.id);
    return NextResponse.json({
      id: przypisanie.id,
      projektId: przypisanie.projektId,
      uzytkownikId: przypisanie.uzytkownikId,
      rok: przypisanie.rok,
      tydzien: przypisanie.tydzien,
      zmiana: przypisanie.zmiana,
      typZadania: przypisanie.typZadania,
      czescId: przypisanie.czescId,
      komentarz: przypisanie.komentarz,
    }, { status: 201 });
  } catch (error) {
    console.error('❌ Error creating assignment:', error);
    return NextResponse.json({ error: 'Błąd tworzenia przypisania' }, { status: 500 });
  }
}
