-- AlterTable
ALTER TABLE "dokumenty" ADD COLUMN "jezyk" TEXT;
ALTER TABLE "dokumenty" ADD COLUMN "kluczoweSlowaAuto" TEXT;
ALTER TABLE "dokumenty" ADD COLUMN "liczbaSlow" INTEGER;
ALTER TABLE "dokumenty" ADD COLUMN "liczbaStron" INTEGER;
ALTER TABLE "dokumenty" ADD COLUMN "ostatnieOtwarcie" DATETIME;
ALTER TABLE "dokumenty" ADD COLUMN "wyodrebnioneDaty" TEXT;
ALTER TABLE "dokumenty" ADD COLUMN "wyodrebnioneNumery" TEXT;
