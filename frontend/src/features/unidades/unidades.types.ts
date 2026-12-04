import type { PaginationQuery } from "@/lib/types"

export interface Unidad {
  id: number
  nombre: string
  sigla: string
  activo: boolean
  /** Grupo (MOF, OTROS...). Lo elige la raíz; los hijos lo heredan. */
  grupo: string | null
  padreId: number | null
  padre?: Unidad
  /**
   * Unidad cuyo aprobador decide los pedidos de esta. null = su propio
   * aprobador. Es para unidades de una sola persona (ej. Transparencia).
   */
  unidadAprobadoraId: number | null
  createdAt: string
  updatedAt: string
}

/** Nodo del arbol jerarquico que devuelve `GET /unidades/arbol`. */
export interface UnidadArbol extends Unidad {
  hijos: UnidadArbol[]
}

/** Espejo de `QueryUnidadesDto`: `q` busca en nombre y sigla. */
export interface QueryUnidades extends PaginationQuery {
  activo?: boolean
}

export interface CreateUnidadPayload {
  nombre: string
  sigla: string
  /** Requerido al crear una raíz; en un hijo se omite (hereda el del padre). */
  grupo?: string
  activo?: boolean
  padreId?: number | null
  unidadAprobadoraId?: number | null
}

export type UpdateUnidadPayload = Partial<CreateUnidadPayload>
