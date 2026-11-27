-- Abreviatura del almacén (2026-11-24). Nullable por los almacenes que ya existían;
-- la obligatoriedad vive en el service (al crear) y en el formulario (al editar).
ALTER TABLE "almacenes" ADD COLUMN "abreviatura" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "almacenes_abreviatura_key" ON "almacenes"("abreviatura");

-- El buscador del listado también mira la abreviatura (ver busqueda_sin_acentos).
CREATE INDEX idx_almacenes_abreviatura_unaccent ON almacenes USING gin (f_unaccent(abreviatura) gin_trgm_ops);
