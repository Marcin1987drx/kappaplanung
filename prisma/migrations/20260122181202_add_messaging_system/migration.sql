-- CreateTable
CREATE TABLE "kanaly_wiadomosci" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "nazwa" TEXT NOT NULL,
    "opis" TEXT,
    "typ" TEXT NOT NULL DEFAULT 'zespolowy',
    "ikona" TEXT,
    "kolor" TEXT,
    "projektId" TEXT,
    "tylkoOdczyt" BOOLEAN NOT NULL DEFAULT false,
    "archiwum" BOOLEAN NOT NULL DEFAULT false,
    "utworzonyPrzez" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "kanaly_wiadomosci_projektId_fkey" FOREIGN KEY ("projektId") REFERENCES "projekty" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "czlonkowie_kanalow" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "kanalId" TEXT NOT NULL,
    "kontoId" TEXT NOT NULL,
    "mozePisac" BOOLEAN NOT NULL DEFAULT true,
    "administrator" BOOLEAN NOT NULL DEFAULT false,
    "wyciszony" BOOLEAN NOT NULL DEFAULT false,
    "ostatnioOdczytane" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "czlonkowie_kanalow_kanalId_fkey" FOREIGN KEY ("kanalId") REFERENCES "kanaly_wiadomosci" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "czlonkowie_kanalow_kontoId_fkey" FOREIGN KEY ("kontoId") REFERENCES "konta" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "wiadomosci" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "tresc" TEXT NOT NULL,
    "trescHTML" TEXT,
    "priorytet" TEXT NOT NULL DEFAULT 'normalny',
    "edytowana" BOOLEAN NOT NULL DEFAULT false,
    "dataEdycji" DATETIME,
    "kanalId" TEXT NOT NULL,
    "autorId" TEXT NOT NULL,
    "odpowiedzNaId" TEXT,
    "przypieta" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "wiadomosci_kanalId_fkey" FOREIGN KEY ("kanalId") REFERENCES "kanaly_wiadomosci" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "wiadomosci_autorId_fkey" FOREIGN KEY ("autorId") REFERENCES "konta" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "wiadomosci_odpowiedzNaId_fkey" FOREIGN KEY ("odpowiedzNaId") REFERENCES "wiadomosci" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "wzmianki_wiadomosci" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "wiadomoscId" TEXT NOT NULL,
    "kontoId" TEXT NOT NULL,
    CONSTRAINT "wzmianki_wiadomosci_wiadomoscId_fkey" FOREIGN KEY ("wiadomoscId") REFERENCES "wiadomosci" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "wzmianki_wiadomosci_kontoId_fkey" FOREIGN KEY ("kontoId") REFERENCES "konta" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "zalaczniki_wiadomosci" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "wiadomoscId" TEXT NOT NULL,
    "nazwa" TEXT NOT NULL,
    "nazwaPliku" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "rozmiar" INTEGER NOT NULL,
    "sciezka" TEXT NOT NULL,
    "miniatura" TEXT,
    "dokumentId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "zalaczniki_wiadomosci_wiadomoscId_fkey" FOREIGN KEY ("wiadomoscId") REFERENCES "wiadomosci" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "zalaczniki_wiadomosci_dokumentId_fkey" FOREIGN KEY ("dokumentId") REFERENCES "dokumenty" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "reakcje_wiadomosci" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "wiadomoscId" TEXT NOT NULL,
    "kontoId" TEXT NOT NULL,
    "emotikon" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "reakcje_wiadomosci_wiadomoscId_fkey" FOREIGN KEY ("wiadomoscId") REFERENCES "wiadomosci" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "reakcje_wiadomosci_kontoId_fkey" FOREIGN KEY ("kontoId") REFERENCES "konta" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "statusy_odczytu_wiadomosci" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "wiadomoscId" TEXT NOT NULL,
    "kontoId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'doreczona',
    "dataOdczytu" DATETIME,
    CONSTRAINT "statusy_odczytu_wiadomosci_wiadomoscId_fkey" FOREIGN KEY ("wiadomoscId") REFERENCES "wiadomosci" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "statusy_odczytu_wiadomosci_kontoId_fkey" FOREIGN KEY ("kontoId") REFERENCES "konta" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "alerty_systemowe" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "tytul" TEXT NOT NULL,
    "tresc" TEXT NOT NULL,
    "trescHTML" TEXT,
    "poziom" TEXT NOT NULL DEFAULT 'info',
    "aktywny" BOOLEAN NOT NULL DEFAULT true,
    "wymagaPotwierdzenia" BOOLEAN NOT NULL DEFAULT false,
    "przypiety" BOOLEAN NOT NULL DEFAULT false,
    "dataOd" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "dataDo" DATETIME,
    "autorId" TEXT,
    "dlaRol" TEXT,
    "dlaKont" TEXT,
    "linkUrl" TEXT,
    "linkTekst" TEXT,
    "liczbaWyswietlen" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "alerty_systemowe_autorId_fkey" FOREIGN KEY ("autorId") REFERENCES "konta" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "potwierdzenia_alertow" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "alertId" TEXT NOT NULL,
    "kontoId" TEXT NOT NULL,
    "dataPrzeczytania" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "dataPotwierdzenia" DATETIME,
    CONSTRAINT "potwierdzenia_alertow_alertId_fkey" FOREIGN KEY ("alertId") REFERENCES "alerty_systemowe" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "potwierdzenia_alertow_kontoId_fkey" FOREIGN KEY ("kontoId") REFERENCES "konta" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "kanaly_wiadomosci_typ_idx" ON "kanaly_wiadomosci"("typ");

-- CreateIndex
CREATE INDEX "kanaly_wiadomosci_projektId_idx" ON "kanaly_wiadomosci"("projektId");

-- CreateIndex
CREATE INDEX "czlonkowie_kanalow_kontoId_idx" ON "czlonkowie_kanalow"("kontoId");

-- CreateIndex
CREATE UNIQUE INDEX "czlonkowie_kanalow_kanalId_kontoId_key" ON "czlonkowie_kanalow"("kanalId", "kontoId");

-- CreateIndex
CREATE INDEX "wiadomosci_kanalId_idx" ON "wiadomosci"("kanalId");

-- CreateIndex
CREATE INDEX "wiadomosci_autorId_idx" ON "wiadomosci"("autorId");

-- CreateIndex
CREATE INDEX "wiadomosci_createdAt_idx" ON "wiadomosci"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "wzmianki_wiadomosci_wiadomoscId_kontoId_key" ON "wzmianki_wiadomosci"("wiadomoscId", "kontoId");

-- CreateIndex
CREATE INDEX "zalaczniki_wiadomosci_wiadomoscId_idx" ON "zalaczniki_wiadomosci"("wiadomoscId");

-- CreateIndex
CREATE INDEX "reakcje_wiadomosci_wiadomoscId_idx" ON "reakcje_wiadomosci"("wiadomoscId");

-- CreateIndex
CREATE UNIQUE INDEX "reakcje_wiadomosci_wiadomoscId_kontoId_emotikon_key" ON "reakcje_wiadomosci"("wiadomoscId", "kontoId", "emotikon");

-- CreateIndex
CREATE UNIQUE INDEX "statusy_odczytu_wiadomosci_wiadomoscId_kontoId_key" ON "statusy_odczytu_wiadomosci"("wiadomoscId", "kontoId");

-- CreateIndex
CREATE INDEX "alerty_systemowe_aktywny_idx" ON "alerty_systemowe"("aktywny");

-- CreateIndex
CREATE INDEX "alerty_systemowe_poziom_idx" ON "alerty_systemowe"("poziom");

-- CreateIndex
CREATE INDEX "alerty_systemowe_dataOd_dataDo_idx" ON "alerty_systemowe"("dataOd", "dataDo");

-- CreateIndex
CREATE UNIQUE INDEX "potwierdzenia_alertow_alertId_kontoId_key" ON "potwierdzenia_alertow"("alertId", "kontoId");
