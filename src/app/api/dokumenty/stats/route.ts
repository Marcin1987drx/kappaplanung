import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

/**
 * GET /api/dokumenty/stats - Statystyki dokumentów
 * Parametry:
 * - projektId (opcjonalny) - statystyki dla konkretnego projektu
 * - czescId (opcjonalny) - statystyki dla konkretnej części
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const projektId = searchParams.get('projektId');
    const czescId = searchParams.get('czescId');

    // Buduj warunki filtrowania
    const where: any = {};
    if (projektId) where.projektId = projektId;
    if (czescId) where.czescId = czescId;

    // Pobierz wszystkie dokumenty z metadanymi
    const dokumenty = await prisma.dokument.findMany({
      where,
      include: {
        tagi: {
          include: {
            tag: true,
          },
        },
      },
    });

    // Oblicz statystyki
    const stats = {
      // Ogólne
      total: dokumenty.length,
      totalSize: dokumenty.reduce((sum, d) => sum + d.rozmiar, 0),
      
      // Po kategoriach
      byCategory: {} as Record<string, number>,
      
      // Po językach
      byLanguage: {} as Record<string, number>,
      
      // Top tagi
      topTags: {} as Record<string, { count: number; kolor: string }>,
      
      // Timeline (ostatnie 30 dni, grupowane po dniach)
      timeline: [] as Array<{ date: string; count: number }>,
      
      // Średnie
      avgPages: 0,
      avgWords: 0,
      
      // Dokumenty z wyodrębnionymi danymi
      documentsWithDates: 0,
      documentsWithNumbers: 0,
      documentsWithKeywords: 0,
      
      // Top wyodrębnione numery (normy, SAP, etc.)
      topNumbers: [] as Array<{ number: string; count: number }>,
      
      // Najczęstsze słowa kluczowe
      topKeywords: [] as Array<{ keyword: string; count: number }>,
    };

    // Zlicz po kategoriach
    dokumenty.forEach(dok => {
      stats.byCategory[dok.kategoria] = (stats.byCategory[dok.kategoria] || 0) + 1;
    });

    // Zlicz po językach
    let totalPages = 0;
    let totalWords = 0;
    let countPages = 0;
    let countWords = 0;
    
    dokumenty.forEach(dok => {
      if (dok.jezyk) {
        stats.byLanguage[dok.jezyk] = (stats.byLanguage[dok.jezyk] || 0) + 1;
      }
      
      if (dok.liczbaStron) {
        totalPages += dok.liczbaStron;
        countPages++;
      }
      
      if (dok.liczbaSlow) {
        totalWords += dok.liczbaSlow;
        countWords++;
      }
      
      if (dok.wyodrebnioneDaty) stats.documentsWithDates++;
      if (dok.wyodrebnioneNumery) stats.documentsWithNumbers++;
      if (dok.kluczoweSlowaAuto) stats.documentsWithKeywords++;
    });

    stats.avgPages = countPages > 0 ? Math.round(totalPages / countPages) : 0;
    stats.avgWords = countWords > 0 ? Math.round(totalWords / countWords) : 0;

    // Top tagi
    const tagCounts = new Map<string, { count: number; kolor: string }>();
    dokumenty.forEach(dok => {
      dok.tagi.forEach(dt => {
        const current = tagCounts.get(dt.tag.nazwa) || { count: 0, kolor: dt.tag.kolor };
        tagCounts.set(dt.tag.nazwa, { count: current.count + 1, kolor: dt.tag.kolor });
      });
    });
    
    // Konwertuj do obiektu, posortuj i weź top 10
    const sortedTags = Array.from(tagCounts.entries())
      .sort((a, b) => b[1].count - a[1].count)
      .slice(0, 10);
    
    sortedTags.forEach(([nazwa, data]) => {
      stats.topTags[nazwa] = data;
    });

    // Timeline (ostatnie 30 dni)
    const now = new Date();
    const timelineMap = new Map<string, number>();
    
    for (let i = 29; i >= 0; i--) {
      const date = new Date(now);
      date.setDate(date.getDate() - i);
      const dateKey = date.toISOString().split('T')[0];
      timelineMap.set(dateKey, 0);
    }
    
    dokumenty.forEach(dok => {
      const dateKey = dok.createdAt.toISOString().split('T')[0];
      if (timelineMap.has(dateKey)) {
        timelineMap.set(dateKey, (timelineMap.get(dateKey) || 0) + 1);
      }
    });
    
    stats.timeline = Array.from(timelineMap.entries()).map(([date, count]) => ({ date, count }));

    // Top numery (normy, SAP, etc.)
    const numberCounts = new Map<string, number>();
    dokumenty.forEach(dok => {
      if (dok.wyodrebnioneNumery) {
        try {
          const numbers = JSON.parse(dok.wyodrebnioneNumery) as string[];
          numbers.forEach(num => {
            numberCounts.set(num, (numberCounts.get(num) || 0) + 1);
          });
        } catch {}
      }
    });
    
    stats.topNumbers = Array.from(numberCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 20)
      .map(([number, count]) => ({ number, count }));

    // Top słowa kluczowe
    const keywordCounts = new Map<string, number>();
    dokumenty.forEach(dok => {
      if (dok.kluczoweSlowaAuto) {
        try {
          const keywords = JSON.parse(dok.kluczoweSlowaAuto) as string[];
          keywords.forEach(kw => {
            keywordCounts.set(kw, (keywordCounts.get(kw) || 0) + 1);
          });
        } catch {}
      }
    });
    
    stats.topKeywords = Array.from(keywordCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 20)
      .map(([keyword, count]) => ({ keyword, count }));

    return NextResponse.json(stats);
  } catch (error) {
    console.error('Błąd pobierania statystyk:', error);
    return NextResponse.json(
      { error: 'Błąd pobierania statystyk dokumentów' },
      { status: 500 }
    );
  }
}
