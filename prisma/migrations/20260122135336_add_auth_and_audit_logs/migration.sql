-- AlterTable
ALTER TABLE "uzytkownicy" ADD COLUMN "zdjecie" TEXT;

-- CreateTable
CREATE TABLE "konta" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "email" TEXT NOT NULL,
    "hasloHash" TEXT NOT NULL,
    "rola" TEXT NOT NULL DEFAULT 'pracownik',
    "statusKonta" TEXT NOT NULL DEFAULT 'oczekuje_aktywacji',
    "tokenAktywacyjny" TEXT,
    "tokenResetuHasla" TEXT,
    "tokenWaznyDo" DATETIME,
    "dwuetapoweAktywne" BOOLEAN NOT NULL DEFAULT false,
    "sekret2FA" TEXT,
    "ostatnieLogowanie" DATETIME,
    "ostatnieIP" TEXT,
    "liczbaProb" INTEGER NOT NULL DEFAULT 0,
    "zablokowanyDo" DATETIME,
    "motyw" TEXT NOT NULL DEFAULT 'system',
    "jezyk" TEXT NOT NULL DEFAULT 'pl',
    "powiadomieniaEmail" BOOLEAN NOT NULL DEFAULT true,
    "powiadomieniaInApp" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "uzytkownikId" TEXT,
    CONSTRAINT "konta_uzytkownikId_fkey" FOREIGN KEY ("uzytkownikId") REFERENCES "uzytkownicy" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "sesje" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "tokenSesji" TEXT NOT NULL,
    "adresIP" TEXT,
    "userAgent" TEXT,
    "wygasa" DATETIME NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "kontoId" TEXT NOT NULL,
    CONSTRAINT "sesje_kontoId_fkey" FOREIGN KEY ("kontoId") REFERENCES "konta" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ustawienia_dostepu_modulow" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "modul" TEXT NOT NULL,
    "mozliwoscOdczytu" BOOLEAN NOT NULL DEFAULT true,
    "mozliwoscZapisu" BOOLEAN NOT NULL DEFAULT false,
    "mozliwoscUsuwania" BOOLEAN NOT NULL DEFAULT false,
    "kontoId" TEXT NOT NULL,
    CONSTRAINT "ustawienia_dostepu_modulow_kontoId_fkey" FOREIGN KEY ("kontoId") REFERENCES "konta" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "logi_aktywnosci" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "kontoId" TEXT,
    "emailUzytkownika" TEXT,
    "imieNazwisko" TEXT,
    "rola" TEXT,
    "typAkcji" TEXT NOT NULL,
    "modul" TEXT NOT NULL,
    "poziom" TEXT NOT NULL DEFAULT 'INFO',
    "typZasobu" TEXT,
    "idZasobu" TEXT,
    "nazwaZasobu" TEXT,
    "opis" TEXT NOT NULL,
    "szczegoly" TEXT,
    "stanPrzed" TEXT,
    "stanPo" TEXT,
    "zmienionePola" TEXT,
    "adresIP" TEXT,
    "userAgent" TEXT,
    "metodaHTTP" TEXT,
    "sciezkaURL" TEXT,
    "czasWykonania" INTEGER,
    "sukces" BOOLEAN NOT NULL DEFAULT true,
    "komunikatBledu" TEXT,
    "kodBledu" TEXT,
    "wymagaRetencji" BOOLEAN NOT NULL DEFAULT false,
    "zgodnyGDPR" BOOLEAN NOT NULL DEFAULT true,
    "hashIntegralnosci" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "logi_aktywnosci_kontoId_fkey" FOREIGN KEY ("kontoId") REFERENCES "konta" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "raporty_audytowe" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "dataOd" DATETIME NOT NULL,
    "dataDo" DATETIME NOT NULL,
    "liczbaLogow" INTEGER NOT NULL,
    "liczbaLogowan" INTEGER NOT NULL,
    "liczbaBlędow" INTEGER NOT NULL,
    "liczbaZmian" INTEGER NOT NULL,
    "statystykiPerModul" TEXT NOT NULL,
    "statystykiPerUzytkownik" TEXT NOT NULL,
    "anomalie" TEXT,
    "wygenerowanoPrzez" TEXT,
    "format" TEXT NOT NULL DEFAULT 'JSON',
    "plikRaportu" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "powiadomienia" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "typ" TEXT NOT NULL DEFAULT 'INFO',
    "tytul" TEXT NOT NULL,
    "tresc" TEXT NOT NULL,
    "link" TEXT,
    "przeczytane" BOOLEAN NOT NULL DEFAULT false,
    "dataPrzeczytania" DATETIME,
    "typZasobu" TEXT,
    "idZasobu" TEXT,
    "kontoId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "powiadomienia_kontoId_fkey" FOREIGN KEY ("kontoId") REFERENCES "konta" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "komentarze" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "tresc" TEXT NOT NULL,
    "typZasobu" TEXT NOT NULL,
    "idZasobu" TEXT NOT NULL,
    "rodzicId" TEXT,
    "wzmianki" TEXT,
    "autorId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "komentarze_rodzicId_fkey" FOREIGN KEY ("rodzicId") REFERENCES "komentarze" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "komentarze_autorId_fkey" FOREIGN KEY ("autorId") REFERENCES "uzytkownicy" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "szablony_projektow" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "nazwa" TEXT NOT NULL,
    "opis" TEXT,
    "strukturaProjektu" TEXT NOT NULL,
    "aktywny" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "szablony_checklisty" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "nazwa" TEXT NOT NULL,
    "opis" TEXT,
    "kategoria" TEXT,
    "pytania" TEXT NOT NULL,
    "aktywny" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "zadania_cykliczne" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "nazwa" TEXT NOT NULL,
    "opis" TEXT,
    "czestotliwosc" TEXT NOT NULL,
    "dzienTygodnia" INTEGER,
    "dzienMiesiaca" INTEGER,
    "godzina" INTEGER,
    "typZadania" TEXT NOT NULL,
    "parametry" TEXT,
    "aktywne" BOOLEAN NOT NULL DEFAULT true,
    "ostatnieWykonanie" DATETIME,
    "nastepneWykonanie" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "ustawienia_systemu" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "klucz" TEXT NOT NULL,
    "wartosc" TEXT NOT NULL,
    "opis" TEXT,
    "typ" TEXT NOT NULL DEFAULT 'string',
    "kategoria" TEXT NOT NULL DEFAULT 'ogolne',
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "eksporty_danych" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "typ" TEXT NOT NULL,
    "format" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'oczekuje',
    "dataOd" DATETIME,
    "dataDo" DATETIME,
    "moduly" TEXT,
    "sciezkaPliku" TEXT,
    "rozmiar" INTEGER,
    "komunikatBledu" TEXT,
    "zamowionyPrzez" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "zakonczonyO" DATETIME
);

-- CreateIndex
CREATE UNIQUE INDEX "konta_email_key" ON "konta"("email");

-- CreateIndex
CREATE UNIQUE INDEX "konta_tokenAktywacyjny_key" ON "konta"("tokenAktywacyjny");

-- CreateIndex
CREATE UNIQUE INDEX "konta_tokenResetuHasla_key" ON "konta"("tokenResetuHasla");

-- CreateIndex
CREATE UNIQUE INDEX "konta_uzytkownikId_key" ON "konta"("uzytkownikId");

-- CreateIndex
CREATE INDEX "konta_email_idx" ON "konta"("email");

-- CreateIndex
CREATE INDEX "konta_statusKonta_idx" ON "konta"("statusKonta");

-- CreateIndex
CREATE UNIQUE INDEX "sesje_tokenSesji_key" ON "sesje"("tokenSesji");

-- CreateIndex
CREATE INDEX "sesje_tokenSesji_idx" ON "sesje"("tokenSesji");

-- CreateIndex
CREATE INDEX "sesje_kontoId_idx" ON "sesje"("kontoId");

-- CreateIndex
CREATE UNIQUE INDEX "ustawienia_dostepu_modulow_kontoId_modul_key" ON "ustawienia_dostepu_modulow"("kontoId", "modul");

-- CreateIndex
CREATE INDEX "logi_aktywnosci_kontoId_idx" ON "logi_aktywnosci"("kontoId");

-- CreateIndex
CREATE INDEX "logi_aktywnosci_typAkcji_idx" ON "logi_aktywnosci"("typAkcji");

-- CreateIndex
CREATE INDEX "logi_aktywnosci_modul_idx" ON "logi_aktywnosci"("modul");

-- CreateIndex
CREATE INDEX "logi_aktywnosci_poziom_idx" ON "logi_aktywnosci"("poziom");

-- CreateIndex
CREATE INDEX "logi_aktywnosci_createdAt_idx" ON "logi_aktywnosci"("createdAt");

-- CreateIndex
CREATE INDEX "logi_aktywnosci_typZasobu_idZasobu_idx" ON "logi_aktywnosci"("typZasobu", "idZasobu");

-- CreateIndex
CREATE INDEX "raporty_audytowe_dataOd_dataDo_idx" ON "raporty_audytowe"("dataOd", "dataDo");

-- CreateIndex
CREATE INDEX "powiadomienia_kontoId_przeczytane_idx" ON "powiadomienia"("kontoId", "przeczytane");

-- CreateIndex
CREATE INDEX "powiadomienia_createdAt_idx" ON "powiadomienia"("createdAt");

-- CreateIndex
CREATE INDEX "komentarze_typZasobu_idZasobu_idx" ON "komentarze"("typZasobu", "idZasobu");

-- CreateIndex
CREATE INDEX "komentarze_autorId_idx" ON "komentarze"("autorId");

-- CreateIndex
CREATE UNIQUE INDEX "ustawienia_systemu_klucz_key" ON "ustawienia_systemu"("klucz");
