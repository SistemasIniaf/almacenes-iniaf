import { Fragment, useState } from "react"
import { useNavigate } from "react-router-dom"
import {
  BookOpen,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  FileText,
  Loader2,
  Printer,
  Search,
  Sheet,
  SlidersHorizontal,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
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
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { DataPagination } from "@/components/data/DataPagination"
import { IconAction } from "@/components/data/IconAction"
import { useAlmacenesActivos } from "@/features/almacenes/useAlmacenes"
import { useAuth } from "@/features/auth/hooks/useAuth"
import { tienePermiso } from "@/features/auth/lib/permisos"
import { useFuentesActivas } from "@/features/fuentes-financiamiento/useFuentesFinanciamiento"
import { LimiteStockDialog } from "@/features/stock/LimiteStockDialog"
import {
  usePartidasConStock,
  useReporteStock,
  useStock,
} from "@/features/stock/useStock"
import { useDebouncedValue } from "@/hooks/use-debounced-value"
import { usePagination } from "@/hooks/use-pagination"
import { getApiErrorMessage } from "@/lib/api"
import { cantidad, moneda, numeroDocumento, precio } from "@/lib/formato"
import { cn } from "@/lib/utils"

import type {
  FormatoReporte,
  TipoReporteStock,
} from "@/features/stock/useStock"
import type { ItemStock, LoteStock } from "@/features/stock/stock.types"

const TODOS = "todos"

const fecha = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleDateString("es-BO", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      })
    : "—"

/**
 * `001-2026`, igual que en la nota de ingreso. Un lote que llegó por un
 * traspaso no tiene ingreso con número: su documento es el traspaso.
 */
const etiquetaIngreso = (lote: LoteStock) =>
  lote.ingreso.traspaso
    ? `Trasp. ${numeroDocumento(lote.ingreso.traspaso)}`
    : lote.ingreso.saldoInicial
      ? "Saldo inicial"
      : numeroDocumento(lote.ingreso)

const valorLote = (lote: LoteStock) =>
  Number(lote.saldoCantidad) * Number(lote.precioUnitario)

const valorItem = (item: ItemStock) =>
  item.lotes.reduce((total, lote) => total + valorLote(lote), 0)

/**
 * Reservado y disponible del ítem: la suma de sus lotes. El backend los calcula
 * por lote (`disponibleDe`, ya redondeado); acá solo se suman y se vuelven a
 * redondear a 2 decimales, así 0,1 + 0,2 no arrastra basura de float.
 */
const redondear2 = (n: number) => Math.round(n * 100) / 100
const reservadoItem = (item: ItemStock) =>
  redondear2(item.lotes.reduce((total, lote) => total + lote.reservado, 0))
const disponibleItem = (item: ItemStock) =>
  redondear2(item.lotes.reduce((total, lote) => total + lote.disponible, 0))

/**
 * Reservado = lo comprometido por pedidos en curso (o sin enviar, dentro de sus
 * 48 h). En cero va un «—»: la mayoría de las filas no tiene reservas y una
 * columna llena de «0,00» tapa las pocas que sí.
 */
function Reservado({ valor }: { valor: number }) {
  if (valor <= 0) return <span className="text-muted-foreground">—</span>
  return (
    <span className="text-amber-700 dark:text-amber-400">
      {cantidad(valor)}
    </span>
  )
}

/**
 * Disponible = saldo − reservado: lo que un pedido nuevo todavía puede llevar.
 * En rojo si no queda nada aunque haya saldo (todo está comprometido).
 */
function Disponible({ valor }: { valor: number }) {
  return (
    <span className={cn("font-semibold", valor <= 0 && "text-destructive")}>
      {cantidad(valor)}
    </span>
  )
}

export function StockPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  // Igual que en el listado de ingresos: el almacén solo se elige si el usuario
  // ve más de uno. El responsable tiene el suyo y no puede cambiarlo.
  const veVariosAlmacenes =
    user?.rol === "super_admin" ||
    user?.rol === "admin" ||
    user?.rol === "observador_almacen"
  const puedeReportar = tienePermiso(user, "reportes")
  const puedeVerKardex = tienePermiso(user, "kardexLeer")
  const puedeConfigurarLimites = tienePermiso(user, "stockLimitesEscribir")

  const { page, pageSize, setPage, setPageSize, resetPage } = usePagination()
  const [busqueda, setBusqueda] = useState("")
  const [almacenId, setAlmacenId] = useState<string>(TODOS)
  const [fuenteId, setFuenteId] = useState<string>(TODOS)
  const [partidaId, setPartidaId] = useState<string>(TODOS)
  const [soloBajoMinimo, setSoloBajoMinimo] = useState(false)
  const [expandidos, setExpandidos] = useState<Set<number>>(() => new Set())
  const [limiteDialogo, setLimiteDialogo] = useState<ItemStock | null>(null)
  const busquedaDiferida = useDebouncedValue(busqueda)

  // El catálogo de almacenes solo se pide si el selector se va a mostrar: el
  // solicitador y el aprobador no pueden leerlo (era un 403 en cada visita).
  const { data: almacenes = [] } = useAlmacenesActivos({
    enabled: veVariosAlmacenes,
  })
  const { data: fuentes = [] } = useFuentesActivas()

  // Un límite es por ALMACÉN: solo hay uno resuelto si el usuario ve uno solo
  // (su scope fijo) o si, viendo varios, eligió uno en el filtro. Mismo
  // criterio que decide el backend (`almacenUnico`) para no comparar contra
  // una fila que suma varios almacenes.
  const almacenResuelto = veVariosAlmacenes
    ? almacenId === TODOS
      ? null
      : Number(almacenId)
    : (user?.almacenId ?? null)

  const filtrosComunes = {
    q: busquedaDiferida || undefined,
    almacenId: almacenId === TODOS ? undefined : Number(almacenId),
    fuenteFinanciamientoId: fuenteId === TODOS ? undefined : Number(fuenteId),
  }

  const { data, isPending, isError, error } = useStock({
    page,
    pageSize,
    ...filtrosComunes,
    partidaId: partidaId === TODOS ? undefined : Number(partidaId),
    soloBajoMinimo:
      soloBajoMinimo && almacenResuelto != null ? true : undefined,
  })
  // El selector se arma con lo que hay en stock bajo los OTROS filtros, así no
  // ofrece partidas que darían una tabla vacía.
  const { data: partidas = [] } = usePartidasConStock(filtrosComunes)
  const { abrirReporte, generando: generandoReporte } = useReporteStock()

  /** Emite un reporte con los filtros que estén puestos en la pantalla. */
  function imprimir(tipo: TipoReporteStock, formato: FormatoReporte) {
    void abrirReporte(
      tipo,
      {
        ...filtrosComunes,
        partidaId: partidaId === TODOS ? undefined : Number(partidaId),
      },
      // null = todos: el reporte se titula NACIONAL y omite la oficina,
      // igual que la entrada aparte que tiene el sistema anterior.
      almacenId === TODOS
        ? null
        : (almacenes.find((a) => String(a.id) === almacenId)?.nombre ?? "—"),
      formato
    )
  }

  function cambiarFiltro(accion: () => void) {
    accion()
    resetPage()
  }

  function alternar(itemId: number) {
    setExpandidos((previos) => {
      const proximos = new Set(previos)
      if (proximos.has(itemId)) proximos.delete(itemId)
      else proximos.add(itemId)
      return proximos
    })
  }

  const items = data?.data ?? []
  // desplegar · código · ítem · unidad · saldo · valorizado · kardex
  const columnas = 9

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-start">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Stock</h1>
          <p className="text-sm text-muted-foreground">
            Existencias por ítem. El saldo no es un número suelto: sale de los
            lotes que trajo cada ingreso, cada uno con su precio y su fuente de
            financiamiento. Desplegá un ítem para verlos.
          </p>
        </div>
        {/* «Existencias disponibles»: la tabla de esta pantalla en papel, con
            los filtros puestos. Los «Estado de almacenes» (documentos
            OFICIALES) se mudaron a la página Reportes el 2026-12-14: abren cada
            ítem por fuente y precio y, pedidos desde acá, se leían como una
            copia de la pantalla que no cuadraba.

            Se oculta a quien no emite reportes: el solicitador y el aprobador
            ven esta pantalla para armar y firmar pedidos. `GET /stock/reporte`
            lo rechaza igual — esto solo evita ofrecer un botón que va a fallar. */}
        {puedeReportar && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="outline"
                className="shrink-0"
                disabled={generandoReporte}
              >
                {generandoReporte ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Printer className="size-4" />
                )}
                Reporte
                <ChevronDown className="size-4 opacity-50" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-80">
              <DropdownMenuLabel className="pb-0">
                <div className="font-medium">Existencias disponibles</div>
                <div className="text-xs font-normal text-muted-foreground">
                  Esta misma tabla en papel, con los filtros que tengas puestos:
                  saldo, reservado y disponible por ítem.
                </div>
              </DropdownMenuLabel>
              <div className="flex gap-1">
                {(["pdf", "excel"] as const).map((formato) => (
                  <DropdownMenuItem
                    key={formato}
                    className="flex-1"
                    onClick={() => imprimir("disponibles", formato)}
                  >
                    {formato === "pdf" ? (
                      <FileText className="size-4" />
                    ) : (
                      <Sheet className="size-4" />
                    )}
                    {formato === "pdf" ? "PDF" : "Excel"}
                  </DropdownMenuItem>
                ))}
              </div>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => navigate("/reportes")}>
                <ExternalLink className="size-4" />
                <span>
                  Estado de almacenes (oficiales)
                  <span className="block text-xs text-muted-foreground">
                    Ir a Reportes
                  </span>
                </span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={busqueda}
            onChange={(e) => cambiarFiltro(() => setBusqueda(e.target.value))}
            placeholder="Buscar por código o descripción..."
            className="pl-9"
            aria-label="Buscar ítems"
          />
        </div>

        {veVariosAlmacenes && (
          <Select
            value={almacenId}
            onValueChange={(v) => cambiarFiltro(() => setAlmacenId(v))}
          >
            <SelectTrigger className="sm:w-56" aria-label="Filtrar por almacén">
              <SelectValue />
            </SelectTrigger>
            <SelectContent position="popper">
              <SelectItem value={TODOS}>Todos los almacenes</SelectItem>
              {almacenes.map((almacen) => (
                <SelectItem key={almacen.id} value={String(almacen.id)}>
                  {almacen.nombre}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}

        <Select
          value={fuenteId}
          onValueChange={(v) => cambiarFiltro(() => setFuenteId(v))}
        >
          <SelectTrigger className="sm:w-56" aria-label="Filtrar por fuente">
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

        <Select
          value={partidaId}
          onValueChange={(v) => cambiarFiltro(() => setPartidaId(v))}
        >
          <SelectTrigger className="sm:w-64" aria-label="Filtrar por partida">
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

        {/* Solo tiene sentido con un almacén único resuelto: un mínimo es por
            almacén, no contra una fila que suma varios (`almacenResuelto`). */}
        {almacenResuelto != null && (
          <label className="flex shrink-0 items-center gap-2 text-sm whitespace-nowrap">
            <Checkbox
              checked={soloBajoMinimo}
              onCheckedChange={(v) =>
                cambiarFiltro(() => setSoloBajoMinimo(v === true))
              }
            />
            Solo bajo mínimo
          </label>
        )}
      </div>

      {/* El total de TODO lo filtrado (no de la página), calculado por el
          backend: es el mismo «TOTAL GENERAL» de los reportes, y verlo acá
          es lo que muestra que pantalla y reporte son el mismo dato. */}
      {data && (
        <div className="-mb-2 flex justify-end text-sm text-muted-foreground">
          <span>
            {data.meta.total} ítem{data.meta.total === 1 ? "" : "s"} · Total
            valorizado{" "}
            <span className="font-semibold text-foreground tabular-nums">
              Bs {moneda(data.resumen.valor)}
            </span>
          </span>
        </div>
      )}

      <div className="rounded-md border bg-card shadow-sm">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-10" />
              <TableHead>Código</TableHead>
              <TableHead>Ítem</TableHead>
              <TableHead>Unidad</TableHead>
              <TableHead className="text-right">Saldo</TableHead>
              <TableHead
                className="text-right"
                title="Comprometido por pedidos en curso o sin enviar"
              >
                Reservado
              </TableHead>
              <TableHead
                className="text-right"
                title="Saldo menos lo reservado: lo que un pedido nuevo puede llevar"
              >
                Disponible
              </TableHead>
              <TableHead className="text-right">Valorizado (Bs)</TableHead>
              <TableHead className="w-12" />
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
                  {getApiErrorMessage(error, "No se pudo cargar el stock.")}
                </TableCell>
              </TableRow>
            )}

            {!isPending && !isError && items.length === 0 && (
              <TableRow>
                <TableCell
                  colSpan={columnas}
                  className="py-8 text-center text-sm text-muted-foreground"
                >
                  Ningún ítem con existencias para ese filtro.
                </TableCell>
              </TableRow>
            )}

            {!isError &&
              items.map((item, indice) => {
                const abierto = expandidos.has(item.id)
                // Encabezado de grupo cuando cambia la partida. El backend
                // ordena por código de partida, así que los ítems de una misma
                // ya vienen juntos; en el primero de la página siempre se
                // dibuja, para que un grupo partido entre páginas no quede sin
                // título. Es como agrupa el reporte oficial.
                const partidaNueva =
                  items[indice - 1]?.partida.id !== item.partida.id
                return (
                  // El key va en el Fragment: es lo que devuelve el map. Un <>
                  // no admite key y las de adentro no cuentan.
                  <Fragment key={item.id}>
                    {partidaNueva && (
                      <TableRow className="hover:bg-transparent">
                        <TableCell
                          colSpan={columnas}
                          className="bg-muted/60 py-1.5 text-xs font-semibold"
                        >
                          <span className="tabular-nums">
                            {item.partida.codigo}
                          </span>
                          <span className="mx-2 text-muted-foreground">·</span>
                          <span className="font-medium">
                            {item.partida.denominacion}
                          </span>
                        </TableCell>
                      </TableRow>
                    )}
                    <TableRow
                      className="cursor-pointer"
                      onClick={() => alternar(item.id)}
                    >
                      <TableCell>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="size-7"
                          aria-label={abierto ? "Ocultar lotes" : "Ver lotes"}
                          aria-expanded={abierto}
                          onClick={(e) => {
                            e.stopPropagation()
                            alternar(item.id)
                          }}
                        >
                          {abierto ? (
                            <ChevronDown className="size-4" />
                          ) : (
                            <ChevronRight className="size-4" />
                          )}
                        </Button>
                      </TableCell>
                      <TableCell className="font-medium whitespace-nowrap">
                        {item.codigo}
                      </TableCell>
                      <TableCell>{item.descripcion}</TableCell>
                      <TableCell className="whitespace-nowrap text-muted-foreground">
                        {item.unidadMedida}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        <div className="flex flex-col items-end gap-0.5">
                          <span>{cantidad(item.saldoTotal)}</span>
                          {item.bajoMinimo && (
                            <Badge
                              variant="destructive"
                              className="text-[10px] font-normal"
                            >
                              Bajo mínimo
                            </Badge>
                          )}
                          {item.sobreMaximo && (
                            <Badge
                              variant="secondary"
                              className="text-[10px] font-normal"
                            >
                              Sobre máximo
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        <Reservado valor={reservadoItem(item)} />
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        <Disponible valor={disponibleItem(item)} />
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {moneda(valorItem(item))}
                      </TableCell>
                      {/* Atajo al kardex del ítem: es la pregunta que sigue
                          naturalmente a "¿cuánto hay?" — "¿y cómo llegó a eso?".
                          Lleva el almacén si hay uno filtrado; si no, el kardex
                          lo pide (su saldo es por almacén).

                          Solo para quien puede leer el kardex: el solicitador y
                          el aprobador entran a esta pantalla para armar y firmar
                          pedidos, pero `GET /kardex` los rechaza. Ofrecerles el
                          botón era mandarlos a una pantalla que solo devuelve
                          errores. */}
                      <TableCell
                        className="text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {puedeVerKardex && (
                          <IconAction
                            icono={BookOpen}
                            etiqueta="Ver kardex"
                            onClick={() =>
                              navigate(
                                `/kardex?item=${item.id}` +
                                  (almacenId === TODOS
                                    ? ""
                                    : `&almacen=${almacenId}`)
                              )
                            }
                          />
                        )}
                        {/* Solo con un almacén único resuelto: configurar un
                            límite necesita saber para cuál almacén es. */}
                        {puedeConfigurarLimites && almacenResuelto != null && (
                          <IconAction
                            icono={SlidersHorizontal}
                            etiqueta="Configurar límites"
                            onClick={() => setLimiteDialogo(item)}
                          />
                        )}
                      </TableCell>
                    </TableRow>

                    {abierto && (
                      <TableRow className="hover:bg-transparent">
                        {/* Los lotes van en una fila propia que ocupa todo el
                            ancho: una sub-tabla dentro de la celda mantiene sus
                            columnas alineadas entre sí sin pelearse con las de
                            la tabla de arriba. */}
                        <TableCell
                          colSpan={columnas}
                          className="bg-muted/40 p-0"
                        >
                          <div className="px-10 py-3">
                            <div className="mb-2 text-xs font-medium">
                              {item.lotes.length} lote
                              {item.lotes.length === 1 ? "" : "s"} con saldo
                            </div>
                            <Table>
                              {/* Sin el fondo que `TableHeader` trae por
                                  defecto: esta sub-tabla ya está dentro de la
                                  fila expandida, que se pinta con `bg-muted/50`,
                                  y dos superficies encima se enturbian. */}
                              <TableHeader className="bg-transparent">
                                <TableRow className="hover:bg-transparent">
                                  <TableHead className="h-8 text-xs">
                                    Ingreso
                                  </TableHead>
                                  {/* La del ingreso: es la que ordena los lotes
                                      (más antiguo primero, el orden en que se
                                      van a consumir). */}
                                  <TableHead className="h-8 text-xs">
                                    Fecha
                                  </TableHead>
                                  <TableHead className="h-8 text-xs">
                                    Fuente
                                  </TableHead>
                                  {veVariosAlmacenes && (
                                    <TableHead className="h-8 text-xs">
                                      Almacén
                                    </TableHead>
                                  )}
                                  <TableHead className="h-8 text-xs">
                                    Proveedor
                                  </TableHead>
                                  <TableHead className="h-8 text-right text-xs">
                                    P. unitario
                                  </TableHead>
                                  <TableHead className="h-8 text-right text-xs">
                                    Saldo
                                  </TableHead>
                                  <TableHead className="h-8 text-right text-xs">
                                    Reservado
                                  </TableHead>
                                  <TableHead className="h-8 text-right text-xs">
                                    Disponible
                                  </TableHead>
                                  <TableHead className="h-8 text-right text-xs">
                                    Valor (Bs)
                                  </TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {item.lotes.map((lote) => (
                                  <TableRow
                                    key={lote.id}
                                    className="hover:bg-transparent"
                                  >
                                    <TableCell className="py-1.5 text-xs font-medium whitespace-nowrap">
                                      {etiquetaIngreso(lote)}
                                      {/* La observación del lote («MARCA
                                          PAPELBOL») es lo único que distingue
                                          dos lotes del mismo ítem: se muestra
                                          en todos lados, y el reporte la
                                          imprime. */}
                                      {lote.observacion && (
                                        <span className="mt-0.5 block w-fit max-w-48 rounded bg-muted px-1.5 py-px text-[11px] font-normal whitespace-normal">
                                          {lote.observacion}
                                        </span>
                                      )}
                                    </TableCell>
                                    <TableCell className="py-1.5 text-xs whitespace-nowrap text-muted-foreground">
                                      {fecha(lote.ingreso.fechaIngreso)}
                                    </TableCell>
                                    <TableCell className="py-1.5 text-xs">
                                      <Badge
                                        variant="secondary"
                                        className="font-normal"
                                      >
                                        {lote.ingreso.fuenteFinanciamiento
                                          ?.nombre ?? "—"}
                                      </Badge>
                                    </TableCell>
                                    {veVariosAlmacenes && (
                                      <TableCell className="py-1.5 text-xs whitespace-normal text-muted-foreground">
                                        {lote.ingreso.almacen.nombre}
                                      </TableCell>
                                    )}
                                    <TableCell className="py-1.5 text-xs whitespace-normal text-muted-foreground">
                                      {lote.ingreso.proveedor?.nombre ?? "—"}
                                    </TableCell>
                                    <TableCell className="py-1.5 text-right text-xs tabular-nums">
                                      {precio(lote.precioUnitario)}
                                    </TableCell>
                                    <TableCell className="py-1.5 text-right text-xs tabular-nums">
                                      {cantidad(lote.saldoCantidad)} de{" "}
                                      {cantidad(lote.cantidad)}
                                    </TableCell>
                                    <TableCell className="py-1.5 text-right text-xs tabular-nums">
                                      <Reservado valor={lote.reservado} />
                                    </TableCell>
                                    <TableCell className="py-1.5 text-right text-xs tabular-nums">
                                      <Disponible valor={lote.disponible} />
                                    </TableCell>
                                    <TableCell className="py-1.5 text-right text-xs tabular-nums">
                                      {moneda(valorLote(lote))}
                                    </TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </div>
                        </TableCell>
                      </TableRow>
                    )}
                  </Fragment>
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

      {limiteDialogo && almacenResuelto != null && (
        <LimiteStockDialog
          item={limiteDialogo}
          almacenId={almacenResuelto}
          onClose={() => setLimiteDialogo(null)}
        />
      )}
    </div>
  )
}
