import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// GET - pobierz szablon po ID
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const szablon = await prisma.szablonCzesciPrzyczepnosc.findUnique({
      where: { id },
      include: {
        punktyPomiarowe: {
          orderBy: { kolejnosc: 'asc' }
        },
        testyPrzyczepnosci: {
          include: {
            wyniki: true
          },
          orderBy: { dataTestu: 'desc' },
          take: 10
        }
      }
    });

    if (!szablon) {
      return NextResponse.json(
        { error: 'Szablon nie został znaleziony' },
        { status: 404 }
      );
    }

    return NextResponse.json(szablon);
  } catch (error) {
    console.error('Błąd pobierania szablonu:', error);
    return NextResponse.json(
      { error: 'Wystąpił błąd podczas pobierania szablonu' },
      { status: 500 }
    );
  }
}

// PUT - aktualizuj szablon
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const {
      nazwa,
      sapNumer,
      material,
      strona,
      tolerancjaGraniczna,
      tolerancjaOstrzegawcza,
      jednostka,
      opis,
      zdjecie,
      projektId,
      aktywny,
      punktyPomiarowe
    } = body;

    // Aktualizuj szablon
    const szablon = await prisma.szablonCzesciPrzyczepnosc.update({
      where: { id },
      data: {
        nazwa,
        sapNumer,
        material,
        strona,
        tolerancjaGraniczna: tolerancjaGraniczna !== undefined ? parseFloat(tolerancjaGraniczna) : undefined,
        tolerancjaOstrzegawcza: tolerancjaOstrzegawcza !== undefined ? parseFloat(tolerancjaOstrzegawcza) : undefined,
        jednostka,
        opis,
        zdjecie,
        projektId,
        aktywny
      }
    });

    // Jeśli przekazano punkty pomiarowe, zaktualizuj je
    if (punktyPomiarowe) {
      // Usuń stare punkty
      await prisma.punktPomiarowyPrzyczepnosc.deleteMany({
        where: { szablonId: id }
      });

      // Dodaj nowe punkty
      if (punktyPomiarowe.length > 0) {
        await prisma.punktPomiarowyPrzyczepnosc.createMany({
          data: punktyPomiarowe.map((p: { nazwa: string; opis?: string; pozycjaX?: number; pozycjaY?: number }, idx: number) => ({
            szablonId: id,
            nazwa: p.nazwa,
            kolejnosc: idx,
            opis: p.opis,
            pozycjaX: p.pozycjaX,
            pozycjaY: p.pozycjaY
          }))
        });
      }
    }

    // Pobierz zaktualizowany szablon z punktami
    const zaktualizowanySzablon = await prisma.szablonCzesciPrzyczepnosc.findUnique({
      where: { id },
      include: {
        punktyPomiarowe: {
          orderBy: { kolejnosc: 'asc' }
        }
      }
    });

    return NextResponse.json(zaktualizowanySzablon);
  } catch (error) {
    console.error('Błąd aktualizacji szablonu:', error);
    return NextResponse.json(
      { error: 'Wystąpił błąd podczas aktualizacji szablonu' },
      { status: 500 }
    );
  }
}

// DELETE - usuń szablon
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    await prisma.szablonCzesciPrzyczepnosc.delete({
      where: { id }
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Błąd usuwania szablonu:', error);
    return NextResponse.json(
      { error: 'Wystąpił błąd podczas usuwania szablonu' },
      { status: 500 }
    );
  }
}
