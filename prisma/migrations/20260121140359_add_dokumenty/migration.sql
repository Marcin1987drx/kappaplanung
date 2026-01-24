-- CreateTable
CREATE TABLE "dokumenty" (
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
    CONSTRAINT "dokumenty_projektId_fkey" FOREIGN KEY ("projektId") REFERENCES "projekty" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "dokumenty_czescId_fkey" FOREIGN KEY ("czescId") REFERENCES "czesci_projektow" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "tagi" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "nazwa" TEXT NOT NULL,
    "kolor" TEXT NOT NULL DEFAULT '#6b7280'
);

-- CreateTable
CREATE TABLE "dokumenty_tagi" (
    "dokumentId" TEXT NOT NULL,
    "tagId" TEXT NOT NULL,

    PRIMARY KEY ("dokumentId", "tagId"),
    CONSTRAINT "dokumenty_tagi_dokumentId_fkey" FOREIGN KEY ("dokumentId") REFERENCES "dokumenty" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "dokumenty_tagi_tagId_fkey" FOREIGN KEY ("tagId") REFERENCES "tagi" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "dokumenty_projektId_idx" ON "dokumenty"("projektId");

-- CreateIndex
CREATE INDEX "dokumenty_czescId_idx" ON "dokumenty"("czescId");

-- CreateIndex
CREATE UNIQUE INDEX "tagi_nazwa_key" ON "tagi"("nazwa");
