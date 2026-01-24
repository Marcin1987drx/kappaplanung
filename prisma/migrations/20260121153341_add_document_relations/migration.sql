-- CreateTable
CREATE TABLE "dokumenty_pytania" (
    "dokumentId" TEXT NOT NULL,
    "pytanieId" TEXT NOT NULL,
    "opis" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY ("dokumentId", "pytanieId"),
    CONSTRAINT "dokumenty_pytania_dokumentId_fkey" FOREIGN KEY ("dokumentId") REFERENCES "dokumenty" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "dokumenty_pytania_pytanieId_fkey" FOREIGN KEY ("pytanieId") REFERENCES "pytania_checklisty" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_dokumenty" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "nazwa" TEXT NOT NULL,
    "nazwaPliku" TEXT NOT NULL,
    "opis" TEXT,
    "kategoria" TEXT NOT NULL DEFAULT 'inne',
    "mimeType" TEXT NOT NULL,
    "rozmiar" INTEGER NOT NULL,
    "sciezka" TEXT NOT NULL,
    "miniatura" TEXT,
    "trescPelna" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "projektId" TEXT,
    "czescId" TEXT,
    "uzytkownikId" TEXT,
    CONSTRAINT "dokumenty_projektId_fkey" FOREIGN KEY ("projektId") REFERENCES "projekty" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "dokumenty_czescId_fkey" FOREIGN KEY ("czescId") REFERENCES "czesci_projektow" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "dokumenty_uzytkownikId_fkey" FOREIGN KEY ("uzytkownikId") REFERENCES "uzytkownicy" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_dokumenty" ("createdAt", "czescId", "id", "kategoria", "mimeType", "miniatura", "nazwa", "nazwaPliku", "opis", "projektId", "rozmiar", "sciezka", "trescPelna", "updatedAt") SELECT "createdAt", "czescId", "id", "kategoria", "mimeType", "miniatura", "nazwa", "nazwaPliku", "opis", "projektId", "rozmiar", "sciezka", "trescPelna", "updatedAt" FROM "dokumenty";
DROP TABLE "dokumenty";
ALTER TABLE "new_dokumenty" RENAME TO "dokumenty";
CREATE INDEX "dokumenty_projektId_idx" ON "dokumenty"("projektId");
CREATE INDEX "dokumenty_czescId_idx" ON "dokumenty"("czescId");
CREATE INDEX "dokumenty_uzytkownikId_idx" ON "dokumenty"("uzytkownikId");
CREATE INDEX "dokumenty_kategoria_idx" ON "dokumenty"("kategoria");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
