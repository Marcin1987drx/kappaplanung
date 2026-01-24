import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { TypZadania } from '@prisma/client';

// GET - pobierz pojedyncze przypisanie
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const przypisanie = await prisma.przypisanie.findUnique({
      where: { id },
      include: {
        projekt: true,
        uzytkownik: true,
        czesc: true,
      },
    });

    if (!przypisanie) {
      return NextResponse.json({ error: 'Przypisanie nie znalezione' }, { status: 404 });
    }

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
    });
  } catch (error) {
    console.error('Error fetching assignment:', error);
    return NextResponse.json({ error: 'Błąd pobierania przypisania' }, { status: 500 });
  }
}

// PUT - zaktualizuj przypisanie
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();

    const przypisanie = await prisma.przypisanie.update({
      where: { id },
      data: {
        projektId: body.projektId,
        uzytkownikId: body.uzytkownikId,
        rok: body.rok,
        tydzien: body.tydzien,
        zmiana: body.zmiana,
        typZadania: body.typZadania as TypZadania,
        czescId: body.czescId,
        komentarz: body.komentarz,
      },
    });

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
    });
  } catch (error) {
    console.error('Error updating assignment:', error);
    return NextResponse.json({ error: 'Błąd aktualizacji przypisania' }, { status: 500 });
  }
}

// DELETE - usuń przypisanie
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    await prisma.przypisanie.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting assignment:', error);
    return NextResponse.json({ error: 'Błąd usuwania przypisania' }, { status: 500 });
  }
}
