import { useEffect } from "react"
import { Controller, useForm, useWatch } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { KeyRound, Loader2 } from "lucide-react"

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
import { useAlmacenesActivos } from "@/features/almacenes/useAlmacenes"
import { useAuth } from "@/features/auth/hooks/useAuth"
import { ROLES, ROL_LABEL } from "@/features/auth/lib/auth.types"
import { useUnidadesActivas } from "@/features/unidades/useUnidades"
import { PersonaPorCiAviso } from "@/features/usuarios/PersonaPorCiAviso"
import { usuarioSchema } from "@/features/usuarios/usuarios.schema"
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
}

const VALORES_INICIALES: UsuarioFormValues = {
  nombre: "",
  ci: "",
  cargo: "",
  usuario: "",
  password: "",
  rol: "solicitador",
  activo: true,
  unidadId: "",
  almacenId: "",
  almacenesObservados: [],
}

/** Ayuda del campo Almacén según el rol (solo se muestra para los que lo llevan). */
const DESC_ALMACEN: Partial<Record<Rol, string>> = {
  solicitador: "Es el almacén destino fijo de sus egresos.",
  aprobador: "Almacén al que queda asociado el aprobador.",
  responsable_almacen: "Solo puede haber un responsable activo por almacén.",
}

export function UsuarioFormDialog({
  open,
  onOpenChange,
  usuario,
  onCreado,
}: UsuarioFormDialogProps) {
  const esEdicion = usuario !== null
  const crear = useCrearUsuario()
  const actualizar = useActualizarUsuario()
  const guardando = crear.isPending || actualizar.isPending

  const { user: actor } = useAuth()
  const { data: unidades = [] } = useUnidadesActivas()
  const { data: almacenes = [] } = useAlmacenesActivos()
  // Solo al crear: es la contraseña que hay que darle al usuario nuevo.
  const { data: claveInicial } = useClaveInicial(open && !esEdicion)

  // Solo el super_admin abre este diálogo (crear y editar son suyos desde el
  // 2026-10-29), así que ofrece todos los roles; la unicidad de admin y
  // super_admin la resuelve el backend.
  const opcionesRol = ROLES.map((rol) => ({
    value: rol,
    label: ROL_LABEL[rol],
  }))

  // Nadie puede desactivarse a si mismo: usado para bloquear el checkbox
  // Activo cuando el super_admin edita su propia cuenta.
  const editandoPropiaCuenta = usuario !== null && usuario.id === actor?.id
  // El rol del super_admin no se cambia (el backend lo rechaza): es único y el
  // único que gestiona usuarios, así que pasarlo a otro rol dejaría al sistema
  // sin nadie que pueda reponerlo.
  const rolFijo = usuario?.rol === "super_admin"

  const { control, handleSubmit, reset, setValue } = useForm<UsuarioFormValues>({
    resolver: zodResolver(usuarioSchema(esEdicion)),
    defaultValues: VALORES_INICIALES,
  })

  // Los campos de unidad/almacen/observados dependen del rol elegido.
  const rol = useWatch({ control, name: "rol" })
  const ci = useWatch({ control, name: "ci" })
  const nombre = useWatch({ control, name: "nombre" })

  useEffect(() => {
    if (!open) return
    reset(
      usuario
        ? {
            nombre: usuario.nombre,
            ci: usuario.persona.ci ?? "",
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
          }
        : VALORES_INICIALES
    )
  }, [open, usuario, reset])

  async function onSubmit(valores: UsuarioFormValues) {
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
    }

    try {
      if (esEdicion) {
        // Password vacio = no se cambia: no debe viajar en el PATCH.
        await actualizar.mutateAsync({
          id: usuario.id,
          ...payload,
          ...(valores.password ? { password: valores.password } : {}),
        })
        onOpenChange(false)
      } else {
        const creado = await crear.mutateAsync(payload)
        onOpenChange(false)
        onCreado?.(creado)
      }
    } catch {
      // El toast de error lo emite la mutacion (username en uso, rol unico ya
      // ocupado...); el dialogo se queda abierto para corregir.
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-4xl">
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
                }))}
                description={
                  rol === "aprobador"
                    ? "Solo puede haber un aprobador activo por unidad."
                    : undefined
                }
              />
            )}

            {/* Nombre y CI son de la PERSONA (2026-12-07): al editar se
                corrigen en todas sus cuentas. Cambiar de persona es otra
                cosa: «Cambiar titular». */}
            {esEdicion && (
              <p className="rounded-md border bg-muted/30 p-3 text-sm text-muted-foreground sm:col-span-2">
                Nombre y CI son de la persona: corregirlos rige en todas sus
                cuentas y en lo que ya firmó.
                {esCuentaDePuesto(usuario.rol) &&
                  " Si este puesto pasa a otra persona, no lo edites: usá «Cambiar titular» en la tabla, así lo firmado sigue a nombre de quien lo firmó."}
              </p>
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
              personaPropiaId={usuario?.personaId}
              modo={esEdicion ? "corregir" : "vincular"}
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
            {esEdicion ? (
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
                    <div className="flex max-h-48 flex-col gap-3 overflow-y-auto rounded-md border p-3">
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
                onClick={() => onOpenChange(false)}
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
