import { useMemo, useState } from "react"
import { useNavigate, useParams, useSearchParams } from "react-router-dom"
import { useQuery } from "@tanstack/react-query"
import { Loader2, Search } from "lucide-react"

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
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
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
import { Textarea } from "@/components/ui/textarea"
import { useAlmacenesActivos } from "@/features/almacenes/useAlmacenes"
import { useAuth } from "@/features/auth/hooks/useAuth"
import {
  diferenciaDe,
  etiquetaNumero,
} from "@/features/conteos-fisicos/conteos.types"
import {
  useConteo,
  useCrearConteo,
  useReingresarSobrante,
} from "@/features/conteos-fisicos/hooks/useConteos"
import { useFuentesActivas } from "@/features/fuentes-financiamiento/useFuentesFinanciamiento"
import { listarStock } from "@/features/stock/stock.api"
import { getApiErrorMessage } from "@/lib/api"
import {
  cantidad,
  completarDecimales,
  decimalesEscritos,
  numeroAInterno,
  numeroAPantalla,
} from "@/lib/formato"
import { aMayusculas } from "@/lib/mayusculas"
import { cn } from "@/lib/utils"

import type { ItemStock } from "@/features/stock/stock.types"
import type { Conteo, ConteoDetalle } from "@/features/conteos-fisicos/conteos.types"

/** Sin acentos ni mayúsculas, para el filtro local de ítems. */
const normalizar = (texto: string) =>
  texto.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()

const fecha = (iso: string) =>
  new Date(iso).toLocaleDateString("es-BO", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  })

/**
 * `/conteos-fisicos/nuevo` arma el conteo; `/conteos-fisicos/:id` muestra uno
 * ya registrado (no se edita ni se anula: es un diagnóstico, no un movimiento).
 */
export function ConteoFormPage() {
  const { id } = useParams()
  return id ? <FichaConteo id={Number(id)} /> : <NuevoConteo />
}

function Encabezado({
  titulo,
  children,
}: {
  titulo: string
  children?: React.ReactNode
}) {
  const navigate = useNavigate()
  return (
    <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-start">
      <div>
        <Button
          variant="ghost"
          size="sm"
          className="mb-1 -ml-2"
          onClick={() => navigate("/conteos-fisicos")}
        >
          ← Volver
        </Button>
        <h1 className="text-2xl font-semibold tracking-tight">{titulo}</h1>
      </div>
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Alta
// ---------------------------------------------------------------------------

interface LineaConteo {
  item: ItemStock
  cantidadFisica: string
}

function NuevoConteo() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const esResponsable = user?.rol === "responsable_almacen"
  const { data: almacenes = [], isPending: cargandoAlmacenes } =
    useAlmacenesActivos({ enabled: !esResponsable })

  // Si llega desde «Falta el conteo físico» del Cierre de gestión, ya trae el
  // almacén elegido (para responsable_almacen igual se usa el suyo fijo).
  const [searchParams] = useSearchParams()
  const [almacenId, setAlmacenId] = useState<string>(() => {
    if (esResponsable) return user?.almacenId ? String(user.almacenId) : ""
    return searchParams.get("almacenId") ?? ""
  })
  const [observacion, setObservacion] = useState("")
  const [filtro, setFiltro] = useState("")
  const [lineas, setLineas] = useState<Record<number, LineaConteo>>({})
  const [confirmando, setConfirmando] = useState(false)

  const almacenNum = almacenId ? Number(almacenId) : undefined
  const stockQuery = useQuery({
    queryKey: ["stock", { almacenId: almacenNum, conSaldo: false, pageSize: 100 }],
    queryFn: () =>
      listarStock({
        almacenId: almacenNum,
        conSaldo: false,
        pageSize: 100,
        page: 1,
      }),
    enabled: almacenNum != null,
  })
  const candidatos = useMemo(
    () => (stockQuery.data?.data ?? []).filter((i) => !(i.id in lineas)),
    [stockQuery.data, lineas]
  )
  const sugeridos = useMemo(() => {
    const termino = normalizar(filtro.trim())
    if (!termino) return []
    return candidatos
      .filter((i) => normalizar(`${i.codigo} ${i.descripcion}`).includes(termino))
      .slice(0, 8)
  }, [candidatos, filtro])

  const crear = useCrearConteo()
  const almacen = esResponsable
    ? user?.almacen
    : almacenes.find((a) => String(a.id) === almacenId)

  function cambiarAlmacen(valor: string) {
    setAlmacenId(valor)
    setLineas({})
    setFiltro("")
  }

  function agregarItem(item: ItemStock) {
    setLineas((actual) => ({
      ...actual,
      [item.id]: { item, cantidadFisica: "" },
    }))
    setFiltro("")
  }

  function quitarItem(itemId: number) {
    setLineas((actual) => {
      const copia = { ...actual }
      delete copia[itemId]
      return copia
    })
  }

  function cambiarCantidad(itemId: number, valor: string) {
    setLineas((actual) => ({
      ...actual,
      [itemId]: { ...actual[itemId], cantidadFisica: valor },
    }))
  }

  const listaLineas = Object.values(lineas)
  const incompletas = listaLineas.filter(
    (l) =>
      l.cantidadFisica.trim() === "" ||
      !Number.isFinite(Number(l.cantidadFisica)) ||
      Number(l.cantidadFisica) < 0 ||
      decimalesEscritos(l.cantidadFisica) > 2
  )

  const faltante = !almacenId
    ? "Elegí el almacén"
    : !observacion.trim()
      ? "Escribí el contexto del conteo"
      : listaLineas.length === 0
        ? "Agregá al menos un ítem"
        : incompletas.length > 0
          ? "Completá la cantidad contada de cada ítem"
          : null

  function registrar() {
    crear.mutate(
      {
        almacenId: esResponsable ? undefined : Number(almacenId),
        observacion: observacion.trim(),
        detalles: listaLineas.map((l) => ({
          itemId: l.item.id,
          cantidadFisica: Number(l.cantidadFisica),
        })),
      },
      {
        onSuccess: (conteo) => navigate(`/conteos-fisicos/${conteo.id}`),
        onSettled: () => setConfirmando(false),
      }
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <Encabezado titulo="Nuevo conteo físico" />

      <div className="grid gap-4 rounded-md border bg-card p-4 shadow-sm md:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor="almacen">Almacén</Label>
          {esResponsable ? (
            <div className="flex h-9 items-center text-sm font-medium">
              {user?.almacen?.nombre}
            </div>
          ) : (
            <Select
              value={almacenId}
              onValueChange={cambiarAlmacen}
              disabled={cargandoAlmacenes}
            >
              <SelectTrigger id="almacen" className="w-full">
                <SelectValue placeholder="Qué almacén se está contando" />
              </SelectTrigger>
              <SelectContent position="popper">
                {almacenes.map((a) => (
                  <SelectItem key={a.id} value={String(a.id)}>
                    {a.nombre}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>
        <div className="flex flex-col gap-2 md:col-span-2">
          <Label htmlFor="observacion">Observación</Label>
          <Textarea
            id="observacion"
            value={observacion}
            onChange={(e) => setObservacion(aMayusculas(e.target))}
            maxLength={300}
            rows={2}
            placeholder="EJ. CONTEO SORPRESIVO TRIMESTRAL"
          />
        </div>
      </div>

      {almacenId && (
        <section className="flex flex-col gap-3 border-t pt-4">
          <div>
            <h2 className="text-lg font-semibold">
              Ítems de {almacen?.nombre}
            </h2>
            <p className="text-sm text-muted-foreground">
              Buscá y agregá los ítems que contaste. La cantidad «según
              sistema» es solo referencia: el servidor la recalcula al
              guardar.
            </p>
          </div>

          <div className="relative">
            <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={filtro}
              onChange={(e) => setFiltro(e.target.value)}
              placeholder="Buscar ítem por código o descripción para agregarlo..."
              className="pl-9"
              aria-label="Buscar ítem"
              disabled={stockQuery.isPending}
            />
            {sugeridos.length > 0 && (
              <div className="absolute z-10 mt-1 max-h-64 w-full overflow-y-auto scrollbar-fino rounded-md border bg-popover shadow-md">
                {sugeridos.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => agregarItem(item)}
                    className="flex w-full flex-col gap-0.5 border-b px-3 py-2 text-left text-sm last:border-b-0 hover:bg-accent hover:text-accent-foreground"
                  >
                    <span className="font-medium">{item.descripcion}</span>
                    <span className="text-xs text-muted-foreground">
                      {item.codigo} · según sistema: {cantidad(item.saldoTotal)}{" "}
                      {item.unidadMedida}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-md border bg-card shadow-sm">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Ítem</TableHead>
                  <TableHead className="text-right">Según sistema</TableHead>
                  <TableHead className="w-32 text-right">Contado</TableHead>
                  <TableHead className="w-8" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {listaLineas.length === 0 && (
                  <TableRow>
                    <TableCell
                      colSpan={4}
                      className="py-8 text-center text-sm text-muted-foreground"
                    >
                      Todavía no agregaste ningún ítem.
                    </TableCell>
                  </TableRow>
                )}
                {listaLineas.map((l) => {
                  const error =
                    l.cantidadFisica.trim() !== "" &&
                    (!Number.isFinite(Number(l.cantidadFisica)) ||
                      Number(l.cantidadFisica) < 0 ||
                      decimalesEscritos(l.cantidadFisica) > 2)
                  return (
                    <TableRow key={l.item.id}>
                      <TableCell className="whitespace-normal">
                        <div className="font-medium">{l.item.descripcion}</div>
                        <div className="text-xs text-muted-foreground">
                          {l.item.codigo}
                        </div>
                      </TableCell>
                      <TableCell className="text-right whitespace-nowrap tabular-nums text-muted-foreground">
                        {cantidad(l.item.saldoTotal)}{" "}
                        <span className="text-xs">{l.item.unidadMedida}</span>
                      </TableCell>
                      <TableCell className="text-right">
                        <Input
                          type="text"
                          inputMode="decimal"
                          autoComplete="off"
                          value={numeroAPantalla(l.cantidadFisica)}
                          onChange={(e) =>
                            cambiarCantidad(
                              l.item.id,
                              numeroAInterno(e.target.value)
                            )
                          }
                          onBlur={() => {
                            if (l.cantidadFisica.trim() === "") return
                            const completo = completarDecimales(
                              l.cantidadFisica,
                              2
                            )
                            if (completo !== l.cantidadFisica)
                              cambiarCantidad(l.item.id, completo)
                          }}
                          aria-invalid={error}
                          className="h-8 w-28 text-right"
                        />
                      </TableCell>
                      <TableCell>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="size-7"
                          onClick={() => quitarItem(l.item.id)}
                        >
                          ×
                        </Button>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
            <div className="flex flex-col items-stretch justify-between gap-3 border-t p-4 sm:flex-row sm:items-center">
              <div className="text-sm">
                <span className="font-medium">{listaLineas.length} ítems</span>
                {faltante && (
                  <div className="text-xs text-muted-foreground">
                    {faltante}
                  </div>
                )}
              </div>
              <Button
                disabled={faltante != null || crear.isPending}
                onClick={() => setConfirmando(true)}
              >
                Registrar conteo
              </Button>
            </div>
          </div>
        </section>
      )}

      <AlertDialog
        open={confirmando}
        onOpenChange={(abierto) => !crear.isPending && setConfirmando(abierto)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Registrar el conteo?</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="flex flex-col gap-2">
                <div>
                  Se registra el conteo de{" "}
                  <strong>
                    {listaLineas.length}{" "}
                    {listaLineas.length === 1 ? "ítem" : "ítems"}
                  </strong>{" "}
                  en <strong>{almacen?.nombre}</strong>. No mueve stock: las
                  diferencias se resuelven después, desde la ficha del conteo.
                </div>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={crear.isPending}>
              Volver
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={crear.isPending}
              onClick={(e) => {
                e.preventDefault()
                registrar()
              }}
            >
              {crear.isPending && <Loader2 className="size-4 animate-spin" />}
              Registrar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Ficha
// ---------------------------------------------------------------------------

function FichaConteo({ id }: { id: number }) {
  const { data: conteo, isPending, isError, error } = useConteo(id)

  if (isPending) return <Skeleton className="h-64 w-full" />
  if (isError || !conteo) {
    return (
      <div className="flex flex-col gap-4">
        <Encabezado titulo="Conteo físico" />
        <p className="text-sm text-destructive">
          {getApiErrorMessage(error, "No se pudo cargar el conteo.")}
        </p>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <Encabezado titulo={`Conteo ${etiquetaNumero(conteo)}`} />
      <DatosConteo conteo={conteo} />
      <LineasConteo conteo={conteo} />
    </div>
  )
}

function Dato({ rotulo, valor }: { rotulo: string; valor: React.ReactNode }) {
  return (
    <div>
      <div className="text-xs text-muted-foreground">{rotulo}</div>
      <div className="font-medium">{valor}</div>
    </div>
  )
}

function DatosConteo({ conteo }: { conteo: Conteo }) {
  return (
    <div className="grid gap-4 rounded-md border bg-card p-4 text-sm shadow-sm sm:grid-cols-2 lg:grid-cols-4">
      <Dato rotulo="Almacén" valor={conteo.almacen.nombre} />
      <Dato rotulo="Fecha" valor={fecha(conteo.fecha)} />
      <Dato rotulo="Registrado por" valor={conteo.registradoPor.nombre} />
      <Dato rotulo="Ítems contados" valor={conteo.detalles.length} />
      <div className="sm:col-span-2 lg:col-span-4">
        <Dato rotulo="Observación" valor={conteo.observacion} />
      </div>
    </div>
  )
}

function LineasConteo({ conteo }: { conteo: Conteo }) {
  return (
    <section className="flex flex-col gap-3 border-t pt-4">
      <h2 className="text-lg font-semibold">
        Ítems contados{" "}
        <span className="text-sm font-normal text-muted-foreground">
          ({conteo.detalles.length})
        </span>
      </h2>
      <div className="rounded-md border bg-card shadow-sm">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Ítem</TableHead>
              <TableHead className="text-right">Según sistema</TableHead>
              <TableHead className="text-right">Contado</TableHead>
              <TableHead className="text-right">Diferencia</TableHead>
              <TableHead className="text-right">Acción</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {conteo.detalles.map((d) => (
              <FilaDetalle key={d.id} conteo={conteo} detalle={d} />
            ))}
          </TableBody>
        </Table>
      </div>
    </section>
  )
}

function FilaDetalle({
  conteo,
  detalle,
}: {
  conteo: Conteo
  detalle: ConteoDetalle
}) {
  const navigate = useNavigate()
  const [reingresando, setReingresando] = useState(false)
  const diff = diferenciaDe(detalle)

  return (
    <TableRow>
      <TableCell className="whitespace-normal">
        <div className="font-medium">{detalle.item.descripcion}</div>
        <div className="text-xs text-muted-foreground">
          {detalle.item.codigo}
        </div>
      </TableCell>
      <TableCell className="text-right whitespace-nowrap tabular-nums">
        {cantidad(detalle.cantidadSistema)}
      </TableCell>
      <TableCell className="text-right whitespace-nowrap tabular-nums">
        {cantidad(detalle.cantidadFisica)}{" "}
        <span className="text-xs text-muted-foreground">
          {detalle.item.unidadMedida}
        </span>
      </TableCell>
      <TableCell className="text-right whitespace-nowrap">
        {diff === 0 ? (
          <span className="text-xs text-muted-foreground">cuadra</span>
        ) : (
          <Badge variant={diff < 0 ? "destructive" : "secondary"}>
            {diff > 0 ? "+" : ""}
            {cantidad(Math.abs(diff))} {diff < 0 ? "falta" : "sobra"}
          </Badge>
        )}
      </TableCell>
      <TableCell className="text-right whitespace-nowrap">
        {diff < 0 && (
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              navigate(
                `/bajas/nuevo?q=${encodeURIComponent(detalle.item.codigo)}` +
                  `&sugerida=${Math.abs(diff)}` +
                  `&respaldo=${encodeURIComponent(
                    `Conteo físico ${etiquetaNumero(conteo)}`
                  )}`
              )
            }
          >
            Dar de baja
          </Button>
        )}
        {diff > 0 && (
          <Button variant="outline" size="sm" onClick={() => setReingresando(true)}>
            Reingresar
          </Button>
        )}
        {reingresando && (
          <ReingresoDialog
            conteo={conteo}
            detalle={detalle}
            diferencia={diff}
            onClose={() => setReingresando(false)}
          />
        )}
      </TableCell>
    </TableRow>
  )
}

function ReingresoDialog({
  conteo,
  detalle,
  diferencia,
  onClose,
}: {
  conteo: Conteo
  detalle: ConteoDetalle
  diferencia: number
  onClose: () => void
}) {
  const { data: fuentes = [] } = useFuentesActivas()
  const [fuenteId, setFuenteId] = useState("")
  const [cantidadTexto, setCantidadTexto] = useState(
    completarDecimales(String(diferencia), 2)
  )
  const reingresar = useReingresarSobrante(conteo.id)

  const valor = Number(cantidadTexto)
  const error =
    !Number.isFinite(valor) || valor <= 0
      ? "Tiene que ser mayor a 0"
      : decimalesEscritos(cantidadTexto) > 2
        ? "Máximo 2 decimales"
        : null
  const faltante = !fuenteId
    ? "Elegí la fuente de financiamiento"
    : error
      ? error
      : null

  return (
    <Dialog open onOpenChange={(abierto) => !abierto && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Reingresar sobrante</DialogTitle>
          <DialogDescription>
            {detalle.item.descripcion} ({detalle.item.codigo}) — crea un
            ingreso real, sin respaldos y a precio Bs 0,00, como lo exige el
            manual para un reingreso.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="fuente-reingreso">Fuente de financiamiento</Label>
            <Select value={fuenteId} onValueChange={setFuenteId}>
              <SelectTrigger id="fuente-reingreso" className="w-full">
                <SelectValue placeholder="Elegí la fuente" />
              </SelectTrigger>
              <SelectContent position="popper">
                {fuentes.map((f) => (
                  <SelectItem key={f.id} value={String(f.id)}>
                    {f.nombre}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="cantidad-reingreso">Cantidad</Label>
            <Input
              id="cantidad-reingreso"
              type="text"
              inputMode="decimal"
              autoComplete="off"
              value={numeroAPantalla(cantidadTexto)}
              onChange={(e) => setCantidadTexto(numeroAInterno(e.target.value))}
              aria-invalid={error != null}
              className={cn("w-40", error && "border-destructive")}
            />
            {error && (
              <span className="text-xs text-destructive">{error}</span>
            )}
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={reingresar.isPending}>
            Cancelar
          </Button>
          <Button
            disabled={faltante != null || reingresar.isPending}
            onClick={() =>
              reingresar.mutate(
                {
                  itemId: detalle.item.id,
                  cantidad: valor,
                  fuenteFinanciamientoId: Number(fuenteId),
                },
                { onSuccess: onClose }
              )
            }
          >
            {reingresar.isPending && <Loader2 className="size-4 animate-spin" />}
            Reingresar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
