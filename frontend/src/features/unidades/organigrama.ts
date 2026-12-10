import type { NodoOrganigrama } from "@/features/unidades/unidades.types"

/**
 * Piezas del organigrama a una fecha que comparten la pantalla y el PDF: así
 * los dos aplanan y cuentan igual. Viven sueltas (no en el componente) por el
 * fast-refresh de Vite.
 */

/** Una fila del organigrama aplanado: la unidad y su nivel en el árbol. */
export interface FilaOrganigrama {
  nodo: NodoOrganigrama
  nivel: number
}

/** El árbol en orden de lectura (padre, después sus hijos), con su nivel. */
export function aplanar(
  nodos: NodoOrganigrama[],
  nivel = 0
): FilaOrganigrama[] {
  return nodos.flatMap((nodo) => [
    { nodo, nivel },
    ...aplanar(nodo.hijos, nivel + 1),
  ])
}

export function contarUnidades(nodos: NodoOrganigrama[]): number {
  return nodos.reduce((suma, n) => suma + 1 + contarUnidades(n.hijos), 0)
}

/** `AAAA-MM-DD` → `31/12/2026`, sin pasar por `Date` (no corre el día). */
export function fechaDia(dia: string): string {
  const [anio, mes, d] = dia.split("-")
  return `${d}/${mes}/${anio}`
}

/** El día anterior a `dia` (`AAAA-MM-DD`): «cómo estaba ANTES del cambio». */
export function diaAnterior(dia: string): string {
  const [anio, mes, d] = dia.split("-").map(Number)
  const fecha = new Date(anio, mes - 1, d - 1)
  const m = String(fecha.getMonth() + 1).padStart(2, "0")
  const dd = String(fecha.getDate()).padStart(2, "0")
  return `${fecha.getFullYear()}-${m}-${dd}`
}
