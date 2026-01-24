import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

// GET - wyszukaj dokumenty po treści
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const query = searchParams.get('q');
    const limit = parseInt(searchParams.get('limit') || '50');

    if (!query || query.length < 2) {
      return NextResponse.json(
        { error: 'Zapytanie musi mieć minimum 2 znaki' },
        { status: 400 }
      );
    }

    // Wyszukiwanie w nazwie, opisie, treści i tagach
    const dokumenty = await prisma.dokument.findMany({
      where: {
        OR: [
          { nazwa: { contains: query } },
          { nazwaPliku: { contains: query } },
          { opis: { contains: query } },
          { trescPelna: { contains: query } },
          {
            tagi: {
              some: {
                tag: {
                  nazwa: { contains: query.toLowerCase() },
                },
              },
            },
          },
        ],
      },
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
      },
      take: limit,
      orderBy: { updatedAt: 'desc' },
    });

    // Dodaj informację o dopasowaniu
    const results = dokumenty.map((dok) => {
      const matches: string[] = [];
      const queryLower = query.toLowerCase();

      if (dok.nazwa.toLowerCase().includes(queryLower)) {
        matches.push('nazwa');
      }
      if (dok.opis?.toLowerCase().includes(queryLower)) {
        matches.push('opis');
      }
      if (dok.trescPelna?.toLowerCase().includes(queryLower)) {
        matches.push('treść');
      }
      if (dok.tagi.some((t) => t.tag.nazwa.includes(queryLower))) {
        matches.push('tag');
      }

      // Wyciągnij fragment tekstu z dopasowaniem (snippet)
      let snippet: string | null = null;
      if (dok.trescPelna) {
        const index = dok.trescPelna.toLowerCase().indexOf(queryLower);
        if (index !== -1) {
          const start = Math.max(0, index - 50);
          const end = Math.min(dok.trescPelna.length, index + query.length + 50);
          snippet = (start > 0 ? '...' : '') + 
                    dok.trescPelna.slice(start, end) + 
                    (end < dok.trescPelna.length ? '...' : '');
        }
      }

      return {
        id: dok.id,
        nazwa: dok.nazwa,
        nazwaPliku: dok.nazwaPliku,
        opis: dok.opis,
        kategoria: dok.kategoria,
        mimeType: dok.mimeType,
        rozmiar: dok.rozmiar,
        miniatura: dok.miniatura,
        tagi: dok.tagi.map((dt) => dt.tag),
        projekt: dok.projekt,
        czesc: dok.czesc,
        createdAt: dok.createdAt,
        matches,
        snippet,
      };
    });

    return NextResponse.json({
      query,
      total: results.length,
      results,
    });
  } catch (error) {
    console.error('Błąd wyszukiwania:', error);
    return NextResponse.json(
      { error: 'Błąd wyszukiwania' },
      { status: 500 }
    );
  }
}
