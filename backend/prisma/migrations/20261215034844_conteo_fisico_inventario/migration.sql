-- AlterTable
ALTER TABLE "ingresos" ADD COLUMN     "conteo_fisico_id" INTEGER;

-- CreateTable
CREATE TABLE "conteos_fisicos" (
    "id" SERIAL NOT NULL,
    "numero" INTEGER NOT NULL,
    "gestion" INTEGER NOT NULL,
    "almacen_id" INTEGER NOT NULL,
    "fecha" TIMESTAMPTZ(3) NOT NULL,
    "observacion" TEXT NOT NULL,
    "registrado_por_id" INTEGER NOT NULL,
    "registrado_por_asignacion_id" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "conteos_fisicos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "conteo_fisico_detalles" (
    "id" SERIAL NOT NULL,
    "conteo_id" INTEGER NOT NULL,
    "item_id" INTEGER NOT NULL,
    "cantidad_sistema" DECIMAL(12,2) NOT NULL,
    "cantidad_fisica" DECIMAL(12,2) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "conteo_fisico_detalles_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "conteos_fisicos_almacen_id_idx" ON "conteos_fisicos"("almacen_id");

-- CreateIndex
CREATE UNIQUE INDEX "conteos_fisicos_almacen_id_gestion_numero_key" ON "conteos_fisicos"("almacen_id", "gestion", "numero");

-- CreateIndex
CREATE INDEX "conteo_fisico_detalles_conteo_id_idx" ON "conteo_fisico_detalles"("conteo_id");

-- CreateIndex
CREATE INDEX "conteo_fisico_detalles_item_id_idx" ON "conteo_fisico_detalles"("item_id");

-- CreateIndex
CREATE INDEX "ingresos_conteo_fisico_id_idx" ON "ingresos"("conteo_fisico_id");

-- AddForeignKey
ALTER TABLE "ingresos" ADD CONSTRAINT "ingresos_conteo_fisico_id_fkey" FOREIGN KEY ("conteo_fisico_id") REFERENCES "conteos_fisicos"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "conteos_fisicos" ADD CONSTRAINT "conteos_fisicos_almacen_id_fkey" FOREIGN KEY ("almacen_id") REFERENCES "almacenes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "conteos_fisicos" ADD CONSTRAINT "conteos_fisicos_registrado_por_id_fkey" FOREIGN KEY ("registrado_por_id") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "conteos_fisicos" ADD CONSTRAINT "conteos_fisicos_registrado_por_asignacion_id_fkey" FOREIGN KEY ("registrado_por_asignacion_id") REFERENCES "asignaciones_usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "conteo_fisico_detalles" ADD CONSTRAINT "conteo_fisico_detalles_conteo_id_fkey" FOREIGN KEY ("conteo_id") REFERENCES "conteos_fisicos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "conteo_fisico_detalles" ADD CONSTRAINT "conteo_fisico_detalles_item_id_fkey" FOREIGN KEY ("item_id") REFERENCES "items"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
