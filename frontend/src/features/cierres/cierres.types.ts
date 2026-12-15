import type { RefAbreviatura } from "@/lib/formato"
import type { EstadoEgreso } from "@/features/egresos/egresos.types"
import type { PaginationQuery } from "@/lib/types"

/** Espejo de `GET /cierres/estado`: qué le falta cerrar a cada almacén. */
export interface EstadoCierres {
  gestionActual: number
  almacenes: EstadoAlmacen[]
}

export interface EstadoAlmacen {
  almacen: { id: number; nombre: string; activo: boolean }
  ultimaCerrada: number | null
  /** null = no tiene nada que cerrar (al día, sin movimientos o dado de baja y vacío). */
  gestionPendiente: number | null
  /** La pendiente es la gestión EN CURSO: cerrarla congela el almacén hasta el 1/1. */
  anticipado: boolean
  /** Pedidos de la gestión pendiente sin entregar ni desistir: traban el cierre. */
  pedidosAbiertos: PedidoAbierto[]
  /** Sin ningún Conteo Físico de esta gestión (2026-12-15): también traba el cierre. */
  faltaConteo: boolean
}

export interface PedidoAbierto {
  id: number
  numero: number | null
  gestion: number | null
  estado: EstadoEgreso
  solicitante: { nombre: string }
  almacen: RefAbreviatura
}

export interface CierreListItem {
  id: number
  gestion: number
  anticipado: boolean
  cerradoEn: string
  valorInicial: string
  valorEntradas: string
  valorSalidas: string
  valorFinal: string
  almacen: { id: number; nombre: string; abreviatura?: string | null }
  cerradoPor: { id: number; nombre: string; usuario: string }
}

/** Una fila de la FOTO: un lote con lo que tenía, entró, salió y quedó. */
export interface CierreSaldo {
  id: number
  ingresoDetalleId: number
  precioUnitario: string
  cantidadInicial: string
  cantidadEntradas: string
  cantidadEntradasTraspaso: string
  cantidadSalidas: string
  cantidadSalidasTraspaso: string
  cantidadFinal: string
  item: {
    id: number
    codigo: string
    descripcion: string
    unidadMedida: string
  }
  partida: { id: number; codigo: string; denominacion: string }
  fuenteFinanciamiento: { id: number; nombre: string } | null
}

export interface DocumentosGestion {
  ingresosConfirmados: number
  ingresosAnulados: number
  egresosEntregados: number
  egresosAnulados: number
  egresosDesistidos: number
  traspasosEnviados: number
  traspasosRecibidos: number
}

/** Un documento citado en el acta: número + gestión + fecha. */
export interface DocumentoCitado {
  numero: number | null
  gestion: number | null
  fecha: string | null
}

/**
 * Lo que el acta remite según el Manual de Administración de Almacenes
 * (3.2 n): los conteos físicos de la gestión y los 3 últimos ingresos y
 * salidas.
 */
export interface VerificacionCierre {
  conteos: (DocumentoCitado & { observacion: string; items: number })[]
  ultimosIngresos: DocumentoCitado[]
  ultimosEgresos: DocumentoCitado[]
}

export interface Cierre extends CierreListItem {
  saldos: CierreSaldo[]
  documentos: DocumentosGestion
  verificacion: VerificacionCierre
}

export interface QueryCierres extends PaginationQuery {
  almacenId?: number
  gestion?: number
}

export interface CerrarGestionPayload {
  almacenId: number
  gestion: number
  confirmarAnticipado?: boolean
}

/** Espejo de `GET /cierres/gestiones`: de la primera con movimientos a la en curso. */
export interface GestionCuadros {
  gestion: number
  almacenesCerrados: number
}

export interface QueryCuadros {
  gestion: number
  /** Sin almacén: el cuadro INSTITUCIONAL (todos los almacenes). */
  almacenId?: number
}

/** Una fila del Cuadro 6: un ítem a un precio (lotes y fuentes sumados). */
export interface FilaCuadro {
  itemId: number
  codigo: string
  descripcion: string
  unidadMedida: string
  partidaCodigo: string
  partidaDenominacion: string
  precio: string
  cantInicial: string
  cantEntradas: string
  cantSalidas: string
  cantFinal: string
  valInicial: string
  valEntradas: string
  valSalidas: string
  valFinal: string
}

/** Espejo de `GET /cierres/cuadros`. */
export interface DatosCuadros {
  gestion: number
  /** null = institucional. */
  almacen: { id: number; nombre: string } | null
  /** Algún almacén incluido no cerró la gestión: sus cifras son VISTA PREVIA (calculadas hoy). */
  provisional: boolean
  pendientes: { id: number; nombre: string }[]
  cierres: {
    almacen: { id: number; nombre: string }
    anticipado: boolean
    cerradoEn: string
  }[]
  filas: FilaCuadro[]
}
