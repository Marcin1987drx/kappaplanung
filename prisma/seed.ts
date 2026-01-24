import { PrismaClient, StatusPracownika, StatusProjektu, TypZadania, PoziomUzytkownika, KategoriaOdznaki, TypKudos } from '@prisma/client';

// Wartości enum bez polskich znaków
const PoziomyUzytkownika = {
  stazysta: 'stazysta' as PoziomUzytkownika,
  junior: 'junior' as PoziomUzytkownika,
  regular: 'regular' as PoziomUzytkownika,
  senior: 'senior' as PoziomUzytkownika,
  expert: 'expert' as PoziomUzytkownika,
  master: 'master' as PoziomUzytkownika,
};

const TypyKudos = {
  dziekuje: 'dziekuje' as TypKudos,
  swietna_robota: 'swietna_robota' as TypKudos,
  pomocna_dlon: 'pomocna_dlon' as TypKudos,
  inspiracja: 'inspiracja' as TypKudos,
  team_player: 'team_player' as TypKudos,
  problem_solver: 'problem_solver' as TypKudos,
};
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';
import bcrypt from 'bcryptjs';
import path from 'path';

const dbPath = process.env.DATABASE_PATH || path.join(process.cwd(), 'prisma', 'data', 'kappaplanung.db');
const adapter = new PrismaBetterSqlite3({ url: `file:${dbPath}` });

const prisma = new PrismaClient({ adapter });

async function main() {
  console.log('🌱 Seeding database...');

  // Usuwamy istniejące dane w odpowiedniej kolejności
  // Najpierw tabele gamifikacji (nowe)
  try {
    await prisma.ogloszenie.deleteMany();
    await prisma.zamianaZmiany.deleteMany();
    await prisma.wniosekUrlopowy.deleteMany();
    await prisma.wpisObecnosci.deleteMany();
    await prisma.kudos.deleteMany();
    await prisma.historiaXP.deleteMany();
    await prisma.przyznanaOdznaka.deleteMany();
    await prisma.odznaka.deleteMany();
    await prisma.statystykiUzytkownika.deleteMany();
  } catch (e) {
    console.log('Tabele gamifikacji nie istnieją jeszcze, pomijam...');
  }

  // Tabele messaging
  try {
    await prisma.potwierdzenieAlertu.deleteMany();
    await prisma.alertSystemowy.deleteMany();
    await prisma.statusOdczytuWiadomosci.deleteMany();
    await prisma.wzmiankaWiadomosci.deleteMany();
    await prisma.reakcjaWiadomosci.deleteMany();
    await prisma.zalacznikWiadomosci.deleteMany();
    await prisma.wiadomosc.deleteMany();
    await prisma.czlonekKanalu.deleteMany();
    await prisma.kanalWiadomosci.deleteMany();
  } catch (e) {
    console.log('Tabele messaging nie istnieją jeszcze, pomijam...');
  }
  
  await prisma.logAktywnosci.deleteMany();
  await prisma.raportAudytowy.deleteMany();
  await prisma.powiadomienie.deleteMany();
  await prisma.ustawienieDostepuModulu.deleteMany();
  await prisma.sesja.deleteMany();
  await prisma.odpowiedzAudytu.deleteMany();
  await prisma.audyt.deleteMany();
  await prisma.pytanieChecklisty.deleteMany();
  await prisma.checklista.deleteMany();
  await prisma.przypisanie.deleteMany();
  await prisma.uwagaProjektKw.deleteMany();
  await prisma.zalacznik.deleteMany();
  // Dokumenty
  await prisma.dokumentPytanie.deleteMany();
  await prisma.dokumentTag.deleteMany();
  await prisma.dokument.deleteMany();
  await prisma.tag.deleteMany();
  // Pozostałe
  await prisma.czescProjektu.deleteMany();
  await prisma.projekt.deleteMany();
  await prisma.komentarzTydzien.deleteMany();
  await prisma.urlopTydzien.deleteMany();
  await prisma.kwalifikacja.deleteMany();
  await prisma.konto.deleteMany();
  await prisma.uzytkownik.deleteMany();

  // Tworzenie pracowników
  const pracownicy = await Promise.all([
    prisma.uzytkownik.create({
      data: {
        imie: 'Jan',
        nazwisko: 'Kowalski',
        email: 'jan.kowalski@kappa.de',
        telefon: '+49 123 456 789',
        stanowisko: 'Audytor Senior',
        kolor: '#3b82f6', // blue
        status: StatusPracownika.aktywny,
        kwalifikacje: {
          create: [
            { nazwa: 'Audytor wewnętrzny', poziom: 5 },
            { nazwa: 'VDA 6.3', poziom: 4 },
          ],
        },
      },
    }),
    prisma.uzytkownik.create({
      data: {
        imie: 'Anna',
        nazwisko: 'Nowak',
        email: 'anna.nowak@kappa.de',
        telefon: '+49 123 456 790',
        stanowisko: 'Technik jakości',
        kolor: '#10b981', // green
        status: StatusPracownika.aktywny,
        kwalifikacje: {
          create: [
            { nazwa: 'Pomiar przyczepności', poziom: 5 },
            { nazwa: 'Messlehre', poziom: 3 },
          ],
        },
      },
    }),
    prisma.uzytkownik.create({
      data: {
        imie: 'Piotr',
        nazwisko: 'Wiśniewski',
        email: 'piotr.wisniewski@kappa.de',
        stanowisko: 'Technik',
        kolor: '#f59e0b', // yellow
        status: StatusPracownika.aktywny,
      },
    }),
    prisma.uzytkownik.create({
      data: {
        imie: 'Maria',
        nazwisko: 'Zielińska',
        email: 'maria.zielinska@kappa.de',
        stanowisko: 'Specjalista ds. audytów',
        kolor: '#ef4444', // red
        status: StatusPracownika.aktywny,
        kwalifikacje: {
          create: [
            { nazwa: 'Audytor wewnętrzny', poziom: 4 },
            { nazwa: 'ISO 9001', poziom: 5 },
          ],
        },
      },
    }),
  ]);

  console.log(`✅ Created ${pracownicy.length} workers`);

  // Tworzenie kont użytkowników z domyślnymi hasłami
  const hasloHash = await bcrypt.hash('Admin123!', 12);
  
  // Konto administratora
  const adminKonto = await prisma.konto.create({
    data: {
      email: 'admin@kappa.de',
      hasloHash,
      rola: 'admin',
      statusKonta: 'aktywne',
      uzytkownikId: pracownicy[0].id, // Przypisane do Jana Kowalskiego
    },
  });

  // Konto managera
  const managerKonto = await prisma.konto.create({
    data: {
      email: 'anna.nowak@kappa.de',
      hasloHash: await bcrypt.hash('Manager123!', 12),
      rola: 'manager',
      statusKonta: 'aktywne',
      uzytkownikId: pracownicy[1].id,
    },
  });

  // Konto audytora
  const audytorKonto = await prisma.konto.create({
    data: {
      email: 'maria.zielinska@kappa.de',
      hasloHash: await bcrypt.hash('Audytor123!', 12),
      rola: 'audytor',
      statusKonta: 'aktywne',
      uzytkownikId: pracownicy[3].id,
    },
  });

  // Konto pracownika
  const pracownikKonto = await prisma.konto.create({
    data: {
      email: 'piotr.wisniewski@kappa.de',
      hasloHash: await bcrypt.hash('Pracownik123!', 12),
      rola: 'pracownik',
      statusKonta: 'aktywne',
      uzytkownikId: pracownicy[2].id,
    },
  });

  console.log(`✅ Created 4 user accounts`);
  console.log('   📧 Admin: admin@kappa.de / Admin123!');
  console.log('   📧 Manager: anna.nowak@kappa.de / Manager123!');
  console.log('   📧 Audytor: maria.zielinska@kappa.de / Audytor123!');
  console.log('   📧 Pracownik: piotr.wisniewski@kappa.de / Pracownik123!');

  // Tworzenie projektów
  const projekty = await Promise.all([
    prisma.projekt.create({
      data: {
        nazwa: 'BMW G1X',
        klient: 'BMW',
        status: StatusProjektu.w_trakcie,
        uwagi: 'Priorytetowy projekt dla nowej serii',
        czesci: {
          create: [
            {
              nazwa: 'I-Tafel',
              sapNumer: 'SAP-001234',
              iloscAudyt: 10,
              czasAudyt: 53,
              iloscPrzyczepnosc: 5,
              czasPrzyczepnosc: 20,
            },
            {
              nazwa: 'Miko',
              sapNumer: 'SAP-001235',
              iloscAudyt: 8,
              czasAudyt: 20,
              iloscPrzyczepnosc: 4,
              czasPrzyczepnosc: 15,
            },
            {
              nazwa: 'Dekorleiste',
              sapNumer: 'SAP-001236',
              iloscAudyt: 6,
              czasAudyt: 30,
              iloscPrzyczepnosc: 3,
              czasPrzyczepnosc: 12,
            },
          ],
        },
      },
    }),
    prisma.projekt.create({
      data: {
        nazwa: 'Daimler X290',
        klient: 'Mercedes-Benz',
        status: StatusProjektu.w_trakcie,
        czesci: {
          create: [
            {
              nazwa: 'I-Tafel',
              sapNumer: 'SAP-002001',
              iloscAudyt: 12,
              czasAudyt: 40,
              iloscPrzyczepnosc: 6,
              czasPrzyczepnosc: 25,
            },
            {
              nazwa: 'Türverkleidung',
              sapNumer: 'SAP-002002',
              iloscAudyt: 8,
              czasAudyt: 35,
              iloscPrzyczepnosc: 4,
              czasPrzyczepnosc: 18,
            },
          ],
        },
      },
    }),
    prisma.projekt.create({
      data: {
        nazwa: 'Daimler BR223',
        klient: 'Mercedes-Benz',
        status: StatusProjektu.planowany,
        czesci: {
          create: [
            {
              nazwa: 'I-Tafel AR HUD',
              sapNumer: 'SAP-003001',
              iloscAudyt: 15,
              czasAudyt: 7,
              iloscPrzyczepnosc: 8,
              czasPrzyczepnosc: 10,
            },
          ],
        },
      },
    }),
    prisma.projekt.create({
      data: {
        nazwa: 'VW ID.4',
        klient: 'Volkswagen',
        status: StatusProjektu.planowany,
        uwagi: 'Projekt elektryczny - szczególne wymagania',
        czesci: {
          create: [
            {
              nazwa: 'Dashboard',
              sapNumer: 'SAP-004001',
              iloscAudyt: 10,
              czasAudyt: 45,
              iloscPrzyczepnosc: 5,
              czasPrzyczepnosc: 22,
            },
          ],
        },
      },
    }),
  ]);

  console.log(`✅ Created ${projekty.length} projects`);

  // Pobieramy części do przypisań
  const czesci = await prisma.czescProjektu.findMany();

  // Tworzenie przypisań dla aktualnego tygodnia i kolejnych
  const currentYear = new Date().getFullYear();
  const currentWeek = getWeekNumber(new Date());

  const przypisania = [];
  for (let week = currentWeek; week <= currentWeek + 4; week++) {
    // Jan - audyty BMW
    przypisania.push(
      prisma.przypisanie.create({
        data: {
          rok: currentYear,
          tydzien: week,
          zmiana: 1,
          typZadania: TypZadania.audyt,
          projektId: projekty[0].id,
          uzytkownikId: pracownicy[0].id,
          czescId: czesci.find(c => c.projektId === projekty[0].id)?.id,
        },
      })
    );

    // Anna - przyczepność Daimler
    przypisania.push(
      prisma.przypisanie.create({
        data: {
          rok: currentYear,
          tydzien: week,
          zmiana: 1,
          typZadania: TypZadania.przyczepnosc,
          projektId: projekty[1].id,
          uzytkownikId: pracownicy[1].id,
          czescId: czesci.find(c => c.projektId === projekty[1].id)?.id,
        },
      })
    );
  }

  await Promise.all(przypisania);
  console.log(`✅ Created ${przypisania.length} assignments`);

  // ===========================================
  // TAGI
  // ===========================================
  const tagi = await Promise.all([
    prisma.tag.create({ data: { nazwa: 'VDA 6.3', kolor: '#ef4444' } }),
    prisma.tag.create({ data: { nazwa: 'Specyfikacja', kolor: '#3b82f6' } }),
    prisma.tag.create({ data: { nazwa: 'Lakierowanie', kolor: '#22c55e' } }),
    prisma.tag.create({ data: { nazwa: 'Montaż', kolor: '#f59e0b' } }),
    prisma.tag.create({ data: { nazwa: 'Kontrola jakości', kolor: '#8b5cf6' } }),
    prisma.tag.create({ data: { nazwa: 'BHP', kolor: '#ec4899' } }),
    prisma.tag.create({ data: { nazwa: 'Norma', kolor: '#06b6d4' } }),
    prisma.tag.create({ data: { nazwa: 'Procedura', kolor: '#84cc16' } }),
  ]);
  console.log(`✅ Created ${tagi.length} tags`);

  // ===========================================
  // DOKUMENTY
  // ===========================================
  const dokumenty = await Promise.all([
    // Dokumenty ogólne
    prisma.dokument.create({
      data: {
        nazwa: 'VDA 6.3 - Audyt procesu',
        nazwaPliku: 'VDA_6.3_Audyt_procesu.pdf',
        opis: 'Oficjalny standard VDA 6.3 dla audytów procesów produkcyjnych',
        kategoria: 'instrukcja',
        mimeType: 'application/pdf',
        rozmiar: 2456000,
        sciezka: '/dokumenty/vda/VDA_6.3_Audyt_procesu.pdf',
        liczbaStron: 156,
        jezyk: 'de',
        tagi: {
          create: [
            { tagId: tagi[0].id }, // VDA 6.3
            { tagId: tagi[6].id }, // Norma
          ]
        }
      },
    }),
    prisma.dokument.create({
      data: {
        nazwa: 'Procedura kontroli jakości',
        nazwaPliku: 'Procedura_KJ_v2.1.pdf',
        opis: 'Aktualna procedura kontroli jakości dla wszystkich projektów',
        kategoria: 'procedura',
        mimeType: 'application/pdf',
        rozmiar: 845000,
        sciezka: '/dokumenty/procedury/Procedura_KJ_v2.1.pdf',
        liczbaStron: 24,
        jezyk: 'pl',
        tagi: {
          create: [
            { tagId: tagi[4].id }, // Kontrola jakości
            { tagId: tagi[7].id }, // Procedura
          ]
        }
      },
    }),
    prisma.dokument.create({
      data: {
        nazwa: 'Instrukcja BHP - Lakiernia',
        nazwaPliku: 'BHP_Lakiernia_2025.pdf',
        opis: 'Instrukcja bezpieczeństwa i higieny pracy dla działu lakierni',
        kategoria: 'instrukcja',
        mimeType: 'application/pdf',
        rozmiar: 1234000,
        sciezka: '/dokumenty/bhp/BHP_Lakiernia_2025.pdf',
        liczbaStron: 18,
        jezyk: 'pl',
        tagi: {
          create: [
            { tagId: tagi[5].id }, // BHP
            { tagId: tagi[2].id }, // Lakierowanie
          ]
        }
      },
    }),
    // Dokumenty projektowe - BMW G70
    prisma.dokument.create({
      data: {
        nazwa: 'BMW G70 - Specyfikacja Armaturenbrett',
        nazwaPliku: 'BMW_G70_Spec_Armaturenbrett.pdf',
        opis: 'Specyfikacja techniczna dla deski rozdzielczej BMW G70',
        kategoria: 'specyfikacja',
        mimeType: 'application/pdf',
        rozmiar: 3456000,
        sciezka: '/dokumenty/projekty/bmw/BMW_G70_Spec_Armaturenbrett.pdf',
        liczbaStron: 48,
        jezyk: 'de',
        projektId: projekty[0].id,
        tagi: {
          create: [
            { tagId: tagi[1].id }, // Specyfikacja
          ]
        }
      },
    }),
    prisma.dokument.create({
      data: {
        nazwa: 'BMW G70 - Rysunek techniczny konsoli',
        nazwaPliku: 'BMW_G70_Rysunek_Konsola.pdf',
        opis: 'Rysunek techniczny konsoli środkowej',
        kategoria: 'rysunek',
        mimeType: 'application/pdf',
        rozmiar: 5678000,
        sciezka: '/dokumenty/projekty/bmw/BMW_G70_Rysunek_Konsola.pdf',
        liczbaStron: 12,
        jezyk: 'de',
        projektId: projekty[0].id,
        czescId: czesci.find(c => c.nazwa === 'Konsola środkowa')?.id,
      },
    }),
    // Dokumenty projektowe - Daimler X290
    prisma.dokument.create({
      data: {
        nazwa: 'Mercedes X290 - I-Tafel Specyfikacja',
        nazwaPliku: 'X290_I_Tafel_Spec.pdf',
        opis: 'Specyfikacja I-Tafel dla projektu Daimler X290',
        kategoria: 'specyfikacja',
        mimeType: 'application/pdf',
        rozmiar: 2890000,
        sciezka: '/dokumenty/projekty/daimler/X290_I_Tafel_Spec.pdf',
        liczbaStron: 36,
        jezyk: 'de',
        projektId: projekty[1].id,
        czescId: czesci.find(c => c.nazwa === 'I-Tafel')?.id,
        tagi: {
          create: [
            { tagId: tagi[1].id }, // Specyfikacja
          ]
        }
      },
    }),
    prisma.dokument.create({
      data: {
        nazwa: 'Mercedes X290 - Instrukcja montażu',
        nazwaPliku: 'X290_Montaz_Instrukcja.pdf',
        opis: 'Instrukcja montażu elementów wnętrza',
        kategoria: 'instrukcja',
        mimeType: 'application/pdf',
        rozmiar: 1567000,
        sciezka: '/dokumenty/projekty/daimler/X290_Montaz_Instrukcja.pdf',
        liczbaStron: 28,
        jezyk: 'de',
        projektId: projekty[1].id,
        tagi: {
          create: [
            { tagId: tagi[3].id }, // Montaż
          ]
        }
      },
    }),
    // Zdjęcia i obrazy
    prisma.dokument.create({
      data: {
        nazwa: 'Wzorzec koloru RAL 9005',
        nazwaPliku: 'RAL_9005_wzorzec.jpg',
        opis: 'Wzorzec koloru czarnego RAL 9005 dla lakierni',
        kategoria: 'inne',
        mimeType: 'image/jpeg',
        rozmiar: 234000,
        sciezka: '/dokumenty/wzorce/RAL_9005_wzorzec.jpg',
        jezyk: 'pl',
        tagi: {
          create: [
            { tagId: tagi[2].id }, // Lakierowanie
            { tagId: tagi[4].id }, // Kontrola jakości
          ]
        }
      },
    }),
    prisma.dokument.create({
      data: {
        nazwa: 'Formularz audytu VDA 6.3',
        nazwaPliku: 'Formularz_VDA_6.3.xlsx',
        opis: 'Pusty formularz do przeprowadzania audytów VDA 6.3',
        kategoria: 'checklista',
        mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        rozmiar: 156000,
        sciezka: '/dokumenty/formularze/Formularz_VDA_6.3.xlsx',
        jezyk: 'pl',
        tagi: {
          create: [
            { tagId: tagi[0].id }, // VDA 6.3
            { tagId: tagi[7].id }, // Procedura
          ]
        }
      },
    }),
    prisma.dokument.create({
      data: {
        nazwa: 'Certyfikat ISO 9001',
        nazwaPliku: 'Certyfikat_ISO_9001_2024.pdf',
        opis: 'Aktualny certyfikat ISO 9001:2015',
        kategoria: 'certyfikat',
        mimeType: 'application/pdf',
        rozmiar: 567000,
        sciezka: '/dokumenty/certyfikaty/Certyfikat_ISO_9001_2024.pdf',
        liczbaStron: 2,
        jezyk: 'pl',
        tagi: {
          create: [
            { tagId: tagi[6].id }, // Norma
            { tagId: tagi[4].id }, // Kontrola jakości
          ]
        }
      },
    }),
  ]);
  console.log(`✅ Created ${dokumenty.length} documents`);

  // Tworzenie checklisty
  const checklista = await prisma.checklista.create({
    data: {
      nazwa: 'Audyt produktu - ogólny',
      opis: 'Standardowa checklista dla audytu produktu',
      kategoria: 'Produkt',
      pytania: {
        create: [
          { tresc: 'Czy wymiary są zgodne ze specyfikacją?', kolejnosc: 1, wymagane: true },
          { tresc: 'Czy powierzchnia jest wolna od wad wizualnych?', kolejnosc: 2, wymagane: true },
          { tresc: 'Czy oznaczenia są czytelne i kompletne?', kolejnosc: 3, wymagane: true },
          { tresc: 'Czy kolor jest zgodny z wzorcem?', kolejnosc: 4, wymagane: true },
          { tresc: 'Uwagi dodatkowe', kolejnosc: 5, wymagane: false, typOdpowiedzi: 'tekst' },
        ],
      },
    },
  });

  console.log(`✅ Created checklist: ${checklista.nazwa}`);

  // ============================================
  // GAMIFIKACJA - Odznaki
  // ============================================
  const odznaki = await Promise.all([
    // Obecność
    prisma.odznaka.create({
      data: {
        kod: 'zelazny_czlowiek',
        nazwa: 'Żelazny człowiek',
        opis: '30 dni bez nieobecności',
        ikona: '🏆',
        kolor: 'bg-yellow-500',
        kategoria: KategoriaOdznaki.obecnosc,
        warunek: JSON.stringify({ typ: 'streak', wartosc: 30 }),
        xpNagroda: 200,
        rzadkosc: 'rare',
      },
    }),
    prisma.odznaka.create({
      data: {
        kod: 'punktualny',
        nazwa: 'Punktualny',
        opis: 'Tydzień bez spóźnień',
        ikona: '⏰',
        kolor: 'bg-green-500',
        kategoria: KategoriaOdznaki.obecnosc,
        warunek: JSON.stringify({ typ: 'brak_spolnien_tydzien', wartosc: 7 }),
        xpNagroda: 50,
        rzadkosc: 'common',
      },
    }),
    prisma.odznaka.create({
      data: {
        kod: 'seria_tygodniowa',
        nazwa: 'Seria tygodniowa',
        opis: '5 tygodni z rzędu pełna obecność',
        ikona: '🔥',
        kolor: 'bg-orange-500',
        kategoria: KategoriaOdznaki.obecnosc,
        warunek: JSON.stringify({ typ: 'streak_tygodnie', wartosc: 5 }),
        xpNagroda: 150,
        rzadkosc: 'uncommon',
      },
    }),
    // Produktywność
    prisma.odznaka.create({
      data: {
        kod: 'perfekcjonista',
        nazwa: 'Perfekcjonista',
        opis: '100% ukończonych checklistów',
        ikona: '🌟',
        kolor: 'bg-purple-500',
        kategoria: KategoriaOdznaki.produktywnosc,
        warunek: JSON.stringify({ typ: 'checklisty_100_procent', wartosc: 10 }),
        xpNagroda: 300,
        rzadkosc: 'epic',
      },
    }),
    prisma.odznaka.create({
      data: {
        kod: 'pracowity',
        nazwa: 'Pracowity',
        opis: 'Wykonaj 50 checklistów',
        ikona: '📋',
        kolor: 'bg-blue-500',
        kategoria: KategoriaOdznaki.produktywnosc,
        warunek: JSON.stringify({ typ: 'checklisty_ilosc', wartosc: 50 }),
        xpNagroda: 100,
        rzadkosc: 'common',
      },
    }),
    // Jakość
    prisma.odznaka.create({
      data: {
        kod: 'audytor_pro',
        nazwa: 'Audytor Pro',
        opis: 'Przeprowadź 25 audytów',
        ikona: '🔍',
        kolor: 'bg-indigo-500',
        kategoria: KategoriaOdznaki.audyty,
        warunek: JSON.stringify({ typ: 'audyty_ilosc', wartosc: 25 }),
        xpNagroda: 200,
        rzadkosc: 'uncommon',
      },
    }),
    // Zespół
    prisma.odznaka.create({
      data: {
        kod: 'pomocna_dlon',
        nazwa: 'Pomocna dłoń',
        opis: '10 zamian zmian z kolegami',
        ikona: '🤝',
        kolor: 'bg-teal-500',
        kategoria: KategoriaOdznaki.zespol,
        warunek: JSON.stringify({ typ: 'zamiany_zmian', wartosc: 10 }),
        xpNagroda: 150,
        rzadkosc: 'uncommon',
      },
    }),
    prisma.odznaka.create({
      data: {
        kod: 'team_player',
        nazwa: 'Team Player',
        opis: 'Otrzymaj 20 kudosów od kolegów',
        ikona: '👏',
        kolor: 'bg-pink-500',
        kategoria: KategoriaOdznaki.zespol,
        warunek: JSON.stringify({ typ: 'kudos_otrzymane', wartosc: 20 }),
        xpNagroda: 100,
        rzadkosc: 'common',
      },
    }),
    // Dokumenty
    prisma.odznaka.create({
      data: {
        kod: 'dokumentalista',
        nazwa: 'Dokumentalista',
        opis: 'Prześlij 50 dokumentów',
        ikona: '📚',
        kolor: 'bg-amber-500',
        kategoria: KategoriaOdznaki.dokumenty,
        warunek: JSON.stringify({ typ: 'dokumenty_ilosc', wartosc: 50 }),
        xpNagroda: 100,
        rzadkosc: 'common',
      },
    }),
    // Specjalne
    prisma.odznaka.create({
      data: {
        kod: 'mistrz',
        nazwa: 'Mistrz',
        opis: 'Osiągnij poziom Master',
        ikona: '👑',
        kolor: 'bg-gradient-to-r from-yellow-400 to-orange-500',
        kategoria: KategoriaOdznaki.specjalne,
        warunek: JSON.stringify({ typ: 'poziom', wartosc: 'master' }),
        xpNagroda: 500,
        rzadkosc: 'legendary',
        ukryta: true,
      },
    }),
    prisma.odznaka.create({
      data: {
        kod: 'pierwsza_zmiana',
        nazwa: 'Pierwsza zmiana',
        opis: 'Ukończ swoją pierwszą zmianę',
        ikona: '🎯',
        kolor: 'bg-green-400',
        kategoria: KategoriaOdznaki.specjalne,
        warunek: JSON.stringify({ typ: 'pierwsza_zmiana', wartosc: 1 }),
        xpNagroda: 25,
        rzadkosc: 'common',
      },
    }),
  ]);

  console.log(`✅ Created ${odznaki.length} badges`);

  // ============================================
  // STATYSTYKI UŻYTKOWNIKÓW
  // ============================================
  const statystyki = await Promise.all(
    pracownicy.map((p, index) => {
      const xpValues = [1250, 850, 320, 2100];
      const poziomy = [PoziomyUzytkownika.regular, PoziomyUzytkownika.regular, PoziomyUzytkownika.junior, PoziomyUzytkownika.senior];
      const streaki = [12, 8, 3, 25];
      
      return prisma.statystykiUzytkownika.create({
        data: {
          uzytkownikId: p.id,
          xp: xpValues[index],
          poziom: poziomy[index],
          aktualnyStreak: streaki[index],
          najdluzszyStreak: streaki[index] + 5,
          ostatniDzienStreaka: new Date(),
          dniObecnosci: 45 + index * 10,
          dniNieobecnosci: index,
          dniUrlopu: 3 + index,
          spolnienia: index === 2 ? 2 : 0,
          wykonaneChecklisty: 15 + index * 8,
          przeprowadzoneAudyty: 5 + index * 3,
          dodaneDokumenty: 10 + index * 5,
          zamianyZmian: 3 + index,
          kudosyOtrzymane: 8 + index * 2,
          kudosyDane: 5 + index * 2,
          czasPracyMiesiac: 160 * 60, // 160h w minutach
          nadgodzinyMiesiac: index * 60, // nadgodziny
          urlopyRoczneDostepne: 26,
          urlopyWykorzystane: 3 + index,
        },
      });
    })
  );

  console.log(`✅ Created ${statystyki.length} user statistics`);

  // ============================================
  // PRZYZNANE ODZNAKI
  // ============================================
  const przyznaneOdznaki = await Promise.all([
    // Jan Kowalski - kilka odznak
    prisma.przyznanaOdznaka.create({
      data: {
        odznakaId: odznaki[0].id, // Żelazny człowiek
        uzytkownikId: pracownicy[0].id,
        dataZdobycia: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
        zobaczona: true,
        wyrozoniona: true,
      },
    }),
    prisma.przyznanaOdznaka.create({
      data: {
        odznakaId: odznaki[1].id, // Punktualny
        uzytkownikId: pracownicy[0].id,
        zobaczona: true,
      },
    }),
    prisma.przyznanaOdznaka.create({
      data: {
        odznakaId: odznaki[4].id, // Pracowity
        uzytkownikId: pracownicy[0].id,
        zobaczona: true,
      },
    }),
    // Anna Nowak
    prisma.przyznanaOdznaka.create({
      data: {
        odznakaId: odznaki[1].id, // Punktualny
        uzytkownikId: pracownicy[1].id,
        zobaczona: true,
      },
    }),
    prisma.przyznanaOdznaka.create({
      data: {
        odznakaId: odznaki[6].id, // Pomocna dłoń
        uzytkownikId: pracownicy[1].id,
        zobaczona: false, // Nowa!
      },
    }),
    // Maria Zielińska - ekspert
    prisma.przyznanaOdznaka.create({
      data: {
        odznakaId: odznaki[3].id, // Perfekcjonista
        uzytkownikId: pracownicy[3].id,
        zobaczona: true,
        wyrozoniona: true,
      },
    }),
    prisma.przyznanaOdznaka.create({
      data: {
        odznakaId: odznaki[5].id, // Audytor Pro
        uzytkownikId: pracownicy[3].id,
        zobaczona: true,
      },
    }),
    // Piotr - początkujący
    prisma.przyznanaOdznaka.create({
      data: {
        odznakaId: odznaki[10].id, // Pierwsza zmiana
        uzytkownikId: pracownicy[2].id,
        zobaczona: true,
      },
    }),
  ]);

  console.log(`✅ Created ${przyznaneOdznaki.length} awarded badges`);

  // ============================================
  // KUDOS
  // ============================================
  const kudosy = await Promise.all([
    prisma.kudos.create({
      data: {
        odUzytkownikaId: pracownicy[1].id,
        dlaUzytkownikaId: pracownicy[0].id,
        typ: TypyKudos.swietna_robota,
        wiadomosc: 'Super przeprowadzony audyt! 👏',
        publiczne: true,
        zobaczone: true,
      },
    }),
    prisma.kudos.create({
      data: {
        odUzytkownikaId: pracownicy[3].id,
        dlaUzytkownikaId: pracownicy[0].id,
        typ: TypyKudos.pomocna_dlon,
        wiadomosc: 'Dzięki za pomoc z dokumentacją',
        publiczne: true,
        zobaczone: false,
      },
    }),
    prisma.kudos.create({
      data: {
        odUzytkownikaId: pracownicy[0].id,
        dlaUzytkownikaId: pracownicy[1].id,
        typ: TypyKudos.team_player,
        wiadomosc: 'Świetna współpraca przy projekcie BMW!',
        publiczne: true,
        zobaczone: true,
      },
    }),
    prisma.kudos.create({
      data: {
        odUzytkownikaId: pracownicy[2].id,
        dlaUzytkownikaId: pracownicy[3].id,
        typ: TypyKudos.inspiracja,
        wiadomosc: 'Dziękuję za mentoring! 🙏',
        publiczne: true,
        zobaczone: true,
      },
    }),
  ]);

  console.log(`✅ Created ${kudosy.length} kudos`);

  // ============================================
  // WPISY OBECNOŚCI (ostatni tydzień)
  // ============================================
  const dzisiaj = new Date();
  const wpisyObecnosci = [];

  for (let i = 0; i < 7; i++) {
    const data = new Date(dzisiaj);
    data.setDate(data.getDate() - i);
    
    // Pomijamy weekend
    if (data.getDay() === 0 || data.getDay() === 6) continue;

    for (let j = 0; j < pracownicy.length; j++) {
      const godzinaStart = new Date(data);
      godzinaStart.setHours(6 + (j % 3) * 8, 0, 0, 0);
      
      const godzinaKoniec = new Date(data);
      godzinaKoniec.setHours(14 + (j % 3) * 8, 0, 0, 0);

      wpisyObecnosci.push(
        prisma.wpisObecnosci.create({
          data: {
            uzytkownikId: pracownicy[j].id,
            data: data,
            status: j === 2 && i === 1 ? 'urlop' : 'obecny',
            godzinaRozpoczecia: godzinaStart,
            godzinaZakonczenia: i === 0 ? undefined : godzinaKoniec,
            zmiana: (j % 3) + 1,
            projektId: projekty[j % projekty.length].id,
            zweryfikowane: i > 0,
          },
        })
      );
    }
  }

  await Promise.all(wpisyObecnosci);
  console.log(`✅ Created ${wpisyObecnosci.length} attendance entries`);

  // ============================================
  // OGŁOSZENIA
  // ============================================
  const ogloszenia = await Promise.all([
    prisma.ogloszenie.create({
      data: {
        autorId: pracownicy[0].id,
        typ: 'informacja',
        tytul: 'Spotkanie zespołu',
        tresc: 'Przypominam o spotkaniu zespołu w piątek o 10:00 w sali konferencyjnej.',
        przypiete: true,
      },
    }),
    prisma.ogloszenie.create({
      data: {
        autorId: pracownicy[3].id,
        typ: 'gratulacje',
        tytul: '🎉 Gratulacje dla Anny!',
        tresc: 'Anna Nowak zdobyła odznakę "Pomocna dłoń"! Brawo! 👏',
        liczbaPolubien: 3,
        polubienia: JSON.stringify([pracownicy[0].id, pracownicy[2].id, pracownicy[3].id]),
      },
    }),
    prisma.ogloszenie.create({
      data: {
        autorId: pracownicy[1].id,
        typ: 'pilne',
        tytul: 'Aktualizacja procedur audytowych',
        tresc: 'Od przyszłego tygodnia obowiązują nowe procedury audytowe. Proszę o zapoznanie się z dokumentacją.',
      },
    }),
  ]);

  console.log(`✅ Created ${ogloszenia.length} announcements`);

  console.log('');
  console.log('🎉 Database seeded successfully!');
  console.log('');
  console.log('📊 Summary:');
  console.log(`   - Workers: ${pracownicy.length}`);
  console.log(`   - Projects: ${projekty.length}`);
  console.log(`   - Parts: ${czesci.length}`);
  console.log(`   - Assignments: ${przypisania.length}`);
  console.log(`   - Tags: ${tagi.length}`);
  console.log(`   - Documents: ${dokumenty.length}`);
  console.log(`   - Checklists: 1`);
}

// Pomocnicza funkcja do obliczania numeru tygodnia
function getWeekNumber(date: Date): number {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
}

main()
  .catch((e) => {
    console.error('❌ Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
