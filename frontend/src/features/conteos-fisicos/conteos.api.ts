import { api } from "@/lib/api"

import type { PaginatedResult } from "@/lib/types"
import type {
  Conteo,
  ConteoListItem,
  CreateConteoPayload,
  QueryConteos,
  ReingresarSobrantePayload,
  ResolverFaltantePayload,
} from "@/features/conteos-fisicos/conteos.types"

/** Registra la reposición o el descargo de un faltante (Manual 5.3). */
export async function resolverFaltante(
  conteoId: number,
  detalleId: number,
  payload: ResolverFaltantePayload
): Promise<Conteo> {
  const { data } = await api.post<Conteo>(
    `/conteos-fisicos/${conteoId}/detalles/${detalleId}/resolver-faltante`,
    payload
  )
  return data
}

export async function listarConteos(
  query: QueryConteos
): Promise<PaginatedResult<ConteoListItem>> {
  const { data } = await api.get<PaginatedResult<ConteoListItem>>(
    "/conteos-fisicos",
    { params: query }
  )
  return data
}

export async function obtenerConteo(id: number): Promise<Conteo> {
  const { data } = await api.get<Conteo>(`/conteos-fisicos/${id}`)
  return data
}

/** Registra el conteo: NO mueve stock, solo compara y deja el registro. */
export async function crearConteo(
  payload: CreateConteoPayload
): Promise<Conteo> {
  const { data } = await api.post<Conteo>("/conteos-fisicos", payload)
  return data
}

/** Reingresa un sobrante de este conteo: crea un Ingreso real a precio Bs 0. */
export async function reingresarSobrante(
  conteoId: number,
  payload: ReingresarSobrantePayload
): Promise<{ id: number; numero: number; gestion: number }> {
  const { data } = await api.post(
    `/conteos-fisicos/${conteoId}/reingresar-sobrante`,
    payload
  )
  return data
}
