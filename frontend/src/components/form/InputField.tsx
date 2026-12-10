import { Controller } from "react-hook-form"

import { Input } from "@/components/ui/input"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { aMayusculas } from "@/lib/mayusculas"
import { cn } from "@/lib/utils"

import type { LucideIcon } from "lucide-react"
import type { Control, FieldValues, Path } from "react-hook-form"

interface InputFieldProps<T extends FieldValues> {
  name: Path<T>
  control: Control<T>
  label: string
  placeholder?: string
  id?: string
  type?: string
  autoComplete?: string
  disabled?: boolean
  readOnly?: boolean
  description?: string
  required?: boolean
  /**
   * Fuerza el valor a MAYÚSCULAS mientras se escribe. Convierte el valor REAL
   * del formulario, no solo lo que se ve: el `text-transform` de CSS es puro
   * maquillaje y enviaría minúsculas al backend.
   *
   * **Viene encendido** para `type="text"` (2026-08-07, pedido del usuario): así
   * figuran los datos en los documentos oficiales de la institución y la carga
   * queda uniforme sin depender de quién tipea. Se apaga sola en cualquier otro
   * `type` (password, email, tel…), donde cambiar el valor sería un error.
   *
   * Pasala en `false` cuando el valor NO es un dato de documento sino un
   * identificador técnico. Hoy el único caso es el **nombre de usuario**, que el
   * backend compara exacto (`findUnique`): forzarlo rompería todos los accesos.
   */
  mayusculas?: boolean
  /**
   * Rótulo a la IZQUIERDA del campo en vez de arriba: la fila mide lo que el
   * input (36 px) y no rótulo + input (64). Para líneas densas donde la altura
   * importa — la Observación de cada línea del ingreso. El error y la
   * descripción quedan debajo del input, alineados con él.
   */
  rotuloAlCostado?: boolean
  /**
   * Ícono DENTRO del campo, a la izquierda (2026-11-18, pedido del usuario para
   * el login). Es decorativo: el rótulo sigue siendo el que nombra el campo.
   */
  icono?: LucideIcon
  /** Clases extra para el contenedor (ej. `sm:col-span-2` en formularios en grid). */
  className?: string
}

export function InputField<T extends FieldValues>({
  name,
  control,
  label,
  placeholder,
  id,
  type = "text",
  autoComplete = "off",
  disabled = false,
  readOnly = false,
  description,
  required = true,
  mayusculas,
  rotuloAlCostado = false,
  icono: Icono,
  className,
}: InputFieldProps<T>) {
  const fieldId = id || `field-${name}`
  // Solo el texto libre. Atarlo al `type` y no a un simple `?? true` evita que
  // un campo nuevo con otro tipo lo herede sin que nadie lo haya decidido.
  const enMayusculas = mayusculas ?? type === "text"

  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <Field
          data-invalid={fieldState.invalid}
          className={cn(
            "gap-2",
            // Grilla de dos columnas: rótulo a su ancho, input con el resto.
            // `grid` pisa el `flex` del Field (twMerge), y lo que va debajo
            // del input se corre a la segunda columna.
            rotuloAlCostado &&
              "grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-1",
            className
          )}
        >
          <FieldLabel htmlFor={fieldId}>
            {label}
            {required && <span className="text-red-500">*</span>}
          </FieldLabel>
          <div className="relative">
            {Icono && (
              <Icono
                aria-hidden
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
              />
            )}
            <Input
              {...field}
              id={fieldId}
              type={type}
              aria-invalid={fieldState.invalid}
              // El ejemplo en el mismo formato que va a quedar el texto.
              placeholder={
                enMayusculas ? placeholder?.toLocaleUpperCase() : placeholder
              }
              autoComplete={autoComplete}
              disabled={disabled}
              readOnly={readOnly}
              value={field.value ?? ""}
              onChange={
                enMayusculas
                  ? (evento) => field.onChange(aMayusculas(evento.target))
                  : field.onChange
              }
              className={cn(Icono && "pl-9")}
            />
          </div>
          {description && (
            <p
              className={cn(
                "text-sm text-muted-foreground",
                rotuloAlCostado && "col-start-2"
              )}
            >
              {description}
            </p>
          )}
          {fieldState.invalid && (
            <FieldError
              errors={[fieldState.error]}
              className={cn(rotuloAlCostado && "col-start-2")}
            />
          )}
        </Field>
      )}
    />
  )
}
