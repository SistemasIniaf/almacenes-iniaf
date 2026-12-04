-- AlterTable
ALTER TABLE "unidades" ADD COLUMN     "unidad_aprobadora_id" INTEGER;

-- CreateIndex
CREATE INDEX "unidades_unidad_aprobadora_id_idx" ON "unidades"("unidad_aprobadora_id");

-- AddForeignKey
ALTER TABLE "unidades" ADD CONSTRAINT "unidades_unidad_aprobadora_id_fkey" FOREIGN KEY ("unidad_aprobadora_id") REFERENCES "unidades"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Una unidad no delega en si misma (el service lo valida con mensaje; esto es la red).
ALTER TABLE "unidades" ADD CONSTRAINT "unidades_aprobadora_no_propia"
  CHECK ("unidad_aprobadora_id" IS NULL OR "unidad_aprobadora_id" <> "id");
