import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// GET - pobierz wszystkie szablony części
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const projektId = searchParams.get('projektId');
    const material = searchParams.get('material');
    const aktywny = searchParams.get('aktywny');

    const where: Record<string, unknown> = {};
    
    if (projektId) where.projektId = projektId;
    if (material) where.material = material;
    if (aktywny !== null) where.aktywny = aktywny === 'true';

    const szablony = await prisma.szablonCzesciPrzyczepnosc.findMany({
      where,
      include: {
        punktyPomiarowe: {
          orderBy: { kolejnosc: 'asc' }
        },
        _count: {
          select: { testyPrzyczepnosci: true }
        }
      },
      orderBy: { nazwa: 'asc' }
    });

    return NextResponse.json(szablony);
  } catch (error) {
    console.error('Błąd pobierania szablonów:', error);
    return NextResponse.json(
      { error: 'Wystąpił błąd podczas pobierania szablonów' },
      { status: 500 }
    );
  }
}

// POST - utwórz nowy szablon części
export async function POST(request: NextRequest) {
  try {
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
      punktyPomiarowe
    } = body;

    if (!nazwa || tolerancjaGraniczna === undefined || tolerancjaOstrzegawcza === undefined) {
      return NextResponse.json(
        { error: 'Nazwa i tolerancje są wymagane' },
        { status: 400 }
      );
    }

    const szablon = await prisma.szablonCzesciPrzyczepnosc.create({
      data: {
        nazwa,
        sapNumer,
        material: material || 'inne',
        strona,
        tolerancjaGraniczna: parseFloat(tolerancjaGraniczna),
        tolerancjaOstrzegawcza: parseFloat(tolerancjaOstrzegawcza),
        jednostka: jednostka || 'N',
        opis,
        zdjecie,
        projektId,
        punktyPomiarowe: punktyPomiarowe?.length > 0 ? {
          create: punktyPomiarowe.map((p: { nazwa: string; opis?: string; pozycjaX?: number; pozycjaY?: number }, idx: number) => ({
            nazwa: p.nazwa,
            kolejnosc: idx,
            opis: p.opis,
            pozycjaX: p.pozycjaX,
            pozycjaY: p.pozycjaY
          }))
        } : undefined
      },
      include: {
        punktyPomiarowe: {
          orderBy: { kolejnosc: 'asc' }
        }
      }
    });

    return NextResponse.json(szablon, { status: 201 });
  } catch (error) {
    console.error('Błąd tworzenia szablonu:', error);
    return NextResponse.json(
      { error: 'Wystąpił błąd podczas tworzenia szablonu' },
      { status: 500 }
    );
  }
}
