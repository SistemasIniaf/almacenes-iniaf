-- Un autorizador_almacen ACTIVO por almacen, como el responsable
-- (uq_responsable_por_almacen). El service valida antes con un mensaje claro.
-- OJO: si se recrea el enum Rol, este indice hay que dropearlo antes y
-- recrearlo despues (ver 20260721180000_quita_rol_central).
CREATE UNIQUE INDEX "uq_autorizador_por_almacen"
ON "usuarios" ("almacen_id")
WHERE "rol" = 'autorizador_almacen' AND "activo" = true;
