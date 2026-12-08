import { useState } from "react"
import { Pencil, Plus, Search } from "lucide-react"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { BadgeEstado } from "@/components/data/BadgeEstado"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Switch } from "@/components/ui/switch"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { DataPagination } from "@/components/data/DataPagination"
import { IconAction } from "@/components/data/IconAction"
import { AlmacenFormDialog } from "@/features/almacenes/AlmacenFormDialog"
import {
  useActualizarAlmacen,
  useAlmacenes,
  useDesactivarAlmacen,
} from "@/features/almacenes/useAlmacenes"
import { useAuth } from "@/features/auth/hooks/useAuth"
import { tienePermiso } from "@/features/auth/lib/permisos"
import { useDebouncedValue } from "@/hooks/use-debounced-value"
import { getApiErrorMessage } from "@/lib/api"
import { usePagination } from "@/hooks/use-pagination"

import type { Almacen } from "@/features/almacenes/almacenes.types"

/** Valor del filtro de estado; "todos" significa no mandar el parametro. */
type FiltroEstado = "todos" | "activos" | "inactivos"

export function AlmacenesPage() {
  const { user } = useAuth()
  const puedeEscribir = tienePermiso(user, "almacenesEscribir")

  const { page, pageSize, setPage, setPageSize, resetPage } = usePagination()
  const [busqueda, setBusqueda] = useState("")
  const [estado, setEstado] = useState<FiltroEstado>("todos")
  const busquedaDiferida = useDebouncedValue(busqueda)

  const [dialogoAbierto, setDialogoAbierto] = useState(false)
  const [almacenEnEdicion, setAlmacenEnEdicion] = useState<Almacen | null>(null)
  const [almacenADesactivar, setAlmacenADesactivar] = useState<Almacen | null>(
    null
  )

  const desactivar = useDesactivarAlmacen()
  const activar = useActualizarAlmacen()

  const { data, isPending, isError, error } = useAlmacenes({
    page,
    pageSize,
    q: busquedaDiferida || undefined,
    activo: estado === "todos" ? undefined : estado === "activos",
  })

  /** Cualquier cambio de filtro invalida la pagina actual: hay que volver a la 1. */
  function cambiarFiltro(accion: () => void) {
    accion()
    resetPage()
  }

  function abrirCreacion() {
    setAlmacenEnEdicion(null)
    setDialogoAbierto(true)
  }

  function abrirEdicion(almacen: Almacen) {
    setAlmacenEnEdicion(almacen)
    setDialogoAbierto(true)
  }

  async function handleActivar(almacen: Almacen) {
    try {
      await activar.mutateAsync({ id: almacen.id, activo: true })
    } catch {
      // El toast de error lo emite la mutacion.
    }
  }

  async function confirmarDesactivacion() {
    if (!almacenADesactivar) return
    try {
      await desactivar.mutateAsync(almacenADesactivar.id)
    } catch {
      // El toast de error lo emite la mutacion.
    } finally {
      setAlmacenADesactivar(null)
    }
  }

  const almacenes = data?.data ?? []
  const columnas = puedeEscribir ? 5 : 4

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Almacenes</h1>
          <p className="text-sm text-muted-foreground">
            Cada almacén maneja su propio stock y correlativos.
          </p>
        </div>

        {puedeEscribir && (
          <Button onClick={abrirCreacion}>
            <Plus className="size-4" />
            Nuevo almacén
          </Button>
        )}
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={busqueda}
            onChange={(event) =>
              cambiarFiltro(() => setBusqueda(event.target.value))
            }
            placeholder="Buscar por nombre o abreviatura..."
            className="pl-9"
            aria-label="Buscar almacenes"
          />
        </div>

        <Select
          value={estado}
          onValueChange={(valor) =>
            cambiarFiltro(() => setEstado(valor as FiltroEstado))
          }
        >
          <SelectTrigger className="sm:w-44" aria-label="Filtrar por estado">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="todos">Todos</SelectItem>
            <SelectItem value="activos">Solo activos</SelectItem>
            <SelectItem value="inactivos">Solo inactivos</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="rounded-md border bg-card shadow-sm">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nombre</TableHead>
              <TableHead>Abreviatura</TableHead>
              <TableHead>Unidades</TableHead>
              <TableHead className="w-36">Estado</TableHead>
              {puedeEscribir && (
                <TableHead className="w-24 text-right">Acciones</TableHead>
              )}
            </TableRow>
          </TableHeader>
          <TableBody>
            {isPending &&
              Array.from({ length: 5 }).map((_, fila) => (
                <TableRow key={fila}>
                  {Array.from({ length: columnas }).map((__, celda) => (
                    <TableCell key={celda}>
                      <Skeleton className="h-5 w-full" />
                    </TableCell>
                  ))}
                </TableRow>
              ))}

            {isError && (
              <TableRow>
                <TableCell
                  colSpan={columnas}
                  className="py-8 text-center text-sm text-destructive"
                >
                  {getApiErrorMessage(
                    error,
                    "No se pudieron cargar los almacenes."
                  )}
                </TableCell>
              </TableRow>
            )}

            {!isPending && !isError && almacenes.length === 0 && (
              <TableRow>
                <TableCell
                  colSpan={columnas}
                  className="py-8 text-center text-sm text-muted-foreground"
                >
                  {busquedaDiferida || estado !== "todos"
                    ? "Ningún almacén coincide con la búsqueda."
                    : "Todavía no hay almacenes registrados."}
                </TableCell>
              </TableRow>
            )}

            {!isError &&
              almacenes.map((almacen) => (
                <TableRow key={almacen.id}>
                  <TableCell className="font-medium">
                    {almacen.nombre}
                  </TableCell>
                  <TableCell>
                    {almacen.abreviatura ?? (
                      <span className="text-muted-foreground">Sin definir</span>
                    )}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {almacen.unidades.length}
                  </TableCell>
                  <TableCell>
                    {puedeEscribir ? (
                      // Switch de estado (2026-12-08, igual que usuarios):
                      // apagar confirma —el backend exige el almacén vacío—,
                      // prender no.
                      <label className="inline-flex items-center gap-2 text-sm">
                        <Switch
                          checked={almacen.activo}
                          onCheckedChange={(prender) =>
                            prender
                              ? void handleActivar(almacen)
                              : setAlmacenADesactivar(almacen)
                          }
                          disabled={
                            activar.isPending &&
                            activar.variables?.id === almacen.id
                          }
                          aria-label={
                            almacen.activo
                              ? `Desactivar ${almacen.nombre}`
                              : `Activar ${almacen.nombre}`
                          }
                        />
                        <span
                          className={
                            almacen.activo
                              ? "font-medium"
                              : "text-muted-foreground"
                          }
                        >
                          {almacen.activo ? "Activo" : "Inactivo"}
                        </span>
                      </label>
                    ) : (
                      <BadgeEstado tono={almacen.activo ? "ok" : "alto"}>
                        {almacen.activo ? "Activo" : "Inactivo"}
                      </BadgeEstado>
                    )}
                  </TableCell>
                  {puedeEscribir && (
                    <TableCell className="text-right">
                      <IconAction
                        icono={Pencil}
                        etiqueta="Editar"
                        onClick={() => abrirEdicion(almacen)}
                      />
                    </TableCell>
                  )}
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
          entidad="almacenes"
        />
      )}

      <AlmacenFormDialog
        open={dialogoAbierto}
        onOpenChange={setDialogoAbierto}
        almacen={almacenEnEdicion}
      />

      <AlertDialog
        open={almacenADesactivar !== null}
        onOpenChange={(abierto) => !abierto && setAlmacenADesactivar(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              ¿Desactivar «{almacenADesactivar?.nombre}»?
            </AlertDialogTitle>
            <AlertDialogDescription>
              El almacén no se elimina: queda inactivo y su historial se
              conserva. Para darlo de baja tiene que estar vacío: sin pedidos
              sin cerrar, sin saldo (traspasalo a otro almacén) y sin usuarios
              activos asignados. Si falta algo, el sistema te dice qué. Podés
              volver a activarlo editándolo.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={desactivar.isPending}>
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={(event) => {
                // Sin esto el dialogo se cierra antes de que responda el backend.
                event.preventDefault()
                void confirmarDesactivacion()
              }}
              disabled={desactivar.isPending}
            >
              Desactivar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
