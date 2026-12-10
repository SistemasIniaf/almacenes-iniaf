import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import { useVersionesUnidad } from "@/features/unidades/useUnidades"
import { getApiErrorMessage } from "@/lib/api"
import { cn } from "@/lib/utils"

import type {
  UnidadArbol,
  UnidadReferida,
  UnidadVersion,
} from "@/features/unidades/unidades.types"

const fechaHora = (iso: string) =>
  new Date(iso).toLocaleString("es-BO", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })

const nombreDe = (u: UnidadReferida | null, siNo: string) =>
  u ? `${u.nombre} (${u.sigla})` : siNo

interface Cambio {
  campo: string
  antes: string
  ahora: string
}

/**
 * Qué cambió de una versión a la siguiente. Se compara campo por campo en vez
 * de guardar el «qué» aparte: la versión ES la foto, y así el texto no puede
 * desalinearse de lo que quedó guardado.
 */
function cambiosEntre(
  anterior: UnidadVersion,
  actual: UnidadVersion
): Cambio[] {
  const cambios: Cambio[] = []
  if (anterior.nombre !== actual.nombre)
    cambios.push({
      campo: "Nombre",
      antes: anterior.nombre,
      ahora: actual.nombre,
    })
  if (anterior.sigla !== actual.sigla)
    cambios.push({ campo: "Sigla", antes: anterior.sigla, ahora: actual.sigla })
  if ((anterior.padre?.id ?? null) !== (actual.padre?.id ?? null))
    cambios.push({
      campo: "Depende de",
      antes: nombreDe(anterior.padre, "Oficina inicial (raíz)"),
      ahora: nombreDe(actual.padre, "Oficina inicial (raíz)"),
    })
  if (anterior.grupo !== actual.grupo)
    cambios.push({
      campo: "Grupo",
      antes: anterior.grupo ?? "—",
      ahora: actual.grupo ?? "—",
    })
  if (anterior.activo !== actual.activo)
    cambios.push({
      campo: "Estado",
      antes: anterior.activo ? "Activa" : "Dada de baja",
      ahora: actual.activo ? "Activa" : "Dada de baja",
    })
  if (
    (anterior.unidadAprobadora?.id ?? null) !==
    (actual.unidadAprobadora?.id ?? null)
  )
    cambios.push({
      campo: "Pedidos aprobados por",
      antes: nombreDe(anterior.unidadAprobadora, "Su propio aprobador"),
      ahora: nombreDe(actual.unidadAprobadora, "Su propio aprobador"),
    })
  return cambios
}

interface HistorialUnidadSheetProps {
  unidad: UnidadArbol
  onClose: () => void
}

/**
 * Historia de una unidad en un panel lateral: cada versión con su período, el
 * motivo, quién la hizo y qué cambió respecto de la anterior. Es lo que
 * responde «¿cómo se llamaba esta unidad en 2026?» o «¿quién la movió?».
 *
 * Se monta solo al abrirse, así la consulta no sale por cada fila del árbol.
 */
export function HistorialUnidadSheet({
  unidad,
  onClose,
}: HistorialUnidadSheetProps) {
  const {
    data: versiones,
    isPending,
    isError,
    error,
  } = useVersionesUnidad(unidad.id)

  return (
    <Sheet open onOpenChange={(abierto) => !abierto && onClose()}>
      {/* Mismo armado que el historial de egresos (ver HistorialSheet): el
          `data-[side=right]:w-full`, el `!` del ancho y el fondo gris sólido
          no son decorativos. */}
      <SheetContent
        side="right"
        className={cn(
          "gap-0 bg-zinc-50 data-[side=right]:w-full sm:max-w-lg! dark:bg-zinc-950",
          "[&_[data-slot=sheet-close]]:text-destructive [&_[data-slot=sheet-close]]:hover:bg-destructive/10 [&_[data-slot=sheet-close]]:hover:text-destructive"
        )}
      >
        <SheetHeader>
          <SheetTitle>Historial de la unidad</SheetTitle>
          <SheetDescription>
            <span className="font-medium text-foreground">{unidad.nombre}</span>{" "}
            <span className="font-mono">{unidad.sigla}</span>
          </SheetDescription>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto px-4 py-2">
          {isPending && (
            <div className="flex flex-col gap-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-24 w-full" />
              ))}
            </div>
          )}

          {isError && (
            <p className="text-sm text-destructive">
              {getApiErrorMessage(error, "No se pudo cargar el historial.")}
            </p>
          )}

          {versiones && (
            <ol className="flex flex-col gap-3">
              {versiones.map((v, i) => {
                // Vienen de la más reciente a la primera: la anterior es la siguiente.
                const anterior = versiones[i + 1]
                const cambios = anterior ? cambiosEntre(anterior, v) : []
                const vigente = v.hasta === null
                return (
                  <li
                    key={v.id}
                    className={cn(
                      "rounded-md border bg-card p-3 text-sm shadow-sm",
                      vigente && "border-primary/60"
                    )}
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                      <span className="font-medium">
                        {anterior ? "Cambio" : "Alta"}
                        {vigente && (
                          <span className="ml-2 rounded bg-primary px-1.5 py-px text-xs font-semibold text-primary-foreground">
                            Vigente
                          </span>
                        )}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {fechaHora(v.desde)}
                        {v.hasta && ` → ${fechaHora(v.hasta)}`}
                      </span>
                    </div>

                    {anterior ? (
                      cambios.length > 0 ? (
                        <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
                          {cambios.map((c) => (
                            <div key={c.campo} className="contents">
                              <dt className="text-muted-foreground">
                                {c.campo}
                              </dt>
                              <dd>
                                <span className="text-muted-foreground line-through">
                                  {c.antes}
                                </span>{" "}
                                → <span className="font-medium">{c.ahora}</span>
                              </dd>
                            </div>
                          ))}
                        </dl>
                      ) : null
                    ) : (
                      <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
                        <dt className="text-muted-foreground">Nombre</dt>
                        <dd className="font-medium">{v.nombre}</dd>
                        <dt className="text-muted-foreground">Sigla</dt>
                        <dd className="font-mono">{v.sigla}</dd>
                        <dt className="text-muted-foreground">Depende de</dt>
                        <dd>{nombreDe(v.padre, "Oficina inicial (raíz)")}</dd>
                      </dl>
                    )}

                    {v.motivo && (
                      <p className="mt-2 rounded bg-muted px-2 py-1">
                        <span className="text-muted-foreground">Motivo: </span>
                        {v.motivo}
                      </p>
                    )}
                    <p className="mt-1 text-xs text-muted-foreground">
                      {v.registradoPor
                        ? `Por ${v.registradoPor.nombre} (${v.registradoPor.usuario})`
                        : "Carga inicial del sistema"}
                    </p>
                  </li>
                )
              })}
            </ol>
          )}
        </div>

        <SheetFooter>
          <Button onClick={onClose}>Cerrar</Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
