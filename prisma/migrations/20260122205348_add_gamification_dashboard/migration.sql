-- CreateTable
CREATE TABLE "statystyki_uzytkownikow" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "uzytkownikId" TEXT NOT NULL,
    "xp" INTEGER NOT NULL DEFAULT 0,
    "poziom" TEXT NOT NULL DEFAULT 'stażysta',
    "aktualnyStreak" INTEGER NOT NULL DEFAULT 0,
    "najdłuższyStreak" INTEGER NOT NULL DEFAULT 0,
    "ostatniDzienStreaka" DATETIME,
    "dniObecnosci" INTEGER NOT NULL DEFAULT 0,
    "dniNieobecnosci" INTEGER NOT NULL DEFAULT 0,
    "dniUrlopu" INTEGER NOT NULL DEFAULT 0,
    "spolnienia" INTEGER NOT NULL DEFAULT 0,
    "wykonaneChecklisty" INTEGER NOT NULL DEFAULT 0,
    "przeprowadzoneAudyty" INTEGER NOT NULL DEFAULT 0,
    "dodaneDokumenty" INTEGER NOT NULL DEFAULT 0,
    "zamianyZmian" INTEGER NOT NULL DEFAULT 0,
    "kudosyOtrzymane" INTEGER NOT NULL DEFAULT 0,
    "kudosyDane" INTEGER NOT NULL DEFAULT 0,
    "czasPracyMiesiac" INTEGER NOT NULL DEFAULT 0,
    "czasPracyRok" INTEGER NOT NULL DEFAULT 0,
    "nadgodzinyMiesiac" INTEGER NOT NULL DEFAULT 0,
    "urlopyRoczneDostepne" INTEGER NOT NULL DEFAULT 26,
    "urlopyWykorzystane" INTEGER NOT NULL DEFAULT 0,
    "pozycjaRankinguTygodniowego" INTEGER,
    "pozycjaRankinguMiesiecznego" INTEGER,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "statystyki_uzytkownikow_uzytkownikId_fkey" FOREIGN KEY ("uzytkownikId") REFERENCES "uzytkownicy" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "odznaki" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "kod" TEXT NOT NULL,
    "nazwa" TEXT NOT NULL,
    "opis" TEXT NOT NULL,
    "ikona" TEXT NOT NULL,
    "kolor" TEXT NOT NULL DEFAULT 'bg-yellow-500',
    "kategoria" TEXT NOT NULL,
    "warunek" TEXT NOT NULL,
    "xpNagroda" INTEGER NOT NULL DEFAULT 100,
    "ukryta" BOOLEAN NOT NULL DEFAULT false,
    "rzadkosc" TEXT NOT NULL DEFAULT 'common',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "przyznane_odznaki" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "odznakaId" TEXT NOT NULL,
    "uzytkownikId" TEXT NOT NULL,
    "dataZdobycia" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "zobaczona" BOOLEAN NOT NULL DEFAULT false,
    "wyrozoniona" BOOLEAN NOT NULL DEFAULT false,
    CONSTRAINT "przyznane_odznaki_odznakaId_fkey" FOREIGN KEY ("odznakaId") REFERENCES "odznaki" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "przyznane_odznaki_uzytkownikId_fkey" FOREIGN KEY ("uzytkownikId") REFERENCES "uzytkownicy" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "historia_xp" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "uzytkownikId" TEXT NOT NULL,
    "typ" TEXT NOT NULL,
    "xp" INTEGER NOT NULL,
    "opis" TEXT NOT NULL,
    "powiazanyId" TEXT,
    "powiazanyTyp" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "historia_xp_uzytkownikId_fkey" FOREIGN KEY ("uzytkownikId") REFERENCES "uzytkownicy" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "kudos" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "odUzytkownikaId" TEXT NOT NULL,
    "dlaUzytkownikaId" TEXT NOT NULL,
    "typ" TEXT NOT NULL,
    "wiadomosc" TEXT,
    "publiczne" BOOLEAN NOT NULL DEFAULT true,
    "zobaczone" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "kudos_odUzytkownikaId_fkey" FOREIGN KEY ("odUzytkownikaId") REFERENCES "uzytkownicy" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "kudos_dlaUzytkownikaId_fkey" FOREIGN KEY ("dlaUzytkownikaId") REFERENCES "uzytkownicy" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "wpisy_obecnosci" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "uzytkownikId" TEXT NOT NULL,
    "data" DATETIME NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'obecny',
    "godzinaRozpoczecia" DATETIME,
    "godzinaZakonczenia" DATETIME,
    "przerwaMint" INTEGER NOT NULL DEFAULT 0,
    "zmiana" INTEGER,
    "projektId" TEXT,
    "uwagi" TEXT,
    "zweryfikowane" BOOLEAN NOT NULL DEFAULT false,
    "weryfikowalId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "wpisy_obecnosci_uzytkownikId_fkey" FOREIGN KEY ("uzytkownikId") REFERENCES "uzytkownicy" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "wpisy_obecnosci_projektId_fkey" FOREIGN KEY ("projektId") REFERENCES "projekty" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "wnioski_urlopowe" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "wnioskujacyId" TEXT NOT NULL,
    "dataOd" DATETIME NOT NULL,
    "dataDo" DATETIME NOT NULL,
    "liczbaDni" INTEGER NOT NULL,
    "typUrlopu" TEXT NOT NULL DEFAULT 'wypoczynkowy',
    "status" TEXT NOT NULL DEFAULT 'oczekujący',
    "rozpatrujacyId" TEXT,
    "dataRozpatrzenia" DATETIME,
    "powod" TEXT,
    "komentarzRozpatrujacego" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "wnioski_urlopowe_wnioskujacyId_fkey" FOREIGN KEY ("wnioskujacyId") REFERENCES "uzytkownicy" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "wnioski_urlopowe_rozpatrujacyId_fkey" FOREIGN KEY ("rozpatrujacyId") REFERENCES "uzytkownicy" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "zamiany_zmian" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "proponującyId" TEXT NOT NULL,
    "przypisanieProponującegoId" TEXT NOT NULL,
    "drugaOsobaId" TEXT NOT NULL,
    "przypisanieDrugiejOsobyId" TEXT,
    "status" TEXT NOT NULL DEFAULT 'propozycja',
    "dataOdpowiedziDrugiejOsoby" DATETIME,
    "zatwierdzajacyId" TEXT,
    "dataZatwierdzenia" DATETIME,
    "powod" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "zamiany_zmian_proponującyId_fkey" FOREIGN KEY ("proponującyId") REFERENCES "uzytkownicy" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "zamiany_zmian_drugaOsobaId_fkey" FOREIGN KEY ("drugaOsobaId") REFERENCES "uzytkownicy" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "zamiany_zmian_zatwierdzajacyId_fkey" FOREIGN KEY ("zatwierdzajacyId") REFERENCES "uzytkownicy" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ogloszenia" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "autorId" TEXT NOT NULL,
    "typ" TEXT NOT NULL DEFAULT 'informacja',
    "tytul" TEXT NOT NULL,
    "tresc" TEXT NOT NULL,
    "przypięte" BOOLEAN NOT NULL DEFAULT false,
    "aktywneOd" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "aktywneDo" DATETIME,
    "polubienia" TEXT NOT NULL DEFAULT '[]',
    "liczbaPolubień" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "ogloszenia_autorId_fkey" FOREIGN KEY ("autorId") REFERENCES "uzytkownicy" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "statystyki_uzytkownikow_uzytkownikId_key" ON "statystyki_uzytkownikow"("uzytkownikId");

-- CreateIndex
CREATE UNIQUE INDEX "odznaki_kod_key" ON "odznaki"("kod");

-- CreateIndex
CREATE INDEX "przyznane_odznaki_uzytkownikId_idx" ON "przyznane_odznaki"("uzytkownikId");

-- CreateIndex
CREATE UNIQUE INDEX "przyznane_odznaki_odznakaId_uzytkownikId_key" ON "przyznane_odznaki"("odznakaId", "uzytkownikId");

-- CreateIndex
CREATE INDEX "historia_xp_uzytkownikId_idx" ON "historia_xp"("uzytkownikId");

-- CreateIndex
CREATE INDEX "historia_xp_createdAt_idx" ON "historia_xp"("createdAt");

-- CreateIndex
CREATE INDEX "kudos_odUzytkownikaId_idx" ON "kudos"("odUzytkownikaId");

-- CreateIndex
CREATE INDEX "kudos_dlaUzytkownikaId_idx" ON "kudos"("dlaUzytkownikaId");

-- CreateIndex
CREATE INDEX "kudos_createdAt_idx" ON "kudos"("createdAt");

-- CreateIndex
CREATE INDEX "wpisy_obecnosci_uzytkownikId_idx" ON "wpisy_obecnosci"("uzytkownikId");

-- CreateIndex
CREATE INDEX "wpisy_obecnosci_data_idx" ON "wpisy_obecnosci"("data");

-- CreateIndex
CREATE UNIQUE INDEX "wpisy_obecnosci_uzytkownikId_data_key" ON "wpisy_obecnosci"("uzytkownikId", "data");

-- CreateIndex
CREATE INDEX "wnioski_urlopowe_wnioskujacyId_idx" ON "wnioski_urlopowe"("wnioskujacyId");

-- CreateIndex
CREATE INDEX "wnioski_urlopowe_status_idx" ON "wnioski_urlopowe"("status");

-- CreateIndex
CREATE INDEX "wnioski_urlopowe_dataOd_dataDo_idx" ON "wnioski_urlopowe"("dataOd", "dataDo");

-- CreateIndex
CREATE INDEX "zamiany_zmian_proponującyId_idx" ON "zamiany_zmian"("proponującyId");

-- CreateIndex
CREATE INDEX "zamiany_zmian_drugaOsobaId_idx" ON "zamiany_zmian"("drugaOsobaId");

-- CreateIndex
CREATE INDEX "zamiany_zmian_status_idx" ON "zamiany_zmian"("status");

-- CreateIndex
CREATE INDEX "ogloszenia_autorId_idx" ON "ogloszenia"("autorId");

-- CreateIndex
CREATE INDEX "ogloszenia_typ_idx" ON "ogloszenia"("typ");

-- CreateIndex
CREATE INDEX "ogloszenia_przypięte_idx" ON "ogloszenia"("przypięte");
