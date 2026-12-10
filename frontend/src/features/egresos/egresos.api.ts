import { api } from "@/lib/api"

import type { PaginatedResult } from "@/lib/types"
import type {
  CreateEgresoPayload,
  Egreso,
  EgresoListItem,
  EntregaPayload,
  FilaReporteEgreso,
  QueryEgresos,
  ResumenEgresos,
  UpdateEgresoPayload,
} from "@/features/egresos/egresos.types"

/**
 * El `estado` admite varios valores y viaja **separado por coma**, que es lo que
 * el backend parsea (`toStringArray`). Se arma acá y no se deja al serializador
 * de axios, que mandaría `estado[]=A&estado[]=B`: eso también funcionaría hoy,
 * pero depende de cómo esté configurado el parser de query de Express y no se
 * ve en ningún lado. Así el formato de la URL está escrito en un solo lugar.
 */
function aParams(query: QueryEgresos) {
  return {
    ...query,
    estado: Array.isArray(query.estado) ? query.estado.join(",") : query.estado,
  }
}

export async function listarEgresos(
  query: QueryEgresos
): Promise<PaginatedResult<EgresoListItem>> {
  const { data } = await api.get<PaginatedResult<EgresoListItem>>("/egresos", {
    params: aParams(query),
  })
  return data
}

/**
 * Los egresos del rango sin paginar, para el reporte imprimible. Se agrega en
 * el servidor por la misma razón que el de ingresos: un reporte no se pagina.
 */
export async function reporteEgresos(
  query: QueryEgresos
): Promise<FilaReporteEgreso[]> {
  const { data } = await api.get<FilaReporteEgreso[]>("/egresos/reporte", {
    params: aParams(query),
  })
  return data
}

/** Cuántos egresos hay en cada etapa: alimenta las pestañas y el badge del menú. */
export async function resumenEgresos(): Promise<ResumenEgresos> {
  const { data } = await api.get<ResumenEgresos>("/egresos/resumen")
  return data
}

export async function obtenerEgreso(id: number): Promise<Egreso> {
  const { data } = await api.get<Egreso>(`/egresos/${id}`)
  return data
}

export async function crearEgreso(
  payload: CreateEgresoPayload
): Promise<Egreso> {
  const { data } = await api.post<Egreso>("/egresos", payload)
  return data
}

export async function actualizarEgreso(
  id: number,
  payload: UpdateEgresoPayload
): Promise<Egreso> {
  const { data } = await api.patch<Egreso>(`/egresos/${id}`, payload)
  return data
}

/**
 * Descarta un borrador. Se borra de verdad, a diferencia de todo lo demás del
 * sistema: todavía no es un documento (no tiene número) ni tocó stock. Uno CON
 * número no se descarta: se desiste (`desistirEgreso`).
 */
export async function descartarEgreso(id: number): Promise<void> {
  await api.delete(`/egresos/${id}`)
}

/**
 * Cierra un pedido CON número (enviado y rechazado) que no se va a reenviar.
 * Es el «descartar» de un pedido que ya es documento: no se borra.
 */
export async function desistirEgreso(
  id: number,
  motivo: string
): Promise<Egreso> {
  const { data } = await api.post<Egreso>(`/egresos/${id}/desistir`, {
    motivo,
  })
  return data
}

/** Lo manda al aprobador de unidad. Acá el backend estampa el correlativo. */
export async function enviarEgreso(id: number): Promise<Egreso> {
  const { data } = await api.post<Egreso>(`/egresos/${id}/enviar`)
  return data
}

/** Nivel 1: el aprobador de unidad. No ajusta cantidades. */
export async function aprobarEgreso(id: number): Promise<Egreso> {
  const { data } = await api.post<Egreso>(`/egresos/${id}/aprobar`)
  return data
}

/**
 * Almacenes con autorización: el responsable fija las cantidades (mismo
 * payload que la entrega) y pasa a autorización. No mueve stock.
 */
export async function revisarEgreso(
  id: number,
  payload: EntregaPayload
): Promise<Egreso> {
  const { data } = await api.post<Egreso>(`/egresos/${id}/revisar`, payload)
  return data
}

/** La cuenta que autoriza el almacén: vuelve al responsable para entregar. */
export async function autorizarEgreso(id: number): Promise<Egreso> {
  const { data } = await api.post<Egreso>(`/egresos/${id}/autorizar`)
  return data
}

/** El autorizador lo devuelve al encargado: vuelve a revisión. */
export async function devolverARevisionEgreso(
  id: number,
  motivo: string
): Promise<Egreso> {
  const { data } = await api.post<Egreso>(`/egresos/${id}/devolver-revision`, {
    motivo,
  })
  return data
}

/** Desde cualquier nivel: vuelve al solicitante. */
export async function rechazarEgreso(
  id: number,
  motivo: string
): Promise<Egreso> {
  const { data } = await api.post<Egreso>(`/egresos/${id}/rechazar`, { motivo })
  return data
}

/** Nivel 2: descarga el stock y escribe la SALIDA en el Kardex. */
export async function entregarEgreso(
  id: number,
  payload: EntregaPayload
): Promise<Egreso> {
  const { data } = await api.post<Egreso>(`/egresos/${id}/entregar`, payload)
  return data
}

/** Devuelve el material a sus lotes + REVERSIÓN en el Kardex. */
export async function anularEgreso(
  id: number,
  motivo: string
): Promise<Egreso> {
  const { data } = await api.post<Egreso>(`/egresos/${id}/anular`, { motivo })
  return data
}
