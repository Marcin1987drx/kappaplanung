import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

// GET - pobierz pojedynczy dokument
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const dokument = await prisma.dokument.findUnique({
      where: { id },
      include: {
        tagi: {
          include: {
            tag: true,
          },
        },
        projekt: {
          select: { id: true, nazwa: true, klient: true },
        },
        czesc: {
          select: { id: true, nazwa: true },
        },
        uzytkownik: {
          select: { id: true, imie: true, nazwisko: true },
        },
      },
    });

    if (!dokument) {
      return NextResponse.json(
        { error: 'Dokument nie znaleziony' },
        { status: 404 }
      );
    }

    // Zaktualizuj ostatnie otwarcie (w tle, nie czekaj)
    prisma.dokument.update({
      where: { id },
      data: { ostatnieOtwarcie: new Date() },
    }).catch(() => {});

    return NextResponse.json({
      ...dokument,
      tagi: dokument.tagi.map((dt: { tag: unknown }) => dt.tag),
    });
  } catch (error) {
    console.error('Błąd pobierania dokumentu:', error);
    return NextResponse.json(
      { error: 'Błąd pobierania dokumentu' },
      { status: 500 }
    );
  }
}

// PATCH - aktualizuj dokument
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { nazwa, opis, kategoria, projektId, czescId, uzytkownikId, tagi } = body;

    // Aktualizuj podstawowe dane
    const updateData: any = {};
    if (nazwa !== undefined) updateData.nazwa = nazwa;
    if (opis !== undefined) updateData.opis = opis;
    if (kategoria !== undefined) updateData.kategoria = kategoria;
    if (projektId !== undefined) updateData.projektId = projektId || null;
    if (czescId !== undefined) updateData.czescId = czescId || null;
    if (uzytkownikId !== undefined) updateData.uzytkownikId = uzytkownikId || null;

    // Jeśli podano tagi, zaktualizuj je
    if (tagi !== undefined) {
      // Usuń istniejące powiązania
      await prisma.dokumentTag.deleteMany({
        where: { dokumentId: id },
      });

      // Utwórz/znajdź nowe tagi
      const tagRecords = await Promise.all(
        tagi.map(async (tagNazwa: string) => {
          const normalizedName = tagNazwa.toLowerCase().trim().replace(/^#/, '');
          return prisma.tag.upsert({
            where: { nazwa: normalizedName },
            update: {},
            create: { nazwa: normalizedName },
          });
        })
      );

      // Dodaj nowe powiązania
      await prisma.dokumentTag.createMany({
        data: tagRecords.map((tag) => ({
          dokumentId: id,
          tagId: tag.id,
        })),
      });
    }

    const dokument = await prisma.dokument.update({
      where: { id },
      data: updateData,
      include: {
        tagi: {
          include: {
            tag: true,
          },
        },
        projekt: {
          select: { id: true, nazwa: true },
        },
        czesc: {
          select: { id: true, nazwa: true },
        },
        uzytkownik: {
          select: { id: true, imie: true, nazwisko: true },
        },
      },
    });

    return NextResponse.json({
      ...dokument,
      tagi: dokument.tagi.map((dt) => dt.tag),
    });
  } catch (error) {
    console.error('Błąd aktualizacji dokumentu:', error);
    return NextResponse.json(
      { error: 'Błąd aktualizacji dokumentu' },
      { status: 500 }
    );
  }
}

// DELETE - usuń dokument
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    await prisma.dokument.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Błąd usuwania dokumentu:', error);
    return NextResponse.json(
      { error: 'Błąd usuwania dokumentu' },
      { status: 500 }
    );
  }
}
