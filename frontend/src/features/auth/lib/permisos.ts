import type { AuthUser, Rol } from "@/features/auth/lib/auth.types"

/**
 * Espejo de los `@Roles(...)` de cada controlador del backend. La UI solo OCULTA
 * lo que el usuario no puede hacer; quien realmente autoriza es el backend.
 * Si cambia un `@Roles` alla, hay que reflejarlo aca.
 */
export const PERMISOS = {
  /** Unidades: escritura solo super_admin; admin unicamente lee (ver CLAUDE.md). */
  unidadesLeer: ["super_admin", "admin"],
  unidadesEscribir: ["super_admin"],

  /**
   * OJO: `almacenesLeer` gobierna el ítem de MENÚ (gestionar el catálogo), no
   * la lectura de `GET /almacenes`, que es más amplia — el
   * `responsable_almacen` y el `observador_almacen` también la tienen, porque
   * necesitan los nombres para los selectores y filtros. Esos hooks
   * (`useAlmacenesActivos`) no consultan este permiso.
   *
   * Escritura solo super_admin, igual que unidades y partidas: son los tres
   * catálogos estructurales del sistema (2026-08-03). El admin sigue leyendo,
   * porque necesita el selector de almacén al crear usuarios.
   */
  almacenesLeer: ["super_admin", "admin"],
  almacenesEscribir: ["super_admin"],

  proveedoresLeer: ["super_admin", "admin", "responsable_almacen"],
  proveedoresEscribir: ["super_admin", "admin"],

  /** Fuentes de financiamiento: cuarto catálogo estructural (2026-09-29,
   * junto a unidades/almacenes/partidas) — escritura solo super_admin. El
   * admin y el responsable_almacen solo leen (eligen la fuente en la
   * cabecera del ingreso). */
  fuentesLeer: ["super_admin", "admin", "responsable_almacen"],
  fuentesEscribir: ["super_admin"],

  /** Ingresos: escritura super_admin/admin/responsable_almacen; lectura además
   * observador_almacen (auditoría). El scope por almacén lo aplica el backend. */
  ingresosLeer: [
    "super_admin",
    "admin",
    "responsable_almacen",
    "observador_almacen",
  ],
  ingresosEscribir: ["super_admin", "admin", "responsable_almacen"],

  /** Egresos: los ve todo el circuito. El alcance (los míos / los de mi unidad
   * / los de mi almacén) lo aplica el backend, no la UI. Crear es solo del
   * solicitador; las decisiones las habilita cada pantalla según el estado. */
  egresosLeer: [
    "super_admin",
    "admin",
    "solicitador",
    "aprobador",
    "responsable_almacen",
    "autorizador_almacen",
    "observador_almacen",
  ],
  egresosCrear: ["solicitador"],

  /** Imprimir la «Solicitud de materiales»: almacén y administración. NO el
   * solicitante ni el aprobador de unidad — el documento oficial lo emite el
   * almacén (decisión del encargado, 2026-07-29). Es una regla de circuito, no
   * una barrera: el PDF se arma en el navegador con datos que `GET /egresos/:id`
   * ya devuelve, así que no hay endpoint que proteger. */
  egresosImprimir: ["super_admin", "admin", "responsable_almacen"],

  /** Stock: el solicitador entra desde 2026-07-29 — su pedido apunta a un lote,
   * así que necesita ver cuáles hay y con cuánto disponible. El aprobador, desde
   * 2026-07-31: firma sabiendo si queda material (entre que se arma el pedido y
   * su firma pueden pasar días). Los dos ven SOLO su almacén — eso lo aplica
   * `almacenesPermitidos` en el backend, no este mapa. */
  stockLeer: [
    "super_admin",
    "admin",
    "responsable_almacen",
    "observador_almacen",
    "solicitador",
    "aprobador",
    "autorizador_almacen",
  ],
  /** Configurar el mínimo/máximo de un ítem en un almacén (2026-12-15, Art.
   * 5.4 del Manual de Administración de Almacenes): mismo criterio que
   * Ingresos/Bajas/Conteos — rutina del almacén, no un cambio estructural. */
  stockLimitesEscribir: ["super_admin", "admin", "responsable_almacen"],
  /** Traspasos entre almacenes (2026-10-29, versión mínima): REGISTRAR es solo
   * del super_admin — es un cambio estructural, como cerrar un almacén. Los
   * leen además admin, y el responsable y el observador de los almacenes que
   * entregan o reciben (eso lo acota el backend). */
  traspasosLeer: [
    "super_admin",
    "admin",
    "responsable_almacen",
    "observador_almacen",
  ],
  traspasosEscribir: ["super_admin"],

  /** Bajas de bienes (2026-12-14, Capítulo VI del Manual de Administración de
   * Almacenes): escritura super_admin/admin/responsable_almacen — mismo
   * criterio que Ingresos, es rutina del almacén, no un cambio estructural
   * como un Traspaso. Lectura además para observador_almacen (auditoría). */
  bajasLeer: [
    "super_admin",
    "admin",
    "responsable_almacen",
    "observador_almacen",
  ],
  bajasEscribir: ["super_admin", "admin", "responsable_almacen"],

  /** Conteo Físico de inventario (2026-12-15, Art. 119 D.S. 0181): mismo
   * criterio que Ingresos/Bajas — es rutina del almacén, no un cambio
   * estructural. Lectura además para observador_almacen. */
  conteosFisicosLeer: [
    "super_admin",
    "admin",
    "responsable_almacen",
    "observador_almacen",
  ],
  conteosFisicosEscribir: ["super_admin", "admin", "responsable_almacen"],

  kardexLeer: [
    "super_admin",
    "admin",
    "responsable_almacen",
    "observador_almacen",
  ],

  /**
   * Emitir los REPORTES imprimibles: «Registro de ingresos», «Registro de
   * egresos», los dos «Estado de almacenes» y el kardex (2026-08-07).
   *
   * Es más acotado que ver las pantallas de las que salen: el `solicitador` y el
   * `aprobador` consultan stock y sus egresos porque lo necesitan para armar y
   * firmar un pedido, pero emitir el registro del almacén no es parte de su
   * trabajo. Ingresos y kardex ya venían así por los `@Roles` de su controlador;
   * egresos y stock necesitaron uno propio en el endpoint `reporte`.
   *
   * Acá SÍ hay endpoint que proteger (los `GET .../reporte`), a diferencia de
   * `egresosImprimir` — así que esto oculta el botón y el backend rechaza.
   */
  reportes: [
    "super_admin",
    "admin",
    "responsable_almacen",
    "observador_almacen",
  ],

  usuariosLeer: ["super_admin", "admin"],
  /** Crear, dar de baja, reactivar, restablecer la contraseña y copiar los
   * datos de acceso: solo el super_admin (2026-10-29). El admin solo mira. */
  usuariosEscribir: ["super_admin"],
  /** Editar (PATCH) es exclusivo del super_admin desde el 2026-09-29. */
  usuariosEditar: ["super_admin"],

  /** `GET /usuarios/mi-aprobador`: quién aprueba MIS pedidos. El solicitador
   * entra aunque no lea el padrón — es de su propia unidad y devuelve una sola
   * persona, para nombrarla al confirmar el envío de un egreso. */
  miAprobadorLeer: ["super_admin", "admin", "solicitador"],

  /** Items: la lectura era de CUALQUIER autenticado «porque el solicitador
   * necesita el catálogo para armar sus egresos». Eso valía cuando la línea del
   * egreso apuntaba a un ítem; desde el 2026-07-29 apunta a un LOTE y su
   * selector consulta `GET /stock`. El 2026-07-31 se recortó a quienes de verdad
   * lo consumen: el buscador del KARDEX y el selector de ítem del formulario de
   * INGRESO. Solo la escritura es admin. */
  itemsLeer: [
    "super_admin",
    "admin",
    "responsable_almacen",
    "observador_almacen",
  ],
  itemsEscribir: ["super_admin", "admin"],

  /** Partidas: lectura super_admin/admin; solo super_admin activa/desactiva. */
  partidasLeer: ["super_admin", "admin"],
  partidasEscribir: ["super_admin"],

  // Logos institucionales: solo el super_admin, igual que los catálogos
  // estructurales (salen impresos en todos los documentos). Leerlos no necesita
  // permiso: `GET /logos` es público porque los dibuja el login.
  logosEscribir: ["super_admin"],

  // Carga inicial de saldos del sistema anterior (2026-11-12): crea stock en
  // cualquier almacén, como un traspaso. Espeja el @Roles de SaldosInicialesController.
  saldosInicialesImportar: ["super_admin"],

  // Cierre de gestión por almacén (2026-11-16). Espeja CierresController: el
  // admin ve el estado, el historial y las actas; CERRAR es solo del
  // super_admin (no tiene vuelta atrás).
  cierresLeer: ["super_admin", "admin"],
  cierresEjecutar: ["super_admin"],

  // Existencias del sistema SCIPA (producción de semillas, 2026-12-01), de solo
  // lectura. Espeja ScipaController: sus almacenes no son ninguno de los
  // nuestros, así que los roles con alcance por almacén no tienen nada suyo ahí.
  scipaLeer: ["super_admin", "admin"],
} satisfies Record<string, readonly Rol[]>

export type Permiso = keyof typeof PERMISOS

export function tienePermiso(user: AuthUser | null, permiso: Permiso): boolean {
  if (!user) return false
  return (PERMISOS[permiso] as readonly Rol[]).includes(user.rol)
}
