/**
 * Espejo de `GET /scipa/existencias`: los saldos por lote del sistema SCIPA
 * (producción de semillas), de su gestión activa. Los almacenes son los de
 * SCIPA, no los nuestros — por eso vienen por NOMBRE, sin id.
 */
export interface ExistenciaScipa {
  almacen: string
  codigo: string
  /** Lote de producción (ej. «LFB-001-26»). Puede venir vacío. */
  lote: string
  descripcion: string
  /** La presentación (ej. «BOLSA DE 50 KG»). */
  unidadMedida: string
  precio: number
  cantInicial: number
  cantEntradas: number
  cantSalidas: number
  cantFinal: number
  valInicial: number
  valEntradas: number
  valSalidas: number
  valFinal: number
}

export interface ExistenciasScipa {
  /** Cuándo NUESTRO servidor consultó a SCIPA (ISO). */
  consultadoEn: string
  filas: ExistenciaScipa[]
}

/** Las cuatro columnas de valor, para sumar totales sin repetir nombres. */
export const COLUMNAS_VALOR = [
  "valInicial",
  "valEntradas",
  "valSalidas",
  "valFinal",
] as const

export type TotalesScipa = Record<(typeof COLUMNAS_VALOR)[number], number>

/**
 * Suma las cuatro columnas de valor EN CENTAVOS: sumando floats, cien filas de
 * «0,10» no dan 10,00 exacto, y el total tiene que cuadrar con el de SCIPA.
 */
export function totalesScipa(filas: ExistenciaScipa[]): TotalesScipa {
  const centavos = { valInicial: 0, valEntradas: 0, valSalidas: 0, valFinal: 0 }
  for (const fila of filas)
    for (const col of COLUMNAS_VALOR)
      centavos[col] += Math.round(fila[col] * 100)
  return {
    valInicial: centavos.valInicial / 100,
    valEntradas: centavos.valEntradas / 100,
    valSalidas: centavos.valSalidas / 100,
    valFinal: centavos.valFinal / 100,
  }
}
