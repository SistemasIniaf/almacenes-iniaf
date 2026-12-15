import { useState } from "react"
import { ChevronDown, FileText, Loader2, Sheet } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useEstadoCierres } from "@/features/cierres/useCierres"
import { useCuadros, useGestionesCuadros } from "@/features/cierres/useCuadros"

import type { NumeroCuadro } from "@/features/cierres/lib/cuadros"

const INSTITUCIONAL = "institucional"

const DESCRIPCION: Record<NumeroCuadro, string> = {
  5: "Resumen por partida",
  6: "Detalle por ítem",
}

/**
 * Los Cuadros 5 y 6 de la DGCF. Son el MODELO para llenar la planilla que manda
 * el Ministerio: se eligen gestión y almacén (o el institucional) y se bajan en
 * PDF o en Excel.
 *
 * De un almacén que ya cerró la gestión salen de su cierre; de uno que no, son
 * la VISTA PREVIA de lo que daría cerrar hoy (2026-11-30), marcada PROVISIONAL.
 */
export function ReportesMinisterio() {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" className="shrink-0">
          <FileText className="size-4" />
          Reportes
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Reportes para el Ministerio de Economía</DialogTitle>
          <DialogDescription>
            Lo que pide la Dirección General de Contabilidad Fiscal para el
            cierre contable de cada gestión: cuánto había al empezar el año,
            cuánto entró, cuánto salió y cuánto quedó, en cantidades y en
            bolivianos.
          </DialogDescription>
        </DialogHeader>
        <CuadrosDgcf />
      </DialogContent>
    </Dialog>
  )
}

function CuadrosDgcf() {
  const { data: gestiones = [], isPending } = useGestionesCuadros()
  const { data: estado } = useEstadoCierres()
  const [gestionElegida, setGestionElegida] = useState<string | null>(null)
  const [alcance, setAlcance] = useState(INSTITUCIONAL)
  const { generar, generando } = useCuadros()

  // Sin elección, la más reciente (la en curso).
  const gestion =
    gestionElegida ?? (gestiones[0] ? String(gestiones[0].gestion) : null)
  const g = Number(gestion)

  // Los almacenes que tienen algo en esa gestión: los que ya la cerraron y los
  // que la deben (estos, en vista previa). Uno sin movimientos, o dado de baja
  // y vacío, no tiene cuadro.
  const almacenes = (estado?.almacenes ?? [])
    .flatMap((e) => {
      const cerrada = e.ultimaCerrada != null && e.ultimaCerrada >= g
      const debe = e.gestionPendiente != null && e.gestionPendiente <= g
      return cerrada || debe ? [{ ...e.almacen, cerrada }] : []
    })
    .sort((a, b) => a.nombre.localeCompare(b.nombre))

  if (isPending) return null

  if (gestiones.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Se habilita cuando algún almacén registre su primer ingreso: todavía no
        hay nada que reportar.
      </p>
    )
  }

  const query = {
    gestion: Number(gestion),
    ...(alcance === INSTITUCIONAL ? {} : { almacenId: Number(alcance) }),
  }

  const boton = (numero: NumeroCuadro) => {
    const ocupado = generando?.startsWith(`${numero}-`)
    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" disabled={generando != null}>
            {ocupado ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <FileText className="size-4" />
            )}
            {DESCRIPCION[numero]}
            <ChevronDown className="size-4 opacity-50" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-56">
          <DropdownMenuItem onClick={() => void generar(numero, "pdf", query)}>
            <FileText className="size-4" />
            <div>
              <div className="font-medium">PDF</div>
              <div className="text-xs text-muted-foreground">
                Para revisar e imprimir.
              </div>
            </div>
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() => void generar(numero, "excel", query)}
          >
            <Sheet className="size-4" />
            <div>
              <div className="font-medium">Excel</div>
              <div className="text-xs text-muted-foreground">
                Mismas columnas que la planilla del Ministerio.
              </div>
            </div>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-2 sm:flex-row">
        <Select
          value={gestion ?? undefined}
          onValueChange={(v) => {
            setGestionElegida(v)
            setAlcance(INSTITUCIONAL)
          }}
        >
          <SelectTrigger className="sm:w-40" aria-label="Gestión">
            <SelectValue />
          </SelectTrigger>
          <SelectContent position="popper">
            {gestiones.map((x) => (
              <SelectItem key={x.gestion} value={String(x.gestion)}>
                Gestión {x.gestion}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={alcance} onValueChange={setAlcance}>
          <SelectTrigger className="min-w-0 flex-1" aria-label="Almacén">
            <SelectValue />
          </SelectTrigger>
          <SelectContent position="popper">
            <SelectItem value={INSTITUCIONAL}>
              Institucional (todos los almacenes)
            </SelectItem>
            {almacenes.map((a) => (
              <SelectItem key={a.id} value={String(a.id)}>
                {a.nombre}
                {!a.cerrada && (
                  <span className="text-muted-foreground">
                    {" "}
                    · sin cerrar (vista previa)
                  </span>
                )}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="flex flex-wrap gap-2">
        {boton(5)}
        {boton(6)}
      </div>
      <p className="text-xs text-muted-foreground">
        De un almacén que ya cerró la gestión salen de los saldos guardados en
        su cierre. De uno que todavía no, son una vista previa: lo que quedaría
        si se cerrara hoy, calculado desde el kardex, y salen marcados
        PROVISIONAL. El institucional suma todos los almacenes y descuenta los
        traspasos entre ellos.
      </p>
    </div>
  )
}
