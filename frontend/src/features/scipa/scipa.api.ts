import { api } from "@/lib/api"

import type { ExistenciasScipa } from "@/features/scipa/scipa.types"

/** Lo consulta NUESTRO backend a SCIPA en el momento (la clave vive allá). */
export async function obtenerExistenciasScipa(): Promise<ExistenciasScipa> {
  const { data } = await api.get<ExistenciasScipa>("/scipa/existencias")
  return data
}
