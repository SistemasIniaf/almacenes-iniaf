import { BadgeEstado } from "@/components/data/BadgeEstado"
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
import { useTitulares } from "@/features/usuarios/useUsuarios"
import { getApiErrorMessage } from "@/lib/api"
import { cn } from "@/lib/utils"

import type { Usuario } from "@/features/usuarios/usuarios.types"

const fechaHora = (iso: string) =>
  new Date(iso).toLocaleString("es-BO", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  })

interface TitularesSheetProps {
  usuario: Usuario
  onClose: () => void
}

/**
 * Quiénes ocuparon una cuenta de puesto y cuándo (2026-12-07): «resp.nacional
 * fue de Mayra hasta el 15/08 y desde entonces es de Juan». Es lo que responde
 * en una auditoría quién era el responsable en una fecha. Se monta al abrirse,
 * así la consulta no sale por cada fila de la tabla.
 */
export function TitularesSheet({ usuario, onClose }: TitularesSheetProps) {
  const { data, isPending, isError, error } = useTitulares(usuario.id)

  return (
    <Sheet open onOpenChange={(abierto) => !abierto && onClose()}>
      {/* Mismos ajustes que el historial de egresos (ver HistorialSheet). */}
      <SheetContent
        side="right"
        className={cn(
          "gap-0 bg-zinc-50 data-[side=right]:w-full sm:max-w-lg! dark:bg-zinc-950",
          "[&_[data-slot=sheet-close]]:text-destructive"
        )}
      >
        <SheetHeader>
          <SheetTitle>Titulares de «{usuario.usuario}»</SheetTitle>
          <SheetDescription>
            Quién ocupó esta cuenta y en qué período. Cada documento queda a
            nombre de quien la tenía cuando lo firmó.
          </SheetDescription>
        </SheetHeader>

        <div className="scrollbar-fino flex-1 overflow-y-auto px-4 py-2">
          {isPending && (
            <div className="flex flex-col gap-3">
              {Array.from({ length: 2 }).map((_, i) => (
                <Skeleton key={i} className="h-24 w-full" />
              ))}
            </div>
          )}

          {isError && (
            <p className="text-sm text-destructive">
              {getApiErrorMessage(error, "No se pudo cargar el historial.")}
            </p>
          )}

          {data && (
            <ol className="flex flex-col gap-3">
              {data.map((t) => (
                <li
                  key={t.id}
                  className="flex flex-col gap-1 rounded-md border bg-card p-3 text-sm shadow-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-medium">{t.persona.nombre}</span>
                    {t.hasta === null ? (
                      <BadgeEstado tono="ok">Vigente</BadgeEstado>
                    ) : null}
                  </div>
                  <span className="text-xs text-muted-foreground">
                    CI {t.persona.ci ?? "sin cargar"}
                    {t.cargo ? ` · ${t.cargo}` : ""}
                  </span>
                  <span>
                    Desde el {fechaHora(t.desde)}
                    {t.hasta ? ` hasta el ${fechaHora(t.hasta)}` : ""}
                  </span>
                  {t.motivo && (
                    <span className="text-muted-foreground">
                      Motivo: {t.motivo}
                    </span>
                  )}
                  {t.asignadoPor && (
                    <span className="text-xs text-muted-foreground">
                      Asignado por {t.asignadoPor.nombre} (
                      {t.asignadoPor.usuario})
                    </span>
                  )}
                  {/* Inventario de entrega del cargo (Manual 5.7), solo en
                      responsable_almacen. Informativo. */}
                  {(t.conteoFisicoEntrega || t.supervisadoPor) && (
                    <span className="text-xs text-muted-foreground">
                      Entrega verificada
                      {t.conteoFisicoEntrega
                        ? ` con el conteo físico Nº ${t.conteoFisicoEntrega.numero}/${t.conteoFisicoEntrega.gestion}`
                        : ""}
                      {t.supervisadoPor
                        ? ` · Supervisó: ${t.supervisadoPor}`
                        : ""}
                    </span>
                  )}
                </li>
              ))}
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
