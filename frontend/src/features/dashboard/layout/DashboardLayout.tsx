import { Link, Outlet, useLocation } from "react-router-dom"

import { AppSidebar } from "@/features/dashboard/components/AppSidebar"
import { UserMenu } from "@/features/dashboard/components/UserMenu"
import { ThemeToggle } from "@/components/ThemeToggle"
import { CierreInactividad } from "@/features/auth/components/CierreInactividad"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar"

/** Titulo de la seccion actual para el breadcrumb (se amplia con cada modulo). */
const SECCIONES: Record<string, string> = {
  unidades: "Unidades",
  almacenes: "Almacenes",
  usuarios: "Usuarios",
  partidas: "Partidas",
  items: "Ítems",
  proveedores: "Proveedores",
  "fuentes-financiamiento": "Fuentes de financiamiento",
  logos: "Logos",
  "saldos-iniciales": "Saldos iniciales",
  cierres: "Cierre de gestión",
  stock: "Stock",
  kardex: "Kardex",
  reportes: "Reportes",
  ingresos: "Ingresos",
  egresos: "Egresos",
  traspasos: "Traspasos",
  bajas: "Bajas de bienes",
  "conteos-fisicos": "Conteo físico",
  scipa: "Existencias SCIPA",
}

export const DashboardLayout = () => {
  const { pathname } = useLocation()
  const seccion = SECCIONES[pathname.split("/")[1] ?? ""]

  return (
    <SidebarProvider>
      <CierreInactividad />
      <AppSidebar />
      {/* `min-w-0` es lo que hace que las tablas anchas scrolleen DENTRO de su
          caja en vez de estirar la página entera. El inset es un item flex y,
          por defecto, un item flex no puede achicarse por debajo de su contenido
          (`min-width: auto`): sin esto la tabla lo ensancha, el `overflow-x-auto`
          que ya trae el contenedor de la tabla nunca se activa y termina
          apareciendo una barra horizontal a nivel de toda la pantalla. */}
      <SidebarInset className="min-w-0">
        <header className="flex h-16 shrink-0 items-center gap-2 transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12">
          <div className="flex flex-1 items-center gap-2 px-4">
            <SidebarTrigger className="-ml-1" />
            <Separator
              orientation="vertical"
              className="mr-2 data-[orientation=vertical]:h-4"
            />

            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem className="hidden md:block">
                  <BreadcrumbLink asChild>
                    <Link to="/">Almacenes INIAF</Link>
                  </BreadcrumbLink>
                </BreadcrumbItem>
                {seccion && (
                  <>
                    <BreadcrumbSeparator className="hidden md:block" />
                    <BreadcrumbItem>
                      <BreadcrumbPage>{seccion}</BreadcrumbPage>
                    </BreadcrumbItem>
                  </>
                )}
              </BreadcrumbList>
            </Breadcrumb>

            {/* Usuario a la derecha, como en la mayoría de los sistemas. */}
            <div className="ml-auto flex items-center gap-3">
              <ThemeToggle />
              <UserMenu />
            </div>
          </div>
        </header>
        <div className="flex flex-1 flex-col gap-4 p-4 pt-0">
          <Outlet />
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
