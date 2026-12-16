-- AlterTable
ALTER TABLE "asignaciones_usuario" ADD COLUMN     "conteo_fisico_entrega_id" INTEGER,
ADD COLUMN     "supervisado_por" TEXT;

-- CreateTable
CREATE TABLE "ingreso_comision_miembros" (
    "id" SERIAL NOT NULL,
    "ingreso_id" INTEGER NOT NULL,
    "usuario_id" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ingreso_comision_miembros_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ingreso_comision_miembros_usuario_id_idx" ON "ingreso_comision_miembros"("usuario_id");

-- CreateIndex
CREATE UNIQUE INDEX "ingreso_comision_miembros_ingreso_id_usuario_id_key" ON "ingreso_comision_miembros"("ingreso_id", "usuario_id");

-- CreateIndex
CREATE INDEX "asignaciones_usuario_conteo_fisico_entrega_id_idx" ON "asignaciones_usuario"("conteo_fisico_entrega_id");

-- AddForeignKey
ALTER TABLE "asignaciones_usuario" ADD CONSTRAINT "asignaciones_usuario_conteo_fisico_entrega_id_fkey" FOREIGN KEY ("conteo_fisico_entrega_id") REFERENCES "conteos_fisicos"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ingreso_comision_miembros" ADD CONSTRAINT "ingreso_comision_miembros_ingreso_id_fkey" FOREIGN KEY ("ingreso_id") REFERENCES "ingresos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ingreso_comision_miembros" ADD CONSTRAINT "ingreso_comision_miembros_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
