import { Undo2 } from "lucide-react"

import type { EgresoListItem } from "@/features/egresos/egresos.types"

/**
 * «Devuelto por el autorizador», bajo el estado (2026-12-10): el autorizador
 * lo devolvió al encargado para corregir la revisión. Sin esto se ve igual que
 * un pedido que llega a revisión por primera vez. El motivo, al pasar el
 * mouse. La comparten el listado de Egresos y el Inicio.
 */
export function MarcaDevolucion({
  egreso,
}: {
  egreso: Pick<EgresoListItem, "espera">
}) {
  const devolucion = egreso.espera?.devolucion
  if (!devolucion) return null
  return (
    <p
      className="mt-1 flex items-center gap-1 text-xs font-medium text-amber-600 dark:text-amber-400"
      title={devolucion.motivo ? `Motivo: ${devolucion.motivo}` : undefined}
    >
      <Undo2 className="size-3 shrink-0" />
      Devuelto por el autorizador
    </p>
  )
}
