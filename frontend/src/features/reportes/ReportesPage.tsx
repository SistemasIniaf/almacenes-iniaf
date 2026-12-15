import { useState } from "react"
import { CalendarIcon, FileText, Loader2, Sheet, X } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { useAlmacenesActivos } from "@/features/almacenes/useAlmacenes"
import { useAuth } from "@/features/auth/hooks/useAuth"
import { useFuentesActivas } from "@/features/fuentes-financiamiento/useFuentesFinanciamiento"
import {
  usePartidasConStock,
  useReporteStock,
  useStock,
} from "@/features/stock/useStock"
import { aIsoLocal } from "@/lib/fechas"
import { moneda } from "@/lib/formato"
import { cn, SUPERFICIE_CAMPO } from "@/lib/utils"

import type {
  FormatoReporte,
  TipoReporteStock,
} from "@/features/stock/useStock"

const TODOS = "todos"

/**
 * Página «Reportes» (2026-12-14, pedido del usuario): los documentos OFICIALES
 * de existencias, con sus propios filtros. Vivían en el menú de Stock, pero la
 * pantalla de stock muestra una fila por ítem y estos abren cada ítem por fuente
 * y precio, así que «sacar el reporte de lo que veo» se leía como que no
 * cuadraban. En Stock quedó solo «Existencias disponibles», que sí es la
 * pantalla en papel.
 *
 * Usa el mismo `GET /stock/reporte` y los mismos generadores de PDF y Excel:
 * solo cambió desde dónde se piden. Si se suman otros reportes institucionales,
 * van como otra tarjeta acá.
 */
const REPORTES: {
  tipo: TipoReporteStock
  titulo: string
  detalle: string
}[] = [
  {
    tipo: "detalle",
    titulo: "Estado de almacenes consolidado por ítem",
    detalle:
      "Cada ítem con su cantidad, precio y valor, abierto por fuente de financiamiento y agrupado por partida, con subtotales.",
  },
  {
    tipo: "consolidado",
    titulo: "Estado de almacenes consolidado por partida",
    detalle:
      "Resumen contable sin ítems: cuánto hay por partida y, dentro, por fuente. Sin almacén elegido sale como NACIONAL.",
  },
]

export function ReportesPage() {
  const { user } = useAuth()
  // Mismo criterio que Stock: el almacén solo se elige si se ve más de uno.
  const veVariosAlmacenes =
    user?.rol === "super_admin" ||
    user?.rol === "admin" ||
    user?.rol === "observador_almacen"

  const [almacenId, setAlmacenId] = useState<string>(TODOS)
  const [fuenteId, setFuenteId] = useState<string>(TODOS)
  const [partidaId, setPartidaId] = useState<string>(TODOS)
  const [enCurso, setEnCurso] = useState<string | null>(null)
  // «Al día» (2026-12-15, Manual de Administración de Almacenes): sin fecha es
  // el estado de HOY; con fecha, el saldo al cierre de ese día sale del kardex.
  const [fecha, setFecha] = useState<Date | undefined>()
  const [calendarioAbierto, setCalendarioAbierto] = useState(false)
  const fechaTexto = fecha?.toLocaleDateString("es-BO", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  })

  const { data: almacenes = [] } = useAlmacenesActivos({
    enabled: veVariosAlmacenes,
  })
  const { data: fuentes = [] } = useFuentesActivas()

  const filtrosBase = {
    almacenId: almacenId === TODOS ? undefined : Number(almacenId),
    fuenteFinanciamientoId: fuenteId === TODOS ? undefined : Number(fuenteId),
  }
  const { data: partidas = [] } = usePartidasConStock(filtrosBase)
  // Si la partida elegida deja de tener existencias con los otros filtros, vale
  // «todas»: si no, quedaría un filtro invisible que vacía el reporte.
  const partidaEfectiva =
    partidaId === TODOS || partidas.some((p) => String(p.id) === partidaId)
      ? partidaId
      : TODOS
  const filtros = {
    ...filtrosBase,
    partidaId: partidaEfectiva === TODOS ? undefined : Number(partidaEfectiva),
  }
  // Una sola fila: solo interesa el resumen (ítems y total) de lo filtrado,
  // para saber qué va a salir antes de generar.
  const { data: resumen, isPending: cargandoResumen } = useStock({
    ...filtros,
    page: 1,
    pageSize: 1,
  })
  const { abrirReporte, generando } = useReporteStock()

  const nombreAlmacen =
    almacenId === TODOS
      ? null
      : (almacenes.find((a) => String(a.id) === almacenId)?.nombre ?? "—")

  function generar(tipo: TipoReporteStock, formato: FormatoReporte) {
    setEnCurso(`${tipo}-${formato}`)
    // null = todos: el reporte se titula NACIONAL y omite la oficina.
    const query = fecha ? { ...filtros, fecha: aIsoLocal(fecha) } : filtros
    void abrirReporte(tipo, query, nombreAlmacen, formato).finally(() =>
      setEnCurso(null)
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Reportes</h1>
        <p className="text-sm text-muted-foreground">
          Documentos oficiales de existencias, para imprimir, archivar y rendir
          cuentas. Elegí los filtros y generá el reporte en PDF o Excel.
        </p>
      </div>

      <div className="rounded-md border bg-card p-4 shadow-sm">
        <div className="mb-3 text-sm font-medium">Filtros</div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex flex-col gap-1.5">
            <span className="text-xs text-muted-foreground">Al día</span>
            <div className="flex gap-1">
              <Popover
                open={calendarioAbierto}
                onOpenChange={setCalendarioAbierto}
              >
                <PopoverTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    aria-label="Al día"
                    className={cn(
                      SUPERFICIE_CAMPO,
                      "flex-1 justify-between font-normal"
                    )}
                  >
                    {fechaTexto ?? "Hoy (existencias actuales)"}
                    <CalendarIcon className="size-4 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent
                  className="w-auto overflow-hidden p-0"
                  align="start"
                >
                  <Calendar
                    mode="single"
                    selected={fecha}
                    onSelect={(dia) => {
                      setFecha(dia)
                      setCalendarioAbierto(false)
                    }}
                    disabled={{ after: new Date() }}
                    captionLayout="dropdown"
                  />
                </PopoverContent>
              </Popover>
              {fecha && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  title="Volver a hoy"
                  onClick={() => setFecha(undefined)}
                >
                  <X className="size-4" />
                </Button>
              )}
            </div>
          </div>

          {veVariosAlmacenes && (
            <div className="flex flex-col gap-1.5">
              <span className="text-xs text-muted-foreground">Almacén</span>
              <Select value={almacenId} onValueChange={setAlmacenId}>
                <SelectTrigger className="w-full" aria-label="Almacén">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent position="popper">
                  <SelectItem value={TODOS}>
                    Todos los almacenes (nacional)
                  </SelectItem>
                  {almacenes.map((almacen) => (
                    <SelectItem key={almacen.id} value={String(almacen.id)}>
                      {almacen.nombre}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            <span className="text-xs text-muted-foreground">
              Fuente de financiamiento
            </span>
            <Select value={fuenteId} onValueChange={setFuenteId}>
              <SelectTrigger
                className="w-full"
                aria-label="Fuente de financiamiento"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent position="popper">
                <SelectItem value={TODOS}>Todas las fuentes</SelectItem>
                {fuentes.map((fuente) => (
                  <SelectItem key={fuente.id} value={String(fuente.id)}>
                    {fuente.nombre}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-xs text-muted-foreground">Partida</span>
            <Select value={partidaEfectiva} onValueChange={setPartidaId}>
              <SelectTrigger className="w-full" aria-label="Partida">
                <SelectValue />
              </SelectTrigger>
              <SelectContent position="popper">
                <SelectItem value={TODOS}>Todas las partidas</SelectItem>
                {partidas.map((partida) => (
                  <SelectItem key={partida.id} value={String(partida.id)}>
                    {partida.codigo} · {partida.denominacion}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="mt-3 border-t pt-3 text-sm text-muted-foreground">
          {fecha ? (
            <>
              Saldos al cierre del <strong>{fechaTexto}</strong>, calculados
              desde el kardex al generar el reporte (incluye lo que ese día
              estaba y hoy ya salió).
            </>
          ) : cargandoResumen || !resumen ? (
            <Skeleton className="h-5 w-64" />
          ) : resumen.meta.total === 0 ? (
            "No hay existencias con estos filtros: el reporte saldría vacío."
          ) : (
            <>
              Con estos filtros: {resumen.meta.total} ítem
              {resumen.meta.total === 1 ? "" : "s"} · Total valorizado{" "}
              <span className="font-semibold text-foreground tabular-nums">
                Bs {moneda(resumen.resumen.valor)}
              </span>
            </>
          )}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {REPORTES.map((reporte) => (
          <div
            key={reporte.tipo}
            className="flex flex-col justify-between gap-4 rounded-md border bg-card p-4 shadow-sm"
          >
            <div>
              <div className="font-medium">{reporte.titulo}</div>
              <p className="mt-1 text-sm text-muted-foreground">
                {reporte.detalle}
              </p>
            </div>
            <div className="flex gap-2">
              {(["pdf", "excel"] as const).map((formato) => {
                const cargando = enCurso === `${reporte.tipo}-${formato}`
                const Icono = cargando
                  ? Loader2
                  : formato === "pdf"
                    ? FileText
                    : Sheet
                return (
                  <Button
                    key={formato}
                    type="button"
                    variant={formato === "pdf" ? "default" : "outline"}
                    disabled={generando}
                    onClick={() => generar(reporte.tipo, formato)}
                  >
                    <Icono
                      className={cargando ? "size-4 animate-spin" : "size-4"}
                    />
                    {formato === "pdf" ? "PDF" : "Excel"}
                  </Button>
                )
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
