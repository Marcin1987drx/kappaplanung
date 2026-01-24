/*
  Warnings:

  - You are about to drop the column `najdłuższyStreak` on the `statystyki_uzytkownikow` table. All the data in the column will be lost.

*/
-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_statystyki_uzytkownikow" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "uzytkownikId" TEXT NOT NULL,
    "xp" INTEGER NOT NULL DEFAULT 0,
    "poziom" TEXT NOT NULL DEFAULT 'stazysta',
    "aktualnyStreak" INTEGER NOT NULL DEFAULT 0,
    "najdluzszyStreak" INTEGER NOT NULL DEFAULT 0,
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
INSERT INTO "new_statystyki_uzytkownikow" ("aktualnyStreak", "createdAt", "czasPracyMiesiac", "czasPracyRok", "dniNieobecnosci", "dniObecnosci", "dniUrlopu", "dodaneDokumenty", "id", "kudosyDane", "kudosyOtrzymane", "nadgodzinyMiesiac", "ostatniDzienStreaka", "poziom", "pozycjaRankinguMiesiecznego", "pozycjaRankinguTygodniowego", "przeprowadzoneAudyty", "spolnienia", "updatedAt", "urlopyRoczneDostepne", "urlopyWykorzystane", "uzytkownikId", "wykonaneChecklisty", "xp", "zamianyZmian") SELECT "aktualnyStreak", "createdAt", "czasPracyMiesiac", "czasPracyRok", "dniNieobecnosci", "dniObecnosci", "dniUrlopu", "dodaneDokumenty", "id", "kudosyDane", "kudosyOtrzymane", "nadgodzinyMiesiac", "ostatniDzienStreaka", "poziom", "pozycjaRankinguMiesiecznego", "pozycjaRankinguTygodniowego", "przeprowadzoneAudyty", "spolnienia", "updatedAt", "urlopyRoczneDostepne", "urlopyWykorzystane", "uzytkownikId", "wykonaneChecklisty", "xp", "zamianyZmian" FROM "statystyki_uzytkownikow";
DROP TABLE "statystyki_uzytkownikow";
ALTER TABLE "new_statystyki_uzytkownikow" RENAME TO "statystyki_uzytkownikow";
CREATE UNIQUE INDEX "statystyki_uzytkownikow_uzytkownikId_key" ON "statystyki_uzytkownikow"("uzytkownikId");
CREATE TABLE "new_wnioski_urlopowe" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "wnioskujacyId" TEXT NOT NULL,
    "dataOd" DATETIME NOT NULL,
    "dataDo" DATETIME NOT NULL,
    "liczbaDni" INTEGER NOT NULL,
    "typUrlopu" TEXT NOT NULL DEFAULT 'wypoczynkowy',
    "status" TEXT NOT NULL DEFAULT 'oczekujacy',
    "rozpatrujacyId" TEXT,
    "dataRozpatrzenia" DATETIME,
    "powod" TEXT,
    "komentarzRozpatrujacego" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "wnioski_urlopowe_rozpatrujacyId_fkey" FOREIGN KEY ("rozpatrujacyId") REFERENCES "uzytkownicy" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "wnioski_urlopowe_wnioskujacyId_fkey" FOREIGN KEY ("wnioskujacyId") REFERENCES "uzytkownicy" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_wnioski_urlopowe" ("createdAt", "dataDo", "dataOd", "dataRozpatrzenia", "id", "komentarzRozpatrujacego", "liczbaDni", "powod", "rozpatrujacyId", "status", "typUrlopu", "updatedAt", "wnioskujacyId") SELECT "createdAt", "dataDo", "dataOd", "dataRozpatrzenia", "id", "komentarzRozpatrujacego", "liczbaDni", "powod", "rozpatrujacyId", "status", "typUrlopu", "updatedAt", "wnioskujacyId" FROM "wnioski_urlopowe";
DROP TABLE "wnioski_urlopowe";
ALTER TABLE "new_wnioski_urlopowe" RENAME TO "wnioski_urlopowe";
CREATE INDEX "wnioski_urlopowe_wnioskujacyId_idx" ON "wnioski_urlopowe"("wnioskujacyId");
CREATE INDEX "wnioski_urlopowe_status_idx" ON "wnioski_urlopowe"("status");
CREATE INDEX "wnioski_urlopowe_dataOd_dataDo_idx" ON "wnioski_urlopowe"("dataOd", "dataDo");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
