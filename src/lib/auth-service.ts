import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { prisma } from './prisma';
import { logAktywnosc } from './audit-logger';
import { RolaUzytkownika as PrismaRola } from '@prisma/client';

export type RolaUzytkownika = 'admin' | 'manager' | 'audytor' | 'pracownik' | 'klient' | 'gość';

export interface NoweKontoData {
  email: string;
  haslo: string;
  rola?: RolaUzytkownika;
  imie: string;
  nazwisko?: string;
  telefon?: string;
  stanowisko?: string;
}

/**
 * Tworzy nowe konto użytkownika
 */
export async function utworzKonto(data: NoweKontoData, creatorId?: string) {
  // Sprawdź czy email jest już zajęty
  const istnieje = await prisma.konto.findUnique({
    where: { email: data.email },
  });

  if (istnieje) {
    throw new Error('Konto z tym adresem email już istnieje');
  }

  // Hashuj hasło
  const hasloHash = await bcrypt.hash(data.haslo, 12);

  // Generuj token aktywacyjny
  const tokenAktywacyjny = crypto.randomBytes(32).toString('hex');

  // Utwórz użytkownika i konto w transakcji
  const result = await prisma.$transaction(async (tx) => {
    // Utwórz profil użytkownika
    const uzytkownik = await tx.uzytkownik.create({
      data: {
        imie: data.imie,
        nazwisko: data.nazwisko,
        email: data.email,
        telefon: data.telefon,
        stanowisko: data.stanowisko,
        status: 'aktywny',
      },
    });

    // Mapowanie roli lokalnej na rolę Prisma
    const rolaMap: Record<RolaUzytkownika, PrismaRola> = {
      'admin': 'admin',
      'manager': 'manager',
      'audytor': 'pracownik',
      'pracownik': 'pracownik',
      'klient': 'pracownik',
      'gość': 'pracownik',
    };

    // Utwórz konto
    const konto = await tx.konto.create({
      data: {
        email: data.email,
        hasloHash,
        rola: rolaMap[data.rola || 'pracownik'],
        statusKonta: 'oczekuje_aktywacji',
        tokenAktywacyjny,
        tokenWaznyDo: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24h
        uzytkownikId: uzytkownik.id,
      },
      include: {
        uzytkownik: true,
      },
    });

    return { konto, uzytkownik };
  });

  // Loguj utworzenie konta
  await logAktywnosc({
    kontoId: creatorId,
    typAkcji: 'UTWORZENIE',
    modul: 'UZYTKOWNICY',
    poziom: 'INFO',
    typZasobu: 'Konto',
    idZasobu: result.konto.id,
    nazwaZasobu: data.email,
    opis: `Utworzono nowe konto dla: ${data.email}`,
    szczegoly: JSON.stringify({ rola: data.rola || 'pracownik', imie: data.imie }),
    sukces: true,
  });

  return {
    konto: result.konto,
    tokenAktywacyjny,
  };
}

/**
 * Aktywuje konto użytkownika
 */
export async function aktywujKonto(token: string) {
  const konto = await prisma.konto.findUnique({
    where: { tokenAktywacyjny: token },
  });

  if (!konto) {
    throw new Error('Nieprawidłowy token aktywacyjny');
  }

  if (konto.tokenWaznyDo && new Date(konto.tokenWaznyDo) < new Date()) {
    throw new Error('Token aktywacyjny wygasł');
  }

  await prisma.konto.update({
    where: { id: konto.id },
    data: {
      statusKonta: 'aktywne',
      tokenAktywacyjny: null,
      tokenWaznyDo: null,
    },
  });

  await logAktywnosc({
    kontoId: konto.id,
    emailUzytkownika: konto.email,
    typAkcji: 'AKTYWACJA_KONTA',
    modul: 'AUTH',
    poziom: 'INFO',
    opis: 'Konto zostało aktywowane',
    sukces: true,
  });

  return true;
}

/**
 * Inicjuje proces resetu hasła
 */
export async function zainicjujResetHasla(email: string) {
  const konto = await prisma.konto.findUnique({
    where: { email },
  });

  // Nie zdradzamy czy email istnieje
  if (!konto) {
    return { success: true, message: 'Jeśli konto istnieje, email z linkiem został wysłany' };
  }

  const tokenResetuHasla = crypto.randomBytes(32).toString('hex');

  await prisma.konto.update({
    where: { id: konto.id },
    data: {
      tokenResetuHasla,
      tokenWaznyDo: new Date(Date.now() + 60 * 60 * 1000), // 1 godzina
    },
  });

  await logAktywnosc({
    kontoId: konto.id,
    emailUzytkownika: konto.email,
    typAkcji: 'RESET_HASLA',
    modul: 'AUTH',
    poziom: 'INFO',
    opis: 'Zainicjowano reset hasła',
    sukces: true,
  });

  // TODO: Wysłać email z linkiem do resetu
  // W środowisku produkcyjnym użyj np. nodemailer, resend, etc.

  return { success: true, message: 'Jeśli konto istnieje, email z linkiem został wysłany', token: tokenResetuHasla };
}

/**
 * Resetuje hasło na podstawie tokenu
 */
export async function zresetujHaslo(token: string, noweHaslo: string) {
  const konto = await prisma.konto.findUnique({
    where: { tokenResetuHasla: token },
  });

  if (!konto) {
    throw new Error('Nieprawidłowy token resetu hasła');
  }

  if (konto.tokenWaznyDo && new Date(konto.tokenWaznyDo) < new Date()) {
    throw new Error('Token resetu hasła wygasł');
  }

  const hasloHash = await bcrypt.hash(noweHaslo, 12);

  await prisma.konto.update({
    where: { id: konto.id },
    data: {
      hasloHash,
      tokenResetuHasla: null,
      tokenWaznyDo: null,
      liczbaProb: 0,
      zablokowanyDo: null,
    },
  });

  await logAktywnosc({
    kontoId: konto.id,
    emailUzytkownika: konto.email,
    typAkcji: 'ZMIANA_HASLA',
    modul: 'AUTH',
    poziom: 'INFO',
    opis: 'Hasło zostało zresetowane',
    sukces: true,
  });

  return true;
}

/**
 * Zmienia hasło użytkownika (wymaga starego hasła)
 */
export async function zmienHaslo(kontoId: string, stareHaslo: string, noweHaslo: string) {
  const konto = await prisma.konto.findUnique({
    where: { id: kontoId },
  });

  if (!konto) {
    throw new Error('Nie znaleziono konta');
  }

  const isValid = await bcrypt.compare(stareHaslo, konto.hasloHash);
  if (!isValid) {
    await logAktywnosc({
      kontoId: konto.id,
      emailUzytkownika: konto.email,
      typAkcji: 'ZMIANA_HASLA',
      modul: 'AUTH',
      poziom: 'WARNING',
      opis: 'Nieudana próba zmiany hasła - nieprawidłowe stare hasło',
      sukces: false,
      komunikatBledu: 'Nieprawidłowe stare hasło',
    });
    throw new Error('Nieprawidłowe stare hasło');
  }

  const hasloHash = await bcrypt.hash(noweHaslo, 12);

  await prisma.konto.update({
    where: { id: kontoId },
    data: { hasloHash },
  });

  await logAktywnosc({
    kontoId: konto.id,
    emailUzytkownika: konto.email,
    typAkcji: 'ZMIANA_HASLA',
    modul: 'AUTH',
    poziom: 'INFO',
    opis: 'Hasło zostało zmienione',
    sukces: true,
  });

  return true;
}

/**
 * Zmienia rolę użytkownika (tylko admin)
 */
export async function zmienRole(kontoId: string, nowaRola: RolaUzytkownika, adminId: string) {
  const [konto, admin] = await Promise.all([
    prisma.konto.findUnique({ where: { id: kontoId } }),
    prisma.konto.findUnique({ where: { id: adminId } }),
  ]);

  if (!konto) throw new Error('Nie znaleziono konta');
  if (!admin || admin.rola !== 'admin') throw new Error('Brak uprawnień');

  const staraRola = konto.rola;

  // Mapowanie roli lokalnej na rolę Prisma
  const rolaMap: Record<RolaUzytkownika, PrismaRola> = {
    'admin': 'admin',
    'manager': 'manager',
    'audytor': 'pracownik',
    'pracownik': 'pracownik',
    'klient': 'pracownik',
    'gość': 'pracownik',
  };

  await prisma.konto.update({
    where: { id: kontoId },
    data: { rola: rolaMap[nowaRola] },
  });

  await logAktywnosc({
    kontoId: adminId,
    typAkcji: 'ZMIANA_ROLI',
    modul: 'UZYTKOWNICY',
    poziom: 'SECURITY',
    typZasobu: 'Konto',
    idZasobu: kontoId,
    nazwaZasobu: konto.email,
    opis: `Zmieniono rolę użytkownika ${konto.email} z "${staraRola}" na "${nowaRola}"`,
    stanPrzed: { rola: staraRola },
    stanPo: { rola: nowaRola },
    zmienionePola: ['rola'],
    sukces: true,
  });

  return true;
}

/**
 * Blokuje/odblokowuje konto
 */
export async function zarzadzajBlokada(
  kontoId: string, 
  zablokuj: boolean, 
  adminId: string,
  powod?: string
) {
  const [konto, admin] = await Promise.all([
    prisma.konto.findUnique({ where: { id: kontoId } }),
    prisma.konto.findUnique({ where: { id: adminId } }),
  ]);

  if (!konto) throw new Error('Nie znaleziono konta');
  if (!admin || !['admin', 'manager'].includes(admin.rola)) throw new Error('Brak uprawnień');

  await prisma.konto.update({
    where: { id: kontoId },
    data: { 
      statusKonta: zablokuj ? 'zablokowane' : 'aktywne',
    },
  });

  await logAktywnosc({
    kontoId: adminId,
    typAkcji: 'BLOKADA_KONTA',
    modul: 'UZYTKOWNICY',
    poziom: 'SECURITY',
    typZasobu: 'Konto',
    idZasobu: kontoId,
    nazwaZasobu: konto.email,
    opis: zablokuj 
      ? `Zablokowano konto ${konto.email}${powod ? `: ${powod}` : ''}`
      : `Odblokowano konto ${konto.email}`,
    szczegoly: powod ? JSON.stringify({ powod }) : undefined,
    sukces: true,
  });

  return true;
}

/**
 * Pobiera uprawnienia użytkownika do modułów
 */
export async function pobierzUprawnienia(kontoId: string) {
  const konto = await prisma.konto.findUnique({
    where: { id: kontoId },
    include: {
      ustawieniaDostepuModulow: true,
    },
  });

  if (!konto) throw new Error('Nie znaleziono konta');

  // Domyślne uprawnienia na podstawie roli
  const uprawnieniaDomyslne: Record<RolaUzytkownika, Record<string, { odczyt: boolean; zapis: boolean; usuwanie: boolean }>> = {
    admin: {
      projekty: { odczyt: true, zapis: true, usuwanie: true },
      audyty: { odczyt: true, zapis: true, usuwanie: true },
      dokumenty: { odczyt: true, zapis: true, usuwanie: true },
      uzytkownicy: { odczyt: true, zapis: true, usuwanie: true },
      raporty: { odczyt: true, zapis: true, usuwanie: true },
      ustawienia: { odczyt: true, zapis: true, usuwanie: true },
      logi: { odczyt: true, zapis: false, usuwanie: false },
    },
    manager: {
      projekty: { odczyt: true, zapis: true, usuwanie: true },
      audyty: { odczyt: true, zapis: true, usuwanie: true },
      dokumenty: { odczyt: true, zapis: true, usuwanie: true },
      uzytkownicy: { odczyt: true, zapis: true, usuwanie: false },
      raporty: { odczyt: true, zapis: true, usuwanie: false },
      ustawienia: { odczyt: true, zapis: false, usuwanie: false },
      logi: { odczyt: true, zapis: false, usuwanie: false },
    },
    audytor: {
      projekty: { odczyt: true, zapis: false, usuwanie: false },
      audyty: { odczyt: true, zapis: true, usuwanie: false },
      dokumenty: { odczyt: true, zapis: true, usuwanie: false },
      uzytkownicy: { odczyt: true, zapis: false, usuwanie: false },
      raporty: { odczyt: true, zapis: true, usuwanie: false },
      ustawienia: { odczyt: false, zapis: false, usuwanie: false },
      logi: { odczyt: false, zapis: false, usuwanie: false },
    },
    pracownik: {
      projekty: { odczyt: true, zapis: false, usuwanie: false },
      audyty: { odczyt: true, zapis: false, usuwanie: false },
      dokumenty: { odczyt: true, zapis: false, usuwanie: false },
      uzytkownicy: { odczyt: false, zapis: false, usuwanie: false },
      raporty: { odczyt: false, zapis: false, usuwanie: false },
      ustawienia: { odczyt: false, zapis: false, usuwanie: false },
      logi: { odczyt: false, zapis: false, usuwanie: false },
    },
    klient: {
      projekty: { odczyt: true, zapis: false, usuwanie: false },
      audyty: { odczyt: true, zapis: false, usuwanie: false },
      dokumenty: { odczyt: true, zapis: false, usuwanie: false },
      uzytkownicy: { odczyt: false, zapis: false, usuwanie: false },
      raporty: { odczyt: true, zapis: false, usuwanie: false },
      ustawienia: { odczyt: false, zapis: false, usuwanie: false },
      logi: { odczyt: false, zapis: false, usuwanie: false },
    },
    'gość': {
      projekty: { odczyt: true, zapis: false, usuwanie: false },
      audyty: { odczyt: false, zapis: false, usuwanie: false },
      dokumenty: { odczyt: true, zapis: false, usuwanie: false },
      uzytkownicy: { odczyt: false, zapis: false, usuwanie: false },
      raporty: { odczyt: false, zapis: false, usuwanie: false },
      ustawienia: { odczyt: false, zapis: false, usuwanie: false },
      logi: { odczyt: false, zapis: false, usuwanie: false },
    },
  };

  // Pobierz domyślne uprawnienia dla roli
  const uprawnienia = { ...uprawnieniaDomyslne[konto.rola as RolaUzytkownika] };

  // Nadpisz indywidualnymi ustawieniami
  for (const ustawienie of konto.ustawieniaDostepuModulow) {
    uprawnienia[ustawienie.modul] = {
      odczyt: ustawienie.mozliwoscOdczytu,
      zapis: ustawienie.mozliwoscZapisu,
      usuwanie: ustawienie.mozliwoscUsuwania,
    };
  }

  return {
    rola: konto.rola,
    uprawnienia,
  };
}

/**
 * Sprawdza czy użytkownik ma dostęp do modułu
 */
export async function sprawdzDostep(
  kontoId: string, 
  modul: string, 
  poziom: 'odczyt' | 'zapis' | 'usuwanie'
): Promise<boolean> {
  const { uprawnienia } = await pobierzUprawnienia(kontoId);
  return uprawnienia[modul]?.[poziom] ?? false;
}
