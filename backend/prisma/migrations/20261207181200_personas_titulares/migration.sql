-- CUENTA ≠ PERSONA (2026-12-07). Escrita a mano: rellena personas y
-- asignaciones desde los usuarios que ya existen antes de volver obligatorias
-- las columnas nuevas. Cada usuario existente pasa a ser SU propia persona
-- (sin CI: se completa la proxima vez que se lo edita) con una asignacion
-- vigente desde que se creo la cuenta; los documentos que ya hubiera apuntan a
-- esa asignacion.

-- Tablas nuevas -----------------------------------------------------------------
CREATE TABLE "personas" (
    "id" SERIAL NOT NULL,
    "nombre" TEXT NOT NULL,
    "ci" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "personas_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "asignaciones_usuario" (
    "id" SERIAL NOT NULL,
    "usuario_id" INTEGER NOT NULL,
    "persona_id" INTEGER NOT NULL,
    "cargo" TEXT,
    "desde" TIMESTAMPTZ(3) NOT NULL,
    "hasta" TIMESTAMPTZ(3),
    "motivo" TEXT,
    "asignado_por_asignacion_id" INTEGER,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "asignaciones_usuario_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "personas_ci_key" ON "personas"("ci");
CREATE INDEX "asignaciones_usuario_usuario_id_idx" ON "asignaciones_usuario"("usuario_id");
CREATE INDEX "asignaciones_usuario_persona_id_idx" ON "asignaciones_usuario"("persona_id");

-- Un solo titular VIGENTE por cuenta (Prisma no expresa indices parciales).
CREATE UNIQUE INDEX "uq_asignacion_vigente_por_usuario"
ON "asignaciones_usuario" ("usuario_id") WHERE "hasta" IS NULL;

-- Relleno: una persona y una asignacion por usuario, con el MISMO id ------------
INSERT INTO "personas" ("id", "nombre", "created_at", "updated_at")
SELECT "id", "nombre", "created_at", CURRENT_TIMESTAMP FROM "usuarios";
SELECT setval(pg_get_serial_sequence('personas', 'id'),
              COALESCE((SELECT MAX("id") FROM "personas"), 0) + 1, false);

INSERT INTO "asignaciones_usuario" ("id", "usuario_id", "persona_id", "cargo", "desde")
SELECT "id", "id", "id", "cargo", "created_at" FROM "usuarios";
SELECT setval(pg_get_serial_sequence('asignaciones_usuario', 'id'),
              COALESCE((SELECT MAX("id") FROM "asignaciones_usuario"), 0) + 1, false);

-- Usuarios ------------------------------------------------------------------------
ALTER TABLE "usuarios" ADD COLUMN "persona_id" INTEGER,
ADD COLUMN "token_version" INTEGER NOT NULL DEFAULT 0;
UPDATE "usuarios" SET "persona_id" = "id";
ALTER TABLE "usuarios" ALTER COLUMN "persona_id" SET NOT NULL;
CREATE INDEX "usuarios_persona_id_idx" ON "usuarios"("persona_id");

-- Documentos: la asignacion de quien actuo (= la unica de su cuenta) -------------
ALTER TABLE "ingresos" ADD COLUMN "registrado_por_asignacion_id" INTEGER,
ADD COLUMN "anulado_por_asignacion_id" INTEGER;
UPDATE "ingresos" SET "registrado_por_asignacion_id" = "registrado_por_id",
                      "anulado_por_asignacion_id" = "anulado_por_id";
ALTER TABLE "ingresos" ALTER COLUMN "registrado_por_asignacion_id" SET NOT NULL;

ALTER TABLE "egresos" ADD COLUMN "entregado_por_asignacion_id" INTEGER,
ADD COLUMN "anulado_por_asignacion_id" INTEGER;
UPDATE "egresos" SET "entregado_por_asignacion_id" = "entregado_por_id",
                     "anulado_por_asignacion_id" = "anulado_por_id";

ALTER TABLE "egreso_historial" ADD COLUMN "usuario_asignacion_id" INTEGER;
UPDATE "egreso_historial" SET "usuario_asignacion_id" = "usuario_id";

ALTER TABLE "traspasos" ADD COLUMN "registrado_por_asignacion_id" INTEGER;
UPDATE "traspasos" SET "registrado_por_asignacion_id" = "registrado_por_id";
ALTER TABLE "traspasos" ALTER COLUMN "registrado_por_asignacion_id" SET NOT NULL;

ALTER TABLE "cierres_gestion" ADD COLUMN "cerrado_por_asignacion_id" INTEGER;
UPDATE "cierres_gestion" SET "cerrado_por_asignacion_id" = "cerrado_por_id";
ALTER TABLE "cierres_gestion" ALTER COLUMN "cerrado_por_asignacion_id" SET NOT NULL;

-- Claves foraneas -------------------------------------------------------------------
ALTER TABLE "usuarios" ADD CONSTRAINT "usuarios_persona_id_fkey" FOREIGN KEY ("persona_id") REFERENCES "personas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "asignaciones_usuario" ADD CONSTRAINT "asignaciones_usuario_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "asignaciones_usuario" ADD CONSTRAINT "asignaciones_usuario_persona_id_fkey" FOREIGN KEY ("persona_id") REFERENCES "personas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "asignaciones_usuario" ADD CONSTRAINT "asignaciones_usuario_asignado_por_asignacion_id_fkey" FOREIGN KEY ("asignado_por_asignacion_id") REFERENCES "asignaciones_usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "ingresos" ADD CONSTRAINT "ingresos_registrado_por_asignacion_id_fkey" FOREIGN KEY ("registrado_por_asignacion_id") REFERENCES "asignaciones_usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ingresos" ADD CONSTRAINT "ingresos_anulado_por_asignacion_id_fkey" FOREIGN KEY ("anulado_por_asignacion_id") REFERENCES "asignaciones_usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "egresos" ADD CONSTRAINT "egresos_entregado_por_asignacion_id_fkey" FOREIGN KEY ("entregado_por_asignacion_id") REFERENCES "asignaciones_usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "egresos" ADD CONSTRAINT "egresos_anulado_por_asignacion_id_fkey" FOREIGN KEY ("anulado_por_asignacion_id") REFERENCES "asignaciones_usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "egreso_historial" ADD CONSTRAINT "egreso_historial_usuario_asignacion_id_fkey" FOREIGN KEY ("usuario_asignacion_id") REFERENCES "asignaciones_usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "traspasos" ADD CONSTRAINT "traspasos_registrado_por_asignacion_id_fkey" FOREIGN KEY ("registrado_por_asignacion_id") REFERENCES "asignaciones_usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "cierres_gestion" ADD CONSTRAINT "cierres_gestion_cerrado_por_asignacion_id_fkey" FOREIGN KEY ("cerrado_por_asignacion_id") REFERENCES "asignaciones_usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
