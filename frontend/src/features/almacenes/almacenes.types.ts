import type { PaginationQuery } from "@/lib/types"

/** Unidad del catálogo compartido, tal como la trae el almacén (aplanada). */
export interface UnidadDeAlmacen {
  id: number
  nombre: string
  sigla: string
  activo: boolean
  grupo: string | null
  padreId: number | null
}

export interface Almacen {
  id: number
  nombre: string
  /** null solo en almacenes creados antes de que fuera obligatoria (2026-11-24). */
  abreviatura: string | null
  activo: boolean
  /** Unidades que este almacén muestra en el selector de "unidad solicitante". */
  unidades: UnidadDeAlmacen[]
  /**
   * Sus pedidos pasan por la autorización del autorizador de almacén después
   * de la revisión del responsable (2026-12-10). false = el circuito de siempre.
   */
  requiereAutorizacion: boolean
  createdAt: string
  updatedAt: string
}

/** Espejo de `QueryAlmacenesDto`: `q` busca en nombre y abreviatura. */
export interface QueryAlmacenes extends PaginationQuery {
  activo?: boolean
  /** `nombre` = alfabético (selectores); sin él, por fecha (listados). */
  orden?: "nombre"
}

export interface CreateAlmacenPayload {
  nombre: string
  abreviatura: string
  activo?: boolean
  /** Ids de las unidades (catálogo compartido) que muestra el almacén. */
  unidadIds?: number[]
  requiereAutorizacion?: boolean
}

export type UpdateAlmacenPayload = Partial<CreateAlmacenPayload>
