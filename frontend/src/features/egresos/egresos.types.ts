import { numeroDocumento, type RefAbreviatura } from "@/lib/formato"

import type { TonoPunto } from "@/components/data/tonos-estado"
import type { PaginationQuery } from "@/lib/types"

export type EstadoEgreso =
  | "BORRADOR"
  /**
   * Rechazado por el aprobador o por el almacén: vuelve al solicitante para
   * corregirlo y reenviarlo, CON su número (2026-10-28). Hasta esa fecha el
   * rechazo volvía a BORRADOR y se lo distinguía por tener número.
   */
  | "DEVUELTO"
  | "PENDIENTE_APROBADOR"
  /**
   * Solo en almacenes con autorización (2026-12-10): el responsable revisa y
   * ajusta cantidades; después autoriza la cuenta del almacén y recién ahí se
   * entrega (PENDIENTE_RESPONSABLE_ALMACEN).
   */
  | "PENDIENTE_REVISION"
  | "PENDIENTE_AUTORIZACION"
  | "PENDIENTE_RESPONSABLE_ALMACEN"
  | "ENTREGADO"
  | "ANULADO"
  /**
   * Cierre de un DEVUELTO que no se va a reenviar. Reemplaza a «descartar»
   * para esos: ya son documento y no se borran (2026-10-27).
   */
  | "DESISTIDO"

/**
 * Los estados en manos del SOLICITANTE: los únicos que se editan y en los que
 * corre el reloj de la reserva. Espeja `ESTADOS_CON_RELOJ` del backend.
 */
export const ESTADOS_DEL_SOLICITANTE: EstadoEgreso[] = ["BORRADOR", "DEVUELTO"]

/**
 * Enviado y esperando una decisión. Espeja `ESTADOS_EN_CIRCUITO` del backend:
 * si se agrega un paso, va acá.
 */
export const ESTADOS_EN_CIRCUITO: EstadoEgreso[] = [
  "PENDIENTE_APROBADOR",
  "PENDIENTE_REVISION",
  "PENDIENTE_AUTORIZACION",
  "PENDIENTE_RESPONSABLE_ALMACEN",
]

/**
 * Etiqueta CORTA, para los badges de las tablas y la ficha. Dice qué falta, en
 * dos palabras: en una celda de tabla, «Esperando al aprobador de unidad»
 * empujaba el ancho de toda la columna.
 */
/**
 * Un pedido con número de una gestión que ya terminó (2026-11-16, cierre de
 * gestión): desde el 1/1 solo se devuelve o se desiste. Aprobar, entregar,
 * modificar o reenviar lo rechaza el backend (`exigirPedidoDeLaGestion`); acá
 * solo se esconden esos botones. Un pedido sin número todavía no es de ninguna
 * gestión.
 */
export function esDeGestionTerminada(egreso: { gestion: number | null }) {
  return egreso.gestion != null && egreso.gestion < new Date().getFullYear()
}

export const ESTADO_LABEL: Record<EstadoEgreso, string> = {
  // Los tres estados en curso forman UNA serie —PENDIENTE DE ENVÍO → DE
  // APROBACIÓN → DE ENTREGA→ ENTREGADO—: cada uno nombra el paso que falta, en el
  // registro formal que usa la institución. Si cambiás uno, cambiá los tres: que
  // dos sigan un patrón y el tercero otro es lo que hace que un estado se lea
  // como de otro sistema.
  //
  // «Borrador» quedó fuera de la pantalla (2026-07-30): hablaba del documento y
  // no del paso pendiente, y sonaba a algo sin terminar. En la BD el enum SIGUE
  // llamándose BORRADOR — es interno y renombrarlo costaría una migración sin
  // ninguna ganancia.
  BORRADOR: "Pendiente de envío",
  // Fuera de la serie a propósito (elegido por el usuario el 2026-10-28): dice
  // lo que pasó, y el recuadro de la ficha nombra quién lo devolvió y por qué.
  // Se descartó «Rechazado», que se lee como un trámite cerrado.
  DEVUELTO: "Devuelto",
  PENDIENTE_APROBADOR: "Pendiente de aprobación",
  // Los dos pasos de los almacenes con autorización, en la misma serie.
  PENDIENTE_REVISION: "Pendiente de revisión",
  PENDIENTE_AUTORIZACION: "Pendiente de autorización",
  PENDIENTE_RESPONSABLE_ALMACEN: "Pendiente de entrega",
  ENTREGADO: "Entregado",
  ANULADO: "Anulado",
  DESISTIDO: "Desistido",
}

/**
 * Etiqueta LARGA, donde hay lugar y conviene ser explícito: el selector de
 * filtros y el campo «Estado» del PDF. Nombra a QUIÉN espera el pedido, que es
 * lo único que la etiqueta corta no dice.
 *
 * «Aprobador de unidad» y no «jefe de unidad»: es como se llama el rol en el
 * sistema (enum `Rol.aprobador`). El único lugar donde sobrevive «Jefe» es el
 * pie de firmas del PDF, que replica el documento oficial.
 */
export const ESTADO_DETALLE: Record<EstadoEgreso, string> = {
  BORRADOR: "Pendiente de envío",
  DEVUELTO: "Devuelto al solicitante para corregir",
  PENDIENTE_APROBADOR: "Esperando al aprobador de unidad",
  PENDIENTE_REVISION: "Esperando la revisión del almacén",
  PENDIENTE_AUTORIZACION: "Esperando la autorización",
  PENDIENTE_RESPONSABLE_ALMACEN: "Esperando entrega en almacén",
  ENTREGADO: "Entregado",
  ANULADO: "Anulado",
  DESISTIDO: "Desistido por el solicitante",
}

/**
 * Color del punto del badge. El badge es siempre igual y solo cambia el punto
 * (ver `BadgeEstado`), así que esto es lo único que distingue un estado de otro
 * a la distancia.
 */
export const ESTADO_PUNTO: Record<EstadoEgreso, TonoPunto> = {
  // Todavía no salió: no espera a nadie más que a su autor.
  BORRADOR: "neutro",
  // Espera a alguien —a su solicitante— y con plazo: no es un borrador quieto.
  DEVUELTO: "espera",
  PENDIENTE_APROBADOR: "espera",
  // Ya pasó la aprobación: avanzó un paso y está en manos del almacén.
  PENDIENTE_REVISION: "proceso",
  // Espera una firma, como la aprobación.
  PENDIENTE_AUTORIZACION: "espera",
  PENDIENTE_RESPONSABLE_ALMACEN: "proceso",
  ENTREGADO: "ok",
  ANULADO: "alto",
  // Cerrado sin entregarse: el mismo semáforo que una baja.
  DESISTIDO: "alto",
}

/**
 * El paso que hace el SISTEMA cuando vence la reserva de 48 h sin que el pedido
 * se envíe: le quita los ítems. Es el único que no cambia el estado (BORRADOR →
 * BORRADOR o DEVUELTO → DEVUELTO) y el único sin usuario.
 */
export function esVaciado(paso: {
  estadoAnterior: EstadoEgreso | null
  estadoNuevo: EstadoEgreso
}) {
  return (
    paso.estadoAnterior === paso.estadoNuevo &&
    ESTADOS_DEL_SOLICITANTE.includes(paso.estadoNuevo)
  )
}

/**
 * El paso de un RECHAZO: de un estado pendiente al solicitante. Los nuevos
 * terminan en DEVUELTO; los anteriores al 2026-10-28 quedaron registrados
 * terminando en BORRADOR (el historial no se reescribe) y se narran igual.
 */
export function esRechazo(paso: {
  estadoAnterior: EstadoEgreso | null
  estadoNuevo: EstadoEgreso
}) {
  return (
    paso.estadoAnterior != null &&
    ESTADOS_EN_CIRCUITO.includes(paso.estadoAnterior) &&
    ESTADOS_DEL_SOLICITANTE.includes(paso.estadoNuevo)
  )
}

/**
 * El autorizador devolvió el pedido AL ENCARGADO para corregir la revisión
 * (2026-12-10): vuelve a revisión, no al solicitante.
 */
export function esDevolucionARevision(paso: {
  estadoAnterior: EstadoEgreso | null
  estadoNuevo: EstadoEgreso
}) {
  return (
    paso.estadoAnterior === "PENDIENTE_AUTORIZACION" &&
    paso.estadoNuevo === "PENDIENTE_REVISION"
  )
}

/**
 * Qué HIZO la persona en cada paso del historial, en pasado. Se deriva de la
 * transición (de qué estado a cuál), no del estado nuevo a secas: mostrar
 * «Esperando entrega · PEDRO FERRANO» describe dónde quedó el pedido, pero deja
 * afuera lo único que importa del renglón, que Pedro lo APROBÓ.
 *
 * El segundo texto dice a quién le queda la pelota, que es lo que la gente
 * quiere saber al mirar un pedido en curso.
 */
export function describirPaso(paso: {
  estadoAnterior: EstadoEgreso | null
  estadoNuevo: EstadoEgreso
}): {
  accion: string
  consecuencia?: string
  /** Verbo suelto, para armar «Aprobó el 20/03/2026, 14:12». */
  verbo: string
  /**
   * Con qué sombrero actuó la persona. Se deduce de la transición —el circuito
   * define quién puede hacer cada paso— y no del rol guardado en su usuario:
   * un admin puede aprobar en lugar del aprobador, y aun así el paso que quedó
   * registrado es la aprobación de la unidad.
   */
  actor: string
} {
  const { estadoAnterior: de, estadoNuevo: a } = paso

  if (de === null) {
    return { accion: "Creó el pedido", verbo: "Creó", actor: "Solicitante" }
  }

  if (esVaciado(paso)) {
    return {
      accion: "Venció la reserva",
      consecuencia: "se quitaron los ítems: hay que volver a elegirlos",
      verbo: "Venció",
      actor: "Sistema",
    }
  }

  if (a === "DESISTIDO") {
    return {
      accion: "Desistió del pedido",
      consecuencia: "queda cerrado sin entregarse",
      verbo: "Desistió",
      // Lo hace su solicitante, o un admin por él: el paso es el mismo.
      actor: "Solicitante",
    }
  }

  if (a === "ANULADO") {
    return de === "ENTREGADO"
      ? {
          accion: "Anuló la entrega",
          consecuencia: "el material volvió a sus lotes",
          verbo: "Anuló",
          actor: "Encargado de almacén",
        }
      : { accion: "Anuló el pedido", verbo: "Anuló", actor: "Almacén" }
  }

  if (esRechazo(paso)) {
    return {
      accion: "Rechazó el pedido",
      consecuencia: "vuelve al solicitante para corregirlo",
      verbo: "Rechazó",
      // Rechaza cada nivel en el suyo; de dónde venía dice cuál fue.
      actor:
        de === "PENDIENTE_APROBADOR"
          ? "Aprobador de unidad"
          : de === "PENDIENTE_AUTORIZACION"
            ? "Autorizador"
            : "Encargado de almacén",
    }
  }

  if (a === "PENDIENTE_APROBADOR") {
    // El reenvío de un devuelto. Los anteriores al estado DEVUELTO salían de
    // BORRADOR y se narran como envío, que es lo que dijo siempre el historial.
    if (de === "DEVUELTO") {
      return {
        accion: "Reenvió el pedido corregido",
        consecuencia: "pasa al aprobador de unidad",
        verbo: "Reenvió",
        actor: "Solicitante",
      }
    }
    return {
      accion: "Envió el pedido",
      consecuencia: "pasa al aprobador de unidad",
      verbo: "Envió",
      actor: "Solicitante",
    }
  }

  if (esDevolucionARevision(paso)) {
    return {
      accion: "Devolvió el pedido al encargado",
      consecuencia: "vuelve a revisión para corregir las cantidades",
      verbo: "Devolvió",
      actor: "Autorizador",
    }
  }

  if (a === "PENDIENTE_REVISION") {
    return {
      accion: "Aprobó el pedido",
      consecuencia: "pasa a revisión del almacén",
      verbo: "Aprobó",
      actor: "Aprobador de unidad",
    }
  }

  if (a === "PENDIENTE_AUTORIZACION") {
    return {
      accion: "Revisó las cantidades",
      consecuencia: "pasa a autorización",
      verbo: "Revisó",
      actor: "Encargado de almacén",
    }
  }

  if (
    a === "PENDIENTE_RESPONSABLE_ALMACEN" &&
    de === "PENDIENTE_AUTORIZACION"
  ) {
    return {
      accion: "Autorizó el pedido",
      consecuencia: "pasa al almacén para la entrega",
      verbo: "Autorizó",
      actor: "Autorizador",
    }
  }

  if (a === "PENDIENTE_RESPONSABLE_ALMACEN") {
    return {
      accion: "Aprobó el pedido",
      consecuencia: "pasa al almacén",
      verbo: "Aprobó",
      actor: "Aprobador de unidad",
    }
  }

  return {
    accion: "Entregó el material",
    consecuencia: "se descontó del stock",
    verbo: "Entregó",
    actor: "Encargado de almacén",
  }
}

interface RefNombre {
  id: number
  nombre: string
}

interface RefPersona extends RefNombre {
  cargo: string | null
}

/** A qué rol le toca el pedido ahora (ver `EsperaEgreso`). */
export type RolEspera =
  | "solicitante"
  | "aprobador"
  | "responsable_almacen"
  // El autorizador de almacén (2026-12-10).
  | "autorizador_almacen"
  // Quien tenía que decidir es la MISMA persona que pidió (el jefe que pide
  // para sí, el encargado que pide de su almacén): lo resuelve el
  // administrador (2026-12-07).
  | "administrador"

export const ROL_ESPERA_LABEL: Record<RolEspera, string> = {
  solicitante: "solicitante",
  aprobador: "aprobador de unidad",
  responsable_almacen: "encargado de almacén",
  autorizador_almacen: "autorizador de almacén",
  administrador: "administrador",
}

/**
 * QUIÉN tiene el pedido ahora y DESDE CUÁNDO. Lo deduce el backend del estado
 * (`conEspera`), no se guarda: si cambian al aprobador, sus pedidos pasan solos
 * al nuevo. `persona: null` = el paso no tiene a nadie designado y el pedido no
 * va a avanzar (no hay suplencia). `desde` = el último cambio de estado.
 */
export interface EsperaEgreso {
  rol: RolEspera
  persona: (RefPersona & { usuario: string }) | null
  desde: string
  /**
   * El autorizador lo devolvió al encargado y espera que corrija la revisión
   * (2026-12-10): el listado lo marca para que no parezca un pedido nuevo.
   */
  devolucion: { motivo: string | null } | null
}

/** El lote del que sale el material: de él derivan ítem, fuente y precio. */
export interface LoteDeLinea {
  id: number
  precioUnitario: string
  saldoCantidad: string
  /** Nota que el almacén escribió al recibir el material (ej. «COLOR NEGRO»). */
  observacion: string | null
  item: {
    id: number
    codigo: string
    descripcion: string
    unidadMedida: string
    /** Ruta relativa de la foto de catálogo (`/uploads/items/…`) o null. */
    imagenUrl: string | null
    partida: { id: number; codigo: string }
  }
  ingreso: {
    id: number
    numero: number | null
    gestion: number | null
    fechaIngreso: string
    almacen: RefAbreviatura
    fuenteFinanciamiento: RefNombre | null
    /** Si el lote llegó por un traspaso, ese es su documento. */
    traspaso: {
      id: number
      numero: number
      gestion: number
      almacenOrigen: RefAbreviatura
    } | null
    /** Lote de la carga inicial del sistema anterior: no tiene número. */
    saldoInicial: boolean
  }
}

/**
 * «DESCRIPCIÓN (nota del lote)» — la misma convención con que la nota de ingreso
 * imprime la observación de su línea.
 *
 * La nota es del LOTE, no de la línea de egreso: el egreso no lleva observación
 * propia, a propósito (lo que hay que aclarar de un pedido va en la
 * justificación). Ahí es donde el almacén anotó la marca o el color al recibir
 * el material, así que es lo único que distingue dos lotes del mismo ítem, que
 * en el catálogo comparten descripción **y foto**. Sin esto, un pedido se arma,
 * se aprueba y se entrega nombrando solo «BOTAS DE AGUA» cuando en la estantería
 * hay negras y azules.
 *
 * Va en los cinco lugares donde se nombra el material (selector de lotes,
 * diálogo de la foto, ficha, diálogo de entrega y PDF): mostrarla en uno solo
 * deja al que entrega sin el dato que tuvo el que pidió.
 */
export function descripcionConNota(
  descripcion: string,
  observacion: string | null
) {
  return observacion ? `${descripcion} (${observacion})` : descripcion
}

export interface EgresoDetalle {
  id: number
  ingresoDetalleId: number
  cantidadSolicitada: string
  /** Null hasta la entrega. La ajusta solo el responsable de almacén. */
  cantidadEntregada: string | null
  /**
   * Lo que el responsable dejó al revisar y se autorizó (almacenes con
   * autorización). Tope de la entrega; null si no pasó por revisión.
   */
  cantidadAutorizada: string | null
  /**
   * Cuánto puede pedir ESTE pedido del lote: el saldo menos lo reservado por
   * los DEMÁS pedidos (la misma cuenta del backend al guardar). El disponible
   * del stock no sirve acá: ya le resta la reserva de este mismo pedido. `null`
   * fuera de edición (enviado o cerrado).
   */
  disponible: number | null
  ingresoDetalle: LoteDeLinea
}

export interface EgresoHistorial {
  id: number
  estadoAnterior: EstadoEgreso | null
  estadoNuevo: EstadoEgreso
  motivo: string | null
  createdAt: string
  /** Null solo en el paso que hace el sistema (ver `esVaciado`). */
  usuario: RefNombre | null
}

/** Forma completa (GET /egresos/:id). */
export interface Egreso {
  id: number
  estado: EstadoEgreso
  /** Nulos mientras es borrador: el número se estampa al enviar. */
  numero: number | null
  gestion: number | null
  almacenId: number
  unidadId: number
  justificacion: string
  reservaDesde: string
  /**
   * Hasta cuándo reserva su material mientras está pendiente de envío (48 h
   * corridas desde que quedó en manos del solicitante: al crearlo, al
   * rechazarlo o al volver a elegir ítems). `null` en cualquier otro estado:
   * enviado, el reloj no corre. Lo calcula el backend.
   */
  reservaVence: string | null
  /** Ver `EsperaEgreso`. `null` en los cerrados. */
  espera: EsperaEgreso | null
  fechaEnvio: string | null
  fechaEntrega: string | null
  createdAt: string
  updatedAt: string
  almacen: RefNombre &
    RefAbreviatura & {
      /** Sus pedidos pasan por la autorización del autorizador de almacén. */
      requiereAutorizacion: boolean
    }
  unidad: { id: number; nombre: string; sigla: string }
  solicitante: RefPersona & { usuario: string }
  entregadoPorId: number | null
  entregadoPor: RefPersona | null
  anuladoPorId: number | null
  anuladoPor: RefNombre | null
  anuladoEn: string | null
  motivoAnulacion: string | null
  detalles: EgresoDetalle[]
  historial: EgresoHistorial[]
  _count: { detalles: number }
  /**
   * El pedido es de la MISMA persona que lo mira (aunque con otra cuenta): no
   * lo puede aprobar, rechazar ni entregar. Lo calcula el backend.
   */
  propio: boolean
}

/** Forma liviana del listado (GET /egresos). */
export interface EgresoListItem {
  id: number
  estado: EstadoEgreso
  numero: number | null
  gestion: number | null
  almacenId: number
  unidadId: number
  justificacion: string
  reservaDesde: string
  /** Ver `Egreso.reservaVence`. */
  reservaVence: string | null
  /** Ver `EsperaEgreso`. `null` en los cerrados. */
  espera: EsperaEgreso | null
  fechaEnvio: string | null
  fechaEntrega: string | null
  createdAt: string
  almacen: RefNombre & RefAbreviatura
  unidad: { id: number; nombre: string; sigla: string }
  solicitante: RefPersona & { usuario: string }
  _count: { detalles: number }
}

/**
 * En qué anda la reserva de un pedido pendiente de envío, para el aviso del
 * listado y de la ficha. `null` si no aplica (enviado, cerrado).
 *
 * - `vigente`: reserva hasta `vence`.
 * - `vencida`: pasó el plazo pero todavía figuran ítems — el proceso que lo
 *   vacía corre cada minuto. El material ya está liberado, y editar o
 *   enviar lo vacía en el acto.
 * - `vacio`: ya se le quitaron los ítems; hay que volver a elegirlos.
 */
export function estadoReserva(
  egreso: Pick<EgresoListItem, "estado" | "reservaVence">,
  cantidadItems: number,
  ahora: Date = new Date()
):
  | { tipo: "vigente"; vence: Date }
  | { tipo: "vencida"; vence: Date }
  | { tipo: "vacio" }
  | null {
  if (!ESTADOS_DEL_SOLICITANTE.includes(egreso.estado) || !egreso.reservaVence)
    return null
  if (cantidadItems === 0) return { tipo: "vacio" }
  const vence = new Date(egreso.reservaVence)
  return vence > ahora ? { tipo: "vigente", vence } : { tipo: "vencida", vence }
}

/**
 * Los estados que MOVIERON stock: uno generó la SALIDA en el Kardex y el otro su
 * REVERSIÓN. Es de lo que se hace el «Registro de egresos» — los demás son
 * papeleo en curso, y una reserva no es un movimiento.
 *
 * Sin este recorte el reporte sumaba en su total pedidos que todavía estaban en
 * la estantería, y encima por la cantidad SOLICITADA: la entregada la ajusta el
 * responsable recién al entregar.
 */
export const ESTADOS_CON_MOVIMIENTO: EstadoEgreso[] = ["ENTREGADO", "ANULADO"]

/**
 * Cuántos egresos hay en cada etapa, dentro del alcance del usuario
 * (`GET /egresos/resumen`).
 *
 * Hoy lo consume solo el **badge del menú lateral**, que usa `bandeja`. El resto
 * de los conteos viaja igual porque son una sola consulta y sirven para el
 * próximo que los necesite — el listado NO los usa: se filtra con sus controles
 * de siempre (botón de bandeja + selector de estado).
 */
export interface ResumenEgresos {
  /**
   * Los que esperan una acción MÍA. `null` cuando el rol no tiene bandeja
   * (admin, super_admin, observador): ven todo, pero nada los espera a ellos.
   * No es lo mismo que `0`, que sería «te corresponde y está vacía».
   */
  bandeja: number | null
  sinEnviar: number
  enCurso: number
  cerrados: number
  /**
   * Alguno de los almacenes que veo tiene el circuito de 4 pasos
   * (`requiereAutorizacion`): el Inicio suma la tarjeta de ese tramo.
   */
  conAutorizacion: boolean
  /**
   * De mi bandeja, cuántos volvieron del autorizador para corregir la
   * revisión: el badge del menú los distingue (2026-12-10).
   */
  devueltos: number
}

export interface QueryEgresos extends PaginationQuery {
  /** Uno o varios estados. Viajan separados por coma (`ENTREGADO,ANULADO`). */
  estado?: EstadoEgreso | EstadoEgreso[]
  gestion?: number
  almacenId?: number
  unidadId?: number
  /** `true` = solo los que esperan una decisión mía (la bandeja del rol). */
  pendientesMios?: boolean
  /**
   * Rango (`YYYY-MM-DD`) sobre la fecha que muestra el listado: la de ENVÍO y,
   * mientras el pedido es borrador, la de creación. Extremos inclusivos.
   */
  desde?: string
  hasta?: string
}

/**
 * Fila del reporte imprimible (`GET /egresos/reporte`): sin paginar y en orden
 * cronológico. Más liviana que la del listado — solo lo que se imprime.
 */
export interface FilaReporteEgreso {
  id: number
  estado: EstadoEgreso
  numero: number | null
  gestion: number | null
  fechaEnvio: string | null
  fechaEntrega: string | null
  justificacion: string
  createdAt: string
  almacen: RefNombre & RefAbreviatura
  unidad: { id: number; sigla: string }
  solicitante: RefNombre
  items: number
  /**
   * Lo que vale el pedido: `cantidadEntregada ?? cantidadSolicitada` por el
   * precio de su lote. Lo entregado si ya salió, lo pedido mientras espera —
   * por eso la fila del reporte lleva también el estado.
   */
  total: string
}

export interface LineaPayload {
  ingresoDetalleId: number
  cantidadSolicitada: number
}

export interface CreateEgresoPayload {
  justificacion: string
  detalles: LineaPayload[]
}

/** Al editar el borrador, `detalles` REEMPLAZA la lista completa. */
export interface UpdateEgresoPayload {
  justificacion?: string
  detalles?: LineaPayload[]
}

export interface EntregaPayload {
  lineas: { detalleId: number; cantidadEntregada: number }[]
}

/**
 * Etiqueta impresa del número: `001-2026`. Un borrador todavía no tiene número
 * —se estampa al enviar, para que uno descartado no deje un hueco en la serie—
 * y por eso devuelve «—». El formato vive en `lib/formato.ts`, con el de
 * ingresos: era el mismo string armado a mano en nueve lugares.
 */
export const etiquetaNumero = numeroDocumento
