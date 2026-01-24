/*
  Warnings:

  - You are about to drop the column `liczbaPolubień` on the `ogloszenia` table. All the data in the column will be lost.
  - You are about to drop the column `przypięte` on the `ogloszenia` table. All the data in the column will be lost.

*/
-- CreateTable
CREATE TABLE "zadania_tygodniowe" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "tytul" TEXT NOT NULL,
    "opis" TEXT,
    "priorytet" TEXT NOT NULL DEFAULT 'normalny',
    "status" TEXT NOT NULL DEFAULT 'do_zrobienia',
    "kategoria" TEXT NOT NULL DEFAULT 'inne',
    "termin" DATETIME,
    "czasSzacowany" INTEGER,
    "czasSpedzony" INTEGER DEFAULT 0,
    "tagi" TEXT,
    "powiazanyId" TEXT,
    "powiazanyTyp" TEXT,
    "powiazanaNazwa" TEXT,
    "powiazanyUrl" TEXT,
    "rok" INTEGER NOT NULL,
    "tydzien" INTEGER NOT NULL,
    "dzienTygodnia" INTEGER,
    "kolejnosc" INTEGER NOT NULL DEFAULT 0,
    "wykonanePrzez" TEXT,
    "dataWykonania" DATETIME,
    "przenoszone" INTEGER NOT NULL DEFAULT 0,
    "uzytkownikId" TEXT NOT NULL,
    "projektId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "szablony_czesci_przyczepnosc" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "nazwa" TEXT NOT NULL,
    "sapNumer" TEXT,
    "material" TEXT NOT NULL DEFAULT 'inne',
    "strona" TEXT,
    "tolerancjaGraniczna" REAL NOT NULL,
    "tolerancjaOstrzegawcza" REAL NOT NULL,
    "jednostka" TEXT NOT NULL DEFAULT 'N',
    "opis" TEXT,
    "zdjecie" TEXT,
    "aktywny" BOOLEAN NOT NULL DEFAULT true,
    "projektId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "punkty_pomiarowe_przyczepnosc" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "nazwa" TEXT NOT NULL,
    "kolejnosc" INTEGER NOT NULL DEFAULT 0,
    "opis" TEXT,
    "pozycjaX" REAL,
    "pozycjaY" REAL,
    "szablonId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "punkty_pomiarowe_przyczepnosc_szablonId_fkey" FOREIGN KEY ("szablonId") REFERENCES "szablony_czesci_przyczepnosc" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "testy_przyczepnosci" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "szablonId" TEXT NOT NULL,
    "wykonawcaId" TEXT,
    "dataTestu" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "status" TEXT NOT NULL DEFAULT 'zaplanowany',
    "kwartal" INTEGER,
    "rok" INTEGER,
    "numerPartii" TEXT,
    "komentarz" TEXT,
    "wynikOgolny" TEXT,
    "srednia" REAL,
    "minimum" REAL,
    "maksimum" REAL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "testy_przyczepnosci_szablonId_fkey" FOREIGN KEY ("szablonId") REFERENCES "szablony_czesci_przyczepnosc" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "wyniki_pomiarow_przyczepnosc" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "testId" TEXT NOT NULL,
    "punktId" TEXT NOT NULL,
    "wartosc" REAL NOT NULL,
    "status" TEXT NOT NULL,
    "komentarz" TEXT,
    "dodatkowy" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "wyniki_pomiarow_przyczepnosc_testId_fkey" FOREIGN KEY ("testId") REFERENCES "testy_przyczepnosci" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "wyniki_pomiarow_przyczepnosc_punktId_fkey" FOREIGN KEY ("punktId") REFERENCES "punkty_pomiarowe_przyczepnosc" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_ogloszenia" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "autorId" TEXT NOT NULL,
    "typ" TEXT NOT NULL DEFAULT 'informacja',
    "tytul" TEXT NOT NULL,
    "tresc" TEXT NOT NULL,
    "przypiete" BOOLEAN NOT NULL DEFAULT false,
    "aktywneOd" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "aktywneDo" DATETIME,
    "polubienia" TEXT NOT NULL DEFAULT '[]',
    "liczbaPolubien" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "ogloszenia_autorId_fkey" FOREIGN KEY ("autorId") REFERENCES "uzytkownicy" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_ogloszenia" ("aktywneDo", "aktywneOd", "autorId", "createdAt", "id", "polubienia", "tresc", "typ", "tytul", "updatedAt") SELECT "aktywneDo", "aktywneOd", "autorId", "createdAt", "id", "polubienia", "tresc", "typ", "tytul", "updatedAt" FROM "ogloszenia";
DROP TABLE "ogloszenia";
ALTER TABLE "new_ogloszenia" RENAME TO "ogloszenia";
CREATE INDEX "ogloszenia_autorId_idx" ON "ogloszenia"("autorId");
CREATE INDEX "ogloszenia_typ_idx" ON "ogloszenia"("typ");
CREATE INDEX "ogloszenia_przypiete_idx" ON "ogloszenia"("przypiete");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE INDEX "zadania_tygodniowe_uzytkownikId_rok_tydzien_idx" ON "zadania_tygodniowe"("uzytkownikId", "rok", "tydzien");

-- CreateIndex
CREATE INDEX "zadania_tygodniowe_uzytkownikId_rok_tydzien_dzienTygodnia_idx" ON "zadania_tygodniowe"("uzytkownikId", "rok", "tydzien", "dzienTygodnia");

-- CreateIndex
CREATE INDEX "zadania_tygodniowe_status_idx" ON "zadania_tygodniowe"("status");

-- CreateIndex
CREATE INDEX "zadania_tygodniowe_projektId_idx" ON "zadania_tygodniowe"("projektId");

-- CreateIndex
CREATE INDEX "szablony_czesci_przyczepnosc_projektId_idx" ON "szablony_czesci_przyczepnosc"("projektId");

-- CreateIndex
CREATE INDEX "szablony_czesci_przyczepnosc_material_idx" ON "szablony_czesci_przyczepnosc"("material");

-- CreateIndex
CREATE INDEX "punkty_pomiarowe_przyczepnosc_szablonId_idx" ON "punkty_pomiarowe_przyczepnosc"("szablonId");

-- CreateIndex
CREATE INDEX "testy_przyczepnosci_szablonId_idx" ON "testy_przyczepnosci"("szablonId");

-- CreateIndex
CREATE INDEX "testy_przyczepnosci_dataTestu_idx" ON "testy_przyczepnosci"("dataTestu");

-- CreateIndex
CREATE INDEX "testy_przyczepnosci_kwartal_rok_idx" ON "testy_przyczepnosci"("kwartal", "rok");

-- CreateIndex
CREATE INDEX "testy_przyczepnosci_wykonawcaId_idx" ON "testy_przyczepnosci"("wykonawcaId");

-- CreateIndex
CREATE INDEX "wyniki_pomiarow_przyczepnosc_testId_idx" ON "wyniki_pomiarow_przyczepnosc"("testId");

-- CreateIndex
CREATE INDEX "wyniki_pomiarow_przyczepnosc_punktId_idx" ON "wyniki_pomiarow_przyczepnosc"("punktId");

-- CreateIndex
CREATE INDEX "wyniki_pomiarow_przyczepnosc_status_idx" ON "wyniki_pomiarow_przyczepnosc"("status");
