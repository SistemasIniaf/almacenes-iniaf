import { numeroDocumento, type RefAbreviatura } from "@/lib/formato"

import type { TonoPunto } from "@/components/data/tonos-estado"
import type { PaginationQuery } from "@/lib/types"

export type EstadoIngreso = "CONFIRMADO" | "ANULADO"

/**
 * Color del punto del badge (ver `BadgeEstado`). Vive acá y no en cada página
 * porque el listado y la ficha tienen que pintar igual el mismo estado.
 */
export const ESTADO_PUNTO: Record<EstadoIngreso, TonoPunto> = {
  CONFIRMADO: "ok",
  ANULADO: "alto",
}

interface RefNombre {
  id: number
  nombre: string
}

/** Personas del ingreso: el `cargo` va en los pies de firma del impreso. */
interface RefPersona extends RefNombre {
  cargo: string | null
}

/** Línea de un ingreso (lote). Los decimales llegan como string (Prisma Decimal). */
export interface IngresoDetalle {
  id: number
  itemId: number
  cantidad: string
  precioUnitario: string
  saldoCantidad: string
  observacion: string | null
  item: {
    id: number
    codigo: string
    descripcion: string
    unidadMedida: string
    /** Foto de catálogo (ruta relativa) o null: referencia visual en la línea. */
    imagenUrl: string | null
    /** Va como columna propia en la nota impresa. */
    partida: { id: number; codigo: string }
  }
}

/**
 * De dónde viene el material (2026-12-15, Manual de Administración de
 * Almacenes). Decide qué respaldos se piden: una donación o transferencia no
 * tiene proceso de compra, sino un acta de entrega y quién entrega.
 */
export type TipoIngreso = "COMPRA" | "REPOSICION" | "DONACION" | "TRANSFERENCIA"

export const TIPO_INGRESO_LABEL: Record<TipoIngreso, string> = {
  COMPRA: "Compra",
  REPOSICION: "Reposición de gastos",
  DONACION: "Donación",
  TRANSFERENCIA: "Transferencia",
}

/**
 * Compra y reposición de gastos (reembolso) llevan proveedor y factura; la
 * reposición no tiene proceso de compra, así que C31 y remisión son opcionales
 * y la factura es obligatoria. Donación y transferencia, en cambio, no tienen
 * proveedor: piden quién entrega.
 */
export function conProveedor(tipo: TipoIngreso | undefined) {
  return (tipo ?? "COMPRA") === "COMPRA" || tipo === "REPOSICION"
}

/** Rótulo del campo «quién entrega» según el tipo. */
export const ROTULO_ENTIDAD_ORIGEN: Record<
  "DONACION" | "TRANSFERENCIA",
  string
> = {
  DONACION: "Entidad donante",
  TRANSFERENCIA: "Entidad que transfiere",
}

/** Forma completa (GET /ingresos/:id). */
export interface Ingreso {
  id: number
  estado: EstadoIngreso
  numero: number | null
  gestion: number | null
  almacenId: number
  tipo: TipoIngreso
  /** Quién dona o transfiere; null en una compra. */
  entidadOrigen: string | null
  /**
   * Fecha con efecto contable: de ella salen la gestión (y con ella el
   * correlativo), la fecha del Kardex y el orden de consumo de los lotes. La
   * estampa el backend al registrar; solo `super_admin` puede corregirla.
   */
  fechaIngreso: string
  /** La del documento del proveedor. Se tipea a mano y NO gobierna nada. */
  fechaRemision: string | null
  notaRemision: string | null
  procesoC31: string | null
  certificacion: string | null
  informeConformidad: string | null
  fechaInformeConformidad: string | null
  numeroFactura: string | null
  observacion: string | null
  proveedorId: number | null
  fuenteFinanciamientoId: number | null
  responsableConformidadId: number | null
  unidadSolicitanteId: number | null
  registradoPorId: number
  anuladoPorId: number | null
  anuladoEn: string | null
  motivoAnulacion: string | null
  createdAt: string
  updatedAt: string
  almacen: RefNombre & RefAbreviatura
  proveedor: (RefNombre & { nit: string | null }) | null
  fuenteFinanciamiento: RefNombre | null
  responsableConformidad: RefPersona | null
  /**
   * Miembros ADICIONALES de la comisión de recepción (2026-12-15, Manual de
   * Administración de Almacenes 4.2), para cuando la verificación es
   * prolongada o técnica. Opcional: `responsableConformidad` sigue siendo el
   * único obligatorio.
   */
  comision: RefPersona[]
  unidadSolicitante: { id: number; nombre: string; sigla: string } | null
  registradoPor: RefPersona
  anuladoPor: RefNombre | null
  detalles: IngresoDetalle[]
}

/** Forma liviana del listado (GET /ingresos). */
export interface IngresoListItem {
  id: number
  estado: EstadoIngreso
  numero: number | null
  gestion: number | null
  almacenId: number
  tipo: TipoIngreso
  /** Quién dona o transfiere; null en una compra. */
  entidadOrigen: string | null
  /**
   * Fecha con efecto contable: de ella salen la gestión (y con ella el
   * correlativo), la fecha del Kardex y el orden de consumo de los lotes. La
   * estampa el backend al registrar; solo `super_admin` puede corregirla.
   */
  fechaIngreso: string
  /** La del documento del proveedor. Se tipea a mano y NO gobierna nada. */
  fechaRemision: string | null
  notaRemision: string | null
  procesoC31: string | null
  numeroFactura: string | null
  /** Es columna del listado: dice de qué fue la compra. */
  observacion: string | null
  /**
   * Suma de las líneas (cantidad × precio), ya calculada por el backend con dos
   * decimales. No es una columna de la tabla `ingresos`: el listado no trae los
   * detalles, así que el total no se puede derivar en el navegador.
   */
  total: string
  createdAt: string
  updatedAt: string
  almacen: RefNombre & RefAbreviatura
  proveedor: RefNombre | null
  fuenteFinanciamiento: RefNombre | null
  _count: { detalles: number }
}

export interface QueryIngresos extends PaginationQuery {
  estado?: EstadoIngreso
  gestion?: number
  almacenId?: number
  proveedorId?: number
  fuenteFinanciamientoId?: number
  /**
   * Rango sobre la FECHA DE INGRESO (`YYYY-MM-DD`), la de efecto contable —
   * no la de remisión. Ambos extremos son inclusivos.
   */
  desde?: string
  hasta?: string
}

/**
 * Fila del reporte imprimible (`GET /ingresos/reporte`): sin paginar y en orden
 * cronológico. Es más liviana que la del listado — solo lo que se imprime.
 */
export interface FilaReporteIngreso {
  id: number
  estado: EstadoIngreso
  numero: number | null
  gestion: number | null
  fechaIngreso: string
  observacion: string | null
  almacen: RefNombre & RefAbreviatura
  total: string
}

/** Una línea en el payload (número, no string). */
export interface DetallePayload {
  itemId: number
  cantidad: number
  precioUnitario: number
  observacion?: string
}

/**
 * Se manda el estado completo del formulario: los textos como string ("" limpia),
 * los ids como number|null (null limpia) y las fechas como ISO|null. El backend
 * normaliza y exige los respaldos obligatorios al registrar.
 */
export interface CreateIngresoPayload {
  /** Solo lo mandan super_admin/admin. */
  almacenId?: number
  tipo?: TipoIngreso
  entidadOrigen?: string
  fechaRemision?: string | null
  notaRemision?: string
  procesoC31?: string
  certificacion?: string
  informeConformidad?: string
  fechaInformeConformidad?: string | null
  numeroFactura?: string
  observacion?: string
  proveedorId?: number | null
  fuenteFinanciamientoId?: number | null
  responsableConformidadId?: number | null
  /** Miembros adicionales de la comisión de recepción. Ver `Ingreso.comision`. */
  comisionIds?: number[]
  unidadSolicitanteId?: number | null
  detalles?: DetallePayload[]
}

/**
 * Editar cambia la cabecera documental. NO lleva `detalles`, `almacenId`,
 * `fuenteFinanciamientoId` ni `fechaRemision`: esos tocan stock / valorización y
 * para corregirlos se anula el ingreso y se registra de nuevo (espeja el DTO).
 *
 * La excepción es `fechaIngreso`, que arrastra gestión, correlativo y Kardex y
 * por eso queda reservada al `super_admin`.
 */
export interface UpdateIngresoPayload {
  /** Corrección de la fecha con efecto contable. El backend la acepta SOLO de
   * `super_admin`; para el resto responde 403. */
  fechaIngreso?: string
  fechaRemision?: string
  notaRemision?: string
  procesoC31?: string
  certificacion?: string
  informeConformidad?: string
  fechaInformeConformidad?: string | null
  numeroFactura?: string
  observacion?: string
  entidadOrigen?: string
  proveedorId?: number | null
  responsableConformidadId?: number | null
  /** Reemplaza la lista entera: `[]` la vacía, `undefined` no la toca. */
  comisionIds?: number[]
  unidadSolicitanteId?: number | null
}

/**
 * Etiqueta impresa del número: `001-2026`. Se mantiene el nombre porque la usan
 * ~20 lugares; el formato vive en `lib/formato.ts`, con el de egresos.
 */
export const etiquetaNumero = numeroDocumento

export const ESTADO_LABEL: Record<EstadoIngreso, string> = {
  CONFIRMADO: "Confirmado",
  ANULADO: "Anulado",
}
