import { z } from "zod"

import { ROLES } from "@/features/auth/lib/auth.types"
import {
  permiteObservados,
  requiereAlmacen,
  requiereCargo,
  requiereUnidad,
} from "@/features/usuarios/usuarios.types"

/**
 * Espejo de `CreateUsuarioDto`/`UpdateUsuarioDto` MAS las reglas por rol que el
 * backend valida en el service (`resolverCamposPorRol`), porque dependen del
 * valor de `rol` y class-validator no las expresa.
 *
 * `unidadId` y `almacenId` se manejan como string ("" = sin seleccion) porque es
 * lo que entrega el `<Select>`; la conversion a number ocurre al armar el payload.
 */
const base = z.object({
  nombre: z.string().trim().min(1, "El nombre es requerido"),
  // CI de la persona: es lo que reconoce que dos cuentas son de la misma
  // persona. Obligatorio, también al editar una cuenta vieja que no lo tenía.
  ci: z
    .string()
    .trim()
    .min(1, "El CI es requerido")
    .max(20, "El CI no puede superar 20 caracteres"),
  /** Solo con «Nueva persona»: por qué cambia el titular. */
  motivo: z
    .string()
    .trim()
    .max(300, "El motivo no puede superar 300 caracteres"),
  /**
   * Inventario de entrega del cargo (2026-12-15, Manual de Administración de
   * Almacenes 5.7): solo con «Nueva persona» y solo en `responsable_almacen`.
   * Informativo — no se valida acá, el backend lo ignora en los demás roles.
   */
  conteoFisicoEntregaId: z.string(),
  supervisadoPor: z
    .string()
    .trim()
    .max(200, "No puede superar 200 caracteres"),
  cargo: z.string().trim(),
  usuario: z
    .string()
    .trim()
    .min(3, "El usuario debe tener al menos 3 caracteres"),
  password: z.string(),
  rol: z.enum(ROLES, { message: "El rol es requerido" }),
  activo: z.boolean(),
  unidadId: z.string(),
  almacenId: z.string(),
  almacenesObservados: z.array(z.number()),
  /**
   * «Sus pedidos los aprueba» (solo solicitador): id de la cuenta aprobador,
   * o `APROBADOR_DE_UNIDAD` = el de su unidad. Cuándo es obligatorio elegir
   * otro depende de datos que el schema no tiene: lo valida el formulario.
   */
  aprobadorId: z.string(),
})

/** Valor de «Sus pedidos los aprueba» que significa «el de su unidad». */
export const APROBADOR_DE_UNIDAD = "unidad"

export type UsuarioFormValues = z.infer<typeof base>

/**
 * El schema depende de si se esta creando o editando, por eso es una funcion.
 * Al crear NO hay contraseña (la cuenta nace con la inicial generica); al
 * editar es opcional: vacia = no cambiar.
 */
export function usuarioSchema(esEdicion: boolean) {
  return base.superRefine((valores, ctx) => {
    if (esEdicion && valores.password.length > 0) {
      if (valores.password.length < 6) {
        ctx.addIssue({
          code: "custom",
          path: ["password"],
          message: "La contraseña debe tener al menos 6 caracteres",
        })
      }
    }

    // El cargo es obligatorio salvo para los roles administrativos, que no
    // ocupan un puesto en el organigrama.
    if (requiereCargo(valores.rol) && !valores.cargo) {
      ctx.addIssue({
        code: "custom",
        path: ["cargo"],
        message: "El cargo es requerido",
      })
    }

    if (requiereUnidad(valores.rol) && !valores.unidadId) {
      ctx.addIssue({
        code: "custom",
        path: ["unidadId"],
        message: "Este rol requiere una unidad",
      })
    }

    if (requiereAlmacen(valores.rol) && !valores.almacenId) {
      ctx.addIssue({
        code: "custom",
        path: ["almacenId"],
        message: "Este rol requiere un almacén",
      })
    }

    if (
      permiteObservados(valores.rol) &&
      valores.almacenesObservados.length === 0
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["almacenesObservados"],
        message: "Seleccioná al menos un almacén a observar",
      })
    }
  })
}
