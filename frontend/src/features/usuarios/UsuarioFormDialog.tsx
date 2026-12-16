import { useEffect, useState } from "react"
import { Controller, useForm, useWatch } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { useQuery } from "@tanstack/react-query"
import {
  CornerDownRight,
  KeyRound,
  Loader2,
  PencilLine,
  SquareArrowOutUpRight,
  TriangleAlert,
  UserRoundPlus,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { CheckboxField } from "@/components/form/CheckboxField"
import { ComboboxField } from "@/components/form/ComboboxField"
import { InputField } from "@/components/form/InputField"
import { InputPasswordField } from "@/components/form/InputPasswordField"
import { SelectField } from "@/components/form/SelectField"
import { TextareaField } from "@/components/form/TextareaField"
import { useAlmacenesActivos } from "@/features/almacenes/useAlmacenes"
import { useAuth } from "@/features/auth/hooks/useAuth"
import {
  ROLES,
  ROL_DESCRIPCION,
  ROL_ICONO,
  ROL_LABEL,
} from "@/features/auth/lib/auth.types"
import { listarConteos } from "@/features/conteos-fisicos/conteos.api"
import { etiquetaNumero as etiquetaConteo } from "@/features/conteos-fisicos/conteos.types"
import { useUnidadesParaSelector } from "@/features/unidades/useUnidades"
import { PersonaPorCiAviso } from "@/features/usuarios/PersonaPorCiAviso"
import {
  APROBADOR_DE_UNIDAD,
  usuarioSchema,
} from "@/features/usuarios/usuarios.schema"
import {
  esCuentaDePuesto,
  permiteObservados,
  requiereAlmacen,
  requiereCargo,
  requiereUnidad,
} from "@/features/usuarios/usuarios.types"
import {
  useActualizarUsuario,
  useClaveInicial,
  useCrearUsuario,
  useUsuarios,
} from "@/features/usuarios/useUsuarios"

import type { Rol } from "@/features/auth/lib/auth.types"
import type { UsuarioFormValues } from "@/features/usuarios/usuarios.schema"
import type {
  CreateUsuarioPayload,
  Usuario,
} from "@/features/usuarios/usuarios.types"

interface UsuarioFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** `null` = crear; con usuario = editar. */
  usuario: Usuario | null
  /** Tras crear: la página ofrece copiar los datos de acceso. */
  onCreado?: (usuario: Usuario) => void
  /** Tras pasar el puesto a otra persona: la página ofrece copiar sus datos de acceso. */
  onTitularCambiado?: (usuario: Usuario) => void
}

const VALORES_INICIALES: UsuarioFormValues = {
  nombre: "",
  ci: "",
  motivo: "",
  conteoFisicoEntregaId: "",
  supervisadoPor: "",
  cargo: "",
  usuario: "",
  password: "",
  rol: "solicitador",
  activo: true,
  unidadId: "",
  almacenId: "",
  almacenesObservados: [],
  aprobadorId: APROBADOR_DE_UNIDAD,
}

/** El CI como lo compara el backend: sin espacios de más y en mayúsculas. */
function normalizarCi(ci: string) {
  return ci.trim().replace(/s+/g, " ").toUpperCase()
}

/** Ayuda del campo Almacén según el rol (solo se muestra para los que lo llevan). */
const DESC_ALMACEN: Partial<Record<Rol, string>> = {
  solicitador: "Es el almacén destino fijo de sus egresos.",
  aprobador: "Almacén al que queda asociado el aprobador.",
  responsable_almacen: "Solo puede haber un responsable activo por almacén.",
  autorizador_almacen:
    "Autoriza los pedidos de este almacén. Solo uno activo por almacén.",
}

export function UsuarioFormDialog({
  open,
  onOpenChange,
  usuario,
  onCreado,
  onTitularCambiado,
}: UsuarioFormDialogProps) {
  const esEdicion = usuario !== null
  const crear = useCrearUsuario()
  const actualizar = useActualizarUsuario()
  const guardando = crear.isPending || actualizar.isPending

  const { user: actor } = useAuth()
  // En árbol (2026-12-10): la misma flecha y sangría que «Depende de» en Unidades.
  const { data: unidades = [] } = useUnidadesParaSelector()
  const { data: almacenes = [] } = useAlmacenesActivos()
  // Para «Sus pedidos los aprueba»: son uno por unidad, entran en una página.
  const { data: aprobadoresPagina } = useUsuarios({
    rol: "aprobador",
    activo: true,
    page: 1,
    pageSize: 100,
  })
  const aprobadores = aprobadoresPagina?.data ?? []
  // Solo al crear: es la contraseña que hay que darle al usuario nuevo.
  const { data: claveInicial } = useClaveInicial(open && !esEdicion)

  // Solo el super_admin abre este diálogo (crear y editar son suyos desde el
  // 2026-10-29), así que ofrece todos los roles; la unicidad de admin y
  // super_admin la resuelve el backend.
  const opcionesRol = ROLES.map((rol) => ({
    value: rol,
    label: ROL_LABEL[rol],
    icono: ROL_ICONO[rol],
    descripcion: ROL_DESCRIPCION[rol],
  }))

  // Nadie puede desactivarse a si mismo: usado para bloquear el checkbox
  // Activo cuando el super_admin edita su propia cuenta.
  const editandoPropiaCuenta = usuario !== null && usuario.id === actor?.id
  // El rol del super_admin no se cambia (el backend lo rechaza): es único y el
  // único que gestiona usuarios, así que pasarlo a otro rol dejaría al sistema
  // sin nadie que pueda reponerlo.
  const rolFijo = usuario?.rol === "super_admin"

  // Cuenta de PUESTO: el selector «Titular» dice si nombre y CI CORRIGEN a la
  // misma persona o son de la que PASA a ocupar el puesto (2026-12-08, en vez
  // del diálogo aparte «Cambiar titular»). Editar a ciegas pisaba al titular
  // sin dejar historial.
  const esPuesto = usuario !== null && esCuentaDePuesto(usuario.rol)
  const [nuevoTitularId, setNuevoTitularId] = useState<number | null>(null)
  const nuevoTitular = usuario !== null && nuevoTitularId === usuario.id

  function cerrar(abierto: boolean) {
    if (!abierto) setNuevoTitularId(null)
    onOpenChange(abierto)
  }

  function elegirTitular(nuevo: boolean) {
    if (!usuario || nuevo === nuevoTitular) return
    setNuevoTitularId(nuevo ? usuario.id : null)
    // Nueva persona arranca en blanco; volver a «Mismo titular» repone sus datos.
    setValue("nombre", nuevo ? "" : usuario.nombre)
    setValue("ci", nuevo ? "" : (usuario.persona.ci ?? ""))
    setValue("motivo", "")
    setValue("conteoFisicoEntregaId", "")
    setValue("supervisadoPor", "")
  }

  const { control, handleSubmit, reset, setValue, setError } =
    useForm<UsuarioFormValues>({
      resolver: zodResolver(usuarioSchema(esEdicion)),
      defaultValues: VALORES_INICIALES,
    })

  // Los campos de unidad/almacen/observados dependen del rol elegido.
  const rol = useWatch({ control, name: "rol" })
  const ci = useWatch({ control, name: "ci" })

  // Inventario de entrega del cargo (2026-12-15, Manual 5.7): solo aplica al
  // cambiar de titular de un `responsable_almacen` — es el único rol de
  // puesto con almacén, y por lo tanto con un Conteo Físico contra el cual
  // verificar la entrega. Informativo: no bloquea el cambio si no se completa.
  const requiereInventarioEntrega =
    nuevoTitular && rol === "responsable_almacen"
  const almacenEntrega = usuario?.almacenId ?? null
  const { data: conteosEntrega } = useQuery({
    queryKey: ["conteos-fisicos", "entrega", almacenEntrega],
    queryFn: () =>
      listarConteos({ almacenId: almacenEntrega as number, pageSize: 50 }),
    enabled: requiereInventarioEntrega && almacenEntrega != null,
  })
  const opcionesConteoEntrega = (conteosEntrega?.data ?? []).map((c) => ({
    value: String(c.id),
    label: etiquetaConteo(c),
    descripcion: `${new Date(c.fecha).toLocaleDateString("es-BO")} · ${c.observacion}`,
  }))
  const nombre = useWatch({ control, name: "nombre" })
  const unidadId = useWatch({ control, name: "unidadId" })
  const aprobadorIdElegido = useWatch({ control, name: "aprobadorId" })

  // «Sus pedidos los aprueba» (2026-12-08, solo solicitador). Por defecto el
  // aprobador de su unidad (o el de la unidad en la que delega). Hay que elegir
  // otro si ese es la MISMA persona (Pedro, titular de aprob.upgi, pide en
  // UPGI) o si la unidad no tiene aprobador. El backend aplica la misma regla.
  const unidadElegida = unidades.find((u) => String(u.id) === unidadId)
  const aprobadorUnidad = unidadElegida
    ? aprobadores.find(
        (a) =>
          a.unidadId === (unidadElegida.unidadAprobadoraId ?? unidadElegida.id)
      )
    : undefined
  const esLaMismaPersona = (a: Usuario) =>
    usuario
      ? a.personaId === usuario.personaId
      : ci.trim() !== "" &&
        normalizarCi(a.persona.ci ?? "") === normalizarCi(ci)
  const conflictoUnidad =
    aprobadorUnidad !== undefined && esLaMismaPersona(aprobadorUnidad)
  const llevaAprobador = rol === "solicitador" && unidadElegida !== undefined
  const debeElegirAprobador =
    llevaAprobador && (!aprobadorUnidad || conflictoUnidad)
  // El aviso rojo es solo mientras el campo sigue sin resolver: si ya hay un
  // aprobador distinto elegido en el combo, dejó de aplicar. Antes se mostraba
  // SIEMPRE que `debeElegirAprobador` era true, sin mirar la selección actual,
  // así que seguía en pantalla aunque ya se hubiera elegido a otro aprobador.
  const aprobadorSinResolver =
    debeElegirAprobador &&
    (!aprobadorIdElegido || aprobadorIdElegido === APROBADOR_DE_UNIDAD)
  const opcionesAprobador = [
    ...(aprobadorUnidad && !conflictoUnidad
      ? [
          {
            value: APROBADOR_DE_UNIDAD,
            // El usuario va primero, alineado con los demás; que es el de su
            // unidad lo dice la etiqueta resaltada del final.
            label: aprobadorUnidad.usuario,
            descripcion: `${aprobadorUnidad.nombre}${aprobadorUnidad.unidad ? ` · ${aprobadorUnidad.unidad.sigla}` : ""}`,
            sufijo: "El de su unidad",
          },
        ]
      : []),
    ...aprobadores
      .filter((a) => a.id !== aprobadorUnidad?.id && !esLaMismaPersona(a))
      .map((a) => ({
        value: String(a.id),
        label: a.usuario,
        descripcion: `${a.nombre}${a.unidad ? ` · ${a.unidad.sigla}` : ""}`,
      })),
  ]

  useEffect(() => {
    if (!open) return
    reset(
      usuario
        ? {
            nombre: usuario.nombre,
            ci: usuario.persona.ci ?? "",
            motivo: "",
            conteoFisicoEntregaId: "",
            supervisadoPor: "",
            cargo: usuario.cargo ?? "",
            usuario: usuario.usuario,
            password: "",
            rol: usuario.rol,
            activo: usuario.activo,
            unidadId: usuario.unidadId ? String(usuario.unidadId) : "",
            almacenId: usuario.almacenId ? String(usuario.almacenId) : "",
            almacenesObservados: usuario.almacenesObservados.map(
              (observado) => observado.almacen.id
            ),
            aprobadorId: usuario.aprobadorId
              ? String(usuario.aprobadorId)
              : APROBADOR_DE_UNIDAD,
          }
        : VALORES_INICIALES
    )
  }, [open, usuario, reset])

  async function onSubmit(valores: UsuarioFormValues) {
    const aprobadorElegido =
      valores.aprobadorId && valores.aprobadorId !== APROBADOR_DE_UNIDAD
        ? Number(valores.aprobadorId)
        : null
    if (debeElegirAprobador && aprobadorElegido === null) {
      setError("aprobadorId", {
        message: "Elegí quién aprueba los pedidos de esta cuenta",
      })
      return
    }

    // El payload se arma SEGUN EL ROL: el backend rechaza con 400 si llega una
    // unidad/almacen para un rol que no los lleva, y el formulario puede tener
    // valores viejos de un rol elegido antes.
    const payload: CreateUsuarioPayload = {
      nombre: valores.nombre,
      ci: valores.ci,
      cargo: valores.cargo || null,
      usuario: valores.usuario,
      rol: valores.rol,
      activo: valores.activo,
      unidadId: requiereUnidad(valores.rol) ? Number(valores.unidadId) : null,
      almacenId: requiereAlmacen(valores.rol)
        ? Number(valores.almacenId)
        : null,
      almacenesObservados: permiteObservados(valores.rol)
        ? valores.almacenesObservados
        : [],
      aprobadorId: valores.rol === "solicitador" ? aprobadorElegido : null,
    }

    try {
      if (esEdicion) {
        // Password vacio = no se cambia: no debe viajar en el PATCH.
        const actualizado = await actualizar.mutateAsync({
          id: usuario.id,
          ...payload,
          ...(nuevoTitular
            ? {
                nuevoTitular: true,
                motivoTitular: valores.motivo || null,
                ...(requiereInventarioEntrega
                  ? {
                      ...(valores.conteoFisicoEntregaId
                        ? {
                            conteoFisicoEntregaId: Number(
                              valores.conteoFisicoEntregaId
                            ),
                          }
                        : {}),
                      supervisadoPor: valores.supervisadoPor || null,
                    }
                  : {}),
              }
            : {
                ...(valores.password ? { password: valores.password } : {}),
                ...(esPuesto ? { corregirPersona: true } : {}),
              }),
        })
        cerrar(false)
        if (nuevoTitular) onTitularCambiado?.(actualizado)
      } else {
        const creado = await crear.mutateAsync(payload)
        cerrar(false)
        onCreado?.(creado)
      }
    } catch {
      // El toast de error lo emite la mutacion (username en uso, rol unico ya
      // ocupado...); el dialogo se queda abierto para corregir.
    }
  }

  return (
    <Dialog open={open} onOpenChange={cerrar}>
      <DialogContent
        className="max-h-[90svh] overflow-y-auto sm:max-w-4xl"
        cerrableConClickAfuera={false}
      >
        <DialogHeader>
          <DialogTitle>
            {esEdicion ? "Editar usuario" : "Nuevo usuario"}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)}>
          {/* Dos columnas en pantallas medianas; los bloques anchos (lista de
              observados, activo y footer) ocupan el ancho completo. */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* Rol ⅓ y almacén ⅔ (pedido del usuario): el rol es una palabra,
                los nombres de almacén son largos. */}
            <div className="grid grid-cols-1 items-start gap-4 sm:col-span-2 sm:grid-cols-3">
              <SelectField
                name="rol"
                label="Rol"
                control={control}
                options={opcionesRol}
                placeholder="Seleccioná un rol"
                disabled={guardando || rolFijo}
                description={
                  rolFijo
                    ? "El rol del super administrador no se puede cambiar."
                    : undefined
                }
              />

              {requiereAlmacen(rol) && (
                <ComboboxField
                  name="almacenId"
                  label="Almacén"
                  control={control}
                  placeholder="Seleccioná un almacén"
                  vacio="No se encontró ningún almacén."
                  disabled={guardando}
                  options={almacenes.map((almacen) => ({
                    value: String(almacen.id),
                    label: almacen.nombre,
                  }))}
                  description={DESC_ALMACEN[rol]}
                  className="sm:col-span-2"
                />
              )}
            </div>

            {requiereUnidad(rol) && (
              <ComboboxField
                name="unidadId"
                label="Unidad"
                control={control}
                placeholder="Seleccioná una unidad"
                vacio="No se encontró ninguna unidad."
                disabled={guardando}
                className="sm:col-span-2"
                options={unidades.map((unidad) => ({
                  value: String(unidad.id),
                  label: unidad.nombre,
                  descripcion: unidad.sigla,
                  nivel: unidad.nivel,
                }))}
                footer={
                  <span className="flex items-center gap-1.5">
                    <CornerDownRight aria-hidden className="size-3.5" />
                    La flecha indica que la unidad depende de la que está
                    arriba.
                  </span>
                }
                description={
                  rol === "aprobador"
                    ? "Solo puede haber un aprobador activo por unidad."
                    : undefined
                }
              />
            )}

            {llevaAprobador && (
              <div className="flex flex-col gap-2 sm:col-span-2">
                <ComboboxField
                  name="aprobadorId"
                  label="Sus pedidos los aprueba"
                  control={control}
                  placeholder="Elegí quién aprueba sus pedidos"
                  vacio="No hay otro aprobador activo."
                  disabled={guardando}
                  options={opcionesAprobador}
                  description={
                    debeElegirAprobador
                      ? undefined
                      : "Normalmente el aprobador de su unidad. Elegí otro solo si corresponde."
                  }
                />
                {aprobadorSinResolver && (
                  <p className="flex items-start gap-2 rounded-md border border-amber-500/40 bg-amber-500/10 p-3 text-sm">
                    <TriangleAlert className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400" />
                    <span>
                      {conflictoUnidad && aprobadorUnidad ? (
                        <>
                          Es la misma persona que{" "}
                          <span className="font-mono font-medium">
                            {aprobadorUnidad.usuario}
                          </span>
                          , el aprobador de su unidad, y nadie aprueba sus
                          propios pedidos. Elegí quién los aprueba.
                        </>
                      ) : (
                        <>
                          Su unidad no tiene aprobador activo. Elegí quién
                          aprueba sus pedidos.
                        </>
                      )}
                    </span>
                  </p>
                )}
              </div>
            )}

            {/* Nombre y CI son de la PERSONA (2026-12-07): al editar se
                corrigen en todas sus cuentas. Cambiar de persona es otra
                cosa: «Cambiar titular». */}
            {esPuesto ? (
              <div className="flex flex-col gap-3 rounded-md border bg-muted/30 p-3 text-sm sm:col-span-2">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="font-medium">Titular</span>
                  {/* Dos botones pegados: se elige uno u otro. */}
                  <div className="inline-flex rounded-md border bg-background p-0.5">
                    <Button
                      type="button"
                      size="sm"
                      variant={nuevoTitular ? "ghost" : "default"}
                      onClick={() => elegirTitular(false)}
                      disabled={guardando}
                    >
                      <PencilLine className="size-4" />
                      Mismo titular
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant={nuevoTitular ? "default" : "ghost"}
                      onClick={() => elegirTitular(true)}
                      disabled={guardando}
                    >
                      <UserRoundPlus className="size-4" />
                      Nueva persona
                    </Button>
                  </div>
                </div>
                {nuevoTitular ? (
                  <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
                    <li>
                      Sale{" "}
                      <span className="font-medium text-foreground">
                        {usuario.nombre}
                      </span>
                      {usuario.persona.ci ? ` (CI ${usuario.persona.ci})` : ""}:
                      lo que firmó queda a su nombre y en el historial.
                    </li>
                    <li>
                      Los pedidos que esperan en esta cuenta pasan a la persona
                      nueva.
                    </li>
                    <li>
                      La contraseña vuelve a la inicial y se cierran las
                      sesiones abiertas.
                    </li>
                  </ul>
                ) : (
                  <p className="text-muted-foreground">
                    Corregís los datos de{" "}
                    <span className="font-medium text-foreground">
                      {usuario.nombre}
                    </span>
                    : rige en todas sus cuentas y en lo que ya firmó. Si el
                    puesto pasó a otra persona, elegí «Nueva persona».
                  </p>
                )}
              </div>
            ) : (
              esEdicion && (
                <p className="rounded-md border bg-muted/30 p-3 text-sm text-muted-foreground sm:col-span-2">
                  Nombre y CI son de la persona: corregirlos rige en todas sus
                  cuentas y en lo que ya firmó.
                </p>
              )
            )}

            {/* Nombre ¾ y CI ¼ en la misma fila (pedido del usuario). */}
            <div className="grid grid-cols-1 items-start gap-4 sm:col-span-2 sm:grid-cols-4">
              <InputField
                name="nombre"
                label="Nombre completo"
                control={control}
                disabled={guardando}
                mayusculas
                className="sm:col-span-3"
              />

              <InputField
                name="ci"
                label="CI"
                control={control}
                placeholder="4567890 LP"
                autoComplete="off"
                disabled={guardando}
              />
            </div>

            <PersonaPorCiAviso
              ci={ci}
              nombre={nombre}
              personaPropiaId={nuevoTitular ? undefined : usuario?.personaId}
              modo={esEdicion && !nuevoTitular ? "corregir" : "vincular"}
              onUsarNombre={(registrado) =>
                setValue("nombre", registrado, { shouldValidate: true })
              }
            />

            <InputField
              name="cargo"
              label="Cargo"
              control={control}
              disabled={guardando}
              required={requiereCargo(rol)}
              mayusculas
              className="sm:col-span-2"
            />

            {nuevoTitular && (
              <TextareaField
                name="motivo"
                label="Motivo del cambio"
                control={control}
                required={false}
                rows={2}
                maxLength={300}
                placeholder="Ej.: rotación de personal, renuncia, designación…"
                disabled={guardando}
                className="sm:col-span-2"
              />
            )}

            {/* Inventario de entrega del cargo (Manual de Administración de
                Almacenes 5.7): solo responsable_almacen. Informativo — no
                bloquea el cambio si no se completa. */}
            {requiereInventarioEntrega && (
              <div className="flex flex-col gap-3 rounded-md border bg-muted/30 p-3 text-sm sm:col-span-2">
                <p className="text-muted-foreground">
                  El manual pide entregar el almacén bajo inventario físico,
                  supervisado por el Jefe de Unidad Administrativa. Opcional:
                  no bloquea el cambio de titular.
                </p>
                <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2">
                  <ComboboxField
                    name="conteoFisicoEntregaId"
                    label="Conteo físico de entrega"
                    control={control}
                    required={false}
                    options={opcionesConteoEntrega}
                    placeholder="Elegí un conteo físico"
                    vacio="Este almacén todavía no tiene conteos físicos."
                    disabled={guardando}
                  />
                  <InputField
                    name="supervisadoPor"
                    label="Supervisado por"
                    control={control}
                    required={false}
                    placeholder="Jefe de Unidad Administrativa"
                    disabled={guardando}
                  />
                </div>
                <a
                  href={`/conteos-fisicos/nuevo?almacenId=${almacenEntrega ?? ""}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex w-fit items-center gap-1 text-xs text-primary hover:underline"
                >
                  <SquareArrowOutUpRight className="size-3" />
                  Registrar el conteo físico de entrega
                </a>
              </div>
            )}

            {/* SIN mayúsculas automáticas: es un identificador técnico, no un
                dato de documento. El login lo compara exacto, así que crearlo en
                mayúsculas dejaría cuentas que no coinciden con las existentes
                (`pedro.ferrano`) y con lo que la gente tipea al entrar. */}
            <InputField
              name="usuario"
              label="Usuario"
              control={control}
              placeholder="jperez"
              autoComplete="off"
              disabled={guardando}
              mayusculas={false}
            />

            {/* Al crear NO se elige contraseña (2026-10-29): toda cuenta nace
                con la inicial genérica, que se muestra para dársela al usuario.
                Cambiarla después es opcional (decisión del usuario). Al editar
                (solo super_admin) se puede poner una. */}
            {nuevoTitular ? (
              <div className="flex items-start gap-2 self-end rounded-md border bg-muted/30 p-3 text-sm">
                <KeyRound className="mt-0.5 size-4 shrink-0 text-primary" />
                <p>
                  La persona nueva entra con la contraseña inicial. Al guardar
                  te muestro los datos de acceso para pasárselos.
                </p>
              </div>
            ) : esEdicion ? (
              <InputPasswordField
                name="password"
                label="Contraseña"
                control={control}
                required={false}
                disabled={guardando}
                autoComplete="new-password"
                description="Dejala vacía para no cambiarla."
              />
            ) : (
              <div className="flex items-start gap-2 self-end rounded-md border bg-muted/30 p-3 text-sm">
                <KeyRound className="mt-0.5 size-4 shrink-0 text-primary" />
                <p>
                  Entra con la contraseña inicial{" "}
                  <span className="rounded bg-muted px-1.5 py-0.5 font-mono font-medium">
                    {claveInicial?.claveInicial ?? "…"}
                  </span>{" "}
                  Después puede cambiarla desde su menú, si quiere.
                </p>
              </div>
            )}

            {permiteObservados(rol) && (
              <Controller
                name="almacenesObservados"
                control={control}
                render={({ field, fieldState }) => (
                  <Field
                    data-invalid={fieldState.invalid}
                    className="gap-2 sm:col-span-2"
                  >
                    <FieldLabel>
                      Almacenes que observa
                      <span className="text-red-500">*</span>
                    </FieldLabel>
                    <p className="mb-2 text-sm text-muted-foreground">
                      Este rol solo consulta (auditoría): elegí qué almacenes
                      puede ver.
                    </p>
                    <div className="relative scrollbar-fino flex max-h-48 flex-col gap-3 overflow-y-auto rounded-md border p-3">
                      {almacenes.map((almacen) => {
                        const marcado = field.value.includes(almacen.id)
                        return (
                          <label
                            key={almacen.id}
                            className="flex items-center gap-3 text-sm"
                          >
                            <Checkbox
                              checked={marcado}
                              disabled={guardando}
                              onCheckedChange={(checked) =>
                                field.onChange(
                                  checked === true
                                    ? [...field.value, almacen.id]
                                    : field.value.filter(
                                        (id) => id !== almacen.id
                                      )
                                )
                              }
                            />
                            {almacen.nombre}
                          </label>
                        )
                      })}
                    </div>
                    {fieldState.invalid && (
                      <FieldError errors={[fieldState.error]} />
                    )}
                  </Field>
                )}
              />
            )}

            <CheckboxField
              name="activo"
              label="Activo"
              control={control}
              required={false}
              // Nadie puede desactivarse a si mismo: el backend lo rechaza
              // igual, esto solo evita ofrecer un campo que va a fallar.
              disabled={guardando || editandoPropiaCuenta}
              description={
                editandoPropiaCuenta
                  ? "No podés desactivar tu propia cuenta."
                  : "Un usuario inactivo no puede iniciar sesión y libera su cupo de rol único."
              }
              className="sm:col-span-2"
            />

            <DialogFooter className="mt-2 sm:col-span-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => cerrar(false)}
                disabled={guardando}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={guardando}>
                {guardando && <Loader2 className="size-4 animate-spin" />}
                {esEdicion ? "Guardar cambios" : "Crear usuario"}
              </Button>
            </DialogFooter>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
