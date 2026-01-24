import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { StatusProjektu, TypProjektu } from '@prisma/client';

// GET - pobierz pojedynczy projekt
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const projekt = await prisma.projekt.findUnique({
      where: { id },
      include: {
        czesci: {
          include: {
            zalaczniki: true,
          },
        },
        uwagiPerKw: true,
      },
    });

    if (!projekt) {
      return NextResponse.json({ error: 'Projekt nie znaleziony' }, { status: 404 });
    }

    return NextResponse.json({
      id: projekt.id,
      nazwa: projekt.nazwa,
      klient: projekt.klient,
      status: projekt.status,
      typ: projekt.typ,
      start: projekt.start?.toISOString(),
      koniec: projekt.koniec?.toISOString(),
      kw: projekt.kw,
      czasPrzewidywany: projekt.czasPrzewidywany,
      uwagi: projekt.uwagi,
      czesci: projekt.czesci.map((c) => ({
        id: c.id,
        nazwa: c.nazwa,
        sapNumer: c.sapNumer,
        iloscAudyt: c.iloscAudyt,
        czasAudyt: c.czasAudyt,
        iloscPrzyczepnosc: c.iloscPrzyczepnosc,
        czasPrzyczepnosc: c.czasPrzyczepnosc,
        zdjecie: c.zdjecie,
        zalaczniki: c.zalaczniki.map((z) => ({
          id: z.id,
          nazwa: z.nazwa,
          typ: z.typ,
          data: z.data,
          rozmiar: z.rozmiar,
        })),
      })),
      uwagiPerKw: projekt.uwagiPerKw.reduce((acc, u) => {
        acc[`${u.rok}_${u.tydzien}`] = u.uwaga;
        return acc;
      }, {} as Record<string, string>),
    });
  } catch (error) {
    console.error('Error fetching project:', error);
    return NextResponse.json({ error: 'Błąd pobierania projektu' }, { status: 500 });
  }
}

// PUT - zaktualizuj projekt
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();

    const projekt = await prisma.projekt.update({
      where: { id },
      data: {
        nazwa: body.nazwa,
        klient: body.klient,
        status: body.status as StatusProjektu,
        typ: body.typ as TypProjektu,
        start: body.start ? new Date(body.start) : null,
        koniec: body.koniec ? new Date(body.koniec) : null,
        kw: body.kw,
        czasPrzewidywany: body.czasPrzewidywany,
        uwagi: body.uwagi,
      },
      include: {
        czesci: {
          include: {
            zalaczniki: true,
          },
        },
        uwagiPerKw: true,
      },
    });

    // Aktualizacja uwag per KW
    if (body.uwagiPerKw) {
      for (const [key, value] of Object.entries(body.uwagiPerKw)) {
        const [rok, tydzien] = key.split('_').map(Number);
        if (value) {
          await prisma.uwagaProjektKw.upsert({
            where: {
              projektId_rok_tydzien: { projektId: id, rok, tydzien },
            },
            update: { uwaga: value as string },
            create: { projektId: id, rok, tydzien, uwaga: value as string },
          });
        }
      }
    }

    return NextResponse.json({
      id: projekt.id,
      nazwa: projekt.nazwa,
      klient: projekt.klient,
      status: projekt.status,
      typ: projekt.typ,
      start: projekt.start?.toISOString(),
      koniec: projekt.koniec?.toISOString(),
      kw: projekt.kw,
      czasPrzewidywany: projekt.czasPrzewidywany,
      uwagi: projekt.uwagi,
      czesci: projekt.czesci.map((c) => ({
        id: c.id,
        nazwa: c.nazwa,
        sapNumer: c.sapNumer,
        iloscAudyt: c.iloscAudyt,
        czasAudyt: c.czasAudyt,
        iloscPrzyczepnosc: c.iloscPrzyczepnosc,
        czasPrzyczepnosc: c.czasPrzyczepnosc,
        zdjecie: c.zdjecie,
        zalaczniki: c.zalaczniki.map((z) => ({
          id: z.id,
          nazwa: z.nazwa,
          typ: z.typ,
          data: z.data,
          rozmiar: z.rozmiar,
        })),
      })),
      uwagiPerKw: body.uwagiPerKw || {},
    });
  } catch (error) {
    console.error('Error updating project:', error);
    return NextResponse.json({ error: 'Błąd aktualizacji projektu' }, { status: 500 });
  }
}

// DELETE - usuń projekt
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    await prisma.projekt.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting project:', error);
    return NextResponse.json({ error: 'Błąd usuwania projektu' }, { status: 500 });
  }
}
