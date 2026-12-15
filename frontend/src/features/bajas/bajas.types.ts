import {
  documentoDeLote,
  numeroDocumento,
  type RefAbreviatura,
} from "@/lib/formato"

import type { PaginationQuery } from "@/lib/types"

interface Ref {
  id: number
  nombre: string
}

/** Las 5 causales del Capítulo VI del Manual de Administración de Almacenes. */
export type CausalBaja =
  | "DISPOSICION_DEFINITIVA"
  | "HURTO_ROBO_PERDIDA"
  | "MERMA_VENCIMIENTO_DETERIORO"
  | "INUTILIZACION_OBSOLESCENCIA"
  | "SINIESTRO"

/** Mismo texto que `ETIQUETA_CAUSAL_BAJA` del backend — no duplicar distinto. */
export const CAUSAL_BAJA_LABEL: Record<CausalBaja, string> = {
  DISPOSICION_DEFINITIVA: "Disposición definitiva",
  HURTO_ROBO_PERDIDA: "Hurto, robo o pérdida fortuita",
  MERMA_VENCIMIENTO_DETERIORO: "Merma, vencimiento o deterioro",
  INUTILIZACION_OBSOLESCENCIA: "Inutilización u obsolescencia",
  SINIESTRO: "Siniestro",
}

export const CAUSALES_BAJA = Object.keys(
  CAUSAL_BAJA_LABEL
) as CausalBaja[]

/** Número impreso de la baja: `LPZ-00001-2026` (serie propia del almacén). */
export const etiquetaNumero = (b: {
  numero: number
  gestion: number
  almacen: RefAbreviatura
}) => numeroDocumento(b)

/**
 * Un lote, tal como lo devuelve `GET /bajas/lotes` y la ficha de la baja.
 * Igual forma que `LoteTraspaso`: lo que distingue un lote es de qué ingreso
 * (o traspaso) viene, no de qué módulo se está mirando.
 */
export interface LoteBaja {
  id: number
  cantidad: string
  precioUnitario: string
  saldoCantidad: string
  observacion: string | null
  item: {
    id: number
    codigo: string
    descripcion: string
    unidadMedida: string
    partida: { id: number; codigo: string }
  }
  ingreso: {
    id: number
    numero: number | null
    gestion: number | null
    fechaIngreso: string
    almacen: RefAbreviatura
    fuenteFinanciamiento: Ref | null
    proveedor: Ref | null
    traspaso: {
      id: number
      numero: number
      gestion: number
      almacenOrigen: RefAbreviatura
    } | null
  }
}

/** Con lo reservado por pedidos en curso: solo `disponible` se puede dar de baja. */
export interface LoteDisponibleBaja extends LoteBaja {
  reservado: number
  disponible: number
}

export interface BajaListItem {
  id: number
  numero: number
  gestion: number
  fecha: string
  causal: CausalBaja
  respaldo: string
  motivo: string
  almacen: Ref & RefAbreviatura
  registradoPor: Ref
  lineas: number
  total: number
}

export interface Baja {
  id: number
  numero: number
  gestion: number
  fecha: string
  causal: CausalBaja
  respaldo: string
  motivo: string
  createdAt: string
  almacen: Ref & RefAbreviatura
  registradoPor: Ref & { cargo: string | null }
  detalles: {
    id: number
    cantidad: string
    ingresoDetalle: LoteBaja
  }[]
}

export interface QueryBajas extends PaginationQuery {
  almacenId?: number
  gestion?: number
  causal?: CausalBaja
}

export interface CreateBajaPayload {
  almacenId?: number
  causal: CausalBaja
  respaldo: string
  motivo: string
  detalles: { ingresoDetalleId: number; cantidad: number }[]
}

/** De qué documento viene un lote: `ingreso 001-2026` o `traspaso 002-2026`. */
export const documentoLote = (ingreso: LoteBaja["ingreso"]): string =>
  documentoDeLote(ingreso)

/** «BOLÍGRAFO (COLOR AZUL)», como en la nota de ingreso. */
export const descripcionLote = (lote: LoteBaja) =>
  lote.observacion
    ? `${lote.item.descripcion} (${lote.observacion})`
    : lote.item.descripcion
