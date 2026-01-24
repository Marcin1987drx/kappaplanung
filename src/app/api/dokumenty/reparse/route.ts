import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { parseDocument, isParseableFile, analyzeDocument, suggestTags } from '@/lib/document-parser';

// POST - ponownie wyekstrahuj treść ze wszystkich dokumentów
export async function POST(request: NextRequest) {
  try {
    // Pobierz wszystkie dokumenty
    const dokumenty = await prisma.dokument.findMany({
      select: {
        id: true,
        nazwa: true,
        nazwaPliku: true,
        mimeType: true,
        sciezka: true,
        trescPelna: true,
      },
    });

    const results: { id: string; nazwa: string; status: string; textLength?: number }[] = [];

    for (const dok of dokumenty) {
      // Sprawdź czy typ pliku jest obsługiwany
      if (!isParseableFile(dok.mimeType, dok.nazwaPliku)) {
        results.push({ id: dok.id, nazwa: dok.nazwa, status: 'skipped - unsupported type' });
        continue;
      }

      // Dekoduj base64 z sciezka
      if (!dok.sciezka.startsWith('data:')) {
        results.push({ id: dok.id, nazwa: dok.nazwa, status: 'skipped - not base64' });
        continue;
      }

      try {
        // Wyciągnij base64 z data URL
        const base64Data = dok.sciezka.split(',')[1];
        if (!base64Data) {
          results.push({ id: dok.id, nazwa: dok.nazwa, status: 'error - no base64 data' });
          continue;
        }

        const buffer = Buffer.from(base64Data, 'base64');
        
        // Parsuj dokument
        const parsed = await parseDocument(buffer, dok.mimeType, dok.nazwaPliku);
        
        if (parsed.text && parsed.text.length > 0) {
          // Analizuj dokument i wyciągnij metadane
          const metadata = analyzeDocument(parsed.text, parsed.metadata?.pages);
          
          // Zapisz treść i metadane do bazy
          await prisma.dokument.update({
            where: { id: dok.id },
            data: { 
              trescPelna: parsed.text.slice(0, 50000), // Limit 50k znaków
              liczbaStron: metadata.liczbaStron,
              liczbaSlow: metadata.liczbaSlow,
              jezyk: metadata.jezyk,
              wyodrebnioneDaty: metadata.wyodrebnioneDaty.length > 0 ? JSON.stringify(metadata.wyodrebnioneDaty) : null,
              wyodrebnioneNumery: metadata.wyodrebnioneNumery.length > 0 ? JSON.stringify(metadata.wyodrebnioneNumery) : null,
              kluczoweSlowaAuto: metadata.kluczoweSlowaAuto.length > 0 ? JSON.stringify(metadata.kluczoweSlowaAuto) : null,
            },
          });
          results.push({ 
            id: dok.id, 
            nazwa: dok.nazwa, 
            status: 'success', 
            textLength: parsed.text.length 
          });
        } else {
          results.push({ id: dok.id, nazwa: dok.nazwa, status: 'parsed but empty' });
        }
      } catch (error) {
        console.error(`Błąd parsowania dokumentu ${dok.id}:`, error);
        results.push({ id: dok.id, nazwa: dok.nazwa, status: `error: ${error}` });
      }
    }

    return NextResponse.json({
      total: dokumenty.length,
      processed: results.filter(r => r.status === 'success').length,
      results,
    });
  } catch (error) {
    console.error('Błąd reparsowania dokumentów:', error);
    return NextResponse.json(
      { error: 'Błąd reparsowania dokumentów' },
      { status: 500 }
    );
  }
}
