import { useEffect, useMemo } from "react"
import { useForm, useWatch } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { Loader2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { FieldGroup } from "@/components/ui/field"
import { CheckboxField } from "@/components/form/CheckboxField"
import { ComboboxField } from "@/components/form/ComboboxField"
import type { ComboboxOption } from "@/components/form/ComboboxField"
import { InputField } from "@/components/form/InputField"
import { SelectField } from "@/components/form/SelectField"
import {
  cambiosDeOrganigrama,
  NUEVO_GRUPO,
  padreIdToForm,
  padreIdToPayload,
  resolverGrupo,
  unidadSchema,
} from "@/features/unidades/unidades.schema"
import {
  useActualizarUnidad,
  useCrearUnidad,
  useGruposUnidades,
  useUnidadesParaSelector,
} from "@/features/unidades/useUnidades"
import { useUsuarios } from "@/features/usuarios/useUsuarios"

import type {
  UnidadFormValues,
  UnidadOriginal,
} from "@/features/unidades/unidades.schema"
import type { UnidadArbol } from "@/features/unidades/unidades.types"

interface UnidadFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** `null` = crear; con unidad = editar. */
  unidad: UnidadArbol | null
}

const VALORES_INICIALES: UnidadFormValues = {
  nombre: "",
  sigla: "",
  activo: true,
  padreId: "",
  unidadAprobadoraId: "",
  grupo: "",
  grupoNuevo: "",
  motivo: "",
}

export function UnidadFormDialog({
  open,
  onOpenChange,
  unidad,
}: UnidadFormDialogProps) {
  const esEdicion = unidad !== null
  const crear = useCrearUnidad()
  const actualizar = useActualizarUnidad()
  const guardando = crear.isPending || actualizar.isPending

  const { data: unidadesParaSelector = [], isLoading: cargandoUnidades } =
    useUnidadesParaSelector()
  const { data: grupos = [] } = useGruposUnidades()
  // Los aprobadores ACTIVOS: son lo que se elige en «Pedidos aprobados por».
  const { data: aprobadoresPagina, isLoading: cargandoAprobadores } =
    useUsuarios({ rol: "aprobador", activo: true, page: 1, pageSize: 100 })
  const aprobadores = useMemo(
    () => (aprobadoresPagina?.data ?? []).filter((a) => a.unidadId !== null),
    [aprobadoresPagina]
  )

  // Lo que tenía la unidad al abrir: contra eso se decide si el cambio es de
  // ORGANIGRAMA (nombre, sigla, «Depende de», baja) y pide motivo.
  const original = useMemo<UnidadOriginal | null>(
    () =>
      unidad
        ? {
            nombre: unidad.nombre,
            sigla: unidad.sigla,
            padreId: padreIdToForm(unidad.padreId),
            activo: unidad.activo,
          }
        : null,
    [unidad]
  )

  const { control, handleSubmit, reset, setValue } = useForm<UnidadFormValues>({
    resolver: zodResolver(unidadSchema(esEdicion, original)),
    defaultValues: VALORES_INICIALES,
  })

  const padreIdSeleccionado = useWatch({ control, name: "padreId" })
  const grupoSeleccionado = useWatch({ control, name: "grupo" })
  const esRaiz = padreIdSeleccionado === ""
  const [nombreActual, siglaActual, activoActual] = useWatch({
    control,
    name: ["nombre", "sigla", "activo"],
  })
  const cambios = cambiosDeOrganigrama(
    {
      nombre: nombreActual ?? "",
      sigla: siglaActual ?? "",
      padreId: padreIdSeleccionado ?? "",
      activo: activoActual ?? true,
    },
    original
  )
  const pideMotivo = cambios.length > 0

  // Opciones del select de grupo: los existentes + "crear uno nuevo".
  const opcionesGrupo = [
    ...grupos.map((g) => ({ value: g, label: g })),
    { value: NUEVO_GRUPO, label: "➕ Nuevo grupo…" },
  ]

  // El dialogo se monta una sola vez: hay que recargar el formulario cada vez
  // que se abre, si no queda con los datos de la unidad editada anteriormente.
  useEffect(() => {
    if (!open) return
    reset(
      unidad
        ? {
            nombre: unidad.nombre,
            sigla: unidad.sigla,
            activo: unidad.activo,
            padreId: padreIdToForm(unidad.padreId),
            unidadAprobadoraId: padreIdToForm(unidad.unidadAprobadoraId),
            grupo: unidad.grupo ?? "",
            grupoNuevo: "",
            motivo: "",
          }
        : VALORES_INICIALES
    )
  }, [open, unidad, reset])

  // Pre-llenar la sigla con la del padre cuando se crea una nueva unidad.
  useEffect(() => {
    if (esEdicion) return // En edicion no se pre-llena.
    if (padreIdSeleccionado === "") return

    const padreIdNum = parseInt(padreIdSeleccionado, 10)
    const padre = unidadesParaSelector.find((u) => u.id === padreIdNum)
    if (padre) {
      // Pre-llenar con sigla del padre para que el usuario solo complete su parte.
      setValue("sigla", padre.sigla + "/")
    }
  }, [padreIdSeleccionado, esEdicion, unidadesParaSelector, setValue])

  // Opciones del selector de padre. Excluir la unidad actual y sus descendientes
  // para evitar ciclos (en edicion).
  const opcionesPadre = useMemo(() => {
    return [
      // Sin padre = unidad de primer nivel. Va como una opcion mas del
      // combobox (no hay `defaultOption` como en SelectField).
      { value: "", label: "Oficina Inicial (raiz)" },
      ...unidadesParaSelector
        .filter((u) => !esEdicion || u.id !== unidad?.id)
        .map((u) => ({
          value: String(u.id),
          label: `${u.nombreIndentado} (${u.sigla})`,
          // La sigla ya esta en el label, pero el nombre indentado trae guiones
          // de jerarquia: se repite para que la busqueda por sigla sea directa.
          busqueda: u.sigla,
        })),
    ]
  }, [unidadesParaSelector, esEdicion, unidad])

  // Quién aprueba sus pedidos: se elige al APROBADOR, pero lo que se guarda es
  // SU UNIDAD (2026-12-07, pedido del usuario). Así, si la cuenta cambia de
  // titular o se designa otro aprobador en esa unidad, la delegación sigue sola.
  // Solo aparecen unidades con aprobador activo, que por regla no delegan: no
  // hay cadenas (el backend lo valida igual).
  const unidadAprobadoraActual = useWatch({
    control,
    name: "unidadAprobadoraId",
  })
  const opcionesAprobadora = useMemo(() => {
    const opciones: ComboboxOption[] = aprobadores
      .filter((a) => a.unidadId !== unidad?.id)
      .map((a) => ({
        value: String(a.unidadId),
        prefijo: a.usuario,
        label: a.nombre,
        detalle: a.unidad
          ? `Aprobador de ${a.unidad.nombre} (${a.unidad.sigla})`
          : undefined,
        busqueda: `${a.usuario} ${a.unidad?.sigla ?? ""} ${a.unidad?.nombre ?? ""}`,
      }))
    // Una delegación ya guardada a una unidad que HOY no tiene aprobador activo
    // se sigue mostrando, para que el campo no aparezca vacío al editar.
    if (
      unidadAprobadoraActual !== "" &&
      !opciones.some((o) => o.value === unidadAprobadoraActual)
    ) {
      const u = unidadesParaSelector.find(
        (x) => String(x.id) === unidadAprobadoraActual
      )
      if (u) {
        opciones.unshift({
          value: String(u.id),
          label: `${u.nombre} (${u.sigla})`,
          detalle: "Sin aprobador activo: sus pedidos van a esperar",
          busqueda: u.sigla,
        })
      }
    }
    // «Sin delegar» se nombra con la persona: el aprobador PROPIO de la unidad
    // si lo tiene, o el aviso de que no hay ninguno (pedido del usuario: «Su
    // propio aprobador» no decía quién).
    const propio = aprobadores.find((a) => a.unidadId === unidad?.id)
    const sinDelegar: ComboboxOption = propio
      ? {
          value: "",
          prefijo: propio.usuario,
          label: propio.nombre,
          detalle: "Aprobador propio de esta unidad",
          busqueda: propio.usuario,
        }
      : {
          value: "",
          label: "Sin aprobador asignado",
          detalle: esEdicion
            ? "Sus pedidos esperan hasta que se cree un aprobador en esta unidad o elijas uno de la lista"
            : "Creá después un aprobador en esta unidad, o elegí uno de la lista",
        }
    return [sinDelegar, ...opciones]
  }, [
    aprobadores,
    unidadesParaSelector,
    unidad,
    unidadAprobadoraActual,
    esEdicion,
  ])

  /**
   * Al CREAR una unidad hija se propone el aprobador del padre: el suyo propio
   * o, si el padre a su vez delega, aquel en quien delega. Solo al elegir el
   * padre (no en un efecto), así no pisa lo que el usuario cambie después.
   */
  function proponerAprobadorDelPadre(padreId: string) {
    if (esEdicion) return
    const padre = unidadesParaSelector.find((u) => String(u.id) === padreId)
    const candidata = padre
      ? aprobadores.some((a) => a.unidadId === padre.id)
        ? padre.id
        : padre.unidadAprobadoraId
      : null
    const conAprobador =
      candidata !== null && aprobadores.some((a) => a.unidadId === candidata)
    setValue("unidadAprobadoraId", conAprobador ? String(candidata) : "")
  }

  async function onSubmit(values: UnidadFormValues) {
    try {
      const base = {
        nombre: values.nombre,
        sigla: values.sigla,
        activo: values.activo,
        padreId: padreIdToPayload(values.padreId),
        unidadAprobadoraId: padreIdToPayload(values.unidadAprobadoraId),
        // Vacío no viaja: el backend lo pide solo si el cambio es de organigrama.
        ...(values.motivo.trim() ? { motivo: values.motivo.trim() } : {}),
      }

      if (esEdicion) {
        // El grupo no se cambia en edición.
        await actualizar.mutateAsync({ id: unidad.id, ...base })
      } else {
        // Solo la raíz manda grupo; el hijo lo hereda del padre en el backend.
        await crear.mutateAsync(
          esRaiz ? { ...base, grupo: resolverGrupo(values) } : base
        )
      }
      onOpenChange(false)
    } catch {
      // El toast de error lo emite la mutacion; el dialogo se queda abierto
      // para que el usuario pueda corregir sin reescribir todo.
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>
            {esEdicion ? "Editar unidad" : "Nueva unidad"}
          </DialogTitle>
          <DialogDescription>
            Area administrativa de la institucion (ej. Unidad de Planificacion).
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)}>
          <FieldGroup>
            <ComboboxField
              name="padreId"
              label="Depende de"
              control={control}
              options={opcionesPadre}
              onSelectOption={(o) => proponerAprobadorDelPadre(o.value)}
              placeholder="Seleccionar unidad padre..."
              vacio="No hay unidades que coincidan."
              disabled={guardando || cargandoUnidades}
              required={false}
            />

            {/* Grupo: solo la raíz lo elige; el hijo lo hereda; en edición no cambia. */}
            {!esEdicion && esRaiz && (
              <>
                <SelectField
                  name="grupo"
                  label="Grupo"
                  control={control}
                  options={opcionesGrupo}
                  placeholder="Elegí un grupo"
                  disabled={guardando}
                  description="Categoría de la unidad. Las unidades hijas heredan este grupo."
                />
                {grupoSeleccionado === NUEVO_GRUPO && (
                  <InputField
                    name="grupoNuevo"
                    label="Nombre del grupo nuevo"
                    control={control}
                    placeholder="MOF"
                    disabled={guardando}
                    mayusculas
                  />
                )}
              </>
            )}

            {!esEdicion && !esRaiz && (
              <p className="text-sm text-muted-foreground">
                Hereda el grupo de su unidad padre.
              </p>
            )}

            {esEdicion && unidad?.grupo && (
              <p className="text-sm text-muted-foreground">
                Grupo:{" "}
                <span className="font-medium text-foreground">
                  {unidad.grupo}
                </span>{" "}
                (no se cambia al editar)
              </p>
            )}

            <InputField
              name="nombre"
              label="Nombre"
              control={control}
              placeholder="Unidad de Planificacion"
              disabled={guardando}
            />

            <InputField
              name="sigla"
              label="Sigla"
              control={control}
              placeholder="DAF/UP/"
              disabled={guardando}
              description={
                esEdicion
                  ? "La sigla es jerarquica: incluye las de sus ancestros."
                  : padreIdSeleccionado
                    ? "Completa la sigla despues de la barra del padre."
                    : "Sigla corta para identificar esta unidad."
              }
            />

            <ComboboxField
              name="unidadAprobadoraId"
              label="Pedidos aprobados por"
              control={control}
              options={opcionesAprobadora}
              placeholder="Sin aprobador asignado"
              vacio="No hay aprobadores que coincidan."
              disabled={guardando || cargandoUnidades || cargandoAprobadores}
              required={false}
              description={
                esEdicion
                  ? "Elegí otro aprobador si la unidad no va a tener uno propio (ej. Transparencia, de una sola persona): así nadie aprueba sus propios pedidos."
                  : "Al elegir «Depende de» se propone el aprobador de la unidad padre. Dejalo «Sin aprobador asignado» si la unidad va a tener uno propio."
              }
            />

            <CheckboxField
              name="activo"
              label="Activa"
              control={control}
              required={false}
              disabled={guardando}
              description="Las unidades inactivas no se pueden asignar a usuarios."
            />

            {/* Motivo: al crear es opcional; al editar aparece (y es
                obligatorio) recién cuando el cambio es de ORGANIGRAMA. Queda en
                la historia de la unidad. Los pedidos e ingresos ya emitidos
                conservan el nombre que tenían. */}
            {(!esEdicion || pideMotivo) && (
              <InputField
                name="motivo"
                label={esEdicion ? "Motivo del cambio" : "Motivo del alta"}
                control={control}
                placeholder="MOF 2027, RA Nº 12/2027"
                disabled={guardando}
                required={esEdicion}
                description={
                  esEdicion
                    ? `Cambia: ${cambios.join(", ")}. Queda en la historia de la unidad; los pedidos e ingresos anteriores conservan el nombre que tenían.`
                    : "Opcional. Queda en la historia de la unidad."
                }
              />
            )}

            <DialogFooter className="mt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={guardando}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={guardando || cargandoUnidades}>
                {guardando && <Loader2 className="size-4 animate-spin" />}
                {esEdicion ? "Guardar cambios" : "Crear unidad"}
              </Button>
            </DialogFooter>
          </FieldGroup>
        </form>
      </DialogContent>
    </Dialog>
  )
}
