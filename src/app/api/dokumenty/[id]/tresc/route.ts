import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

// GET - pobierz pełną treść dokumentu
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    
    const dokument = await prisma.dokument.findUnique({
      where: { id },
      select: {
        id: true,
        nazwa: true,
        trescPelna: true,
      },
    });

    if (!dokument) {
      return NextResponse.json(
        { error: 'Dokument nie znaleziony' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      id: dokument.id,
      nazwa: dokument.nazwa,
      trescPelna: dokument.trescPelna,
    });
  } catch (error) {
    console.error('Błąd pobierania treści dokumentu:', error);
    return NextResponse.json(
      { error: 'Błąd pobierania treści' },
      { status: 500 }
    );
  }
}
