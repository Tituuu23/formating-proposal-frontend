-- CreateEnum
CREATE TYPE "ProposalStatus" AS ENUM ('Draft', 'Lengkap');

-- CreateTable
CREATE TABLE "proposals" (
    "id" SERIAL NOT NULL,
    "judul_kegiatan" VARCHAR(255) NOT NULL,
    "nama_organisasi" VARCHAR(255) NOT NULL,
    "penanggung_jawab" VARCHAR(255) NOT NULL,
    "latar_belakang" TEXT NOT NULL,
    "tujuan" TEXT NOT NULL,
    "tanggal_kegiatan" VARCHAR(20) NOT NULL,
    "lokasi" VARCHAR(255) NOT NULL,
    "anggaran" DOUBLE PRECISION NOT NULL,
    "status" "ProposalStatus" NOT NULL DEFAULT 'Draft',
    "is_prioritas" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "proposals_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "proposals_status_idx" ON "proposals"("status");

-- CreateIndex
CREATE INDEX "proposals_is_prioritas_idx" ON "proposals"("is_prioritas");
