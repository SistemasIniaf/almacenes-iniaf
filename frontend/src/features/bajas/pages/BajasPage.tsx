import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { Eye, Plus } from "lucide-react"

import { DataPagination } from "@/components/data/DataPagination"
import { IconAction } from "@/components/data/IconAction"
import { NumeroDocumento } from "@/components/data/NumeroDocumento"
import { TONO_ACCION } from "@/components/data/tonos-accion"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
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
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { useAlmacenesActivos } from "@/features/almacenes/useAlmacenes"
import { useAuth } from "@/features/auth/hooks/useAuth"
import { tienePermiso } from "@/features/auth/lib/permisos"
import {
  CAUSAL_BAJA_LABEL,
  CAUSALES_BAJA,
  type CausalBaja,
} from "@/features/bajas/bajas.types"
import { useBajas } from "@/features/bajas/hooks/useBajas"
import { usePagination } from "@/hooks/use-pagination"
import { getApiErrorMessage } from "@/lib/api"
import { moneda } from "@/lib/formato"

const TODOS = "todos"
const COLUMNAS = 7

const fecha = (iso: string) =>
  new Date(iso).toLocaleDateString("es-BO", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  })

export function BajasPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const puedeEscribir = tienePermiso(user, "bajasEscribir")
  // Mismo criterio que ingresos/traspasos: el filtro de almacén solo para
  // quien ve más de uno.
  const veVariosAlmacenes =
    user?.rol === "super_admin" ||
    user?.rol === "admin" ||
    user?.rol === "observador_almacen"

  const { page, pageSize, setPage, setPageSize, resetPage } = usePagination()
  const [almacenId, setAlmacenId] = useState<string>(TODOS)
  const [causal, setCausal] = useState<string>(TODOS)

  const { data: almacenes = [] } = useAlmacenesActivos({
    enabled: veVariosAlmacenes,
  })

  const { data, isPending, isError, error } = useBajas({
    almacenId: almacenId === TODOS ? undefined : Number(almacenId),
    causal: causal === TODOS ? undefined : (causal as CausalBaja),
    page,
    pageSize,
  })
  const bajas = data?.data ?? []

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Bajas de bienes
          </h1>
          <p className="text-sm text-muted-foreground">
            Material que se pierde o deja de ser aprovechable —merma,
            vencimiento, hurto, obsolescencia...— y no sale por un pedido ni un
            traspaso (Capítulo VI del Manual de Administración de Almacenes).
          </p>
        </div>
        {puedeEscribir && (
          <Button onClick={() => navigate("/bajas/nuevo")}>
            <Plus className="size-4" />
            Nueva baja
          </Button>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {veVariosAlmacenes && (
          <Select
            value={almacenId}
            onValueChange={(v) => {
              setAlmacenId(v)
              resetPage()
            }}
          >
            <SelectTrigger className="sm:w-64" aria-label="Filtrar por almacén">
              <SelectValue />
            </SelectTrigger>
            <SelectContent position="popper">
              <SelectItem value={TODOS}>Todos los almacenes</SelectItem>
              {almacenes.map((a) => (
                <SelectItem key={a.id} value={String(a.id)}>
                  {a.nombre}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
        <Select
          value={causal}
          onValueChange={(v) => {
            setCausal(v)
            resetPage()
          }}
        >
          <SelectTrigger className="sm:w-64" aria-label="Filtrar por causal">
            <SelectValue />
          </SelectTrigger>
          <SelectContent position="popper">
            <SelectItem value={TODOS}>Todas las causales</SelectItem>
            {CAUSALES_BAJA.map((c) => (
              <SelectItem key={c} value={c}>
                {CAUSAL_BAJA_LABEL[c]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="rounded-md border bg-card shadow-sm">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nº</TableHead>
              <TableHead>Fecha</TableHead>
              {veVariosAlmacenes && <TableHead>Almacén</TableHead>}
              <TableHead>Causal</TableHead>
              <TableHead>Motivo</TableHead>
              <TableHead className="text-right">Lotes</TableHead>
              <TableHead className="text-right">Total (Bs)</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isPending &&
              Array.from({ length: 4 }).map((_, fila) => (
                <TableRow key={fila}>
                  {Array.from({
                    length: veVariosAlmacenes ? COLUMNAS + 1 : COLUMNAS,
                  }).map((__, celda) => (
                    <TableCell key={celda}>
                      <Skeleton className="h-5 w-full" />
                    </TableCell>
                  ))}
                </TableRow>
              ))}

            {isError && (
              <TableRow>
                <TableCell
                  colSpan={veVariosAlmacenes ? COLUMNAS + 1 : COLUMNAS}
                  className="py-8 text-center text-sm text-destructive"
                >
                  {getApiErrorMessage(error, "No se pudieron cargar las bajas.")}
                </TableCell>
              </TableRow>
            )}

            {!isPending && !isError && bajas.length === 0 && (
              <TableRow>
                <TableCell
                  colSpan={veVariosAlmacenes ? COLUMNAS + 1 : COLUMNAS}
                  className="py-8 text-center text-sm text-muted-foreground"
                >
                  Todavía no hay bajas registradas.
                </TableCell>
              </TableRow>
            )}

            {!isError &&
              bajas.map((b) => (
                <TableRow
                  key={b.id}
                  className="cursor-pointer"
                  onClick={() => navigate(`/bajas/${b.id}`)}
                >
                  <TableCell className="whitespace-nowrap">
                    <NumeroDocumento
                      numero={b.numero}
                      gestion={b.gestion}
                      abreviatura={b.almacen.abreviatura}
                    />
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    {fecha(b.fecha)}
                  </TableCell>
                  {veVariosAlmacenes && (
                    <TableCell className="min-w-40 leading-snug whitespace-normal">
                      {b.almacen.nombre}
                    </TableCell>
                  )}
                  <TableCell className="min-w-48 leading-snug whitespace-normal">
                    <Badge variant="outline">{CAUSAL_BAJA_LABEL[b.causal]}</Badge>
                  </TableCell>
                  <TableCell className="w-full max-w-0 text-xs leading-snug whitespace-normal text-muted-foreground">
                    {b.motivo}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {b.lineas}
                  </TableCell>
                  <TableCell className="text-right font-medium whitespace-nowrap tabular-nums">
                    {moneda(b.total)}
                  </TableCell>
                  <TableCell
                    className="text-right whitespace-nowrap"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <IconAction
                      icono={Eye}
                      etiqueta="Ver"
                      onClick={() => navigate(`/bajas/${b.id}`)}
                      className={TONO_ACCION.ver}
                    />
                  </TableCell>
                </TableRow>
              ))}
          </TableBody>
        </Table>
      </div>

      {data && (
        <DataPagination
          meta={data.meta}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
          entidad="bajas"
        />
      )}
    </div>
  )
}
