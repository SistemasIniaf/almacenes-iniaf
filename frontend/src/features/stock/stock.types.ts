import type { RefAbreviatura } from "@/lib/formato"
import type { PaginatedResult, PaginationQuery } from "@/lib/types"

interface RefNombre {
  id: number
  nombre: string
}

/**
 * Un LOTE con saldo: una línea de ingreso que todavía tiene material.
 *
 * El almacén y la fuente no son del lote, son del ingreso que lo trajo — por eso
 * cuelgan de ahí. Los decimales llegan como string (Prisma Decimal).
 */
export interface LoteStock {
  id: number
  cantidad: string
  precioUnitario: string
  saldoCantidad: string
  /**
   * Comprometido por pedidos vivos (pendientes o borradores de menos de 48 h).
   * Llega como number: lo calcula el backend, no es una columna.
   */
  reservado: number
  /** `saldoCantidad − reservado`. Es lo que un egreso puede pedir de este lote. */
  disponible: number
  observacion: string | null
  ingreso: {
    id: number
    numero: number | null
    gestion: number | null
    /** La del ingreso: es la que ordena los lotes (más antiguo primero). */
    fechaIngreso: string
    fechaRemision: string | null
    almacen: RefNombre & RefAbreviatura
    fuenteFinanciamiento: RefNombre | null
    proveedor: RefNombre | null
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

/** Partida del clasificador a la que pertenece el ítem. */
export interface PartidaStock {
  id: number
  codigo: string
  denominacion: string
}

/** Un ítem con existencias: el saldo total y de qué lotes sale. */
export interface ItemStock {
  id: number
  codigo: string
  descripcion: string
  unidadMedida: string
  /** Ruta relativa de la foto de catálogo (`/uploads/items/…`) o null. */
  imagenUrl: string | null
  partida: PartidaStock
  /** Suma de los saldos de sus lotes. */
  saldoTotal: string
  lotes: LoteStock[]
}

export interface QueryStock extends PaginationQuery {
  almacenId?: number
  fuenteFinanciamientoId?: number
  itemId?: number
  partidaId?: number
  /** Por defecto el backend devuelve solo lo que tiene saldo. */
  conSaldo?: boolean
}

/**
 * Fila del reporte imprimible: es un ítem + fuente + precio (el lote, sumando
 * los que comparten los tres). Viene agregada y ordenada del backend.
 */
export interface FilaReporteStock {
  item: {
    id: number
    codigo: string
    descripcion: string
    unidadMedida: string
    partida: PartidaStock
  }
  fuente: { id: number; nombre: string } | null
  /**
   * Nota libre de la línea del ingreso («COLOR NEGRO»). Se imprime entre
   * paréntesis junto a la descripción, igual que en la nota de ingreso, y por
   * eso también separa filas: dos lotes que se distinguen por la observación no
   * son el mismo renglón.
   */
  observacion: string | null
  precioUnitario: number
  cantidad: number
  /**
   * Lo comprometido por pedidos vivos en esos lotes. Los «Estado de almacenes»
   * no lo imprimen (lo oficial es el saldo); lo usa «Existencias disponibles».
   */
  reservado: number
  valor: number
}

/** `GET /stock`: la página más el valor de TODO lo filtrado. */
export interface ResultadoStock extends PaginatedResult<ItemStock> {
  /** Mismo número que el «TOTAL GENERAL» de los reportes. */
  resumen: { valor: number }
}
