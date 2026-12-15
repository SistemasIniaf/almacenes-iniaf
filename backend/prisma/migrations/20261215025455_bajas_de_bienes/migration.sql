-- CreateEnum
CREATE TYPE "CausalBaja" AS ENUM ('DISPOSICION_DEFINITIVA', 'HURTO_ROBO_PERDIDA', 'MERMA_VENCIMIENTO_DETERIORO', 'INUTILIZACION_OBSOLESCENCIA', 'SINIESTRO');

-- AlterTable
ALTER TABLE "movimientos_kardex" ADD COLUMN     "baja_id" INTEGER;

-- CreateTable
CREATE TABLE "bajas" (
    "id" SERIAL NOT NULL,
    "numero" INTEGER NOT NULL,
    "gestion" INTEGER NOT NULL,
    "almacen_id" INTEGER NOT NULL,
    "causal" "CausalBaja" NOT NULL,
    "fecha" TIMESTAMPTZ(3) NOT NULL,
    "respaldo" TEXT NOT NULL,
    "motivo" TEXT NOT NULL,
    "registrado_por_id" INTEGER NOT NULL,
    "registrado_por_asignacion_id" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "bajas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "baja_detalles" (
    "id" SERIAL NOT NULL,
    "baja_id" INTEGER NOT NULL,
    "ingreso_detalle_id" INTEGER NOT NULL,
    "cantidad" DECIMAL(12,2) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "baja_detalles_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "bajas_almacen_id_idx" ON "bajas"("almacen_id");

-- CreateIndex
CREATE UNIQUE INDEX "bajas_almacen_id_gestion_numero_key" ON "bajas"("almacen_id", "gestion", "numero");

-- CreateIndex
CREATE INDEX "baja_detalles_baja_id_idx" ON "baja_detalles"("baja_id");

-- CreateIndex
CREATE INDEX "baja_detalles_ingreso_detalle_id_idx" ON "baja_detalles"("ingreso_detalle_id");

-- CreateIndex
CREATE INDEX "movimientos_kardex_baja_id_idx" ON "movimientos_kardex"("baja_id");

-- AddForeignKey
ALTER TABLE "movimientos_kardex" ADD CONSTRAINT "movimientos_kardex_baja_id_fkey" FOREIGN KEY ("baja_id") REFERENCES "bajas"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bajas" ADD CONSTRAINT "bajas_almacen_id_fkey" FOREIGN KEY ("almacen_id") REFERENCES "almacenes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bajas" ADD CONSTRAINT "bajas_registrado_por_id_fkey" FOREIGN KEY ("registrado_por_id") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bajas" ADD CONSTRAINT "bajas_registrado_por_asignacion_id_fkey" FOREIGN KEY ("registrado_por_asignacion_id") REFERENCES "asignaciones_usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "baja_detalles" ADD CONSTRAINT "baja_detalles_baja_id_fkey" FOREIGN KEY ("baja_id") REFERENCES "bajas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "baja_detalles" ADD CONSTRAINT "baja_detalles_ingreso_detalle_id_fkey" FOREIGN KEY ("ingreso_detalle_id") REFERENCES "ingreso_detalles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
