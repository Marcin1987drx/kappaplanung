import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

/**
 * GET /api/dokumenty/[id]/related - Znajdź dokumenty powiązane
 * Algorytm:
 * 1. Z tego samego projektu/części
 * 2. Z podobnymi tagami
 * 3. Z tej samej kategorii
 * 4. Z podobnych dat
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: dokumentId } = await params;

    // Pobierz dokument bazowy
    const dokument = await prisma.dokument.findUnique({
      where: { id: dokumentId },
      include: {
        tagi: {
          include: {
            tag: true,
          },
        },
      },
    });

    if (!dokument) {
      return NextResponse.json(
        { error: 'Dokument nie znaleziony' },
        { status: 404 }
      );
    }

    // Znajdź powiązane dokumenty
    const related = await prisma.dokument.findMany({
      where: {
        id: { not: dokumentId }, // Exclude current document
        OR: [
          // Z tego samego projektu
          dokument.projektId ? { projektId: dokument.projektId } : {},
          // Z tej samej części
          dokument.czescId ? { czescId: dokument.czescId } : {},
          // Z tej samej kategorii
          { kategoria: dokument.kategoria },
          // Z podobnymi tagami
          dokument.tagi.length > 0 ? {
            tagi: {
              some: {
                tagId: {
                  in: dokument.tagi.map(dt => dt.tagId),
                },
              },
            },
          } : {},
        ].filter(condition => Object.keys(condition).length > 0), // Usuń puste warunki
      },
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
      },
      take: 20,
    });

    // Oblicz score dopasowania dla każdego dokumentu
    const scored = related.map(doc => {
      let score = 0;
      let reasons: string[] = [];

      // +10 punktów za ten sam projekt
      if (doc.projektId === dokument.projektId && dokument.projektId) {
        score += 10;
        reasons.push('Ten sam projekt');
      }

      // +8 punktów za tę samą część
      if (doc.czescId === dokument.czescId && dokument.czescId) {
        score += 8;
        reasons.push('Ta sama część');
      }

      // +5 punktów za tę samą kategorię
      if (doc.kategoria === dokument.kategoria) {
        score += 5;
        reasons.push('Ta sama kategoria');
      }

      // +2 punkty za każdy wspólny tag
      const docTags = new Set(doc.tagi.map(dt => dt.tagId));
      const commonTags = dokument.tagi.filter(dt => docTags.has(dt.tagId));
      score += commonTags.length * 2;
      if (commonTags.length > 0) {
        reasons.push(`${commonTags.length} wspólnych tagów`);
      }

      // +3 punkty jeśli podobna data utworzenia (±7 dni)
      const daysDiff = Math.abs(
        (doc.createdAt.getTime() - dokument.createdAt.getTime()) / (1000 * 60 * 60 * 24)
      );
      if (daysDiff <= 7) {
        score += 3;
        reasons.push('Podobna data');
      }

      // +1 punkt za ten sam język
      if (doc.jezyk === dokument.jezyk && dokument.jezyk) {
        score += 1;
        reasons.push('Ten sam język');
      }

      // Sprawdź wspólne wyodrębnione numery (normy, SAP)
      if (dokument.wyodrebnioneNumery && doc.wyodrebnioneNumery) {
        try {
          const baseNumbers = new Set(JSON.parse(dokument.wyodrebnioneNumery));
          const docNumbers = JSON.parse(doc.wyodrebnioneNumery);
          const commonNumbers = docNumbers.filter((n: string) => baseNumbers.has(n));
          
          if (commonNumbers.length > 0) {
            score += commonNumbers.length * 3;
            reasons.push(`Wspólne numery: ${commonNumbers.slice(0, 3).join(', ')}`);
          }
        } catch {}
      }

      return {
        ...doc,
        tagi: doc.tagi.map(dt => dt.tag),
        score,
        reasons,
        // Nie zwracaj pełnej treści
        trescPelna: null,
      };
    });

    // Sortuj po score i weź top 10
    const sorted = scored
      .sort((a, b) => b.score - a.score)
      .slice(0, 10);

    return NextResponse.json({
      dokument: {
        id: dokument.id,
        nazwa: dokument.nazwa,
        kategoria: dokument.kategoria,
      },
      related: sorted,
    });
  } catch (error) {
    console.error('Błąd pobierania powiązanych dokumentów:', error);
    return NextResponse.json(
      { error: 'Błąd pobierania powiązanych dokumentów' },
      { status: 500 }
    );
  }
}
