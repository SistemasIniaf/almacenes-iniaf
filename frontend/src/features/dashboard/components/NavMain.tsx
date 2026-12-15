import {
  ArrowDownToLine,
  ArrowDownUp,
  ArrowLeftRight,
  ArrowUpFromLine,
  BookOpen,
  ChevronRight,
  CalendarCheck,
  Boxes,
  Building2,
  FileSearch,
  FileSpreadsheet,
  Image,
  Landmark,
  LayoutDashboard,
  Library,
  ListTree,
  ClipboardCheck,
  Package,
  PackageX,
  Printer,
  Settings,
  Sprout,
  Truck,
  Undo2,
  Users,
  Warehouse,
} from "lucide-react"
import { useState } from "react"
import { Link, useLocation } from "react-router-dom"

import {
  SidebarGroup,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubItem,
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
  /** Ícono del grupo: en el menú cada grupo es una opción que se despliega. */
  icono?: LucideIcon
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
    icono: Settings,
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
    titulo: "Movimientos",
    icono: ArrowDownUp,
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
    // Catálogos = las listas de las que se ELIGE al cargar un documento
    // (2026-12-14, pedido del usuario: Partidas y Fuentes estaban en
    // Administración, y al encargado le quedaba ese grupo con un solo ítem que
    // no administra). Almacenes sigue en Administración: es la estructura de la
    // institución, junto a Usuarios y Unidades.
    // Orden de los grupos (usuario, 2026-12-15): Administración, Movimientos,
    // Catálogos, Consultas — lo diario (movimientos) antes que las listas.
    titulo: "Catálogos",
    icono: Library,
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
    titulo: "Consultas",
    icono: FileSearch,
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

/**
 * Grupos plegados por el usuario (2026-12-15, pedido del usuario: el menú del
 * admin y del super_admin tenía 20 opciones). Se guardan los CERRADOS, no los
 * abiertos: así todo arranca DESPLEGADO para cualquier rol, y un grupo nuevo
 * también. En localStorage, para que sobreviva a cerrar el navegador, y POR
 * CUENTA: en una PC compartida, lo que plegó el admin no le esconde el menú al
 * solicitante que entra después.
 */
const clavePlegados = (usuarioId?: number) =>
  `almacenes.menuPlegado.${usuarioId ?? "anonimo"}`

/**
 * Plegados de entrada, mientras la cuenta no haya tocado nada. Admin y
 * super_admin arrancan solo con Administración y Movimientos abiertos (2026-12-15,
 * pedido del usuario): son 20 opciones. El resto de los roles, todo abierto.
 */
const PLEGADOS_INICIALES: Partial<Record<string, string[]>> = {
  admin: ["Catálogos", "Consultas"],
  super_admin: ["Catálogos", "Consultas"],
}

function leerPlegados(usuarioId?: number, rol?: string): Set<string> {
  try {
    const crudo = localStorage.getItem(clavePlegados(usuarioId))
    const lista: unknown = crudo
      ? JSON.parse(crudo)
      : (PLEGADOS_INICIALES[rol ?? ""] ?? [])
    return new Set(Array.isArray(lista) ? lista.map(String) : [])
  } catch {
    return new Set()
  }
}

export function NavMain() {
  const { user } = useAuth()
  const { pathname } = useLocation()
  // Se lee del storage en cada render (es una lectura chica): así sigue a la
  // cuenta que esté logueada sin sincronizar estados. El contador solo fuerza
  // el render después de guardar.
  const [, setVersion] = useState(0)
  const plegados = leerPlegados(user?.id, user?.rol)

  function alternar(titulo: string) {
    const nuevo = new Set(plegados)
    if (nuevo.has(titulo)) nuevo.delete(titulo)
    else nuevo.add(titulo)
    try {
      localStorage.setItem(clavePlegados(user?.id), JSON.stringify([...nuevo]))
    } catch {
      /* sin storage (modo privado estricto): no se recuerda */
    }
    setVersion((v) => v + 1)
  }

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

  /** La pastilla con el número de la bandeja (verde, o ámbar con devueltos). */
  const pastilla = (badge: number, sobreActivo: boolean) => (
    <span
      className={cn(
        "ml-auto inline-flex h-5 min-w-5 shrink-0 items-center justify-center gap-0.5 rounded-full px-1 text-xs font-medium tabular-nums",
        devueltos
          ? "bg-amber-500 text-white"
          : sobreActivo
            ? "bg-primary-foreground text-primary"
            : "bg-primary text-primary-foreground"
      )}
      title={
        devueltos
          ? `${devueltos} devuelto${devueltos === 1 ? "" : "s"} por el autorizador`
          : `${badge} esperando tu acción`
      }
    >
      {devueltos > 0 && <Undo2 className="size-3" />}
      {badge}
    </span>
  )

  /*
   * Diseño del bloque «sidebar» de shadcn (2026-12-15, pedido del usuario): una
   * sola lista; cada grupo es una opción con su ícono y una flecha, y sus
   * pantallas cuelgan debajo con la línea vertical. Se despliega con un clic y
   * se recuerda lo plegado. Plegado, la opción del grupo se marca si estás en
   * una de sus pantallas y lleva el número pendiente de egresos.
   */
  return (
    <SidebarGroup>
      <SidebarMenu>
        {grupos.map((grupo, indice) => {
          if (!grupo.titulo) {
            return grupo.items.map((item) => (
              <SidebarMenuItem key={item.url}>
                <SidebarMenuButton
                  asChild
                  isActive={estaActivo(item.url)}
                  tooltip={item.titulo}
                  className={CLASE_ACTIVO}
                >
                  <Link to={item.url}>
                    <item.icono />
                    <span>{item.titulo}</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))
          }
          const titulo = grupo.titulo
          const abierto = !plegados.has(titulo)
          const conActivo = grupo.items.some((i) => estaActivo(i.url))
          const pendiente = grupo.items
            .map(badgeDe)
            .find((b): b is number => b != null)
          const Icono = grupo.icono
          return (
            <SidebarMenuItem key={titulo ?? `grupo-${indice}`}>
              <SidebarMenuButton
                type="button"
                onClick={() => alternar(titulo)}
                aria-expanded={abierto}
                tooltip={titulo}
                // El título del grupo es una SECCIÓN, no una pantalla: va en
                // mayúsculas chicas y apagado, para que no se confunda con las
                // opciones que cuelgan de él (2026-12-15, pedido del usuario).
                className={cn(
                  "h-7 text-xs font-semibold tracking-wider text-(--titulo-grupo) uppercase [--titulo-grupo:oklch(from_var(--primary)_0.74_0.15_h)] hover:text-(--titulo-grupo) [&>svg]:size-3.5",
                  !abierto && conActivo && "bg-sidebar-accent"
                )}
              >
                {Icono && <Icono />}
                <span>{titulo}</span>
                {!abierto && pendiente != null && pastilla(pendiente, false)}
                <ChevronRight
                  className={cn(
                    "transition-transform duration-200",
                    (abierto || pendiente == null) && "ml-auto",
                    abierto && "rotate-90"
                  )}
                />
              </SidebarMenuButton>
              {abierto && (
                <SidebarMenuSub className="border-sidebar-foreground/20">
                  {grupo.items.map((item) => {
                    const activo = estaActivo(item.url)
                    const badge = badgeDe(item)
                    return (
                      <SidebarMenuSubItem key={item.url}>
                        {/* Link propio y no `SidebarMenuSubButton`: ese pinta
                            `data-active` aunque valga "false" (la variante de
                            Tailwind mira que el atributo EXISTA), y todas las
                            opciones salían marcadas. */}
                        <Link
                          to={item.url}
                          aria-current={activo ? "page" : undefined}
                          className={cn(
                            "flex h-8 min-w-0 items-center gap-2 rounded-md px-2 text-sm text-sidebar-foreground ring-sidebar-ring outline-hidden hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2",
                            activo &&
                              "bg-primary font-medium text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground"
                          )}
                        >
                          <span className="truncate">{item.titulo}</span>
                          {badge != null && pastilla(badge, activo)}
                        </Link>
                      </SidebarMenuSubItem>
                    )
                  })}
                </SidebarMenuSub>
              )}
            </SidebarMenuItem>
          )
        })}
      </SidebarMenu>
    </SidebarGroup>
  )
}
