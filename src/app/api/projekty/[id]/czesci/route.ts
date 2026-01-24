import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

// POST - dodaj nową część do projektu
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: projektId } = await params;
    const body = await request.json();

    const czesc = await prisma.czescProjektu.create({
      data: {
        projektId,
        nazwa: body.nazwa,
        sapNumer: body.sapNumer,
        iloscAudyt: body.iloscAudyt || 0,
        czasAudyt: body.czasAudyt || 0,
        iloscPrzyczepnosc: body.iloscPrzyczepnosc || 0,
        czasPrzyczepnosc: body.czasPrzyczepnosc || 0,
        zdjecie: body.zdjecie,
      },
    });

    return NextResponse.json({
      id: czesc.id,
      nazwa: czesc.nazwa,
      sapNumer: czesc.sapNumer,
      iloscAudyt: czesc.iloscAudyt,
      czasAudyt: czesc.czasAudyt,
      iloscPrzyczepnosc: czesc.iloscPrzyczepnosc,
      czasPrzyczepnosc: czesc.czasPrzyczepnosc,
      zdjecie: czesc.zdjecie,
      zalaczniki: [],
    }, { status: 201 });
  } catch (error) {
    console.error('Error creating part:', error);
    return NextResponse.json({ error: 'Błąd tworzenia części' }, { status: 500 });
  }
}
