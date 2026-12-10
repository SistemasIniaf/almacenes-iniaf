import { useMemo, useState } from "react"
import {
  ChevronsDownUp,
  ChevronsUpDown,
  Network,
  Plus,
  Search,
} from "lucide-react"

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
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { Textarea } from "@/components/ui/textarea"
import { HistorialUnidadSheet } from "@/features/unidades/HistorialUnidadSheet"
import { OrganigramaDialog } from "@/features/unidades/OrganigramaDialog"
import { useAuth } from "@/features/auth/hooks/useAuth"
import { tienePermiso } from "@/features/auth/lib/permisos"
import { UnidadFormDialog } from "@/features/unidades/UnidadFormDialog"
import { UnidadNodo } from "@/features/unidades/UnidadNodo"
import {
  contarDescendientes,
  contarNodos,
  filtrarArbol,
  idsDelArbol,
} from "@/features/unidades/unidades.filtros"
import {
  useActualizarUnidad,
  useArbolUnidades,
  useDesactivarUnidad,
} from "@/features/unidades/useUnidades"
import { useUsuarios } from "@/features/usuarios/useUsuarios"
import { useDebouncedValue } from "@/hooks/use-debounced-value"
import { getApiErrorMessage } from "@/lib/api"

import type { UnidadArbol } from "@/features/unidades/unidades.types"
import type { Usuario } from "@/features/usuarios/usuarios.types"

export function UnidadesPage() {
  const { user } = useAuth()
  const puedeEscribir = tienePermiso(user, "unidadesEscribir")

  const [busqueda, setBusqueda] = useState("")
  const [soloActivas, setSoloActivas] = useState(false)
  const [expandidos, setExpandidos] = useState<Set<number>>(new Set())
  // Las RAÍCES arrancan abiertas: con la Dirección General Ejecutiva como raíz
  // única, cerrada escondería todo el organigrama detrás de una fila. Se guarda
  // cuáles cerró el usuario (no cuáles abrió) para no inicializar en un efecto.
  const [raicesCerradas, setRaicesCerradas] = useState<Set<number>>(new Set())
  const [dialogoAbierto, setDialogoAbierto] = useState(false)
  const [unidadEnEdicion, setUnidadEnEdicion] = useState<UnidadArbol | null>(
    null
  )
  const [aDesactivar, setADesactivar] = useState<UnidadArbol | null>(null)
  // La baja es un cambio de organigrama: lleva motivo, que queda en la historia.
  const [motivoBaja, setMotivoBaja] = useState("")
  const [enHistorial, setEnHistorial] = useState<UnidadArbol | null>(null)
  const [verOrganigrama, setVerOrganigrama] = useState(false)

  // El filtrado es local: el arbol completo ya vino en una sola peticion.
  const busquedaDiferida = useDebouncedValue(busqueda, 200)
  const { data: arbol, isPending, isError, error } = useArbolUnidades()
  const desactivar = useDesactivarUnidad()
  const activar = useActualizarUnidad()

  const hayFiltro = busquedaDiferida.trim() !== "" || soloActivas

  // Para nombrar en cada fila a la unidad que aprueba sus pedidos (si delega).
  const porId = useMemo(() => {
    const mapa = new Map<number, UnidadArbol>()
    const recorrer = (nodos: UnidadArbol[]) => {
      for (const n of nodos) {
        mapa.set(n.id, n)
        recorrer(n.hijos)
      }
    }
    recorrer(arbol ?? [])
    return mapa
  }, [arbol])

  // unidad → su aprobador ACTIVO: la fila de una unidad que delega nombra a la
  // CUENTA que aprueba (aprob.ual), no la sigla de su unidad.
  const { data: aprobadoresPagina } = useUsuarios({
    rol: "aprobador",
    activo: true,
    page: 1,
    pageSize: 100,
  })
  const aprobadorDe = useMemo(() => {
    const mapa = new Map<number, Usuario>()
    for (const a of aprobadoresPagina?.data ?? []) {
      if (a.unidadId !== null) mapa.set(a.unidadId, a)
    }
    return mapa
  }, [aprobadoresPagina])

  const arbolFiltrado = useMemo(
    () => filtrarArbol(arbol ?? [], busquedaDiferida, soloActivas),
    [arbol, busquedaDiferida, soloActivas]
  )

  // Se muestra una tabla por grupo (MOF, OTROS...). Cada raíz lleva su grupo.
  const porGrupo = useMemo(() => {
    const mapa = new Map<string, UnidadArbol[]>()
    for (const raiz of arbolFiltrado) {
      const grupo = raiz.grupo ?? "SIN GRUPO"
      const lista = mapa.get(grupo) ?? []
      lista.push(raiz)
      mapa.set(grupo, lista)
    }
    return [...mapa.entries()].sort((a, b) => a[0].localeCompare(b[0]))
  }, [arbolFiltrado])

  // Con filtro activo se expande todo: si no, las coincidencias quedarian
  // escondidas dentro de nodos colapsados y pareceria que no hay resultados.
  const idsVisibles = useMemo(() => idsDelArbol(arbolFiltrado), [arbolFiltrado])
  const idsRaiz = useMemo(() => (arbol ?? []).map((r) => r.id), [arbol])
  const expandidosEfectivos = hayFiltro
    ? new Set(idsVisibles)
    : new Set([
        ...expandidos,
        ...idsRaiz.filter((id) => !raicesCerradas.has(id)),
      ])

  function alternarNodo(id: number) {
    const alternar = (previos: Set<number>) => {
      const siguiente = new Set(previos)
      if (siguiente.has(id)) siguiente.delete(id)
      else siguiente.add(id)
      return siguiente
    }
    if (idsRaiz.includes(id)) {
      setRaicesCerradas(alternar)
      return
    }
    setExpandidos((previos) => {
      const siguiente = new Set(previos)
      if (siguiente.has(id)) siguiente.delete(id)
      else siguiente.add(id)
      return siguiente
    })
  }

  function abrirCreacion() {
    setUnidadEnEdicion(null)
    setDialogoAbierto(true)
  }

  function abrirEdicion(unidad: UnidadArbol) {
    setUnidadEnEdicion(unidad)
    setDialogoAbierto(true)
  }

  async function confirmarDesactivacion() {
    if (!aDesactivar || !motivoBaja.trim()) return
    try {
      await desactivar.mutateAsync({
        id: aDesactivar.id,
        motivo: motivoBaja.trim(),
      })
      cerrarBaja()
    } catch {
      // El toast de error lo emite la mutacion. El diálogo queda abierto: el
      // backend lista lo que falta resolver (pedidos, usuarios) y el motivo
      // escrito no se pierde.
    }
  }

  function cerrarBaja() {
    setADesactivar(null)
    setMotivoBaja("")
  }

  async function handleActivar(unidad: UnidadArbol) {
    try {
      await activar.mutateAsync({ id: unidad.id, activo: true })
    } catch {
      // El toast de error lo emite la mutacion.
    }
  }

  const totalVisible = contarNodos(arbolFiltrado)
  const descendientesADesactivar = aDesactivar
    ? contarDescendientes(aDesactivar)
    : 0

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Unidades</h1>
          <p className="text-sm text-muted-foreground">
            Areas administrativas de la institucion. Estructura jerarquica.
          </p>
        </div>

        <div className="flex gap-2">
          {/* El organigrama a una fecha (y su PDF): lo ve también quien solo lee. */}
          <Button variant="outline" onClick={() => setVerOrganigrama(true)}>
            <Network className="size-4" />
            Organigrama
          </Button>
          {puedeEscribir && (
            <Button onClick={abrirCreacion}>
              <Plus className="size-4" />
              Nueva unidad
            </Button>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={busqueda}
            onChange={(event) => setBusqueda(event.target.value)}
            placeholder="Buscar por nombre o sigla..."
            className="pl-9"
            aria-label="Buscar unidades"
          />
        </div>

        <label className="flex items-center gap-2 text-sm whitespace-nowrap">
          <Checkbox
            checked={soloActivas}
            onCheckedChange={(marcado) => setSoloActivas(marcado === true)}
          />
          Solo activas
        </label>

        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setExpandidos(new Set(idsDelArbol(arbol ?? [])))
              setRaicesCerradas(new Set())
            }}
            disabled={hayFiltro || !arbol}
          >
            <ChevronsUpDown className="size-4" />
            Expandir
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setExpandidos(new Set())
              setRaicesCerradas(new Set(idsRaiz))
            }}
            disabled={hayFiltro || !arbol}
          >
            <ChevronsDownUp className="size-4" />
            Contraer
          </Button>
        </div>
      </div>

      {isPending && (
        <div className="flex flex-col gap-2 rounded-md border p-3">
          {Array.from({ length: 8 }).map((_, fila) => (
            <Skeleton key={fila} className="h-7 w-full" />
          ))}
        </div>
      )}

      {isError && (
        <p className="rounded-md border py-8 text-center text-sm text-destructive">
          {getApiErrorMessage(error, "No se pudieron cargar las unidades.")}
        </p>
      )}

      {!isPending && !isError && arbolFiltrado.length === 0 && (
        <p className="rounded-md border py-8 text-center text-sm text-muted-foreground">
          {hayFiltro
            ? "Ninguna unidad coincide con la busqueda."
            : "Todavia no hay unidades registradas."}
        </p>
      )}

      {/* Una tabla por grupo (MOF, OTROS...). */}
      {porGrupo.map(([grupo, raices]) => (
        <div key={grupo} className="flex flex-col gap-2">
          <h2 className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">
            {grupo}
          </h2>
          <div className="rounded-md border bg-card shadow-sm">
            {raices.map((unidad) => (
              <UnidadNodo
                key={unidad.id}
                unidad={unidad}
                profundidad={0}
                expandidos={expandidosEfectivos}
                onToggle={alternarNodo}
                puedeEscribir={puedeEscribir}
                onEditar={abrirEdicion}
                onActivar={handleActivar}
                onDesactivar={setADesactivar}
                onHistorial={setEnHistorial}
                porId={porId}
                aprobadorDe={aprobadorDe}
              />
            ))}
          </div>
        </div>
      ))}

      {arbol && (
        <p className="text-sm text-muted-foreground">
          {hayFiltro
            ? `${totalVisible} unidades coinciden`
            : `${totalVisible} unidades en el sistema`}
        </p>
      )}

      <UnidadFormDialog
        open={dialogoAbierto}
        onOpenChange={setDialogoAbierto}
        unidad={unidadEnEdicion}
      />

      {verOrganigrama && (
        <OrganigramaDialog onClose={() => setVerOrganigrama(false)} />
      )}

      {enHistorial && (
        <HistorialUnidadSheet
          unidad={enHistorial}
          onClose={() => setEnHistorial(null)}
        />
      )}

      <AlertDialog
        open={aDesactivar !== null}
        onOpenChange={(abierto) => !abierto && cerrarBaja()}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              ¿Desactivar «{aDesactivar?.nombre}»?
            </AlertDialogTitle>
            <AlertDialogDescription>
              La unidad no se elimina: queda inactiva y deja de poder asignarse
              a usuarios. Sus pedidos e ingresos conservan el nombre que tenían.
              Solo se da de baja vacía: sin pedidos sin cerrar ni usuarios
              activos (si quedan, se listan).
              {aDesactivar && descendientesADesactivar > 0 && (
                <>
                  {" "}
                  <strong>
                    Se desactivaran tambien sus {descendientesADesactivar}{" "}
                    unidad(es) hija(s).
                  </strong>
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium">
              Motivo <span className="text-red-500">*</span>
            </span>
            <Textarea
              value={motivoBaja}
              // Mayúsculas como todo texto libre del sistema (ver TextareaField).
              onChange={(e) => setMotivoBaja(e.target.value.toUpperCase())}
              placeholder="MOF 2027, RA Nº 12/2027"
              maxLength={300}
              rows={2}
              disabled={desactivar.isPending}
            />
            <span className="text-muted-foreground">
              Queda en la historia de la unidad.
            </span>
          </label>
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
              disabled={desactivar.isPending || !motivoBaja.trim()}
            >
              Desactivar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
