/**
 * Serwis do parsowania dokumentów (PDF, Word, Excel)
 * Wszystkie biblioteki działają lokalnie/offline
 */

import mammoth from 'mammoth';
import * as XLSX from 'xlsx';

export interface ParsedDocument {
  text: string;
  metadata?: {
    pages?: number;
    author?: string;
    title?: string;
    sheets?: string[];
  };
}

export interface DocumentMetadata {
  liczbaStron?: number;
  liczbaSlow: number;
  jezyk: string;
  wyodrebnioneDaty: string[];
  wyodrebnioneNumery: string[];
  kluczoweSlowaAuto: string[];
}

/**
 * Parsuje PDF i wyciąga tekst
 */
export async function parsePDF(buffer: Buffer): Promise<ParsedDocument> {
  try {
    // Użyj unpdf - działa bez workerów
    const { extractText, getDocumentProxy } = await import('unpdf');
    
    const uint8Array = new Uint8Array(buffer);
    const pdf = await getDocumentProxy(uint8Array);
    const { text } = await extractText(pdf, { mergePages: true });
    
    return {
      text: text || '',
      metadata: {
        pages: pdf.numPages,
      },
    };
  } catch (error) {
    console.error('Błąd parsowania PDF:', error);
    return { text: '' };
  }
}

/**
 * Parsuje dokument Word (.docx) i wyciąga tekst
 */
export async function parseWord(buffer: Buffer): Promise<ParsedDocument> {
  try {
    const result = await mammoth.extractRawText({ buffer });
    return {
      text: result.value,
    };
  } catch (error) {
    console.error('Błąd parsowania Word:', error);
    return { text: '' };
  }
}

/**
 * Parsuje dokument Excel (.xlsx, .xls) i wyciąga tekst
 */
export function parseExcel(buffer: Buffer): ParsedDocument {
  try {
    const workbook = XLSX.read(buffer, { type: 'buffer' });
    const sheets: string[] = [];
    let fullText = '';

    for (const sheetName of workbook.SheetNames) {
      sheets.push(sheetName);
      const sheet = workbook.Sheets[sheetName];
      // Konwertuj arkusz do tekstu
      const text = XLSX.utils.sheet_to_txt(sheet);
      fullText += `--- ${sheetName} ---\n${text}\n\n`;
    }

    return {
      text: fullText,
      metadata: { sheets },
    };
  } catch (error) {
    console.error('Błąd parsowania Excel:', error);
    return { text: '' };
  }
}

/**
 * Automatycznie wykrywa typ pliku i parsuje
 */
export async function parseDocument(
  buffer: Buffer,
  mimeType: string,
  filename: string
): Promise<ParsedDocument> {
  // Normalizuj mime type
  const type = mimeType.toLowerCase();
  const ext = filename.toLowerCase().split('.').pop();

  // PDF
  if (type === 'application/pdf' || ext === 'pdf') {
    return parsePDF(buffer);
  }

  // Word (.docx)
  if (
    type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
    ext === 'docx'
  ) {
    return parseWord(buffer);
  }

  // Word (.doc) - mammoth nie wspiera .doc, tylko .docx
  if (type === 'application/msword' || ext === 'doc') {
    console.warn('Stary format .doc nie jest wspierany. Użyj .docx');
    return { text: '' };
  }

  // Excel (.xlsx)
  if (
    type === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' ||
    ext === 'xlsx'
  ) {
    return parseExcel(buffer);
  }

  // Excel (.xls)
  if (type === 'application/vnd.ms-excel' || ext === 'xls') {
    return parseExcel(buffer);
  }

  // Pliki tekstowe
  if (type.startsWith('text/') || ['txt', 'csv', 'md'].includes(ext || '')) {
    return {
      text: buffer.toString('utf-8'),
    };
  }

  // Nieobsługiwany typ - zwróć pusty tekst
  return { text: '' };
}

/**
 * Sprawdza czy typ pliku jest obsługiwany do parsowania
 */
export function isParseableFile(mimeType: string, filename: string): boolean {
  const type = mimeType.toLowerCase();
  const ext = filename.toLowerCase().split('.').pop();

  const supportedTypes = [
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.ms-excel',
    'text/plain',
    'text/csv',
  ];

  const supportedExtensions = ['pdf', 'docx', 'xlsx', 'xls', 'txt', 'csv', 'md'];

  return supportedTypes.includes(type) || supportedExtensions.includes(ext || '');
}

/**
 * Zwraca ikonę/etykietę dla typu pliku
 */
export function getFileTypeInfo(mimeType: string, filename: string): { icon: string; label: string; color: string } {
  const ext = filename.toLowerCase().split('.').pop();

  if (mimeType === 'application/pdf' || ext === 'pdf') {
    return { icon: '📄', label: 'PDF', color: '#ef4444' };
  }
  if (mimeType.includes('wordprocessingml') || ext === 'docx' || ext === 'doc') {
    return { icon: '📝', label: 'Word', color: '#2563eb' };
  }
  if (mimeType.includes('spreadsheetml') || ext === 'xlsx' || ext === 'xls') {
    return { icon: '📊', label: 'Excel', color: '#16a34a' };
  }
  if (mimeType.startsWith('image/')) {
    return { icon: '🖼️', label: 'Obraz', color: '#8b5cf6' };
  }
  if (mimeType.startsWith('text/') || ['txt', 'csv', 'md'].includes(ext || '')) {
    return { icon: '📃', label: 'Tekst', color: '#6b7280' };
  }

  return { icon: '📎', label: 'Plik', color: '#6b7280' };
}

/**
 * Wykrywa język tekstu (prosty algorytm oparty na znakach)
 */
export function detectLanguage(text: string): string {
  if (!text || text.length < 50) return 'unknown';

  const sample = text.slice(0, 1000).toLowerCase();
  
  // Polski - sprawdź polskie znaki
  const polishChars = /[ąćęłńóśźż]/g;
  const polishMatches = (sample.match(polishChars) || []).length;
  
  // Niemiecki - charakterystyczne słowa
  const germanWords = /\b(der|die|das|und|mit|von|für|ist|werden|auf)\b/g;
  const germanMatches = (sample.match(germanWords) || []).length;
  
  // Angielski - charakterystyczne słowa
  const englishWords = /\b(the|and|of|to|in|is|for|with|on|at)\b/g;
  const englishMatches = (sample.match(englishWords) || []).length;
  
  if (polishMatches > 5) return 'pl';
  if (germanMatches > englishMatches && germanMatches > 3) return 'de';
  if (englishMatches > 3) return 'en';
  
  return 'unknown';
}

/**
 * Wyodrębnia daty z tekstu
 */
export function extractDates(text: string): string[] {
  const dates = new Set<string>();
  
  // Format DD.MM.YYYY lub DD-MM-YYYY lub DD/MM/YYYY
  const datePattern1 = /\b(\d{1,2})[.\-\/](\d{1,2})[.\-\/](\d{4})\b/g;
  let match;
  while ((match = datePattern1.exec(text)) !== null) {
    dates.add(match[0]);
  }
  
  // Format YYYY-MM-DD (ISO)
  const datePattern2 = /\b(\d{4})-(\d{2})-(\d{2})\b/g;
  while ((match = datePattern2.exec(text)) !== null) {
    dates.add(match[0]);
  }
  
  return Array.from(dates).slice(0, 20); // Max 20 dat
}

/**
 * Wyodrębnia numery (SAP, normy ISO/DIN/EN, numery projektów)
 */
export function extractNumbers(text: string): string[] {
  const numbers = new Set<string>();
  
  // Normy ISO, DIN, EN (np. ISO 9001, DIN EN 1090, EN 1090-2)
  const normsPattern = /\b(ISO|DIN|EN)\s*[:\-]?\s*(\d{4,5})(\-\d+)?(\-\d+)?\b/gi;
  let match;
  while ((match = normsPattern.exec(text)) !== null) {
    numbers.add(match[0]);
  }
  
  // Numery SAP (typowo 10 cyfr lub format z literami)
  const sapPattern = /\b[A-Z]{0,2}\d{8,10}\b/g;
  while ((match = sapPattern.exec(text)) !== null) {
    numbers.add(match[0]);
  }
  
  // Numery projektów (różne formaty)
  const projectPattern = /\b(PRJ|PROJ|P)\-?\d{4,6}\b/gi;
  while ((match = projectPattern.exec(text)) !== null) {
    numbers.add(match[0]);
  }
  
  return Array.from(numbers).slice(0, 30); // Max 30 numerów
}

/**
 * Wyodrębnia kluczowe słowa (najczęstsze rzeczowniki/terminy techniczne)
 */
export function extractKeywords(text: string, limit: number = 10): string[] {
  if (!text || text.length < 100) return [];
  
  // Usuń znaki specjalne i rozbij na słowa
  const words = text
    .toLowerCase()
    .replace(/[^\wąćęłńóśźżäöüß\s]/g, ' ')
    .split(/\s+/)
    .filter(word => word.length > 4); // Tylko słowa > 4 znaki
  
  // Stopwords (pomijane słowa)
  const stopwords = new Set([
    'oraz', 'jest', 'będzie', 'może', 'jako', 'przez', 'tego', 'które', 'które',
    'this', 'that', 'with', 'from', 'have', 'been', 'were', 'their', 'would',
    'werden', 'wurde', 'haben', 'durch', 'wird', 'sein', 'seine', 'einer',
  ]);
  
  // Zlicz wystąpienia
  const wordCount = new Map<string, number>();
  words.forEach(word => {
    if (!stopwords.has(word) && word.length > 4) {
      wordCount.set(word, (wordCount.get(word) || 0) + 1);
    }
  });
  
  // Sortuj i weź top N
  const sorted = Array.from(wordCount.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([word]) => word);
  
  return sorted;
}

/**
 * Automatyczna analiza dokumentu - zwraca wszystkie metadane
 */
export function analyzeDocument(text: string, pages?: number): DocumentMetadata {
  const words = text.split(/\s+/).filter(w => w.length > 0);
  
  return {
    liczbaStron: pages,
    liczbaSlow: words.length,
    jezyk: detectLanguage(text),
    wyodrebnioneDaty: extractDates(text),
    wyodrebnioneNumery: extractNumbers(text),
    kluczoweSlowaAuto: extractKeywords(text, 15),
  };
}

/**
 * Auto-tagowanie na podstawie treści i nazwy pliku
 */
export function suggestTags(text: string, filename: string, kategoria: string): string[] {
  const suggestions = new Set<string>();
  const combined = (text + ' ' + filename).toLowerCase();
  
  // Tagi na podstawie kategorii
  if (kategoria === 'specyfikacja') suggestions.add('spec');
  if (kategoria === 'rysunek') suggestions.add('drawing');
  if (kategoria === 'norma') suggestions.add('standard');
  
  // Wykryj technologie/procesy
  if (/spawanie|spawać|weld/i.test(combined)) suggestions.add('spawanie');
  if (/lakierowanie|lakier|coating|paint/i.test(combined)) suggestions.add('lakierowanie');
  if (/montaż|montowanie|assembly/i.test(combined)) suggestions.add('montaż');
  if (/kontrola|inspekcja|inspection|audit/i.test(combined)) suggestions.add('kontrola');
  
  // Wykryj normy
  if (/iso|din|en\s+\d/i.test(combined)) suggestions.add('normy');
  
  // Wykryj typ zawartości
  if (/procedura|procedure/i.test(combined)) suggestions.add('procedura');
  if (/instrukcja|instruction/i.test(combined)) suggestions.add('instrukcja');
  if (/raport|report/i.test(combined)) suggestions.add('raport');
  if (/checklist|lista kontrolna/i.test(combined)) suggestions.add('checklist');
  
  // Priorytet/ważność
  if (/ważne|wichtig|important|critical/i.test(combined)) suggestions.add('ważne');
  if (/aktualizacja|update|revision/i.test(combined)) suggestions.add('aktualizacja');
  
  return Array.from(suggestions).slice(0, 5);
}
