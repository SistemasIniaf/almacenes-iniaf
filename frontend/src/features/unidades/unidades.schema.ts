import { z } from "zod"

/**
 * Refleja `CreateUnidadDto` / `UpdateUnidadDto` del backend (max 150 y 20).
 * Si cambian los `@MaxLength` alla, actualizar aca.
 *
 * Nota: `padreId` se maneja como string en el formulario (para el SelectField)
 * y se convierte a number | null al armar el payload.
 */
const base = z.object({
  nombre: z
    .string()
    .trim()
    .min(1, "El nombre es requerido")
    .max(150, "El nombre no puede superar los 150 caracteres"),
  sigla: z
    .string()
    .trim()
    .min(1, "La sigla es requerida")
    .max(20, "La sigla no puede superar los 20 caracteres"),
  activo: z.boolean(),
  /** "" = raiz (Oficina Inicial); string numerico = id del padre. */
  padreId: z.string(),
  /** "" = su propio aprobador; string numerico = id de la unidad que aprueba. */
  unidadAprobadoraId: z.string(),
  /** Por qué cambia (queda en la historia). Ver `cambiosDeOrganigrama`. */
  motivo: z
    .string()
    .trim()
    .max(300, "El motivo no puede superar los 300 caracteres"),
})

export type UnidadFormValues = z.infer<typeof base>

/** Lo que la unidad tenía al abrir el formulario de edición. */
export interface UnidadOriginal {
  nombre: string
  sigla: string
  padreId: string
  activo: boolean
}

/**
 * Qué cambios de ORGANIGRAMA trae el formulario respecto de la unidad
 * original: nombre, sigla, «Depende de» o la baja. Son los que exigen motivo
 * (espejo de `UnidadesService.update`); cambiar quién aprueba o reactivar no.
 */
export function cambiosDeOrganigrama(
  valores: Pick<UnidadFormValues, "nombre" | "sigla" | "padreId" | "activo">,
  original: UnidadOriginal | null
): string[] {
  if (!original) return []
  const cambios: string[] = []
  if (valores.nombre.trim() !== original.nombre) cambios.push("nombre")
  if (valores.sigla.trim() !== original.sigla) cambios.push("sigla")
  if (valores.padreId !== original.padreId) cambios.push("depende de")
  if (original.activo && !valores.activo) cambios.push("baja")
  return cambios
}

export function unidadSchema(original: UnidadOriginal | null = null) {
  return base.superRefine((valores, ctx) => {
    if (
      cambiosDeOrganigrama(valores, original).length > 0 &&
      !valores.motivo.trim()
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["motivo"],
        message: "Indicá el motivo del cambio (ej. «MOF 2027, RA Nº …»)",
      })
    }
  })
}

/** Convierte el padreId de string a number | null para el payload del backend. */
export function padreIdToPayload(padreId: string): number | null {
  return padreId === "" ? null : parseInt(padreId, 10)
}

/** Convierte el padreId de number | null a string para el formulario. */
export function padreIdToForm(padreId: number | null): string {
  return padreId === null ? "" : String(padreId)
}
