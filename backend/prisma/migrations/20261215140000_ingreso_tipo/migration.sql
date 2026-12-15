-- Tipo de ingreso: compra (todos los existentes), donación o transferencia.

-- CreateEnum
CREATE TYPE "TipoIngreso" AS ENUM ('COMPRA', 'DONACION', 'TRANSFERENCIA');

-- AlterTable
ALTER TABLE "ingresos"
    ADD COLUMN "tipo" "TipoIngreso" NOT NULL DEFAULT 'COMPRA',
    ADD COLUMN "entidad_origen" TEXT;
