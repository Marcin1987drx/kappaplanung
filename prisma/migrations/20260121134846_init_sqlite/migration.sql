-- CreateTable
CREATE TABLE "uzytkownicy" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "imie" TEXT NOT NULL,
    "nazwisko" TEXT,
    "email" TEXT,
    "telefon" TEXT,
    "stanowisko" TEXT,
    "dataZatrudnienia" DATETIME,
    "kolor" TEXT NOT NULL DEFAULT '#3b82f6',
    "status" TEXT NOT NULL DEFAULT 'aktywny',
    "notatki" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "kwalifikacje" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "nazwa" TEXT NOT NULL,
    "dataUzyskania" DATETIME,
    "dataWaznosci" DATETIME,
    "poziom" INTEGER,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "uzytkownikId" TEXT NOT NULL,
    CONSTRAINT "kwalifikacje_uzytkownikId_fkey" FOREIGN KEY ("uzytkownikId") REFERENCES "uzytkownicy" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "urlopy_tygodnie" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "rok" INTEGER NOT NULL,
    "tydzien" INTEGER NOT NULL,
    "urlop" BOOLEAN NOT NULL DEFAULT false,
    "uzytkownikId" TEXT NOT NULL,
    CONSTRAINT "urlopy_tygodnie_uzytkownikId_fkey" FOREIGN KEY ("uzytkownikId") REFERENCES "uzytkownicy" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "komentarze_tygodnie" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "rok" INTEGER NOT NULL,
    "tydzien" INTEGER NOT NULL,
    "komentarz" TEXT NOT NULL,
    "uzytkownikId" TEXT NOT NULL,
    CONSTRAINT "komentarze_tygodnie_uzytkownikId_fkey" FOREIGN KEY ("uzytkownikId") REFERENCES "uzytkownicy" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "projekty" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "nazwa" TEXT NOT NULL,
    "klient" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'planowany',
    "typ" TEXT,
    "start" DATETIME,
    "koniec" DATETIME,
    "kw" INTEGER,
    "czasPrzewidywany" INTEGER,
    "uwagi" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "czesci_projektow" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "nazwa" TEXT NOT NULL,
    "sapNumer" TEXT,
    "iloscAudyt" INTEGER NOT NULL DEFAULT 0,
    "czasAudyt" INTEGER NOT NULL DEFAULT 0,
    "iloscPrzyczepnosc" INTEGER NOT NULL DEFAULT 0,
    "czasPrzyczepnosc" INTEGER NOT NULL DEFAULT 0,
    "zdjecie" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "projektId" TEXT NOT NULL,
    CONSTRAINT "czesci_projektow_projektId_fkey" FOREIGN KEY ("projektId") REFERENCES "projekty" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "zalaczniki" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "nazwa" TEXT NOT NULL,
    "typ" TEXT NOT NULL,
    "data" TEXT NOT NULL,
    "rozmiar" INTEGER NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "czescId" TEXT NOT NULL,
    CONSTRAINT "zalaczniki_czescId_fkey" FOREIGN KEY ("czescId") REFERENCES "czesci_projektow" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "uwagi_projektow_kw" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "rok" INTEGER NOT NULL,
    "tydzien" INTEGER NOT NULL,
    "uwaga" TEXT NOT NULL,
    "projektId" TEXT NOT NULL,
    CONSTRAINT "uwagi_projektow_kw_projektId_fkey" FOREIGN KEY ("projektId") REFERENCES "projekty" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "przypisania" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "rok" INTEGER NOT NULL,
    "tydzien" INTEGER NOT NULL,
    "zmiana" INTEGER NOT NULL DEFAULT 1,
    "typZadania" TEXT NOT NULL,
    "komentarz" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "projektId" TEXT NOT NULL,
    "uzytkownikId" TEXT NOT NULL,
    "czescId" TEXT,
    CONSTRAINT "przypisania_projektId_fkey" FOREIGN KEY ("projektId") REFERENCES "projekty" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "przypisania_uzytkownikId_fkey" FOREIGN KEY ("uzytkownikId") REFERENCES "uzytkownicy" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "przypisania_czescId_fkey" FOREIGN KEY ("czescId") REFERENCES "czesci_projektow" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "checklisty" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "nazwa" TEXT NOT NULL,
    "opis" TEXT,
    "kategoria" TEXT,
    "aktywna" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "pytania_checklisty" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "tresc" TEXT NOT NULL,
    "kolejnosc" INTEGER NOT NULL DEFAULT 0,
    "wymagane" BOOLEAN NOT NULL DEFAULT true,
    "typOdpowiedzi" TEXT NOT NULL DEFAULT 'tak_nie',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "checklistaId" TEXT NOT NULL,
    CONSTRAINT "pytania_checklisty_checklistaId_fkey" FOREIGN KEY ("checklistaId") REFERENCES "checklisty" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "audyty" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "dataAudytu" DATETIME NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'zaplanowany',
    "notatki" TEXT,
    "wynik" REAL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "checklistaId" TEXT NOT NULL,
    "audytorId" TEXT,
    CONSTRAINT "audyty_checklistaId_fkey" FOREIGN KEY ("checklistaId") REFERENCES "checklisty" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "odpowiedzi_audytow" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "odpowiedz" TEXT NOT NULL,
    "komentarz" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "audytId" TEXT NOT NULL,
    "pytanieId" TEXT NOT NULL,
    CONSTRAINT "odpowiedzi_audytow_audytId_fkey" FOREIGN KEY ("audytId") REFERENCES "audyty" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "odpowiedzi_audytow_pytanieId_fkey" FOREIGN KEY ("pytanieId") REFERENCES "pytania_checklisty" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "uzytkownicy_email_key" ON "uzytkownicy"("email");

-- CreateIndex
CREATE UNIQUE INDEX "urlopy_tygodnie_uzytkownikId_rok_tydzien_key" ON "urlopy_tygodnie"("uzytkownikId", "rok", "tydzien");

-- CreateIndex
CREATE UNIQUE INDEX "komentarze_tygodnie_uzytkownikId_rok_tydzien_key" ON "komentarze_tygodnie"("uzytkownikId", "rok", "tydzien");

-- CreateIndex
CREATE UNIQUE INDEX "uwagi_projektow_kw_projektId_rok_tydzien_key" ON "uwagi_projektow_kw"("projektId", "rok", "tydzien");

-- CreateIndex
CREATE INDEX "przypisania_rok_tydzien_idx" ON "przypisania"("rok", "tydzien");

-- CreateIndex
CREATE INDEX "przypisania_uzytkownikId_idx" ON "przypisania"("uzytkownikId");

-- CreateIndex
CREATE INDEX "przypisania_projektId_idx" ON "przypisania"("projektId");

-- CreateIndex
CREATE UNIQUE INDEX "odpowiedzi_audytow_audytId_pytanieId_key" ON "odpowiedzi_audytow"("audytId", "pytanieId");
