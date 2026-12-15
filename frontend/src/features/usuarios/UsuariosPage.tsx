import { useState } from "react"
import {
  CornerDownRight,
  Building2,
  History,
  KeyRound,
  Pencil,
  Plus,
  Search,
  UsersRound,
  Warehouse,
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
import { BadgeEstado } from "@/components/data/BadgeEstado"
import { Badge } from "@/components/ui/badge"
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
import {
  ROLES,
  ROL_BADGE_CLASS,
  ROL_ICONO,
  ROL_LABEL,
} from "@/features/auth/lib/auth.types"
import { tienePermiso } from "@/features/auth/lib/permisos"
import { ClaveInicialDialog } from "@/features/usuarios/ClaveInicialDialog"
import { CopiarCredenciales } from "@/features/usuarios/CopiarCredenciales"
import { CredencialesDialog } from "@/features/usuarios/CredencialesDialog"
import { TitularesSheet } from "@/features/usuarios/TitularesSheet"
import { UsuarioFormDialog } from "@/features/usuarios/UsuarioFormDialog"
import { esCuentaDePuesto } from "@/features/usuarios/usuarios.types"
import {
  useActivarUsuario,
  useDesactivarUsuario,
  useRestablecerClave,
  useUsuarios,
} from "@/features/usuarios/useUsuarios"
import { useDebouncedValue } from "@/hooks/use-debounced-value"
import { getApiErrorMessage } from "@/lib/api"
import { usePagination } from "@/hooks/use-pagination"

import type { Rol } from "@/features/auth/lib/auth.types"
import type { Usuario } from "@/features/usuarios/usuarios.types"

type FiltroEstado = "todos" | "activos" | "inactivos"
/** "todos" no es un Rol valido: se usa solo como marca de "sin filtro". */
type FiltroRol = Rol | "todos"

/**
 * Almacen al que pertenece el usuario, para mostrarlo junto al rol. El
 * `observador_almacen` no tiene uno fijo: observa varios (tabla intermedia),
 * asi que se listan todos separados por coma. `null` = el rol no lleva almacen
 * (super_admin / admin) y la linea no se dibuja.
 */
function describirAlmacen(usuario: Usuario): string | null {
  if (usuario.almacen) return usuario.almacen.nombre
  if (usuario.almacenesObservados.length > 0) {
    return usuario.almacenesObservados
      .map((observado) => observado.almacen.nombre)
      .join(", ")
  }
  return null
}

/** Ícono del rol en el badge de la tabla: el mismo del formulario y del filtro. */
function IconoRol({ rol }: { rol: Rol }) {
  const Icono = ROL_ICONO[rol]
  return <Icono aria-hidden />
}

export function UsuariosPage() {
  const { user } = useAuth()
  const puedeEscribir = tienePermiso(user, "usuariosEscribir")
  const puedeEditar = tienePermiso(user, "usuariosEditar")

  const { page, pageSize, setPage, setPageSize, resetPage } = usePagination()
  const [busqueda, setBusqueda] = useState("")
  const [estado, setEstado] = useState<FiltroEstado>("todos")
  const [rol, setRol] = useState<FiltroRol>("todos")
  const busquedaDiferida = useDebouncedValue(busqueda)

  const [dialogoAbierto, setDialogoAbierto] = useState(false)
  const [usuarioEnEdicion, setUsuarioEnEdicion] = useState<Usuario | null>(null)
  const [usuarioADesactivar, setUsuarioADesactivar] = useState<Usuario | null>(
    null
  )
  const [usuarioARestablecer, setUsuarioARestablecer] =
    useState<Usuario | null>(null)
  const [viendoClaveInicial, setViendoClaveInicial] = useState(false)
  // Cuentas de puesto (2026-12-07): quiénes pasaron. Cambiar de persona se
  // hace desde «Editar» (selector Titular, 2026-12-08).
  const [viendoTitulares, setViendoTitulares] = useState<Usuario | null>(null)
  // Datos de acceso para copiar, justo después de restablecer o cambiar de
  // titular. Al CREAR ya no se abre (2026-12-15, pedido del usuario): alcanza
  // con el ícono de copiar de la fila (`CopiarCredenciales`).
  const [credenciales, setCredenciales] = useState<{
    usuario: string
    motivo: "restablecido" | "titular"
  } | null>(null)

  const desactivar = useDesactivarUsuario()
  const activar = useActivarUsuario()
  const restablecer = useRestablecerClave()

  const { data, isPending, isError, error } = useUsuarios({
    page,
    pageSize,
    q: busquedaDiferida || undefined,
    activo: estado === "todos" ? undefined : estado === "activos",
    rol: rol === "todos" ? undefined : rol,
  })

  function cambiarFiltro(accion: () => void) {
    accion()
    resetPage()
  }

  function abrirCreacion() {
    setUsuarioEnEdicion(null)
    setDialogoAbierto(true)
  }

  function abrirEdicion(usuario: Usuario) {
    setUsuarioEnEdicion(usuario)
    setDialogoAbierto(true)
  }

  async function confirmarDesactivacion() {
    if (!usuarioADesactivar) return
    try {
      await desactivar.mutateAsync(usuarioADesactivar.id)
    } catch {
      // El toast de error lo emite la mutacion.
    } finally {
      setUsuarioADesactivar(null)
    }
  }

  async function confirmarRestablecer() {
    if (!usuarioARestablecer) return
    try {
      const restablecido = await restablecer.mutateAsync(usuarioARestablecer.id)
      setCredenciales({ usuario: restablecido.usuario, motivo: "restablecido" })
    } catch {
      // El toast de error lo emite la mutacion.
    } finally {
      setUsuarioARestablecer(null)
    }
  }

  async function handleActivar(usuario: Usuario) {
    try {
      await activar.mutateAsync(usuario.id)
    } catch {
      // El toast de error lo emite la mutacion.
    }
  }

  const usuarios = data?.data ?? []
  const columnas = puedeEscribir ? 5 : 4

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Usuarios</h1>
          <p className="text-sm text-muted-foreground">
            Cuentas del sistema y su rol dentro del circuito de aprobación.
          </p>
        </div>

        {puedeEscribir && (
          <div className="flex flex-wrap gap-2">
            {/* Al lado de «Nuevo usuario» porque es lo que hay que darle a cada
                cuenta nueva. */}
            <Button
              variant="outline"
              onClick={() => setViendoClaveInicial(true)}
            >
              <KeyRound className="size-4" />
              Contraseña inicial
            </Button>
            <Button onClick={abrirCreacion}>
              <Plus className="size-4" />
              Nuevo usuario
            </Button>
          </div>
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
            placeholder="Buscar por nombre o usuario..."
            className="pl-9"
            aria-label="Buscar usuarios"
          />
        </div>

        <Select
          value={rol}
          onValueChange={(valor) =>
            cambiarFiltro(() => setRol(valor as FiltroRol))
          }
        >
          <SelectTrigger className="sm:w-56" aria-label="Filtrar por rol">
            <SelectValue />
          </SelectTrigger>
          <SelectContent position="popper">
            {/* Mismos íconos que el selector de rol del formulario. */}
            <SelectItem value="todos">
              <UsersRound className="text-muted-foreground" aria-hidden />
              Todos los roles
            </SelectItem>
            {ROLES.map((valor) => {
              const Icono = ROL_ICONO[valor]
              return (
                <SelectItem key={valor} value={valor}>
                  <Icono className="text-muted-foreground" aria-hidden />
                  {ROL_LABEL[valor]}
                </SelectItem>
              )
            })}
          </SelectContent>
        </Select>

        <Select
          value={estado}
          onValueChange={(valor) =>
            cambiarFiltro(() => setEstado(valor as FiltroEstado))
          }
        >
          <SelectTrigger className="sm:w-40" aria-label="Filtrar por estado">
            <SelectValue />
          </SelectTrigger>
          <SelectContent position="popper">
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
              <TableHead>Usuario / Rol</TableHead>
              <TableHead>Nombre y cargo</TableHead>
              <TableHead>Unidad / Almacén</TableHead>
              <TableHead className="w-36">Estado</TableHead>
              {puedeEscribir && (
                <TableHead className="text-right">Acciones</TableHead>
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
                    "No se pudieron cargar los usuarios."
                  )}
                </TableCell>
              </TableRow>
            )}

            {!isPending && !isError && usuarios.length === 0 && (
              <TableRow>
                <TableCell
                  colSpan={columnas}
                  className="py-8 text-center text-sm text-muted-foreground"
                >
                  {busquedaDiferida || estado !== "todos" || rol !== "todos"
                    ? "Ningún usuario coincide con los filtros."
                    : "Todavía no hay usuarios registrados."}
                </TableCell>
              </TableRow>
            )}

            {!isError &&
              usuarios.map((usuario) => {
                const esPropia = usuario.id === user?.id
                return (
                  <TableRow key={usuario.id}>
                    <TableCell>
                      <div className="flex flex-col items-start gap-1">
                        {/* El ícono de copiar va pegado al usuario: es el dato
                            que se le manda a la persona. */}
                        <span className="flex items-center gap-1">
                          <span className="font-medium">{usuario.usuario}</span>
                          {puedeEscribir && (
                            <CopiarCredenciales usuario={usuario} />
                          )}
                        </span>
                        <Badge
                          variant="outline"
                          className={ROL_BADGE_CLASS[usuario.rol]}
                        >
                          <IconoRol rol={usuario.rol} />
                          {ROL_LABEL[usuario.rol]}
                        </Badge>
                        {/* La excepción «Sus pedidos los aprueba»: se ve
                            en la tabla porque cambia el circuito. */}
                        {usuario.aprobador && (
                          <span
                            className="flex items-center gap-1 text-xs text-muted-foreground"
                            title={`Sus pedidos los aprueba ${usuario.aprobador.nombre}, no el aprobador de su unidad`}
                          >
                            <CornerDownRight className="size-3" />
                            aprueba{" "}
                            <span className="font-mono font-medium text-foreground">
                              {usuario.aprobador.usuario}
                            </span>
                          </span>
                        )}
                        {/* La marca «Contraseña inicial» se quitó el 2026-12-04
                            (pedido del usuario): no gustaba cómo se veía. */}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        {/* En una cuenta de puesto el nombre es el del
                            titular de HOY: el historial dice quién la tuvo
                            antes. Lo ve también el admin, que solo lee. */}
                        <span className="flex items-center gap-1 font-medium">
                          {usuario.nombre}
                          {esCuentaDePuesto(usuario.rol) && (
                            <IconAction
                              icono={History}
                              etiqueta="Titulares anteriores"
                              onClick={() => setViendoTitulares(usuario)}
                            />
                          )}
                        </span>
                        {usuario.cargo && (
                          <span
                            className="max-w-80 truncate text-xs text-muted-foreground"
                            title={usuario.cargo}
                          >
                            {usuario.cargo}
                          </span>
                        )}
                      </div>
                    </TableCell>
                    {/* Unidad y almacén, UN renglón cada uno, recortados con el
                        nombre completo al pasar el mouse (2026-12-10, pedido
                        del usuario): partir renglón hacía filas de 4 líneas y
                        la tabla se volvía un scroll interminable. */}
                    <TableCell className="max-w-72">
                      {usuario.unidad || describirAlmacen(usuario) ? (
                        <div className="flex flex-col gap-0.5 text-sm">
                          {usuario.unidad && (
                            <span
                              className="flex min-w-0 items-center gap-1"
                              title={`${usuario.unidad.nombre} (${usuario.unidad.sigla})`}
                            >
                              <Building2 className="size-3.5 shrink-0 text-muted-foreground" />
                              <span className="truncate">
                                {usuario.unidad.nombre}
                              </span>
                            </span>
                          )}
                          {describirAlmacen(usuario) && (
                            <span
                              className="flex min-w-0 items-center gap-1 text-muted-foreground"
                              title={describirAlmacen(usuario) ?? undefined}
                            >
                              <Warehouse className="size-3.5 shrink-0" />
                              <span className="truncate">
                                {describirAlmacen(usuario)}
                              </span>
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {/* Switch en vez de badge + ícono en Acciones
                          (2026-12-08, pedido del usuario). Desactivar sigue
                          pidiendo confirmación; activar no (mismo criterio
                          que Unidades). Solo quien gestiona usuarios lo ve. */}
                      {puedeEscribir ? (
                        <label
                          className="inline-flex items-center gap-2 text-sm"
                          title={
                            esPropia && usuario.activo
                              ? "No podés desactivar tu propia cuenta"
                              : undefined
                          }
                        >
                          <Switch
                            checked={usuario.activo}
                            onCheckedChange={(prender) =>
                              prender
                                ? void handleActivar(usuario)
                                : setUsuarioADesactivar(usuario)
                            }
                            // Nadie puede desactivarse a si mismo: se quedaria
                            // sin sesion en el proximo refresh.
                            disabled={
                              (esPropia && usuario.activo) ||
                              (activar.isPending &&
                                activar.variables === usuario.id)
                            }
                            aria-label={
                              usuario.activo
                                ? `Desactivar a ${usuario.usuario}`
                                : `Activar a ${usuario.usuario}`
                            }
                          />
                          <span
                            className={
                              usuario.activo
                                ? "font-medium"
                                : "text-muted-foreground"
                            }
                          >
                            {usuario.activo ? "Activo" : "Inactivo"}
                          </span>
                        </label>
                      ) : (
                        <BadgeEstado tono={usuario.activo ? "ok" : "alto"}>
                          {usuario.activo ? "Activo" : "Inactivo"}
                        </BadgeEstado>
                      )}
                    </TableCell>
                    {puedeEscribir && (
                      <TableCell className="text-right">
                        {puedeEditar && (
                          <IconAction
                            icono={Pencil}
                            etiqueta="Editar"
                            onClick={() => abrirEdicion(usuario)}
                          />
                        )}
                        {/* La propia no: para eso está «Cambiar contraseña»
                            del menú. */}
                        {!esPropia && (
                          <IconAction
                            icono={KeyRound}
                            etiqueta="Restablecer contraseña"
                            onClick={() => setUsuarioARestablecer(usuario)}
                          />
                        )}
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
          entidad="usuarios"
        />
      )}

      <UsuarioFormDialog
        open={dialogoAbierto}
        onOpenChange={setDialogoAbierto}
        usuario={usuarioEnEdicion}
        onTitularCambiado={(actualizado) =>
          setCredenciales({ usuario: actualizado.usuario, motivo: "titular" })
        }
      />

      {credenciales && (
        <CredencialesDialog
          usuario={credenciales.usuario}
          motivo={credenciales.motivo}
          onClose={() => setCredenciales(null)}
        />
      )}

      {viendoTitulares && (
        <TitularesSheet
          usuario={viendoTitulares}
          onClose={() => setViendoTitulares(null)}
        />
      )}

      {viendoClaveInicial && (
        <ClaveInicialDialog onClose={() => setViendoClaveInicial(false)} />
      )}

      <AlertDialog
        open={usuarioARestablecer !== null}
        onOpenChange={(abierto) => !abierto && setUsuarioARestablecer(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              ¿Restablecer la contraseña de «{usuarioARestablecer?.nombre}»?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Su contraseña actual se borra y la cuenta vuelve a la contraseña
              inicial definida por el sistema.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={restablecer.isPending}>
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={(event) => {
                event.preventDefault()
                void confirmarRestablecer()
              }}
              disabled={restablecer.isPending}
            >
              Restablecer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={usuarioADesactivar !== null}
        onOpenChange={(abierto) => !abierto && setUsuarioADesactivar(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              ¿Desactivar a «{usuarioADesactivar?.nombre}»?
            </AlertDialogTitle>
            <AlertDialogDescription>
              No podrá iniciar sesión. La cuenta no se elimina y su historial de
              aprobaciones se conserva. Si tenía un rol único (aprobador,
              responsable o central), su cupo queda libre para otra persona.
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
