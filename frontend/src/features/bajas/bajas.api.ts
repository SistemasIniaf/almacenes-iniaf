import { api } from "@/lib/api"

import type { PaginatedResult } from "@/lib/types"
import type {
  Baja,
  BajaListItem,
  CreateBajaPayload,
  LoteDisponibleBaja,
  QueryBajas,
} from "@/features/bajas/bajas.types"

export async function listarBajas(
  query: QueryBajas
): Promise<PaginatedResult<BajaListItem>> {
  const { data } = await api.get<PaginatedResult<BajaListItem>>("/bajas", {
    params: query,
  })
  return data
}

export async function obtenerBaja(id: number): Promise<Baja> {
  const { data } = await api.get<Baja>(`/bajas/${id}`)
  return data
}

/** Lotes con saldo del almacén, con lo reservado y el disponible. */
export async function lotesDeAlmacen(
  almacenId: number
): Promise<LoteDisponibleBaja[]> {
  const { data } = await api.get<LoteDisponibleBaja[]>("/bajas/lotes", {
    params: { almacenId },
  })
  return data
}

/** Registra la baja: descuenta los saldos y deja la salida en el kardex. */
export async function crearBaja(payload: CreateBajaPayload): Promise<Baja> {
  const { data } = await api.post<Baja>("/bajas", payload)
  return data
}
