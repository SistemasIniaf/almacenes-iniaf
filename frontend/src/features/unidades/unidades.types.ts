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
  /**
   * Por qué cambia (ej. «MOF 2027, RA Nº 12/2027»). Queda en la historia de la
   * unidad. El backend lo EXIGE al cambiar nombre, sigla o «Depende de», y al
   * dar de baja.
   */
  motivo?: string
  /** Requerido al crear una raíz; en un hijo se omite (hereda el del padre). */
  grupo?: string
  activo?: boolean
  padreId?: number | null
  unidadAprobadoraId?: number | null
}

export type UpdateUnidadPayload = Partial<CreateUnidadPayload>

/** Una unidad del organigrama a una fecha, COMO ERA ese día. */
export interface NodoOrganigrama {
  id: number
  nombre: string
  sigla: string
  grupo: string | null
  /** En quién delegaba la aprobación ese día. */
  unidadAprobadora: UnidadReferida | null
  hijos: NodoOrganigrama[]
}

/** Un día en que cambió el organigrama (`GET /unidades/organigrama/cambios`). */
export interface CambioOrganigrama {
  /** `AAAA-MM-DD`, día de Bolivia. */
  dia: string
  /** Cuántas unidades se tocaron ese día. */
  unidades: number
  motivos: string[]
}

/** `GET /unidades/organigrama`: el instante reconstruido y el árbol. */
export interface Organigrama {
  instante: string
  unidades: NodoOrganigrama[]
}

/** Una unidad como se la nombra en su historia: con el nombre de ESE momento. */
export interface UnidadReferida {
  id: number
  nombre: string
  sigla: string
}

/**
 * Una VERSIÓN de la unidad (`GET /unidades/:id/versiones`): cómo era entre
 * `desde` y `hasta` (null = la vigente), por qué cambió y quién lo hizo. El
 * padre y la unidad aprobadora vienen con el nombre que tenían en ese momento.
 */
export interface UnidadVersion {
  id: number
  nombre: string
  sigla: string
  grupo: string | null
  activo: boolean
  padre: UnidadReferida | null
  unidadAprobadora: UnidadReferida | null
  desde: string
  hasta: string | null
  motivo: string | null
  /** null en la carga inicial (migración y seed). */
  registradoPor: { id: number; nombre: string; usuario: string } | null
}
