import { useState } from "react"
import { ImageOff, Pencil, Plus, Search } from "lucide-react"

import { AvisoImagenReferencial } from "@/components/data/AvisoImagenReferencial"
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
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
import { useAuth } from "@/features/auth/hooks/useAuth"
import { tienePermiso } from "@/features/auth/lib/permisos"
import { ItemFormDialog } from "@/features/items/ItemFormDialog"
import {
  useActualizarItem,
  useDesactivarItem,
  useItems,
} from "@/features/items/useItems"
import { useDebouncedValue } from "@/hooks/use-debounced-value"
import { getApiErrorMessage } from "@/lib/api"
import { usePagination } from "@/hooks/use-pagination"
import { urlArchivo } from "@/lib/files"

import type { Item } from "@/features/items/items.types"

/**
 * Miniatura de la tabla, **ampliable al hacer clic**. Muestra la imagen ENTERA
 * (`object-contain` sobre blanco), no recortada: los ítems suelen ser largos
 * o angostos —un bolígrafo— y recortados al cuadrado quedaban en una raya.
 * Mismo patrón que la foto del selector de lotes del egreso.
 */
function MiniaturaItem({ item }: { item: Item }) {
  const [ampliada, setAmpliada] = useState(false)
  const src = urlArchivo(item.imagenUrl)

  if (!src) {
    return (
      <div className="flex size-12 items-center justify-center rounded border bg-muted">
        <ImageOff className="size-4 text-muted-foreground" />
      </div>
    )
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setAmpliada(true)}
        className="flex size-12 cursor-zoom-in items-center justify-center overflow-hidden rounded border bg-white p-0.5 transition-opacity hover:opacity-80"
        aria-label={`Ver imagen de ${item.descripcion}`}
        title="Ver imagen"
      >
        <img
          src={src}
          alt={item.descripcion}
          className="max-h-full max-w-full object-contain"
          loading="lazy"
        />
      </button>

      <Dialog open={ampliada} onOpenChange={setAmpliada}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{item.descripcion}</DialogTitle>
            <DialogDescription>
              {item.codigo} · {item.partida.denominacion} · {item.unidadMedida}
            </DialogDescription>
          </DialogHeader>
          {/* Fondo blanco fijo: la foto se ve igual en los dos temas. */}
          <div className="flex justify-center rounded border bg-white p-2">
            <img
              src={src}
              alt={item.descripcion}
              className="max-h-[70vh] w-auto max-w-full object-contain"
            />
          </div>
          <AvisoImagenReferencial />
        </DialogContent>
      </Dialog>
    </>
  )
}

type FiltroEstado = "todos" | "activos" | "inactivos"

export function ItemsPage() {
  const { user } = useAuth()
  const puedeEscribir = tienePermiso(user, "itemsEscribir")

  const { page, pageSize, setPage, setPageSize, resetPage } = usePagination()
  const [busqueda, setBusqueda] = useState("")
  const [estado, setEstado] = useState<FiltroEstado>("todos")
  const busquedaDiferida = useDebouncedValue(busqueda)

  const [dialogoAbierto, setDialogoAbierto] = useState(false)
  const [itemEnEdicion, setItemEnEdicion] = useState<Item | null>(null)
  const [itemADesactivar, setItemADesactivar] = useState<Item | null>(null)

  const desactivar = useDesactivarItem()
  const activar = useActualizarItem()

  const { data, isPending, isError, error } = useItems({
    page,
    pageSize,
    q: busquedaDiferida || undefined,
    activo: estado === "todos" ? undefined : estado === "activos",
  })

  function cambiarFiltro(accion: () => void) {
    accion()
    resetPage()
  }

  function abrirCreacion() {
    setItemEnEdicion(null)
    setDialogoAbierto(true)
  }

  function abrirEdicion(item: Item) {
    setItemEnEdicion(item)
    setDialogoAbierto(true)
  }

  async function handleActivar(item: Item) {
    try {
      await activar.mutateAsync({ id: item.id, activo: true })
    } catch {
      // El toast de error lo emite la mutacion.
    }
  }

  async function confirmarDesactivacion() {
    if (!itemADesactivar) return
    try {
      await desactivar.mutateAsync(itemADesactivar.id)
    } catch {
      // El toast de error lo emite la mutacion.
    } finally {
      setItemADesactivar(null)
    }
  }

  const items = data?.data ?? []
  const columnas = puedeEscribir ? 6 : 5

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Ítems</h1>
          <p className="text-sm text-muted-foreground">
            Catálogo compartido por todos los almacenes.
          </p>
        </div>

        {puedeEscribir && (
          <Button onClick={abrirCreacion}>
            <Plus className="size-4" />
            Nuevo ítem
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
            placeholder="Buscar por código o descripción..."
            className="pl-9"
            aria-label="Buscar ítems"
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
              <TableHead className="w-16">Imagen</TableHead>
              <TableHead>Código</TableHead>
              <TableHead>Descripción</TableHead>
              <TableHead>Unidad</TableHead>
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
                    "No se pudieron cargar los ítems."
                  )}
                </TableCell>
              </TableRow>
            )}

            {!isPending && !isError && items.length === 0 && (
              <TableRow>
                <TableCell
                  colSpan={columnas}
                  className="py-8 text-center text-sm text-muted-foreground"
                >
                  {busquedaDiferida || estado !== "todos"
                    ? "Ningún ítem coincide con la búsqueda."
                    : "Todavía no hay ítems en el catálogo."}
                </TableCell>
              </TableRow>
            )}

            {!isError &&
              items.map((item) => {
                return (
                  <TableRow key={item.id}>
                    <TableCell>
                      <MiniaturaItem item={item} />
                    </TableCell>
                    <TableCell>
                      <code className="font-mono text-sm">{item.codigo}</code>
                      <p className="text-xs text-muted-foreground">
                        {item.partida.denominacion}
                      </p>
                    </TableCell>
                    <TableCell className="font-medium">
                      {item.descripcion}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {item.unidadMedida}
                    </TableCell>
                    <TableCell>
                      {puedeEscribir ? (
                        // Switch de estado (2026-12-08, igual que usuarios): apagar
                        // confirma, prender no.
                        <label className="inline-flex items-center gap-2 text-sm">
                          <Switch
                            checked={item.activo}
                            onCheckedChange={(prender) =>
                              prender
                                ? void handleActivar(item)
                                : setItemADesactivar(item)
                            }
                            disabled={
                              activar.isPending &&
                              activar.variables?.id === item.id
                            }
                            aria-label={
                              item.activo
                                ? `Desactivar ${item.descripcion}`
                                : `Activar ${item.descripcion}`
                            }
                          />
                          <span
                            className={
                              item.activo
                                ? "font-medium"
                                : "text-muted-foreground"
                            }
                          >
                            {item.activo ? "Activo" : "Inactivo"}
                          </span>
                        </label>
                      ) : (
                        <BadgeEstado tono={item.activo ? "ok" : "alto"}>
                          {item.activo ? "Activo" : "Inactivo"}
                        </BadgeEstado>
                      )}
                    </TableCell>
                    {puedeEscribir && (
                      <TableCell className="text-right">
                        <IconAction
                          icono={Pencil}
                          etiqueta="Editar"
                          onClick={() => abrirEdicion(item)}
                        />
                      </TableCell>
                    )}
                  </TableRow>
                )
              })}
          </TableBody>
        </Table>
      </div>

      {data && (
        <DataPagination
          meta={data.meta}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
          entidad="ítems"
        />
      )}

      <ItemFormDialog
        open={dialogoAbierto}
        onOpenChange={setDialogoAbierto}
        item={itemEnEdicion}
        // Si el ítem se creó pero su imagen falló, el diálogo pasa a editarlo
        // para que el reintento no obligue a rehacer el formulario.
        onCreado={setItemEnEdicion}
      />

      <AlertDialog
        open={itemADesactivar !== null}
        onOpenChange={(abierto) => !abierto && setItemADesactivar(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              ¿Desactivar el ítem {itemADesactivar?.codigo}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              «{itemADesactivar?.descripcion}» dejará de estar disponible para
              nuevos movimientos. El ítem no se elimina y su stock e historial
              se conservan. Podés volver a activarlo editándolo.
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
