-- 2026-12-10, pedido del usuario: se elimina el GRUPO de las unidades (MOF,
-- OTROS...). Solo ordenaba pantallas (una tabla por grupo en Unidades, el
-- selector del almacen y el organigrama) y las 54 unidades eran todas MOF. No
-- intervenia en aprobaciones, pedidos, stock ni reportes.
DROP INDEX IF EXISTS "unidades_grupo_idx";
ALTER TABLE "unidades" DROP COLUMN "grupo";
ALTER TABLE "unidad_versiones" DROP COLUMN "grupo";
