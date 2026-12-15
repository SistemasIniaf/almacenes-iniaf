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
import { useConteos } from "@/features/conteos-fisicos/hooks/useConteos"
import { usePagination } from "@/hooks/use-pagination"
import { getApiErrorMessage } from "@/lib/api"

const TODOS = "todos"
const COLUMNAS = 7

const fecha = (iso: string) =>
  new Date(iso).toLocaleDateString("es-BO", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  })

export function ConteosPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const puedeEscribir = tienePermiso(user, "conteosFisicosEscribir")
  const veVariosAlmacenes =
    user?.rol === "super_admin" ||
    user?.rol === "admin" ||
    user?.rol === "observador_almacen"

  const { page, pageSize, setPage, setPageSize, resetPage } = usePagination()
  const [almacenId, setAlmacenId] = useState<string>(TODOS)

  const { data: almacenes = [] } = useAlmacenesActivos({
    enabled: veVariosAlmacenes,
  })

  const { data, isPending, isError, error } = useConteos({
    almacenId: almacenId === TODOS ? undefined : Number(almacenId),
    page,
    pageSize,
  })
  const conteos = data?.data ?? []

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Conteo físico de inventario
          </h1>
          <p className="text-sm text-muted-foreground">
            Lo que dice el sistema frente a lo contado a mano, por ítem (Art.
            119 D.S. 0181). Es diagnóstico: no mueve stock por sí mismo.
          </p>
        </div>
        {puedeEscribir && (
          <Button onClick={() => navigate("/conteos-fisicos/nuevo")}>
            <Plus className="size-4" />
            Nuevo conteo
          </Button>
        )}
      </div>

      {veVariosAlmacenes && (
        <div className="flex">
          <Select
            value={almacenId}
            onValueChange={(v) => {
              setAlmacenId(v)
              resetPage()
            }}
          >
            <SelectTrigger className="sm:w-72" aria-label="Filtrar por almacén">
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
        </div>
      )}

      <div className="rounded-md border bg-card shadow-sm">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nº</TableHead>
              <TableHead>Fecha</TableHead>
              {veVariosAlmacenes && <TableHead>Almacén</TableHead>}
              <TableHead>Observación</TableHead>
              <TableHead className="text-right">Ítems</TableHead>
              <TableHead className="text-right">Diferencias</TableHead>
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
                  {getApiErrorMessage(
                    error,
                    "No se pudieron cargar los conteos."
                  )}
                </TableCell>
              </TableRow>
            )}

            {!isPending && !isError && conteos.length === 0 && (
              <TableRow>
                <TableCell
                  colSpan={veVariosAlmacenes ? COLUMNAS + 1 : COLUMNAS}
                  className="py-8 text-center text-sm text-muted-foreground"
                >
                  Todavía no hay conteos registrados.
                </TableCell>
              </TableRow>
            )}

            {!isError &&
              conteos.map((c) => (
                <TableRow
                  key={c.id}
                  className="cursor-pointer"
                  onClick={() => navigate(`/conteos-fisicos/${c.id}`)}
                >
                  <TableCell className="whitespace-nowrap">
                    <NumeroDocumento
                      numero={c.numero}
                      gestion={c.gestion}
                      abreviatura={c.almacen.abreviatura}
                    />
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    {fecha(c.fecha)}
                  </TableCell>
                  {veVariosAlmacenes && (
                    <TableCell className="min-w-40 leading-snug whitespace-normal">
                      {c.almacen.nombre}
                    </TableCell>
                  )}
                  <TableCell className="w-full max-w-0 text-xs leading-snug whitespace-normal text-muted-foreground">
                    {c.observacion}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {c.itemsContados}
                  </TableCell>
                  <TableCell className="text-right">
                    {c.diferencias > 0 ? (
                      <Badge variant="destructive">{c.diferencias}</Badge>
                    ) : (
                      <span className="text-xs text-muted-foreground">
                        cuadra
                      </span>
                    )}
                  </TableCell>
                  <TableCell
                    className="text-right whitespace-nowrap"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <IconAction
                      icono={Eye}
                      etiqueta="Ver"
                      onClick={() => navigate(`/conteos-fisicos/${c.id}`)}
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
          entidad="conteos"
        />
      )}
    </div>
  )
}
