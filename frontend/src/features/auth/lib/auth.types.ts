import {
  BadgeCheck,
  Eye,
  ShieldCheck,
  Settings,
  Stamp,
  UserRound,
  Warehouse,
} from "lucide-react"

import type { LucideIcon } from "lucide-react"

/** Espejo del enum `Rol` del backend (generated/prisma/enums). */
export const ROLES = [
  "super_admin",
  "admin",
  "solicitador",
  "aprobador",
  "responsable_almacen",
  "autorizador_almacen",
  "observador_almacen",
] as const

export type Rol = (typeof ROLES)[number]

/** Etiquetas para mostrar el rol en la UI. */
export const ROL_LABEL: Record<Rol, string> = {
  super_admin: "Super administrador",
  admin: "Administrador",
  solicitador: "Solicitador",
  aprobador: "Aprobador",
  responsable_almacen: "Responsable de almacén",
  autorizador_almacen: "Autorizador de almacén",
  observador_almacen: "Observador de almacén",
}

/**
 * Ícono y qué hace cada rol, para el selector del formulario de usuarios
 * (2026-12-10): el ícono ubica el rol de un vistazo y la línea explica la
 * diferencia entre los que se parecen (aprobador / responsable / autorizador).
 */
export const ROL_ICONO: Record<Rol, LucideIcon> = {
  super_admin: ShieldCheck,
  admin: Settings,
  solicitador: UserRound,
  aprobador: BadgeCheck,
  responsable_almacen: Warehouse,
  autorizador_almacen: Stamp,
  observador_almacen: Eye,
}

export const ROL_DESCRIPCION: Record<Rol, string> = {
  super_admin: "Acceso total al sistema.",
  admin: "Todo, salvo usuarios y catálogos.",
  solicitador: "Pide material para su unidad.",
  aprobador: "Aprueba los pedidos de su unidad.",
  responsable_almacen: "Registra ingresos y entrega pedidos.",
  autorizador_almacen: "Autoriza pedidos antes de la entrega.",
  observador_almacen: "Solo consulta los almacenes asignados.",
}

/**
 * Color del badge de rol en los listados. La idea es que los roles escasos y
 * con poder (admins, central, responsable) salten a la vista, y que
 * `solicitador` —el rol mas numeroso por lejos— quede neutro para no convertir
 * la tabla en un semaforo. Se usan colores explicitos (no las variantes del
 * Badge) porque hacen falta 6 tonos distinguibles en claro y en oscuro.
 */
export const ROL_BADGE_CLASS: Record<Rol, string> = {
  super_admin:
    "border-violet-300 bg-violet-100 text-violet-800 dark:border-violet-900 dark:bg-violet-950 dark:text-violet-200",
  admin:
    "border-indigo-300 bg-indigo-100 text-indigo-800 dark:border-indigo-900 dark:bg-indigo-950 dark:text-indigo-200",
  solicitador: "border-border bg-muted text-muted-foreground",
  aprobador:
    "border-amber-300 bg-amber-100 text-amber-900 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-200",
  responsable_almacen:
    "border-sky-300 bg-sky-100 text-sky-800 dark:border-sky-900 dark:bg-sky-950 dark:text-sky-200",
  autorizador_almacen:
    "border-teal-300 bg-teal-100 text-teal-800 dark:border-teal-900 dark:bg-teal-950 dark:text-teal-200",
  observador_almacen:
    "border-dashed border-border bg-transparent text-muted-foreground",
}

/**
 * Perfil del usuario autenticado, tal como lo devuelven `POST /auth/login` y
 * `GET /auth/me` — los dos entregan la misma forma.
 *
 * Trae MÁS que el token: el nombre, el cargo y los nombres de unidad y almacén,
 * que el backend lee de la BD. Con eso, una pantalla puede mostrar de quién es
 * el documento antes de que el documento exista (el egreso hereda unidad y
 * almacén del solicitante).
 */
export interface AuthUser {
  id: number
  usuario: string
  nombre: string
  cargo: string | null
  rol: Rol
  unidadId: number | null
  almacenId: number | null
  unidad: { id: number; nombre: string; sigla: string } | null
  almacen: { id: number; nombre: string } | null
}

export interface LoginRequest {
  usuario: string
  password: string
}

export interface LoginResponse {
  accessToken: string
  refreshToken: string
  user: AuthUser
}
