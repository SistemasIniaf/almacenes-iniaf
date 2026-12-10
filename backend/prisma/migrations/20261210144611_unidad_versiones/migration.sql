-- VERSIONES DE UNIDAD (2026-12-10). Escrita a mano: el organigrama cambia cada
-- año y lo emitido no puede cambiar con él. Rellena una version inicial por
-- unidad (como esta HOY, vigente desde que se creo) y hace apuntar a ella los
-- pedidos e ingresos que ya existen, antes de volver obligatoria la columna
-- del egreso.

-- Tabla -----------------------------------------------------------------------
CREATE TABLE "unidad_versiones" (
    "id" SERIAL NOT NULL,
    "unidad_id" INTEGER NOT NULL,
    "nombre" TEXT NOT NULL,
    "sigla" TEXT NOT NULL,
    "grupo" TEXT,
    "activo" BOOLEAN NOT NULL,
    "padre_id" INTEGER,
    "unidad_aprobadora_id" INTEGER,
    "desde" TIMESTAMPTZ(3) NOT NULL,
    "hasta" TIMESTAMPTZ(3),
    "motivo" TEXT,
    "registrado_por_id" INTEGER,
    "registrado_por_asignacion_id" INTEGER,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "unidad_versiones_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "unidad_versiones_unidad_id_idx" ON "unidad_versiones"("unidad_id");

-- Una sola version VIGENTE por unidad (Prisma no expresa indices parciales).
CREATE UNIQUE INDEX "uq_unidad_version_vigente"
ON "unidad_versiones" ("unidad_id") WHERE "hasta" IS NULL;

ALTER TABLE "unidad_versiones" ADD CONSTRAINT "unidad_versiones_unidad_id_fkey" FOREIGN KEY ("unidad_id") REFERENCES "unidades"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "unidad_versiones" ADD CONSTRAINT "unidad_versiones_registrado_por_id_fkey" FOREIGN KEY ("registrado_por_id") REFERENCES "usuarios"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "unidad_versiones" ADD CONSTRAINT "unidad_versiones_registrado_por_asignacion_id_fkey" FOREIGN KEY ("registrado_por_asignacion_id") REFERENCES "asignaciones_usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Relleno: la version inicial de cada unidad ----------------------------------
INSERT INTO "unidad_versiones"
  ("unidad_id", "nombre", "sigla", "grupo", "activo", "padre_id",
   "unidad_aprobadora_id", "desde", "motivo")
SELECT "id", "nombre", "sigla", "grupo", "activo", "padre_id",
       "unidad_aprobadora_id", "created_at", 'CARGA INICIAL'
FROM "unidades";

-- Documentos --------------------------------------------------------------------
ALTER TABLE "egresos" ADD COLUMN "unidad_version_id" INTEGER;
UPDATE "egresos" e SET "unidad_version_id" = v."id"
FROM "unidad_versiones" v WHERE v."unidad_id" = e."unidad_id";
ALTER TABLE "egresos" ALTER COLUMN "unidad_version_id" SET NOT NULL;

ALTER TABLE "ingresos" ADD COLUMN "unidad_solicitante_version_id" INTEGER;
UPDATE "ingresos" i SET "unidad_solicitante_version_id" = v."id"
FROM "unidad_versiones" v WHERE v."unidad_id" = i."unidad_solicitante_id";

ALTER TABLE "ingresos" ADD CONSTRAINT "ingresos_unidad_solicitante_version_id_fkey" FOREIGN KEY ("unidad_solicitante_version_id") REFERENCES "unidad_versiones"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "egresos" ADD CONSTRAINT "egresos_unidad_version_id_fkey" FOREIGN KEY ("unidad_version_id") REFERENCES "unidad_versiones"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
