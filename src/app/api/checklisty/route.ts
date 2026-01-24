import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

// GET - pobierz wszystkie checklisty
export async function GET() {
  try {
    const checklisty = await prisma.checklista.findMany({
      include: {
        pytania: {
          orderBy: { kolejnosc: 'asc' },
        },
      },
      orderBy: { nazwa: 'asc' },
    });

    const transformed = checklisty.map((c) => ({
      id: c.id,
      nazwa: c.nazwa,
      opis: c.opis,
      kategoria: c.kategoria,
      aktywna: c.aktywna,
      pytania: c.pytania.map((p) => ({
        id: p.id,
        tresc: p.tresc,
        kolejnosc: p.kolejnosc,
        wymagane: p.wymagane,
        typOdpowiedzi: p.typOdpowiedzi,
      })),
    }));

    return NextResponse.json(transformed);
  } catch (error) {
    console.error('Error fetching checklists:', error);
    return NextResponse.json({ error: 'Błąd pobierania checklist' }, { status: 500 });
  }
}

// POST - dodaj nową checklistę
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const checklista = await prisma.checklista.create({
      data: {
        nazwa: body.nazwa,
        opis: body.opis,
        kategoria: body.kategoria,
        aktywna: body.aktywna ?? true,
        pytania: body.pytania ? {
          create: body.pytania.map((p: any, index: number) => ({
            tresc: p.tresc,
            kolejnosc: p.kolejnosc ?? index,
            wymagane: p.wymagane ?? true,
            typOdpowiedzi: p.typOdpowiedzi ?? 'tak_nie',
          })),
        } : undefined,
      },
      include: {
        pytania: {
          orderBy: { kolejnosc: 'asc' },
        },
      },
    });

    return NextResponse.json({
      id: checklista.id,
      nazwa: checklista.nazwa,
      opis: checklista.opis,
      kategoria: checklista.kategoria,
      aktywna: checklista.aktywna,
      pytania: checklista.pytania.map((p) => ({
        id: p.id,
        tresc: p.tresc,
        kolejnosc: p.kolejnosc,
        wymagane: p.wymagane,
        typOdpowiedzi: p.typOdpowiedzi,
      })),
    }, { status: 201 });
  } catch (error) {
    console.error('Error creating checklist:', error);
    return NextResponse.json({ error: 'Błąd tworzenia checklisty' }, { status: 500 });
  }
}
