-- Autorizacion de pedidos por almacen (2026-12-10, opcion A): en los almacenes
-- que la requieren, el circuito es aprobador -> responsable (revisa) ->
-- autorizador_almacen (autoriza) -> responsable (entrega).
-- Los valores nuevos de los enums no se usan en esta migracion (Postgres no lo
-- permite en la misma transaccion que los crea): el indice unico del rol nuevo
-- va en la migracion siguiente.
ALTER TYPE "EstadoEgreso" ADD VALUE IF NOT EXISTS 'PENDIENTE_REVISION' BEFORE 'PENDIENTE_RESPONSABLE_ALMACEN';
ALTER TYPE "EstadoEgreso" ADD VALUE IF NOT EXISTS 'PENDIENTE_AUTORIZACION' BEFORE 'PENDIENTE_RESPONSABLE_ALMACEN';
ALTER TYPE "Rol" ADD VALUE IF NOT EXISTS 'autorizador_almacen' BEFORE 'observador_almacen';

ALTER TABLE "almacenes" ADD COLUMN "requiere_autorizacion" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE "egreso_detalles" ADD COLUMN "cantidad_autorizada" DECIMAL(12,2);
