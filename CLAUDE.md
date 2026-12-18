# Proyecto: Sistema de Almacenes (multi-almacén) — Institución Pública

## Descripción general

Sistema de gestión de almacenes/inventario para una institución pública con **9+ almacenes independientes**. Cada almacén tiene su propio stock y correlativos, pero comparte un catálogo único de ítems. El sistema NO incluye el módulo de activos fijos (fuera de alcance).

Referencia de negocio: se analizó el sistema open-source NSIAF (ADSIB/AGETIC, Bolivia) como referencia de lógica de negocio de almacenes — pero NSIAF es **mono-almacén** y de **un solo nivel de aprobación**, mientras que este sistema es multi-almacén y tiene una cadena de aprobación de 3 niveles. No se reutiliza código de NSIAF, solo se tomó como referencia conceptual (ver `docs/comparativo-nsiaf.md`).

## Stack tecnológico

- **Backend**: Node.js + TypeScript + NestJS
- **ORM / DB**: Prisma + PostgreSQL
- **Frontend**: React + TypeScript + Vite (NO Next.js — no hay necesidad de SSR, todo vive detrás de login)
- **UI**: shadcn/ui + react-hook-form + Zod (ver sección "Stack de UI del frontend" más abajo para convenciones de componentes)
- **Data fetching frontend**: TanStack Query (React Query)
- **Auth**: JWT (access + refresh token), bcrypt para passwords
- **Contenedores**: Docker solo para Postgres en desarrollo (`docker-compose.yml`). Backend y frontend corren nativos en desarrollo (hot-reload). Para despliegue, `docker-compose.prod.yml` (raíz) — **ya implementado** (2026-10-07, ver "Despliegue" más abajo).
- **Despliegue**: on-premise, servidor propio de la institución. Primera versión real en una VM Ubuntu (Proxmox) para que el encargado de almacenes revise una demo — mismos archivos que se van a reusar en el servidor definitivo (ver `docs/despliegue-demo.md`).

### Despliegue: `docker-compose.prod.yml` (2026-10-07)

Tres servicios — `postgres` (volumen nombrado, healthcheck con `pg_isready`),
`backend` (`backend/Dockerfile`) y `frontend` (`frontend/Dockerfile`, build
de Vite servido por nginx). **Único puerto publicado al exterior: 80** (el
frontend); el backend NO se expone al host, solo nginx le habla por la red
interna de Compose. Variables sensibles en un `.env` en la raíz (copiado de
`.env.prod.example`, NO versionado — cae bajo la regla `.env` que el
`.gitignore` raíz ya tenía, sin agregar una regla nueva).

- **Un solo origen, con nginx de proxy** (`frontend/nginx.conf`): sirve el
  build estático y hace de proxy de `/api/v1/` y `/uploads/` hacia el
  backend. Por eso el frontend queda **agnóstico de IP/dominio**: el build de
  producción no necesita saber de antemano cuál va a ser la IP pública, y si
  cambia el día de mañana no hay que recompilar nada.
- **`VITE_API_URL` pasa a ser OPCIONAL** (`frontend/src/lib/api.ts`,
  `urlBaseApi()`): en dev sigue viniendo del `.env` (URL absoluta, puerto
  distinto al del frontend, sin cambios). En el build de producción a
  propósito NO se define, y el fallback arma la base de la API contra
  `window.location.origin` **en el navegador**, no en el build — de ahí sale
  lo de agnóstico de IP. `lib/files.ts` (que arma la URL de las imágenes)
  pasó a usar esta misma función en vez de leer `VITE_API_URL` directo, por
  la misma razón.
- **El Dockerfile del backend es de UNA SOLA ETAPA** (no multi-stage, a
  propósito): `prisma/seed.ts` importa el cliente generado por su ruta
  TypeScript (`../src/generated/prisma/client`, no la compilada), así que el
  contenedor necesita `src/`, `prisma/` Y el `node_modules` completo (con
  `ts-node` y el CLI de Prisma) para que además de `node dist/main` también
  funcionen `pnpm prisma migrate deploy` y `pnpm seed` vía
  `docker compose exec`. Separar build/runtime acá obligaría a copiar
  selectivamente media docena de rutas — para una demo, simple y robusto
  gana por sobre achicar la imagen. Base `node:24-bookworm-slim` (Debian, no
  Alpine): `bcrypt` y `sharp` son nativos y andan sin sorpresas sobre glibc.
  Prisma acá usa el **driver adapter** (`@prisma/adapter-pg`), así que no hay
  binario de motor de consultas del que preocuparse — más simple que un
  Dockerfile de Prisma típico.
- **Bug de armado encontrado y corregido al verificar esto**:
  `backend/tsconfig.build.json` no tenía `include`, así que `nest build`
  también compilaba `prisma.config.ts` y `prisma/*.ts` (viven junto a `src/`,
  no estaban excluidos) y el `rootDir` inferido subía a la raíz del backend —
  el build salía en `dist/src/main.js`, no `dist/main.js` como espera
  `start:prod` (`node dist/main`). Ese script **nunca había funcionado**,
  Docker o no — se descubrió recién acá porque es la primera vez que alguien
  corre el build de producción de punta a punta. Arreglado agregando
  `"include": ["src/**/*"]`.
- **Uploads**: el volumen nombrado `uploads_data:/app/uploads` cubre todas las
  subcarpetas (`items/` y `logos/`) con un solo volumen en la raíz —
  cerraba el pendiente que `uploads.config.ts` ya tenía anotado.
- **Sin pgAdmin** en producción (a diferencia del `docker-compose.yml` de
  dev): menos superficie expuesta; para mirar la base,
  `docker compose exec postgres psql -U ... -d ...` alcanza.
- **Sin HTTPS todavía**: la VM de la demo no tiene dominio, solo IP. Queda
  pendiente para cuando la institución confirme IP pública + dominio
  (Let's Encrypt vía Certbot o Caddy, agregado al `frontend/nginx.conf`).
- **Respaldos — servicio `respaldos`** (2026-10-29): un `pg_dump -Fc` de la base y un `tar.gz`
  de `uploads/` **por día** (`RESPALDO_HORA`, default 02, hora de Bolivia), conservando
  `RESPALDO_DIAS` (14) en la carpeta `respaldos/` del servidor (bind mount, ignorada por git; NO
  es un volumen, así que `down -v` no la borra). Lo hace `tools/respaldos/respaldar.sh` sobre la
  **misma imagen de postgres** —`pg_dump` tiene que ser de la versión del servidor— y con las
  fotos montadas en solo lectura. Detalles que no hay que perder: escribe a un temporal y recién
  renombra al terminar (un respaldo cortado nunca queda con nombre bueno); el bucle revisa cada 10
  minutos si es la hora y si HOY ya hay respaldo, así reiniciar no duplica; `respaldar.sh ahora`
  hace uno en el acto. **El `.sh` tiene que ir con fin de línea LF** (`.gitattributes`): con CRLF,
  `sh` falla en cada línea. Restaurar y copiar fuera del disco: `docs/despliegue-demo.md`.
  Verificado restaurando un respaldo en una base vacía: mismas cifras que la original.

## Estructura del repo (monorepo simple, sin Nx/Turborepo)

```
almacenes-institucion/
├── backend/     (NestJS)
├── frontend/    (Vite + React)
├── docker-compose.yml   (solo Postgres en dev)
├── docs/        (documentos de diseño y decisiones)
└── CLAUDE.md    (este archivo)
```

## Entidades principales

- **Unidad**: nombre, sigla, activo, jerárquica (`padre_id`). Área administrativa. Es un **CATÁLOGO COMPARTIDO**: NO pertenece a un almacén. Cada Almacén **selecciona** qué unidades muestra vía la tabla puente **`AlmacenUnidad`** (muchos-a-muchos) — así los rubros departamentales se crean una sola vez y se reusan. **Ya no hay `grupo`** (MOF, OTROS…): se eliminó el 2026-12-10 por pedido del usuario (migración `20261210210000_unidad_sin_grupo`, borra la columna de `unidades` y de `unidad_versiones`). Solo ordenaba pantallas —una tabla por grupo en Unidades, el selector del almacén y el organigrama— y las 54 unidades eran todas MOF; no intervenía en aprobaciones, pedidos, stock ni reportes. Hoy Unidades, el organigrama y el selector del almacén son una sola lista. No confundir con el grupo del Clasificador de **partidas** (10000…90000), que sigue. El organigrama real del INIAF (54 unidades) se siembra desde `prisma/data/unidades-iniaf.ts` (idempotente por sigla). **La Dirección General Ejecutiva es la raíz única** (2026-12-10, según el organigrama institucional): de ella cuelgan las unidades de apoyo y las tres direcciones; las ODS quedan bajo DNS. La jerarquía no decide aprobaciones (eso es el aprobador o la delegación de cada unidad). En Unidades las raíces arrancan abiertas (`raicesCerradas`).
- **AlmacenUnidad**: puente Almacén ↔ Unidad. Define qué unidades ofrece el selector de "unidad solicitante" del Ingreso de ese almacén.
- **FuenteFinanciamiento**: nombre (único), activo. Tiene además una columna `codigo` (opcional) que **ya no se muestra ni se carga** desde el 2026-11-04 (pedido del usuario: la fuente es solo su nombre); sigue en la BD y en la API para no perder los códigos ya cargados. **El seed siembra las 40 fuentes reales del INIAF** (`prisma/data/fuentes-iniaf.ts`, 2026-11-04), en MAYÚSCULAS y por nombre exacto: crea las que faltan y **no toca las que ya existen** (`update: {}`), así no reactiva una dada de baja a propósito. Como compara el nombre exacto, una fuente cargada a mano con otra escritura («RECURSOS PROPIOS» vs «REC.PROPIOS») queda duplicada y hay que dar de baja una desde la UI. Recursos Específicos, Banco Mundial, COSUDE, programas TGN… Una sola fuente por Ingreso (va en la cabecera). Baja lógica: queda referenciada por lotes históricos. Escritura para `super_admin` (2026-09-29: cuarto catálogo estructural, ver la entidad `Usuario`/rol `admin` más arriba); lectura además para `admin` y `responsable_almacen` (necesita el selector de fuente al registrar un Ingreso).
- **Almacen**: nombre, `abreviatura`, activo. Cada institución tiene 9+. La **abreviatura** (2026-11-24, pedido de la institución) es **obligatoria, única y en MAYÚSCULAS** (máx. 20; el service la normaliza, así «lpz» choca con «LPZ»). La columna es **nullable en la BD solo por los almacenes que ya existían**: la exige el DTO al crear y el formulario también al editar, así los viejos la completan la próxima vez que alguien los abre (mismo criterio que la observación obligatoria de ingresos). El buscador del listado también la mira (índice GIN en la migración `20261124120000_almacen_abreviatura`).
- **Usuario**: username (no email), password (hash bcrypt), nombre, `cargo`, activo, `unidad_id`, `almacen_id`, `rol`. `almacen_id` es INDEPENDIENTE de `unidad_id` (no están ligados). **`nombre` y `cargo` se guardan SIEMPRE en MAYÚSCULAS** (así figuran en los documentos oficiales de la institución): el `InputField` lo fuerza al escribir —hoy es el comportamiento por defecto de TODO el sistema, ver "Mayúsculas automáticas"— y el service lo normaliza igual, porque **la API es la fuente de verdad** y el front no es una barrera. `cargo` es **obligatorio salvo para `super_admin`/`admin`** (los dos roles que no ocupan un puesto en el organigrama); por eso la columna sigue nullable en la BD y la regla vive en el service (`ROLES_SIN_CARGO`).
- **Roles** (7): `super_admin`, `admin`, `solicitador`, `aprobador`, `responsable_almacen`, `autorizador_almacen` (2026-12-10, ver «Almacenes con AUTORIZACIÓN»), `observador_almacen`.
  - `super_admin`: sin unidad ni almacén, sin cargo obligatorio. Acceso total. **Único en todo el sistema** (2026-09-29): no se puede crear un segundo, ni siquiera si el existente está inactivo — mismo criterio que ya usaba el bootstrap del seed (`prisma/seed.ts`, busca cualquier super_admin sin filtrar por `activo`). Se valida en `UsuariosService.validarSuperAdminUnico`. Es lo que hace inofensivo que **nadie pueda desactivar su propia cuenta** (regla general, ver abajo): si se permitiera un segundo super_admin, uno inactivo podría dejar al otro sin forma de reactivarlo salvo acceso directo a la base. Por la misma razón **su rol no se puede cambiar** (2026-10-30, pedido del usuario): pasarlo a admin u otro rol dejaría al sistema sin super_admin y sin nadie que pudiera crear otro. Lo rechaza `UsuariosService.update` (403) y el formulario muestra el selector de Rol deshabilitado para esa cuenta.
  - `admin`: sin unidad ni almacén, sin cargo obligatorio. Igual que super_admin salvo que **NO gestiona los cuatro catálogos estructurales: Unidades, Almacenes, Partidas ni Fuentes de financiamiento** (cambio del 2026-08-03 para Unidades/Almacenes/Partidas —antes admin sí gestionaba Almacenes—, y del 2026-09-29 para Fuentes —antes admin también las escribía—). Los **lee** —los necesita para poblar los selectores al crear usuarios o registrar un ingreso— pero no los crea, edita ni desactiva. La regla vive en los `@Roles` de cada controlador (escritura `super_admin`, lectura `super_admin` + `admin` + el rol operativo que corresponda) y la espeja `PERMISOS` en el frontend.
    Sobre USUARIOS en particular, **el admin solo MIRA** (2026-10-29, pedido del usuario): ve el listado y la ficha, pero **no crea, no edita, no da de baja ni reactiva, no restablece contraseñas, no ve la contraseña inicial ni copia datos de acceso** — todo eso es del `super_admin`. La barrera es un `@Roles(Rol.super_admin)` en cada método de escritura de `UsuariosController` (el de la clase, `super_admin` + `admin`, queda como el de LECTURA), espejada en el frontend por `usuariosEscribir` y `usuariosEditar` (`permisos.ts`), que ahora son solo del super_admin. Antes (2026-09-29) el admin creaba y daba de baja usuarios operativos, con la salvedad de no tocar cuentas admin/super_admin (`esRolAdminOSuperAdmin()` en el service, `puedeGestionarRol()` en el front): esas guardas se borraron porque ya no quedaba camino por el que el admin llegara a ellas.
    **`admin` también es único, pero solo mientras está ACTIVO** (2026-10-12, pedido del usuario): a diferencia de `super_admin`, puede haber varias cuentas `admin` dadas de baja en la historia, pero nunca dos activas a la vez — hay que dar de baja la actual antes de crear o reactivar otra. Se valida en `UsuariosService.validarAdminUnico`, llamado en los mismos tres puntos de entrada que `validarSuperAdminUnico` (`create`, `update`, `activar`). Justo faltaba ahí fue donde se coló el bug original: el toggle «Activar» tiene su propio endpoint (no pasa por `create`/`update`) y a `validarSuperAdminUnico` se le había olvidado agregarlo — permitía reactivar un segundo `super_admin`. Corregido en el mismo cambio que agregó la unicidad de `admin`.
  - `solicitador`: unidad y almacén requeridos (fijo, destino de sus egresos). Varios por unidad.
  - `aprobador`: unidad Y almacén requeridos (igual que `solicitador`). Único ACTIVO por unidad; el almacén NO es único (varios aprobadores pueden compartir almacén).
  - `responsable_almacen`: unidad Y almacén requeridos (la unidad se agregó el 2026-07-21; antes no la llevaba). Único ACTIVO por almacén.
  - `observador_almacen`: sin almacén fijo — usa tabla intermedia `UsuarioAlmacenObservado` (relación muchos-a-muchos, selecciona qué almacenes puede ver, para auditoría).
  - **`central` fue ELIMINADO** el 2026-07-21 (confirmado con el encargado de almacenes): el circuito de egresos pasó de 3 a 2 niveles de aprobación. Ver la migración `20260721180000_quita_rol_central`.
- **Partida** (reemplaza al concepto anterior de "Material"): catálogo oficial del Clasificador por Objeto del Gasto (Ministerio de Economía y Finanzas Públicas, Bolivia, publicado por gestión/año fiscal). NO se crea libremente en el sistema — se importa/semilla desde el documento oficial. Es **jerárquica** (auto-referenciada, hasta 5 niveles: Grupo → Subgrupo → Partida → Subpartida → Sub-subpartida), porque el clasificador real tiene profundidad variable por rama. Campos: codigo (string, ej. "39700"), denominacion, nivel (1-5, calculado por cantidad de ceros finales del código), padreId (auto-referencia), `seleccionable` (boolean — SOLO true en los nodos hoja, es decir códigos sin hijos; son los únicos que se pueden asignar a un Ítem), activo, `ultimoCorrelativo` (contador para generar códigos de Ítem, solo relevante si `seleccionable=true`). Un solo catálogo vigente, SIN versionado histórico por gestión (se actualiza in-place si el Ministerio publica cambios; poco frecuente). Alcance del seed: **los 9 grupos completos** del Clasificador por Objeto del Gasto (`10000` a `90000`, ~505 partidas), extraídos del PDF oficial (gestión 2026). Los grupos `20000` (Servicios No Personales) y `30000` (Materiales y Suministros) son los curados para el almacén y están curados a mano; el resto se extrajo del PDF y **nace desactivado** (2026-11-16: el seed crea activos solo los grupos 2 y 3, `GRUPOS_ACTIVOS`; desde el 2026-12-04 **solo el 3**, pedido del usuario; y dentro del 3, las que el Manual de Administración de Almacenes excluye de los materiales del almacén —`prisma/data/partidas-excluidas.ts`: 31100–31150, 32500, 34120, 34130, 34900, 39200, 39300, 39910 y sus hijas— nacen desactivadas, y la migración `20261215130000_partidas_excluidas_manual` las desactivó en las bases que ya existían (2026-12-15); al re-ejecutarse no toca `activo`, así respeta lo que el super_admin cambie desde la UI) (el "activo efectivo" inhabilita toda la rama). El seed valida grupos `1`-`9` (ver `GRUPOS_PERMITIDOS` en `prisma/seed.ts`).
- **Item**: el ítem real de almacén (catálogo compartido entre todos los almacenes). Campos: codigo (AUTOGENERADO al crear: `{partida.codigo}-{correlativo interno padStart(6)}`, ej. "39700-000001", incrementado transaccionalmente sobre `Partida.ultimoCorrelativo`), descripcion, unidadMedida, `imagenUrl` (String?, nullable), activo, `partida_id`.
- ~~**StockAlmacen**~~: **ELIMINADO del diseño**. El stock NO es un saldo agregado: se lleva **por LOTE** (ver `IngresoDetalle`) y separado por fuente de financiamiento.
- **Proveedor**: nombre (requerido, NO único — la razón social se escribe de formas distintas), `nit` (opcional pero `@unique`; Postgres admite varios NULL en un índice único, así que conviven proveedores sin NIT), telefono, `contacto` (nombre de la persona de contacto), direccion, activo. Baja lógica siempre: será referenciado por Ingreso y no se puede borrar sin romper el Kardex. Escritura para `super_admin` y `admin`; lectura además para `responsable_almacen` (necesita el selector de proveedor al registrar un Ingreso).
- **Ingreso** (YA IMPLEMENTADO): cabecera del ingreso de material. `estado` (`CONFIRMADO`/`ANULADO` — **ya NO hay `BORRADOR`**; el encargado lo quitó el 2026-07-27: se crea definitivo en un solo paso, ver migración `20260727120000_ingresos_sin_borrador`), `numero` + `gestion` (nullable en la BD pero el service los estampa SIEMPRE al crear), `almacen_id`, **`fechaIngreso`** (ver abajo), respaldos (fechaRemision, notaRemision, procesoC31, certificacion, informeConformidad + **fechaInformeConformidad**, numeroFactura, observacion), `proveedor_id`, `fuente_financiamiento_id`, `responsable_conformidad_id` (→ Usuario rol `solicitador`), `unidad_solicitante_id`, auditoría (`registrado_por_id`) y anulación (`anulado_por_id`, `anulado_en`, `motivo_anulacion`). Los respaldos siguen nullable en la BD pero son **obligatorios**: la regla vive en el service (los exige al crear, como el `cargo` del usuario). **La `observacion` de la cabecera también es obligatoria** (en pantalla y en los documentos se llama **«Concepto»** desde el 2026-12-15, pedido del usuario: dice DE QUÉ es el ingreso, no es una nota al margen; la columna sigue siendo `observacion` y la observación POR LÍNEA conserva su nombre) desde el 2026-10-30 (pedido del usuario; es lo que dice de qué fue la compra en el listado y el reporte) — los ingresos viejos sin ella la piden recién al editarlos. La única opcional sigue siendo el Nº de factura. `@@unique([almacenId, gestion, numero])`. Registrado por `responsable_almacen` de ESE almacén, **sin aprobación**.
  - **Tipo de ingreso** (2026-12-15, Manual de Administración de Almacenes): `Ingreso.tipo` = `COMPRA` (default, todos los anteriores) | `REPOSICION` | `DONACION` | `TRANSFERENCIA`, elegido al registrar y FIJO después. Decide los respaldos (`validarObligatorios` / `validarNoVaciarObligatorios`, espejados en el `superRefine` de `ingresos.schema.ts`): una compra exige remisión (fecha + nota), C31, certificación y proveedor; una donación o transferencia NO (no hubo proceso de compra) y en su lugar exige **`entidadOrigen`** (quién dona / transfiere). Una **reposición de gastos** (reembolso: alguien compró con fondos en avance o propios; en el sistema anterior eran 359 «compras» 2022-2026 con «REPOSICIÓN» en la observación, solo ~21% con C31) exige proveedor, **factura** y certificación, con C31 y remisión opcionales (`conProveedor()` en `ingresos.types.ts` agrupa compra + reposición en el frontend; migración `20261215150000_ingreso_tipo_reposicion`). Acta de conformidad (en pantalla «Acta de entrega/recepción») + fecha, fuente, responsable, unidad y observación valen para los tres. Lotes, kardex, número (misma serie) y precio no cambian: el precio de una donación es el valor del acta (puede ser 0). El formulario oculta los campos de compra; el listado marca «Donación»/«Transferencia» junto a la observación y la nota de ingreso lo imprime bajo el número, con la entidad en lugar del proveedor.
  - **Comisión de recepción** (2026-12-16, Manual de Administración de Almacenes 4.2): `responsableConformidadId` sigue siendo el ÚNICO obligatorio (quien firma); se sumó una lista OPCIONAL de miembros adicionales (`IngresoComisionMiembro`, tabla puente N-a-N, mismo patrón simple que `UsuarioAlmacenObservado`), para cuando la verificación del bien es prolongada o técnica y hace falta más de una persona. Los miembros son `solicitador` activos, igual criterio que el responsable; no pueden repetir al responsable ni repetirse entre sí (`validarComision` en el service, y el mismo chequeo en el `superRefine` del frontend). Se editan junto con la cabecera (`comisionIds` en el DTO de crear/editar — en editar reemplaza la lista ENTERA, como el resto de la cabecera documental; al validar solo se chequean los miembros NUEVOS, mismo criterio que el responsable al reenviar uno dado de baja). Se imprimen junto al responsable en la nota de ingreso («Responsable / Comisión de recepción: NOMBRE · Comisión: A, B»). **Se descartó** reemplazar el responsable único por una comisión siempre obligatoria: hubiera complicado el caso normal (un ingreso simple) para un caso de borde.
  - **Las TRES fechas del ingreso** (no confundirlas — cambio del 2026-07-29, migración `20260729190000_ingreso_fecha_propia`): **`fechaIngreso`** es la de EFECTO CONTABLE: de ella salen la gestión (y con ella el correlativo), la fecha del movimiento de Kardex y el orden en que se consumen los lotes. **La estampa el backend con el momento del registro: nadie la tipea.** · **`fechaRemision`** es la del documento del proveedor: se sigue pidiendo e imprimiendo, pero **ya NO gobierna nada**. Antes definía la gestión, así que un error de tipeo en el año mandaba el ingreso a otra gestión y descolocaba el libro. · **`createdAt`** es auditoría pura y nunca se corrige.
  - **Solo `super_admin` puede corregir `fechaIngreso`** (`ForbiddenException` para el resto; el caso previsto es el cierre de gestión: material que entró el 28/12 y se registró el 2/1). La corrección va en UNA transacción porque arrastra tres cosas: mueve la fecha de los movimientos de Kardex, y **si cae en otra gestión re-estampa el correlativo** (el número se había asignado en la secuencia de la gestión anterior y ahí no vale). No se admite fecha futura.
- **IngresoDetalle** (= el **LOTE**): `ingreso_id`, `item_id`, `cantidad(12,2)`, `precioUnitario(12,5)`, `saldoCantidad(12,2)`, `observacion` (String?, nota libre por línea, ej. "COLOR NEGRO"; se imprime junto a la descripción del ítem entre paréntesis en el reporte: "BOTAS DE AGUA (COLOR NEGRO)" — como el sistema anterior). **NO lleva foto**: la tuvo (`imagenUrl`) y se quitó el 2026-10-20 — ver "Foto por lote: ELIMINADA". El almacén y la fuente del lote los aporta el Ingreso. **El stock de un ítem = suma de los saldos de sus lotes de ingresos CONFIRMADOS.** El saldo se modifica SIEMPRE dentro de la transacción que lo mueve.
- **MovimientoKardex**: libro por ítem + almacén. `tipo` (`ENTRADA`/`SALIDA`/`REVERSION`), cantidad, precioUnitario, `ingreso_id`, `ingreso_detalle_id`, fecha, motivo. Nunca se borra: es la fuente para recalcular saldos. ENTRADA (ingreso), SALIDA (egreso entregado) y REVERSION (anulación). Un **traspaso** deja una SALIDA en el origen y una ENTRADA en el destino, las dos con `traspaso_id` (ver «TRASPASOS»).
- **Egreso**: `almacen_id` (heredado del solicitante), `unidad_id` (heredado del solicitante), correlativo POR ALMACÉN, estado, solicitante.
- **EgresoDetalle**: apunta al **LOTE** (`ingreso_detalle_id`, no al ítem), `cantidadSolicitada` y `cantidadEntregada` (null hasta la entrega; la ajusta SOLO el `responsable_almacen`). **NO lleva observación por línea**, a diferencia de `IngresoDetalle`: lo que hay que aclarar de un pedido va en la `justificacion` de la cabecera, que es obligatoria. La columna existió y se quitó el 2026-07-30 (migración `20260730120000_egreso_detalle_sin_observacion`) por decisión del encargado — no volver a agregarla.
- **EgresoHistorial**: registro de cada decisión (nivel, usuario, decisión, motivo, fecha) — trazabilidad completa, nunca se borra nada.
- **Transaccion (Kardex)**: movimiento por ítem + almacén (entrada por Ingreso, salida por Egreso aprobado, reversión por anulación).

Todas las entidades incluyen `createdAt DateTime @default(now())` y `updatedAt DateTime @updatedAt`.

## Cuenta ≠ Persona: cuentas de puesto con historial de titulares (2026-12-07)

Pedido de la institución: por cuentas como `resp.nacional` o `aprob.upgi` pasan varias personas, y
lo ya emitido no puede cambiar cuando cambia el titular (auditoría). Hasta esta fecha los documentos
guardaban solo la cuenta y leían el nombre en el momento: editar el nombre de `resp.nacional`
reescribía todos los PDF anteriores.

- **`Persona`** (nombre + **CI**, único): quien firma. **`Usuario.personaId`** = titular vigente;
  `Usuario.nombre` es una COPIA de su nombre (la mantiene el service, para no unir en cada listado).
  El CI es obligatorio en el DTO (nullable en la BD solo por cuentas viejas y el super_admin del seed):
  es lo que reconoce que dos cuentas son de la misma persona.
- **`AsignacionUsuario`** = historial de titulares (persona, cargo, desde, hasta, motivo, quién lo
  asignó). Una sola vigente por cuenta (índice parcial `uq_asignacion_vigente_por_usuario`).
- **Cuentas de PUESTO** (`ROLES_DE_PUESTO`: responsable_almacen, aprobador, admin, super_admin)
  cambian de titular con **«Nueva persona»** al editar (ver abajo; antes un diálogo «Cambiar titular»): cierra la
  asignación, abre la nueva, contraseña a la inicial y **sube `tokenVersion`** (viaja como `tv` en
  los dos tokens y lo comparan los dos strategies) → la sesión de quien sale muere al instante. Los
  pedidos pendientes quedan en la cuenta y los atiende el nuevo. Solicitador y observador son
  **personales**: no cambian de titular, y una personal que ya figura en pedidos o ingresos no pasa a
  ser de puesto (`validarCambioDeCategoria`).
- **Editar nombre/CI CORRIGE a la persona** (en todas sus cuentas y en lo firmado): no es cambiar de
  persona. **El cambio de titular se hace desde «Editar»** (2026-12-08, pedido del usuario: dos modales no
  se entendían): en una cuenta de puesto el formulario trae el selector **Titular: «Mismo titular» |
  «Nueva persona»**. Mismo = nombre/CI corrigen (manda `corregirPersona: true`); Nueva = nombre/CI
  vacíos + Motivo, y el `PATCH` con `nuevoTitular` hace el cambio en la MISMA transacción
  (`abrirTitular`, compartido con `POST cambiar-titular`, que queda solo en la API). Sin
  `corregirPersona` ni `nuevoTitular`, la API rechaza cambiar nombre/CI de un titular con CI
  (`exigirCorreccionExplicita`, 409). Sin CI (las «APROBADOR X» del seed) se completan libres.
- **Inventario de entrega del cargo** (2026-12-16, Manual de Administración de Almacenes 5.7): el
  manual exige que, al cambiar de encargado de almacén, la entrega se haga bajo inventario físico
  supervisado por el Jefe de Unidad Administrativa. Solo aplica a `responsable_almacen` —el único
  rol de puesto con almacén, y por lo tanto con un Conteo Físico contra el cual verificar la
  entrega—, así que `abrirTitular` solo escribe estos dos campos cuando `datos.rol ===
  Rol.responsable_almacen`: `AsignacionUsuario.conteoFisicoEntregaId` (FK opcional a
  `ConteoFisico`, validado contra el MISMO almacén del usuario) y `.supervisadoPor` (texto libre).
  **Puramente INFORMATIVO** (mismo criterio que `LimiteStock`): no bloquea el cambio de titular si
  se deja vacío — exigirlo podría trabar un cambio urgente (renuncia, ausencia) sin inventario
  listo todavía. En el formulario («Nueva persona» de un `responsable_almacen`) se ofrece elegir un
  Conteo Físico de ESE almacén + el texto de quién supervisó, con un atajo que abre
  `/conteos-fisicos/nuevo?almacenId=` en pestaña nueva si todavía no existe uno. Visible en
  «Titulares» (`TitularesSheet`). Los otros tres roles de puesto (aprobador, admin, super_admin) no
  llevan estos campos: no hay almacén que entregar.
- **Los documentos apuntan a la ASIGNACIÓN de quien actuó** (`registradoPorAsignacionId`,
  `anuladoPorAsignacionId`, `entregadoPorAsignacionId`, `usuarioAsignacionId` del historial,
  `cerradoPorAsignacionId`), además de la cuenta. Se escribe con `asignacionVigente(tx, user.id)` y
  se lee con `FIRMA` + `conFirmantes()` (`common/firma/firma.ts`), que devuelve `xxxAsignacion` como
  `xxx` con la forma de siempre — el frontend no cambió. **Toda acción nueva que firme un documento
  tiene que guardar su asignación.** El solicitante y el responsable de recepción NO la llevan: son
  cuentas personales.
- **Nadie aprueba, rechaza ni entrega SU PROPIO pedido, comparando PERSONAS** (`exigirNoEsPropio`;
  `AuthenticatedUser.personaId` lo carga el strategy de la BD). Ese paso lo resuelve el
  **administrador** (`common/firma/autoaprobacion.ts`): la espera dice `rol: 'administrador'`,
  `mi-aprobador` devuelve al admin, la bandeja del aprobador/responsable excluye los propios y la ficha
  trae `propio`. La delegación de Unidades sigue siendo lo prolijo para unidades de una persona.
  Pendiente: el admin no tiene bandeja; se entera por la espera del listado.
- **«Sus pedidos los aprueba»** (`Usuario.aprobadorId`, 2026-12-08, pedido del usuario): excepción POR
  CUENTA de solicitador, por encima de la delegación de la unidad. Caso: Pedro es titular de
  `aprob.upgi` y pide en UPGI con `pedro.ferrano` → sus pedidos los aprueba la cuenta elegida
  (`aprob.dge`). null = el de su unidad (propio o delegado). Apunta a la CUENTA de puesto, así que
  un cambio de titular no la rompe. **Obligatorio** (formulario y `resolverAprobadorAsignado`) si
  el de la unidad es la misma persona (siempre) o si la unidad no tiene aprobador (al crear o al
  cambiar rol/unidad/el campo). El reverso lo frena `validarSinPedidosPropios`: no se hace aprobador
  de una unidad a quien pide en ella sin excepción (alta, titular nuevo, rol/unidad, reactivar). Un
  aprobador que otros tienen asignado no cambia de rol. Lo aplican `aprobadorDeSolicitante` y
  `filtroPedidosDeAprobador` (`common/scope/unidad-aprobadora.ts`): alcance y bandeja, aprobar/
  devolver, la espera y `mi-aprobador`. **La delegación de Unidades se conserva** (la usan las 45
  unidades hijas). La red del administrador queda para lo que esto no cubre.

## Organigrama con historia: versiones de unidad (2026-12-10)

El organigrama del INIAF cambia cada año (renombres, re-anidamientos, altas y bajas) y lo emitido
no puede cambiar con él. Se eligió **versionar por unidad** (no un organigrama entero por gestión,
que obligaría a duplicar las 54 unidades cada año y a re-asignar usuarios, aprobadores, delegaciones
y almacenes).

- **`UnidadVersion`** (`unidad_versiones`): cómo era la unidad entre `desde` y `hasta` (null = la
  vigente; una sola por unidad, índice parcial `uq_unidad_version_vigente`), con motivo y quién lo
  hizo (cuenta + asignación). Todo cambio de nombre, sigla, padre, estado o delegación abre
  una versión nueva (`abrirVersiones`, `common/unidad/version-unidad.ts`; no abre si la foto no
  cambió). Las cascadas (la baja) abren versión en cada descendiente con el motivo
  prefijado. **Toda escritura nueva sobre `unidades` tiene que llamarla**, también en los seeds.
- **Los documentos apuntan a la VERSIÓN**: `Egreso.unidadVersionId` (al crear y de nuevo al PRIMER
  envío, cuando nace el documento) e `Ingreso.unidadSolicitanteVersionId` (al crear y si se cambia la
  unidad; el portador de un traspaso la copia). Se leen con `UNIDAD_EMITIDA` +
  `conUnidadesEmitidas()`, que las devuelven como `unidad` / `unidadSolicitante` con la forma de
  siempre — el frontend no cambió. `unidadId` sigue mandando para alcance, bandeja y aprobación.
  Mismo patrón que las firmas (`FIRMA` + `conFirmantes`).
- **Motivo obligatorio** al cambiar nombre, sigla o «Depende de», y al dar de baja (`DELETE
  /unidades/:id` lleva `{ motivo }` en el body). Reactivar o cambiar la delegación no lo exigen. El
  formulario muestra el campo recién cuando el cambio lo pide (`cambiosDeOrganigrama`).
- **Baja solo con la unidad VACÍA** (`validarBajaVacia`, 409, las dos vías): sin pedidos sin cerrar
  ni usuarios activos en ella o sus dependientes, y sin unidades que deleguen en ella. Lista todo
  de una vez, con nombres.
- **«Historial»** en cada fila de Unidades (`HistorialUnidadSheet`, `GET /unidades/:id/versiones`):
  versiones con qué cambió respecto de la anterior; padre y aprobadora se nombran COMO ERAN.
- **Corregir un error de tipeo también crea versión**: los documentos ya emitidos conservan el
  texto mal escrito. No hay modo «corrección en el lugar» (se descartó por ahora).
- **Procedimiento ante un cambio de organigrama** (a mitad de gestión o al cierre, da igual): resolver los pedidos de las unidades que desaparecen
  → aplicar el MOF nuevo (renombrar = editar, mover = editar «Depende de», nuevas = crear, eliminadas
  = baja) con el motivo «MOF AAAA, RA Nº …» → mover a los usuarios de las eliminadas.
- **Organigrama a una fecha** (botón «Organigrama» de Unidades, `OrganigramaDialog`, lo ven también
  quienes solo leen): `GET /unidades/organigrama?fecha=AAAA-MM-DD` arma el árbol con las versiones
  ACTIVAS vigentes al cierre de ese día (hora de Bolivia; una fecha futura vale hoy). No guarda nada.
  PDF «ORGANIGRAMA DE UNIDADES AL …» (`organigrama-pdf.ts`, Carta vertical, una sola tabla con
  la jerarquía como sangría y en quién delegaba la aprobación). Aplanar y contar viven en
  `organigrama.ts`, compartido por la pantalla y el PDF. **El organigrama cambia en cualquier
  momento, no solo al cierre** (aclarado por el usuario el 2026-12-10): por eso los atajos del
  diálogo no son fechas fijas sino los días en que DE VERDAD cambió (`GET
  /unidades/organigrama/cambios`, versiones con autor agrupadas por día de Bolivia), cada uno con
  «Antes» (cierre del día anterior) y «Después». Un cambio rige desde que se registra: no hay
  fecha de efecto retroactiva, así que conviene cargarlo el día que rige la RA. Ojo: las versiones iniciales arrancan en el
  `createdAt` de cada unidad, así que antes de esa fecha el organigrama sale vacío.

## Reglas de unicidad de roles (Opción B: índices únicos parciales en PostgreSQL)

Prisma no soporta índices parciales (`WHERE`) en su DSL — se agregan a mano editando el SQL de la migración generada por `prisma migrate dev`, antes de aplicarla:

```sql
CREATE UNIQUE INDEX uq_aprobador_por_unidad
ON usuarios (unidad_id)
WHERE rol = 'aprobador' AND activo = true;

CREATE UNIQUE INDEX uq_responsable_por_almacen
ON usuarios (almacen_id)
WHERE rol = 'responsable_almacen' AND activo = true;

-- 2026-12-10
CREATE UNIQUE INDEX uq_autorizador_por_almacen
ON usuarios (almacen_id)
WHERE rol = 'autorizador_almacen' AND activo = true;
```

**OJO al tocar el enum `Rol`**: el predicado de estos índices castea al tipo (`rol = 'aprobador'::"Rol"`), así que cualquier migración que recree el enum tiene que **dropearlos antes y recrearlos después**; si no, el `ALTER COLUMN ... TYPE` falla con `operator does not exist: "Rol_new" = "Rol"`. Está resuelto así en `20260721180000_quita_rol_central`.

Complementar SIEMPRE con validación en el service (mensaje de error claro antes de que falle el índice: ej. "La unidad ya tiene un aprobador asignado"). `observador_almacen` NO lleva índice único — puede repetirse (varios observadores por almacén, varios almacenes por observador) vía la tabla `UsuarioAlmacenObservado`.

**`admin` y `super_admin` son unicidad SOLO de service, sin índice de BD** (no hay columna por la que particionar un índice parcial — es global, no "por unidad" ni "por almacén"). Viven como dos métodos privados en `UsuariosService`, con semántica distinta a propósito:
- `validarSuperAdminUnico`: único **sin importar el estado** — busca cualquier fila con ese rol, activa o no. Es lo que hace inofensivo que nadie pueda gestionar esa cuenta salvo otro super_admin: si se permitiera un segundo, uno inactivo dejaría al otro sin forma de reactivarlo.
- `validarAdminUnico` (2026-10-12, pedido del usuario — antes podía haber varios admin activos a la vez): único **solo mientras está ACTIVO**, mismo patrón que aprobador/responsable_almacen — un admin siempre puede ser gestionado por el super_admin, así que no hace falta la regla más estricta.

Los dos se llaman en los **tres** puntos de entrada que pueden dejar una cuenta activa con ese rol: `create`, `update` y `activar` (el toggle de reactivar, que tiene su propio endpoint y por eso es fácil de olvidar — ahí se coló el bug de `super_admin` del 2026-10-12, corregido en el mismo cambio).

## Regla de negocio crítica: el almacén de un Egreso

El almacén destino de un Egreso es **siempre el `almacen_id` del usuario Solicitador** (fijo, no se elige manualmente al crear el egreso).

## Máquina de estados del Egreso

```
BORRADOR (sin número)            DEVUELTO (con número) ──desiste──► DESISTIDO
   │ enviar (estampa número)        │ reenviar (CONSERVA número)
   ▼                                ▼
PENDIENTE_APROBADOR   (aprobador = jefe de la unidad del solicitante)
   │ aprueba — NO toca cantidades ─────► PENDIENTE_RESPONSABLE_ALMACEN
   │ rechaza ──────────────────────────► DEVUELTO
   ▼
PENDIENTE_RESPONSABLE_ALMACEN   (responsable del almacén del solicitante — último nivel)
   │ aprueba y entrega (AJUSTA la cantidad final)
   │    → descuenta el saldo de los lotes pedidos
   │    → genera movimiento de SALIDA en Kardex
   │ rechaza ──────────────────────────► DEVUELTO
   ▼
APROBADO (entregado)
```

**Almacenes con AUTORIZACIÓN (2026-12-10, pedido de la institución, opción A)**: en Oficina
Nacional, después del responsable autoriza el jefe de la Unidad Administrativa, ANTES de la
entrega. Es configurable por almacén con el interruptor **`Almacen.requiereAutorizacion`** («Requiere
autorización» en el formulario de Almacenes); false = el circuito de siempre. Quien autoriza tiene
**rol propio, `autorizador_almacen`**, calcado de `responsable_almacen`: unidad y almacén, cuenta de
puesto, **único ACTIVO por almacén** (índice `uq_autorizador_por_almacen` + service). Se descartó
usar una cuenta `aprobador` elegida en el almacén: obligaba a ser el aprobador de alguna unidad (y la
UAD delega en DAF) y mezclaba aprobar una unidad con autorizar un almacén. Que el circuito dependa del
interruptor y no de que exista la cuenta es a propósito: si el autorizador se da de baja, los pedidos
esperan (en rojo, como sin responsable) en vez de saltear el paso. Si el jefe además aprueba pedidos
de su unidad, usa dos cuentas (misma persona).
Con autorización: `PENDIENTE_APROBADOR → PENDIENTE_REVISION` (el responsable ajusta cantidades,
`POST /:id/revisar`, guarda `EgresoDetalle.cantidadAutorizada`, NO mueve stock) `→
PENDIENTE_AUTORIZACION` (`POST /:id/autorizar`, o devuelve) `→ PENDIENTE_RESPONSABLE_ALMACEN` (entrega,
con tope = lo revisado). **El autorizador NO cambia cantidades** (2026-12-10, pedido del usuario):
solo revisa que todo esté bien y autoriza o devuelve; las cantidades las fija SOLO el encargado.
Por eso en pantalla y en los mensajes `cantidadAutorizada` se llama **«Revisado»**, no «autorizado».
**El autorizador tiene DOS devoluciones** (2026-12-10, pedido del usuario): «Devolver al
solicitante» (= `rechazar`, a DEVUELTO, como cualquier nivel) y **«Devolver al encargado»**
(`POST /:id/devolver-revision`, motivo obligatorio): vuelve a PENDIENTE_REVISION sin pasar otra
vez por el aprobador, conserva lo revisado como punto de partida y la ficha le muestra al
encargado quién lo devolvió y por qué. Es la única excepción a «todo rechazo vuelve al
solicitante»: lo que se corrige es la revisión del almacén, no el pedido. El camino lo decide el almacén al APROBAR. El autorizador ve los pedidos de
su almacén (`almacenesPermitidos`), su bandeja son los que esperan su autorización y solo devuelve en
ese paso. No se apaga el interruptor con pedidos en revisión/autorización (409). Los estados del
circuito viven en UN lugar: **`ESTADOS_EN_CIRCUITO`** (`common/stock/reserva.ts`, y su espejo en
`egresos.types.ts`): reserva, cierre, baja de unidades y almacenes lo usan. La reserva sigue contando
lo SOLICITADO hasta la entrega. El PDF suma la casilla «Autorizado por». **El Inicio** suma la tarjeta «Pendientes de autorización» (revisión + autorización; al responsable, «Pendientes de revisión») solo si alguno de los almacenes que ve el usuario tiene el interruptor (`conAutorizacion` de `GET /egresos/resumen`): en los de 3 pasos sería un 0 eterno. Enlaza al filtro compuesto `?estado=autorizacion` de Egresos. Migraciones
`20261210200000_egresos_autorizacion` y `20261210200100_autorizador_unico` (el índice va aparte:
Postgres no deja usar un valor de enum en la transacción que lo agrega).

**`DEVUELTO` (2026-10-28, pedido del usuario)**: hasta esa fecha el rechazo volvía a `BORRADOR`, y
el sistema distinguía «nunca enviado» de «rechazado» mirando si tenía número, en media docena de
lugares. Son cosas distintas —el devuelto ya es un documento de la serie, no se descarta sino que se
desiste, y le importa también al almacén—, así que tienen estado propio. La regla del encargado no
cambió: vuelve al solicitante y reinicia desde el aprobador. En pantalla se llama **«Devuelto»**
(elegido por el usuario; se descartó «Rechazado», que se lee como trámite cerrado) y la ficha
muestra quién lo devolvió y el motivo. Los dos estados en manos del solicitante son
`ESTADOS_CON_RELOJ` (backend) / `ESTADOS_DEL_SOLICITANTE` (frontend): ahí se edita y corre la
reserva. **El historial viejo no se reescribió**: los rechazos anteriores quedaron como
`… → BORRADOR`, y `esRechazo()` los narra igual que los nuevos. La migración va en DOS carpetas
(`…_egresos_estado_devuelto` y `…_devuelto_relleno`) porque Postgres no deja usar un valor de enum en
la misma transacción que lo agrega.

**Quién ajusta cantidades** (confirmado con el encargado el 2026-07-29): SOLO el `responsable_almacen` al entregar, y el `solicitador` cuando corrige un pedido rechazado. El `aprobador` **solo aprueba o rechaza**.

**Regla clave**: un rechazo en CUALQUIER nivel (aprobador o responsable_almacen) regresa el Egreso al solicitador (estado `DEVUELTO`; hasta el 2026-10-28, `BORRADOR`), nunca al nivel anterior. El solicitador corrige y reenvía desde el inicio.

**Sin cancelación ni saltos ni suplencia**: enviado el pedido, el solicitador no puede anularlo; ningún egreso saltea niveles; y si el aprobador o el responsable están ausentes, **los pedidos esperan** (no hay reemplazo).

**Cambio 2026-07-21**: el circuito era de 3 niveles y terminaba en un `central` por almacén. Se eliminó ese rol: ahora el `responsable_almacen` es quien ejecuta la salida. **Queda pendiente redefinir el control de stock** (ver sección siguiente): la reserva progresiva existía porque había dos pasos entre la aprobación y la salida física, y ahora ese hueco desapareció.

## Control de stock — REDEFINIDO el 2026-07-21 (por LOTE)

> ⚠️ El modelo que se describía antes acá (`StockAlmacen` con `stock_fisico` /
> `stock_reservado`, un saldo agregado por ítem y almacén) **quedó sin efecto**.
> Se relevó el sistema anterior del INIAF y se confirmó con el encargado otro
> modelo. Detalle completo en `docs/decisiones-ingresos.md` y
> `docs/analisis-sistema-anterior.md`.

**El stock se lleva por LOTE**: cada línea de ingreso conserva su cantidad, su
precio unitario y su saldo. El stock de un ítem no es un número, es la suma de
los saldos de sus lotes. Cada salida se descuenta de lotes concretos y se
valoriza al precio de ese lote (así el kardex da el costo real, no un promedio).

**Y se separa por FUENTE DE FINANCIAMIENTO** (Recursos Específicos, Banco
Mundial, COSUDE, DANIDA, programas TGN…): el mismo ítem comprado con dos fuentes
son dos saldos distintos, porque cada financiador exige rendición de su plata.
Es un CRUD propio; una sola fuente por ingreso (va en la cabecera).

Por qué así: es como opera el INIAF hoy. Datos verificados sobre 11 gestiones —
el 41% de los ítems se compró a más de un precio en la misma gestión y el 35%
con más de una fuente.

Aprendizaje del sistema anterior: su campo de saldo por lote (`SALDOCANTIDAD`)
está desincronizado en el **59%** de los lotes y tiene saldos negativos, porque
se actualizaba fuera de transacción. Acá el saldo del lote se modifica **dentro
de la transacción** que lo mueve, y toda la historia queda en la tabla de
movimientos para poder recalcularlo.

**Resuelto el 2026-07-29** (respuestas del encargado, ver
`docs/decisiones-egresos.md`):

- **El lote y la fuente los elige el SOLICITANTE**: la línea de egreso apunta a
  un lote concreto desde que se crea, no a un ítem. (Se descartó la propuesta de
  que el almacén resolviera el lote al entregar.)
- **El pedido RESERVA desde que se registra.** La reserva **no es una columna**:
  `disponible = saldoCantidad − reservado`, donde `reservado` se **deriva** de
  las líneas de egreso en estados pendientes. Es la lección de `SALDOCANTIDAD`
  del sistema anterior, desincronizado en el 59% de los lotes por mantenerse a
  mano. Efecto lateral bueno: **el rechazo libera solo**, sin proceso de limpieza.
- El selector de lotes **solo ofrece los que tienen disponible > 0**, y la
  reserva se toma **dentro de la transacción** que graba el pedido (bloqueo de
  fila sobre el lote). Ahí estaban las dos causas reales de los saldos negativos
  del sistema anterior — no en quién elige el lote.

## Anulación / reversión

Un Egreso `APROBADO` se puede anular:
- Marca lógica `ANULADO` (nunca se borra el registro).
- Revierte stock: `stock_fisico += cantidad_final`.
- Genera movimiento de reversión en el Kardex.
- Registra en `EgresoHistorial` quién anuló, cuándo y el motivo.

## Autenticación — sin registro público

**No existe pantalla de registro (`/register`).** Los usuarios se crean exclusivamente desde el módulo `usuarios` (solo el `super_admin`), con username/password asignados ahí. El frontend solo tiene pantalla de **login** — no hay flujo de auto-registro, recuperación de cuenta por "crear cuenta nueva", ni endpoint público de `POST /auth/register`. La creación de usuarios es siempre una acción administrativa autenticada (`POST /usuarios`, protegido por rol), nunca un endpoint público.

## Imágenes (subida de archivos)

**Solo el ÍTEM lleva foto** (la de catálogo, `Item.imagenUrl` → `uploads/items/`). Hubo también una
foto por lote y se eliminó — ver "Foto por lote: ELIMINADA" más abajo. Aparte están los logos
institucionales (`uploads/logos/`), que tienen su propia sección.

Cada `Item` puede tener **UNA imagen referencial** (foto de catálogo). Decisiones tomadas (confirmadas con el usuario):

- **Cardinalidad**: 1 imagen por ítem (campo `imagenUrl String?` en `Item`, NO tabla `ItemImagen`). Si en el futuro se necesitan varias, migrar a tabla 1-a-N es barato; no se sobre-construye ahora.
- **Almacenamiento**: **filesystem**, NO en la DB. El binario vive en `backend/uploads/items/` (en `.gitignore`); la DB guarda solo la ruta pública relativa (ej. `/uploads/items/3-8eeae5d8.webp`). El nombre lleva un sufijo aleatorio (`{itemId}-{uuid8}.webp`) para que la URL no sea adivinable.
- **Procesamiento**: la imagen subida NUNCA toca disco cruda. Se re-procesa con **`sharp`** (redimensiona a máx. `1024px` lado mayor sin ampliar + convierte a **WebP** calidad 80) y recién el resultado se escribe. Límites: máx. 5 MB de entrada, MIME permitidos `image/jpeg|png|webp`.
- **Servido**: **estáticas públicas** bajo `/uploads` vía `app.useStaticAssets` en `main.ts`. Quedan **FUERA** del prefijo global de la API y del `JwtAuthGuard` global — decisión deliberada para poder usarlas con `<img src>` directo. Trade-off aceptado: son adivinables solo por fuerza bruta (mitigado por el sufijo aleatorio); son fotos referenciales no sensibles.
- **Endpoints** (solo `super_admin`/`admin`): `POST /items/:id/imagen` (campo multipart `imagen`; reemplaza y borra la anterior del disco) y `DELETE /items/:id/imagen` (limpia archivo + pone `imagenUrl=null`). El CRUD normal (`PATCH`) NO toca la imagen.
- **Config central**: constantes y opciones de Multer en `src/common/uploads/uploads.config.ts` (compartidas entre los services de items y logos y `main.ts`). El **pipeline** (sharp → WebP para el ítem, → PNG para los logos; escritura y borrado best-effort) vive en `src/common/uploads/imagenes.ts`.
- **Frontend**: `ImageField` (subida con preview) YA construido y cableado en `ItemFormDialog` — ver las notas de `items` más abajo (no es un campo de react-hook-form como el resto de los `*Field`).
- **Despliegue — resuelto (2026-10-07)**: `docker-compose.prod.yml` monta `uploads/` como **volumen** nombrado (`uploads_data:/app/uploads`) para que las imágenes sobrevivan a reconstrucciones del contenedor. Cubre todas las subcarpetas con un solo volumen en la raíz.

### Foto por lote: ELIMINADA (2026-10-20)

Existió desde el 2026-08-07: cada línea de ingreso podía llevar su propia foto (`IngresoDetalle.imagenUrl`,
en `uploads/lotes/`), y donde se elegía material valía `lote.imagenUrl ?? item.imagenUrl`. **La
institución decidió que solo el ÍTEM lleva foto**, así que se quitó entera: el campo del formulario de
ingreso (al crear y al editar), los endpoints `/ingresos/:id/detalles/:detalleId/imagen` y la columna
(migración `20261020220000_ingreso_detalle_sin_imagen`). Egresos y stock muestran siempre la foto del
ítem. **No volver a agregarla** sin consultarlo: lo que distingue dos lotes del mismo ítem es la
`observacion` (la marca, el color), que se sigue mostrando en todos lados.

### Logos institucionales (`/logos`) — 2026-10-20

Pantalla de Administración para **reemplazar los logos sin tocar código**: el cambio rige en el login,
el menú lateral y el membrete de los 7 PDF y los 5 Excel. Solo `super_admin` (permiso `logosEscribir`,
mismo criterio que los catálogos estructurales: sale impreso en todos los documentos).

- **Tres casilleros fijos** (enum `LogoClave`): `INIAF` (fondo claro: UI en modo claro y TODOS los
  documentos, porque el papel es blanco), `INIAF_OSCURO` (UI en modo oscuro) y `MINISTERIO` (solo
  documentos).
- **Con HISTORIAL** (pedido del usuario el mismo día): cada logo subido es una fila de
  **`logo_versiones`** (con quién y cuándo lo subió), y **`logos_institucionales`** solo dice qué
  versión RIGE en cada casillero (`version_id`, más quién la puso vigente). Reemplazar **no borra**
  el anterior: queda en el historial y se puede volver a usar (`POST /logos/versiones/:id/usar`).
  Lo único que borra un archivo del disco es eliminar una versión a mano
  (`DELETE /logos/versiones/:id`), y **nunca la vigente** (409) — dejaría el casillero apuntando a
  nada. Que la versión vigente sea de la misma clave lo controla el service: la BD no puede expresar
  esa restricción entre tablas.
- **Sin fila vigente = el ORIGINAL** de `public/iniaf/` (`LOGOS_ORIGINALES` en `lib/logos.ts`). Por
  eso «Restaurar original» es borrar la fila de `logos_institucionales` (**el historial queda
  entero**), y si la API no responde todo sigue mostrando los logos de siempre. Un PDF cuyo logo
  subido no se pueda leer cae también en el original: un documento oficial sin logo es peor que con
  el anterior.
- La migración del historial (`20261020200000_logos_historial`) es **a mano**: pasa los logos que ya
  estaban reemplazados a su primera versión antes de volver obligatoria `version_id`.
- **Se guardan en PNG, no en WebP** como las fotos (`guardarLogo` en `common/uploads/imagenes.ts`,
  máx. 800 px, en `uploads/logos/`): pdfmake y ExcelJS no leen WebP, y PNG conserva la transparencia.
- **`GET /logos` es PÚBLICO**: el login dibuja el logo antes de que haya sesión. `GET /logos/historial`
  no: solo `super_admin`.
- **`lib/logos.ts` y no el feature** concentra la consulta (`logosQueryOptions`) porque la consumen
  el login, el menú y `lib/pdf.ts` (este fuera de React, vía `queryClient.fetchQuery`): comparten la
  misma caché y la mutación escribe la respuesta directo en ella. A los demás usuarios el logo nuevo
  les llega solo en ≤5 min (`staleTime`). El login y el menú esperan a `listo` para no mostrar el
  original un instante y saltar al reemplazado.
- **En los documentos cada logo va en una CAJA fija** — `columnaLogo()` en `lib/pdf.ts` (`fit` de
  pdfmake con ancho de columna fijo) y `encajar()` en `lib/excel.ts` (ExcelJS estira la imagen a lo
  que diga `ext`, así que la proporción se mide del archivo). Las cajas son las que ocupaban los
  logos originales: un reemplazo con otra proporción se encaja adentro sin correr el título ni hacer
  crecer el membrete encima de la tabla (`ALTO_MEMBRETE` sigue valiendo).

## Roadmap de construcción actual

Fase en curso: construir todo lo que NO depende de las reglas de Ingreso/Egreso aún pendientes de validar con el encargado de almacenes (ver sección de pendientes más abajo). Orden sugerido:

```
1. Setup del monorepo + docker-compose (Postgres) — YA HECHO (cascarón del proyecto ya existe)
2. schema.prisma (Unidad, Almacen, Usuario, UsuarioAlmacenObservado, Partida, Item) + migración + seed de partidas
3. auth (JWT + guards) — solo login, sin registro público
4. usuarios (CRUD + validaciones de unicidad por rol: aprobador único por unidad, responsable_almacen único por almacén)
5. unidades (CRUD simple)
6. almacenes (CRUD simple)
7. partidas (solo lectura del árbol jerárquico + activar/desactivar; NO se crean partidas a mano, vienen del seed)
8. items (CRUD + generación automática de código {partida.codigo}-{correlativo})
9. proveedores (CRUD simple) — YA HECHO
```

Con el paso 9 termina todo el backend que NO depende de reglas pendientes.

**Integración del frontend — infraestructura de auth YA HECHA**:
- `src/lib/token-storage.ts`: tokens en `localStorage`, fuera de React (los lee el interceptor).
- `src/lib/api.ts`: instancia de axios + `Authorization` automático + **refresh en 401 con
  single-flight** (varias peticiones que fallan a la vez comparten una sola llamada a
  `/auth/refresh`). Expone `getApiErrorMessage()` (normaliza el `message` string|array de NestJS)
  y `setSesionExpiradaHandler()` (el interceptor avisa al AuthProvider cuando la sesión murió).
- `src/lib/query-client.ts`: `QueryClient` que NO reintenta errores 4xx.
- `src/features/auth/`: `AuthProvider` (rehidrata la sesión con `GET /auth/me` al montar),
  hook `useAuth`, `useLogin`, tipos espejo del backend (`Rol`, `AuthUser`) y `auth-storage.ts`.
- `src/routes/ProtectedRoute.tsx`: `ProtectedRoute` (privadas, recuerda el `from`) y
  `PublicOnlyRoute` (el login no se ve con sesión abierta). Los dos miran solo la SESIÓN.
- `src/routes/RutaConPermiso.tsx`: acota una ruta a un `Permiso` (2026-08-07). **Cada ruta lleva el
  mismo permiso con el que `NavMain` decide mostrar su ítem** — si agregás una pantalla, va en los dos
  lados. Hasta esa fecha las rutas solo pedían sesión, así que tipear `/kardex` o `/usuarios` con
  cualquier cuenta abría la pantalla entera y todas sus consultas fallaban con 403. **No es una
  barrera** (esa es el backend): es para que una URL a mano, un favorito viejo o un enlace pegado en un
  chat no terminen en una pantalla rota. Muestra un aviso en vez de redirigir en silencio — mandar al
  inicio sin decir nada se lee como que el enlace está roto.
  Dos rutas usan un permiso **distinto al de su listado**, porque abrirlas es otra acción:
  `ingresos/nuevo` va con `ingresosEscribir` y `egresos/nuevo` con `egresosCrear`.
- **Direcciones inexistentes y errores** (2026-12-10): con sesión, una dirección que no existe
  cae en `routes/PaginaNoEncontrada.tsx` (ruta `*` dentro del layout, con el menú a la vista;
  sin sesión, `ProtectedRoute` manda antes al login). Y la raíz del router lleva
  `errorElement: <ErrorDeRuta />` (`routes/ErrorDeRuta.tsx`): pantalla completa «Página no
  encontrada» o «Algo salió mal» en vez de la de desarrollo de React Router, en inglés. No usa
  la sesión ni el layout (pueden ser lo que falló) y sus botones recargan.

**`GET /auth/me` devuelve el PERFIL, no el token** (cambio del 2026-07-30): va a la BD y agrega
`nombre`, `cargo`, y `unidad`/`almacen` con sus nombres — el token solo lleva ids, y el nombre de
una unidad puede cambiar sin que nadie vuelva a loguearse. `POST /auth/login` devuelve **la misma
forma** (los dos llaman a `AuthService.perfil`). Con eso una pantalla puede mostrar de quién es el
documento antes de que el documento exista: es lo que usa el formulario de egreso para mostrar
solicitante, unidad y almacén al crear. El cache de `localStorage` (`auth-storage.ts`) ya no es
indispensable y quedó solo para pintar la barra lateral sin parpadeo mientras `/auth/me` viaja: al
rehidratar se pisa el objeto ENTERO con la respuesta del servidor.

**La sesión se cierra a los 30 minutos sin actividad** (2026-11-05, pedido del usuario).
`lib/inactividad.ts` guarda la última actividad en localStorage (compartida entre pestañas, y
sobrevive a cerrar el navegador) y `CierreInactividad` —montado en `DashboardLayout`— la renueva con
mouse/teclado/scroll (como mucho cada 15 s), avisa un minuto antes con «¿Seguís ahí?» y cierra al
llegar a cero. Tres detalles: la actividad se marca en el **login**, NO en `setTokens`, porque el
refresh automático también llama a esa función y un refetch en segundo plano no es actividad · una
pestaña restaurada después del límite la cierra `AuthProvider` al rehidratar, sin llegar a mostrar
el sistema · si otra pestaña cerró la sesión, esta lo detecta porque ya no hay token. **Es una regla
del frontend**: el refresh token sigue valiendo 7 días. Para probarla sin esperar, en la consola:
`localStorage.setItem("almacenes.ultimaActividad", Date.now() - 29 * 60 * 1000)`.

**Cada usuario cambia su PROPIA contraseña** (`POST /auth/cambiar-clave`, 2026-10-29): «Cambiar
contraseña» en el menú de usuario abre `CambiarClaveDialog` (actual + nueva + repetir). Antes solo
el super_admin podía, editando al usuario, y terminaba sabiendo la clave de todos. **La actual mal
responde 400, NUNCA 401**: el interceptor de `lib/api.ts` toma un 401 como sesión vencida, intenta
el refresh y si no alcanza cierra la sesión — un error de tipeo sacaría al usuario del sistema. La
nueva sigue la regla de `CreateUsuarioDto` (mínimo 6) y tiene que ser distinta de la actual. **No
cierra las otras sesiones abiertas**: los refresh tokens no tienen estado y valen hasta vencer (7
días); si eso llegara a importar, haría falta guardar la fecha del cambio y rechazar tokens
emitidos antes.

**Piezas compartidas ya construidas** (reutilizarlas en cada CRUD nuevo, no reinventarlas):
- `features/auth/lib/permisos.ts`: mapa `PERMISOS` que **espeja los `@Roles(...)` de cada
  controlador** + helper `tienePermiso(user, permiso)`. La UI solo OCULTA; quien autoriza es el
  backend. Si cambia un `@Roles` allá, hay que actualizar este archivo.

  **Los REPORTES son de `super_admin`, `admin`, `responsable_almacen` y `observador_almacen`**
  (permiso `reportes`, 2026-08-07) — los cuatro «Registro de ingresos», «Registro de egresos», los dos
  «Estado de almacenes» y el de kardex. Es **más acotado que ver las pantallas de las que salen**: el
  `solicitador` y el `aprobador` consultan stock y sus egresos porque lo necesitan para armar y firmar
  un pedido, pero emitir el registro del almacén no es parte de su trabajo. Ingresos y kardex ya venían
  así por los `@Roles` de su controlador; **egresos y stock necesitaron un `@Roles` propio en el método
  `reporte`**, porque el de la clase es más ancho. Acá sí hay endpoint que proteger, a diferencia de
  `egresosImprimir`.

  **No confundir con los PDF de un DOCUMENTO**, que son otra cosa y siguen sus propias reglas: la *nota
  de ingreso* se arma con `GET /ingresos/:id` (ya limitado a esos cuatro roles) y la *solicitud de
  materiales* con `egresosImprimir`, que es **más estricto todavía** —`super_admin`, `admin` y
  `responsable_almacen`, sin el observador— porque el documento oficial lo emite el almacén.
- `components/data/NumeroDocumento.tsx`: el número de un ingreso o egreso en las TABLAS —correlativo
  en negrita y **la gestión en curso escondida**, porque sería el mismo año en todas las filas. El
  formato (`003-2026`, con guion) sale de `numeroDocumento()` en `lib/formato.ts`; el detalle y el
  porqué están en «El número de documento también sale de ahí», más abajo.
- `components/data/DataPagination.tsx`: pie de paginación de los listados (no usa
  `ui/pagination` de shadcn porque ese renderiza `<a href>` y la página es estado local). Trae
  selector de **filas por página** (10/20/30/50) y **números de página con elipsis** (siempre
  primera + última + ventana alrededor de la actual). El estado (página + tamaño) lo maneja el
  hook `hooks/use-pagination.ts`, compartido por los 5 listados: cambiar el tamaño o cualquier
  filtro reinicia a la página 1 (`resetPage`), porque los índices anteriores dejan de valer. El
  tamaño inicial es **`PAGE_SIZE` de `lib/types.ts` (10)**. El backend sigue con `pageSize=20`
  por defecto para quien consuma la API directo; el frontend siempre lo manda explícito.
- **Los listados se envuelven SIEMPRE en `rounded-md border bg-card shadow-sm`** y la fila de
  encabezados lleva `bg-muted`, que ya viene puesto en `ui/table.tsx` (2026-08-03). Vale para
  cualquier superficie de contenido, no solo las tablas: el formulario de ingreso usa el mismo
  envoltorio. Dos cosas que se olvidan al copiar el patrón: el contenedor de `Table` lleva `rounded-[inherit]`
  para que el fondo del encabezado no asome en escuadra por encima de las esquinas redondeadas,
  y una tabla **anidada** (la de lotes en `StockPage`, dentro de una fila ya tintada) pisa el
  fondo con `bg-transparent` — dos superficies encima se enturbian.
- `hooks/use-debounced-value.ts`: para los buscadores (no una petición por tecla).
- `components/ui/sonner.tsx` + `<Toaster>` en `main.tsx` para feedback de mutaciones. Va
  **`position="top-center"`** (2026-08-03, pedido del usuario): el sistema se usa en pantallas
  anchas y arriba a la derecha el aviso caía lejos de donde estaba la vista. OJO: el
  generador de shadcn lo trae importando `useTheme` de `next-themes`; se reconectó al
  `ThemeProvider` propio y se desinstaló `next-themes`. Si se regenera, revisar ese import.
- **Tema claro/oscuro**: `components/theme-provider.tsx` (propio, tres estados —
  `dark`/`light`/`system`— persistidos en `localStorage` bajo la clave `theme`) y
  `components/ThemeToggle.tsx`, el **switch** de la cabecera, al lado del `UserMenu`. El
  **default es `dark`** y se pasa explícito en `main.tsx`; solo rige para quien nunca eligió.
  Cuatro detalles que cuestan descubrir:
  - El tema se aplica **dos veces**: un script inline en `index.html` pone la clase en el
    `<html>` **antes del primer pintado**, y recién después el provider toma el control en su
    efecto. Sin el script la app pintaba en blanco y saltaba a oscuro en cada carga. Si cambiás
    la clave de storage o el default, **hay que tocar los dos lados**.
  - El provider expone **`resolvedTheme`** (`theme`, o el del sistema si vale `"system"`), que es
    lo que el switch necesita para saber si va prendido. Lo sigue **`useSyncExternalStore`** sobre
    el `matchMedia` y NO un `useState` + efecto: el lint del repo rechaza `setState` dentro de
    `useEffect`, y así el valor ya está en el primer render. Ese hook reemplazó al listener que el
    efecto montaba aparte — ahora la suscripción al modo del sistema está en un solo lugar.
  - La lógica de alternar vive en `toggleTheme` del provider, compartida con el atajo de teclado
    «d». Duplicarla es olvidarse del caso `system`, que salta al CONTRARIO del que rige. Alternar
    **saca** el tema de `"system"`: elegir a mano es decir que no se siga al SO.
  - El switch está armado **sobre el primitivo de Radix directamente** (del paquete unificado
    `radix-ui`, que ya es dependencia), no sobre un `ui/switch.tsx`: de un wrapper genérico habría
    que pisar tamaño, colores de los dos estados, pulgar y recorrido —todo salvo el cableado— y
    además necesita meterle hijos al riel. **Emite `data-state="checked"`, no el `data-checked` de
    `checkbox`/`radio-group`** de este mismo repo: es cosa de `@radix-ui/react-switch`, así que
    copiarle las clases al checkbox deja un switch que no reacciona al prenderse.
  - **Forma**: píldora de 52×28 con el sol y la luna dibujados SIEMPRE dentro del riel (izquierda y
    derecha) y el pulgar tapando al del modo que no rige — o sea que el mismo movimiento descubre
    uno y cubre el otro, sin lógica de mostrar/esconder. Prendido = oscuro = pulgar a la
    **izquierda**: el sentido lo da el ícono que queda a la vista, no de qué lado cae el pulgar.
  - **El riel va `bg-primary`**, el verde institucional, en los dos modos (2026-08-07). Fue
    `bg-foreground` —el inverso de la página— hasta esa fecha: resolvía lo mismo (que el switch se
    note) pero dejaba una píldora negra en modo claro que se leía como algo apagado y ajeno a la
    paleta. Los íconos van de `primary-foreground`, el par del riel. Lo que NO hay que hacer es
    pintarlo del color del MODO —negro en oscuro, como la referencia original—: ahí se confunde con
    el fondo de la cabecera y no se ve, que era el problema del switch más viejo.

**Sidebar oscuro en los DOS temas** (2026-11-03, pedido del usuario): en modo claro el sidebar
era casi del mismo gris que la página y no resaltaba. Ahora los tokens `--sidebar-*` de `:root`
(`index.css`) son el gris pizarra del modo oscuro, con texto blanco, y el ítem seleccionado sigue
en el verde INIAF. Por eso `AppSidebar` muestra **siempre** el logo `INIAF_OSCURO` (letras
blancas). Se probaron y descartaron: tinte menta + más contraste general, verde institucional con
el seleccionado en blanco, y verde bosque oscuro.

**Menú lateral con grupos desplegables** (`NavMain`, 2026-12-15, pedido del usuario: admin y super_admin tenían 20 opciones). Diseño del bloque «sidebar» de shadcn (ui.shadcn.com/blocks): una sola lista; cada grupo (en este orden: Administración, Movimientos, Catálogos, Consultas) es una opción con ícono y flecha, y sus pantallas cuelgan debajo, sin ícono, con la línea vertical (`SidebarMenuSub`). El título del grupo va en MAYÚSCULAS chicas y en VERDE (el tono del primario, aclarado con `oklch(from var(--primary) 0.74 0.15 h)`: el `--primary` tal cual es más oscuro que el sidebar y no se leía) (es una sección, no una pantalla) y las opciones en texto normal: con los dos del mismo color se confundían. Los roles operativos arrancan con todo DESPLEGADO; **admin y super_admin arrancan con solo Administración y Movimientos abiertos** (`PLEGADOS_INICIALES`, rige mientras la cuenta no haya plegado/desplegado nada). Cualquiera puede plegar. Se guardan los PLEGADOS en localStorage **por cuenta** (`almacenes.menuPlegado.<id>`): en una PC compartida, lo que plegó el admin no le esconde el menú al solicitante que entra después. Plegado, la opción del grupo se marca si estás en una de sus pantallas y lleva la pastilla de egresos pendientes. Las subopciones son un `Link` propio y NO `SidebarMenuSubButton`: ese emite `data-active="false"` y la variante `data-active:` de Tailwind mira solo que el atributo exista, así que marcaba todas.

**Barra de scroll fina en todo el sistema** (`scrollbar-fino` de `index.css`, 2026-12-10, pedido del usuario): la del menú lateral se extendió a los diálogos (va en la base de `ui/dialog.tsx`), las listas de combos y selectores, los paneles de historial y las listas internas de formularios. El color sale de `--scrollbar-color` (por defecto el texto del tema); el sidebar lo pisa con `--sidebar-foreground`. **Toda zona nueva con `overflow-y-auto` lleva `scrollbar-fino`.** **Todo modal tiene tope de alto y scroll propio** desde la base (`ui/dialog.tsx` y `ui/alert-dialog.tsx`: `max-h-[calc(100svh-2rem)] overflow-y-auto`): en pantallas bajas el de Unidades quedaba cortado sin llegar a «Guardar». Una lista con scroll DENTRO de un modal lleva **`relative`**: los checkbox de Radix tienen un input oculto con posición absoluta que, si no, se escapa de la lista y estira el modal (pasó en Almacenes).

**Sidebar: sombras de scroll** (`components/ui/sidebar.tsx`, `SidebarContent`, 2026-09-29). En
pantallas chicas el menú (`AppSidebar` → `NavMain`) no entra entero y hay que scrollearlo, pero la
barra de scroll nativa no siempre se ve —en mobile aparece solo mientras se toca, y en Mac con
"mostrar barras: al hacer scroll" pasa lo mismo en desktop— así que el menú cortado a la mitad se
leía como que ahí terminaba, no como que había más abajo. Se agregaron dos sombras (gradiente
`from-sidebar to-transparent`, 16px, `pointer-events-none`) pegadas arriba y abajo del contenedor
scrolleable, que se muestran u ocultan según si de verdad queda algo para scrollear de ese lado
(`sombra.arriba` / `sombra.abajo`, derivados de `scrollTop`/`scrollHeight`/`clientHeight`). La
clase `no-scrollbar` que traía el componente de shadcn **se sacó**: no tenía ningún plugin de
Tailwind que la definiera, así que no hacía nada —ocultar la sombra hubiera sido peor, porque es
justo el indicio que faltaba.

La medición inicial va en un **callback ref**, no en un `useEffect`: el lint del repo rechaza
`setState` ahí (ver la nota del switch más arriba). El callback ref también engancha el
`resize` de la ventana (con su limpieza al desmontar, soportado desde React 19) para el caso de
rotar el celular, y el scroll normal se seguía con el `onScroll` de React. Verificado en
Chromium headless (Playwright) a 375×667: las dos sombras alternan opacidad 0/1 correctamente en
los extremos del scroll y el degradé es real (confirmado píxel a píxel, no solo por CSS de papel).

**Módulo `unidades` — YA HECHO** (plantilla a copiar para el resto): `unidades.types.ts`,
`unidades.schema.ts` (zod espejo del DTO), `unidades.api.ts`, `useUnidades.ts` (queries +
mutations con toast e invalidación), `UnidadFormDialog.tsx` (crear/editar en un solo diálogo),
`UnidadesPage.tsx` (buscador + filtro de estado + tabla + baja lógica con confirmación).
Detalle de permisos: unidades es uno de los tres módulos donde `admin` **lee pero no escribe**
(los otros son `almacenes` y `partidas`), así que la página oculta el botón "Nueva unidad" y la
columna de acciones para ese rol — `AlmacenesPage` hace lo mismo con `almacenesEscribir`.

**Módulos de frontend ya hechos**: `unidades`, `almacenes`, `usuarios`, `partidas`, `items`,
`proveedores`, `fuentes-financiamiento`, `ingresos`, `stock`, `kardex`, `egresos`.

Notas propias de `ingresos` (el más complejo; usa subcarpetas `components/`, `hooks/`, `pages/`):
- Son **páginas con ruta**, no diálogo: `/ingresos` (listado), `/ingresos/nuevo` y `/ingresos/:id`
  (mismo `IngresoFormPage` para crear/editar/ver). **Ya no hay borrador**: `/ingresos/nuevo` registra
  el ingreso definitivo de una (botón *Registrar ingreso*). Un ingreso **CONFIRMADO** se abre con la
  **cabecera documental editable** (factura, respaldos, proveedor, solicitante, unidad — botón
  *Guardar cambios*) pero las líneas, el almacén y la fuente quedan **fijos** (la fecha de remisión **sí** se edita desde el 2026-10-30: no gobierna nada)
  (tocan stock/correlativo); para corregir eso se **anula** y se registra de nuevo. La **fecha de
  ingreso** aparece solo al editar (al crear la pone el backend) y está deshabilitada salvo para
  `super_admin` — lo decide `puedeCorregirFecha`, y `aPayloadEdicion(v, { incluirFecha })` es lo que
  evita que el campo viaje para los demás roles y el backend responda 403. Un **ANULADO** se
  ve en solo lectura. La partición editable/fijo la controlan `bloqueoCabecera` (solo se bloquea si
  está anulado) y `bloqueoStock` (se bloquea apenas deja de ser nuevo) en `IngresoFormPage`.
- **Impresión**: el botón *Imprimir* del ingreso genera un **PDF de verdad con `pdfmake`** y lo abre en
  una pestaña con el visor del navegador (miniaturas, zoom, descargar, imprimir), igual que el sistema
  anterior — que lo armaba en el servidor con PHP. Todo vive en
  `features/ingresos/lib/nota-ingreso-pdf.ts`. Por qué así y no de otras formas: en el navegador evita
  meterle un Chrome headless al backend on-premise, y sale **vectorial** (texto seleccionable, nítido a
  cualquier zoom), no una captura como daría html2canvas. Detalles que cuestan descubrir:
  - `pdfmake` es **CommonJS**: la instancia llega en `.default` del `import()` dinámico. Usar los
    nombres sueltos del namespace NO funciona — sus métodos vienen del prototipo y el interop no los
    expone (`addFontContainer is not a function`).
  - Fuente **Helvetica** (`pdfmake/build/standard-fonts/Helvetica`), una de las 14 que todo lector de
    PDF ya trae: 300 KB en vez de los 854 KB del vfs de Roboto, y no se embebe en cada archivo.
    `@types/pdfmake` no declara ese módulo; la declaración está en `src/pdfmake.d.ts`.
  - Las medidas van en **puntos** (1 in = 72 pt): hoja Carta 612x792, márgenes de 34 pt (12 mm), y los
    anchos de tabla suman **544**, que es el ancho útil.
  - Los logos se embeben en CADA PDF, por eso `public/iniaf/logo-*.png` están generados al tamaño que
    ocupan en la hoja a 300 dpi y no más (el PDF pasó de 268 KB a 88 KB al ajustarlos).
  - `import()` dinámico de pdfmake y `window.open("", "_blank")` **sincrónico** en el clic: si la
    pestaña se abriera después de generar, el navegador la bloquearía como emergente. Si aun así la
    bloquea, se descarga el archivo.
  Todo ingreso ya tiene número (se estampa al crear), así que **siempre se puede imprimir**. El monto
  en letras sale de `lib/numero-literal.ts` (compartido, lo va a reusar el egreso). El detalle imprime
  `DESCRIPCIÓN (observación de la línea)`. El pie de firmas replica el del sistema anterior: un
  recuadro **OBSERVACIÓN** (se llamaba «ANTECEDENTES» como en el sistema anterior; renombrado el 2026-10-30 por pedido del usuario, porque es el campo Observación del formulario), espacio en blanco y los cargos *Encargado Almacén ·
  Unidad Solicitante · VoBo Jefe Administrativo* (son rótulos fijos, no salen de la BD). Un ingreso
  **ANULADO** lleva marca de agua cruzada (`watermark` de pdfmake), etiqueta bajo el número y el
  detalle de quién lo anuló al pie.
  **Membrete**: INIAF a la izquierda, Ministerio a la derecha y al centro el título, el almacén, el
  número y la **fecha de ingreso**. Esa fecha va pegada al número a propósito: la gestión del número
  (`001-2026`) sale de ella, así que juntas se explican solas. No es la fecha de remisión, que es del
  documento del proveedor y vive abajo, en el bloque de respaldos. Agregarla no cambia el alto del
  membrete: el bloque central suma ~48 pt y lo que manda es el logo del Ministerio (~59 pt). Los archivos son `public/iniaf/logo-iniaf.png` + `logo-ministerio.png`, versiones reducidas
  con `sharp` de los originales que también están en esa carpeta. El logo del INIAF ya trae el nombre
  completo de la institución, por eso el encabezado NO lo repite en texto.
- `components/IngresoLineas.tsx` es el wrapper de **`useFieldArray`** para las líneas (agregar/quitar
  ítems, subtotal por línea y total en vivo). Era la pieza pendiente que faltaba construir. Cada línea
  lleva: Ítem · **Unidad** (solo lectura, deriva del ítem) · Cantidad · Precio unit. · Subtotal · 🗑,
  y debajo una **Observación** por línea (opcional, `IngresoDetalle.observacion`; se imprimirá como
  "DESCRIPCIÓN (observación)" en el reporte).
  **Layout (2026-10-20)**: a la izquierda la **foto de catálogo del ítem** (`FotoItem`, solo
  referencia, ampliable; el ingreso no guarda foto propia) ocupando las DOS filas — campos arriba,
  Observación abajo —; por debajo de `lg` se apila con la foto arriba. Los campos van en una grilla
  de **anchos FIJOS para los números** y el resto para el ítem
  (`lg:grid-cols-[minmax(0,1fr)_6rem_5.5rem_6.5rem_8rem]`). Era una grilla de 12 con `col-span`, y
  al sumarse la foto las columnas de 1/12 quedaron tan angostas que el subtotal tapaba al precio.
  El selector de ítems muestra además la miniatura en cada opción (`ComboboxOption.imagen`).
- **Layout de la cabecera** (`IngresoFormPage`): grilla de **12 columnas** plana (sin secciones), cada
  campo con su `col-span` (cortos ¼ = `col-span-3`, selectores ½ = `col-span-6`, Observación full).
- **OJO — Certificación**: es un campo real (`ingresos.schema.ts` + backend). Se cayó por accidente en
  un refactor y se restauró; hoy está en la cabecera junto a los otros números de documento. **No
  volver a borrarlo.** (Pendiente menor: confirmar con el usuario su posición final en la grilla.)
- El selector de ítem **busca contra el servidor** (el catálogo real tiene ~23k ítems y no entra en el
  navegador): `useBuscarItems(termino)` es un `useInfiniteQuery` que pide tandas de 50 (`q`, resuelto
  en el backend sin acentos y con índice GIN sobre código+descripción) y `ComboboxField` recibe
  `search`/`onSearchChange`, con lo que **cmdk deja de filtrar en memoria** (`shouldFilter={false}`).
  La tanda siguiente la pide `onEndReached` (scroll infinito: `onScroll` de React sobre `CommandList`,
  distinto del listener nativo de `wheel`, que resuelve otra cosa). **OJO con el efecto de cascada**:
  al cambiar el término la lista sigue scrolleada abajo y, como el disparador es estar cerca del fondo,
  se encadenan tandas solas (se vio: 11 páginas pedidas sin que nadie scrollee). Lo evitan dos guardas
  que NO hay que sacar: el `ComboboxField` manda la lista arriba cuando cambia `search` **o cuando
  cambia la primera opción** (el reemplazo de resultados llega ~300 ms después de tipear; apilar una
  tanda no lo dispara porque agrega al final), y `cargarMas` no pide nada mientras haya una búsqueda en
  vuelo (`isFetching`). El hook va con **`gcTime: 0`** para que toda búsqueda arranque en 50: sin eso,
  volver a un término ya visitado (típico: vaciar el filtro) revive de la caché las tandas apiladas
  antes ahí. Paginar así es correcto porque
  `items.service` desempata el orden por `id`; sin ese desempate, dos ítems con la misma descripción
  podrían repetirse o perderse entre tandas. Dos piezas hacen que el ítem ya
  elegido no se quede sin etiqueta cuando la lista cambia: `itemsIniciales` (los del propio ingreso,
  que llegan por props desde `IngresoFormPage`) y el registro de lo elegido en esta sesión, que se
  guarda **al elegir** vía `onSelectOption` (no en un efecto: el lint del repo — reglas del React
  Compiler — rechaza `setState` dentro de `useEffect` y refs leídos en render).
- El botón principal (*Registrar ingreso* al crear, *Guardar cambios* al editar) es el `submit` del
  `<form id="ingreso-form">`. Al crear, el POST hace todo en el backend (número + lotes + Kardex); si
  falta un respaldo, **el backend lista qué falta** y llega como toast (la validación dura NO se
  duplica en el front). Al editar se manda solo la cabecera vía `aPayloadEdicion()` (no viajan líneas,
  almacén, fuente ni fecha). El payload de creación es `aPayload()`; ambos en `ingresos.schema.ts`.
- Los selectores dependen del almacén: `useUnidadesDeAlmacen(almacenId)` trae las unidades que ese
  almacén muestra. El `responsable_almacen` no elige almacén (usa el suyo, se muestra el nombre).
- **Permisos**: para armar un ingreso el `responsable_almacen` necesita leer cosas que son de admin,
  por eso existen `GET /usuarios/solicitadores` (lista chica) y la lectura de `almacenes` abierta a
  ese rol. Si agregás un selector nuevo, revisá que su endpoint permita al `responsable_almacen`.

Los módulos simples siguen la misma
plantilla de 6 archivos (`*.types.ts`, `*.schema.ts`, `*.api.ts`, `use*.ts`, `*FormDialog.tsx`,
`*Page.tsx`). Notas propias de `usuarios` (el más complejo):
- El schema de Zod es una **función** `usuarioSchema(esEdicion)`: al crear **no hay contraseña**
  (ver abajo); al editar, vacía significa "no cambiar" y no viaja en el PATCH.
- **Contraseña inicial genérica** (2026-10-29, pedido del usuario): al crear un usuario NO se
  elige contraseña. Toda cuenta nace con la de `ConfiguracionSistema.claveInicial` (una sola fila,
  `id = 1`, la crea la migración `20261029120000_clave_inicial` con `iniaf2026`) y con
  **`conClaveInicial = true`**. El formulario muestra cuál es, para dársela al usuario.
  - **Se gestiona desde Usuarios → «Contraseña inicial»** (`ClaveInicialDialog`,
    `GET`/`PUT /usuarios/clave-inicial`): solo el `super_admin`, que es quien crea las cuentas y
    tiene que dársela al usuario (hasta el 2026-10-29 el `admin` también la leía). Cambiarla rige para lo que se
    cree o restablezca después; las cuentas pendientes conservan la anterior (está hasheada en
    cada una). **Se guarda en texto plano a propósito**: hay que poder leérsela al usuario nuevo, y
    ya la conoce quien crea las cuentas — cifrarla no protegería nada.
  - **Cambiarla NO es obligatorio** (decisión del usuario, 2026-10-29): el usuario entra con la
    inicial y usa el sistema normal; la cambia si quiere, desde «Cambiar contraseña». Se construyó
    primero obligatoria —`ProtectedRoute` mostraba solo el cambio y el `JwtAuthGuard` respondía 403
    a todo lo demás— y se quitó el mismo día. **Riesgo aceptado**: una cuenta que nunca la cambió
    la puede usar cualquiera que conozca la inicial. Si se quiere reponer, el lugar del bloqueo es
    el `JwtAuthGuard` (no solo la pantalla, que no es una barrera).
  - **`conClaveInicial` es solo INFORMATIVA**: «todavía tiene una contraseña que le dieron». La
    usan la marca «Contraseña inicial» de la tabla y el ícono de copiar; la baja el propio usuario
    al cambiarla. La columna se llamó `debe_cambiar_clave` mientras el cambio era obligatorio — la
    migración se corrigió antes de salir de la máquina de desarrollo.
  - **«Restablecer contraseña»** (ícono en la fila, `POST /usuarios/:id/restablecer-clave`): la
    vuelve a la inicial — la salida para «me la olvidé». Solo el `super_admin`, y nunca sobre la propia.
  - Una contraseña que el `super_admin` pone **al editar** también deja `conClaveInicial`: se la
    dieron. Salvo que se la esté poniendo a sí mismo.
  - **Datos de acceso para copiar** (pedido del usuario): el texto `SISTEMA ALMACENES / ENLACE /
    USUARIO / CONTRASEÑA`, para pegarlo en WhatsApp o un correo, lo arma `textoCredenciales()`
    (`features/usuarios/credenciales.ts`) y sale por dos lados: el diálogo que aparece justo después
    de restablecer o cambiar de titular (`CredencialesDialog`; **al crear ya NO aparece** desde el
    2026-12-15, pedido del usuario: alcanza con el ícono) y el **ícono de copiar junto a cada usuario** en la
    tabla (`CopiarCredenciales`). El ícono pide `GET /usuarios/:id/credenciales` al hacer clic, y
    **la contraseña va solo si la cuenta todavía tiene la inicial VIGENTE** — el backend lo compara
    contra el hash, no confía en `conClaveInicial`, que no distingue si la inicial cambió después de
    crear la cuenta. Si no, se copia sin la línea de contraseña y se avisa: una contraseña equivocada
    en el mensaje es peor que ninguna. El ENLACE sale de `window.location.origin` (dominio en el
    servidor definitivo, IP en la VM), no de una constante.
    Copia con **`copiarTexto()` de `lib/portapapeles.ts`**: `navigator.clipboard` no existe fuera de
    HTTPS/localhost —la VM es `http://<ip>`—, así que cae al `<textarea>` + `execCommand("copy")`.
    Ese textarea va **dentro del diálogo abierto**: en el `<body>`, el foco atrapado de Radix lo
    deseleccionaba y `execCommand` devolvía true sin copiar nada (visto en la prueba por IP).
  - La tabla **ya NO marca «Contraseña inicial»** bajo el rol (quitado el 2026-12-04, pedido del
    usuario: no le gustaba cómo se veía). `conClaveInicial` sigue viajando y lo usa el ícono de
    copiar. La celda Almacén parte renglón (`whitespace-normal`): los nombres de almacén son largos.
- Los campos unidad / almacén / almacenes observados se muestran según el rol, replicando
  `ROLES_CON_UNIDAD` y `ROLES_CON_ALMACEN` del service (ver `usuarios.types.ts`).
- El payload se arma **según el rol**, no según lo que quedó en el formulario: si el usuario
  eligió un rol, cargó una unidad y después cambió de rol, ese valor viejo no se envía (el
  backend responde 400 si llega una unidad para un rol que no la lleva).
- La UI NO valida unicidad de roles (un aprobador activo por unidad, etc.): eso lo resuelve el
  backend con mensajes claros que se muestran como toast.
- **No se puede desactivar la propia cuenta**, sea cual sea el rol (el botón de la tabla queda
  deshabilitado y el checkbox *Activo* del formulario de edición también, con el mensaje puesto).
  Desde el 2026-09-29 es una regla del **backend** (`UsuariosService.update`/`remove`, `ForbiddenException`
  si `id === actingUser.id` y el resultado dejaría la cuenta inactiva) y no solo de la UI: antes el
  botón de la tabla lo evitaba pero el checkbox *Activo* del diálogo de edición no tenía guarda, así
  que un PATCH directo (o abrir "Editar" sobre la fila propia) podía desactivar la cuenta en uso.
- **Gestionar usuarios es SOLO del `super_admin`** (editar desde el 2026-09-29; crear, dar de baja,
  reactivar, restablecer y copiar datos de acceso desde el 2026-10-29 — ver la entidad `Usuario` más
  arriba). El `admin` ve la tabla sin columna de acciones, sin botones arriba y sin ícono de
  copiar. Como el diálogo lo abre solo el super_admin, el selector de Rol ofrece todos los roles; la
  unicidad de admin y super_admin la resuelve el backend.
- **El estado es un SWITCH en la columna Estado** (2026-12-08, pedido del usuario; reemplazó al ícono de Acciones, `components/ui/switch.tsx`). Lo de abajo sigue valiendo para el switch: apagar confirma, prender no. **Mismo switch en Unidades y Partidas (en cada fila del árbol), Almacenes, Fuentes de financiamiento, Proveedores e Ítems** (columna Estado): apagar abre la confirmación de siempre; prender hace PATCH `activo: true`. Sin permiso de escritura se sigue viendo el badge.
- (Histórico) **El ícono de estado era un TOGGLE** (2026-09-29, mismo patrón que `UnidadNodo`): activo muestra
  `PowerOff`/*Desactivar* (con el diálogo de confirmación de siempre); inactivo muestra
  `Power`/*Activar*, sin confirmación — reactivar no tiene la gravedad de dar de baja, es la misma
  regla que ya seguía `unidades`. Es un endpoint propio, `POST /usuarios/:id/activar`
  (`UsuariosService.activar`), NO el `PATCH` de edición (no hace falta mandar el usuario entero para prenderlo). Antes de reactivar revalida la unicidad de rol (`validarUnicidadRol`): el cupo
  de aprobador de la unidad o responsable del almacén pudo haberse ocupado mientras la cuenta estaba
  inactiva.
- `useUnidadesActivas()` / `useAlmacenesActivos()` (en los features respectivos) alimentan los
  selectores del formulario.

Notas propias de `partidas` (no sigue la plantilla: es solo lectura + activar/desactivar):
- **No usa el endpoint paginado ni paginación**: el catálogo entero son ~120 nodos (~29 KB), así
  que se trae el árbol completo con `GET /partidas/arbol` una sola vez y **el filtrado es local**
  (`partidas.filtros.ts`). Eso permite conservar los ancestros de cada coincidencia, cosa que un
  listado plano paginado no puede hacer. Si el catálogo creciera mucho (otros grupos del
  clasificador), habría que rever esta decisión.
- El filtro local normaliza acentos en JS igual que `f_unaccent` en el servidor.
- Al haber filtro activo se expande todo el árbol; si no, las coincidencias quedarían escondidas
  dentro de nodos colapsados y parecería que no hay resultados.
- Desactivar **no** cascadea a los hijos en los datos (cada nodo conserva su `activo`), pero rige
  un **"activo efectivo"**: una hoja es asignable a ítems solo si ella Y toda su cadena de
  ancestros están activas. Así, desactivar un grupo (o cualquier padre) inhabilita toda su rama
  para asignar ítems, y se rehabilita al reactivar el padre — sin perder el estado individual de
  las hojas. Se valida en dos lados: el backend al crear ítems (`items.service.ts`, recorre
  `padreId` hacia arriba) y el frontend en `usePartidasSeleccionables` (filtra el árbol propagando
  el estado de los ancestros). El diálogo de confirmación de baja lo explica cuando el nodo tiene
  hijos.

Notas propias de `items`:
- **`lib/api.ts` NO fija un `Content-Type` por defecto**, a propósito. Axios lo infiere del cuerpo
  (`application/json` para objetos, `multipart/form-data` con boundary para `FormData`). Si se
  volviera a poner el default JSON, axios convertiría el `FormData` a JSON (`formDataToJSON`) y
  la subida de imágenes se rompería **en silencio**.
- `lib/files.ts`: las imágenes se sirven fuera del prefijo de la API, así que la URL se arma
  contra el **origen** del backend (`new URL(VITE_API_URL).origin`), no contra `VITE_API_URL`.
  Ahí también viven los límites (5 MB, JPG/PNG/WebP) que espejan `uploads.config.ts`.
- `ImageField` **no es un campo de react-hook-form** como el resto de los `*Field`: la imagen usa
  endpoints propios y se aplica al instante, sin esperar al submit. Por eso recibe la URL actual
  y dos callbacks en vez de `control`/`name`.
  Acepta clic, arrastrar y **pegar con Ctrl+V** (2026-11-05: un recorte de pantalla entra sin
  guardarlo como archivo). El `paste` se escucha en el documento —nadie le da foco al recuadro
  antes de pegar— y solo se lo apropia si trae una imagen. No hay botón «Pegar»:
  `navigator.clipboard.read()` no existe en `http://<ip>`.
- **Al crear se puede elegir la imagen**, aunque el endpoint necesite un id que todavía no existe:
  el archivo se guarda dentro del formulario (campo `archivo` del schema, así `reset()` lo limpia
  solo y no hace falta `useState`) y se sube en un segundo request después del POST. El
  `ImageField` tiene por eso dos modos: `archivoPendiente` (preview local con `createObjectURL`,
  creación) e `imagenUrl` (subida inmediata, edición).
- **Si el ítem se crea pero la imagen falla**, el diálogo NO se cierra: llama a `onCreado(item)`,
  la página pasa a editar ese ítem y el mismo diálogo se convierte en el de edición, donde
  reintentar es un clic. Se avisa con un toast de advertencia que incluye el código generado.
  El tamaño y el formato se validan **al elegir el archivo**, antes del POST, para que el caso
  más probable de fallo no llegue a crear nada.
- **Partida y unidad de medida se corrigen SOLO mientras el ítem no tenga movimientos**
  (2026-10-20, pedido del usuario; antes la partida no se podía cambiar nunca y la unidad siempre).
  «Movimientos» = figura en algún lote (`ingreso_detalles`), anulado o no; los egresos apuntan a
  lotes, así que quedan cubiertos. El backend lo expone como `tieneMovimientos` (listado y detalle,
  vía `_count`) y lo hace cumplir en `ItemsService.update` (409). Por qué: cambiar cualquiera de las
  dos con historia reescribe lo registrado — 100 PIEZA pasarían a leerse 100 CAJA, y lo comprado
  con una partida aparecería en otra en reportes ya cerrados.
  **Cambiar la partida le da un CÓDIGO NUEVO** en la destino (`asignarCodigo`, compartido con el
  alta: misma validación de hoja + activo efectivo y mismo `increment` con lock). El correlativo de
  la partida anterior queda sin usar: un salto en la numeración, preferible a reusarlo. El
  formulario avisa el código nuevo con un toast.
  Con movimientos, el diálogo muestra la partida como texto, deshabilita la unidad y explica la
  salida: anular los ingresos, dar de baja el ítem y crearlo de nuevo.
- `ComboboxField` (nuevo, compartido) es el selector con buscador para listas largas — acá se usa
  para las 90 partidas asignables. Su base `ui/command.tsx` se escribió a mano porque
  `shadcn add command` exige sobrescribir `dialog.tsx`, que ya está en uso.

Notas propias de `proveedores` (cierra el frontend de esta fase):
- **Asimetría del NIT vacío**, verificada contra el backend: al CREAR hay que **omitir** los
  opcionales vacíos (`CreateProveedorDto` marca el NIT con `@IsNotEmpty`, así que `""` da 400);
  al EDITAR, en cambio, `""` es justamente lo que limpia el campo (el service lo normaliza a
  `null`). Lo resuelve el helper `soloConValor()` del `ProveedorFormDialog`.
- El **nombre se puede repetir a propósito** (la razón social se escribe de formas distintas) y
  varios proveedores pueden no tener NIT; el único conflicto posible es un NIT repetido (409).
- Es el único módulo que `responsable_almacen` ve: entra a leer (necesita el selector al
  registrar un ingreso) pero no puede crear ni editar.

**Estado**: con esto termina todo el frontend que NO depende de reglas pendientes. Lo que sigue
(`stock`, `ingresos`, `egresos`, `kardex`, `reportes`) requiere primero confirmar las reglas de
negocio con el encargado de almacenes — ver `docs/preguntas-encargado-almacenes.md`. Al agregar cada uno hay que sumar su entrada en
`NavMain.tsx` (`ITEMS`) y en `SECCIONES` de `DashboardLayout.tsx`.

**INGRESOS: YA IMPLEMENTADO** (backend + frontend). **Sin borrador** (quitado el 2026-07-27). Flujo:
**crear** = `POST /ingresos` registra el ingreso `CONFIRMADO` en UNA transacción: valida respaldos + ≥1 ítem, que el responsable sea `solicitador` activo y que la unidad pertenezca al almacén; estampa `fechaIngreso` = **ahora**, `gestion` = año de esa fecha y `numero` = `MAX+1` por almacén+gestión; crea los lotes con `saldoCantidad = cantidad` y una ENTRADA de Kardex por línea (fechada con `fechaIngreso`). Si falta un dato, responde la lista de pendientes y **no crea nada**.
→ **editar** (`PATCH /ingresos/:id`, solo `CONFIRMADO`): cambia la cabecera documental (factura, respaldos —incluida la fecha de remisión, editable desde el 2026-10-30—, proveedor, responsable, unidad). NO toca líneas, almacén ni fuente (el `UpdateIngresoDto` ni siquiera los acepta), así que el stock queda intacto. **La excepción es `fechaIngreso`**, que solo acepta de `super_admin` y que sí mueve el Kardex y el correlativo (ver la entidad `Ingreso` más arriba).
  **El responsable de recepción se valida SOLO si cambia**: reenviar el que ya tenía se acepta aunque hoy esté dado de baja. Si no, dar de baja a esa persona dejaba el ingreso imposible de editar —ni siquiera para corregir la factura— porque el formulario reenvía su id. Regla general: **los catálogos filtran activos para lo NUEVO; los documentos ya emitidos conservan su referencia.** El frontend la acompaña con `conReferenciaActual()` en `IngresoFormPage`, que agrega al selector lo que el ingreso ya referencia con la etiqueta «(inactivo)» — aplicado al responsable y al proveedor.
→ **anular** (`POST /ingresos/:id/anular`, solo CONFIRMADO; bloqueado si algún lote ya tuvo salidas **o está reservado por un pedido** —pendiente, o borrador dentro de sus 48 h—; crea REVERSION, pone saldo 0 y registra quién/cuándo/motivo). Lo de las reservas es del 2026-10-27 (`verificarLotesSinUso`): antes el ingreso se anulaba igual y el pedido llegaba a la entrega con un lote en cero y el mensaje engañoso «no tiene saldo suficiente». Lo reservado se mide con `egresoReservaWhere`, la misma regla del stock; los lotes se bloquean (`FOR UPDATE`, orden por id) antes de mirar, y el cambio a ANULADO es condicional al estado, así un doble clic no duplica las REVERSIONES.
**Correlativos**: ingresos (al crear y al corregir la fecha) y egresos (al enviar) toman `bloquearSerie()` (`common/correlativo/`, advisory lock por serie + almacén) justo antes del `MAX + 1`. Sin él, dos documentos del mismo almacén en el mismo instante leían el mismo MAX y el segundo moría con un 500 contra el índice único.
Un ingreso NO se borra nunca (no existe DELETE): un error se corrige anulando y registrando de nuevo. **No hay endpoint `confirmar` ni `remove`** (eran del borrador; se eliminaron).
**Scope por almacén** (lo aplica el service): `responsable_almacen` solo SU almacén, `observador_almacen` solo los que observa, admin/super_admin todo.
El número se imprime `001-2026` (`padStart(3)` + guion + gestión) — se deriva, NO se guarda
formateado. El formato lo arma **`numeroDocumento()` de `lib/formato.ts`**, uno solo para ingresos y
egresos (ver «El número de documento» más abajo).

**Listado de ingresos — buscador, columna Total, filtro de almacén y rango de fechas** (2026-08-03):
- **El buscador `q` mira `proceso_c31`, `certificacion` y `observacion`** — antes eran nota de
  remisión, C31 y Nº de factura. Son los datos por los que de verdad se busca un ingreso. La
  migración `20260803150000_ingresos_busqueda_campos` crea los índices GIN de los dos campos nuevos y
  **dropea los de las columnas que ya no se consultan**: un índice GIN de trigramas no es gratis, se
  mantiene en cada INSERT/UPDATE de la tabla.
- **`total` lo calcula el backend** y viaja en la fila del listado. No es una columna de la tabla ni
  se puede resolver con un `groupBy` de Prisma, que agrega columnas sueltas y no un PRODUCTO
  (`cantidad × precio`): `ingresoListSelect` trae las líneas, `totalDeLineas()` las suma y el `map`
  las descarta, así el listado sigue devolviendo la forma liviana. **Se quitó la columna Proveedor**
  (el dato sigue viajando; lo usa el filtro `proveedorId` de la API).
- **El filtro de almacén** se muestra a quien ve más de uno (`admin`, `super_admin`,
  `observador_almacen`), igual que la columna Almacén. Para que funcionara hubo que arreglar
  **`filtroAlmacen()`** en `common/scope/`: ignoraba el `almacenId` pedido si el usuario tenía scope
  propio, así que el observador —que ve varios— no podía filtrar entre ellos. Ahora **el scope acota
  y la query afina**: se intersectan, y pedir uno fuera del scope devuelve *ninguno*, no *todos*. El
  cambio es del helper compartido, así que también arregla stock. Y se abrió `GET /almacenes` al
  `observador_almacen` (necesita los NOMBRES para el selector; leer el catálogo no dice nada de qué
  puede ver de cada almacén — eso lo acota `almacenesPermitidos`).
- **El rango de fechas es sobre `fechaIngreso`**, la de efecto contable, NO sobre la de remisión: así
  el reporte coincide con lo que movió el Kardex. Ambos extremos **inclusivos** — `hasta` se lleva al
  día siguiente y se compara con `lt`, porque la fecha guardada tiene hora y un `lte` sobre la
  medianoche dejaría afuera todo lo registrado ese día. Los días son **de Bolivia**, igual que en el
  kardex (ver «Calendario: hora de Bolivia» más abajo).
  Lo elige **`components/data/DateRangeFilter.tsx`** (`Popover` + `Calendar` en modo `range`, dos
  meses a la vista y atajos *Este mes · Mes pasado · Esta gestión · Gestión anterior*). No es un campo
  de react-hook-form —como sí lo es `DatePickerField`— sino un filtro suelto: recibe valor y callback.
  **El panel NO se cierra solo al elegir**, igual que el Range Picker de shadcn. Cerrarlo «cuando el
  rango esté completo» parece buena idea y NO funciona: en react-day-picker v9 el PRIMER clic ya
  devuelve `{from: X, to: X}` —los dos extremos en el mismo día—, así que la condición se cumple
  enseguida y el panel se cierra antes de poder elegir el segundo día. Los atajos sí cierran: aplican
  un rango entero de una. No reponer el auto-cierre.
  Reemplazó a dos `<input type="date">`, con los que había que tipear las dos fechas sin ver el
  calendario y nada impedía cerrar un rango al revés. **La fecha se serializa con `aIsoLocal()` de
  `lib/fechas.ts`, NO con `toISOString()`**: en un huso negativo (Bolivia, UTC-4) el ISO devuelve el
  día anterior para todo lo elegido antes de las 20:00, y un rango del 1 al 31 viajaría como 31/12 al
  30/01. Ese helper vive suelto porque un archivo que exporta un componente no puede exportar además
  funciones sin romper el fast-refresh de Vite.
- **Reporte «Registro de ingresos»** (`GET /ingresos/reporte` + `lib/reporte-ingresos-pdf.ts`, y
  desde el 2026-08-07 también `reporte-ingresos-excel.ts`): una
  línea por documento con `Nº · Nº ingreso · fecha · [almacén] · observación · total`, sin paginar y
  en orden **cronológico ascendente** (en el papel se lee como un libro, no como una bandeja).
  **Va APAISADO** desde el 2026-08-07, como los otros cuatro: en vertical la observación —la única
  columna de largo impredecible— se partía en varios renglones por fila. La
  **columna Almacén solo aparece sin filtrar almacén**: con uno elegido repetiría el mismo nombre en
  cada fila y además ya está en la línea «OFICINA:» de la cabecera — misma regla que en las
  pantallas. Al ocultarla, sus 120 pt se los queda la observación y el `colSpan` del total baja de 5
  a 4 (pdfmake exige tantas celdas vacías como columnas absorba). El
  endpoint **va declarado ANTES de `@Get(':id')`** o Nest lo tomaría por un id y reventaría el
  `ParseIntPipe`. Comparte el `where` con el listado (`armarWhere`) para que el papel no pueda
  desalinearse de la pantalla; en el frontend eso lo sostiene un único objeto `filtros` que usan los
  dos. **Los ANULADOS salen pero no suman**: en gris, con el importe entre paréntesis y una nota al
  pie con cuántos fueron y por cuánto. Ocultarlos haría que el reporte no cuadre con el listado, que
  sí los muestra.

**STOCK (consulta): YA IMPLEMENTADO** — `GET /stock` + página `/stock`, solo lectura.

**No hay tabla de existencias**: el saldo vive en cada línea de ingreso (el LOTE) y el stock de un
ítem es la **suma de los saldos de sus lotes**. El service agrupa `ingresoDetalle` por `itemId`
(`groupBy` + `_sum`), pagina los ítems ordenados por descripción —el orden sale de `items`, porque
Prisma no ordena un `groupBy` por campo de otra tabla, y desempata por `id`— y recién ahí trae los
lotes de esa página. Los lotes vienen **del más antiguo primero por `fechaIngreso`** (no por la
fecha de remisión: esa es del documento del proveedor y puede no tener relación con cuándo el
material quedó disponible), que es el orden en que se va a
proponer consumirlos. Filtros: `q` (código/descripción), `almacenId`, `fuenteFinanciamientoId`,
`partidaId`, `itemId` y `conSaldo` (default `true`; en `false` incluye agotados). Filtrar por fuente
**recalcula el saldo**, no solo esconde lotes: el mismo filtro alimenta el `groupBy` y el detalle.

**Partida**: los ítems se ordenan por `partida.codigo` y la pantalla encabeza cada grupo
(`32100 · Papel`), igual que el reporte «consolidado por ítem» — que desde el 2026-08-03 agrupa **solo
por partida** y lleva la fuente en columna (antes abría un bloque por financiador, como el sistema
anterior; el encargado pidió el cambio porque un ítem comprado con tres fuentes aparecía en tres
lugares distintos del papel). El selector se alimenta de **`GET /stock/partidas`** y NO del catálogo de
partidas: leer ese catálogo está reservado a `admin`/`super_admin` (ver `PERMISOS`) y quien más mira
el stock es el `responsable_almacen`; además así solo se ofrecen partidas que tienen existencias. Ese
endpoint reusa el mismo `where` que el listado, salvo el propio filtro de partida.

**El scope por almacén salió a `common/scope/almacenes-permitidos.ts`** y lo comparten ingresos y
stock (y lo va a usar egresos): `null` = sin restricción (admin/super_admin), array = esos almacenes,
array vacío = ninguno. Duplicar esa regla es lo que hace que un rol nuevo se arregle en un lado y se
olvide en otro.

**Reportes imprimibles** — menú «Reportes» de la pantalla, los DOS del sistema anterior. Ambos salen
de **`GET /stock/reporte`** (sin paginar; un reporte no se pagina y agregar en el servidor evita
mandar miles de lotes al navegador) y respetan los filtros que estén puestos en pantalla:

| Reporte | Qué es | Archivos |
|---|---|---|
| **Estado de almacenes consolidado por ÍTEM** | El DETALLE: cada ítem con cantidad, precio y valor, agrupado por **partida**, con la **fuente como COLUMNA** de cada renglón y subtotal por partida. Cada fila es **ítem + fuente + precio** (el lote, sumando los que comparten los tres: en el papel dos lotes iguales son indistinguibles). | `estado-almacenes-pdf.ts` · `estado-almacenes-excel.ts` |
| **Estado de almacenes consolidado por PARTIDA** | El RESUMEN contable, sin ítems: cuánta plata hay por **partida** y dentro por **fuente**, con subtotal por partida. Es una reagrupación del mismo dato, así que los dos **siempre cuadran**. Sin filtrar almacén agrega **«— NACIONAL»** al título y omite la línea de OFICINA — en el sistema anterior eso era una tercera entrada de menú; acá es el mismo reporte con el filtro vacío. | `estado-consolidado-pdf.ts` · `estado-consolidado-excel.ts` |

Los **nombres los fijó la institución el 2026-08-03** (antes: «Estado de almacenes» y «Estado
consolidado de almacenes y suministros»). Nombran el eje por el que agrupa cada uno, que es lo único
que los diferencia. En el código el `TipoReporteStock` sigue siendo `"detalle" | "consolidado"`: son
identificadores internos y renombrarlos no cambiaría nada de lo que ve el usuario.

Los dos comparten membrete, pie y formatos en **`lib/reporte-comun.ts`** — si cada uno armara su
encabezado, en dos cambios dejan de verse hermanos. Agregan lo que el reporte viejo no traía:
subtotales, total general y «Página N de M». Ese archivo **vivía en `features/stock/lib/`** y se
movió a `lib/` cuando lo necesitó el reporte de ingresos: importar de otro feature es la señal de
que la pieza ya no era de ese feature. Su `encabezadoReporte` acepta una **`leyenda`** opcional que
reemplaza el «AL: …» cuando el reporte es de un PERÍODO y no una foto a una fecha.

**Los formatos numéricos son UNO SOLO: `lib/formato.ts`** (2026-08-03). Tres funciones, y los tres
casos NO se muestran igual aunque los tres sean números: **`moneda`** (importes) siempre con 2
decimales, porque un total contable se lee en columna y tiene que alinearse · **`cantidad`** sin
decimales cuando es entera —se cuentan paquetes y piezas, así que «195,00 PAQUETE» sobra: es `195`—
y con 2 solo si hay fracción · **`precio`** con 2 decimales de piso y hasta 5 si los tiene, sin ceros
de relleno: la columna es `Decimal(12,5)` porque un unitario puede ser fino (`0,00125` el gramo), no
porque todo precio tenga cinco decimales, y `25,00000` era ruido que además desalineaba la columna.
**Desde el 2026-12-11 (pedido del usuario) la cantidad va SIEMPRE con 2 decimales** (`50,00`), en
pantallas, PDF y Excel, como se carga en el formulario: `cantidad()` y `FORMATO_CANTIDAD = "#,##0.00"`.
Lo de «sin decimales cuando es entera» quedó sin efecto.
`lib/reporte-comun.ts` las **re-exporta** para los PDF: un reporte que redondea distinto de la tabla
de la que salió es un reporte que no cuadra. Antes cada pantalla y cada PDF tenían su propio helper.

**El número de documento también sale de ahí: `numeroDocumento()`** (2026-08-07). Dos cosas cambiaron
a la vez y conviene no separarlas:

- **Desde el 2026-11-26 el formato es `LPZ-00001-2026`** (pedido de la institución): abreviatura
  del almacén + correlativo de **5** dígitos + gestión. Rige en ingresos, egresos y traspasos (el
  traspaso lleva la del almacén de ORIGEN, que es su serie). Un almacén sin abreviatura sale
  `00001-2026`. `numeroDocumento()` toma la abreviatura de `abreviatura`, `almacenOrigen` o
  `almacen` del objeto que recibe, así que cada consulta que devuelve un número trae también
  `almacen.abreviatura`; en las tablas `NumeroDocumento` la recibe por prop. Lo que se dice abajo
  de `003-2026` vale igual con el formato nuevo.
- **El separador es GUION, no barra: `003-2026`** (pedido de la institución). `003/2026` se leía como
  una FECHA —marzo de 2026— y en los listados cae al lado de dos columnas que sí son fechas: el ojo
  agrupa por patrón. La constante es `SEPARADOR_DOCUMENTO`.
- **Se arma en UN solo lugar.** Al ir a cambiar el separador apareció el problema de fondo: el mismo
  string se construía a mano en **nueve** —los dos `etiquetaNumero`, tres reportes PDF, el Excel, el
  selector de lotes, la pantalla de stock y un toast—, así que tocarlo en uno dejaba los otros ocho
  como estaban. `etiquetaNumero()` de ingresos y de egresos hoy **delegan** en `numeroDocumento()` y
  se conservan solo porque las usan ~20 lugares; `lib/reporte-comun.ts` la re-exporta para los PDF.
  Sin número devuelve «—» (un borrador de egreso todavía no lo tiene, se estampa al enviar).

**Había un DÉCIMO lugar y estaba en el BACKEND**: se descubrió al ver que la columna Documento del
kardex seguía diciendo `001/2026` con todo lo demás ya en guion. Ese número no lo arma el frontend —
llega hecho desde `kardex.service.ts`—, así que juntar el formato en `numeroDocumento()` no podía
alcanzarlo. Cómo quedó, y por qué el kardex tiene DOS formas del mismo dato:

- **La PANTALLA recibe `documento: { numero, gestion }`**, los dos campos sueltos (`refDocumento()`),
  y dibuja la columna con `NumeroDocumento` igual que los listados de ingresos y egresos. Con el
  string ya armado no podría: esconder la gestión en curso necesita los campos separados. La celda
  además dejó de ir en `text-muted-foreground` —lo tenía por ser una referencia cruzada—, o el número
  saldría más apagado que en las otras pantallas.
- **El REPORTE (PDF y Excel) recibe `documento: string`** ya formateado (`formatearNumero()`): en el
  papel el número va entero, no hay estilos que aplicar y la fila es una celda de texto.

Acá la columna **no es el número del propio registro sino una referencia cruzada**: el movimiento
puede venir de un ingreso **o** de un egreso. Un efecto lateral bueno de esconder la gestión en curso:
un egreso numerado en 2025 y entregado en enero de 2026 aparece en el kardex de 2026 **con su año a la
vista**, que es exactamente cuando el dato importa.

Consecuencia práctica: `formatearNumero()` es el único formateo de número de documento fuera del
navegador, así que **si el formato vuelve a cambiar hay DOS lugares a tocar**. Están anotados uno en
el otro. Vive en `backend/src/common/formato/numero-documento.ts` desde el 2026-10-27: salió del
kardex cuando lo necesitó el mensaje de anulación de ingresos, para que siga siendo uno solo.

**En las TABLAS lo dibuja `components/data/NumeroDocumento.tsx`**, no el string pelado:

- el correlativo en **negrita**, sin tamaño propio — hereda el de la tabla. Agrandarlo lo sacaba de
  la línea base y desalineaba la columna: lo que lo destaca es el peso, no el cuerpo;
- **la gestión EN CURSO no se muestra.** Sería el mismo año repetido en todas las filas, y casi todo
  lo que se mira es del año corriente. Aparece SOLO en documentos de gestiones anteriores, que es
  cuando el dato dice algo — y ahí salta a la vista en vez de perderse entre cientos de repeticiones.
  Se compara **dentro del render**, así una pestaña abierta al cambiar de año no queda mostrando la
  gestión vieja.

Nada de esto cambia el FORMATO: el número completo va igual en el `title` —se corrió a donde no
estorba, no se borró— y los documentos impresos siguen diciendo `003-2026` entero.

**La base de los PDF vive en `lib/pdf.ts`** (carga de pdfmake con el interop de CommonJS, fuente
Helvetica y los logos como data URL); la nota de ingreso y este reporte la comparten y cada uno pone
solo su maquetado. **Su hermana para Excel es `lib/excel.ts`** — ver «Los cinco reportes salen
también en Excel» al final de esta sección.

En el frontend, `StockPage` es una tabla por ítem con **fila desplegable**: al abrir un ítem se
muestra una sub-tabla con sus lotes (ingreso `001-2026`, fecha, fuente, proveedor, precio unitario,
saldo/cantidad y valorizado). La columna Almacén —tanto en el filtro como en los lotes— sigue la
misma regla que el listado de ingresos: solo para quien ve más de uno.

**Columnas Reservado y Disponible** (2026-12-14, pedido del usuario), en el ítem y en cada lote: el saldo solo no decía cuánto puede llevar un pedido nuevo. Salen de `reservado`/`disponible` que `GET /stock` ya traía por lote (el del ítem es la suma, redondeada a 2 decimales). Reservado en ámbar y «—» en cero; Disponible en negrita y en rojo si llega a cero. Almacén y Proveedor del lote parten renglón (`whitespace-normal`): si no, la tabla desbordaba a 1366 px.

**Pantalla y reportes, el mismo dato** (2026-12-14, pedido del usuario: la pantalla —una fila por ítem— no se parecía a los «Estado de almacenes» —ítem abierto por fuente y precio— y se leía como que no cuadraban). Tres cosas: (1) arriba de la tabla, **«N ítems · Total valorizado Bs X»**, de TODO lo filtrado (`resumen.valor` de `GET /stock`, lo suma el backend; no es de la página) = el «TOTAL GENERAL» de los reportes; (2) un TERCER reporte, **«Existencias disponibles»** (`features/stock/lib/existencias-disponibles.ts`, PDF y Excel en un archivo): la tabla de la pantalla en papel (saldo, reservado, disponible, valor por ítem, por partida), con la HORA en el «AL:» porque lo reservado cambia con cada pedido. Sale del mismo `GET /stock/reporte`, que ahora trae `reservado` por fila; los dos oficiales lo ignoran (lo oficial es el saldo: lo reservado sigue en el estante). En Excel el disponible es fórmula; (3) **«Al día»** (2026-12-15, Manual de Administración de Almacenes): Reportes tiene un selector de fecha; con ella, `GET /stock/reporte?fecha=AAAA-MM-DD` reconstruye el saldo de cada lote AL CIERRE de ese día (hora de Bolivia) sumando el KARDEX con `SIGNO_KARDEX` (`common/stock/signo-kardex.ts`, el mismo del cierre), incluye ingresos anulados después de esa fecha y deja la reserva en 0. Los generadores usan `DatosReporte.corte` para el «AL:», la gestión y el nombre del archivo; el pie sigue con la emisión. Sin fecha, todo igual que antes; (4) **los dos «Estado de almacenes» (oficiales) se mudaron a una página propia, «Reportes»** (`/reportes`, ítem del menú en Consultas, permiso `reportes`, `features/reportes/ReportesPage.tsx`): filtros propios (almacén si ve varios, fuente, partida), un resumen «Con estos filtros: N ítems · Bs X» y una tarjeta por reporte con PDF y Excel. Mismo `GET /stock/reporte` y mismos generadores. En Stock el botón «Reporte» ofrece solo «Existencias disponibles» y un enlace a Reportes. Los reportes de cada movimiento (ingresos, egresos, kardex) siguen en su pantalla. Además la sub-tabla de lotes muestra la **observación** del lote bajo el número de ingreso.

**KARDEX (consulta): YA IMPLEMENTADO** — `GET /kardex` + página `/kardex`, solo lectura.

Es el libro de UN ítem en UN almacén: el saldo corriente no significa nada si se mezclan ítems o
almacenes, así que `itemId` es obligatorio y el almacén se exige (el `responsable_almacen` usa el
suyo). No hay tabla de saldos: cada renglón acumula los movimientos, que es lo que permite auditarlo.
Muestra además el **saldo de apertura** (todo lo anterior a la gestión pedida): sin esa línea, el
saldo de la primera fila parece salir de la nada.

**El signo de un movimiento sale del documento que lo origina, NO del tipo** (`KardexService.signo`):
ENTRADA suma y SALIDA resta, pero una REVERSIÓN depende de qué revierte — la de un ingreso deshace
una entrada (resta) y la de un egreso devolverá material (sumará). Cuando exista egresos, esa función
es el único lugar a tocar.

A diferencia del sistema anterior, **la fuente es un filtro opcional**: allá hay que elegir una sí o
sí y no existe vista consolidada; acá, sin filtro, salen todas juntas. Desde la pantalla de stock,
cada ítem tiene un atajo «Ver kardex» que lleva el ítem y el almacén por la URL.

**Filtros: gestión → almacén → fuente → rango de fechas → ítem** (2026-08-04). Van de lo general a lo
específico, que es como se acota una consulta al libro; el ítem queda último porque es el que más
texto muestra (para quien elige almacén se pasa entero a la segunda fila).

**El rango de fechas MUEVE el saldo de apertura**, no solo esconde renglones: pedir marzo abre con el
saldo al 1/3, no con el de enero — si no, el saldo corriente de la primera fila no cerraría. Lo
resuelve `ventana()` en `kardex.service`, compartida por la pantalla y el reporte: sin rango la
ventana es la gestión entera (del 1/1 al 31/12), con rango mandan los extremos, ambos inclusivos y en
hora de Bolivia.

**Calendario: hora de Bolivia, no la del servidor** (2026-10-27). La gestión de un documento y los
límites de un día (filtros de ingresos y egresos, ventana del kardex) salen SOLO de
`backend/src/common/fechas/zona-horaria.ts` (`gestionDe`, `inicioDelDia`, `inicioDeGestion`). Antes
salían de `getFullYear()` y `Date.UTC`: en el contenedor (UTC) todo lo registrado entre las 20:00 y la
medianoche caía en el día siguiente, y el 31/12 a esa hora, en la **gestión siguiente** con el
correlativo 001. El desfase va **fijo (UTC-4)** y no vía `TZ`, para que dev (Windows) y prod
(contenedor) den lo mismo sin depender de la configuración del servidor; Bolivia no tiene horario de
verano. **No volver a usar `getFullYear()` ni `Date.UTC` para fechas de negocio.** El frontend ya
mandaba los días en hora local (`aIsoLocal`), así que ahora los dos lados coinciden.

**Las columnas de fecha son `timestamptz` y la base está en `America/La_Paz`** (2026-11-05,
migración `20261105160153_fechas_con_zona_horaria`, pedido del usuario por auditoría): antes eran
`timestamp` sin zona y, al mirar la base con pgAdmin o psql, todo salía 4 horas adelantado. La
migración es **a mano** (`USING col AT TIME ZONE 'UTC'` en cada columna: los valores ya eran UTC) y
los instantes no cambiaron. Todo `DateTime` nuevo del schema lleva **`@db.Timestamptz(3)`**.
⚠️ **La sesión de la APP sigue en UTC, y tiene que seguir así**: `@prisma/adapter-pg` lee un
`timestamptz` tirando el desfase y poniéndole `+00:00` (`normalize_timestamptz`), así que en una
sesión en hora de Bolivia todas las fechas volvían corridas 4 horas (se vio al probar). Lo fija
`opcionesConexion()` (`src/prisma/opciones-conexion.ts`, `-c TimeZone=UTC`), que usan la app y los
dos seeds: **un `new PrismaPg(...)` en otro lado tiene que usarla**. La zona de la base es solo para
quien la mira a mano. `pg_dump` no la guarda: restaurando en un servidor nuevo, ver
`docs/despliegue-demo.md`.

**El ítem sigue siendo obligatorio en la PANTALLA** (confirmado con el usuario el 2026-08-04): el
saldo corriente no significa nada mezclando ítems. El reporte es el que sale de todos — esa es la
división de trabajo entre los dos, no un olvido.

**Reporte de kardex** (`GET /kardex/reporte` + `lib/reporte-kardex-pdf.ts` y `-excel.ts`,
2026-08-03): calcado del
que emitía el sistema anterior. Dos diferencias con el kardex de PANTALLA, y son el sentido del
reporte:
- **Sale de TODOS los ítems del almacén**, no del que esté elegido. El `itemId` del `QueryReporteKardexDto`
  es **opcional** (en el de pantalla es obligatorio) y solo sirve para acotarlo. Por eso el botón no
  exige ítem: pide almacén y gestión.
- **Separa por FUENTE aunque no se filtre.** En pantalla, sin filtro, las fuentes salen juntas —es lo
  cómodo para operar—; en el papel cada financiador rinde su plata por separado, así que **cada
  ítem+fuente es un BLOQUE** con su cabecera, su saldo de apertura y sus totales. Cada bloque arranca
  en hoja nueva: así se puede separar el archivo por ítem, como se guardaba en papel.
Doce columnas (cantidad y valor del mismo movimiento, por separado) obligan a hoja **apaisada**. Solo
salen los bloques con movimientos en la gestión o con saldo que viene de antes: un ítem que nunca tocó
ese almacén no imprime una hoja en blanco.

**Cada bloque cierra con observaciones y firmas** (`cierreBloque()`, 2026-08-07, pedido de la
institución): `Observaciones: ______`, el aire para firmar a mano y los rótulos **Encargado Almacén ·
VoBo Jefe Administrativo** — los mismos que la nota de ingreso, no el «V°B°» del sistema viejo: es el
mismo cargo de la misma persona.

**Va pegado a la tabla, en el CONTENIDO, y NO en el `footer`.** Se probó al pie de la página —que es lo
que pdfmake repite en cada hoja— y quedó mal: en un bloque corto, que es lo normal, el pie caía al
fondo de la hoja a media página de la tabla y se leía como suelto. Como **cada bloque arranca en hoja
nueva**, ponerlo detrás de la tabla igual da uno por hoja en el caso normal, y encima donde el ojo
termina de leer. Lo que sí necesita es **`unbreakable: true`**: la línea de observaciones en una hoja y
las firmas en la siguiente no sirven para firmar nada.

Límite conocido y aceptado: si los movimientos de UN ítem no entran en una hoja, el cierre sale solo al
final del bloque y las hojas del medio quedan sin firmas. Es como salía el reporte anterior.

El selector de ítems (búsqueda contra el servidor, tandas de 50) vive en `features/items/useBuscarItems.ts`
porque lo comparten el formulario de ingreso y el kardex.

**EGRESOS — YA IMPLEMENTADO** (2026-07-29): backend, frontend y el PDF de la solicitud.

Endpoints: `GET /egresos` (+ `pendientesMios=true` = la bandeja de cada rol) · `GET /egresos/:id` ·
`POST /egresos` (borrador) · `PATCH` / `DELETE` (solo borrador, solo su dueño) · `POST /:id/enviar` ·
`/aprobar` · `/rechazar` · `/entregar` · `/anular`.

- **La línea apunta al LOTE** (`ingresoDetalleId`), no al ítem: el ítem, la fuente y el precio de la
  salida se derivan de él. Por eso la SALIDA del Kardex sale valorizada al precio de ESE lote.
- **La reserva vive en `common/stock/reserva.ts`**, compartida con `stock`. `disponible = saldo −
  reservado`, y `reservado` se deriva de las líneas cuyo egreso está pendiente **o** en un borrador
  cuyo `reservaDesde` tiene menos de `HORAS_RESERVA_BORRADOR` (48, **corridas**). El vencimiento es
  una condición del `where`, así que **la reserva nunca depende de un proceso**. Si hay que subirlo a
  72 h, es esa constante.
- **El ciclo de la reserva (regla del encargado, 2026-10-27)**:
  - **El reloj corre SOLO mientras el pedido está en manos del solicitante** («Pendiente de envío» o
    «Devuelto»), desde `Egreso.reservaDesde`
    (no `createdAt`). Se pone al crear, **al rechazar** (pasa a DEVUELTO con 48 h nuevas, con el material
    todavía reservado) y al volver a elegir ítems tras un vencimiento. Editar con la reserva vigente
    **no** la renueva: tocar el pedido cada dos días retendría el material para siempre. Enviado, el
    reloj se detiene.
  - **Al vencer, el pedido se VACÍA**: se le quitan las líneas, queda en su estado sin ítems y el
    solicitante vuelve a elegir (`vaciarSiVencio`). El historial registra el paso **sin usuario**
    (`EgresoHistorial.usuarioId` es nullable solo por esto; en pantalla figura como «Sistema»).
  - **Lo vacía un cron cada minuto** (`@nestjs/schedule`, `vaciarVencidos`). Acá un cron SÍ es
    seguro, a diferencia de la reserva: solo hace visible algo que ya pasó, y si falla el disponible
    sigue siendo correcto. Para no depender de él, **editar o enviar un pedido vencido lo vacía en el
    acto y responde 409** (`exigirReservaVigente`): sin eso, un formulario abierto desde antes del
    vencimiento reenviaría los ítems viejos y renovaría la reserva sin volver a elegir.
  - **Modo de prueba: `RESERVA_BORRADOR_MINUTOS`** en `backend/.env` (ej. `2`) acorta la reserva para
    probar el vencimiento a mano; sin definir son 48 h. Se lee en cada uso (`minutosReserva()`), no al
    importar: el módulo carga antes que el `.env`. El backend avisa con un WARN al arrancar si está
    puesta, y **afecta a TODOS los pedidos pendientes de envío** apenas se reinicia. No dejarla en
    producción.
  - El backend devuelve **`reservaVence`** calculado (null fuera de pendiente de envío) y el frontend
    lo muestra con `AvisoReserva`: una línea bajo el estado en el listado y un recuadro en la ficha
    (ámbar con menos de 12 h, rojo vencido o vacío).
- **`DESISTIDO`** (2026-10-27): cierre de un **`DEVUELTO`** (enviado y rechazado, con número) que no
  se va a reenviar (`POST /egresos/:id/desistir`, motivo obligatorio; su solicitante o admin/super_admin).
  No toca stock y deja de reservar. Existe porque **descartar borraba también los rechazados** —que
  ya tienen número—, y eso dejaba un hueco en la serie y perdía su historial. El motivo vive en el
  historial (no hay columna aparte).
- **El descuento al entregar es un UPDATE condicional** (`saldoCantidad >= cantidad` + `decrement`),
  no un leer-y-escribir: la base garantiza que el saldo no quede negativo. Además, `bloquearLotes()`
  hace `SELECT … FOR UPDATE ORDER BY id` (SQL crudo; Prisma no lo expresa) al crear/editar/enviar,
  para que dos solicitantes no reserven a la vez el mismo último saldo. **`validarDisponibilidad` va
  DENTRO de la transacción y DESPUÉS del bloqueo** (recibe `tx`): hasta el 2026-10-26 corría antes,
  fuera de la transacción, y el bloqueo no protegía nada — dos pedidos simultáneos reservaban los dos
  el mismo saldo (verificado).
- **Toda acción del circuito arranca con `transicionar(tx, id, desde, data)`**: un `updateMany`
  condicionado a `estado = desde` que aborta con 409 si no tocó la fila (2026-10-26). El chequeo de
  estado previo, fuera de la transacción, solo da el mensaje claro; no protege. Sin esto un doble
  clic en *Entregar* descontaba el lote dos veces, y en *Anular* lo devolvía dos veces. Va PRIMERO,
  antes de mover stock. Si agregás una acción nueva, usalo.
- **Cada nivel rechaza solo en SU nivel**: el `aprobador` en `PENDIENTE_APROBADOR`, el
  `responsable_almacen` en `PENDIENTE_RESPONSABLE_ALMACEN` (admin/super_admin en los dos). El frontend
  ya lo respetaba (`puedeRechazar = puedeAprobar || puedeEntregar`); el backend no, hasta el 2026-10-26.
- **La entrega exige cada línea del pedido exactamente UNA vez** (con `Set`): contar solo la cantidad
  dejaba pasar `[A, A]` para un pedido A+B.
- **El alcance NO es solo por almacén**, a diferencia de ingresos/stock: el `solicitador` ve LOS SUYOS
  y el `aprobador`, los de SU UNIDAD (`EgresosService.alcance`). El decorador `@Roles` dice quién
  puede intentar una acción; el service dice **sobre qué**.
- **El `solicitador` ahora lee `stock`** (`stock.controller` + `almacenesPermitidos`): su pedido
  apunta a un lote, así que necesita ver cuáles hay y con cuánto disponible. Está en el helper de
  scope y no solo en el `@Roles` — si no, abrirle el endpoint le mostraría los otros ocho almacenes.
- **Descartar un borrador lo BORRA de verdad**, a diferencia de todo lo demás: todavía no es un
  documento (no tiene número) ni tocó stock. **Solo un `BORRADOR`**: un `DEVUELTO` ya tiene número,
  así que el backend rechaza el borrado (400) y la UI ofrece *Desistir* en lugar del 🗑.
- El **número se estampa al PRIMER envío** y **el rechazo y el reenvío lo conservan**, junto con la
  gestión y `fechaEnvio` (`siguienteNumero()` solo corre desde `BORRADOR`). Hasta el 2026-10-28 el
  reenvío de un rechazado volvía a tomar `MAX + 1`: el pedido cambiaba de número y dejaba un hueco.
- **Unidad que DELEGA la aprobación** (`Unidad.unidadAprobadoraId`, 2026-12-04, pedido de
  auditoría): en una unidad de una sola persona (Transparencia) esa persona sería solicitador y
  aprobador — autoaprobarse. Con el campo «Pedidos aprobados por» del formulario de Unidades, sus
  pedidos los aprueba el aprobador ACTIVO de otra unidad. **Apunta a una UNIDAD, no a una persona**
  (idea de un compañero, ajustada): así, si cambian al aprobador, sus pedidos pasan solos al nuevo,
  igual que hoy. **En el formulario se elige al APROBADOR** (lista de aprobadores activos, 2026-12-07)
  pero se guarda su unidad; al crear una unidad hija se propone el del padre (o en quien el padre
  delega), solo al elegir el padre para no pisar un cambio manual. La regla vive en `common/scope/unidad-aprobadora.ts` y la usan el alcance y la
  bandeja del aprobador, `aprobar`/`rechazar`, `conEspera` y `GET /usuarios/mi-aprobador`.
  Reglas (`UnidadesService.validarDelegacion`): no en sí misma (también un CHECK en la BD), solo en
  una unidad activa que NO delegue a su vez (sin cadenas, un salto alcanza), una unidad en la que
  otras delegan no delega, y una con aprobador activo no delega; a la inversa, `UsuariosService`
  no deja crear un aprobador en una unidad que delega. No se da de baja una unidad en la que
  delegan otras activas (las dos vías de baja). **Se descartó subir solo por el organigrama** cuando
  falta aprobador: contradice «sin suplencia, los pedidos esperan». En el listado de egresos, bajo
  el solicitante sale la sigla de su unidad cuando no es la del usuario.
- **Con quién está el pedido y desde cuándo** (`espera`, 2026-10-29, pedido del usuario): el
  listado y la ficha traen `espera: { rol, persona, desde }` (`conEspera()` en el service; `null` en
  los cerrados). **No se guarda: se deduce del estado** —el solicitante, el aprobador ACTIVO de la
  unidad del pedido o el responsable ACTIVO del almacén, únicos por índice—, así que si cambian al
  aprobador sus pedidos pasan solos al nuevo. `persona: null` en un paso de aprobador o responsable
  = **no hay nadie designado** y el pedido no avanza (no hay suplencia): la pantalla lo dice en rojo.
  `desde` es el último CAMBIO de estado del historial; el vaciado por vencimiento no cuenta (deja el
  estado igual). En el frontend lo dibuja `EsperaPedido` (una línea bajo el estado en el listado, un
  recuadro en la ficha), con nombre **y nombre de usuario** —en el listado, si no entra, se corta el
  nombre y no el usuario ni el tiempo—, y **no dibuja nada cuando el pedido lo tiene el propio usuario como
  solicitante**: ahí ya hablan el aviso de la reserva y el de devuelto. Sin alertas por demora a
  propósito: harían falta plazos por nivel, que siguen pendientes con el encargado.
- **La bandeja del `solicitador` son sus `DEVUELTO`** (lo que le pidieron corregir), y eso es lo que
  cuenta el badge del menú; sus pedidos sin enviar no lo esperan a nadie. El almacén ve los devueltos
  en «En curso» (`ESTADOS_EN_CURSO` del backend): ya son documentos abiertos de la serie.

Notas del frontend (`features/egresos/`, con subcarpetas `components/`, `hooks/`, `pages/`):
- **Una sola página para todo el ciclo**: `EgresoFormPage` es formulario editable si el pedido es un
  BORRADOR **propio**, y ficha de solo lectura con botonera si no. Qué botones aparecen sale del
  **estado + rol** (`puedeAprobar`, `puedeEntregar`, `puedeAnular`), no de un permiso global: el mismo
  usuario ve «Aprobar» en un pedido y nada en otro.
- **HOY el listado abre en «Todos», sin pestañas, ORDENADO POR PRIORIDAD** (2026-12-14, pedido del
  usuario: abriendo en la bandeja, los usuarios no encontraban sus demás pedidos). Tres niveles:
  1) **lo que espera MI decisión** primero, con la fila en ámbar y la etiqueta **«Te toca»**
  (`enMiBandeja` de cada fila de `GET /egresos`, del mismo `filtroBandeja` que el badge);
  2) lo que sigue **en curso** con otro, normal; 3) los **cerrados** (entregado, anulado, desistido)
  al final y atenuados. Cada grupo por fecha desc. El orden lo hace `findAll` paginando a través de
  grupos disjuntos (Prisma no ordena por una condición). La bandeja sola es la opción **«Esperando
  mi decisión»** del selector de estado (`MI_BANDEJA` → `pendientesMios`), solo para los roles con
  bandeja. Se probaron y descartaron dos pestañas «Mi bandeja | Todos». Las pestañas por etapa
  descritas abajo NO están en el código; lo que sigue es el diseño anterior, como referencia.
- **El listado se organiza en PESTAÑAS por etapa del ciclo** (2026-08-07). Reemplazaron al par «botón
  Solo mi bandeja + selector de estados»: eran dos controles con formas distintas contestando la misma
  pregunta —«¿qué quiero ver?»— que además se pisaban, y por eso el botón de Reporte tenía que cambiar
  los dos por atrás.

  | Pestaña | Estados | Nota |
  |---|---|---|
  | **Mi bandeja** | (según rol) | Filtra con `pendientesMios`, no con estados: la regla es del backend (`filtroBandeja`) |
  | **Sin enviar** | `BORRADOR` | Solo para el `solicitador` |
  | **En curso** | `PENDIENTE_APROBADOR` + `PENDIENTE_RESPONSABLE_ALMACEN` | Lo que ya circula. **Era lo que no se podía expresar antes** |
  | **Cerrados** | `ENTREGADO` + `ANULADO` | Los que movieron stock. Es de lo que se hace el reporte |
  | **Todos** | — | El cajón |

  **«Mi bandeja» NO es un grupo hermano de los otros: es el subconjunto de «En curso» que espera una
  decisión mía.** Entender eso es lo que ordena todo el diseño — mientras era un botón al lado del
  selector de estados, no había forma de que la pantalla lo dijera.

  `BORRADOR` queda fuera de «En curso» a propósito: sin enviar no tiene número, no es un documento y
  solo le importa a su dueño; meterlo ahí le llenaría la vista al almacén de pedidos que quizás nunca
  se envíen. **Qué pestañas ve cada rol** lo decide `vistasDe()`: el solicitador cambia bandeja por
  «Sin enviar»; admin, super_admin y observador no llevan ninguna de las dos, porque nada los espera.

  **El selector de estado sigue existiendo pero ACOTADO a la pestaña**: solo ofrece los estados de la
  etapa que se mira, así no se puede armar una combinación imposible (Cerrados + Pendiente de envío)
  que devuelva cero filas sin decir por qué. En «Mi bandeja» ni se muestra: esa pestaña ya ES un
  estado. Cambiar de pestaña **limpia** el estado elegido — los de una etapa no existen en la otra.
- **Los números de las pestañas salen de `GET /egresos/resumen`**, endpoint propio y no derivado del
  listado: el listado está paginado y filtrado, así que su `total` responde a lo que se esté mirando,
  no a cuánto hay en las otras etapas. Devuelve `bandeja` (**`null`** si el rol no tiene — distinto de
  `0`, que sería «te corresponde y está vacía»), `sinEnviar`, `enCurso` y `cerrados`, todo dentro del
  alcance del usuario. **Sin los números las pestañas no resuelven el problema que las motivó**: abrir
  la bandeja vacía y no saber que había trabajo en otra parte.
- **El mismo resumen alimenta el BADGE del menú lateral** (`NavMain`), con el número de la bandeja al
  lado de «Egresos». Vive ahí y no en la pantalla a propósito: la gracia es enterarte de que tenés
  trabajo **sin entrar al módulo**. Solo se pide a los roles con bandeja propia (`enabled`) y solo se
  dibuja con algo pendiente — un «0» permanente es ruido. Cuelga de `egresosKeys.all`, así que toda
  mutación de egresos ya lo invalida: aprobar un pedido baja el número solo.
  **Se descartó ponerle un desplegable al ítem del menú** con las tres vistas: la barra lateral es el
  mapa de los MÓDULOS, y los filtros van pegados a los datos. Si Egresos tuviera tres puertas, ¿por qué
  no Ingresos o Stock? El menú dejaría de ser un mapa y sería un árbol; y los contadores obligarían a
  consultar egresos en todas las pantallas del sistema.
- **El botón «Reporte» LLEVA a la pestaña «Cerrados»** (2026-08-07). El registro es de lo que salió del
  almacén: entregados y anulados. **No era cosmético** — el total sumaba pedidos pendientes, material
  que sigue en la estantería, y encima por la cantidad SOLICITADA, que ni siquiera es la que va a salir
  (la ajusta el responsable al entregar); un borrador, además, salía con «—» donde va el número. Mueve
  la **pantalla** en vez de filtrar solo el PDF para que los dos sigan diciendo lo mismo —la razón por
  la que `filtros` es un objeto único— y para que se vea por qué el listado cambió.
  Desde el 2026-08-07 el botón es un desplegable con **PDF y Excel** (`reporte-egresos-pdf.ts` y
  `-excel.ts`; ver «Los cinco reportes salen también en Excel»): la pestaña la mueve igual, sea cual
  sea el formato — el filtro es de los DATOS, no de la salida.
- **El filtro `estado` admite VARIOS valores**, separados por coma (`?estado=ENTREGADO,ANULADO`). El DTO
  lo normaliza con `toStringArray` (`common/dto/transforms.ts`) y valida con `@IsEnum(..., { each: true })`;
  el service usa `estado: { in: [...] }` siempre, porque uno solo es el caso de un elemento — mandarlo
  suelto sigue funcionando. En el frontend las listas son `ESTADOS_CON_MOVIMIENTO` y `ESTADOS_EN_CURSO`
  (`egresos.types.ts`), y las aporta la pestaña. `egresos.api.ts` lo serializa con coma en `aParams()`
  y no deja que lo haga axios (mandaría `estado[]=A&estado[]=B`, que hoy también anda pero depende de
  cómo esté configurado el parser de query de Express y no se ve en ningún lado).
- **Las tarjetas del Inicio siguen funcionando igual de finas**: un `?estado=X` abre SU pestaña y queda
  elegido dentro de ella (`vistaDe()`), así que el enlace no pierde precisión.
- **La bandeja vacía ofrece la salida donde está el ojo**: el mensaje «No tenés pedidos esperando tu
  decisión» lleva un botón que nombra lo que hay del otro lado («Ver los 7 pedidos en curso»), y solo
  aparece si de verdad hay algo. Las pestañas ya muestran el número, pero el que mira una tabla vacía
  está mirando la tabla, no la barra de arriba.
- **`useBuscarLotes`** (en `hooks/`) alimenta el selector: pide `GET /stock` de a 30 ítems y aplana a
  lotes, **descartando los de `disponible === 0`**. El sistema anterior ofrecía lotes agotados y de ahí
  salen sus saldos negativos. Como el combo busca contra el servidor, `EgresoLineas` recibe
  `lotesIniciales` (los del propio pedido): sin ellos un lote ya elegido aparecería en blanco — y encima
  puede estar en cero justamente porque **este** pedido lo reservó.
- **La etiqueta del lote es `descripción` + la NOTA resaltada + `disp. N unidad · fuente` en gris**
  (2026-07-30; la nota se sumó el 2026-08-07). Ni la
  fecha ni el número de ingreso: el selector viejo los traía y solo alargaban la línea — para elegir de
  dónde sale el material lo que decide es la fuente, que es de quien hay que rendir la plata. El número
  sigue estando donde importa (el diálogo de la foto y la ficha del pedido). No reponerlos.
- **La observación del LOTE es lo único que distingue dos lotes del mismo ítem** (comparten código,
  descripción y foto), así que se muestra en TODOS lados. Es del
  **lote**, no de la línea de egreso, que no lleva observación propia a propósito.
  - En el **selector** va en `ComboboxOption.nota`, que el combo dibuja como **etiqueta con fondo**
    (`EtiquetaOpcion`), en la lista y también en el botón cerrado. Antes iba entre paréntesis dentro
    del `label`, en el mismo tono que el resto, y se leía como parte del nombre del ítem — o sea que
    no cumplía su única función. Si el resaltado fuera solo de la lista desaparecería justo al
    elegir, que es cuando conviene seguir viendo cuál se eligió.
    **La etiqueta es NEUTRA (gris), no del color de acción**: la fila resaltada de la lista se pinta
    con ese mismo color, así que una etiqueta primaria quedaba color sobre color y desaparecía justo
    en la opción que se está mirando. Sobre la fila resaltada invierte al par `accent`/
    `accent-foreground`, igual que la descripción.
  - En **texto** va como `DESCRIPCIÓN (nota)` vía `descripcionConNota()` (`egresos.types.ts`), la
    misma convención con la que la nota de ingreso imprime la suya. La usan el título del diálogo de
    la foto, la ficha, el modo entrega (ver más abajo) y el PDF de la solicitud. Mostrarla en uno solo
    deja al que ENTREGA sin el dato que tuvo el que pidió.
  - **Límite conocido**: el buscador del servidor no la mira (`q` va contra código y descripción del
    ítem); haría falta su propio índice GIN. El filtro local de cmdk sí (está en `textoCmdk`).
- **El lote muestra su FOTO**: miniatura en cada opción de la lista desplegada y junto a la
  línea elegida, ampliable en un diálogo (`FotoLote` en `EgresoLineas`). Sirve para no confundir ítems
  de descripción casi igual. Es la foto de **catálogo del ítem** (la foto por lote se eliminó el
  2026-10-20). Viaja en `GET /stock` y en `GET /egresos/:id`,
  y se vuelven URL absoluta con `urlArchivo()` (las estáticas van fuera del prefijo de la API). El soporte
  es del `ComboboxField` compartido (`ComboboxOption.imagen`): si **alguna** opción trae foto, las que no
  muestran un marco vacío del mismo tamaño para que las filas no queden en zigzag.
  **La ficha del pedido también la muestra**, como primera columna de la tabla de líneas
  (`MiniaturaLote` en `EgresoFormPage`, `size-10`, sin rótulo en el encabezado — la miniatura se
  explica sola). Usa la misma foto; sin ella dibuja un marco vacío del mismo tamaño para
  que las filas no cambien de alto.
  **El botón cerrado del combo NO lleva miniatura**: lo haría más alto que los campos vecinos y
  desalinearía toda la fila. `FotoLote` va **fuera del grid**, como bloque flex de la tarjeta, y mide
  `size-16` = 64 px: el alto exacto de un campo con su rótulo (20 + 8 + 36), así llena la tarjeta de
  arriba abajo sin desalinear nada. Dentro del grid gastaba una columna de ~115 px para dibujar 36.
- **Los estados en curso son UNA serie: «Pendiente de envío / de aprobación / de entrega»** (elegido por
  el usuario el 2026-07-30). Cada uno nombra el paso que falta, en el registro formal de la institución.
  **Si cambiás uno, cambiá los tres**: que dos sigan un patrón y el tercero otro es exactamente lo que
  hace que un estado se lea como de otro sistema. Rige también en los títulos de las tarjetas del inicio.
- **La palabra «borrador» NO se le muestra al usuario**: hablaba del documento en vez del paso pendiente
  y sonaba a algo sin terminar. **El enum de la BD sigue siendo `BORRADOR`** —renombrarlo costaría una
  migración sin ganancia— así que la palabra vive en el código y en los comentarios, pero no en pantalla:
  revisá los toasts y los diálogos si tocás esto.
- **Dos juegos de etiquetas de estado**: `ESTADO_LABEL` es la de los badges y `ESTADO_DETALLE` la
  explícita, que nombra a QUIÉN espera el pedido («Esperando al aprobador de unidad») — va en el selector
  de filtros y en el campo Estado del PDF, que se lee sin el contexto de la pantalla.
- **Las columnas que serían siempre iguales no se muestran**: al `solicitador` se le oculta *Solicitante*
  (su alcance son solo SUS pedidos, así que repetiría su nombre en cada fila) y a quien ve un solo
  almacén se le oculta *Unidad*. El `colSpan` de los estados vacíos se calcula sumando las condicionales
  — si agregás una columna, actualizá esa cuenta.
- **Vocabulario: «aprobador de unidad», NO «jefe de unidad»** (2026-07-30) — es como se llama el rol
  en el sistema (`Rol.aprobador`). Rige en toda la UI: estado, historial, botón *Enviar a aprobador
  unidad*, toasts. **El PDF es la excepción**: su pie de firmas dice «Jefe de Unidad» porque replica el
  documento oficial del sistema anterior. **Se cambió a «Aprobador de Unidad» el 2026-07-30** por pedido
  del usuario, y el pie pasó de 4 casillas a **3**: *Aprobador de Unidad · Encargado de Almacenes ·
  Recibí conforme*. La casilla «Solicitante» se quitó porque quien pide es quien recibe — su nombre
  salía dos veces en el mismo pie, y una tercera arriba en el bloque de datos.
- **Sin aprobador no hay pedido** (2026-12-07, pedido del usuario): crear y enviar (también reenviar)
  exigen que la unidad tenga aprobador ACTIVO, propio o por delegación (`exigirAprobadorActivo`,
  `common/scope/unidad-aprobadora.ts`, 409). El formulario lo avisa en rojo y deshabilita crear, y
  `EnviarDialog` ya no deja enviar. Editar un pedido existente sí se puede. El seed crea un
  `aprob.xxx` por unidad raíz (`sembrarAprobadores`, en el almacén `SEED_APROBADORES_ALMACEN`, default
  OFNAL). Lo que dice más abajo de «deja enviar» quedó sin efecto.
- **Enviar pide confirmación y NOMBRA al destinatario** (`EnviarDialog`, compartido por la ficha y el
  listado): enviar no tiene vuelta atrás —el solicitante ya no puede editar ni cancelar— así que no se
  dispara de un clic. El destinatario sale de **`GET /usuarios/mi-aprobador`** (el aprobador activo de
  MI unidad; abierto al `solicitador` aunque no lea el padrón, porque es de su propia unidad y devuelve
  una sola persona). Si la unidad no tiene aprobador activo el diálogo lo advierte en rojo pero **deja
  enviar**: el backend tampoco lo impide y el pedido queda esperando, que es la regla acordada (no hay
  suplencia).
- **Si la validación falla, se avisa**: `handleSubmit(guardar, avisarInvalido)` saca un toast diciendo
  qué falta, y `EgresoLineas` pinta el error del arreglo (ej. «Agregá al menos un ítem»), que no lo
  pinta ningún campo. Sin las dos cosas el botón *Guardar* parecía no hacer nada cuando el problema
  estaba en las líneas, más abajo en la página.
- **Al crear, se vuelve al LISTADO** (`navigate("/egresos")`, 2026-08-03). Antes se quedaba en la
  ficha del pedido recién creado y se leía como que el botón no había hecho nada. El listado
  además es donde viven las acciones del borrador (enviar, editar, descartar). El pedido nuevo
  aparece arriba de todo: el orden es `createdAt desc` y el `solicitador` no tiene bandeja, así
  que el filtro `pendientesMios` arranca apagado para él y no se lo esconde.
- **Al crear hay DOS botones** (2026-10-28, pedido del usuario): **«Guardar y enviar al aprobador»**
  (el principal: lo normal es armar el pedido y mandarlo) y **«Guardar sin enviar»** (queda pendiente
  de envío). Los dos vuelven al listado. El primero abre el mismo `EnviarDialog` que nombra al
  destinatario, y **confirma ANTES de crear** (`crearPedido`): cancelar no deja un pedido creado que
  nadie pidió. Si se crea pero el envío falla (sin disponible), va igual al listado, con el error y
  un aviso de que quedó pendiente de envío (`onGuardadoSinEnviar`). Por eso el toast de éxito de
  `useCrearEgreso` se dejó en quien llama: «falta enviarlo» sería falso en el camino con envío.
  **Al EDITAR (pendiente de envío o devuelto) es el mismo par**, al pie, y también vuelve al listado;
  en un devuelto el principal dice «Guardar y reenviar al aprobador». El botón «Enviar» de arriba
  se quitó: mandaba el pedido SIN los cambios del formulario que no se habían guardado. El
  `EnviarDialog` recibe `guardarPedido` (crea o actualiza y devuelve el id) y el toast de
  `useActualizarEgreso` también pasó a quien llama.
- **Las acciones del borrador viven en el LISTADO, no en la ficha**: editar (✏), enviar (➤) y descartar
  (🗑) son iconos de fila, y solo aparecen si el borrador es PROPIO (`egreso.solicitante.id === user.id`,
  lo mismo que exige el backend — un admin ve borradores ajenos y tampoco puede tocarlos). En la ficha
  quedan únicamente los pasos del circuito: *Guardar sin enviar* y *Guardar y enviar*, al pie.
- **La cabecera de la ficha NO repite unidad/almacén/solicitante**: eso vive en el bloque de datos, que
  va FUERA del `<form>` para verse igual en edición y en lectura. Un pedido sin número muestra
  «Pedido» a secas, no «Pedido —».
- **El historial se ve DESDE el listado**, con un ícono ⏱ «Ver historial» en cada fila que abre un panel
  lateral (`HistorialSheet`, sobre el `Sheet` de shadcn). Ver quién movió el pedido es lo que más se
  consulta y antes costaba entrar a la ficha. El panel **se monta recién al abrirse**: el historial no
  viaja en el listado (`GET /egresos` devuelve la forma liviana), así que pide el detalle — montarlo
  siempre dispararía una consulta por fila. La línea de tiempo vive en `HistorialEgreso` y la comparten
  el panel y la ficha: el dato es uno solo y tiene que contarse igual en los dos lados.
- **Arriba del historial va la tarjeta «AHORA»** (2026-12-14, pedido del usuario): punteada y en ámbar
  (roja si no hay nadie designado), dice con quién está el pedido, qué falta y desde hace cuánto (`espera`).
  Sin ella, la última tarjeta («SOLICITANTE · Envió…») se leía como que el pedido seguía con el solicitante.
  No sale en los cerrados. `TarjetaAhora` en `HistorialEgreso`; la recibe del detalle vía `HistorialSheet`.
- **El historial narra ACCIONES, no estados** (`describirPaso` en `egresos.types.ts`): cada renglón
  dice qué hizo la persona («Aprobó el pedido») y a quién le queda la pelota («pasa al almacén»), y se
  deriva de la transición `estadoAnterior → estadoNuevo`. Antes mostraba solo el estado nuevo, así que
  se leía «Esperando entrega · PEDRO FERRANO» — que describe dónde quedó el pedido pero omite lo único
  que importa del renglón: que Pedro lo aprobó. Se dibuja como línea de tiempo; los pasos que frenan el
  circuito (rechazo y anulación) llevan el punto en rojo.
- **El disponible se muestra como un campo más, pegado a Cantidad** (rótulo arriba, valor en negrita en
  un renglón de la misma altura), no como una nota gris al costado: es el dato contra el que se escribe
  la cantidad. Se pone **en rojo apenas lo pedido lo supera**, con un aviso corto. Es solo un aviso —
  quien rechaza sigue siendo el backend al guardar (`validarDisponibilidad`), porque el disponible
  puede haber cambiado mientras se llenaba el formulario.
  **Al EDITAR un pedido, el disponible de sus líneas lo calcula el backend** (`detalles[].disponible`
  de `GET /egresos/:id`, `conDisponible()`): saldo menos lo reservado por los DEMÁS pedidos, la
  misma cuenta de `validarDisponibilidad`. El de `GET /stock` no sirve ahí porque ya le resta la
  reserva de este mismo pedido: hasta el 2026-10-28 un lote de 820 con 10 pedidos se veía
  «disp. 810», y pedir 815 salía en rojo aunque el backend lo aceptaba. Por eso en `EgresoLineas`
  los `lotesIniciales` se cargan ÚLTIMOS en el mapa de opciones: su disponible le gana al de la
  búsqueda.
- **Un lote NO puede repetirse en dos líneas** (el mismo ÍTEM sí, desde lotes distintos). Si se repitiera,
  cada línea mostraría el disponible entero sin descontar lo que pide la otra y se podría pedir el doble
  de lo que hay. Se sostiene en tres lugares: el backend lo rechaza (`validarDisponibilidad`, la barrera
  real), el `superRefine` de `egresos.schema.ts` lo marca en la línea culpable, y `opcionesPara(indice)`
  de `EgresoLineas` directamente **no ofrece los lotes tomados por las otras líneas** — que es lo que
  evita llegar al error.
- **Quitar una línea es una «X» en la esquina de la tarjeta**, no un 🗑 en la fila: así no gasta una
  columna del grid (se la queda el selector de lote, que es el que más texto necesita) ni entra en la
  alineación de los inputs. **`IngresoLineas` sigue el mismo patrón** desde el 2026-07-31, para que los
  dos formularios de líneas se vean hermanos: la «X» cae sobre la columna Subtotal, así que esa celda y
  el pie del Total llevan `pr-7` para dejarle lugar (antes el 🗑 vivía dentro de la celda y el Total
  descontaba su ancho con `pr-11`).
- **El botón «Agregar ítem» va DEBAJO de las líneas, a todo el ancho**, en los dos formularios: es donde
  el ojo termina de leer la última fila. Punteado y **sin relleno sólido**, para leerse como «acá se
  agrega otra» sin competir con el submit, que es el único macizo.
  **Sus clases viven en `BOTON_AGREGAR_LINEA` de `lib/utils.ts`** (2026-08-07). Antes estaban copiadas
  en los dos archivos con una nota pidiendo acordarse de tocar los dos; ahora no hay de qué acordarse.
  **Va en ÁMBAR y no en el primario** (pedido del usuario): en modo oscuro `--primary` (`oklch(0.432)`)
  es MÁS OSCURO que el panel donde cae el botón (~`0.235`), y como acá el color se usa de **texto y
  borde** —no de relleno, como en «Guardar»— el botón se perdía. En claro nunca falló, porque ahí el
  primario sí contrasta contra el blanco: por eso el problema aparecía en una sola mitad del tema.
  ⚠️ El ámbar ya significa otras dos cosas —«editar» en `TONO_ACCION`, y «esto espera tu atención» en
  los badges y las tarjetas del inicio—, así que acá está usado como color de MARCA del botón, no como
  aviso. Si algún día hace falta un amarillo que de verdad alerte, este es el que primero le compite.
- **Entregar es edición INLINE en la misma tabla de la ficha, y ya viene ABIERTA** (2026-10-13 el
  inline, en vez del modal `EntregaDialog`; 2026-10-29 lo de abierta, pedido del usuario). Hasta esa
  fecha había un botón «Entregar» arriba que recién abría el modo entrega, y **se leía como que ese
  botón ya entregaba**: no se veía que primero se ajustan las cantidades. Ahora, si el usuario puede
  entregar (`entregando = puedeEntregar`), la tabla llega con la columna **«A entregar»** editable,
  el saldo del lote bajo cada ítem y un recuadro de dos pasos numerados (1. revisá las cantidades,
  2. «Confirmar entrega», al pie). No hay botón para entrar ni para cancelar el modo.
  - **Aprobar, Confirmar entrega y Rechazar van al PIE de la ficha**, debajo de lo que se decide —
    como Guardar y enviar en el formulario. Arriba quedan Historial, Ver PDF, Anular y Desistir.
  - `cantidadesEntrega` guarda **solo lo que el responsable cambió**; lo demás vale lo pedido
    (`aEntregar`). Así no hay que inicializar en un efecto (el lint lo rechaza).
  - **Confirmar entrega abre un diálogo** antes de mover stock, y si alguna línea sale con menos de lo
    pedido la nombra («195 de 200»): un número mal tipeado no pasa de largo. Con el botón a la vista
    y sin paso previo, entregar de un clic era demasiado fácil.
  - **Los avisos van PEGADOS a la fila** (2026-10-13, probado primero como cartel arriba y
    descartado: con varias líneas no decía CUÁL): «No puede superar lo pedido (N)» en rojo, que
    además deshabilita el botón, y «N menos de lo pedido» en ámbar, que solo informa.
- **Toda mutación invalida `stock` y `kardex`** además de `egresos` (`useInvalidarEgresos`): crear,
  editar, enviar, rechazar y descartar mueven la RESERVA, y entregar/anular mueven el saldo. Sin eso el
  disponible que ve el solicitante queda viejo.
- **Impresión** (`lib/solicitud-pdf.ts` + `hooks/useSolicitudPdf.ts`): «SOLICITUD DE MATERIALES Y/O
  SUMINISTROS DE ALMACEN», hermana de la nota de ingreso — misma base de `lib/pdf.ts`, mismo membrete
  (con la fecha de ENVÍO bajo el número, que es de la que sale su gestión), mismos estilos y hoja Carta
  apaisada de 724 pt útiles. Columnas del reporte anterior: `Nº · Código · Descripción · Fuente ·
  Partida · Unidad · Cant. solicitada · Cant. despachada`. **El recuadro «Programa» NO va**: la
  categoría se eliminó. El pie imprime los nombres de quienes ya actuaron (solicitante, jefe de unidad
  —sale del historial—, encargado) sobre líneas para firmar a mano. Un ANULADO lleva marca de agua.
  **Solo la imprimen `responsable_almacen`, `admin` y `super_admin`** (`egresosImprimir`), NO el
  solicitante ni el aprobador de unidad: el documento oficial lo emite el almacén. Ojo: eso **oculta el
  botón, no es una barrera** — el PDF se arma en el navegador con datos que `GET /egresos/:id` ya
  devuelve, así que no hay endpoint que proteger.
  Se abre en una **PESTAÑA nueva**, como todos los PDF del sistema (ver abajo).
  **Solo se ofrece en `ENTREGADO` o `ANULADO`** (2026-10-13, pedido del usuario — antes se podía
  desde que el pedido tenía número, pensado como lista de picking previa a la entrega). El usuario
  prefirió que sea el comprobante de lo que YA salió del almacén, no una lista de qué ir a buscar.
  `ANULADO` sigue ofreciéndolo porque siempre viene después de `ENTREGADO` (la máquina de estados no
  permite anular antes) y conserva la marca de agua ya descrita arriba. Mismo chequeo de estado en
  dos lugares — la ficha del pedido y el listado, que tienen el mismo botón cada uno por su lado.

**TRASPASOS entre almacenes — versión mínima** (2026-10-29, pedido del usuario: hay almacenes que
se cierran y su material tiene que pasar a otro). Backend `modules/traspasos/`, frontend
`features/traspasos/` (`/traspasos`, `/traspasos/nuevo`, `/traspasos/:id`) y la «Nota de traspaso»
en PDF (`lib/nota-traspaso-pdf.ts`). Lo mínimo acordado: **inmediato** (sin aprobación ni
confirmación de recepción), **solo el `super_admin`** registra (`traspasosEscribir`), **sin
anulación**, de uno, varios o todos los lotes («Elegir todo el almacén»). Lo leen además admin y el
responsable/observador de los almacenes que entregan o reciben (el scope mira origen **o** destino).

- **Cómo queda en la base**: por cada línea, el lote de origen baja su saldo (UPDATE condicional,
  como la entrega) con una SALIDA en su kardex, y en el destino **nace un lote nuevo** con el mismo
  ítem, precio, fuente y observación, con una ENTRADA. `TraspasoDetalle` liga los dos lotes. Así el
  valor y la fuente no cambian y el reporte nacional sigue cuadrando.
- **El lote nuevo cuelga de un INGRESO PORTADOR** (`Ingreso.traspasoId`): uno por cada ingreso de
  origen, con sus respaldos copiados (proveedor, C31, factura…), **sin número** y fuera del listado y
  del reporte de ingresos (`armarWhere` filtra `traspasoId: null` — si no, el reporte nacional
  contaría dos veces lo traspasado). Existe para que stock, egresos, kardex y reportes traten el
  lote como cualquier otro sin saber nada de traspasos. **No se edita ni se anula** por la vía de
  ingresos (400). El ingreso de ORIGEN tampoco se puede anular después: su lote ya no tiene el saldo
  entero, igual que si hubiera salido por un egreso.
- **Solo se traspasa lo DISPONIBLE** (`saldo − reservado`, la misma `reservadoPorLote` de stock y
  egresos, leída dentro de la transacción después de bloquear los lotes `FOR UPDATE ORDER BY id`).
  Un traspaso nunca se lleva material que un pedido ya comprometió: para vaciar un almacén hay que
  resolver antes sus pedidos en curso. La pantalla lo avisa y muestra la columna Reservado.
- **Correlativo propio por almacén de ORIGEN + gestión** (`bloquearSerie(tx, 'traspasos', …)`,
  serie 3). Consecuencia aceptada: dos traspasos de orígenes distintos pueden llegar al mismo destino
  con el mismo número; las columnas Origen y Destino del listado los distinguen.
- **El origen puede estar dado de baja** (el caso del cierre); **el destino no**.
- **El documento de un lote** sale de `documentoDeLote()` (`lib/formato.ts`): `ingreso 001-2026` o
  `traspaso 001-2026`. Lo usan el selector de lotes del egreso, la ficha del pedido y el stock
  («Trasp. 001-2026»); `GET /stock` y `GET /egresos/:id` traen `ingreso.traspaso` para eso.
- **Kardex**: el documento de un movimiento de traspaso es el traspaso (va antes que el ingreso
  portador, que no tiene número); en el reporte el origen es **«T»** y el detalle «A almacén» /
  «DESDE almacén».
- La transacción lleva **timeout de 5 min**: el cierre de un almacén grande son miles de escrituras.
- Cerrar el almacén en sí (reasignar o dar de baja a sus usuarios, desactivarlo) sigue siendo a
  mano, después del traspaso. **Pero desde el 2026-11-11 un almacén solo se da de baja VACÍO**
  (`AlmacenesService.validarCierre`, 409): sin pedidos sin cerrar —incluidos los sin enviar, que
  reservan—, sin lotes con saldo y sin usuarios activos con ese almacén. Los observadores NO
  bloquean (mirar un almacén cerrado sirve para auditarlo). Responde todo lo pendiente de una vez.
  Corre en las DOS vías de baja: `remove` (el botón) y `update` con `activo: false` (el checkbox
  del formulario) — es fácil olvidarse de la segunda, como pasó con `activar` en usuarios. El
  orden importa: primero los pedidos, porque el traspaso solo mueve lo disponible.

**BAJA DE BIENES — versión mínima** (2026-12-14, Capítulo VI del Manual de Administración de
Almacenes, ver `docs/pendientes.md` §0.1). Cerraba una brecha reglamentaria real: hasta esta fecha
el saldo de un lote solo bajaba por un Egreso (lo retira un solicitante) o un Traspaso (va a otro
almacén) — no había forma de registrar que algo se perdió, se venció o se rompió **sin que saliera
por ninguno de los dos**, que es justamente lo que exige el manual para mermas, vencimientos,
hurto/robo/pérdida fortuita, inutilización/obsolescencia, siniestros y disposición definitiva
(`CausalBaja`). Backend `modules/bajas/`, frontend `features/bajas/` (`/bajas`, `/bajas/nuevo`,
`/bajas/:id`). Calcada casi 1:1 de `TraspasosService` —mismo bloqueo de lotes, mismo «solo se toca
lo DISPONIBLE», mismo patrón de correlativo— salvo que **no crea un lote nuevo en ningún lado**:
solo descuenta.

- **El sistema registra el trámite YA RESUELTO afuera, no lo tramita.** Igual que un Ingreso
  registra una compra ya adjudicada sin tramitar el proceso de compra: la Resolución
  Administrativa, el acta de la comisión de destrucción, la denuncia policial o el aviso a la
  aseguradora que pide cada causal del manual se resuelven por fuera del sistema, y acá solo se
  referencian en `Baja.respaldo` (texto libre, obligatorio) + `Baja.motivo` (narrativo,
  obligatorio). **Se descartó modelar un flujo interno con campos propios por causal** (Nº de
  denuncia, aseguradora avisada, Nº de Resolución…): hubiera duplicado adentro del sistema trámites
  administrativos que ya pasan por otras áreas (Asesoría Legal, la aseguradora, la Policía) y que
  esta primera versión no necesita automatizar — se agrega si hace falta.
- **Registrar es del `responsable_almacen` del almacén (+ admin/super_admin)**, el mismo criterio
  que Ingresos y NO el de Traspasos (`super_admin` únicamente): una baja es una operación de rutina
  del almacén (una caja de semilla vencida, un bulto mojado), no un cambio estructural como cerrar
  un almacén entero — exigir que la única cuenta `super_admin` del sistema la registre en los 9+
  almacenes hubiera sido un cuello de botella. Lectura además para `observador_almacen`.
- **Solo se da de baja lo DISPONIBLE** (`saldo − reservado`, la misma cuenta de stock/egresos/
  traspasos): una baja nunca toca material que un pedido en curso ya tiene comprometido, aunque acá
  el motivo no sea cuidar un destino sino no dejar a un pedido ya aprobado sin stock.
- **Reusa `TipoMovimiento.SALIDA` del Kardex**, no se agregó un tipo nuevo: `MovimientoKardex.bajaId`
  (nullable, igual patrón que `traspasoId`) es lo que distingue una baja de un egreso, y como
  `KardexService.signo` y el `SIGNO` en SQL de `CierresService` ya resuelven `SALIDA` a `-1` **sin
  mirar de qué documento viene**, no hubo que tocar ninguna de las dos funciones. A diferencia de un
  traspaso, una baja SÍ cuenta como consumo real en los Cuadros 5/6 (no se resta aparte): el bien se
  perdió de verdad, no cambió de almacén.
- **Correlativo propio por almacén + gestión** (serie `bajas`, clave 6 de `bloquearSerie`), formato
  `LPZ-00001-2026` como cualquier documento. El Kardex lo muestra con el origen **«B»** (sumado a
  I/E/R/T) y el detalle **«BAJA: ‹causal›»**.
- `ETIQUETA_CAUSAL_BAJA` (`common/bajas/etiqueta-causal.ts`) es el ÚNICO lugar del backend con el
  nombre legible de cada causal — lo usan el motivo que queda en el Kardex y el detalle del reporte;
  el frontend lleva su propia copia (`CAUSAL_BAJA_LABEL` en `bajas.types.ts`), mismo patrón que las
  etiquetas de estado de Egresos (no hay paquete compartido entre back y front en este monorepo).
- **Sin PDF propio todavía** (se descartó para esta primera entrega): el listado + la ficha + el
  Kardex alcanzan para auditar. Se agrega si hace falta un comprobante para archivar junto a la
  Resolución física, igual que a Traspasos tampoco le hizo falta hasta ahora.
- **No se edita ni se anula**, igual que un Traspaso: un error se corrige dando de alta una baja
  nueva (y, si corresponde, una corrección administrativa aparte) — no hay por ahora un caso de uso
  que lo pida.
- Pendiente para una próxima vuelta, si el encargado lo pide: PDF del acta, y los puntos 0.2-0.4 de
  `docs/pendientes.md` (inventario físico, faltantes/sobrantes, stock mínimo/máximo), que son
  decisiones de negocio distintas y no bloquean esto.

**CONTEO FÍSICO de inventario** (2026-12-15, Art. 119 D.S. 0181 / 5.1-5.3 del Manual de
Administración de Almacenes, ver `docs/pendientes.md` §0.2). Cierra la otra mitad de la brecha
reglamentaria que dejó abierta el cierre de gestión «sin recuento» (2026-11-16): ahora SÍ hay un
camino en el sistema para comparar lo que dice el stock contra lo que se cuenta a mano, aunque el
cierre en sí sigue sin exigirlo. Backend `modules/conteos-fisicos/`, frontend
`features/conteos-fisicos/` (`/conteos-fisicos`, `/conteos-fisicos/nuevo`, `/conteos-fisicos/:id`).

- **Por ÍTEM, no por lote**: físicamente no se puede distinguir de qué ingreso viene cada unidad en
  el estante, así que `ConteoFisicoDetalle` guarda, por ítem, `cantidadSistema` (la SUMA de los
  saldos de todos sus lotes en ese almacén, congelada al momento de registrar — recalculada por el
  backend, no confía en lo que mandó el frontend) contra `cantidadFisica` (lo contado). La
  diferencia (`cantidadFisica − cantidadSistema`) se deriva, no se guarda — igual que el total de un
  Traspaso.
- **Es puramente DIAGNÓSTICO: no mueve stock ni Kardex por sí mismo.** Registrar un conteo es tan
  inocuo como mirar la pantalla de Stock; lo único que hace es dejar la comparación asentada con
  fecha y firma. Encaja con los recuentos «sorpresivos» del manual: no frena ingresos ni egresos
  mientras se cuenta.
- **Puede ser PARCIAL**: se arman las líneas agregando ítems uno por uno (buscador que reusa
  `GET /stock?conSaldo=false`, sin endpoint propio de búsqueda), no hace falta declarar el almacén
  entero. Un recuento sorpresivo de 5 productos es un conteo tan válido como uno completo.
- **Registrar es del `responsable_almacen` del almacén (+ admin/super_admin)**, mismo criterio que
  Ingresos y Bajas. Lectura además para `observador_almacen`. Correlativo propio por almacén +
  gestión (serie `conteosFisicos`, clave 7 de `bloquearSerie`).
- **Las diferencias se resuelven en el módulo que corresponde, no acá**, con un atajo desde la ficha
  del conteo:
  - **Faltante** (`diferencia < 0`) → **«Resolver»** (2026-12-15, Manual 5.3: el encargado
    lo REPONE en 48 horas o presenta DESCARGOS — la baja no es la única salida). El diálogo
    registra `ConteoFisicoDetalle.resolucion` (`REPOSICION` | `DESCARGO`) + observación
    obligatoria + quién (cuenta y asignación) y cuándo, vía `POST
    /conteos-fisicos/:id/detalles/:detalleId/resolver-faltante` (una sola vez, condicional a que
    siga pendiente → 409). **La reposición NO mueve stock**: el sistema nunca dejó de contar ese
    material; lo que se registra es que volvió al estante. El plazo (`plazoReposicion` = fecha del
    conteo + 48 h, derivado) se muestra en un aviso ámbar/rojo en la ficha, **informa y no
    bloquea**: una reposición tardía igual se registra. Si el descargo es una baja, el botón
    secundario «Dar de baja» abre `/bajas/nuevo` con el ítem buscado y el
    respaldo («Conteo físico Nº X/2026») precargados en la URL (`?q=&sugerida=&respaldo=`,
    leídos por `BajaFormPage` al montar), y después se registra el descargo citando la baja. La
    causal y a qué LOTE se le resta la queda eligiendo el
    usuario: el conteo es por ítem, la Baja sigue siendo por lote. **Cero cambios en el módulo
    `bajas`** — es el mismo formulario de siempre, solo con tres campos precargados.
  - **Sobrante** (`diferencia > 0`) → diálogo «Reingresar sobrante» que pide la fuente de
    financiamiento y llama a `POST /conteos-fisicos/:id/reingresar-sobrante`. Este SÍ escribe: crea
    un `Ingreso` real (`Ingreso.conteoFisicoId`), con número normal en la MISMA serie que cualquier
    ingreso del almacén —**a diferencia del portador de un traspaso o la carga de saldos
    iniciales, no se esconde**: es un hecho real y auditable, solo que **sin proveedor ni
    respaldos** (nadie puede certificarlos) y **a precio SIEMPRE Bs 0,00** (lo exige el manual, para
    no inventar un costo y no inflar el valor institucional con algo que «apareció» — un precio en
    cero ya neutraliza cualquier total de dinero sin necesidad de ocultarlo). El lote nuevo lleva
    `observacion: "REINGRESO"` (se imprime junto al ítem, como cualquier nota de lote) y la cabecera,
    `"REINGRESO — SOBRANTE DETECTADO EN CONTEO FÍSICO Nº X/2026"`. **No reusa
    `IngresosService.create()`** (que exige los respaldos que acá no existen): escribe el `Ingreso`
    directo con Prisma dentro de `ConteosFisicosService`, mismo patrón que ya usan
    `TraspasosService` y `SaldosInicialesService` para sus propios «ingresos especiales». Sí respeta
    `exigirGestionAbierta` (mueve Kardex de verdad) y exige que el ítem pertenezca a ESE conteo (400
    si no). La ficha muestra lo ya reingresado por ítem (`detalles[].reingresado`, sumado de los
    ingresos CONFIRMADOS con ese `conteoFisicoId`) y solo ofrece reingresar lo que falta.
- **«Reporte de faltantes y sobrantes»** (2026-12-15, Manual 3.2 j: para consideración del Jefe de
  la Unidad Administrativa): botón en la ficha del conteo, PDF Carta vertical
  (`features/conteos-fisicos/lib/faltantes-sobrantes-pdf.ts`). Lista solo las filas con diferencia
  con su situación (repuesto / descargo / reingresado / pendiente con el plazo), resume las que
  cuadran y cierra con firmas Encargado de Almacén · Jefe de la Unidad Administrativa.
- **Verificado por API sobre una copia de la base** (2026-12-15): ingreso de prueba con dos ítems,
  conteo con un faltante y un sobrante, reingreso del sobrante (precio 0, visible en el listado de
  ingresos y en Stock/Kardex con el saldo correcto), las cinco validaciones de alta (sin ítems,
  ítem repetido, ítem inexistente, cantidad negativa, sin observación), el 400 de reingresar un ítem
  ajeno al conteo, el 409 de una fuente inexistente (vía `PrismaExceptionFilter`), y el aislamiento
  de scope/rol (responsable de otro almacén → 404; solicitador → 403).
- **Pendiente, si el encargado lo pide más adelante**: el atajo de Baja solo sugiere texto, no abre
  ya con el lote marcado — podría mejorarse si en la práctica siempre hay un único lote candidato.
  Resolver un faltante no se deshace (no hubo pedido; se agrega si hace falta).

**STOCK MÍNIMO Y MÁXIMO por ítem** (2026-12-15, Art. 5.4 del Manual de Administración de Almacenes,
ver `docs/pendientes.md` §0.4 — reabre una decisión que antes estaba cerrada como «no hace falta»).
Modelo nuevo `LimiteStock` (`stock_minimo`/`stock_maximo`, los dos opcionales e independientes:
se puede fijar solo uno de los dos, o ninguno). Sin módulo propio: vive dentro de `modules/stock/`
y `features/stock/`, porque es donde ya se ve ítem + almacén + saldo juntos.

- **Por ÍTEM + ALMACÉN, no un valor global**: el stock ya es independiente por almacén, así que el
  límite también — la Oficina Nacional puede necesitar 500 unidades de un ítem y una regional, 20.
  `@@unique([almacenId, itemId])`.
- **`GET /stock` resuelve el límite SOLO si hay un almacén ÚNICO** en la consulta (`almacenUnico()`,
  nuevo helper en `common/scope/almacenes-permitidos.ts`, misma intersección scope∩query que ya
  hacía `filtroAlmacen`): si la fila suma varios almacenes (ej. admin mirando «todos»), no hay
  contra qué comparar y `stockMinimo`/`stockMaximo`/`bajoMinimo`/`sobreMaximo` vuelven `null`/`false`
  en silencio — nunca un error, simplemente no hay indicador que mostrar.
- **Es puramente informativo: no bloquea nada.** No frena un Ingreso que deja el saldo por debajo
  del mínimo ni uno que lo supera — exigir eso no lo pidió el usuario y complicaría casos legítimos
  (una compra grande de fin de año, a propósito, por encima del máximo). Solo alimenta el indicador.
- **Configurar es una acción en la pantalla de Stock** (`LimiteStockDialog`), no un catálogo aparte:
  un ícono «Configurar límites» por fila, visible solo con un almacén único resuelto Y para quien
  puede escribir (`stockLimitesEscribir`: `responsable_almacen` + `admin` + `super_admin`, mismo
  criterio que Ingresos/Bajas/Conteos — rutina del almacén, no un cambio estructural). El `PUT
  /stock/limite` reemplaza los DOS valores enteros (no es un PATCH parcial): dejar un campo vacío en
  el diálogo limpia ese límite, no lo deja como estaba. Rechaza con 400 si el máximo queda menor que
  el mínimo.
- **El aviso es solo un indicador en Stock**: un badge «Bajo mínimo» / «Sobre máximo» en la fila del
  ítem y un filtro «Solo bajo mínimo» (mismo criterio de disponibilidad que el botón de configurar:
  solo se ofrece con un almacén único resuelto). **Se descartó** sumarlo a los reportes oficiales
  «Estado de almacenes» (su formato ya está fijado por la institución, 2026-08-03) y una tarjeta en
  el Inicio — ninguna de las dos se pidió; agregarlas después es aditivo si hace falta.
- `LimiteStock` **no es un documento firmado**: no pasa por `AsignacionUsuario`/`FIRMA` como Ingreso,
  Egreso, Baja, Traspaso o ConteoFisico — es una configuración, mismo criterio simple que
  `ConfiguracionSistema.actualizadoPorId` o el interruptor `Almacen.requiereAutorizacion`.
- **Verificado por API sobre una copia de la base** (2026-12-15): ingreso de prueba, límite fijado
  con `bajoMinimo` reflejado correctamente en `GET /stock`, filtro `soloBajoMinimo` (acota con
  almacén único, se ignora en silencio sin él), validación de máximo menor que mínimo (400), ítem
  inexistente (404), limpieza de un límite (`null`/`null`), y el aislamiento de scope/rol
  (`responsable_almacen` de otro almacén no puede forzar el ajeno vía el DTO; `solicitador` → 403).

**EXISTENCIAS SCIPA — datos de otro sistema** (2026-12-01). SCIPA es el sistema de PRODUCCIÓN DE
SEMILLAS del INIAF (Laravel + MySQL, con almacenes PROPIOS: Chachacomani, Zudañez, Betanzos — **no
son los nuestros**, confirmado con el usuario). Expone una API REST de solo lectura con
`X-API-KEY`. Backend `modules/scipa/` (`GET /scipa/existencias`, super_admin + admin), pantalla
`/scipa` en «Consultas» (`features/scipa/`, permiso `scipaLeer`) con reporte en PDF y Excel.

- **Se LEE en el momento, NO se importa** a nuestras tablas: el dato vivo es de SCIPA; copiarlo
  como ingresos desfasaría el kardex con cada salida que registren allá.
- **Lo llama el backend** (`ScipaService`, `fetch` con timeout de 15 s): la clave vive en
  `SCIPA_API_URL` / `SCIPA_API_KEY` del `.env` y nunca llega al navegador. Sin configurar → 503;
  SCIPA caído, clave mala o error suyo → 502 con mensaje legible. La consulta del frontend va
  **sin reintentos** y, si falla una actualización, sigue mostrando lo anterior con un aviso.
- En pantalla cada columna de movimiento muestra cantidad y, debajo, valor (8 columnas no entraban
  en 1366 px); el PDF y el Excel van con las 8 de la planilla de SCIPA. Las cantidades **no se
  totalizan** (presentaciones distintas: bolsas de 1, 20, 50 kg); los valores sí, en centavos.
- **Pendiente para CONSOLIDAR** con nuestros reportes: SCIPA no manda partida ni fuente, y
  `getSaldos` solo devuelve su gestión ACTIVA (sin parámetro `gestion`). Pedido a su desarrollador.

**SALDOS INICIALES — carga del sistema anterior** (2026-11-12). El catálogo de ítems se arma desde
cero, así que la vía es **script → planilla → importación**: `tools/migracion-saldos/extrae-saldos.js`
saca del volcado los lotes con saldo (recalculado con salidas aprobadas) a una planilla donde una
persona completa a qué almacén, fuente e ítem NUEVOS va cada uno; la pantalla `/saldos-iniciales`
(Administración, solo `super_admin`, permiso `saldosInicialesImportar`) la lee en el navegador y la
importa. Backend `modules/saldos-iniciales/` (`POST /validar` sin grabar, `POST /` importa).

- **Cómo queda en la base**: un Ingreso por cada ingreso del sistema anterior con lotes vivos, con
  **`saldoInicial = true`** — igual que el portador de un traspaso: **sin número**, fuera del listado
  y del registro de ingresos (`armarWhere`), y **no se edita**. Copia factura, C31, certificación y
  nota de remisión; lo que no tiene columna (número, fecha y almacén viejos, proveedor) va en la
  observación — el proveedor viejo NO se migra al catálogo. Lotes con su precio y saldo, y una ENTRADA
  de kardex con motivo «SALDO INICIAL (SISTEMA ANTERIOR)». En stock y egresos el documento del lote
  dice «saldo inicial» (`documentoDeLote`).
- **Fecha de corte**: los saldos son AL CIERRE de ese día (último instante, hora de Bolivia), así la
  gestión siguiente los ve como **saldo de apertura** del kardex. No puede ser futura.
- **`IngresoDetalle.loteAnteriorId`** (el `IDINGRESOITEM` viejo) impide importar dos veces: un lote
  en un ingreso CONFIRMADO cuenta como «ya importado» y la pantalla lo saltea. Por eso se importa
  **almacén por almacén** a medida que se completa la correspondencia, subiendo la misma planilla.
- **Todo o nada**: si una fila enviada tiene error o ya está importada, no se graba ninguna. Las
  importaciones se serializan con `bloquearSerie(tx, 'saldosIniciales', 0)` y el «ya importado» se
  relee DENTRO de la transacción.
- **Corregir un lote mal asignado = anularlo y reimportar**: la anulación de ingresos sí vale para
  estos (sin salidas ni reservas, como cualquiera), y anulado deja de contar como importado.
- **El lector de la planilla busca las columnas por TÍTULO** y toma la correspondencia de las hojas
  ALMACENES/FUENTES/ÍTEMS, no de las columnas «→» de LOTES (son fórmulas: sin cachear si Excel no
  guardó el archivo).
- El JSON de la planilla ronda 1 MB: `main.ts` sube el límite del body a 20 MB y
  `frontend/nginx.conf` agrega `client_max_body_size 20m` + `proxy_read_timeout 300s`. **Ese límite
  de nginx faltaba desde siempre**: el default de 1 MB rechazaba en producción las fotos de ítem de
  más de 1 MB, aunque el backend acepta 5.

**CIERRE DE GESTIÓN — YA HECHO** (2026-11-16: backend, pantalla, acta y Cuadros 5/6).
Decisiones en `docs/decisiones-ingresos.md` §9. Backend `modules/cierres/`: `GET /cierres/estado` (qué
gestión le toca a cada almacén y qué pedidos lo traban), `POST /cierres` (solo `super_admin`), `GET
/cierres` y `GET /cierres/:id` (la foto + conteo de documentos, para el acta); lectura también para `admin`.

- **Tablas**: `CierreGestion` (`@@unique([almacenId, gestion])`, totales valorizados) y `CierreSaldo`
  (la FOTO: una fila por lote con inicial / entradas / salidas / final, y aparte lo que fue traspaso).
  Ítem, partida, fuente y precio se COPIAN del lote.
- **La foto sale del KARDEX, no de `saldoCantidad`** (`calcularFoto`, SQL crudo): se puede cerrar meses
  después, cuando la gestión siguiente ya movió los lotes. La carga de saldos iniciales va al saldo
  inicial, no a entradas; las anulaciones se netean contra su columna. El signo es
  `KardexService.signo` traducido a SQL (`SIGNO`): **si cambia allá, cambia acá**.
- **Gestión pendiente** = la siguiente a la última cerrada, o la del primer movimiento; nunca futura. **La carga de SALDOS INICIALES cuenta en la gestión SIGUIENTE a su fecha** (`primeraGestion`, 2026-12-15): se fecha al último instante del día de corte, así que con corte al 31/12 caía en la gestión ya cerrada en el sistema anterior, y el almacén quedaba debiendo un cierre que exigía un conteo físico de esa gestión, imposible de registrar ya en la siguiente.
  La en curso se puede cerrar (`anticipado`, exige `confirmarAnticipado: true`). El DTO trae la
  `gestion` que se cree cerrar y tiene que coincidir: una pantalla vieja no cierra la siguiente.
  Un almacén **dado de baja y vacío** no tiene nada que cerrar.
- **Exige un Conteo Físico de esa gestión** (2026-12-15, pedido del usuario: cierra la decisión que
  había quedado pendiente en `docs/pendientes.md` §0 — el cierre pasa a exigir el recuento del
  Art. 119 D.S. 0181, no solo el Kardex). `CierresService.tieneConteoFisico` es una validación de
  **EXISTENCIA**, no de cobertura: alcanza con que haya al menos un `ConteoFisico` de
  `(almacenId, gestion)`, aunque sea parcial — exigir que cubra TODO el catálogo se descartó porque
  complicaría el flujo si entra un ítem nuevo entre el conteo y el cierre. Se valida en `cerrar()`
  (409 si falta) y se expone en `GET /cierres/estado` como `faltaConteo` por almacén, con el mismo
  tratamiento que `pedidosAbiertos`: traba el botón «Cerrar» en la pantalla y el texto nombra el
  enlace a «Registrar el conteo físico» (`/conteos-fisicos/nuevo?almacenId=`, que `ConteoFormPage`
  ya sabe leer). Verificado por API sobre una copia de la base: bloquea sin conteo (409), se
  destraba al registrar uno y el cierre completa igual que antes.
- **`exigirGestionAbierta(tx, almacenId, gestiones)`** (`common/cierre/gestion-cerrada.ts`) va dentro
  de la transacción de TODA operación que escribe kardex, edita un documento o estampa número:
  crear/editar/anular ingreso (y corregir `fechaIngreso`, desde y hacia), enviar/entregar/anular
  egreso, traspaso (los dos almacenes) e importación de saldos iniciales. Recibe la gestión del
  DOCUMENTO y la de HOY si el movimiento se fecha ahora. «Cerrada» = `<=` la última cerrada. **Si
  agregás una operación que mueve stock, llamalo.** Toma un advisory lock COMPARTIDO (clave 5) contra
  el EXCLUSIVO de `bloquearCierre`: así la foto no se pierde un movimiento grabado «justo antes».
- **Pedidos de la gestión anterior**: `exigirPedidoDeLaGestion` en `EgresosService` rechaza
  aprobar, entregar, modificar y reenviar un pedido con `gestion` < la actual; solo se devuelve o
  desiste (super_admin y admin ya podían en los dos niveles).
- Verificado sobre una copia de la base: bloqueos, orden, cierre anticipado, el borde 31/12 23:59:59
  (entra) / 1/1 00:00 (no entra) y que el valor final del cierre anticipado cuadra con el stock.
- **Pantalla `/cierres`** (Administración → «Cierre de gestión», `features/cierres/`, permisos
  `cierresLeer` = super_admin + admin y `cierresEjecutar` = super_admin). Arriba, por almacén: última
  cerrada, la que le toca y la situación (al día / sin movimientos / gestión en curso / lista / N
  pedidos sin resolver, nombrados con enlace a la ficha); el botón «Cerrar AAAA» se deshabilita con
  pedidos abiertos. El diálogo dice qué se congela y, si es anticipado, exige marcar «Entiendo que
  el almacén queda congelado» (manda `confirmarAnticipado`). Abajo, el historial con el acta.
- **El acta se ofrece en el TOAST** de éxito («Ver acta»), no se abre sola: la pestaña del PDF
  necesita el gesto de un clic (ver «TODOS los PDF se abren en una PESTAÑA nueva»).
- **Acta** (`features/cierres/lib/acta-cierre-pdf.ts`): texto del acta (quién, cuándo, y «verificados
  con el conteo físico Nº …» — decía «sin recuento físico» y quedó falso cuando el cierre pasó a
  exigir conteo), resumen valorado (con lo de traspasos aparte), documentos de la gestión, la
  **verificación** (2026-12-15, Manual 3.2 n: conteos físicos de la gestión + los 3 últimos ingresos
  y las 3 últimas salidas; viene en `verificacion` de `GET /cierres/:id`, calculada al leer, no
  guardada), resumen por
  partida, observaciones y en hoja nueva el detalle por lote (ítem + fuente + precio). Sale de lo
  GUARDADO. **Sin firmas** hasta que la institución defina quién firma. Ojo: Helvetica estándar no
  tiene «−» (U+2212): sale roto — usar el guion ASCII.
- **Pedidos de gestión terminada en la UI**: `esDeGestionTerminada()` (`egresos.types.ts`) esconde
  Aprobar, Confirmar entrega y la edición/reenvío (ficha y listado), deja Rechazar y Desistir, y la
  ficha lo explica con un aviso.
- **Cuadros 5 y 6 DGCF (R1.05/R1.06)** — botón **«Reportes»** arriba a la derecha de la misma pantalla (`ReportesMinisterio` en `CuadrosDgcf.tsx`, un diálogo «Reportes de cierre» (se llamó «Reportes para el Ministerio de Economía» hasta el 2026-12-17, pedido del usuario) con «Resumen por partida» y «Detalle por ítem»; 2026-12-15, pedido del usuario: como sección con el nombre «Cuadros 5 y 6» no se entendía — el número de cuadro sigue solo en los PDF/Excel): gestión +
  almacén o «Institucional», en PDF y Excel (`lib/cuadros*.ts`). Son el MODELO para llenar la planilla
  del Ministerio, así que replican sus columnas tal cual. Datos: `GET /cierres/cuadros?gestion=&almacenId=`
  (filas del Cuadro 6: una por ítem + precio, valores redondeados en SQL por fila) y
  `GET /cierres/gestiones`. **El Cuadro 5 lo arma el frontend sumando las filas del 6 en centavos**
  (`agruparCuadro5`): los dos cuadran por construcción. El institucional **descuenta los traspasos**
  de entradas y salidas y es **PROVISIONAL** (aviso + marca de agua) mientras algún almacén deba la
  gestión (`almacenesSinCerrar`, misma regla que `gestionPendiente`); provisional, una fila puede no
  cerrar (el traspaso a un almacén sin cerrar falta del lado del destino). Por almacén, el traspaso
  cuenta como entrada/salida. Un cierre anticipado se avisa en el cuadro. Sin firmas.
  **VISTA PREVIA antes de cerrar** (2026-11-30, pedido del usuario): de un almacén que NO cerró la
  gestión, los cuadros se calculan en el momento con la MISMA consulta del cierre
  (`lotesDeLaFoto()`, compartida por `calcularFoto` y `cuadros`), así muestran lo que daría
  cerrar hoy. Salen PROVISIONAL (marca de agua + aviso «VISTA PREVIA») y el almacén va en
  `pendientes`. El institucional suma foto guardada + foto en vivo, así que ya no le falta el lado
  del destino de un traspaso. `GET /cierres/gestiones` devuelve de la gestión del primer
  movimiento a la en curso (no solo las cerradas), y el selector de almacén ofrece los que la
  cerraron o la deben (de `GET /cierres/estado`), con «sin cerrar (vista previa)».

**TODOS los PDF se abren en una PESTAÑA nueva** (unificado el 2026-08-03, por pedido del usuario). Se
había probado un visor embebido en un diálogo (`PdfDialog` + `useVisorPdf`, con el PDF como object URL
dentro de un `<iframe>`); **no gustó y se eliminó** — no reponerlo. El patrón único vive en
`lib/pdf.ts`:

- **`abrirPestanaPdf()`** se llama DENTRO del gesto del clic, **antes de cualquier `await`**. Si la
  pestaña se abriera después de generar el documento, el navegador la bloquearía como emergente. Este
  es el detalle que se olvida al copiar el patrón a un módulo nuevo.
- **`mostrarPdf(ventana, documento, nombre)`** vuelca el PDF en esa pestaña y, si el navegador la
  bloqueó igual, lo descarga — la única salida que queda sin pestaña.
- Si algo falla, el `catch` hace `ventana?.close()`: si no, queda una pestaña en blanco abierta.

Lo usan **los siete**: los dos documentos (nota de ingreso y solicitud de egreso) y los cinco
reportes (registro de ingresos, registro de egresos, los dos estados de almacenes y el de kardex).

## Los cinco reportes salen también en EXCEL (2026-08-07)

Alcanza al **registro de ingresos**, al **registro de egresos**, a los **dos estados de almacenes** y
al **kardex** — o sea a los reportes de listado, NO a los dos documentos (nota de ingreso y solicitud
de materiales), que son papel oficial y siguen siendo solo PDF.

**Es el MISMO documento del PDF** —logos, título, membrete y tabla—, por pedido de la institución: el
Excel no es una exportación de datos pelada. Lo que sí agrega, porque era gratis y es la razón por la
que alguien pide Excel:

- **los importes son NÚMEROS y las fechas son FECHAS.** Un total que no se puede sumar es la foto de
  un total;
- **los subtotales y totales son fórmulas `SUM()`**: si alguien corrige una fila, todo lo demás se
  acomoda. En los estados de almacenes el total suma **las celdas de subtotal** y no el rango entero
  — sumar el rango contaría dos veces, porque los subtotales están adentro;
- los dos registros llevan **autofiltro**, y todos menos el kardex la fila de encabezados
  **congelada**;
- todo queda listo para **imprimirse parecido al PDF**: apaisado, ajustado al ancho de una página y
  repitiendo el encabezado en cada hoja (`prepararImpresion`).

**Se eligió ExcelJS y no SheetJS**: la versión community de SheetJS no soporta ni estilos ni
imágenes, así que los logos eran imposibles.

Decisiones que cuestan descubrir, todas en **`lib/excel.ts`** (la hermana de `lib/pdf.ts`):

- **Se importa por su NOMBRE (`import("exceljs")`), no por la ruta del bundle.** Su `package.json`
  declara `browser: ./dist/exceljs.min.js`, así que Vite ya sustituye la build de Node —que arrastra
  `stream` y `fs` y no compila—. Importar la ruta a mano funcionaría igual pero se queda sin tipos.
  Es **UMD**, así que la instancia puede venir en `.default`: el mismo interop que ya mordió con
  pdfmake. El `import()` es **dinámico** y queda en su propio chunk (~930 KB): no pesa en el bundle
  de quien nunca exporta.
- **El Excel NO abre pestaña, se DESCARGA** (`descargarExcel`, un Blob y un `<a download>`). Es la
  única excepción al patrón de arriba y no es un olvido: el navegador no renderiza un `.xlsx`, así
  que abrirle una pestaña lo dejaría mirando una página en blanco. Por eso los hooks hacen
  `formato === "pdf" ? abrirPestanaPdf() : null`.
- **Los logos son objetos ANCLADOS, no contenido de celda**: flotan sobre la grilla, así que las
  filas del membrete llevan alto fijo o el logo taparía las primeras filas de datos. Dónde arranca el
  de la derecha lo calcula **`anclaDerecha()`**, porque `tl.col` de ExcelJS es un índice de COLUMNA y
  no una posición: dónde cae depende de los anchos, que cambian de un reporte a otro. Un número fijo
  dejaba el logo bien en un reporte y en el medio del título en el siguiente.
- **`crearTabla()`** es lo que evita escribir cinco veces la misma estructura (encabezado, filas,
  encabezados de grupo, subtotales, total y notas al pie); cada reporte se queda solo con sus
  columnas y su recorrido. Las filas van **PLANAS**, como en el papel: los grupos abren una fila
  sombreada y cierran con su subtotal, en vez del agrupador plegable de Excel.
- **La CANTIDAD va con `FORMATO_CANTIDAD = "#,##0.00"`** (2026-12-11): siempre 2 decimales, como
  en pantalla. Hasta esa fecha era una función que elegía `#,##0` o `#,##0.##` por celda. Ojo: un
  formato `#,##0.##` fijo dibuja un 50 como **`50,`**, por eso no se usa.
- **Un valor numérico se escribe como número**, incluida la gestión: como texto, Excel le pone el
  triangulito verde de «número guardado como texto», que se lee como que el reporte tiene un error.

Tres cosas que **NO son olvidos**:

- los **estados de almacenes no llevan autofiltro**: con filas de grupo y de subtotal intercaladas,
  filtrar deja subtotales que ya no corresponden a lo que se ve;
- el **kardex no lleva autofiltro, ni panel congelado, ni fórmulas**: sus totales son un saldo
  CORRIENTE, no la suma de una columna, y ordenar rompería el arrastre; además, con bloques
  encadenados no hay una única fila de encabezados que congelar. A cambio lleva **saltos de página
  manuales** (`rowBreaks`) para que cada bloque arranque en hoja nueva, como el PDF — saltos, no
  pestañas: un libro con cien pestañas sería peor que uno con cien páginas. (`rowBreaks` no está en
  los tipos de exceljs pero sí en su implementación, de ahí el cast.)
- los **anulados van con su importe POSITIVO** en los dos registros, entre paréntesis por formato
  (`FORMATO_ANULADO`), y el total es un **`SUMIF` sobre la columna Estado** que los deja afuera.
  Hasta el 2026-11-03 se guardaban en negativo con un `SUM` de la columna entera: eso los RESTABA de
  los confirmados (2.238,22 − 50 = 2.188,22) en vez de ignorarlos, y el Excel no cuadraba con el PDF.

**En la UI el botón «Reporte» es un `DropdownMenu`** con las dos salidas —*PDF: para imprimir y
archivar* · *Excel: mismo formato, con filtros y totales calculables*—, y el hook recibe un tercer
parámetro `formato: "pdf" | "excel"` (default `"pdf"`, así ninguna llamada vieja cambió). **`FormatoReporte`
está declarado en los cuatro hooks de reporte** (`useReporteIngresos`, `useReporteEgresos`,
`useReporteKardex`, `useStock`) — si crece a algo más que `"pdf" | "excel"`, conviene subirlo a `lib/`.

NO construir todavía: `reportes` — falta definir cuáles se necesitan.

## Alcance NO incluido (por ahora)

- ~~Transferencias de stock entre almacenes~~ — **construido en versión mínima el 2026-10-29** (ver «TRASPASOS» más arriba). Lo que sigue fuera: aprobación, confirmación de recepción y anulación de un traspaso.
- Módulo de Activos Fijos.

## Convenciones de código

- Backend: un módulo NestJS por dominio (`auth`, `usuarios`, `unidades`, `almacenes`, `catalogo`, `stock`, `proveedores`, `ingresos`, `egresos`, `kardex`, `reportes`). Ver estructura completa en `docs/estructura-backend.md`.
  - **Ubicación de los módulos**: todos los módulos de dominio viven dentro de `src/modules/<modulo>/`. `src/prisma/` es infraestructura (no es módulo de dominio) y `src/common/` guarda lo compartido (ej. `common/dto/pagination-query.dto.ts`, `common/dto/paginated-result.ts`). El cliente Prisma generado está en `src/generated/prisma/`.
  - **Instalación de dependencias**: SIEMPRE correr `pnpm add`/`pnpm remove` DENTRO de `backend/` o `frontend/` (nunca en la raíz — no hay `package.json` ni workspace raíz; instalar ahí crea artefactos sueltos y provoca resolución de módulos duplicada).
  - **Listados**: todo endpoint de listado (`GET`) devuelve paginado con la forma estándar `{ data, meta: { total, page, pageSize, totalPages } }`, usando el helper `paginated()`. **Orden: `[{ createdAt: 'desc' }, { id: 'desc' }]`** — lo más reciente primero. El desempate por `id` no es decorativo: varios registros pueden compartir `createdAt` (el seed inserta muchos en el mismo instante) y sin él la paginación puede repetir u omitir filas entre páginas. **Excepción: `partidas`**, que se ordena por `codigo asc` porque el código ES la jerarquía del clasificador. El query DTO de cada módulo **extiende** `PaginationQueryDto` y agrega sus propios filtros + un buscador `q` según los campos de texto de su schema (ej. usuarios busca en `nombre`/`usuario`; unidades en `nombre`/`sigla`). Los DTO de update se definen explícitos (campos opcionales), no con `PartialType`/mapped-types, para no sumar dependencias.
  - **Ordenamiento de selectores (parámetro `orden`)**: los combos/selectores de formulario se ven mejor alfabéticos, pero las TABLAS van por fecha. Se resuelve con un parámetro **`orden`** en el query DTO (validado con `@IsIn`): proveedores/fuentes/almacenes aceptan `orden=nombre`, items `orden=descripcion|codigo`. Si viene, el service ordena por ese campo asc; **sin él, el default sigue siendo por fecha**. Los hooks `*Activos` del frontend (los que alimentan selectores) piden `orden` al backend y **no ordenan en memoria** — así escala cuando el selector de ítems pase a búsqueda contra el servidor.
  - **Buscador `q` (insensible a acentos)**: NO usar `contains` + `mode: 'insensitive'` de Prisma — eso ignora mayúsculas pero NO tildes, así que buscar "almacen" no encontraba "Almacén" (nadie escribe acentos al buscar). Todos los listados usan el helper `buscarIdsPorTexto()` de `common/search/busqueda-texto.ts`, que resuelve el filtro de texto con SQL crudo (`f_unaccent(col) ILIKE f_unaccent($1)`) y devuelve ids; el service los aplica como `id: { in: ids }` y conserva el resto de su lógica Prisma (filtros, orden, paginación, includes). Un array vacío significa "ninguna coincidencia", no "sin filtro". Apoyo en DB: extensiones `unaccent` + `pg_trgm`, función IMMUTABLE `f_unaccent` e índices GIN de trigramas, todo en la migración `20260719161128_busqueda_sin_acentos` (escrita a mano; Prisma no expresa `unaccent` en su DSL). **Al agregar un buscador a un módulo nuevo hay que crear también su índice GIN en una migración**, si no la búsqueda funciona pero hace scan secuencial.
  - **Booleanos en query**: usar el helper `toBoolean` de `common/dto/transforms.ts` con `@Transform`. El `ValidationPipe` global NO usa `enableImplicitConversion` (coacciona mal los booleanos: `Boolean('false') === true`); los numéricos de query llevan `@Type(() => Number)` explícito.
- Frontend: organizado por `features/` (dominio), no por tipo de archivo. Componente `EgresoAprobacion` reutilizado por los 2 roles que aprueban (aprobador, responsable_almacen), variando solo qué acciones habilita.
  - **Estructura híbrida por módulo**: módulos simples (≤5 archivos: unidades, almacenes, proveedores) van planos dentro de `features/<modulo>/`. Módulos complejos (egresos, ingresos, reportes) usan subcarpetas `components/`, `hooks/`, `pages/` dentro de su propia carpeta de feature. No aplicar subcarpetas a todos los módulos por igual.
- Guards de NestJS deben validar scope: `responsable_almacen` solo puede actuar sobre egresos/ingresos de SU `almacen_id`; `aprobador` solo sobre egresos de SU `unidad_id`.
- Nunca borrar registros de Ingreso/Egreso — siempre baja lógica + reversión, con historial.

## Stack de UI del frontend (confirmado)

- **shadcn/ui + react-hook-form + Zod** (NO Ant Design — descartado).
- Componentes de formulario personalizados con sufijo **`*Field`**, no prefijo `Form*` (para no chocar con la familia oficial `Form/FormField/FormItem/FormControl` de shadcn, que no se usa aquí). Todos se componen sobre los primitivos `Field`, `FieldLabel`, `FieldError` de shadcn + `Controller` de react-hook-form, con tipado genérico `<T extends FieldValues>` y `Path<T>` para el `name`.
  - Nombres ya definidos: `InputField`, `SelectField`, `TextareaField`, `DateField`, `ComboboxField`, `NumberField`.
  - `ComboboxField` es obligatorio para elegir Ítem (catálogo grande, un `<select>` normal no escala).
  - Las líneas dinámicas (`useFieldArray`) YA están hechas, pero **una por módulo**: `IngresoLineas` y `EgresoLineas`. No se compartieron porque piden cosas distintas — el ingreso elige ÍTEM y captura precio y observación; el egreso elige LOTE, muestra el disponible y la foto, y no lleva observación.
- Validación con Zod; el schema de cada formulario debe reflejar el DTO/`class-validator` del backend correspondiente, para no duplicar reglas desalineadas entre frontend y backend.

### Superficies: por qué en modo claro nada era blanco puro (2026-08-07)

El formulario de ingreso «se perdía» en la pantalla, y en modo oscuro también se veía apagado. La
causa era de tokens, no de ese formulario: **`--background` y `--card` eran los dos `oklch(1 0 0)`**,
y los campos iban `bg-transparent`. O sea **tres capas del mismo blanco**, con un borde de `0.925`
como única cosa dibujada. Se arregló en tres niveles, y conviene entenderlos juntos:

| Nivel | Antes | Ahora |
|---|---|---|
| Página (`--background`, claro) | `oklch(1 0 0)` | `oklch(0.98 0.003 197.1)` — apenas teñido |
| Tarjeta (`--card`) | `oklch(1 0 0)` | igual: **el blanco puro se lo queda la tarjeta**, que es lo que flota |
| Campo | `bg-transparent` | `SUPERFICIE_CAMPO` |

**Teñir la página es el arreglo de raíz**: un token, y todas las tarjetas, listados y diálogos de la
app ganan relieve solos. Antes se tapaba caso por caso. En oscuro nunca hizo falta, porque ahí
`--background` (`0.148`) y `--card` (`0.218`) ya diferían.

**`SUPERFICIE_CAMPO` vive en `lib/utils.ts`** (`bg-muted/60 dark:bg-input/40`) y no en cada
componente **porque son CINCO los que tienen que coincidir**: `ui/input`, `ui/textarea`, el trigger de
`ui/select` y los dos campos cuyo disparador es un `Button` (`ComboboxField`, `DatePickerField`). Si
uno queda con otro tono, una fila de formulario muestra dos superficies distintas una al lado de otra.

**NO se tocó la variante `outline` del botón** para conseguirlo, aunque los dos triggers la usen: ese
botón también es una ACCIÓN («Reporte», «Cancelar»), y un botón que se ve como un campo vacío es peor
que uno sin relleno. Por eso los dos `*Field` piden la superficie explícitamente: ahí el `outline` es
un campo disfrazado de botón, no un botón.

**La sección de ítems la separa una raya (`border-t`), con un encabezado de peso propio más un
contador**; cada línea es una tarjeta con borde. Los ítems SON el documento —la cabecera del ingreso
es el papeleo que lo respalda, y la justificación del egreso es lo que lo explica—. Entre el
2026-08-07 y el 2026-10-28 la sección iba además en un panel `bg-muted/30` con borde, y se quitó por
pedido del usuario: quedaban **tres cajas una dentro de otra** (formulario → panel → línea). El peso
lo da el encabezado, no la caja; no reponer el panel. **Rige en los DOS formularios de líneas**, que
siguen siendo gemelos; la raya la pone la página (`IngresoFormPage` / `EgresoFormPage`), no el
componente de líneas.

### Mayúsculas automáticas (2026-08-07)

**Todo campo de texto libre del sistema fuerza MAYÚSCULAS mientras se escribe**, para que la carga
quede uniforme sin depender de quién tipea: así figuran los datos en los documentos de la institución.
Rige en `InputField` (por defecto solo si `type="text"`) y en `TextareaField` (siempre). Transforma el
**valor real** del formulario, no con `text-transform` de CSS — eso es maquillaje y enviaría minúsculas
al backend.

Atarlo al `type` y no a un `?? true` pelado es deliberado: un campo nuevo con `type="password"` o
`"email"` no puede heredar el comportamiento sin que alguien lo decida.

**Las dos excepciones, y no hay que sacarlas**: el campo *Usuario* del **login** y el de **alta de
usuarios**, los dos con `mayusculas={false}`. El backend busca la cuenta con `findUnique` sobre ese
valor exacto (`auth.service`), así que forzarlo dejaría a todos afuera, y crear cuentas en mayúsculas
las dejaría sin coincidir con las existentes (`pedro.ferrano`). No es un dato de documento: es un
identificador técnico.

Los **buscadores** de los listados quedan fuera porque no usan `InputField` sino un `Input` suelto con
su propio estado. Da igual funcionalmente —la búsqueda del backend ignora mayúsculas y acentos
(`f_unaccent(col) ILIKE`)— y forzarlas ahí solo se vería agresivo.

**Ojo, el front no es una barrera**: el service sigue normalizando `nombre` y `cargo` porque la API es
la fuente de verdad. Los demás campos hoy dependen solo de la UI — un POST directo a la API puede
guardar minúsculas. Si eso importa, hay que normalizar en cada DTO, que es una decisión por campo
(usuario y códigos NO se tocan).

## Revisión general del 2026-11-18 — lo que cambió y no hay que deshacer

Revisión de todo el sistema (lectura de código + ~300 pruebas por la API sobre una copia de la
base). Lo que sigue son las reglas que salieron de ahí; cada una tiene su comentario en el código.

- **Fechas de SOLO DÍA** (`fechaRemision`, `fechaInformeConformidad`): el backend las guarda como
  el inicio de ese día en Bolivia (`aFecha` → `inicioDelDia`). Con `new Date('AAAA-MM-DD')` quedaba
  la medianoche UTC —las 20:00 del día anterior— y el listado y la nota impresa mostraban un día
  menos, que además retrocedía con cada guardado.
- **Corregir `fechaIngreso`**: del formulario llega solo el día. Si es el mismo día (de Bolivia)
  que ya tiene, **no hay corrección**; si cambia, se conserva la hora (`moverAlDia`). Antes cada
  guardado del super_admin corría la fecha contable y el kardex un día. Y **no puede quedar
  después de la primera salida** de sus lotes (409).
- **La REVERSIÓN de una anulación** se fecha con `fechaDeReversion()` (`zona-horaria.ts`): hoy,
  salvo que el documento sea de una gestión anterior todavía sin cerrar — ahí va al último
  instante de ESA gestión. Fechada hoy, la gestión vieja cerraba contando el documento entero y la
  nueva mostraba entradas negativas en los Cuadros. El momento real queda en `anuladoEn`.
- **`disponible` se calcula SOLO con `disponibleDe()`** (`common/stock/reserva.ts`, redondea a 2
  decimales): con floats, 0,30 − 0,10 daba 0,1999… y se rechazaba pedir 0,20.
- **Validadores compartidos** en `common/dto/validadores.ts`: `EsDecimal(n, { max })` (reemplaza a
  `@IsNumber({ maxDecimalPlaces })`, que revienta con `1e-7`, y pone el tope de la columna),
  `EsDia` (rechaza `"2026"`, que `@IsDateString` acepta), `OpcionalNoNulo` (como `@IsOptional`
  pero un `null` no pasa) y `Recortar` (un texto de solo espacios no pasa `@IsNotEmpty`).
  **En DTOs nuevos usar estos.**
- **`PrismaExceptionFilter`** (global, `common/filters/`): índice único, clave foránea y deadlock
  salen como 409 con mensaje, no como 500.
- **Entrega**: todo en cero se rechaza (eso es rechazar el pedido); los lotes se tocan siempre en
  orden de id (entrega y anulación) para evitar deadlocks; descartar un borrador revalida el estado
  dentro de la transacción.
- **Al editar un ingreso no se puede VACIAR un respaldo obligatorio** (`validarNoVaciarObligatorios`).
- **Unidades**: la baja por `PATCH activo:false` cascadea igual que el botón; no se reactiva bajo un padre inactivo.
- **Usuarios**: `activar` valida que su unidad y almacén sigan activos; al editar, las referencias
  se validan solo si cambian (una unidad dada de baja ya no bloquea corregir el nombre).
- **Login**: 10 contraseñas equivocadas seguidas bloquean ese usuario 15 minutos (429, en memoria:
  reiniciar el backend lo limpia).
- **Arranque** (`main.ts`): JSON de 2 MB para todo y 20 MB solo para `/saldos-iniciales`; CORS
  apagado en producción salvo `CORS_ORIGIN`; WARN si los secretos JWT son los de ejemplo. `express`
  pasó a ser dependencia directa (se importa `json`).
- **Fuentes de financiamiento: las LEEN todos los roles** (el filtro de stock/kardex quedaba vacío).
- **Seed**: las unidades que ya existen NO se tocan (antes las reactivaba y renombraba); una
  variable `SEED_ADMIN_*` vacía cae en el valor por defecto.
- **Respaldos**: cada paso de `respaldar.sh` corta con `|| return 1` (dentro del bucle, `set -e`
  no rige): un `pg_dump` fallido ya no queda con nombre de respaldo bueno.
- **Campos numéricos** (`lib/formato.ts`): `numeroAInterno` entiende miles tecleados
  (`10.000,00`) y al salir del campo se usa `completarDecimales`, que solo agrega ceros
  (`conDecimalesMinimos` queda para valores que vienen del backend). `2.000` en una cantidad se
  queda como `2,000` y lo frena «Máximo 2 decimales»: es ambiguo y no se adivina.
- **Reportes**: la fecha de una fila sale con `diaLocal()` (`lib/fechas.ts`), no cortando el ISO.
- **Sesión**: un corte de red o un 5xx durante el refresh NO cierra la sesión (`esFalloTransitorio`).
- **Ingresos (frontend)**: sus mutaciones invalidan también `stock`, `kardex` e `items`; quien solo
  lee (observador) ve la ficha sin «Guardar» ni «Anular».

Quedó sin hacer a propósito: `USER` no root en el Dockerfile (el volumen de uploads existente es
de root), quitar `actualizadoPor` del `GET /logos` público y el oráculo de tiempos del login.

## Documentos de análisis y decisiones (leer antes de tocar ingresos/egresos/stock)

| Archivo | Qué contiene |
|---|---|
| `docs/pendientes.md` | **Lista viva de todo lo que falta** (cierre de gestión → Cuadros DGCF, migración, preguntas abiertas). Actualizarla al cerrar o sumar un pendiente. |
| `docs/decisiones-ingresos.md` | **Lo decidido y lo pendiente de ingresos.** Fuente de verdad del módulo. |
| `docs/decisiones-egresos.md` | **Lo decidido y lo pendiente de egresos.** Cuáles preguntas bloquean el schema y cuáles no. |
| `docs/analisis-sistema-anterior.md` | Cómo opera hoy el INIAF: relevamiento del sistema viejo con cifras verificadas sobre su base (11 gestiones). |
| `docs/preguntas-encargado-almacenes.docx` | Cuestionario para la reunión con el encargado (27 preguntas; lo genera `tools/analisis-legacy/genera-preguntas.js`, no se edita a mano). |
| `tools/analisis-legacy/` | Scripts que producen las cifras del análisis. |

## Pendiente de definición (esperar validación del encargado de almacenes antes de implementar)

**Ingresos** — ya implementado; lo que queda abierto es la **vía de carga inicial del arranque**: los saldos que se traigan del sistema anterior no tienen proveedor/C31/certificación reales, así que necesitan un camino aparte (de administrador). Va junto con la definición del **cierre de gestión** (quién lo ejecuta, cuándo, y si la gestión cerrada se bloquea para movimientos con fecha anterior). Ver `docs/decisiones-ingresos.md` puntos 9 y 13.
**Definido el 2026-11-12** (falta construirlo): cierre **por almacén**, con botón, **solo `super_admin`**, **sin plazo y en orden** (2026-11-16: el sistema detecta qué gestión falta cerrar), **sin reapertura** y con la gestión cerrada congelada, con foto de saldos al 31/12, acta y Cuadros 5/6 DGCF (detalle en `docs/decisiones-ingresos.md` §9); **sin recuento físico** (decidido con el encargado el 2026-11-16: no se construye ajuste de inventario). Carga inicial: **script → planilla → importación**, porque el catálogo de ítems se arma desde cero — la extracción (`tools/migracion-saldos/`) y la importación (`/saldos-iniciales`) ya están (ver «SALDOS INICIALES»).

**Egresos** — **el encargado respondió el 2026-07-29 y ya NADA bloquea el schema.** Todo lo decidido
está en `docs/decisiones-egresos.md` (niveles, quién ajusta cantidades, quién elige el lote, reserva,
rechazo, cancelación, saltos, ausencias y justificación). Resumen de lo que cambió respecto de lo que
se venía asumiendo: **el aprobador NO ajusta cantidades** (solo el responsable de almacén, y el
solicitador al corregir un rechazo) · **el lote y la fuente los elige el solicitante** (se descartó la
propuesta de que los resolviera el almacén) · **la reserva es desde que se registra** (se descartó
reservar recién con la aprobación del jefe) · **se elimina la categoría/«Programa»** y `actividad`
pasa a llamarse `justificacion`.

También quedaron cerrados: **falta de stock físico al entregar** (el responsable entrega menos con el
ajuste que ya tiene; el pedido queda entregado con la cantidad ajustada) · **anulación de un egreso
entregado** (calcada del ingreso: `responsable_almacen`/`admin`/`super_admin`, motivo obligatorio, sin
plazo salvo gestión cerrada) · **`justificacion` obligatoria, 300 caracteres** · **la partida NO
necesita nada en el schema** (cuelga del ítem; verificado en el código del sistema anterior, que la
imprime por línea y nunca la totaliza en egresos).

Lo que sigue abierto, y **ninguno bloquea escribir el schema**:

- **Devoluciones de material ya retirado.** Anular ≠ devolver: anular dice que la salida nunca debió
  existir. El sistema anterior tenía un documento propio («Ingreso devolución», 21 usos en 11 años,
  ninguno desde 2021) cuyas observaciones parecen correcciones de salidas mal hechas — si es así, la
  anulación alcanza. Sin confirmar; de hacer falta es aditivo.
- Plazos por nivel. **Ojo**: no se pueden estimar con datos del sistema anterior — sus fechas de
  firma nunca se escribieron (constantes `2000-01-01`/`2000-01-02` en 24.664 filas).

**Otros**:
- Reportes específicos requeridos.
- Ancho del padding del correlativo de Ítem: se asumió 6 dígitos (`000001`), confirmar o ajustar.
- ~~El catálogo real del INIAF tiene **23.005 ítems**: `ComboboxField` trae la lista completa al navegador~~ — **resuelto**: el selector de ítems de los ingresos ya busca contra el servidor (ver notas de `ingresos`). Los demás combos (proveedores, fuentes, unidades, partidas) siguen filtrando en memoria, que es lo correcto para listas chicas.

**Ya resuelto (no volver a preguntar)**: cierre de gestión con arrastre automático de saldos ·
mínimos/máximos por ítem, **por almacén**, solo informativo, ver «STOCK MÍNIMO Y MÁXIMO» más arriba
(2026-12-15: reabre lo que acá decía «sin mínimos/máximos», ya no vale) · stock por lote ·
separación por fuente de financiamiento · sin migración de históricos.
