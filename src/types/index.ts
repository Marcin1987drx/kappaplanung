// Kwalifikacja/uprawnienie pracownika
export type Kwalifikacja = {
  id: string;
  nazwa: string; // np. "Spawacz", "Operator wózka", "Elektryk"
  dataUzyskania?: string; // ISO date
  dataWaznosci?: string; // ISO date - alert gdy wygasa
  poziom?: 1 | 2 | 3 | 4 | 5; // Poziom umiejętności
};

export type StatusPracownika = 'aktywny' | 'nieaktywny' | 'l4' | 'urlop_dlugookresowy';

export type Uzytkownik = {
  id: string;
  imie: string;
  nazwisko?: string;
  email?: string;
  telefon?: string;
  stanowisko?: string;
  dataZatrudnienia?: string; // ISO date
  kolor: string; // np. hex code lub nazwa klasy tailwind
  status?: StatusPracownika;
  kwalifikacje?: Kwalifikacja[];
  notatki?: string; // Notatki wewnętrzne
  urlopPerKw?: Record<string, boolean>; // Urlop per KW, klucz: "rok_tydzien" np. "2026_4"
  komentarzPerKw?: Record<string, string>; // Komentarze per KW
};

export type Zalacznik = {
  id: string;
  nazwa: string;
  typ: string; // mime type
  data: string; // Base64 data
  rozmiar: number; // w bajtach
};

export type CzescProjektu = {
  id: string;
  nazwa: string;
  sapNumer?: string; // SAP numer części
  // Audyt
  iloscAudyt: number;
  czasAudyt: number; // Czas w minutach na sztukę dla audytu
  // Przyczepność
  iloscPrzyczepnosc: number;
  czasPrzyczepnosc: number; // Czas w minutach na sztukę dla przyczepności
  zdjecie?: string; // Base64 image data (zdjęcie główne)
  zalaczniki?: Zalacznik[]; // Załączniki (dokumenty, PDFy, obrazy)
};

export type TypProjektu = 'Projekt' | 'Przyczepnosc';

export type Projekt = {
  id: string;
  nazwa: string;
  klient: string;
  status: 'planowany' | 'w_trakcie' | 'zakonczony' | 'postoj';
  czesci: CzescProjektu[];
  uwagi?: string;
  // Pola zachowane dla kompatybilności wstecznej
  typ?: TypProjektu;
  start?: string;
  koniec?: string;
  kw?: number;
  czasPrzewidywany?: number;
  uwagiPerKw?: Record<string, string>;
};

export type TypZadania = 'audyt' | 'czesc' | 'przyczepnosc' | 'messlehre';

// Zmiana w tygodniu (1, 2, 3)
export type Zmiana = 1 | 2 | 3;

// Typ dla przypisania pracownika do zadania w danym tygodniu (KW)
export type Przypisanie = {
  id: string;
  projektId: string;
  uzytkownikId: string;
 
  rok: number;
  tydzien: number; // KW (1-53)
  zmiana?: Zmiana; // Zmiana (1, 2 lub 3) - domyślnie 1
  
  typZadania: TypZadania; 
  czescId?: string; // Konkretna część, jeśli typZadania === 'czesc'
  komentarz?: string; // Komentarz/notatka
};

export type AppState = {
  uzytkownicy: Uzytkownik[];
  projekty: Projekt[];
  przypisania: Przypisanie[];
  dodajUzytkownika: (dane: Omit<Uzytkownik, 'id'>) => void;
  usunUzytkownika: (id: string) => void;
  edytujUzytkownika: (id: string, dane: Partial<Uzytkownik>) => void;
  
  dodajProjekt: (projekt: Omit<Projekt, 'id'>) => void;
  usunProjekt: (id: string) => void;
  edytujProjekt: (id: string, dane: Partial<Projekt>) => void;

  dodajPrzypisanie: (dane: Omit<Przypisanie, 'id'>) => void;
  usunPrzypisanie: (id: string) => void;
  edytujPrzypisanie: (id: string, dane: Partial<Przypisanie>) => void;
};

// ============================================
// CHECKLISTY I AUDYTY
// ============================================

export type TekstWielojezyczny = {
  pl: string;
  de?: string;
  en?: string;
};

export type ZalacznikPytania = {
  id: string;
  typ: 'zdjecie' | 'link' | 'dokument' | 'norma' | 'rysunek' | 'zwolnienie' | 'instrukcja' | 'inne';
  url?: string;
  nazwa?: string;
  opis?: string;
  dokumentId?: string;
};

export type WagaVDA = 'A' | 'B' | 'C' | 1 | 2 | 3;

export type KategoriaPytania = 
  | 'wymiary'
  | 'wyglad'
  | 'powierzchnia'
  | 'montaz'
  | 'funkcja'
  | 'funkcjonalnosc'
  | 'dokumentacja'
  | 'oznaczenia'
  | 'oznakowanie'
  | 'opakowanie'
  | 'pakowanie'
  | 'inne';

export type PytanieChecklisty = {
  id: string;
  tresc: string | TekstWielojezyczny;
  trescWielojezyczna?: TekstWielojezyczny;
  opis?: string | TekstWielojezyczny;
  numer?: number;
  kolejnosc: number;
  wymagane: boolean;
  typOdpowiedzi: 'tak_nie' | 'tekst' | 'liczba' | 'skala';
  kategoria?: KategoriaPytania;
  wagaVDA?: WagaVDA;
  krytyczny?: boolean;
  aktywne?: boolean;
  wymagaZdjecia?: boolean;
  tolerancjaMin?: number;
  tolerancjaMax?: number;
  jednostka?: string;
  zalaczniki?: ZalacznikPytania[];
  createdAt?: string;
  checklistaId?: string;
};

export type Checklista = {
  id: string;
  nazwa: string;
  opis?: string;
  kategoria?: string;
  aktywna: boolean;
  createdAt: string;
  updatedAt: string;
  // Rozszerzone pola dla frontend
  projektId?: string;
  czescId?: string;
  wersja?: string;
  dataUtworzenia?: string;
  dataModyfikacji?: string;
  utworzylId?: string;
  domyslnyJezyk?: 'pl' | 'de' | 'en';
  notatki?: string;
  pytania: PytanieChecklisty[];
};

export type StatusAudytu = 'zaplanowany' | 'w_trakcie' | 'zakonczony' | 'anulowany';

export type StatusOdpowiedzi = 'ok' | 'nok' | 'na' | 'niesprawdzone';

export type OdpowiedzAudytu = {
  id?: string;
  pytanieId: string;
  odpowiedz?: string;
  status?: StatusOdpowiedzi;
  komentarz?: string;
  zdjecia?: string[];
  czasOdpowiedzi?: string;
  createdAt?: string;
  audytId?: string;
  wartoscPomiarowa?: number;
};

export type Audyt = {
  id: string;
  checklistaId: string;
  projektId?: string;
  czescId?: string;
  audytorId?: string;
  dataAudytu: string;
  godzinaRozpoczecia?: string;
  godzinaZakonczenia?: string;
  iloscSprawdzonych?: number;
  numerPartii?: string;
  status: StatusAudytu;
  notatki?: string;
  wynik?: number;
  odpowiedzi: OdpowiedzAudytu[];
  createdAt: string;
  updatedAt: string;
};
