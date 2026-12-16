import { useFieldArray, useFormState, useWatch } from "react-hook-form"
import { Plus, X } from "lucide-react"

import { Button } from "@/components/ui/button"
import { ComboboxField } from "@/components/form/ComboboxField"
import { MIEMBRO_COMISION_VACIO } from "@/features/ingresos/ingresos.schema"

import type { Control, Path } from "react-hook-form"
import type { IngresoFormValues } from "@/features/ingresos/ingresos.schema"

interface SolicitadorOpcion {
  id: number
  nombre: string
  usuario: string
}

interface ComisionRecepcionProps {
  control: Control<IngresoFormValues>
  solicitadores: SolicitadorOpcion[]
  /** El responsable ya elegido arriba: no puede repetirse acá. */
  responsableConformidadId: string
  disabled?: boolean
}

/**
 * Miembros ADICIONALES de la comisión de recepción (2026-12-15, Manual de
 * Administración de Almacenes 4.2): para cuando la verificación es prolongada
 * o técnica. El responsable de conformidad sigue siendo el único obligatorio
 * y el que firma — esto es un agregado opcional, vacío por defecto.
 *
 * Mismo patrón que `IngresoLineas`/`EgresoLineas` (`useFieldArray` con una
 * fila por miembro), pero más chico: acá alcanza un `ComboboxField` por fila
 * sobre la misma lista de solicitadores que ya usa el responsable, sin
 * búsqueda contra el servidor (es una lista corta).
 */
export function ComisionRecepcion({
  control,
  solicitadores,
  responsableConformidadId,
  disabled,
}: ComisionRecepcionProps) {
  const { fields, append, remove } = useFieldArray({
    control,
    name: "comision",
  })
  const miembros = useWatch({ control, name: "comision" }) ?? []

  // Error a nivel del arreglo (miembro repetido, o repite al responsable): no
  // lo pinta ningún campo puntual, se muestra acá (mismo patrón que `detalles`
  // en `IngresoLineas`).
  const { errors } = useFormState({ control, name: "comision" })
  const errorComision = errors.comision as
    | { message?: string; root?: { message?: string } }
    | undefined
  const mensajeError = errorComision?.root?.message ?? errorComision?.message

  /** Un solicitador no puede figurar dos veces ni repetir al responsable. */
  const opcionesPara = (indice: number) => {
    const enOtrasFilas = new Set(
      miembros
        .filter((_, i) => i !== indice)
        .map((m) => m?.usuarioId)
        .filter(Boolean)
    )
    return solicitadores
      .filter(
        (u) =>
          String(u.id) !== responsableConformidadId &&
          !enOtrasFilas.has(String(u.id))
      )
      .map((u) => ({
        value: String(u.id),
        label: u.nombre,
        busqueda: u.usuario,
      }))
  }

  return (
    <div className="flex flex-col gap-2">
      <span className="text-sm font-medium">
        Comisión de recepción (opcional)
      </span>
      <p className="text-xs text-muted-foreground">
        Sumá miembros cuando la verificación del bien sea prolongada o
        técnica (Manual de Administración de Almacenes, 4.2). El responsable
        de arriba sigue siendo quien firma.
      </p>

      {mensajeError && (
        <p className="text-sm text-destructive">{mensajeError}</p>
      )}

      {fields.map((campo, index) => (
        <div key={campo.id} className="flex items-end gap-2">
          <div className="flex-1">
            <ComboboxField
              name={`comision.${index}.usuarioId` as Path<IngresoFormValues>}
              label="Miembro"
              control={control}
              options={opcionesPara(index)}
              placeholder="Elegí un solicitador"
              vacio="Ningún solicitador coincide."
              disabled={disabled}
            />
          </div>
          {!disabled && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="mb-0.5 shrink-0 text-destructive hover:bg-destructive/10 hover:text-destructive"
              onClick={() => remove(index)}
              aria-label="Quitar miembro"
            >
              <X className="size-4" />
            </Button>
          )}
        </div>
      ))}

      {!disabled && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="w-fit border-dashed"
          onClick={() => append({ ...MIEMBRO_COMISION_VACIO })}
        >
          <Plus className="size-4" />
          Agregar miembro
        </Button>
      )}
    </div>
  )
}
