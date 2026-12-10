import { Controller } from "react-hook-form"

import { aMayusculas } from "@/lib/mayusculas"
import { cn } from "@/lib/utils"
import { Textarea } from "@/components/ui/textarea"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"

import type { Control, FieldValues, Path } from "react-hook-form"

interface TextareaFieldProps<T extends FieldValues> {
  name: Path<T>
  control: Control<T>
  label: string
  placeholder?: string
  id?: string
  rows?: number
  className?: string
  maxLength?: number
  disabled?: boolean
  description?: string
  required?: boolean
  /**
   * Fuerza el valor a MAYÚSCULAS mientras se escribe, igual que `InputField`
   * (y por lo mismo: así figuran los datos en los documentos de la institución).
   * **Viene encendido.** Convierte el valor real del formulario, no solo lo que
   * se ve — un `text-transform` de CSS enviaría minúsculas al backend.
   */
  mayusculas?: boolean
}

export function TextareaField<T extends FieldValues>({
  name,
  control,
  label,
  placeholder,
  id,
  rows,
  className,
  maxLength,
  disabled = false,
  description,
  required = true,
  mayusculas = true,
}: TextareaFieldProps<T>) {
  const fieldId = id || `field-${name}`

  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => {
        return (
          <Field data-invalid={fieldState.invalid}>
            <FieldLabel htmlFor={fieldId}>
              {label}
              {required && <span className="ml-1 text-red-500">*</span>}
            </FieldLabel>
            <Textarea
              {...field}
              id={fieldId}
              rows={rows}
              aria-invalid={fieldState.invalid}
              // El ejemplo en el mismo formato que va a quedar el texto.
              placeholder={
                mayusculas ? placeholder?.toLocaleUpperCase() : placeholder
              }
              className={cn(className)}
              disabled={disabled}
              maxLength={maxLength}
              onChange={
                mayusculas
                  ? (evento) => field.onChange(aMayusculas(evento.target))
                  : field.onChange
              }
            />
            {description && (
              <p className="text-sm text-muted-foreground">{description}</p>
            )}
            {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
          </Field>
        )
      }}
    />
  )
}
