import { useMemo, useState } from "react"
import {
  ChevronDown,
  FileText,
  Loader2,
  Printer,
  RefreshCw,
  Search,
  Sheet,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { DataPagination } from "@/components/data/DataPagination"
import { normalizarTexto } from "@/features/partidas/partidas.filtros"
import { totalesScipa } from "@/features/scipa/scipa.types"
import {
  useExistenciasScipa,
  useReporteScipa,
} from "@/features/scipa/useExistenciasScipa"
import { usePagination } from "@/hooks/use-pagination"
import { getApiErrorMessage } from "@/lib/api"
import { cantidad, moneda, precio } from "@/lib/formato"
import { cn } from "@/lib/utils"

import type { FormatoReporte } from "@/features/scipa/useExistenciasScipa"

const TODOS = "todos"

/** Las cuatro columnas de movimiento: cantidad arriba, valor (Bs) abajo. */
const MOVIMIENTOS = [
  {
    titulo: "Saldo inicial",
    cant: "cantInicial",
    val: "valInicial",
    destacado: false,
  },
  {
    titulo: "Entradas",
    cant: "cantEntradas",
    val: "valEntradas",
    destacado: false,
  },
  {
    titulo: "Salidas",
    cant: "cantSalidas",
    val: "valSalidas",
    destacado: false,
  },
  {
    titulo: "Saldo final",
    cant: "cantFinal",
    val: "valFinal",
    destacado: true,
  },
] as const

/**
 * Existencias del sistema SCIPA (producción de semillas), de solo lectura
 * (2026-12-01). Los datos los trae nuestro backend de la API de SCIPA en el
 * momento; filtrar, paginar y armar el reporte se hace acá, sobre lo que llegó
 * (son pocos cientos de lotes como mucho).
 *
 * Sus almacenes NO son los nuestros: se muestran por nombre y no se mezclan
 * con el stock propio. Consolidarlos con los reportes institucionales queda
 * para cuando SCIPA mande partida, fuente y gestión (ver `scipa.service.ts`).
 */
export function ExistenciasScipaPage() {
  const { data, isPending, isError, error, refetch, isFetching } =
    useExistenciasScipa()
  const { generar, generando } = useReporteScipa()
  const { page, pageSize, setPage, setPageSize, resetPage } = usePagination()

  const [busqueda, setBusqueda] = useState("")
  const [almacen, setAlmacen] = useState(TODOS)
  const [soloConExistencia, setSoloConExistencia] = useState(false)

  const filas = useMemo(() => data?.filas ?? [], [data])
  const almacenes = useMemo(
    () => [...new Set(filas.map((f) => f.almacen))].sort(),
    [filas]
  )

  const filtradas = useMemo(() => {
    const texto = normalizarTexto(busqueda.trim())
    return filas.filter(
      (f) =>
        (almacen === TODOS || f.almacen === almacen) &&
        (!soloConExistencia || f.cantFinal !== 0) &&
        (texto === "" ||
          [f.codigo, f.lote, f.descripcion, f.unidadMedida].some((c) =>
            normalizarTexto(c).includes(texto)
          ))
    )
  }, [filas, almacen, soloConExistencia, busqueda])

  const total = totalesScipa(filtradas)
  const pagina = filtradas.slice((page - 1) * pageSize, page * pageSize)
  // La columna Almacén solo cuando hay más de uno a la vista (misma regla que
  // en el resto de los listados).
  const conAlmacen = almacen === TODOS && almacenes.length > 1
  const consultadoEn = data ? new Date(data.consultadoEn) : null

  const cambiarFiltro = (aplicar: () => void) => {
    aplicar()
    resetPage()
  }

  const reporte = (formato: FormatoReporte) => {
    if (!consultadoEn) return
    void generar(
      filtradas,
      almacen === TODOS ? null : almacen,
      consultadoEn,
      formato
    )
  }

  const columnasFijas = conAlmacen ? 6 : 5

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-start">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Existencias SCIPA
          </h1>
          <p className="text-sm text-muted-foreground">
            Saldos de los almacenes de semillas que lleva el sistema SCIPA
            (producción de semillas), en su gestión activa. Son de solo lectura:
            se registran y corrigen en SCIPA.
          </p>
        </div>
        <div className="flex shrink-0 gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => void refetch()}
            disabled={isFetching}
          >
            <RefreshCw className={cn("size-4", isFetching && "animate-spin")} />
            Actualizar
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="outline"
                disabled={generando || !data}
              >
                {generando ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Printer className="size-4" />
                )}
                Reporte
                <ChevronDown className="size-4 opacity-50" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-64">
              <DropdownMenuItem onClick={() => reporte("pdf")}>
                <FileText className="size-4" />
                <div>
                  <div className="font-medium">PDF</div>
                  <div className="text-xs text-muted-foreground">
                    Para imprimir y archivar.
                  </div>
                </div>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => reporte("excel")}>
                <Sheet className="size-4" />
                <div>
                  <div className="font-medium">Excel</div>
                  <div className="text-xs text-muted-foreground">
                    Mismo formato, con filtros y totales calculables.
                  </div>
                </div>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={busqueda}
            onChange={(e) => cambiarFiltro(() => setBusqueda(e.target.value))}
            placeholder="Buscar por código, lote, descripción o presentación..."
            className="pl-9"
            aria-label="Buscar lotes"
          />
        </div>
        {almacenes.length > 1 && (
          <Select
            value={almacen}
            onValueChange={(v) => cambiarFiltro(() => setAlmacen(v))}
          >
            <SelectTrigger className="sm:w-56" aria-label="Filtrar por almacén">
              <SelectValue />
            </SelectTrigger>
            <SelectContent position="popper">
              <SelectItem value={TODOS}>Todos los almacenes</SelectItem>
              {almacenes.map((a) => (
                <SelectItem key={a} value={a}>
                  {a}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
        <label className="flex items-center gap-2 text-sm whitespace-nowrap">
          <Checkbox
            checked={soloConExistencia}
            onCheckedChange={(c) =>
              cambiarFiltro(() => setSoloConExistencia(c === true))
            }
          />
          Solo con existencia
        </label>
      </div>

      {/* Falló una ACTUALIZACIÓN pero hay datos de antes: se siguen
          mostrando (sirven), pero diciendo de cuándo son. Sin esto, el botón
          dejaba de girar y la tabla quedaba igual, como si nada hubiera pasado. */}
      {isError && data && consultadoEn && (
        <div className="rounded-md border border-amber-500/50 bg-amber-500/10 px-3 py-2 text-sm text-amber-800 dark:text-amber-300">
          {getApiErrorMessage(error, "No se pudo actualizar desde SCIPA.")} Se
          muestran los datos de la consulta anterior.
        </div>
      )}

      {consultadoEn && (
        <p className="-mt-2 text-xs text-muted-foreground">
          Consultado a SCIPA el {consultadoEn.toLocaleDateString("es-BO")} a las{" "}
          {consultadoEn.toLocaleTimeString("es-BO", {
            hour: "2-digit",
            minute: "2-digit",
          })}{" "}
          · {filas.length} {filas.length === 1 ? "lote" : "lotes"} en total
        </p>
      )}

      <div className="rounded-md border bg-card shadow-sm">
        <Table>
          {/* En pantalla cada columna de movimiento muestra la CANTIDAD y,
              debajo, su VALOR: con las ocho columnas separadas de la planilla
              de SCIPA la tabla no entraba ni en 1366 px. El PDF y el Excel sí
              van con las ocho, como su planilla. */}
          <TableHeader>
            <TableRow>
              {conAlmacen && <TableHead>Almacén</TableHead>}
              <TableHead>Código</TableHead>
              <TableHead>Lote</TableHead>
              <TableHead>Descripción</TableHead>
              <TableHead>Presentación</TableHead>
              <TableHead className="text-right whitespace-normal">
                Precio unit.
              </TableHead>
              {MOVIMIENTOS.map((m, i) => (
                <TableHead
                  key={m.titulo}
                  className={cn(
                    "text-right whitespace-normal",
                    i === 0 && "border-l"
                  )}
                >
                  {m.titulo}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {isPending &&
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  <TableCell colSpan={columnasFijas + MOVIMIENTOS.length}>
                    <Skeleton className="h-5 w-full" />
                  </TableCell>
                </TableRow>
              ))}

            {isError && !data && (
              <TableRow>
                <TableCell
                  colSpan={columnasFijas + MOVIMIENTOS.length}
                  className="h-24 text-center whitespace-normal"
                >
                  <div className="flex flex-col items-center gap-2">
                    <span className="text-destructive">
                      {getApiErrorMessage(
                        error,
                        "No se pudieron traer las existencias de SCIPA."
                      )}
                    </span>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => void refetch()}
                      disabled={isFetching}
                    >
                      Reintentar
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            )}

            {data && filtradas.length === 0 && (
              <TableRow>
                <TableCell
                  colSpan={columnasFijas + MOVIMIENTOS.length}
                  className="h-24 text-center text-muted-foreground"
                >
                  {filas.length === 0
                    ? "SCIPA no informa existencias."
                    : "Ningún lote coincide con los filtros."}
                </TableCell>
              </TableRow>
            )}

            {data &&
              pagina.map((f) => (
                <TableRow key={`${f.almacen}|${f.codigo}`}>
                  {conAlmacen && (
                    <TableCell className="whitespace-normal">
                      {f.almacen}
                    </TableCell>
                  )}
                  <TableCell className="font-medium whitespace-nowrap">
                    {f.codigo}
                  </TableCell>
                  <TableCell className="min-w-24 whitespace-normal">
                    {f.lote}
                  </TableCell>
                  <TableCell className="min-w-36 whitespace-normal">
                    {f.descripcion}
                  </TableCell>
                  <TableCell className="min-w-20 whitespace-normal">
                    {f.unidadMedida}
                  </TableCell>
                  <TableCell className="text-right">
                    {precio(f.precio)}
                  </TableCell>
                  {MOVIMIENTOS.map((m, i) => (
                    <TableCell
                      key={m.titulo}
                      className={cn(
                        "text-right align-top",
                        i === 0 && "border-l"
                      )}
                    >
                      <div className={cn(m.destacado && "font-semibold")}>
                        {cantidad(f[m.cant])}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {moneda(f[m.val])}
                      </div>
                    </TableCell>
                  ))}
                </TableRow>
              ))}
          </TableBody>
          {/* El total es de TODO lo filtrado, no de la página: es el número
              que va a salir en el reporte. Las cantidades no se suman — son
              presentaciones distintas (bolsas de 1, 20 y 50 kg). */}
          {data && filtradas.length > 0 && (
            <TableFooter>
              <TableRow>
                <TableCell
                  colSpan={columnasFijas}
                  className="text-right font-semibold"
                >
                  Total Bs ({filtradas.length}{" "}
                  {filtradas.length === 1 ? "lote" : "lotes"})
                </TableCell>
                {MOVIMIENTOS.map((m, i) => (
                  <TableCell
                    key={m.titulo}
                    className={cn(
                      "text-right font-semibold",
                      i === 0 && "border-l"
                    )}
                  >
                    {moneda(total[m.val])}
                  </TableCell>
                ))}
              </TableRow>
            </TableFooter>
          )}
        </Table>
      </div>

      {data && filtradas.length > 0 && (
        <DataPagination
          meta={{
            total: filtradas.length,
            page,
            pageSize,
            totalPages: Math.max(1, Math.ceil(filtradas.length / pageSize)),
          }}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
          entidad="lotes"
        />
      )}
    </div>
  )
}
