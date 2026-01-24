// System 1000 poziomów XP z nazwami tematycznymi z branży automotive/audytowej
// 50 unikalnych tytułów × 20 poziomów zaawansowania = 1000 poziomów

export interface PoziomXP {
  poziom: number;
  nazwa: string;
  nazwaKompletna: string; // Nazwa + poziom zaawansowania
  tytul: string; // Główny tytuł (1 z 50)
  stopien: number; // Stopień zaawansowania (1-20)
  xpWymagane: number;
  xpDoNastepnego: number;
  kolor: string; // Gradient CSS
  ikona: string;
  kategoria: 'poczatkujacy' | 'pomocnik' | 'specjalista' | 'ekspert' | 'mistrz' | 'legenda';
  opis: string;
}

// 50 unikalnych tytułów z branży motoryzacyjnej/audytowej
const TYTULY_BAZOWE = [
  // 1-10: Poziomy początkowe
  { nazwa: 'Kandydat', ikona: '👤', opis: 'Początek drogi w świecie jakości' },
  { nazwa: 'Stażysta', ikona: '📚', opis: 'Uczysz się podstaw branży' },
  { nazwa: 'Asystent Jakości', ikona: '📋', opis: 'Wspierasz zespół jakości' },
  { nazwa: 'Praktykant Audytu', ikona: '🔍', opis: 'Poznajesz tajniki audytowania' },
  { nazwa: 'Junior Kontroler', ikona: '✅', opis: 'Pierwsze samodzielne kontrole' },
  { nazwa: 'Pomocnik Produkcji', ikona: '🏭', opis: 'Wsparcie na linii produkcyjnej' },
  { nazwa: 'Technik Pomiarów', ikona: '📏', opis: 'Specjalista od pomiarów' },
  { nazwa: 'Operator Sprawdzianu', ikona: '⚙️', opis: 'Praca ze sprawdzianami' },
  { nazwa: 'Kontroler Wejściowy', ikona: '📦', opis: 'Kontrola dostaw' },
  { nazwa: 'Inspektor Komponentów', ikona: '🔧', opis: 'Kontrola części' },
  
  // 11-20: Poziomy pomocnika/specjalisty
  { nazwa: 'Audytor Wewnętrzny', ikona: '🎯', opis: 'Audyty wewnętrzne' },
  { nazwa: 'Specjalista SPC', ikona: '📊', opis: 'Statystyczna kontrola procesu' },
  { nazwa: 'Technik Metrologii', ikona: '📐', opis: 'Precyzja pomiarowa' },
  { nazwa: 'Analityk Jakości', ikona: '🔬', opis: 'Analiza danych jakościowych' },
  { nazwa: 'Koordynator Zmian', ikona: '🔄', opis: 'Zarządzanie zmianami' },
  { nazwa: 'Specjalista FMEA', ikona: '⚠️', opis: 'Analiza ryzyka' },
  { nazwa: 'Technik Laboratorium', ikona: '🧪', opis: 'Badania laboratoryjne' },
  { nazwa: 'Kontroler Procesu', ikona: '🎛️', opis: 'Monitoring procesów' },
  { nazwa: 'Audytor Dostawców', ikona: '🏢', opis: 'Ocena dostawców' },
  { nazwa: 'Specjalista VDA', ikona: '🇩🇪', opis: 'Standardy VDA' },
  
  // 21-30: Poziomy eksperta
  { nazwa: 'Inżynier Jakości', ikona: '👷', opis: 'Inżynieria jakości' },
  { nazwa: 'Ekspert IATF', ikona: '📜', opis: 'Standard IATF 16949' },
  { nazwa: 'Lead Audytor', ikona: '👑', opis: 'Prowadzenie audytów' },
  { nazwa: 'Manager Kontroli', ikona: '💼', opis: 'Zarządzanie kontrolą' },
  { nazwa: 'Specjalista 8D', ikona: '🎱', opis: 'Rozwiązywanie problemów' },
  { nazwa: 'Architekt Procesów', ikona: '🏗️', opis: 'Projektowanie procesów' },
  { nazwa: 'Ekspert MSA', ikona: '🎚️', opis: 'Analiza systemów pomiarowych' },
  { nazwa: 'Strateg Jakości', ikona: '♟️', opis: 'Strategia jakościowa' },
  { nazwa: 'Mentor Jakości', ikona: '🎓', opis: 'Szkolenie zespołu' },
  { nazwa: 'Inspektor VIP', ikona: '⭐', opis: 'Kluczowe projekty' },
  
  // 31-40: Poziomy mistrza
  { nazwa: 'Mistrz Audytu', ikona: '🏆', opis: 'Perfekcja w audytach' },
  { nazwa: 'Guru Jakości', ikona: '🧙', opis: 'Nieograniczona wiedza' },
  { nazwa: 'Dyrektor Jakości', ikona: '🎩', opis: 'Kierowanie jakością' },
  { nazwa: 'Champion Procesu', ikona: '🥇', opis: 'Mistrzowska optymalizacja' },
  { nazwa: 'Black Belt', ikona: '🥋', opis: 'Six Sigma Black Belt' },
  { nazwa: 'Architekt Systemów', ikona: '🏛️', opis: 'Projektowanie systemów' },
  { nazwa: 'Wizjoner Jakości', ikona: '👁️', opis: 'Przyszłość jakości' },
  { nazwa: 'Lider Doskonałości', ikona: '💎', opis: 'Ciągłe doskonalenie' },
  { nazwa: 'Strateg Automotive', ikona: '🚗', opis: 'Strategia motoryzacyjna' },
  { nazwa: 'Master Audytor', ikona: '🎖️', opis: 'Najwyższy poziom' },
  
  // 41-50: Poziomy legendy
  { nazwa: 'Legenda Jakości', ikona: '🌟', opis: 'Legendarny status' },
  { nazwa: 'Grandmaster QM', ikona: '♚', opis: 'Quality Management Grandmaster' },
  { nazwa: 'Ambasador Standardów', ikona: '🏳️', opis: 'Reprezentant standardów' },
  { nazwa: 'Twórca Norm', ikona: '📝', opis: 'Kreator standardów' },
  { nazwa: 'Wizytator Elite', ikona: '🔱', opis: 'Elitarny audytor' },
  { nazwa: 'Innowator Jakości', ikona: '💡', opis: 'Innowacje w jakości' },
  { nazwa: 'Strażnik Doskonałości', ikona: '🛡️', opis: 'Ochrona jakości' },
  { nazwa: 'Suprema Qualitas', ikona: '👸', opis: 'Najwyższa jakość' },
  { nazwa: 'Titan Automotive', ikona: '⚡', opis: 'Tytan branży' },
  { nazwa: 'Mistrz Wszechczasów', ikona: '🌍', opis: 'Absolutna perfekcja' },
];

// Stopnie zaawansowania (1-20) dla każdego tytułu
const STOPNIE_ZAAWANSOWANIA = [
  'I', 'II', 'III', 'IV', 'V',
  'VI', 'VII', 'VIII', 'IX', 'X',
  'XI', 'XII', 'XIII', 'XIV', 'XV',
  'XVI', 'XVII', 'XVIII', 'XIX', 'XX'
];

// Kolory gradientów dla kategorii
const KOLORY_KATEGORII: Record<string, string[]> = {
  poczatkujacy: [
    'from-slate-400 to-slate-600',
    'from-gray-400 to-gray-600',
    'from-zinc-400 to-zinc-600',
  ],
  pomocnik: [
    'from-green-400 to-green-600',
    'from-emerald-400 to-emerald-600',
    'from-teal-400 to-teal-600',
  ],
  specjalista: [
    'from-blue-400 to-blue-600',
    'from-sky-400 to-sky-600',
    'from-cyan-400 to-cyan-600',
  ],
  ekspert: [
    'from-purple-400 to-purple-600',
    'from-violet-400 to-violet-600',
    'from-indigo-400 to-indigo-600',
  ],
  mistrz: [
    'from-orange-400 to-orange-600',
    'from-amber-400 to-amber-600',
    'from-yellow-400 to-yellow-600',
  ],
  legenda: [
    'from-red-400 to-red-600',
    'from-rose-400 to-rose-600',
    'from-pink-400 via-purple-500 to-indigo-600',
  ],
};

// Funkcja obliczająca XP wymagane dla danego poziomu
// Wzór: XP = 100 * poziom + 10 * (poziom)^1.5
export function obliczXpDlaPoziomu(poziom: number): number {
  if (poziom <= 0) return 0;
  if (poziom === 1) return 0;
  
  // Wzór wykładniczy zapewniający rosnący wymagany XP
  const baseXp = 100;
  const xp = Math.floor(baseXp * (poziom - 1) + 10 * Math.pow(poziom - 1, 1.5));
  return xp;
}

// Generowanie wszystkich 1000 poziomów
export function generujWszystkiePoziomy(): PoziomXP[] {
  const poziomy: PoziomXP[] = [];
  
  for (let i = 1; i <= 1000; i++) {
    const indeksTytulu = Math.floor((i - 1) / 20); // 0-49
    const stopien = ((i - 1) % 20) + 1; // 1-20
    
    const tytul = TYTULY_BAZOWE[indeksTytulu];
    const xpWymagane = obliczXpDlaPoziomu(i);
    const xpNastepny = obliczXpDlaPoziomu(i + 1);
    
    // Określ kategorię na podstawie numeru tytułu
    let kategoria: PoziomXP['kategoria'];
    if (indeksTytulu < 10) kategoria = 'poczatkujacy';
    else if (indeksTytulu < 20) kategoria = 'pomocnik';
    else if (indeksTytulu < 30) kategoria = 'specjalista';
    else if (indeksTytulu < 40) kategoria = 'ekspert';
    else if (indeksTytulu < 45) kategoria = 'mistrz';
    else kategoria = 'legenda';
    
    // Wybierz kolor z kategorii
    const kolory = KOLORY_KATEGORII[kategoria];
    const kolorIndex = (indeksTytulu + stopien) % kolory.length;
    
    poziomy.push({
      poziom: i,
      nazwa: tytul.nazwa,
      nazwaKompletna: `${tytul.nazwa} ${STOPNIE_ZAAWANSOWANIA[stopien - 1]}`,
      tytul: tytul.nazwa,
      stopien,
      xpWymagane,
      xpDoNastepnego: xpNastepny - xpWymagane,
      kolor: kolory[kolorIndex],
      ikona: tytul.ikona,
      kategoria,
      opis: tytul.opis,
    });
  }
  
  return poziomy;
}

// Znajdź poziom dla danej ilości XP
export function znajdzPoziomDlaXP(xp: number): PoziomXP {
  const poziomy = generujWszystkiePoziomy();
  
  // Znajdź najwyższy poziom, dla którego użytkownik ma wystarczająco XP
  for (let i = poziomy.length - 1; i >= 0; i--) {
    if (xp >= poziomy[i].xpWymagane) {
      return poziomy[i];
    }
  }
  
  return poziomy[0];
}

// Pobierz informacje o następnym poziomie
export function pobierzNastepnyPoziom(obecnyPoziom: number): PoziomXP | null {
  if (obecnyPoziom >= 1000) return null;
  
  const poziomy = generujWszystkiePoziomy();
  return poziomy[obecnyPoziom]; // Array jest 0-indexed, więc obecnyPoziom wskazuje następny
}

// Oblicz postęp do następnego poziomu (0-100%)
export function obliczPostep(xp: number): number {
  const obecny = znajdzPoziomDlaXP(xp);
  const nastepny = pobierzNastepnyPoziom(obecny.poziom);
  
  if (!nastepny) return 100; // Max poziom
  
  const xpWObecnym = xp - obecny.xpWymagane;
  const xpDoNastepnego = nastepny.xpWymagane - obecny.xpWymagane;
  
  return Math.min(100, Math.floor((xpWObecnym / xpDoNastepnego) * 100));
}

// Eksportuj cache poziomów dla wydajności
let _cachedPoziomy: PoziomXP[] | null = null;

export function pobierzWszystkiePoziomy(): PoziomXP[] {
  if (!_cachedPoziomy) {
    _cachedPoziomy = generujWszystkiePoziomy();
  }
  return _cachedPoziomy;
}

// Progi XP za różne aktywności
export const NAGRODY_XP = {
  // Obecność
  OBECNOSC_DZIENNA: 10,
  OBECNOSC_PELNA_ZMIANA: 15,
  OBECNOSC_NADGODZINY: 5,
  
  // Audyty
  AUDYT_PRZEPROWADZONY: 50,
  AUDYT_BEZ_NIEZGODNOSCI: 75,
  AUDYT_KLIENT: 100,
  AUDYT_VDA: 150,
  
  // Dokumenty
  DOKUMENT_DODANY: 15,
  DOKUMENT_ZATWIERDZONY: 25,
  DOKUMENT_NORMA: 40,
  
  // Streaki
  STREAK_7_DNI: 50,
  STREAK_14_DNI: 100,
  STREAK_30_DNI: 250,
  STREAK_90_DNI: 750,
  STREAK_365_DNI: 3000,
  
  // Kudos
  KUDOS_OTRZYMANE: 5,
  KUDOS_WYSLANE: 2,
  
  // Specjalne
  PIERWSZA_ODZNAKA: 25,
  AWANS_POZIOMU: 10,
  SZKOLENIE_UKONCZONE: 100,
  PROJEKT_ZAKONCZONY: 200,
  
  // Jakość
  CHECKLISTA_WYKONANA: 20,
  PROBLEM_ROZWIAZANY: 30,
  POMYSL_WDROZONY: 150,
};

// Kamienie milowe poziomów (co 50 poziomów)
export const KAMIENIE_MILOWE = [
  { poziom: 50, nagroda: 500, tytul: 'Pierwszy Kamień Milowy' },
  { poziom: 100, nagroda: 1000, tytul: 'Setka!' },
  { poziom: 200, nagroda: 2000, tytul: 'Dwusetka!' },
  { poziom: 300, nagroda: 3000, tytul: 'Trzysetka!' },
  { poziom: 400, nagroda: 4000, tytul: 'Czterysetka!' },
  { poziom: 500, nagroda: 5000, tytul: 'Półmetku!' },
  { poziom: 600, nagroda: 6000, tytul: 'Sześćsetka!' },
  { poziom: 700, nagroda: 7000, tytul: 'Siedemsetka!' },
  { poziom: 800, nagroda: 8000, tytul: 'Osiemsetka!' },
  { poziom: 900, nagroda: 9000, tytul: 'Dziewięćsetka!' },
  { poziom: 1000, nagroda: 15000, tytul: 'MISTRZ WSZECHCZASÓW!' },
];
