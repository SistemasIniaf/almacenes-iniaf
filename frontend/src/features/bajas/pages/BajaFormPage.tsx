import { useMemo, useState } from "react"
import { useNavigate, useParams, useSearchParams } from "react-router-dom"
import { Loader2, Search, TriangleAlert } from "lucide-react"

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
import { Checkbox } from "@/components/ui/checkbox"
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
  CAUSAL_BAJA_LABEL,
  CAUSALES_BAJA,
  descripcionLote,
  documentoLote,
  etiquetaNumero,
} from "@/features/bajas/bajas.types"
import {
  useBaja,
  useCrearBaja,
  useLotesDeAlmacen,
} from "@/features/bajas/hooks/useBajas"
import { getApiErrorMessage } from "@/lib/api"
import {
  cantidad,
  completarDecimales,
  conDecimalesMinimos,
  decimalesEscritos,
  moneda,
  numeroAInterno,
  numeroAPantalla,
  precio,
} from "@/lib/formato"
import { cn } from "@/lib/utils"
import { aMayusculas } from "@/lib/mayusculas"

import type { CausalBaja, LoteDisponibleBaja, Baja } from "@/features/bajas/bajas.types"

const fecha = (iso: string) =>
  new Date(iso).toLocaleDateString("es-BO", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  })

/** Sin acentos ni mayúsculas, para el filtro local de la lista de lotes. */
const normalizar = (texto: string) =>
  texto.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()

/**
 * `/bajas/nuevo` arma la baja; `/bajas/:id` muestra una ya registrada (no se
 * editan ni se anulan: versión mínima, 2026-12-14, calcada de Traspasos).
 */
export function BajaFormPage() {
  const { id } = useParams()
  return id ? <FichaBaja id={Number(id)} /> : <NuevaBaja />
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
          onClick={() => navigate("/bajas")}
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

function NuevaBaja() {
  const navigate = useNavigate()
  const { user } = useAuth()
  // El responsable_almacen usa SU almacén fijo; admin/super_admin eligen.
  const esResponsable = user?.rol === "responsable_almacen"
  const { data: almacenes = [], isPending: cargandoAlmacenes } =
    useAlmacenesActivos({ enabled: !esResponsable })

  const [almacenId, setAlmacenId] = useState<string>(
    esResponsable && user?.almacenId ? String(user.almacenId) : ""
  )
  const [causal, setCausal] = useState<CausalBaja | "">("")
  // Si llega desde el atajo de un Conteo Físico, trae el respaldo sugerido y
  // el ítem a buscar ya cargados (ver `/conteos-fisicos/:id`).
  const [searchParams] = useSearchParams()
  const [respaldo, setRespaldo] = useState(() => searchParams.get("respaldo") ?? "")
  const [motivo, setMotivo] = useState("")
  const [filtro, setFiltro] = useState(() => searchParams.get("q") ?? "")
  const cantidadSugerida = searchParams.get("sugerida")
  const [seleccion, setSeleccion] = useState<Set<number>>(new Set())
  /** Solo lo que se cambió a mano; lo demás vale todo el disponible. */
  const [cantidades, setCantidades] = useState<Record<number, string>>({})
  const [confirmando, setConfirmando] = useState(false)

  const lotesQuery = useLotesDeAlmacen(almacenId ? Number(almacenId) : undefined)
  const lotes = useMemo(() => lotesQuery.data ?? [], [lotesQuery.data])
  const crear = useCrearBaja()

  const aDarDeBaja = (lote: LoteDisponibleBaja) =>
    cantidades[lote.id] ?? conDecimalesMinimos(String(lote.disponible), 2)

  /** Error de la fila elegida, o null. */
  const errorDe = (lote: LoteDisponibleBaja): string | null => {
    const texto = aDarDeBaja(lote)
    const valor = Number(texto)
    if (!Number.isFinite(valor) || valor <= 0) return "Tiene que ser mayor a 0"
    if (decimalesEscritos(texto) > 2) return "Máximo 2 decimales"
    if (valor > lote.disponible)
      return `No puede superar el disponible (${cantidad(lote.disponible)})`
    return null
  }

  const visibles = useMemo(() => {
    const termino = normalizar(filtro.trim())
    if (!termino) return lotes
    return lotes.filter((l) =>
      normalizar(
        `${l.item.codigo} ${l.item.descripcion} ${l.observacion ?? ""} ${l.ingreso.fuenteFinanciamiento?.nombre ?? ""}`
      ).includes(termino)
    )
  }, [lotes, filtro])

  const conDisponible = lotes.filter((l) => l.disponible > 0)
  const conReserva = lotes.filter((l) => l.reservado > 0)
  const elegidos = lotes.filter((l) => seleccion.has(l.id))
  const conError = elegidos.filter((l) => errorDe(l) != null)
  const valorElegido = elegidos.reduce(
    (suma, l) => suma + Number(aDarDeBaja(l) || 0) * Number(l.precioUnitario),
    0
  )
  const todoElegido =
    conDisponible.length > 0 && elegidos.length === conDisponible.length

  const almacen = esResponsable
    ? user?.almacen
    : almacenes.find((a) => String(a.id) === almacenId)

  function cambiarAlmacen(valor: string) {
    setAlmacenId(valor)
    setSeleccion(new Set())
    setCantidades({})
    setFiltro("")
  }

  function alternar(lote: LoteDisponibleBaja, marcado: boolean) {
    setSeleccion((anterior) => {
      const nueva = new Set(anterior)
      if (marcado) nueva.add(lote.id)
      else nueva.delete(lote.id)
      return nueva
    })
  }

  function elegirTodo(marcado: boolean) {
    setSeleccion(
      marcado ? new Set(conDisponible.map((l) => l.id)) : new Set<number>()
    )
    if (!marcado) setCantidades({})
  }

  const faltante = !almacenId
    ? "Elegí el almacén"
    : !causal
      ? "Elegí la causal de la baja"
      : !respaldo.trim()
        ? "Escribí el respaldo (Resolución, acta, denuncia...)"
        : elegidos.length === 0
          ? "Elegí al menos un lote"
          : conError.length > 0
            ? "Corregí las cantidades marcadas en rojo"
            : !motivo.trim()
              ? "Escribí el motivo de la baja"
              : null

  function registrar() {
    crear.mutate(
      {
        almacenId: esResponsable ? undefined : Number(almacenId),
        causal: causal as CausalBaja,
        respaldo: respaldo.trim(),
        motivo: motivo.trim(),
        detalles: elegidos.map((l) => ({
          ingresoDetalleId: l.id,
          cantidad: Number(aDarDeBaja(l)),
        })),
      },
      {
        onSuccess: (baja) => navigate(`/bajas/${baja.id}`),
        onSettled: () => setConfirmando(false),
      }
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <Encabezado titulo="Nueva baja" />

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
                <SelectValue placeholder="De dónde sale el material" />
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
        <div className="flex flex-col gap-2">
          <Label htmlFor="causal">Causal</Label>
          <Select
            value={causal}
            onValueChange={(v) => setCausal(v as CausalBaja)}
          >
            <SelectTrigger id="causal" className="w-full">
              <SelectValue placeholder="Por qué se da de baja" />
            </SelectTrigger>
            <SelectContent position="popper">
              {CAUSALES_BAJA.map((c) => (
                <SelectItem key={c} value={c}>
                  {CAUSAL_BAJA_LABEL[c]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-2 md:col-span-2">
          <Label htmlFor="respaldo">Respaldo</Label>
          <Input
            id="respaldo"
            value={respaldo}
            onChange={(e) => setRespaldo(aMayusculas(e.target))}
            maxLength={200}
            placeholder="EJ. RESOLUCIÓN ADMINISTRATIVA Nº 12/2026, ACTA DE COMISIÓN Nº 4/2026, DENUNCIA Nº..."
          />
          <p className="text-xs text-muted-foreground">
            El trámite (Resolución, acta de la comisión de destrucción,
            denuncia, aviso a la aseguradora...) se resuelve por fuera del
            sistema; acá solo se referencia.
          </p>
        </div>
        <div className="flex flex-col gap-2 md:col-span-2">
          <Label htmlFor="motivo">Motivo</Label>
          <Textarea
            id="motivo"
            value={motivo}
            onChange={(e) => setMotivo(aMayusculas(e.target))}
            maxLength={500}
            rows={2}
            placeholder="EJ. CAJAS DE SEMILLA VENCIDAS, DESTRUIDAS SEGÚN ACTA ADJUNTA"
          />
        </div>
      </div>

      {almacenId && (
        <section className="flex flex-col gap-3 border-t pt-4">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <h2 className="text-lg font-semibold">
                Lotes de {almacen?.nombre}
              </h2>
              <p className="text-sm text-muted-foreground">
                Marcá los lotes a dar de baja. La cantidad propuesta es todo lo
                disponible; podés bajarla.
              </p>
            </div>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={conDisponible.length === 0}
                onClick={() => elegirTodo(!todoElegido)}
              >
                {todoElegido ? "Quitar selección" : "Elegir todos"}
              </Button>
            </div>
          </div>

          {/* Viene del atajo de un Conteo Físico: la diferencia detectada no
              se asigna sola a un lote (el conteo es por ítem, no por lote),
              así que solo se sugiere como referencia. */}
          {cantidadSugerida && (
            <div className="rounded-md border bg-muted/40 p-3 text-sm">
              El conteo encontró un faltante de{" "}
              <strong>{cantidadSugerida}</strong> unidades de este ítem. Elegí
              de qué lote sale y ajustá la cantidad si corresponde repartirla
              entre varios.
            </div>
          )}

          {/* Lo que no se puede dar de baja: no se toca material que un
              pedido en curso ya tiene comprometido. */}
          {conReserva.length > 0 && (
            <div className="flex gap-2 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
              <TriangleAlert className="mt-0.5 size-4 shrink-0" />
              <div>
                {conReserva.length === 1
                  ? "1 lote tiene"
                  : `${conReserva.length} lotes tienen`}{" "}
                material reservado por pedidos en curso: de esos solo se puede
                dar de baja lo disponible.
              </div>
            </div>
          )}

          <div className="relative">
            <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={filtro}
              onChange={(e) => setFiltro(e.target.value)}
              placeholder="Filtrar por código, descripción o fuente..."
              className="pl-9"
              aria-label="Filtrar lotes"
            />
          </div>

          <div className="rounded-md border bg-card shadow-sm">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-8">
                    <Checkbox
                      checked={todoElegido}
                      disabled={conDisponible.length === 0}
                      onCheckedChange={(v) => elegirTodo(v === true)}
                      aria-label="Elegir todos"
                    />
                  </TableHead>
                  <TableHead>Ítem</TableHead>
                  <TableHead>Fuente</TableHead>
                  <TableHead className="text-right">P. unit.</TableHead>
                  <TableHead className="text-right">Saldo</TableHead>
                  <TableHead className="text-right">Reservado</TableHead>
                  <TableHead className="w-32 text-right">A dar de baja</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {lotesQuery.isPending &&
                  Array.from({ length: 3 }).map((_, f) => (
                    <TableRow key={f}>
                      <TableCell colSpan={7}>
                        <Skeleton className="h-5 w-full" />
                      </TableCell>
                    </TableRow>
                  ))}
                {lotesQuery.isError && (
                  <TableRow>
                    <TableCell
                      colSpan={7}
                      className="py-8 text-center text-sm text-destructive"
                    >
                      {getApiErrorMessage(lotesQuery.error)}
                    </TableCell>
                  </TableRow>
                )}
                {lotesQuery.isSuccess && visibles.length === 0 && (
                  <TableRow>
                    <TableCell
                      colSpan={7}
                      className="py-8 text-center text-sm text-muted-foreground"
                    >
                      {lotes.length === 0
                        ? "Este almacén no tiene material con saldo."
                        : "Ningún lote coincide con el filtro."}
                    </TableCell>
                  </TableRow>
                )}
                {visibles.map((lote) => {
                  const marcado = seleccion.has(lote.id)
                  const bloqueado = lote.disponible <= 0
                  const error = marcado ? errorDe(lote) : null
                  return (
                    <TableRow
                      key={lote.id}
                      className={cn(bloqueado && "opacity-60")}
                    >
                      <TableCell className="align-top">
                        <Checkbox
                          checked={marcado}
                          disabled={bloqueado}
                          onCheckedChange={(v) => alternar(lote, v === true)}
                          aria-label={`Elegir ${lote.item.descripcion}`}
                        />
                      </TableCell>
                      <TableCell className="whitespace-normal">
                        <div className="font-medium">
                          {descripcionLote(lote)}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {lote.item.codigo} · {documentoLote(lote.ingreso)}
                        </div>
                      </TableCell>
                      <TableCell className="text-xs whitespace-normal text-muted-foreground">
                        {lote.ingreso.fuenteFinanciamiento?.nombre ?? "—"}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {precio(lote.precioUnitario)}
                      </TableCell>
                      <TableCell className="text-right whitespace-nowrap tabular-nums">
                        {cantidad(lote.saldoCantidad)}{" "}
                        <span className="text-xs text-muted-foreground">
                          {lote.item.unidadMedida}
                        </span>
                      </TableCell>
                      <TableCell
                        className={cn(
                          "text-right tabular-nums",
                          lote.reservado > 0
                            ? "text-amber-700 dark:text-amber-300"
                            : "text-muted-foreground"
                        )}
                      >
                        {lote.reservado > 0 ? cantidad(lote.reservado) : "—"}
                      </TableCell>
                      <TableCell className="text-right align-top">
                        {marcado ? (
                          <div className="flex flex-col items-end gap-1">
                            <Input
                              type="text"
                              inputMode="decimal"
                              autoComplete="off"
                              value={numeroAPantalla(aDarDeBaja(lote))}
                              onChange={(e) =>
                                setCantidades((c) => ({
                                  ...c,
                                  [lote.id]: numeroAInterno(e.target.value),
                                }))
                              }
                              onBlur={() => {
                                const texto = aDarDeBaja(lote)
                                const completo = completarDecimales(texto, 2)
                                if (completo !== texto)
                                  setCantidades((c) => ({
                                    ...c,
                                    [lote.id]: completo,
                                  }))
                              }}
                              aria-invalid={error != null}
                              className="h-8 w-28 text-right"
                            />
                            {error && (
                              <span className="text-xs whitespace-normal text-destructive">
                                {error}
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground">
                            {bloqueado
                              ? "Todo reservado"
                              : `disp. ${cantidad(lote.disponible)}`}
                          </span>
                        )}
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
            <div className="flex flex-col items-stretch justify-between gap-3 border-t p-4 sm:flex-row sm:items-center">
              <div className="text-sm">
                <span className="font-medium">
                  {elegidos.length} de {lotes.length} lotes
                </span>
                <span className="text-muted-foreground">
                  {" "}
                  · Bs {moneda(valorElegido)}
                </span>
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
                Registrar baja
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
            <AlertDialogTitle>¿Registrar la baja?</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="flex flex-col gap-2">
                <div className="font-medium text-foreground">
                  {almacen?.nombre} · {causal && CAUSAL_BAJA_LABEL[causal]}
                </div>
                <div>
                  Se da de baja{" "}
                  <strong>
                    {elegidos.length} {elegidos.length === 1 ? "lote" : "lotes"}
                  </strong>{" "}
                  por <strong>Bs {moneda(valorElegido)}</strong>. El saldo baja
                  ahora mismo y queda la salida en el Kardex.
                </div>
                <div>No se puede deshacer.</div>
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
              Dar de baja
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

function FichaBaja({ id }: { id: number }) {
  const { data: baja, isPending, isError, error } = useBaja(id)

  if (isPending) return <Skeleton className="h-64 w-full" />
  if (isError || !baja) {
    return (
      <div className="flex flex-col gap-4">
        <Encabezado titulo="Baja" />
        <p className="text-sm text-destructive">
          {getApiErrorMessage(error, "No se pudo cargar la baja.")}
        </p>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <Encabezado titulo={`Baja ${etiquetaNumero(baja)}`} />
      <DatosBaja baja={baja} />
      <LineasBaja baja={baja} />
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

function DatosBaja({ baja }: { baja: Baja }) {
  return (
    <div className="grid gap-4 rounded-md border bg-card p-4 text-sm shadow-sm sm:grid-cols-2 lg:grid-cols-4">
      <Dato rotulo="Almacén" valor={baja.almacen.nombre} />
      <Dato rotulo="Causal" valor={<Badge variant="outline">{CAUSAL_BAJA_LABEL[baja.causal]}</Badge>} />
      <Dato rotulo="Fecha" valor={fecha(baja.fecha)} />
      <Dato rotulo="Registrado por" valor={baja.registradoPor.nombre} />
      <div className="sm:col-span-2 lg:col-span-4">
        <Dato rotulo="Respaldo" valor={baja.respaldo} />
      </div>
      <div className="sm:col-span-2 lg:col-span-4">
        <Dato rotulo="Motivo" valor={baja.motivo} />
      </div>
    </div>
  )
}

function LineasBaja({ baja }: { baja: Baja }) {
  const total = baja.detalles.reduce(
    (s, d) => s + Number(d.cantidad) * Number(d.ingresoDetalle.precioUnitario),
    0
  )
  return (
    <section className="flex flex-col gap-3 border-t pt-4">
      <h2 className="text-lg font-semibold">
        Lotes dados de baja{" "}
        <span className="text-sm font-normal text-muted-foreground">
          ({baja.detalles.length})
        </span>
      </h2>
      <div className="rounded-md border bg-card shadow-sm">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-8">Nº</TableHead>
              <TableHead>Ítem</TableHead>
              <TableHead>Fuente</TableHead>
              <TableHead className="text-right">Cantidad</TableHead>
              <TableHead className="text-right">P. unit.</TableHead>
              <TableHead className="text-right">Total (Bs)</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {baja.detalles.map((d, i) => (
              <TableRow key={d.id}>
                <TableCell className="text-muted-foreground">{i + 1}</TableCell>
                <TableCell className="whitespace-normal">
                  <div className="font-medium">
                    {descripcionLote(d.ingresoDetalle)}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {d.ingresoDetalle.item.codigo} ·{" "}
                    {documentoLote(d.ingresoDetalle.ingreso)}
                  </div>
                </TableCell>
                <TableCell className="text-xs whitespace-normal text-muted-foreground">
                  {d.ingresoDetalle.ingreso.fuenteFinanciamiento?.nombre ?? "—"}
                </TableCell>
                <TableCell className="text-right whitespace-nowrap tabular-nums">
                  {cantidad(d.cantidad)}{" "}
                  <span className="text-xs text-muted-foreground">
                    {d.ingresoDetalle.item.unidadMedida}
                  </span>
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {precio(d.ingresoDetalle.precioUnitario)}
                </TableCell>
                <TableCell className="text-right font-medium tabular-nums">
                  {moneda(
                    Number(d.cantidad) * Number(d.ingresoDetalle.precioUnitario)
                  )}
                </TableCell>
              </TableRow>
            ))}
            <TableRow>
              <TableCell colSpan={5} className="text-right font-semibold">
                Total
              </TableCell>
              <TableCell className="text-right font-semibold tabular-nums">
                {moneda(total)}
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </div>
    </section>
  )
}
