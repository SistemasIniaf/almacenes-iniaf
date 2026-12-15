import {
  ArrowDownToLine,
  ArrowLeftRight,
  ArrowUpFromLine,
  BookOpen,
  CalendarCheck,
  Boxes,
  Building2,
  FileSpreadsheet,
  Image,
  Landmark,
  LayoutDashboard,
  ListTree,
  ClipboardCheck,
  Package,
  PackageX,
  Printer,
  Sprout,
  Truck,
  Undo2,
  Users,
  Warehouse,
} from "lucide-react"
import { Link, useLocation } from "react-router-dom"

import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
import { useAuth } from "@/features/auth/hooks/useAuth"
import { tienePermiso } from "@/features/auth/lib/permisos"
import { useResumenEgresos } from "@/features/egresos/hooks/useEgresos"
import { cn } from "@/lib/utils"

import type { LucideIcon } from "lucide-react"
import type { Permiso } from "@/features/auth/lib/permisos"

interface ItemMenu {
  titulo: string
  url: string
  icono: LucideIcon
  /** Sin permiso, el item ni se renderiza. `undefined` = visible para todos. */
  permiso?: Permiso
  /**
   * Qué número mostrar al costado. Es una CLAVE y no el número: este arreglo es
   * una constante de módulo y el valor sale de una consulta.
   */
  badge?: "egresosBandeja"
}

/**
 * Estado activo con el color primario del tema (más notorio que el
 * `bg-sidebar-accent` tenue que trae `SidebarMenuButton` por defecto). Se usa la
 * variante `data-[active=true]:` porque ese selector gana en especificidad al
 * estilo base del componente.
 */
const CLASE_ACTIVO =
  "data-[active=true]:bg-primary data-[active=true]:text-primary-foreground data-[active=true]:hover:bg-primary/90 data-[active=true]:hover:text-primary-foreground"

interface GrupoMenu {
  /** Sin título, el grupo va suelto y sin encabezado (el caso de «Inicio»). */
  titulo?: string
  items: ItemMenu[]
}

/**
 * Menu real del sistema, agrupado por lo que la gente viene a HACER, no por
 * cómo está armado el sistema. Antes todo colgaba de un único «Administración»,
 * lo que además era falso: registrar un ingreso o pedir material es la tarea
 * diaria del almacén, no una tarea administrativa.
 *
 * «Administración» va primero por pedido del usuario: quien la ve es admin o
 * super_admin, y para ellos es su tarea principal. Al resto de los roles el
 * grupo ni se les dibuja, así que no les mete distancia hasta lo suyo. Dentro,
 * el orden es usuarios → unidades → almacenes → partidas → fuentes de
 * financiamiento: primero quién opera y dónde, después con qué se clasifica y
 * con qué plata se compra.
 *
 * Partidas y fuentes SUBIERON acá desde «Catálogos» (2026-08-03, por pedido del
 * usuario). No son catálogos de trabajo diario como ítems o proveedores —que el
 * almacén consulta y da de alta seguido—, sino estructura del sistema que casi
 * nadie toca: las partidas vienen del seed oficial y solo el super_admin las
 * activa o desactiva. En «Catálogos» quedan las dos que sí se usan a diario.
 *
 * El resto sigue el uso: se mueve material todos los días, se consulta seguido
 * y se toca un catálogo de vez en cuando.
 *
 * Un grupo cuyos ítems no pasan el filtro de permisos NO se dibuja: el
 * solicitante, por ejemplo, no ve encabezados vacíos de secciones que no puede
 * abrir. NO listar módulos sin ruta todavía: quedarían como enlaces muertos.
 */
const GRUPOS: GrupoMenu[] = [
  { items: [{ titulo: "Inicio", url: "/", icono: LayoutDashboard }] },
  {
    titulo: "Administración",
    items: [
      {
        titulo: "Usuarios",
        url: "/usuarios",
        icono: Users,
        permiso: "usuariosLeer",
      },
      {
        titulo: "Unidades",
        url: "/unidades",
        icono: Building2,
        permiso: "unidadesLeer",
      },
      {
        titulo: "Almacenes",
        url: "/almacenes",
        icono: Warehouse,
        permiso: "almacenesLeer",
      },
      {
        titulo: "Logos",
        url: "/logos",
        icono: Image,
        permiso: "logosEscribir",
      },
      {
        titulo: "Saldos iniciales",
        url: "/saldos-iniciales",
        icono: FileSpreadsheet,
        permiso: "saldosInicialesImportar",
      },
      {
        titulo: "Cierre de gestión",
        url: "/cierres",
        icono: CalendarCheck,
        permiso: "cierresLeer",
      },
    ],
  },
  {
    // Catálogos = las listas de las que se ELIGE al cargar un documento
    // (2026-12-14, pedido del usuario: Partidas y Fuentes estaban en
    // Administración, y al encargado le quedaba ese grupo con un solo ítem que
    // no administra). Almacenes sigue en Administración: es la estructura de la
    // institución, junto a Usuarios y Unidades.
    // Orden de los grupos elegido por el usuario (2026-12-14): Administración,
    // Catálogos, Movimientos, Consultas — de la configuración a la operación.
    titulo: "Catálogos",
    items: [
      { titulo: "Ítems", url: "/items", icono: Package, permiso: "itemsLeer" },
      {
        titulo: "Partidas",
        url: "/partidas",
        icono: ListTree,
        permiso: "partidasLeer",
      },
      {
        titulo: "Proveedores",
        url: "/proveedores",
        icono: Truck,
        permiso: "proveedoresLeer",
      },
      {
        // Abreviado (elección del usuario): el nombre completo partía en dos
        // renglones y era el único ítem del menú que lo hacía. El nombre entero
        // sigue en el breadcrumb y en el título de la página.
        titulo: "Fuentes de financ.",
        url: "/fuentes-financiamiento",
        icono: Landmark,
        permiso: "fuentesLeer",
      },
    ],
  },
  {
    titulo: "Movimientos",
    items: [
      {
        titulo: "Ingresos",
        url: "/ingresos",
        icono: ArrowDownToLine,
        permiso: "ingresosLeer",
      },
      {
        titulo: "Egresos",
        url: "/egresos",
        icono: ArrowUpFromLine,
        permiso: "egresosLeer",
        badge: "egresosBandeja",
      },
      {
        titulo: "Traspasos",
        url: "/traspasos",
        icono: ArrowLeftRight,
        permiso: "traspasosLeer",
      },
      {
        titulo: "Bajas de bienes",
        url: "/bajas",
        icono: PackageX,
        permiso: "bajasLeer",
      },
      {
        titulo: "Conteo físico",
        url: "/conteos-fisicos",
        icono: ClipboardCheck,
        permiso: "conteosFisicosLeer",
      },
    ],
  },
  {
    titulo: "Consultas",
    items: [
      { titulo: "Stock", url: "/stock", icono: Boxes, permiso: "stockLeer" },
      {
        titulo: "Kardex",
        url: "/kardex",
        icono: BookOpen,
        permiso: "kardexLeer",
      },
      {
        // Los documentos OFICIALES de existencias, con filtros propios
        // (2026-12-14). Los reportes de cada movimiento siguen en su pantalla.
        titulo: "Reportes",
        url: "/reportes",
        icono: Printer,
        permiso: "reportes",
      },
      {
        // Datos de OTRO sistema (producción de semillas), de solo lectura.
        titulo: "Existencias SCIPA",
        url: "/scipa",
        icono: Sprout,
        permiso: "scipaLeer",
      },
    ],
  },
]

export function NavMain() {
  const { user } = useAuth()
  const { pathname } = useLocation()

  // Se filtran los ítems y recién después se descartan los grupos que quedaron
  // sin ninguno: si no, un rol vería el encabezado de una sección vacía.
  const grupos = GRUPOS.map((grupo) => ({
    ...grupo,
    items: grupo.items.filter(
      (item) => !item.permiso || tienePermiso(user, item.permiso)
    ),
  })).filter((grupo) => grupo.items.length > 0)

  /**
   * El número de la bandeja de egresos. Solo se pide a quien tiene bandeja
   * propia: para admin, super_admin y observador el backend devuelve `null`
   * —ven todo, pero nada los espera a ellos— y pedirlo sería una consulta por
   * navegación para no mostrar nada.
   *
   * Vive acá y no en la pantalla de egresos a propósito: la gracia del badge es
   * enterarte de que tenés trabajo SIN entrar al módulo.
   */
  const tieneBandeja =
    user?.rol === "solicitador" ||
    user?.rol === "aprobador" ||
    user?.rol === "responsable_almacen" ||
    user?.rol === "autorizador_almacen"
  const { data: resumen } = useResumenEgresos({ enabled: tieneBandeja })

  /** Solo se dibuja con algo pendiente: un «0» permanente es ruido. */
  const badgeDe = (item: ItemMenu) =>
    item.badge === "egresosBandeja" && resumen?.bandeja ? resumen.bandeja : null
  const devueltos = resumen?.devueltos ?? 0

  /**
   * Inicio ("/") solo está activo en la raíz exacta; el resto también cuando la
   * ruta actual es una subruta suya (ej. /items/algo). El `isActive` se calcula
   * acá y se pasa a `SidebarMenuButton` para que pinte el ítem entero (fondo),
   * no solo el texto.
   */
  function estaActivo(url: string): boolean {
    if (url === "/") return pathname === "/"
    return pathname === url || pathname.startsWith(`${url}/`)
  }

  return (
    <>
      {grupos.map((grupo, indice) => (
        <SidebarGroup key={grupo.titulo ?? `grupo-${indice}`}>
          {grupo.titulo && (
            <SidebarGroupLabel>{grupo.titulo}</SidebarGroupLabel>
          )}
          <SidebarMenu>
            {grupo.items.map((item) => {
              const badge = badgeDe(item)
              const activo = estaActivo(item.url)
              return (
                <SidebarMenuItem key={item.url}>
                  <SidebarMenuButton
                    asChild
                    isActive={activo}
                    tooltip={
                      badge
                        ? `${item.titulo} — ${badge} esperando tu acción${
                            devueltos
                              ? ` (${devueltos} devuelto${devueltos === 1 ? "" : "s"} por el autorizador)`
                              : ""
                          }`
                        : item.titulo
                    }
                    className={CLASE_ACTIVO}
                  >
                    <Link to={item.url}>
                      <item.icono />
                      <span>{item.titulo}</span>
                    </Link>
                  </SidebarMenuButton>
                  {badge != null && (
                    // Fuera del botón: `SidebarMenuBadge` se posiciona sobre el
                    // ítem y se esconde solo cuando la barra está colapsada (ahí
                    // no hay ancho, y el dato queda en el tooltip de arriba).
                    //
                    // INVIERTE sobre el ítem activo, que ya está pintado de
                    // `primary`: una pastilla verde sobre fondo verde no se ve.
                    // El `peer-data-active/menu-button:` explícito hace falta
                    // porque la clase base del componente fija el color del
                    // texto con esa misma variante, y una clase sin variante no
                    // le gana (tailwind-merge las trata por separado).
                    // Con pedidos devueltos por el autorizador va en ÁMBAR con la
                    // flecha de regreso (2026-12-10): hay algo para CORREGIR,
                    // no solo para revisar por primera vez.
                    <SidebarMenuBadge
                      className={cn(
                        "gap-0.5 rounded-full",
                        devueltos
                          ? "bg-amber-500 text-white peer-data-active/menu-button:text-white"
                          : activo
                            ? "bg-primary-foreground text-primary peer-data-active/menu-button:text-primary"
                            : "bg-primary text-primary-foreground"
                      )}
                      title={
                        devueltos
                          ? `${devueltos} devuelto${devueltos === 1 ? "" : "s"} por el autorizador`
                          : undefined
                      }
                    >
                      {devueltos > 0 && <Undo2 className="size-3" />}
                      {badge}
                    </SidebarMenuBadge>
                  )}
                </SidebarMenuItem>
              )
            })}
          </SidebarMenu>
        </SidebarGroup>
      ))}
    </>
  )
}
