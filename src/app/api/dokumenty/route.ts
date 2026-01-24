import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { parseDocument, isParseableFile, analyzeDocument, suggestTags } from '@/lib/document-parser';

// GET - pobierz dokumenty (z opcjonalnym wyszukiwaniem)
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const projektId = searchParams.get('projektId');
    const czescId = searchParams.get('czescId');
    const search = searchParams.get('search');
    const kategoria = searchParams.get('kategoria');
    const tag = searchParams.get('tag');

    // Buduj warunki filtrowania
    const where: any = {};

    if (projektId) {
      where.projektId = projektId;
    }

    if (czescId) {
      where.czescId = czescId;
    }

    const uzytkownikId = searchParams.get('uzytkownikId');
    if (uzytkownikId) {
      where.uzytkownikId = uzytkownikId;
    }

    if (kategoria) {
      where.kategoria = kategoria;
    }

    // Wyszukiwanie full-text (case-insensitive)
    // SQLite nie wspiera mode: 'insensitive', więc pobieramy więcej i filtrujemy
    const searchFilter = search ? search.toLowerCase() : null;
    
    if (search) {
      const searchLower = search.toLowerCase();
      where.OR = [
        { nazwa: { contains: search } },
        { nazwa: { contains: searchLower } },
        { nazwa: { contains: search.toUpperCase() } },
        { opis: { contains: search } },
        { opis: { contains: searchLower } },
        { nazwaPliku: { contains: search } },
        { nazwaPliku: { contains: searchLower } },
        // Dla trescPelna - pobierzemy wszystko i przefiltrujemy w JS
      ];
    }

    // Filtrowanie po tagu
    if (tag) {
      where.tagi = {
        some: {
          tag: {
            nazwa: tag,
          },
        },
      };
    }

    const dokumenty = await prisma.dokument.findMany({
      where,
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
      orderBy: { createdAt: 'desc' },
    });

    // Jeśli szukamy, dołącz też dokumenty z pasującą treścią (case-insensitive)
    let dokumentyWithContent = dokumenty;
    if (searchFilter) {
      // Pobierz wszystkie dokumenty z treścią, które mogą pasować
      const allDocsWithContent = await prisma.dokument.findMany({
        where: {
          trescPelna: { not: null },
          // Dodaj inne filtry jeśli są
          ...(projektId ? { projektId } : {}),
          ...(czescId ? { czescId } : {}),
          ...(uzytkownikId ? { uzytkownikId } : {}),
          ...(kategoria ? { kategoria: kategoria as "specyfikacja" | "rysunek" | "norma" | "checklista" | "raport" | "procedura" | "instrukcja" | "szkolenie" | "certyfikat" | "inne" } : {}),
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
          uzytkownik: {
            select: { id: true, imie: true, nazwisko: true },
          },
        },
      });
      
      // Filtruj po treści case-insensitive
      const matchingByContent = allDocsWithContent.filter(
        (dok) => dok.trescPelna && dok.trescPelna.toLowerCase().includes(searchFilter)
      );
      
      // Połącz wyniki (bez duplikatów)
      const existingIds = new Set(dokumenty.map(d => d.id));
      for (const dok of matchingByContent) {
        if (!existingIds.has(dok.id)) {
          dokumentyWithContent.push(dok);
        }
      }
    }

    // Transformuj wynik - zamień tagi na prostszą strukturę
    const result = dokumentyWithContent.map((dok) => {
      // Znajdź WSZYSTKIE fragmenty pasujące do wyszukiwania
      const trescFragmenty: { text: string; position: number }[] = [];
      
      if (searchFilter && dok.trescPelna) {
        const lowerTresc = dok.trescPelna.toLowerCase();
        let searchIdx = 0;
        
        // Znajdź wszystkie wystąpienia
        while (true) {
          const idx = lowerTresc.indexOf(searchFilter, searchIdx);
          if (idx === -1) break;
          
          // Wyciągnij fragment ~100 znaków przed i po
          const start = Math.max(0, idx - 100);
          const end = Math.min(dok.trescPelna.length, idx + searchFilter.length + 100);
          const fragment = (start > 0 ? '...' : '') + 
            dok.trescPelna.slice(start, end) + 
            (end < dok.trescPelna.length ? '...' : '');
          
          trescFragmenty.push({
            text: fragment,
            position: idx, // pozycja w dokumencie do nawigacji
          });
          
          // Szukaj dalej (przesuń o długość szukanego + trochę, żeby nie nakładały się fragmenty)
          searchIdx = idx + searchFilter.length;
        }
      }
      
      return {
        ...dok,
        tagi: dok.tagi.map((dt) => dt.tag),
        // Nie zwracaj całej treści (za dużo danych)
        trescPelna: null,
        // Zwróć pierwszy fragment dla kompatybilności
        trescFragment: trescFragmenty.length > 0 ? trescFragmenty[0].text : null,
        // Zwróć wszystkie fragmenty
        trescFragmenty,
        maTresc: !!dok.trescPelna, // flaga czy dokument ma wyekstrahowaną treść
      };
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error('Błąd pobierania dokumentów:', error);
    return NextResponse.json(
      { error: 'Błąd pobierania dokumentów' },
      { status: 500 }
    );
  }
}

// POST - dodaj nowy dokument
export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    
    const file = formData.get('file') as File;
    const nazwa = formData.get('nazwa') as string;
    const opis = formData.get('opis') as string | null;
    const kategoria = formData.get('kategoria') as string || 'inne';
    const projektId = formData.get('projektId') as string | null;
    const czescId = formData.get('czescId') as string | null;
    const uzytkownikId = formData.get('uzytkownikId') as string | null;
    const tagiJson = formData.get('tagi') as string | null;

    if (!file) {
      return NextResponse.json(
        { error: 'Brak pliku' },
        { status: 400 }
      );
    }

    // Konwertuj plik do Buffer
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    
    // Parsuj dokument jeśli to możliwe
    let trescPelna: string | null = null;
    let metadata = null;
    if (isParseableFile(file.type, file.name)) {
      const parsed = await parseDocument(buffer, file.type, file.name);
      trescPelna = parsed.text || null;
      
      // Analizuj dokument i wyciągnij metadane
      if (trescPelna) {
        metadata = analyzeDocument(trescPelna, parsed.metadata?.pages);
      }
    }
    
    // Auto-sugestie tagów
    const suggestedTags = trescPelna ? suggestTags(trescPelna, file.name, kategoria) : [];

    // Konwertuj do Base64 do przechowywania
    const base64Data = buffer.toString('base64');
    const sciezka = `data:${file.type};base64,${base64Data}`;

    // Generuj miniaturkę dla obrazów
    let miniatura: string | null = null;
    if (file.type.startsWith('image/')) {
      // Dla obrazów używamy tego samego base64 jako miniaturkę
      // W produkcji można by je zmniejszyć
      miniatura = sciezka;
    }

    // Parsuj tagi
    let tagiToConnect: string[] = [];
    if (tagiJson) {
      try {
        tagiToConnect = JSON.parse(tagiJson);
      } catch {
        // Jeśli to nie JSON, potraktuj jako pojedynczy tag
        tagiToConnect = [tagiJson];
      }
    }
    
    // Dodaj zasugerowane tagi (jeśli użytkownik nie podał własnych)
    if (tagiToConnect.length === 0 && suggestedTags.length > 0) {
      tagiToConnect = suggestedTags;
    }

    // Utwórz/znajdź tagi
    const tagRecords = await Promise.all(
      tagiToConnect.map(async (tagNazwa) => {
        const normalizedName = tagNazwa.toLowerCase().trim().replace(/^#/, '');
        return prisma.tag.upsert({
          where: { nazwa: normalizedName },
          update: {},
          create: { nazwa: normalizedName },
        });
      })
    );

    // Utwórz dokument
    const dokument = await prisma.dokument.create({
      data: {
        nazwa: nazwa || file.name,
        nazwaPliku: file.name,
        opis,
        kategoria: kategoria as any,
        mimeType: file.type,
        rozmiar: file.size,
        sciezka,
        miniatura,
        trescPelna,
        // Metadane z analizy
        liczbaStron: metadata?.liczbaStron,
        liczbaSlow: metadata?.liczbaSlow,
        jezyk: metadata?.jezyk,
        wyodrebnioneDaty: metadata?.wyodrebnioneDaty ? JSON.stringify(metadata.wyodrebnioneDaty) : null,
        wyodrebnioneNumery: metadata?.wyodrebnioneNumery ? JSON.stringify(metadata.wyodrebnioneNumery) : null,
        kluczoweSlowaAuto: metadata?.kluczoweSlowaAuto ? JSON.stringify(metadata.kluczoweSlowaAuto) : null,
        projektId: projektId || null,
        czescId: czescId || null,
        uzytkownikId: uzytkownikId || null,
        tagi: {
          create: tagRecords.map((tag) => ({
            tagId: tag.id,
          })),
        },
      },
      include: {
        tagi: {
          include: {
            tag: true,
          },
        },
      },
    });

    return NextResponse.json({
      ...dokument,
      tagi: dokument.tagi.map((dt) => dt.tag),
      trescPelna: trescPelna ? '...' : null,
    });
  } catch (error) {
    console.error('Błąd dodawania dokumentu:', error);
    return NextResponse.json(
      { error: 'Błąd dodawania dokumentu' },
      { status: 500 }
    );
  }
}
