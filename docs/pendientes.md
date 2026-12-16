# Pendientes del sistema

Lista viva de lo que falta, en el orden en que conviene hacerlo. Actualizada al 2026-12-15.
El detalle de cada decisión está en `CLAUDE.md` y en `docs/decisiones-*.md`; acá va solo **qué
falta y qué lo bloquea**.

## 0. Cumplimiento normativo (Manual de Administración de Almacenes, abril 2018)

Análisis del 2026-12-14: se cotejó el sistema contra el **Manual de Administración de Almacenes**
(aprobado por Resolución, abril 2018 — la norma interna vigente, no el manual del sistema
anterior) cláusula por cláusula. El circuito de ingresos/egresos/kardex/reportes cumple y en
varios puntos excede el mínimo exigido (lotes + fuente, reserva, trazabilidad de titulares). Los
cuatro puntos detectados (§0.1-0.4) ya se construyeron, con sus pruebas por API sobre copias de la
base — el 2026-12-15 se cerró el último, incluida la decisión que quedaba abierta sobre el cierre
de gestión (**ahora exige el conteo físico**, en vez de tramitar una actualización del manual que
lo elimine). Los puntos menores de §0.5 se cerraron el 2026-12-16: comisión de recepción (4.2) y
cambio de encargado de almacén (5.7). Sin pendientes abiertos de este análisis.

### 0.1 Baja de Bienes (Capítulo VI) — HECHO (2026-12-14)

Backend `modules/bajas/`, frontend `features/bajas/` (`/bajas`, `/bajas/nuevo`, `/bajas/:id`).
Detalle completo de las decisiones en `CLAUDE.md` §BAJA DE BIENES. Resumen:

- Un módulo único con `causal` (enum `CausalBaja`, las 5 del manual) + `respaldo` (texto libre:
  Nº de Resolución, de acta, de denuncia...) + `motivo` narrativo — **no** un flujo interno con
  pasos y campos propios por causal (se descartó: esos trámites ya pasan por otras áreas).
- Registra el trámite YA RESUELTO afuera; no lo tramita el sistema.
- Solo descuenta saldo (no crea lote en ningún lado) y reusa `TipoMovimiento.SALIDA` del Kardex
  con un `bajaId` propio — sin tipo de movimiento nuevo.
- Registrar: `responsable_almacen` del almacén + `admin` + `super_admin` (no solo `super_admin`,
  a diferencia de Traspasos: es rutina del almacén, no un cambio estructural).
- Solo se da de baja lo DISPONIBLE (misma regla que egresos/traspasos).
- Correlativo propio por almacén + gestión, formato `LPZ-00001-2026`. Origen **«B»** en el Kardex.
- Sin PDF propio en esta entrega (el listado + la ficha + el Kardex alcanzan para auditar).

**Pendiente, si el encargado lo pide más adelante**:
- [ ] PDF de acta/comprobante de la baja.
- [ ] **Materiales usados (6.8)**: toners vacíos, llantas usadas — es un trámite de destrucción
      física SIN movimiento de stock (ya fueron consumidos/egresados antes), así que no encaja en
      este módulo tal como está. Si hace falta dejar rastro en el sistema, sería un registro aparte
      sin impacto en Kardex.
- [ ] **Hurto/robo/pérdida (6.5)**: el "reingreso del bien repuesto" (cuando la aseguradora o el
      responsable sustituye lo perdido) hoy se resolvería como un Ingreso nuevo y corriente —
      confirmar con el encargado si alcanza o si conviene alguna marca que los vincule.

### 0.2 Inventario físico periódico y de cierre (5.1, 5.2, 3.2.i, 3.2.n) — HECHO (2026-12-15)

El manual exige recuentos físicos periódicos, planificados y sorpresivos (Art. 119 D.S. 0181), y
que el cierre de gestión incluya "inventario final físico" con acta de verificación del conteo.
Hasta el 2026-11-16 el cierre salía **solo del Kardex, sin recuento** — ver `CLAUDE.md` §CIERRE DE
GESTIÓN. El 2026-12-15 se construyó el módulo de conteo y **además** se decidió que el cierre lo
exija: ya no es solo una brecha reglamentaria documentada, el sistema la cierra.

Backend `modules/conteos-fisicos/`, frontend `features/conteos-fisicos/`. Detalle completo en
`CLAUDE.md` §CONTEO FÍSICO y §CIERRE DE GESTIÓN. Resumen:
- Por ÍTEM (no por lote): compara `cantidadSistema` (congelada al registrar) contra
  `cantidadFisica`. Puramente diagnóstico — no mueve stock ni Kardex.
- Parcial: se arman las líneas agregando ítems uno por uno, no hace falta el almacén entero.
- Registrar: `responsable_almacen` + `admin` + `super_admin`, mismo criterio que Ingresos/Bajas.
- **El cierre de gestión EXIGE al menos un conteo de esa gestión** (validación de existencia, no de
  cobertura total del catálogo): `CierresService.tieneConteoFisico`, 409 si falta, expuesto en
  `GET /cierres/estado` como `faltaConteo` y visible en la pantalla de Cierres con enlace directo a
  registrar el conteo.
- Verificado por API (ingreso de prueba, conteo con faltante y sobrante, las 5 validaciones de
  alta, scope y rol, y el ciclo completo bloquear→registrar conteo→cerrar).

### 0.3 Faltantes y Sobrantes (5.3) — resuelto con lo ya construido (2026-12-15)

La norma pide un circuito concreto, y con el Conteo Físico + Baja + el reingreso quedó cubierto:
- **Faltante**: desde la ficha del conteo, un atajo abre `/bajas/nuevo` con el ítem y la referencia
  al conteo precargados — el usuario elige causal y lote y confirma. Reusa la Baja ya construida.
- **Sobrante**: desde la ficha del conteo, el diálogo «Reingresar sobrante» crea un Ingreso real
  **a valor Bs 0,00** (`POST /conteos-fisicos/:id/reingresar-sobrante`), con `"REINGRESO"` en la
  observación del lote — igual criterio que pide el manual, adaptado a que acá el catálogo de
  ítems es compartido (no se crea un ítem nuevo por cada reingreso, a diferencia del sistema
  anterior).

**Actualizado el 2026-12-15**: el faltante ahora se **resuelve** desde la ficha del conteo como
REPOSICIÓN (el encargado lo repuso, sin mover stock) o DESCARGO (con la baja si corresponde), con
el plazo de **48 horas** a la vista (informa, no bloquea), y hay un **«Reporte de faltantes y
sobrantes»** en PDF para el Jefe de la Unidad Administrativa (3.2.j). Lo que sigue afuera es la
comunicación interna de la DAF.

### 0.4 Stock máximo y mínimo por ítem (5.4) — HECHO (2026-12-15)

El manual obliga a mantener máximo y mínimo por artículo para prevenir interrupciones de
suministro; el pendiente «ya resuelto» que decía lo contrario en `CLAUDE.md` quedó sin efecto.

Modelo `LimiteStock`, **por ítem + ALMACÉN** (no un valor global — el stock ya es independiente por
almacén). Vive dentro de `modules/stock/` y `features/stock/`, no en un módulo aparte. Resumen:
- Los dos campos son opcionales e independientes (se puede fijar solo uno de los dos).
- Puramente informativo: no bloquea ingresos, egresos ni nada — solo alimenta el aviso.
- Se configura con una acción «Configurar límites» en la fila del ítem, en la pantalla de Stock
  (`responsable_almacen` + `admin` + `super_admin`), no en un catálogo aparte.
- El aviso es un badge «Bajo mínimo» / «Sobre máximo» en Stock + un filtro «Solo bajo mínimo» —
  ambos solo tienen sentido (y solo aparecen) con un almacén único resuelto en la consulta. **No**
  se tocaron los reportes oficiales «Estado de almacenes» ni se agregó tarjeta en el Inicio: no se
  pidieron, quedan como posible siguiente paso.
- Verificado por API: `bajoMinimo`/`sobreMaximo` en `GET /stock`, el filtro `soloBajoMinimo`
  (ignorado en silencio sin un almacén único), validación de máximo menor que mínimo, ítem
  inexistente, limpieza de un límite, y el aislamiento de scope/rol.

### 0.5 Menores — verificar, no bloquean nada

Además, el 2026-12-15: **tipo de ingreso** (compra, reposición de gastos, donación, transferencia,
cada uno con sus respaldos), **«Estado de almacenes» a una fecha** (desde el kardex), la cabecera
del ingreso pasa a decir **«Concepto»**, y el acta de cierre cita los conteos y los últimos
movimientos verificados (3.2.n).

- [x] **HECHO (2026-12-15)**: seed + migración `20261215130000_partidas_excluidas_manual`. El manual excluye del catálogo de "Materiales y Suministros" (grupo 30000) las partidas
      **31110-31120-31130-31140-31150, 32500, 34120-34130, 34900, 39200, 39300, 39910** (2.1.g).
      Verificar que el seed (`prisma/data/`) no las deja `seleccionable` para crear ítems de
      almacén — si están activas, un ítem creado ahí sería, según la norma, de un grupo que no es
      de almacén.
- [x] **HECHO (2026-12-16)**: **Cambio del encargado de almacén** (5.7). Al elegir «Nueva persona»
      para un `responsable_almacen`, el formulario ofrece (opcional, informativo — no bloquea el
      cambio) vincular un **Conteo Físico** de ese almacén + **quién supervisó** la entrega (texto
      libre, el manual pide al Jefe de Unidad Administrativa, que no es un rol propio del sistema).
      Modelo: `AsignacionUsuario.conteoFisicoEntregaId` + `.supervisadoPor`, en la asignación NUEVA
      que abre `abrirTitular` (solo se completan si el rol es `responsable_almacen`; en los demás
      roles de puesto —aprobador, admin, super_admin— no hay almacén ni conteo contra qué
      verificar). Visible en «Titulares» (`TitularesSheet`). Un atajo abre
      `/conteos-fisicos/nuevo?almacenId=` en pestaña nueva para registrar el conteo ahí mismo.
- [x] **HECHO (2026-12-16)**: **Comisión de recepción** (4.2). `responsableConformidadId` sigue
      siendo el único obligatorio (es quien firma); se sumó una lista OPCIONAL de miembros
      adicionales (`IngresoComisionMiembro`, tabla puente N-a-N, mismo patrón que
      `UsuarioAlmacenObservado`), para cuando la verificación del bien es prolongada o técnica.
      Los miembros son solicitadores activos, como el responsable, y no pueden repetirlo ni
      repetirse entre sí (validado en el service y en el schema de Zod). Se editan junto con la
      cabecera (reemplaza la lista entera). Se imprimen junto al responsable en la nota de ingreso.

## 1. Por construir (en este orden)

### 1.1 Cierre de gestión + Cuadros 5 y 6 — HECHO (2026-11-16)
Todo decidido (2026-11-12 y 2026-11-16, detalle en `docs/decisiones-ingresos.md` §9).
Las tres etapas HECHAS el 2026-11-16 (backend, pantalla `/cierres` + acta PDF, Cuadros 5 y 6 en PDF/Excel). Lo que queda abierto está al final:
- Por almacén, botón, solo `super_admin`, **sin plazo**, en orden, sin reapertura, sin recuento.
- Traba: pedidos con número de la gestión sin entregar ni desistir.
- Pedidos de la gestión anterior: desde el 1/1 solo devolver o desistir.
- Gestión cerrada congelada (sin anular ni editar nada de ella).
- Foto al 31/12 + acta (PDF) + Cuadros 5 y 6 del almacén y el institucional (PDF y Excel).
- **Pendiente**: las firmas del acta y de los cuadros (las define la institución / el Ministerio).

## 2. Migración del sistema anterior (saldos iniciales)

La herramienta y la pantalla ya están (`tools/migracion-saldos/` + Administración → Saldos
iniciales). Falta el trabajo de datos.

**Foto al 16/11/2026** (volcado `semilla9_al.sql`, planilla `saldos-2026-al-16-11.xlsx`, fuera del
repo): **3.040 lotes · 1.874 ítems · 23 almacenes viejos · 26 fuentes · 414 proveedores ·
Bs 45.279.867,81**. El 2026-11-16 se le mandó al encargado un Word con todo el detalle y 9
decisiones para responder (`Migracion-saldos-almacenes-INIAF.docx`, también fuera del repo;
lo genera un script de un solo uso, no versionado).

Esperando respuesta del encargado:
- [ ] **Lista de almacenes nuevos** y qué viejos se juntan (CNPSH SEMILLAS / CNPSH, las dos
      OLEÍFERAS, CHACO / GRAN CHACO; WARNES, PANDO y BOSQUES tienen 1–10 lotes). La base nueva
      no tiene almacenes: hay que crearlos antes de importar.
- [ ] **Quién arma el catálogo de ítems** (se rehace desde cero; sin códigos nuevos no hay
      correspondencia posible).
- [ ] **Lista de unidades de medida**: el viejo tiene 124 escrituras (PIEZA/Pieza/PZA./…); se
      propuso unificarlas por grupo.
- [ ] **10 ítems en la partida 34100**, que en el clasificador es GRUPO (no seleccionable): elegir
      hoja, normalmente 34110.
- [ ] **Proveedores**: ¿se confirma que NO se migran al catálogo (quedan en la observación)?
- [ ] **OLEÍFERAS = 93,5 % del valor** (tierra vegetal 13 M, semilla de palma 9,7 M, gallinaza
      6,1 M, bolsas 3,1 M): confirmar el saldo real; parece material ya usado o error de carga.
- [ ] **28 lotes con precio 0** (semillas): precio real o confirmar que van en cero.
- [ ] **Fecha de corte** y desde cuándo se deja de registrar en el sistema viejo.
- [ ] Fuentes genéricas «TGN» y «REC.PROPIOS»: ¿quedan así? (las 26 ya se relacionaron solas).

Antes del corte (en el sistema viejo):
- [ ] Entregar o anular los pedidos pendientes: **139 lotes** (53 de CENTRAL, 33 CNPSH SEMILLAS,
      27 CNPSH, 14 La Paz, 11 Toralapa, 1 Oruro). No se migran: el saldo saldría inflado.
- [ ] Corregir la hoja **PARA REVISAR**: 79 lotes con salidas mayores al ingreso (Bs −668.406,77),
      que no se migran.

Al crear los ítems nuevos:
- 177 descripciones vienen con acentos rotos por la codificación (`CAÃAHUA` = CAÑAHUA): escribirlas
  bien.
- 158 ítems en 76 grupos de «posible duplicado»: mismo código si es la misma unidad.
- Partida y unidad no se pueden corregir una vez que el ítem tiene movimientos: revisarlas ANTES
  de importar.

Después del corte:
- [ ] Nuevo volcado + volver a correr `extrae-saldos.js` y copiar la correspondencia ya trabajada.
- [ ] Importar almacén por almacén en el servidor y cotejar los saldos con el encargado.

## 3. Por confirmar con el encargado de almacenes

- Devoluciones de material ya retirado: ¿alcanza con anular el egreso o hace falta un documento
  propio? (el sistema viejo tenía «Ingreso devolución», sin uso desde 2021).
- Plazos por nivel de aprobación (si se quieren alertas por demora).
- Ancho del correlativo del código de ítem (se asumió 6 dígitos: `39500-000001`).
- Posición final del campo Certificación en el formulario de ingreso.

## 4. Seed (en curso, 2026-11-13)

El usuario quiere ajustar lo que carga `pnpm seed` (super_admin → 54 unidades → 40 fuentes →
505 partidas). Falta que diga qué cambiar. Puntos detectados:
- ~~Re-correr el seed reactiva unidades dadas de baja~~ — corregido 2026-11-18: las que ya existen no se tocan.
- Sin `SEED_ADMIN_PASSWORD` en el `.env` (o vacía), el super_admin nace con `admin123`.
- ~~Las partidas entran los 9 grupos activos~~ — hecho 2026-11-16: solo 20000 y 30000 nacen
  activos; el super_admin pasó a llamarse `superadmin`.
- No siembra almacenes reales ni la relación almacén ↔ unidades.

Clasificador 2027 comparado contra el 2026 (2026-11-13): mismos 505 códigos y nombres; solo
6 correcciones de redacción en descripciones, que el sistema no guarda. No hay que tocar el CSV.

Base de la virtual: se decidió **vaciar el movimiento** (ítems, ingresos, egresos, traspasos,
kardex) conservando almacenes, usuarios, unidades, fuentes, partidas y proveedores. Sin hacer.

## 5. Infraestructura / servidor

- **HTTPS**: pendiente hasta tener IP pública + dominio (Let's Encrypt).
- **Copia de respaldos fuera del servidor**: hoy quedan en el mismo disco de la VM.

## 6. Riesgos aceptados (no son pendientes, pero conviene tenerlos a la vista)

- La contraseña inicial no obliga a cambiarse: una cuenta que nunca la cambió la puede usar
  quien conozca la inicial.
- Cambiar la contraseña no cierra las otras sesiones abiertas (el refresh token vale 7 días).
- Las mayúsculas automáticas son solo del frontend salvo en nombre y cargo del usuario.

## 7. Revisión general del 2026-11-18

Corregido todo lo encontrado (detalle en `CLAUDE.md`, «Revisión general del 2026-11-18»). Quedó sin
hacer, a propósito: contenedor del backend sin usuario root (el volumen de uploads existente es de
root), quitar el nombre de quien cambió el logo del `GET /logos` público, y probar en el navegador
los formularios y los PDF/Excel (las pruebas fueron por la API).
