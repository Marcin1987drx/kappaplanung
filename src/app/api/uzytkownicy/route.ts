import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { StatusPracownika } from '@prisma/client';

// GET - pobierz wszystkich użytkowników
export async function GET() {
  try {
    const uzytkownicy = await prisma.uzytkownik.findMany({
      include: {
        kwalifikacje: true,
        urlopTygodnie: true,
        komentarzeTygodnie: true,
      },
      orderBy: { imie: 'asc' },
    });

    // Transformacja do formatu zgodnego z frontendem
    const transformed = uzytkownicy.map((u) => ({
      id: u.id,
      imie: u.imie,
      nazwisko: u.nazwisko,
      email: u.email,
      telefon: u.telefon,
      stanowisko: u.stanowisko,
      dataZatrudnienia: u.dataZatrudnienia?.toISOString(),
      kolor: u.kolor,
      status: u.status,
      notatki: u.notatki,
      kwalifikacje: u.kwalifikacje.map((k) => ({
        id: k.id,
        nazwa: k.nazwa,
        dataUzyskania: k.dataUzyskania?.toISOString(),
        dataWaznosci: k.dataWaznosci?.toISOString(),
        poziom: k.poziom,
      })),
      urlopPerKw: u.urlopTygodnie.reduce((acc, ut) => {
        acc[`${ut.rok}_${ut.tydzien}`] = ut.urlop;
        return acc;
      }, {} as Record<string, boolean>),
      komentarzPerKw: u.komentarzeTygodnie.reduce((acc, kt) => {
        acc[`${kt.rok}_${kt.tydzien}`] = kt.komentarz;
        return acc;
      }, {} as Record<string, string>),
    }));

    return NextResponse.json(transformed);
  } catch (error) {
    console.error('Error fetching users:', error);
    return NextResponse.json({ error: 'Błąd pobierania użytkowników' }, { status: 500 });
  }
}

// POST - dodaj nowego użytkownika
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    const uzytkownik = await prisma.uzytkownik.create({
      data: {
        imie: body.imie,
        nazwisko: body.nazwisko,
        email: body.email,
        telefon: body.telefon,
        stanowisko: body.stanowisko,
        dataZatrudnienia: body.dataZatrudnienia ? new Date(body.dataZatrudnienia) : null,
        kolor: body.kolor || '#3b82f6',
        status: (body.status as StatusPracownika) || 'aktywny',
        notatki: body.notatki,
        kwalifikacje: body.kwalifikacje ? {
          create: body.kwalifikacje.map((k: any) => ({
            nazwa: k.nazwa,
            dataUzyskania: k.dataUzyskania ? new Date(k.dataUzyskania) : null,
            dataWaznosci: k.dataWaznosci ? new Date(k.dataWaznosci) : null,
            poziom: k.poziom,
          })),
        } : undefined,
      },
      include: {
        kwalifikacje: true,
      },
    });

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
      urlopPerKw: {},
      komentarzPerKw: {},
    }, { status: 201 });
  } catch (error) {
    console.error('Error creating user:', error);
    return NextResponse.json({ error: 'Błąd tworzenia użytkownika' }, { status: 500 });
  }
}
