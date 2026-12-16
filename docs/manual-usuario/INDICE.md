# Índice del Manual de Usuario — Sistema de Almacenes INIAF

Mapea cada sección del manual final a su archivo de borrador en `secciones/`. Alcance confirmado
con el usuario: **NO incluir** Saldos Iniciales ni Existencias SCIPA (son herramientas de
migración/consulta externa, no módulos operativos del día a día).

| # | Sección | Archivo | Tanda | Estado |
|---|---|---|---|---|
| 1 | Acceso al Sistema (login) | `secciones/01-acceso-al-sistema.md` | 1 | hecho |
| 2 | Usuarios y Roles (incl. entrega de almacén) | `secciones/02-usuarios-y-roles.md` | 1 | hecho |
| 3 | Navegación (menú lateral) | `secciones/03-navegacion.md` | 1 | hecho |
| 4 | Catálogo: Unidades | `secciones/04-catalogo-unidades.md` | 1 | hecho |
| 5 | Catálogo: Almacenes | `secciones/05-catalogo-almacenes.md` | 1 | hecho |
| 6 | Catálogo: Partidas (Clasificador) | `secciones/06-catalogo-partidas.md` | 1 | hecho |
| 7 | Catálogo: Ítems (con fotos) | `secciones/07-catalogo-items.md` | 1 | hecho |
| 8 | Catálogo: Proveedores | `secciones/08-catalogo-proveedores.md` | 1 | hecho |
| 9 | Catálogo: Fuentes de Financiamiento | `secciones/09-catalogo-fuentes.md` | 1 | hecho |
| 10 | Ingresos (incl. comisión de recepción, tipos) | `secciones/10-ingresos.md` | 2 | hecho |
| 11 | Stock | `secciones/11-stock.md` | 2 | hecho |
| 12 | Kardex | `secciones/12-kardex.md` | 2 | hecho |
| 13 | Egresos (circuito completo, con autorización) | `secciones/13-egresos.md` | 3 | hecho |
| 14 | Traspasos entre almacenes | `secciones/14-traspasos.md` | 3 | hecho |
| 15 | Bajas de Bienes | `secciones/15-bajas.md` | 3 | hecho |
| 16 | Conteo Físico (faltantes y sobrantes) | `secciones/16-conteo-fisico.md` | 3 | hecho |
| 17 | Reportes oficiales (PDF/Excel) | `secciones/17-reportes.md` | 4 | hecho |
| 18 | Cierre de Gestión | `secciones/18-cierre-gestion.md` | 4 | hecho |
| 19 | Administración: Logos institucionales | `secciones/19-logos.md` | 4 | hecho |

Las secciones de portada, objetivo general, convenciones, conclusiones y recomendaciones las arma
quien compila el documento final (no van en `secciones/`, no son parte de ninguna tanda).

## Datos de prueba ya creados (actualizar esta tabla al final de cada tanda)

| Qué | Detalle | Tanda |
|---|---|---|
| Usuario solicitador | `carla.flores` (id 34, nombre CARLA FLORES MAMANI, CI 7654321 LP, cargo AUXILIAR DE ALMACÉN), unidad UPGI, almacén OFNAL (id 1) | 1 |
| Cambio de titular | `resp.lapaz` (responsable_almacen, almacén LPZ/id 2) pasó de YOSELIN PAOLA CALLISAYA ESCOBAR a **JORGE QUISPE CONDORI** (CI 1122334 LP), motivo "ROTACIÓN DE PERSONAL", supervisado por "LIC. MARIA TORREZ, JEFA UAD" (sin conteo físico vinculado, porque LPZ no tenía ninguno aún) | 1 |
| Ítems nuevos (con foto) | `34400-000001` GUANTES DE CUERO (PAR) · `34800-000001` CASCO DE SEGURIDAD (PIEZA) · `34800-000002` CINTA MÉTRICA 50M (PIEZA) · `33200-000001` OVEROL INDUSTRIAL (PIEZA) · `33400-000001` BOTAS DE AGUA Nº 42 (PAR) — todos activos, con foto WebP generada (placeholder con el nombre del producto) | 1 |
| Proveedor nuevo | "FERRETERÍA EL CONSTRUCTOR SRL", NIT 1029384756, id 8, teléfono 22441234, contacto ROBERTO MAMANI | 1 |
| Fix de bug encontrado | `UsuarioFormDialog.tsx`, campo "Supervisado por": le faltaba `required={false}` y se mostraba con asterisco rojo (obligatorio) aunque el campo es opcional. **Corregido en el código** durante esta tanda (commit pendiente de hacer por el coordinador). | 1 |
| Ingreso de COMPRA | `OFNAL-00001-2026` (id 8), CONFIRMADO. Proveedor FERRETERÍA EL CONSTRUCTOR SRL, responsable JOHN BRANDON TICONA APAZA + comisión CARLA FLORES MAMANI, fuente REC.PROPIOS, unidad DIRECCIÓN GENERAL EJECUTIVA. Líneas: 10 PAR de GUANTES DE CUERO (Bs 25 c/u) y 50 PAQUETE de PAPEL BOND T/CARTA (Bs 0,50 c/u). Total Bs 275,00. | 2 |
| Ingreso de DONACIÓN | `OFNAL-00002-2026` (id 9), **ANULADO** (motivo de prueba, a propósito, para documentar el flujo de anulación). Entidad donante FAO, fuente DANIDA, 20 PIEZA de CASCO DE SEGURIDAD a Bs 0. | 2 |
| Egreso completo | `OFNAL-00001-2026` (id 10), **ENTREGADO**. Solicitante JOHN BRANDON TICONA APAZA (UPGI), aprobado por PEDRO FERRANO LAURA, revisado/autorizado por MARCELO LASCANO MIRANDA (autorizador), entregado por MAYRA RIVAS MALDONADO. 3 PAR de Guantes de Cuero + 10 PAQUETE de Papel Bond, sin ajustes en la entrega. | 3 |
| Traspasos | (1) `OFNAL-00001-2026`: 2 PAR de Guantes de Cuero, OFNAL → LPZ. (2) `OFNAL-00002-2026`: 1 PAQUETE de Papel Bond, OFNAL → LPZ (este segundo se hizo por API directa, sin pasar por Playwright, solo para tener un segundo ítem con el que armar el sobrante del conteo físico — no hace falta documentarlo aparte en la sección, ya la sección de Traspasos solo muestra el primero). | 3 |
| Baja de bienes | `OFNAL-00001-2026` (id 1). Causal MERMA_VENCIMIENTO_DETERIORO, 2 PAR de Guantes de Cuero, respaldo "ACTA DE MERMA Nº 1/2026". | 3 |
| Conteo físico | `LPZ-00001-2026` (id 2, serie propia del almacén LPZ). 2 ítems contados: Guantes de Cuero (sistema 2,00, contado 1,00 → **faltante** de 1,00, resuelto como DESCARGO citando la baja de arriba) y Papel Bond T/CARTA (sistema 1,00, contado 4,00 → **sobrante** de 3,00, reingresado con fuente REC.PROPIOS — generó un ingreso nuevo, sin número visible en el listado porque es un reingreso). | 3 |
| Stock final en OFNAL (almacén 1) | GUANTES DE CUERO: 10 − 3 (egreso) − 2 (traspaso) − 2 (baja) = **3,00 PAR disponibles**. PAPEL BOND T/CARTA: 50 − 10 (egreso) − 1 (traspaso) = **39,00 PAQUETE disponibles**. | 3 |
| Stock final en LPZ (almacén 2) | GUANTES DE CUERO: 2 traspasados − 1 (faltante detectado en conteo) = **1,00 PAR**. PAPEL BOND T/CARTA: 1 traspasado + 3 reingresados = **4,00 PAQUETE**. | 3 |

### Para las tandas 3-4

- Unidades que el almacén 1 (OFNAL) ofrece como solicitante: incluye al menos UPGI y DNI (ver
  captura `almacenes-02-requiere-autorizacion.png` para la lista completa marcada).
  OFNAL **requiere autorización** (autorizador: `jefe.uad`).
- Aprobadores activos: `aprob.upgi` (unidad UPGI) y `aprob.dge` (unidad DIRECCIÓN GENERAL
  EJECUTIVA). `john.ticona` (solicitador de OFNAL) tiene como aprobador a `aprob.dge` o al de su
  unidad — confirmar con `GET /usuarios/mi-aprobador` antes de armar un egreso.
- El almacén 2 (LPZ) todavía no tiene NINGÚN Conteo Físico — la tanda 3 puede aprovechar para crear
  el primero ahí mismo (dejaría además completo, a posteriori, el conteo de entrega de `resp.lapaz`
  si se quiere volver a editar esa cuenta).
- Catálogo de ítems disponible para ingresos: los 9 originales (PAPEL BOND, BOLÍGRAFOS, PAPEL
  HIGIÉNICO, FOLDER, FOCO LED) + los 5 nuevos de esta tanda (ver arriba).
- **Stock disponible en OFNAL (almacén 1) para que la tanda 3 arme egresos/bajas sin quedarse sin
  saldo**: GUANTES DE CUERO (34400-000001) 10,00 PAR disponibles a Bs 25 c/u (lote del ingreso
  OFNAL-00001-2026) · PAPEL BOND T/CARTA (32100-000001) 50,00 PAQUETE disponibles a Bs 0,50 c/u
  (mismo ingreso). El CASCO DE SEGURIDAD (34800-000001) quedó en CERO porque su único ingreso
  (OFNAL-00002) se anuló a propósito.
- Técnica útil para Playwright que costó resolver (dejarla documentada para no repetir el trabajo):
  los campos `ComboboxField`/`NumberField`/`DatePickerField` NO tienen `htmlFor` en su
  `FieldLabel`, así que `page.getByLabel(...)` NO funciona con ellos (solo sirve para `InputField`/
  `TextareaField`, que sí lo tienen). Para los combobox, su accesible-name real es la del **label
  del campo** vía `aria-labelledby` (no el placeholder del botón) — usar
  `page.getByRole("combobox", { name: "<substring del LABEL, sin tildes>" }).last()` (`.last()`
  porque en filas repetidas —ítems, miembros de comisión— la fila nueva es siempre la última en el
  DOM). Para `NumberField`/fechas, usar `page.getByText("<Rótulo>").locator("..").locator("input")`
  (o `.getByRole("button")` para fechas). **Evitar tildes en el string de búsqueda** (ej. usar
  `"recepci"` en vez de `"recepción"`, `"tem"` en vez de `"Ítem"`): hubo fallos de matching que se
  explican mejor por una normalización Unicode distinta entre el archivo `.mjs` y el DOM, y
  sustituir por un fragmento sin acentos los resolvió todos.
- Para capturar el PDF que se abre en pestaña nueva (`Ver PDF`/`Imprimir`), Chromium
  **headless-shell** (el que Playwright usa por defecto en modo headless) NO tiene el visor de PDF
  y la pestaña queda en blanco con un `net::ERR_ABORTED` sobre la URL `blob:`. Hay que lanzar el
  navegador con `chromium.launch({ channel: "chromium", headless: true })` (el Chromium COMPLETO en
  modo headless nuevo, no el "shell") para que la extensión de PDF cargue y la captura salga bien.
  **Confirmado que ya está instalado** en el entorno de este testeo (no hace falta volver a correr
  `npx playwright install`).
- Para `Select`/`Checkbox`/`Input` de shadcn con `<Label htmlFor="id">` + el control con ese mismo
  `id` (Traspasos, Bajas, Conteo Físico), `page.getByLabel(...)` SÍ funciona — son un patrón
  distinto al de `ComboboxField`/`NumberField` de arriba. Para filas de una tabla con checkbox +
  input editable (lotes de un Traspaso o una Baja), lo más simple es
  `page.getByRole("row", { name: /DESCRIPCION DEL ITEM/ })` y buscar el checkbox/input DENTRO de esa
  fila — no hace falta `.last()` ahí porque cada fila ya es única por su descripción.
- Cuando un diálogo (`Dialog`/`AlertDialog`) tiene un botón con el MISMO texto que el botón que lo
  abrió (ej. "Reingresar" abre el diálogo y el diálogo también se confirma con "Reingresar"),
  escopar con `page.getByRole("dialog").getByRole("button", { name: "...", exact: true })` para el
  botón de DENTRO del diálogo — si no, Playwright tira error de estricto por encontrar dos.

| Conteo físico de cierre en OFNAL | `OFNAL-00001-2026` (id 3). Sin diferencias a propósito (39 PAQUETE de Papel Bond y 3 PAR de Guantes de Cuero, exactamente lo que el sistema ya tenía), solo para cumplir el requisito del cierre de gestión. | 4 |
| Cierre de gestión 2026 | **OFICINA NACIONAL** (saldo final Bs 94,50) y **LA PAZ** (saldo final Bs 50,50), los dos marcados "anticipado" (se cerraron el 16/12/2026, antes de fin de año). Cochabamba y Santa Cruz siguen "Sin movimientos". | 4 |
| Logo Ministerio reemplazado | Casillero "Ministerio" de `/logos` reemplazado DOS VECES con placeholders de prueba (para que el Historial mostrara una versión real) — queda reemplazado al cierre de esta tanda; INIAF e INIAF (fondo oscuro) siguen en el original. Se puede restaurar el original desde la misma pantalla si se prefiere. | 4 |

### Para la tanda 4

- **Gestión 2026**, dos almacenes con movimientos: **OFNAL** (ingresos, egreso, traspaso de salida,
  baja) y **LPZ** (traspasos de entrada, conteo físico, reingreso). SC y CB siguen sin ningún
  movimiento — el Cierre de Gestión ahí va a decir "sin movimientos".
- **LPZ ya tiene un Conteo Físico de la gestión 2026** (`LPZ-00001-2026`): cumple el requisito del
  Cierre de Gestión para ESE almacén. **OFNAL todavía NO tiene ninguno** — si la tanda 4 quiere
  cerrar OFNAL además de LPZ, primero tiene que registrar un Conteo Físico ahí (puede ser chico, de
  1-2 ítems, alcanza con que exista). Si no, mostrar el cierre bloqueado por "falta conteo físico"
  es en sí mismo parte de lo que hay que documentar en esa sección (el aviso es real y vale la pena
  capturarlo).
- Para los **Reportes oficiales**, ya hay datos reales para que los dos "Estado de almacenes"
  (detalle y consolidado), el "Registro de ingresos", el "Registro de egresos" y el reporte de
  Kardex no salgan vacíos. Los Cuadros 5 y 6 del Ministerio (dentro de Cierre de Gestión) van a
  necesitar que al menos un almacén esté cerrado para no salir en modo "provisional" — documentar
  igual el modo provisional si se prefiere no cerrar los dos almacenes.
- El usuario `superadmin` es el único que ejecuta un Cierre de Gestión y el único que ve los
  Cuadros 5 y 6; `admin` y `super_admin` leen el resto de los reportes, `responsable_almacen` y
  `observador_almacen` también.
