import { numeroDocumento, type RefAbreviatura } from "@/lib/formato"

import type { PaginationQuery } from "@/lib/types"

interface Ref {
  id: number
  nombre: string
}

/** Número impreso del conteo: `LPZ-00001-2026` (serie propia del almacén). */
export const etiquetaNumero = (c: {
  numero: number
  gestion: number
  almacen: RefAbreviatura
}) => numeroDocumento(c)

export interface ItemConteo {
  id: number
  codigo: string
  descripcion: string
  unidadMedida: string
}

export interface ConteoListItem {
  id: number
  numero: number
  gestion: number
  fecha: string
  observacion: string
  almacen: Ref & RefAbreviatura
  registradoPor: Ref
  itemsContados: number
  diferencias: number
}

/**
 * Cómo se resolvió un FALTANTE (Manual de Administración de Almacenes 5.3):
 * reposición física en 48 h, o descargo (la referencia va en la observación).
 */
export type ResolucionFaltante = "REPOSICION" | "DESCARGO"

export const RESOLUCION_LABEL: Record<ResolucionFaltante, string> = {
  REPOSICION: "Repuesto",
  DESCARGO: "Descargo",
}

export interface ConteoDetalle {
  id: number
  cantidadSistema: string
  cantidadFisica: string
  item: ItemConteo
  resolucion: ResolucionFaltante | null
  resolucionObservacion: string | null
  resueltoEn: string | null
  resueltoPor: (Ref & { cargo: string | null }) | null
  /** Lo ya reingresado de un sobrante desde este conteo, y en qué ingresos. */
  reingresado: { cantidad: number; ingresos: string[] } | null
}

export interface Conteo {
  id: number
  numero: number
  gestion: number
  fecha: string
  observacion: string
  createdAt: string
  /** Hasta cuándo se pueden reponer los faltantes: fecha del conteo + 48 h. */
  plazoReposicion: string
  almacen: Ref & RefAbreviatura
  registradoPor: Ref & { cargo: string | null }
  detalles: ConteoDetalle[]
}

export interface ResolverFaltantePayload {
  resolucion: ResolucionFaltante
  observacion: string
}

export interface QueryConteos extends PaginationQuery {
  almacenId?: number
  gestion?: number
}

export interface CreateConteoPayload {
  almacenId?: number
  observacion: string
  detalles: { itemId: number; cantidadFisica: number }[]
}

export interface ReingresarSobrantePayload {
  itemId: number
  cantidad: number
  fuenteFinanciamientoId: number
}

/**
 * `cantidadFisica - cantidadSistema`, redondeado a 2 decimales: negativo es
 * FALTANTE, positivo es SOBRANTE, cero es que cuadra.
 */
export const diferenciaDe = (d: {
  cantidadSistema: string
  cantidadFisica: string
}) =>
  Math.round((Number(d.cantidadFisica) - Number(d.cantidadSistema)) * 100) / 100
