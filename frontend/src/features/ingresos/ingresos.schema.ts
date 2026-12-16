import { z } from "zod"

import { conProveedor } from "@/features/ingresos/ingresos.types"

import { conDecimalesMinimos, decimalesEscritos } from "@/lib/formato"

import type {
  CreateIngresoPayload,
  Ingreso,
  UpdateIngresoPayload,
} from "@/features/ingresos/ingresos.types"

/**
 * El ingreso se registra definitivo (ya no hay borrador). La cabecera va sin
 * `.min()` porque la validación "dura" de respaldos la hace el backend, que lista
 * lo que falta como toast (un solo lugar, no duplicado acá). Lo que sí se valida
 * en el front son las LÍNEAS: si agregás una, tiene ítem, cantidad > 0 y precio ≥ 0.
 *
 * Los ids (proveedor, fuente, etc.) se manejan como string ("" = sin selección)
 * porque es lo que entregan Select/Combobox; las fechas son `Date` (DatePicker).
 */
const lineaSchema = z.object({
  itemId: z.string().min(1, "Elegí un ítem"),
  cantidad: z
    .string()
    .refine(
      (v) => v.trim() !== "" && Number(v) > 0,
      "La cantidad debe ser mayor a 0"
    )
    // Mismo límite que el backend (IngresoDetalleDto): la columna es Decimal(12,2).
    .refine((v) => decimalesEscritos(v) <= 2, "Máximo 2 decimales"),
  precioUnitario: z
    .string()
    .refine(
      (v) => v.trim() !== "" && Number(v) >= 0,
      "Ingresá un precio válido (0 o más)"
    )
    .refine((v) => decimalesEscritos(v) <= 5, "Máximo 5 decimales"),
  // Nota libre opcional (ej. "COLOR NEGRO"); en el reporte va junto al ítem.
  observacion: z.string().trim().max(200, "Máximo 200 caracteres"),
})

/** Línea vacía al agregar un ítem. Un solo lugar: la usan el form y el botón. */
export const LINEA_VACIA: z.infer<typeof lineaSchema> = {
  itemId: "",
  cantidad: "",
  precioUnitario: "",
  observacion: "",
}

/**
 * Miembro ADICIONAL de la comisión de recepción (2026-12-15, Manual de
 * Administración de Almacenes 4.2): un `useFieldArray` de un solo campo cada
 * uno, igual patrón que las líneas de ítems/lotes. Es opcional —
 * `responsableConformidadId` sigue siendo el único exigido.
 */
const miembroComisionSchema = z.object({
  usuarioId: z.string().min(1, "Elegí un miembro"),
})

/** Fila vacía al agregar un miembro. */
export const MIEMBRO_COMISION_VACIO: z.infer<typeof miembroComisionSchema> = {
  usuarioId: "",
}

export const ingresoSchema = z
  .object({
    // El almacén siempre está resuelto (el responsable usa el suyo, el admin lo
    // elige); igual se exige para que el admin no lo deje vacío.
    almacenId: z.string().min(1, "Elegí el almacén"),
    // Compra / donación / transferencia (2026-12-15): decide qué respaldos se
    // exigen (ver el superRefine). Se elige al registrar y después queda fijo.
    tipo: z.enum(["COMPRA", "REPOSICION", "DONACION", "TRANSFERENCIA"]),
    // Quién dona o transfiere. Solo se pide si no es una compra.
    entidadOrigen: z.string().trim().max(200),
    // Las fechas se validan abajo con superRefine (el DatePicker arranca en
    // `undefined` y `z.date()` sin optional rompería el tipo del valor inicial).
    //
    // `fechaIngreso` NO se pide al crear: la estampa el backend con el momento
    // del registro. Está acá porque el super_admin puede corregirla al editar;
    // para todos los demás el campo es de solo lectura y no viaja en el PATCH.
    fechaIngreso: z.date().optional(),
    fechaRemision: z.date().optional(),
    // Los respaldos de una COMPRA: obligatorios solo en ese tipo (superRefine).
    notaRemision: z.string().trim().max(100),
    procesoC31: z.string().trim().max(100),
    certificacion: z.string().trim().max(150),
    informeConformidad: z
      .string()
      .trim()
      .min(1, "Ingresá el informe/acta de conformidad")
      .max(200),
    fechaInformeConformidad: z.date().optional(),
    // Opcionales, igual que en el backend: hay material que entra sin factura
    // (donaciones, transferencias) — ver docs/decisiones-ingresos.md, punto 4.
    numeroFactura: z.string().trim().max(50),
    // Obligatoria (2026-10-30): dice de qué fue la compra en el listado y el reporte.
    observacion: z.string().trim().min(1, "Ingresá el concepto").max(500),
    proveedorId: z.string(),
    fuenteFinanciamientoId: z
      .string()
      .min(1, "Elegí una fuente de financiamiento"),
    responsableConformidadId: z
      .string()
      .min(1, "Elegí el responsable / comisión de recepción"),
    // Miembros ADICIONALES de la comisión (opcional). Ver `miembroComisionSchema`.
    comision: z.array(miembroComisionSchema).max(10, "Máximo 10 miembros"),
    unidadSolicitanteId: z.string().min(1, "Elegí la unidad solicitante"),
    detalles: z.array(lineaSchema).min(1, "Agregá al menos un ítem"),
  })
  .superRefine((v, ctx) => {
    const falta = (path: keyof typeof v, message: string) =>
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: [path], message })
    if (v.tipo === "REPOSICION") {
      if (!v.numeroFactura) falta("numeroFactura", "Ingresá el Nº de factura")
      if (!v.certificacion) falta("certificacion", "Ingresá la certificación")
      if (!v.proveedorId) falta("proveedorId", "Elegí un proveedor")
    } else if (v.tipo === "COMPRA") {
      if (!v.fechaRemision) falta("fechaRemision", "Elegí la fecha de remisión")
      if (!v.notaRemision) falta("notaRemision", "Ingresá la nota de remisión")
      if (!v.procesoC31) falta("procesoC31", "Ingresá el proceso Nº / C31")
      if (!v.certificacion) falta("certificacion", "Ingresá la certificación")
      if (!v.proveedorId) falta("proveedorId", "Elegí un proveedor")
    } else if (!v.entidadOrigen) {
      falta(
        "entidadOrigen",
        v.tipo === "DONACION"
          ? "Ingresá quién dona"
          : "Ingresá la entidad que transfiere"
      )
    }
    if (!v.fechaInformeConformidad) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["fechaInformeConformidad"],
        message: "Elegí la fecha del informe/acta",
      })
    }
    const idsComision = v.comision.map((m) => m.usuarioId).filter(Boolean)
    if (new Set(idsComision).size !== idsComision.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["comision"],
        message: "Hay un miembro repetido en la comisión",
      })
    }
    if (
      v.responsableConformidadId &&
      idsComision.includes(v.responsableConformidadId)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["comision"],
        message: "El responsable no puede figurar también en la comisión",
      })
    }
  })

export type IngresoFormValues = z.infer<typeof ingresoSchema>

export const VALORES_INICIALES: IngresoFormValues = {
  almacenId: "",
  tipo: "COMPRA",
  entidadOrigen: "",
  fechaIngreso: undefined,
  fechaRemision: undefined,
  notaRemision: "",
  procesoC31: "",
  certificacion: "",
  informeConformidad: "",
  fechaInformeConformidad: undefined,
  numeroFactura: "",
  observacion: "",
  proveedorId: "",
  fuenteFinanciamientoId: "",
  responsableConformidadId: "",
  comision: [],
  unidadSolicitanteId: "",
  detalles: [],
}

/** Fecha del DatePicker (local) a ISO de solo día, o null si no hay. */
function aIso(fecha: Date | undefined): string | null {
  if (!fecha) return null
  const y = fecha.getFullYear()
  const m = String(fecha.getMonth() + 1).padStart(2, "0")
  const d = String(fecha.getDate()).padStart(2, "0")
  return `${y}-${m}-${d}`
}

const idOnull = (s: string): number | null => (s === "" ? null : Number(s))

/** Convierte el formulario al payload de la API (manda el estado completo). */
export function aPayload(
  v: IngresoFormValues,
  opciones: { incluirAlmacen: boolean }
): CreateIngresoPayload {
  return {
    ...(opciones.incluirAlmacen && v.almacenId
      ? { almacenId: Number(v.almacenId) }
      : {}),
    tipo: v.tipo,
    // Lo que no corresponde al tipo no viaja: si el usuario empezó como compra
    // y cambió a donación, el proveedor elegido no se guarda.
    ...(conProveedor(v.tipo) ? {} : { entidadOrigen: v.entidadOrigen }),
    fechaRemision: aIso(v.fechaRemision),
    notaRemision: v.notaRemision,
    procesoC31: v.procesoC31,
    certificacion: v.certificacion,
    informeConformidad: v.informeConformidad,
    fechaInformeConformidad: aIso(v.fechaInformeConformidad),
    numeroFactura: v.numeroFactura,
    observacion: v.observacion,
    proveedorId: conProveedor(v.tipo) ? idOnull(v.proveedorId) : null,
    fuenteFinanciamientoId: idOnull(v.fuenteFinanciamientoId),
    responsableConformidadId: idOnull(v.responsableConformidadId),
    comisionIds: v.comision.map((m) => Number(m.usuarioId)),
    unidadSolicitanteId: idOnull(v.unidadSolicitanteId),
    detalles: v.detalles.map((d) => ({
      itemId: Number(d.itemId),
      cantidad: Number(d.cantidad),
      precioUnitario: Number(d.precioUnitario),
      observacion: d.observacion,
    })),
  }
}

/**
 * Payload de EDICIÓN: la cabecera documental. No manda líneas, almacén ni
 * fuente — esos no se editan (se anula y se re-registra). La fecha de remisión SÍ
 * viaja: es solo la del documento del proveedor y no toca stock ni correlativo.
 *
 * `fechaIngreso` solo viaja si `incluirFecha` (super_admin): el backend responde
 * 403 si la manda cualquier otro rol, así que mandarla siempre rompería la
 * edición normal del responsable de almacén.
 */
export function aPayloadEdicion(
  v: IngresoFormValues,
  opciones?: { incluirFecha?: boolean }
): UpdateIngresoPayload {
  return {
    ...(opciones?.incluirFecha && v.fechaIngreso
      ? { fechaIngreso: aIso(v.fechaIngreso) as string }
      : {}),
    // Solo si tiene valor: vacía borraría un respaldo obligatorio.
    ...(v.fechaRemision
      ? { fechaRemision: aIso(v.fechaRemision) as string }
      : {}),
    notaRemision: v.notaRemision,
    procesoC31: v.procesoC31,
    certificacion: v.certificacion,
    informeConformidad: v.informeConformidad,
    fechaInformeConformidad: aIso(v.fechaInformeConformidad),
    numeroFactura: v.numeroFactura,
    observacion: v.observacion,
    ...(conProveedor(v.tipo) ? {} : { entidadOrigen: v.entidadOrigen }),
    // En una donación/transferencia el proveedor es opcional: vacío no viaja.
    ...(conProveedor(v.tipo) || v.proveedorId
      ? { proveedorId: idOnull(v.proveedorId) }
      : {}),
    responsableConformidadId: idOnull(v.responsableConformidadId),
    comisionIds: v.comision.map((m) => Number(m.usuarioId)),
    unidadSolicitanteId: idOnull(v.unidadSolicitanteId),
  }
}

/** Carga un ingreso existente en los valores del formulario. */
export function desdeIngreso(ing: Ingreso): IngresoFormValues {
  const fecha = (s: string | null): Date | undefined =>
    s ? new Date(s) : undefined
  const str = (n: number | null): string => (n == null ? "" : String(n))
  return {
    almacenId: String(ing.almacenId),
    tipo: ing.tipo ?? "COMPRA",
    entidadOrigen: ing.entidadOrigen ?? "",
    fechaIngreso: fecha(ing.fechaIngreso),
    fechaRemision: fecha(ing.fechaRemision),
    notaRemision: ing.notaRemision ?? "",
    procesoC31: ing.procesoC31 ?? "",
    certificacion: ing.certificacion ?? "",
    informeConformidad: ing.informeConformidad ?? "",
    fechaInformeConformidad: fecha(ing.fechaInformeConformidad),
    numeroFactura: ing.numeroFactura ?? "",
    observacion: ing.observacion ?? "",
    proveedorId: str(ing.proveedorId),
    fuenteFinanciamientoId: str(ing.fuenteFinanciamientoId),
    responsableConformidadId: str(ing.responsableConformidadId),
    comision: ing.comision.map((m) => ({ usuarioId: String(m.id) })),
    unidadSolicitanteId: str(ing.unidadSolicitanteId),
    detalles: ing.detalles.map((d) => ({
      itemId: String(d.itemId),
      cantidad: conDecimalesMinimos(d.cantidad, 2),
      // Llega de un Decimal(12,5) como "100.00000": se muestra como al tipearlo.
      precioUnitario: conDecimalesMinimos(d.precioUnitario, 2),
      observacion: d.observacion ?? "",
    })),
  }
}
