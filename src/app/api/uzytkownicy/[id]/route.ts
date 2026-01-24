import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { StatusPracownika } from '@prisma/client';

// GET - pobierz pojedynczego użytkownika
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    
    const uzytkownik = await prisma.uzytkownik.findUnique({
      where: { id },
      include: {
        kwalifikacje: true,
        urlopTygodnie: true,
        komentarzeTygodnie: true,
      },
    });

    if (!uzytkownik) {
      return NextResponse.json({ error: 'Użytkownik nie znaleziony' }, { status: 404 });
    }

    return NextResponse.json({
      id: uzytkownik.id,
      imie: uzytkownik.imie,
      nazwisko: uzytkownik.nazwisko,
      email: uzytkownik.email,
      telefon: uzytkownik.telefon,
      stanowisko: uzytkownik.stanowisko,
      dataZatrudnienia: uzytkownik.dataZatrudnienia?.toISOString(),
      kolor: uzytkownik.kolor,
      status: uzytkownik.status,
      notatki: uzytkownik.notatki,
      kwalifikacje: uzytkownik.kwalifikacje.map((k) => ({
        id: k.id,
        nazwa: k.nazwa,
        dataUzyskania: k.dataUzyskania?.toISOString(),
        dataWaznosci: k.dataWaznosci?.toISOString(),
        poziom: k.poziom,
      })),
      urlopPerKw: uzytkownik.urlopTygodnie.reduce((acc, ut) => {
        acc[`${ut.rok}_${ut.tydzien}`] = ut.urlop;
        return acc;
      }, {} as Record<string, boolean>),
      komentarzPerKw: uzytkownik.komentarzeTygodnie.reduce((acc, kt) => {
        acc[`${kt.rok}_${kt.tydzien}`] = kt.komentarz;
        return acc;
      }, {} as Record<string, string>),
    });
  } catch (error) {
    console.error('Error fetching user:', error);
    return NextResponse.json({ error: 'Błąd pobierania użytkownika' }, { status: 500 });
  }
}

// PUT - zaktualizuj użytkownika
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();

    const uzytkownik = await prisma.uzytkownik.update({
      where: { id },
      data: {
        imie: body.imie,
        nazwisko: body.nazwisko,
        email: body.email,
        telefon: body.telefon,
        stanowisko: body.stanowisko,
        dataZatrudnienia: body.dataZatrudnienia ? new Date(body.dataZatrudnienia) : null,
        kolor: body.kolor,
        status: body.status as StatusPracownika,
        notatki: body.notatki,
      },
      include: {
        kwalifikacje: true,
        urlopTygodnie: true,
        komentarzeTygodnie: true,
      },
    });

    // Aktualizacja urlopów
    if (body.urlopPerKw) {
      for (const [key, value] of Object.entries(body.urlopPerKw)) {
        const [rok, tydzien] = key.split('_').map(Number);
        await prisma.urlopTydzien.upsert({
          where: {
            uzytkownikId_rok_tydzien: { uzytkownikId: id, rok, tydzien },
          },
          update: { urlop: value as boolean },
          create: { uzytkownikId: id, rok, tydzien, urlop: value as boolean },
        });
      }
    }

    // Aktualizacja komentarzy
    if (body.komentarzPerKw) {
      for (const [key, value] of Object.entries(body.komentarzPerKw)) {
        const [rok, tydzien] = key.split('_').map(Number);
        if (value) {
          await prisma.komentarzTydzien.upsert({
            where: {
              uzytkownikId_rok_tydzien: { uzytkownikId: id, rok, tydzien },
            },
            update: { komentarz: value as string },
            create: { uzytkownikId: id, rok, tydzien, komentarz: value as string },
          });
        }
      }
    }

    return NextResponse.json({
      id: uzytkownik.id,
      imie: uzytkownik.imie,
      nazwisko: uzytkownik.nazwisko,
      email: uzytkownik.email,
      telefon: uzytkownik.telefon,
      stanowisko: uzytkownik.stanowisko,
      dataZatrudnienia: uzytkownik.dataZatrudnienia?.toISOString(),
      kolor: uzytkownik.kolor,
      status: uzytkownik.status,
      notatki: uzytkownik.notatki,
      kwalifikacje: uzytkownik.kwalifikacje.map((k) => ({
        id: k.id,
        nazwa: k.nazwa,
        dataUzyskania: k.dataUzyskania?.toISOString(),
        dataWaznosci: k.dataWaznosci?.toISOString(),
        poziom: k.poziom,
      })),
      urlopPerKw: body.urlopPerKw || {},
      komentarzPerKw: body.komentarzPerKw || {},
    });
  } catch (error) {
    console.error('Error updating user:', error);
    return NextResponse.json({ error: 'Błąd aktualizacji użytkownika' }, { status: 500 });
  }
}

// DELETE - usuń użytkownika
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    
    await prisma.uzytkownik.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting user:', error);
    return NextResponse.json({ error: 'Błąd usuwania użytkownika' }, { status: 500 });
  }
}
