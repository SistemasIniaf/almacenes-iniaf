import { useState } from "react"
import { CalendarIcon, FileText, Loader2 } from "lucide-react"
import { es } from "date-fns/locale"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { Skeleton } from "@/components/ui/skeleton"
import { useAuth } from "@/features/auth/hooks/useAuth"
import {
  aplanar,
  contarUnidades,
  diaAnterior,
  fechaDia,
  porGrupo,
} from "@/features/unidades/organigrama"
import {
  useCambiosOrganigrama,
  useOrganigrama,
} from "@/features/unidades/useUnidades"
import { getApiErrorMessage } from "@/lib/api"
import { aIsoLocal } from "@/lib/fechas"
import { abrirPestanaPdf, mostrarPdf } from "@/lib/pdf"
import { SUPERFICIE_CAMPO, cn } from "@/lib/utils"

interface OrganigramaDialogProps {
  onClose: () => void
}

/**
 * El organigrama COMO ERA a una fecha, con su PDF. Sale de la historia de las
 * unidades (`GET /unidades/organigrama`), así que muestra los nombres, siglas y
 * dependencias de ese día: lo que se necesita para auditar documentos viejos y
 * para dejar constancia del organigrama antes de aplicar un MOF nuevo.
 *
 * Se monta solo al abrirse: la consulta no sale con la pantalla.
 */
export function OrganigramaDialog({ onClose }: OrganigramaDialogProps) {
  const { user } = useAuth()
  const [dia, setDia] = useState(() => aIsoLocal(new Date()))
  const [calendarioAbierto, setCalendarioAbierto] = useState(false)
  const [generando, setGenerando] = useState(false)
  const { data, isPending, isError, error } = useOrganigrama(dia)
  // Los atajos son los días en que DE VERDAD cambió el organigrama, no fechas
  // fijas de cierre: un MOF nuevo puede regir desde cualquier mes.
  const { data: cambios = [] } = useCambiosOrganigrama()
  const diaHoy = aIsoLocal(new Date())

  const hoy = new Date()
  const [a, m, d] = dia.split("-").map(Number)
  const elegido = new Date(a, m - 1, d)

  async function verPdf() {
    if (!data) return
    // La pestaña se abre DENTRO del gesto del clic (ver lib/pdf.ts).
    const ventana = abrirPestanaPdf()
    setGenerando(true)
    try {
      const { crearOrganigramaPdf, nombreArchivoOrganigrama } =
        await import("@/features/unidades/organigrama-pdf")
      const datos = {
        fecha: dia,
        unidades: data.unidades,
        emitidoEn: new Date(),
        usuario: user?.nombre ?? "—",
      }
      await mostrarPdf(
        ventana,
        await crearOrganigramaPdf(datos),
        nombreArchivoOrganigrama(datos)
      )
    } catch (e) {
      ventana?.close()
      toast.error(
        e instanceof Error
          ? `No se pudo generar el PDF: ${e.message}`
          : "No se pudo generar el PDF del organigrama"
      )
    } finally {
      setGenerando(false)
    }
  }

  const grupos = data ? porGrupo(data.unidades) : []
  const total = data ? contarUnidades(data.unidades) : 0

  return (
    <Dialog open onOpenChange={(abierto) => !abierto && onClose()}>
      <DialogContent className="flex max-h-[90vh] flex-col sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Organigrama a una fecha</DialogTitle>
          <DialogDescription>
            Cómo estaban las unidades al cierre del día elegido: nombres, siglas
            y dependencias de ese momento, aunque después hayan cambiado.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-wrap items-center gap-2">
          <Popover open={calendarioAbierto} onOpenChange={setCalendarioAbierto}>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className={cn(
                  "w-44 justify-start font-normal",
                  SUPERFICIE_CAMPO
                )}
              >
                <CalendarIcon className="size-4 opacity-60" />
                Al {fechaDia(dia)}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                locale={es}
                captionLayout="dropdown"
                defaultMonth={elegido}
                selected={elegido}
                disabled={{ after: hoy }}
                onSelect={(fecha) => {
                  if (!fecha) return
                  setDia(aIsoLocal(fecha))
                  setCalendarioAbierto(false)
                }}
              />
            </PopoverContent>
          </Popover>
          <Button
            variant={dia === diaHoy ? "secondary" : "ghost"}
            size="sm"
            onClick={() => setDia(diaHoy)}
          >
            Hoy
          </Button>
        </div>

        {/* Cada cambio registrado, con «antes» (cierre del día anterior) y
            «después» (cierre de ese día). */}
        <div className="flex flex-col gap-1">
          <span className="text-xs font-medium text-muted-foreground">
            Cambios de organigrama registrados
          </span>
          {cambios.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Todavía no se registró ningún cambio: el organigrama es el de la
              carga inicial.
            </p>
          ) : (
            <ul className="max-h-28 overflow-y-auto rounded-md border bg-card text-sm">
              {cambios.map((c) => (
                <li
                  key={c.dia}
                  className="flex items-center gap-2 border-b px-2 py-1 last:border-b-0"
                >
                  <span className="shrink-0 font-medium">
                    {fechaDia(c.dia)}
                  </span>
                  <span
                    className="min-w-0 flex-1 truncate text-muted-foreground"
                    title={c.motivos.join(" · ")}
                  >
                    {c.motivos.join(" · ") || "Sin motivo"} · {c.unidades}{" "}
                    {c.unidades === 1 ? "unidad" : "unidades"}
                  </span>
                  <Button
                    variant={dia === diaAnterior(c.dia) ? "secondary" : "ghost"}
                    size="sm"
                    className="h-7"
                    onClick={() => setDia(diaAnterior(c.dia))}
                  >
                    Antes
                  </Button>
                  <Button
                    variant={dia === c.dia ? "secondary" : "ghost"}
                    size="sm"
                    className="h-7"
                    onClick={() => setDia(c.dia)}
                  >
                    Después
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto rounded-md border bg-card shadow-sm">
          {isPending && (
            <div className="flex flex-col gap-2 p-3">
              {Array.from({ length: 8 }).map((_, i) => (
                <Skeleton key={i} className="h-6 w-full" />
              ))}
            </div>
          )}
          {isError && (
            <p className="p-4 text-sm text-destructive">
              {getApiErrorMessage(error, "No se pudo armar el organigrama.")}
            </p>
          )}
          {data && total === 0 && (
            <p className="p-6 text-center text-sm text-muted-foreground">
              No había unidades registradas al {fechaDia(dia)}.
            </p>
          )}
          {grupos.map(([grupo, raices]) => (
            <div key={grupo}>
              <h3 className="border-b bg-muted px-3 py-1.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                {grupo}
              </h3>
              {aplanar(raices).map(({ nodo, nivel }) => (
                <div
                  key={nodo.id}
                  className="flex items-center gap-2 border-b px-3 py-1 text-sm last:border-b-0"
                  style={{ paddingLeft: `${nivel * 1.25 + 0.75}rem` }}
                >
                  <span
                    className={cn(
                      "flex-1 truncate",
                      nivel <= 1 && "font-medium"
                    )}
                  >
                    {nodo.nombre}
                  </span>
                  <span className="shrink-0 font-mono text-xs text-muted-foreground">
                    {nodo.sigla}
                  </span>
                  {nodo.unidadAprobadora && (
                    <span
                      className="shrink-0 text-xs text-muted-foreground"
                      title={`Sus pedidos los aprobaba ${nodo.unidadAprobadora.nombre}`}
                    >
                      ↳ {nodo.unidadAprobadora.sigla}
                    </span>
                  )}
                </div>
              ))}
            </div>
          ))}
        </div>

        <DialogFooter className="items-center sm:justify-between">
          <span className="text-sm text-muted-foreground">
            {data && `${total} unidades activas`}
          </span>
          <div className="flex gap-2">
            <Button variant="outline" onClick={onClose}>
              Cerrar
            </Button>
            <Button
              onClick={verPdf}
              disabled={!data || total === 0 || generando}
            >
              {generando ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <FileText className="size-4" />
              )}
              Ver PDF
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
