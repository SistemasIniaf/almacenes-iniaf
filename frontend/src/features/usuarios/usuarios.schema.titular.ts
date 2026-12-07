import { z } from "zod"

/** Espejo de `CambiarTitularDto`. El cargo se exige según el rol (ver abajo). */
export function cambiarTitularSchema(exigeCargo: boolean) {
  return z
    .object({
      ci: z
        .string()
        .trim()
        .min(1, "El CI es requerido")
        .max(20, "El CI no puede superar 20 caracteres"),
      nombre: z.string().trim().min(1, "El nombre es requerido"),
      cargo: z.string().trim(),
      motivo: z
        .string()
        .trim()
        .max(300, "El motivo no puede superar 300 caracteres"),
    })
    .superRefine((v, ctx) => {
      if (exigeCargo && !v.cargo) {
        ctx.addIssue({
          code: "custom",
          path: ["cargo"],
          message: "El cargo es requerido",
        })
      }
    })
}

export type CambiarTitularValues = z.infer<
  ReturnType<typeof cambiarTitularSchema>
>
