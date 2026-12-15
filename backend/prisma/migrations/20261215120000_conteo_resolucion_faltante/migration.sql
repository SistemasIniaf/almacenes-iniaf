-- Resolución de un FALTANTE de conteo físico (Manual de Administración de
-- Almacenes 5.3): reposición física en 48 h o descargo. Columnas nulas: los
-- detalles existentes quedan como pendientes.

-- CreateEnum
CREATE TYPE "ResolucionFaltante" AS ENUM ('REPOSICION', 'DESCARGO');

-- AlterTable
ALTER TABLE "conteo_fisico_detalles"
    ADD COLUMN "resolucion" "ResolucionFaltante",
    ADD COLUMN "resolucion_observacion" TEXT,
    ADD COLUMN "resuelto_en" TIMESTAMPTZ(3),
    ADD COLUMN "resuelto_por_id" INTEGER,
    ADD COLUMN "resuelto_por_asignacion_id" INTEGER;

-- AddForeignKey
ALTER TABLE "conteo_fisico_detalles" ADD CONSTRAINT "conteo_fisico_detalles_resuelto_por_id_fkey" FOREIGN KEY ("resuelto_por_id") REFERENCES "usuarios"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "conteo_fisico_detalles" ADD CONSTRAINT "conteo_fisico_detalles_resuelto_por_asignacion_id_fkey" FOREIGN KEY ("resuelto_por_asignacion_id") REFERENCES "asignaciones_usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;
