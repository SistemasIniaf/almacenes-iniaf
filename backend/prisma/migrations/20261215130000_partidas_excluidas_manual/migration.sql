-- Partidas que el Manual de Administración de Almacenes excluye de los
-- materiales del almacén (ver prisma/data/partidas-excluidas.ts). Solo cambia
-- `activo`: los ítems que ya las usaran siguen intactos (desactivar impide
-- asignarlas a ítems NUEVOS), y el super_admin las puede reactivar desde la UI.
UPDATE "partidas"
SET "activo" = false, "updated_at" = CURRENT_TIMESTAMP
WHERE "codigo" IN (
  '31100', '31110', '31120', '31130', '31140', '31150',
  '32500', '34120', '34130', '34900', '39200', '39300',
  '39910', '39911', '39912'
);
