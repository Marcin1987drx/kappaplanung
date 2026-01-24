import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

// GET - pobierz wszystkie tagi
export async function GET() {
  try {
    const tagi = await prisma.tag.findMany({
      include: {
        _count: {
          select: { dokumenty: true },
        },
      },
      orderBy: { nazwa: 'asc' },
    });

    // Transformuj wynik
    const result = tagi.map((tag) => ({
      id: tag.id,
      nazwa: tag.nazwa,
      kolor: tag.kolor,
      iloscDokumentow: tag._count.dokumenty,
    }));

    return NextResponse.json(result);
  } catch (error) {
    console.error('Błąd pobierania tagów:', error);
    return NextResponse.json(
      { error: 'Błąd pobierania tagów' },
      { status: 500 }
    );
  }
}

// POST - utwórz nowy tag
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { nazwa, kolor } = body;

    if (!nazwa) {
      return NextResponse.json(
        { error: 'Nazwa tagu jest wymagana' },
        { status: 400 }
      );
    }

    const normalizedName = nazwa.toLowerCase().trim().replace(/^#/, '');

    const tag = await prisma.tag.upsert({
      where: { nazwa: normalizedName },
      update: { kolor: kolor || undefined },
      create: {
        nazwa: normalizedName,
        kolor: kolor || '#6b7280',
      },
    });

    return NextResponse.json(tag);
  } catch (error) {
    console.error('Błąd tworzenia tagu:', error);
    return NextResponse.json(
      { error: 'Błąd tworzenia tagu' },
      { status: 500 }
    );
  }
}
