import { api } from "@/lib/api"

import type {
  FilaReporteStock,
  LimiteStockPayload,
  PartidaStock,
  QueryStock,
  ResultadoStock,
} from "@/features/stock/stock.types"

export async function listarStock(query: QueryStock): Promise<ResultadoStock> {
  const { data } = await api.get<ResultadoStock>("/stock", {
    params: query,
  })
  return data
}

/** Solo las partidas que hoy tienen existencias (alimenta el selector). */
export async function listarPartidasConStock(
  query: QueryStock
): Promise<PartidaStock[]> {
  const { data } = await api.get<PartidaStock[]>("/stock/partidas", {
    params: query,
  })
  return data
}

/** Todas las existencias, sin paginar, agregadas para el reporte imprimible. */
export async function obtenerReporteStock(
  query: QueryStock
): Promise<FilaReporteStock[]> {
  const { data } = await api.get<FilaReporteStock[]>("/stock/reporte", {
    params: query,
  })
  return data
}

/** Fija (o limpia, mandando `null`) el mínimo/máximo de un ítem en un almacén. */
export async function setLimiteStock(payload: LimiteStockPayload) {
  const { data } = await api.put("/stock/limite", payload)
  return data
}
