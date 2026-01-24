import { prisma } from './prisma';
import crypto from 'crypto';

// Typy akcji
export type TypAkcji = 
  | 'LOGOWANIE'
  | 'WYLOGOWANIE'
  | 'NIEUDANE_LOGOWANIE'
  | 'RESET_HASLA'
  | 'ZMIANA_HASLA'
  | 'AKTYWACJA_KONTA'
  | 'BLOKADA_KONTA'
  | 'UTWORZENIE'
  | 'ODCZYT'
  | 'AKTUALIZACJA'
  | 'USUNIECIE'
  | 'POBRANIE_DOKUMENTU'
  | 'UPLOAD_DOKUMENTU'
  | 'EKSPORT_DANYCH'
  | 'ROZPOCZECIE_AUDYTU'
  | 'ZAKONCZENIE_AUDYTU'
  | 'ZMIANA_ROLI'
  | 'ZMIANA_UPRAWNIEN'
  | 'KONFIGURACJA_SYSTEMU';

export type ModulSystemu = 
  | 'AUTH'
  | 'UZYTKOWNICY'
  | 'PROJEKTY'
  | 'CZESCI'
  | 'DOKUMENTY'
  | 'AUDYTY'
  | 'PRZYPISANIA'
  | 'RAPORTY'
  | 'USTAWIENIA'
  | 'POWIADOMIENIA';

export type PoziomLogu = 'INFO' | 'WARNING' | 'ERROR' | 'CRITICAL' | 'SECURITY';

export interface LogData {
  // Kto
  kontoId?: string;
  emailUzytkownika?: string;
  imieNazwisko?: string;
  rola?: string;
  
  // Co
  typAkcji: TypAkcji;
  modul: ModulSystemu;
  poziom?: PoziomLogu;
  
  // Zasób
  typZasobu?: string;
  idZasobu?: string;
  nazwaZasobu?: string;
  
  // Szczegóły
  opis: string;
  szczegoly?: string;
  stanPrzed?: object;
  stanPo?: object;
  zmienionePola?: string[];
  
  // Kontekst
  adresIP?: string;
  userAgent?: string;
  metodaHTTP?: string;
  sciezkaURL?: string;
  czasWykonania?: number;
  
  // Rezultat
  sukces?: boolean;
  komunikatBledu?: string;
  kodBledu?: string;
  
  // Compliance
  wymagaRetencji?: boolean;
}

/**
 * Generuje hash integralności dla logu
 */
function generateIntegrityHash(data: object): string {
  const json = JSON.stringify(data, Object.keys(data).sort());
  return crypto.createHash('sha256').update(json).digest('hex');
}

/**
 * Określa, które pola zostały zmienione między dwoma obiektami
 */
export function getChangedFields(before: object, after: object): string[] {
  const changed: string[] = [];
  const allKeys = new Set([...Object.keys(before), ...Object.keys(after)]);
  
  for (const key of allKeys) {
    const beforeVal = (before as Record<string, unknown>)[key];
    const afterVal = (after as Record<string, unknown>)[key];
    
    if (JSON.stringify(beforeVal) !== JSON.stringify(afterVal)) {
      changed.push(key);
    }
  }
  
  return changed;
}

/**
 * Główna funkcja logowania aktywności
 * UWAGA: Ta funkcja jest "fire-and-forget" - nie blokuje głównej operacji!
 */
export function logAktywnosc(data: LogData): void {
  // Fire-and-forget - nie czekamy na wynik, nie blokujemy procesu
  setImmediate(() => {
    const logEntry = {
      kontoId: data.kontoId,
      emailUzytkownika: data.emailUzytkownika,
      imieNazwisko: data.imieNazwisko,
      rola: data.rola,
      typAkcji: data.typAkcji,
      modul: data.modul,
      poziom: data.poziom || 'INFO',
      typZasobu: data.typZasobu,
      idZasobu: data.idZasobu,
      nazwaZasobu: data.nazwaZasobu,
      opis: data.opis,
      szczegoly: data.szczegoly,
      stanPrzed: data.stanPrzed ? JSON.stringify(data.stanPrzed) : undefined,
      stanPo: data.stanPo ? JSON.stringify(data.stanPo) : undefined,
      zmienionePola: data.zmienionePola ? JSON.stringify(data.zmienionePola) : undefined,
      adresIP: data.adresIP,
      userAgent: data.userAgent,
      metodaHTTP: data.metodaHTTP,
      sciezkaURL: data.sciezkaURL,
      czasWykonania: data.czasWykonania,
      sukces: data.sukces ?? true,
      komunikatBledu: data.komunikatBledu,
      kodBledu: data.kodBledu,
      wymagaRetencji: data.wymagaRetencji || false,
      zgodnyGDPR: true,
      hashIntegralnosci: '',
    };

    logEntry.hashIntegralnosci = generateIntegrityHash(logEntry);

    prisma.logAktywnosci.create({
      data: logEntry,
    }).catch((error) => {
      console.error('Błąd podczas logowania aktywności:', error);
    });
  });
}

/**
 * Wersja synchroniczna dla krytycznych operacji bezpieczeństwa
 */
export async function logAktywnoscSync(data: LogData): Promise<void> {
  try {
    const logEntry = {
      kontoId: data.kontoId,
      emailUzytkownika: data.emailUzytkownika,
      imieNazwisko: data.imieNazwisko,
      rola: data.rola,
      typAkcji: data.typAkcji,
      modul: data.modul,
      poziom: data.poziom || 'INFO',
      typZasobu: data.typZasobu,
      idZasobu: data.idZasobu,
      nazwaZasobu: data.nazwaZasobu,
      opis: data.opis,
      szczegoly: data.szczegoly,
      stanPrzed: data.stanPrzed ? JSON.stringify(data.stanPrzed) : undefined,
      stanPo: data.stanPo ? JSON.stringify(data.stanPo) : undefined,
      zmienionePola: data.zmienionePola ? JSON.stringify(data.zmienionePola) : undefined,
      adresIP: data.adresIP,
      userAgent: data.userAgent,
      metodaHTTP: data.metodaHTTP,
      sciezkaURL: data.sciezkaURL,
      czasWykonania: data.czasWykonania,
      sukces: data.sukces ?? true,
      komunikatBledu: data.komunikatBledu,
      kodBledu: data.kodBledu,
      wymagaRetencji: data.wymagaRetencji || false,
      zgodnyGDPR: true,
      hashIntegralnosci: '',
    };

    logEntry.hashIntegralnosci = generateIntegrityHash(logEntry);

    await prisma.logAktywnosci.create({
      data: logEntry,
    });
  } catch (error) {
    console.error('Błąd podczas logowania aktywności:', error);
  }
}

/**
 * Logowanie akcji CRUD z automatycznym wykrywaniem zmian
 */
export async function logCRUD(params: {
  kontoId?: string;
  emailUzytkownika?: string;
  imieNazwisko?: string;
  rola?: string;
  akcja: 'UTWORZENIE' | 'ODCZYT' | 'AKTUALIZACJA' | 'USUNIECIE';
  modul: ModulSystemu;
  typZasobu: string;
  idZasobu: string;
  nazwaZasobu?: string;
  stanPrzed?: object;
  stanPo?: object;
  adresIP?: string;
  userAgent?: string;
  metodaHTTP?: string;
  sciezkaURL?: string;
  czasWykonania?: number;
}): Promise<void> {
  const { akcja, modul, typZasobu, idZasobu, nazwaZasobu, stanPrzed, stanPo } = params;
  
  let opis = '';
  let zmienionePola: string[] | undefined;
  
  switch (akcja) {
    case 'UTWORZENIE':
      opis = `Utworzono ${typZasobu}: ${nazwaZasobu || idZasobu}`;
      break;
    case 'ODCZYT':
      opis = `Odczytano ${typZasobu}: ${nazwaZasobu || idZasobu}`;
      break;
    case 'AKTUALIZACJA':
      if (stanPrzed && stanPo) {
        zmienionePola = getChangedFields(stanPrzed, stanPo);
        opis = `Zaktualizowano ${typZasobu}: ${nazwaZasobu || idZasobu} (zmienione pola: ${zmienionePola.join(', ')})`;
      } else {
        opis = `Zaktualizowano ${typZasobu}: ${nazwaZasobu || idZasobu}`;
      }
      break;
    case 'USUNIECIE':
      opis = `Usunięto ${typZasobu}: ${nazwaZasobu || idZasobu}`;
      break;
  }

  await logAktywnosc({
    kontoId: params.kontoId,
    emailUzytkownika: params.emailUzytkownika,
    imieNazwisko: params.imieNazwisko,
    rola: params.rola,
    typAkcji: akcja,
    modul,
    poziom: akcja === 'USUNIECIE' ? 'WARNING' : 'INFO',
    typZasobu,
    idZasobu,
    nazwaZasobu,
    opis,
    stanPrzed,
    stanPo,
    zmienionePola,
    adresIP: params.adresIP,
    userAgent: params.userAgent,
    metodaHTTP: params.metodaHTTP,
    sciezkaURL: params.sciezkaURL,
    czasWykonania: params.czasWykonania,
    sukces: true,
  });
}

/**
 * Pobierz logi z filtrowaniem i paginacją
 */
export async function pobierzLogi(params: {
  strona?: number;
  naStrone?: number;
  dataOd?: Date;
  dataDo?: Date;
  kontoId?: string;
  modul?: ModulSystemu;
  typAkcji?: TypAkcji;
  poziom?: PoziomLogu;
  typZasobu?: string;
  idZasobu?: string;
  sukces?: boolean;
  szukaj?: string;
}) {
  const {
    strona = 1,
    naStrone = 50,
    dataOd,
    dataDo,
    kontoId,
    modul,
    typAkcji,
    poziom,
    typZasobu,
    idZasobu,
    sukces,
    szukaj,
  } = params;

  const where: Record<string, unknown> = {};

  if (dataOd || dataDo) {
    where.createdAt = {};
    if (dataOd) (where.createdAt as Record<string, Date>).gte = dataOd;
    if (dataDo) (where.createdAt as Record<string, Date>).lte = dataDo;
  }

  if (kontoId) where.kontoId = kontoId;
  if (modul) where.modul = modul;
  if (typAkcji) where.typAkcji = typAkcji;
  if (poziom) where.poziom = poziom;
  if (typZasobu) where.typZasobu = typZasobu;
  if (idZasobu) where.idZasobu = idZasobu;
  if (sukces !== undefined) where.sukces = sukces;

  if (szukaj) {
    where.OR = [
      { opis: { contains: szukaj } },
      { emailUzytkownika: { contains: szukaj } },
      { nazwaZasobu: { contains: szukaj } },
    ];
  }

  const [logi, total] = await Promise.all([
    prisma.logAktywnosci.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (strona - 1) * naStrone,
      take: naStrone,
      include: {
        konto: {
          select: {
            email: true,
            uzytkownik: {
              select: {
                imie: true,
                nazwisko: true,
              },
            },
          },
        },
      },
    }),
    prisma.logAktywnosci.count({ where }),
  ]);

  return {
    logi,
    paginacja: {
      strona,
      naStrone,
      total,
      stron: Math.ceil(total / naStrone),
    },
  };
}

/**
 * Generuj raport audytowy za okres
 */
export async function generujRaportAudytowy(dataOd: Date, dataDo: Date, wygenerowanoPrzez?: string) {
  const logi = await prisma.logAktywnosci.findMany({
    where: {
      createdAt: {
        gte: dataOd,
        lte: dataDo,
      },
    },
    select: {
      modul: true,
      typAkcji: true,
      poziom: true,
      sukces: true,
      kontoId: true,
      emailUzytkownika: true,
    },
  });

  // Statystyki ogólne
  const liczbaLogow = logi.length;
  const liczbaLogowan = logi.filter(l => l.typAkcji === 'LOGOWANIE').length;
  const liczbaBlędow = logi.filter(l => l.poziom === 'ERROR' || l.poziom === 'CRITICAL').length;
  const liczbaZmian = logi.filter(l => 
    ['UTWORZENIE', 'AKTUALIZACJA', 'USUNIECIE'].includes(l.typAkcji)
  ).length;

  // Statystyki per moduł
  const statystykiPerModul: Record<string, { total: number; akcje: Record<string, number> }> = {};
  for (const log of logi) {
    if (!statystykiPerModul[log.modul]) {
      statystykiPerModul[log.modul] = { total: 0, akcje: {} };
    }
    statystykiPerModul[log.modul].total++;
    statystykiPerModul[log.modul].akcje[log.typAkcji] = 
      (statystykiPerModul[log.modul].akcje[log.typAkcji] || 0) + 1;
  }

  // Statystyki per użytkownik
  const statystykiPerUzytkownik: Record<string, { email: string; total: number; akcje: Record<string, number> }> = {};
  for (const log of logi) {
    const klucz = log.kontoId || log.emailUzytkownika || 'nieznany';
    if (!statystykiPerUzytkownik[klucz]) {
      statystykiPerUzytkownik[klucz] = { 
        email: log.emailUzytkownika || 'nieznany', 
        total: 0, 
        akcje: {} 
      };
    }
    statystykiPerUzytkownik[klucz].total++;
    statystykiPerUzytkownik[klucz].akcje[log.typAkcji] = 
      (statystykiPerUzytkownik[klucz].akcje[log.typAkcji] || 0) + 1;
  }

  // Wykrywanie anomalii
  const anomalie: string[] = [];
  
  // Anomalia: dużo nieudanych logowań
  const nieudaneLogowania = logi.filter(l => l.typAkcji === 'NIEUDANE_LOGOWANIE').length;
  if (nieudaneLogowania > 10) {
    anomalie.push(`Wykryto ${nieudaneLogowania} nieudanych prób logowania w okresie raportu`);
  }

  // Anomalia: dużo błędów SECURITY
  const bledySecurity = logi.filter(l => l.poziom === 'SECURITY').length;
  if (bledySecurity > 0) {
    anomalie.push(`Wykryto ${bledySecurity} zdarzeń bezpieczeństwa`);
  }

  // Zapisz raport
  const raport = await prisma.raportAudytowy.create({
    data: {
      dataOd,
      dataDo,
      liczbaLogow,
      liczbaLogowan,
      liczbaBlędow: liczbaBlędow,
      liczbaZmian,
      statystykiPerModul: JSON.stringify(statystykiPerModul),
      statystykiPerUzytkownik: JSON.stringify(statystykiPerUzytkownik),
      anomalie: anomalie.length > 0 ? JSON.stringify(anomalie) : null,
      wygenerowanoPrzez,
    },
  });

  return raport;
}

/**
 * Eksportuj logi do CSV
 */
export async function eksportujLogiCSV(params: {
  dataOd?: Date;
  dataDo?: Date;
  modul?: ModulSystemu;
}): Promise<string> {
  const where: Record<string, unknown> = {};

  if (params.dataOd || params.dataDo) {
    where.createdAt = {};
    if (params.dataOd) (where.createdAt as Record<string, Date>).gte = params.dataOd;
    if (params.dataDo) (where.createdAt as Record<string, Date>).lte = params.dataDo;
  }

  if (params.modul) where.modul = params.modul;

  const logi = await prisma.logAktywnosci.findMany({
    where,
    orderBy: { createdAt: 'desc' },
  });

  // Nagłówki CSV
  const headers = [
    'Data i czas',
    'Email użytkownika',
    'Imię i nazwisko',
    'Rola',
    'Typ akcji',
    'Moduł',
    'Poziom',
    'Opis',
    'Typ zasobu',
    'ID zasobu',
    'Nazwa zasobu',
    'Sukces',
    'Komunikat błędu',
    'Adres IP',
    'User Agent',
    'Hash integralności',
  ];

  const rows = logi.map(log => [
    log.createdAt.toISOString(),
    log.emailUzytkownika || '',
    log.imieNazwisko || '',
    log.rola || '',
    log.typAkcji,
    log.modul,
    log.poziom,
    `"${(log.opis || '').replace(/"/g, '""')}"`,
    log.typZasobu || '',
    log.idZasobu || '',
    `"${(log.nazwaZasobu || '').replace(/"/g, '""')}"`,
    log.sukces ? 'TAK' : 'NIE',
    `"${(log.komunikatBledu || '').replace(/"/g, '""')}"`,
    log.adresIP || '',
    `"${(log.userAgent || '').replace(/"/g, '""')}"`,
    log.hashIntegralnosci || '',
  ]);

  return [headers.join(';'), ...rows.map(r => r.join(';'))].join('\n');
}
