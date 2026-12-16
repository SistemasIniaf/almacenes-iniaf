import type { Rol } from "@/features/auth/lib/auth.types"
import type { PaginationQuery } from "@/lib/types"

/** Forma que devuelve el backend (`usuarioSelect`): nunca incluye el password. */
export interface Usuario {
  id: number
  nombre: string
  cargo: string | null
  usuario: string
  rol: Rol
  activo: boolean
  /**
   * Todavía tiene una contraseña que le DIERON (la inicial, o una puesta por el
   * super_admin): todavía no eligió la suya. Solo informa — cambiarla no es
   * obligatorio.
   */
  conClaveInicial: boolean
  /**
   * La PERSONA titular de la cuenta (2026-12-07). Una persona puede tener dos
   * cuentas (la suya de solicitador y la del puesto que ocupa). `ci` es null
   * solo en cuentas creadas antes de que existiera: se completa al editar.
   */
  personaId: number
  persona: { id: number; ci: string | null }
  unidadId: number | null
  almacenId: number | null
  unidad: { id: number; nombre: string; sigla: string } | null
  almacen: { id: number; nombre: string } | null
  /** Solo para observador_almacen; el backend lo anida bajo `almacen`. */
  almacenesObservados: { almacen: { id: number; nombre: string } }[]
  /**
   * «Sus pedidos los aprueba» (solo solicitadores, 2026-12-08). null = el
   * aprobador de su unidad; con valor, la cuenta aprobador elegida.
   */
  aprobadorId: number | null
  aprobador: {
    id: number
    nombre: string
    usuario: string
    activo: boolean
  } | null
  createdAt: string
  updatedAt: string
}

export interface QueryUsuarios extends PaginationQuery {
  rol?: Rol
  activo?: boolean
  unidadId?: number
  almacenId?: number
}

export interface CreateUsuarioPayload {
  nombre: string
  /** CI de la persona: si ya existe, la cuenta se liga a ella. */
  ci: string
  cargo?: string | null
  usuario: string
  // Sin contraseña: la cuenta nace con la inicial (ver `ClaveInicial`).
  rol: Rol
  activo?: boolean
  unidadId?: number | null
  almacenId?: number | null
  almacenesObservados?: number[]
  /** Solo solicitadores: null = el aprobador de su unidad. */
  aprobadorId?: number | null
}

/**
 * En update todo es opcional; `password` solo viaja si se quiere cambiar (solo
 * super_admin).
 */
export type UpdateUsuarioPayload = Partial<CreateUsuarioPayload> & {
  password?: string
  /** Cuenta de puesto: el cambio de nombre/CI es una corrección, no otra persona. */
  corregirPersona?: boolean
  /** «Nueva persona»: nombre y CI son de quien pasa a ocupar el puesto. */
  nuevoTitular?: boolean
  motivoTitular?: string | null
  /**
   * Inventario de entrega del cargo (2026-12-15, Manual de Administración de
   * Almacenes 5.7). Solo rige con `nuevoTitular` y en `responsable_almacen`:
   * informativo, no bloquea el cambio de titular si no se completa.
   */
  conteoFisicoEntregaId?: number
  supervisadoPor?: string | null
}

/**
 * Contraseña con la que nace toda cuenta nueva (`GET /usuarios/clave-inicial`).
 * Viaja en claro a propósito: quien crea la cuenta se la tiene que dar al
 * usuario, y ya la conocen todos los que crean cuentas.
 */
export interface ClaveInicial {
  claveInicial: string
  updatedAt: string
  actualizadoPor: { id: number; nombre: string } | null
}

// ---------------------------------------------------------------------------
// Cuentas de puesto y titulares (2026-12-07)
// ---------------------------------------------------------------------------

/**
 * Cuentas de PUESTO: la cuenta es el puesto (`resp.nacional`, `aprob.upgi`,
 * el admin) y por ella pasan distintas personas, con historial. Espejo de
 * ROLES_DE_PUESTO del backend. Las de solicitador y observador son personales.
 */
export const ROLES_DE_PUESTO: Rol[] = [
  "responsable_almacen",
  "autorizador_almacen",
  "aprobador",
  "admin",
  "super_admin",
]

export function esCuentaDePuesto(rol: Rol): boolean {
  return ROLES_DE_PUESTO.includes(rol)
}

/** Quien firma: la forma con la que la API devuelve a un firmante. */
export interface Firmante {
  id: number
  nombre: string
  cargo: string | null
  usuario: string
}

/** Un periodo de una persona en una cuenta (`GET /usuarios/:id/titulares`). */
export interface Titular {
  id: number
  cargo: string | null
  desde: string
  /** `null` = es el titular vigente. */
  hasta: string | null
  motivo: string | null
  persona: { id: number; nombre: string; ci: string | null }
  /** Quien hizo el cambio (null en el primero de las cuentas viejas). */
  asignadoPor: Firmante | null
  /**
   * Inventario de entrega del cargo (2026-12-15, Manual de Administración de
   * Almacenes 5.7): solo se completa en `responsable_almacen`. Informativo.
   */
  supervisadoPor: string | null
  conteoFisicoEntrega: { id: number; numero: number; gestion: number } | null
}

/** Lo que se sabe de un CI ya registrado (`GET /usuarios/personas/por-ci`). */
export interface PersonaPorCi {
  id: number
  nombre: string
  ci: string
  cuentas: { id: number; usuario: string; rol: Rol; activo: boolean }[]
}

// ---------------------------------------------------------------------------
// Reglas de campos por rol — espejo de ROLES_CON_UNIDAD / ROLES_CON_ALMACEN
// del backend (usuarios.service.ts). Si cambian alla, cambiar aca.
// ---------------------------------------------------------------------------

// Los tres roles del circuito de egresos (solicitador → aprobador →
// responsable_almacen) llevan unidad Y almacén. La unicidad es otra cosa: el
// aprobador es único por unidad y el responsable, único por almacén.
export const ROLES_CON_UNIDAD: Rol[] = [
  "solicitador",
  "aprobador",
  "responsable_almacen",
  "autorizador_almacen",
]

export const ROLES_CON_ALMACEN: Rol[] = [
  "solicitador",
  "aprobador",
  "responsable_almacen",
  "autorizador_almacen",
]

/** Roles sin cargo obligatorio — espejo de ROLES_SIN_CARGO del service. */
export const ROLES_SIN_CARGO: Rol[] = ["super_admin", "admin"]

export function requiereCargo(rol: Rol): boolean {
  return !ROLES_SIN_CARGO.includes(rol)
}

export function requiereUnidad(rol: Rol): boolean {
  return ROLES_CON_UNIDAD.includes(rol)
}

export function requiereAlmacen(rol: Rol): boolean {
  return ROLES_CON_ALMACEN.includes(rol)
}

/** Solo observador_almacen lleva la lista de almacenes observados (m2m). */
export function permiteObservados(rol: Rol): boolean {
  return rol === "observador_almacen"
}

/** Roles que solo puede haber uno ACTIVO por unidad o por almacén. */
export function esRolUnico(rol: Rol): boolean {
  return (
    rol === "aprobador" ||
    rol === "responsable_almacen" ||
    rol === "autorizador_almacen"
  )
}
