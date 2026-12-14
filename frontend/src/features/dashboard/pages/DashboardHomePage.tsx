import { Link, useNavigate } from "react-router-dom"
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  BookOpen,
  Boxes,
  CheckCircle2,
  FileEdit,
  Undo2,
  Inbox,
  PackageCheck,
  ShieldCheck,
  Plus,
  Users,
} from "lucide-react"

import { BadgeEstado } from "@/components/data/BadgeEstado"
import { NumeroDocumento } from "@/components/data/NumeroDocumento"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { useAuth } from "@/features/auth/hooks/useAuth"
import { ROL_LABEL } from "@/features/auth/lib/auth.types"
import { tienePermiso } from "@/features/auth/lib/permisos"
import { TarjetaResumen } from "@/features/dashboard/components/TarjetaResumen"
import {
  useConteoEgresos,
  useConteoIngresos,
} from "@/features/dashboard/hooks/useResumen"
import { ESTADO_LABEL, ESTADO_PUNTO } from "@/features/egresos/egresos.types"
import { MarcaDevolucion } from "@/features/egresos/components/MarcaDevolucion"
import {
  useEgresos,
  useResumenEgresos,
} from "@/features/egresos/hooks/useEgresos"
import { getApiErrorMessage } from "@/lib/api"
import { cn } from "@/lib/utils"

import type { LucideIcon } from "lucide-react"
import type { Rol } from "@/features/auth/lib/auth.types"
import type { EstadoEgreso } from "@/features/egresos/egresos.types"
import type { Permiso } from "@/features/auth/lib/permisos"

/**
 * Color de la etiqueta del rol (2026-12-14, pedido del usuario): uno por rol,
 * para reconocer de un vistazo con qué cuenta se entró. Mismo estilo en todos
 * (tinte + borde + letra del color). Se evitan el ÁMBAR, que en el sistema
 * significa «te toca», y el ROJO, que es error o pedido frenado. El verde
 * institucional queda para el responsable de almacén, el rol del almacén.
 */
const TONO_ROL: Record<Rol, string> = {
  super_admin:
    "border-violet-500/40 bg-violet-500/15 text-violet-700 dark:text-violet-300",
  admin:
    "border-indigo-500/40 bg-indigo-500/15 text-indigo-700 dark:text-indigo-300",
  solicitador: "border-sky-500/40 bg-sky-500/15 text-sky-700 dark:text-sky-300",
  aprobador:
    "border-orange-500/40 bg-orange-500/15 text-orange-700 dark:text-orange-300",
  responsable_almacen:
    "border-primary/40 bg-primary/15 text-primary dark:text-emerald-400",
  autorizador_almacen:
    "border-fuchsia-500/40 bg-fuchsia-500/15 text-fuchsia-700 dark:text-fuchsia-300",
  observador_almacen:
    "border-slate-500/40 bg-slate-500/15 text-slate-700 dark:text-slate-300",
}

/** Qué le toca hacer a cada rol, en una línea. */
const BAJADA: Record<Rol, string> = {
  super_admin:
    "Tenés acceso a todo: catálogos, almacenes y el circuito completo de ingresos y egresos.",
  admin:
    "Administrás el sistema y seguís los ingresos y egresos de todos los almacenes.",
  solicitador:
    "Armá tus pedidos de material, seguilos hasta la entrega y consultá qué hay disponible.",
  aprobador:
    "Aprobás o rechazás los pedidos de tu unidad. Las cantidades las ajusta el almacén al entregar.",
  responsable_almacen:
    "Registrás los ingresos de tu almacén y entregás el material de los pedidos aprobados.",
  autorizador_almacen:
    "Autorizás los pedidos de tu almacén después de que el encargado revisa las cantidades.",
  observador_almacen:
    "Consultás el stock, el kardex y los movimientos de los almacenes que tenés asignados.",
}

interface AccesoRapido {
  titulo: string
  a: string
  icono: LucideIcon
  permiso: Permiso
  principal?: boolean
}

const ACCESOS: AccesoRapido[] = [
  {
    titulo: "Nuevo pedido",
    a: "/egresos/nuevo",
    icono: Plus,
    permiso: "egresosCrear",
    principal: true,
  },
  {
    titulo: "Registrar ingreso",
    a: "/ingresos/nuevo",
    icono: ArrowDownToLine,
    permiso: "ingresosEscribir",
    principal: true,
  },
  { titulo: "Stock", a: "/stock", icono: Boxes, permiso: "stockLeer" },
  { titulo: "Kardex", a: "/kardex", icono: BookOpen, permiso: "kardexLeer" },
  {
    titulo: "Ítems",
    a: "/items",
    icono: PackageCheck,
    permiso: "itemsEscribir",
  },
  {
    titulo: "Usuarios",
    a: "/usuarios",
    icono: Users,
    // Leer: el admin ya no escribe usuarios, pero sigue entrando a verlos.
    permiso: "usuariosLeer",
  },
]

const fecha = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString("es-BO") : "—"

export function DashboardHomePage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const gestion = new Date().getFullYear()

  const rol = user?.rol
  const esSolicitador = rol === "solicitador"
  // Misma regla que el listado de egresos: quien ve varios almacenes necesita
  // la columna, porque cada almacén numera sus pedidos por separado y sin ella
  // se ven dos «001» iguales.
  const veVariosAlmacenes =
    rol === "super_admin" || rol === "admin" || rol === "observador_almacen"
  const columnas = 5 + (esSolicitador ? 0 : 1) + (veVariosAlmacenes ? 1 : 0)
  const esAprobador = rol === "aprobador"
  const esResponsable = rol === "responsable_almacen"
  const esAutorizador = rol === "autorizador_almacen"
  // Los roles que deciden algo: su tabla es la bandeja, no el histórico.
  const tieneBandeja = esAprobador || esResponsable || esAutorizador
  const veIngresos = tienePermiso(user, "ingresosLeer")

  // Cada conteo significa lo correcto para quien lo pide porque el alcance lo
  // aplica el backend (los míos / los de mi unidad / los de mi almacén).
  const borradores = useConteoEgresos({ estado: "BORRADOR" }, esSolicitador)
  const devueltos = useConteoEgresos({ estado: "DEVUELTO" }, esSolicitador)
  const conJefe = useConteoEgresos({ estado: "PENDIENTE_APROBADOR" })
  const enAlmacen = useConteoEgresos({
    estado: "PENDIENTE_RESPONSABLE_ALMACEN",
  })
  // Almacenes de 4 pasos (requiereAutorizacion): el tramo revisión +
  // autorización solo se muestra si alguno de los almacenes que veo lo tiene;
  // en los de 3 pasos sería un 0 eterno. El responsable ve lo que le toca a él
  // (revisar); los demás, el tramo entero.
  const { data: resumen } = useResumenEgresos()
  const conAutorizacion = resumen?.conAutorizacion ?? false
  const tramoAutorizacion: EstadoEgreso[] = esResponsable
    ? ["PENDIENTE_REVISION"]
    : esAutorizador
      ? ["PENDIENTE_AUTORIZACION"]
      : ["PENDIENTE_REVISION", "PENDIENTE_AUTORIZACION"]
  const porAutorizar = useConteoEgresos(
    { estado: tramoAutorizacion },
    conAutorizacion || esAutorizador
  )
  const entregados = useConteoEgresos({ estado: "ENTREGADO", gestion })
  const ingresos = useConteoIngresos(
    { estado: "CONFIRMADO", gestion },
    veIngresos
  )

  const {
    data: bandeja,
    isPending,
    isError,
    error,
  } = useEgresos({
    page: 1,
    pageSize: 5,
    pendientesMios: tieneBandeja || undefined,
  })

  const pedidos = bandeja?.data ?? []
  const accesos = ACCESOS.filter((acceso) => tienePermiso(user, acceso.permiso))

  // Las tarjetas dicen lo mismo para todos; lo que cambia es el detalle debajo
  // y a qué conjunto de pedidos alcanza cada rol (eso lo aplica el backend).
  const tarjetas = [
    ...(esSolicitador
      ? [
          {
            titulo: "Pendientes de envío",
            valor: borradores.data,
            cargando: borradores.isPending,
            detalle: "Pedidos tuyos que todavía no salieron",
            a: "/egresos?estado=BORRADOR",
            icono: FileEdit,
            urgente: true,
            tono: "gris" as const,
          },
          {
            titulo: "Devueltos",
            valor: devueltos.data,
            cargando: devueltos.isPending,
            detalle: "Rechazados: corregilos y volvé a enviarlos",
            a: "/egresos?estado=DEVUELTO",
            icono: Undo2,
            urgente: true,
            tono: "rojo" as const,
          },
        ]
      : []),
    {
      titulo: "Pendientes de aprobación",
      valor: conJefe.data,
      cargando: conJefe.isPending,
      detalle: esAprobador
        ? "Pedidos de tu unidad pendientes de tu aprobación"
        : "Enviados, todavía sin aprobar",
      a: "/egresos?estado=PENDIENTE_APROBADOR",
      icono: Inbox,
      urgente: esAprobador,
      tono: "ambar" as const,
    },
    ...(esAutorizador || conAutorizacion
      ? [
          {
            titulo: esResponsable
              ? "Pendientes de revisión"
              : "Pendientes de autorización",
            valor: porAutorizar.data,
            cargando: porAutorizar.isPending,
            detalle: esAutorizador
              ? "Revisados por el almacén, esperan tu autorización"
              : esResponsable
                ? "Aprobados, esperan que ajustes las cantidades"
                : "En revisión del almacén o esperando autorización",
            a:
              tramoAutorizacion.length > 1
                ? "/egresos?estado=autorizacion"
                : `/egresos?estado=${tramoAutorizacion[0]}`,
            icono: ShieldCheck,
            urgente: esAutorizador || esResponsable,
            tono: "ambar" as const,
          },
        ]
      : []),
    {
      titulo: "Pendientes de entrega",
      valor: enAlmacen.data,
      cargando: enAlmacen.isPending,
      detalle: esResponsable
        ? conAutorizacion
          ? "Ya autorizados, esperan que los entregues"
          : "Ya aprobados, esperan que los entregues"
        : "Aprobados, en manos del almacén",
      a: "/egresos?estado=PENDIENTE_RESPONSABLE_ALMACEN",
      icono: ArrowUpFromLine,
      urgente: esResponsable,
      tono: "azul" as const,
    },
    {
      titulo: "Entregados",
      valor: entregados.data,
      cargando: entregados.isPending,
      detalle: `Pedidos entregados en la gestión ${gestion}`,
      a: "/egresos?estado=ENTREGADO",
      icono: CheckCircle2,
      tono: "verde" as const,
    },
    ...(veIngresos
      ? [
          {
            titulo: "Ingresos",
            valor: ingresos.data,
            cargando: ingresos.isPending,
            detalle: `Registrados en la gestión ${gestion}`,
            a: "/ingresos",
            icono: ArrowDownToLine,
            tono: "violeta" as const,
          },
        ]
      : []),
  ]

  const tituloTabla = esAutorizador
    ? "Esperando tu autorización"
    : esAprobador
      ? "Esperando tu firma"
      : esResponsable
        ? conAutorizacion
          ? "Esperando tu decisión"
          : "Listos para entregar"
        : esSolicitador
          ? "Tus últimos pedidos"
          : "Últimos pedidos"

  const tablaVacia = esAutorizador
    ? "No hay pedidos esperando tu autorización."
    : esAprobador
      ? "No hay pedidos esperando tu firma."
      : esResponsable
        ? conAutorizacion
          ? "No hay pedidos esperando tu decisión."
          : "No hay pedidos listos para entregar."
        : esSolicitador
          ? "Todavía no hiciste ningún pedido."
          : "Todavía no hay pedidos."

  return (
    <div className="flex flex-col gap-6">
      {/* El rol va en una etiqueta grande con el color de su rol (`TONO_ROL`),
          pegada DESPUÉS del nombre (2026-12-14, pedido del usuario; se probó
          arriba, en su propia línea, y antes del «Hola»). Suelto a la derecha
          y en `outline` no se veía. En las cuentas de puesto —donde la misma
          persona puede tener dos— es lo que dice con qué cuenta entraste. */}
      <div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">
            Hola, {user?.nombre ?? user?.usuario}
          </h1>
          {rol && (
            <Badge
              className={cn(
                "h-8 rounded-md px-3 text-sm font-bold tracking-wide uppercase",
                TONO_ROL[rol]
              )}
            >
              {ROL_LABEL[rol]}
            </Badge>
          )}
        </div>
        <p className="mt-2 text-sm text-muted-foreground">
          {rol ? BAJADA[rol] : ""}
        </p>
      </div>

      {accesos.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {accesos.map((acceso) => (
            <Button
              key={acceso.a}
              variant={acceso.principal ? "default" : "outline"}
              asChild
            >
              <Link to={acceso.a}>
                <acceso.icono className="size-4" />
                {acceso.titulo}
              </Link>
            </Button>
          ))}
        </div>
      )}

      <div
        className={cn(
          "grid gap-4 sm:grid-cols-2",
          tarjetas.length > 4
            ? "lg:grid-cols-3 xl:grid-cols-5"
            : "lg:grid-cols-4"
        )}
      >
        {tarjetas.map((tarjeta) => (
          <TarjetaResumen key={tarjeta.titulo} {...tarjeta} />
        ))}
      </div>

      <Card className="gap-0">
        <CardHeader className="flex flex-row items-center justify-between space-y-0">
          <CardTitle>{tituloTabla}</CardTitle>
          <Button variant="ghost" size="sm" asChild>
            <Link to="/egresos">Ver todos</Link>
          </Button>
        </CardHeader>
        <CardContent className="px-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-6">Nº</TableHead>
                <TableHead>Fecha</TableHead>
                {veVariosAlmacenes && <TableHead>Almacén</TableHead>}
                {!esSolicitador && <TableHead>Solicitante</TableHead>}
                <TableHead>Justificación</TableHead>
                <TableHead className="text-center">Ítems</TableHead>
                <TableHead className="pr-6">Estado</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isPending &&
                Array.from({ length: 3 }).map((_, fila) => (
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
                      "No se pudieron cargar los pedidos."
                    )}
                  </TableCell>
                </TableRow>
              )}

              {!isPending && !isError && pedidos.length === 0 && (
                <TableRow>
                  <TableCell
                    colSpan={columnas}
                    className="py-8 text-center text-sm text-muted-foreground"
                  >
                    {tablaVacia}
                  </TableCell>
                </TableRow>
              )}

              {!isError &&
                pedidos.map((pedido) => (
                  <TableRow
                    key={pedido.id}
                    className="cursor-pointer"
                    onClick={() => navigate(`/egresos/${pedido.id}`)}
                  >
                    <TableCell className="pl-6 whitespace-nowrap">
                      <NumeroDocumento
                        numero={pedido.numero}
                        gestion={pedido.gestion}
                        abreviatura={pedido.almacen.abreviatura}
                      />
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-muted-foreground">
                      {fecha(pedido.fechaEnvio ?? pedido.createdAt)}
                    </TableCell>
                    {veVariosAlmacenes && (
                      <TableCell className="whitespace-nowrap text-muted-foreground">
                        {pedido.almacen.nombre}
                      </TableCell>
                    )}
                    {!esSolicitador && (
                      <TableCell>{pedido.solicitante.nombre}</TableCell>
                    )}
                    <TableCell className="max-w-xs truncate text-muted-foreground">
                      {pedido.justificacion}
                    </TableCell>
                    <TableCell className="text-center text-muted-foreground">
                      {pedido._count.detalles}
                    </TableCell>
                    <TableCell className="pr-6">
                      <BadgeEstado tono={ESTADO_PUNTO[pedido.estado]}>
                        {ESTADO_LABEL[pedido.estado]}
                      </BadgeEstado>
                      <MarcaDevolucion egreso={pedido} />
                    </TableCell>
                  </TableRow>
                ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
