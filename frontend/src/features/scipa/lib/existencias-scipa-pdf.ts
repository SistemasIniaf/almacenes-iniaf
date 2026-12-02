import { aIsoLocal } from "@/lib/fechas"
import {
  ALTO_MEMBRETE,
  ANCHO_UTIL_APAISADO,
  cantidad,
  datosCabecera,
  fechaCorta,
  membreteRepetido,
  moneda,
  pieReporte,
  precio,
} from "@/lib/reporte-comun"
import { cargarPdfMake, logosMembrete, MARGEN_PDF } from "@/lib/pdf"
import { totalesScipa } from "@/features/scipa/scipa.types"

import type { DatosReporte } from "@/lib/reporte-comun"
import type { ExistenciaScipa } from "@/features/scipa/scipa.types"
import type { TableCell, TDocumentDefinitions } from "pdfmake/interfaces"

/**
 * «Existencias en almacenes de semillas (SCIPA)»: el reporte de saldos del
 * sistema SCIPA con nuestro membrete. Mismas columnas que su planilla
 * («Existencias finales — INIAF»): cantidad y valor de saldo inicial, entradas,
 * salidas y saldo final por lote. Apaisado, como el kardex: son 15 columnas.
 */

/** Relleno lateral de las celdas (ver el comentario de `widths`). */
const PADDING_X = 2

export const TITULO_SCIPA = "EXISTENCIAS EN ALMACENES DE SEMILLAS (SCIPA)"

export interface DatosReporteScipa extends DatosReporte {
  filas: ExistenciaScipa[]
  /** Cuándo se consultó a SCIPA: los datos son de ese momento, no del de emisión. */
  consultadoEn: Date
}

export const leyendaScipa = (consultadoEn: Date) =>
  `DATOS DEL SISTEMA SCIPA CONSULTADOS EL ${fechaCorta(consultadoEn)} A LAS ${consultadoEn.toLocaleTimeString(
    "es-BO",
    { hour: "2-digit", minute: "2-digit" }
  )}`

export function nombreArchivoScipa(
  datos: DatosReporteScipa,
  extension: "pdf" | "xlsx"
): string {
  return `existencias-scipa-${aIsoLocal(datos.emitidoEn)}.${extension}`
}

export async function crearExistenciasScipaPdf(datos: DatosReporteScipa) {
  const pdfMake = await cargarPdfMake()
  return pdfMake.createPdf(await definicion(datos))
}

async function definicion(
  datos: DatosReporteScipa
): Promise<TDocumentDefinitions> {
  const logos = await logosMembrete()
  const { filas, almacen, emitidoEn, usuario, consultadoEn } = datos
  // Con un almacén elegido la columna repetiría su nombre en cada fila: ya
  // está en la línea OFICINA (misma regla que los otros reportes).
  const conAlmacen = almacen === null

  const th = (text: string, extra: Partial<TableCell & object> = {}) =>
    ({ text, style: "th", ...extra }) as TableCell

  const fijas: TableCell[] = [
    th("Nro", { rowSpan: 2 }),
    ...(conAlmacen ? [th("ALMACÉN", { rowSpan: 2 })] : []),
    th("CÓDIGO", { rowSpan: 2 }),
    th("LOTE", { rowSpan: 2 }),
    th("DESCRIPCIÓN", { rowSpan: 2 }),
    th("PRESENTACIÓN", { rowSpan: 2 }),
    th("PRECIO UNIT. (Bs)", { rowSpan: 2 }),
  ]
  const vacias = fijas.map(() => ({}) as TableCell)
  const sub = ["SALDO INICIAL", "ENTRADAS", "SALIDAS", "SALDO FINAL"]

  const cuerpo: TableCell[][] = [
    [
      ...fijas,
      th("CANTIDAD", { colSpan: 4 }),
      {},
      {},
      {},
      th("VALORES (Bs)", { colSpan: 4 }),
      {},
      {},
      {},
    ],
    [...vacias, ...sub.map((s) => th(s)), ...sub.map((s) => th(s))],
  ]

  const derecha = (text: string): TableCell => ({ text, alignment: "right" })

  filas.forEach((f, i) => {
    cuerpo.push([
      { text: String(i + 1), alignment: "center" },
      ...(conAlmacen ? [{ text: f.almacen }] : []),
      { text: f.codigo },
      { text: f.lote },
      { text: f.descripcion },
      { text: f.unidadMedida },
      derecha(precio(f.precio)),
      derecha(cantidad(f.cantInicial)),
      derecha(cantidad(f.cantEntradas)),
      derecha(cantidad(f.cantSalidas)),
      { text: cantidad(f.cantFinal), alignment: "right", bold: true },
      derecha(moneda(f.valInicial)),
      derecha(moneda(f.valEntradas)),
      derecha(moneda(f.valSalidas)),
      { text: moneda(f.valFinal), alignment: "right", bold: true },
    ])
  })

  // Las cantidades no se totalizan: son presentaciones distintas (bolsas de
  // 1, 20 y 50 kg), sumarlas no significa nada. El valor sí.
  const total = totalesScipa(filas)
  const columnasTexto = fijas.length + 4
  cuerpo.push([
    {
      text: "TOTAL GENERAL Bs",
      colSpan: columnasTexto,
      alignment: "right",
      bold: true,
    },
    ...Array.from({ length: columnasTexto - 1 }, () => ({}) as TableCell),
    ...[
      total.valInicial,
      total.valEntradas,
      total.valSalidas,
      total.valFinal,
    ].map(
      (v) => ({ text: moneda(v), alignment: "right", bold: true }) as TableCell
    ),
  ])

  // Los anchos de pdfmake NO incluyen el relleno de la celda: con 15 columnas
  // y el relleno por defecto (4 pt por lado) se iban 120 pt y la tabla se salía
  // de la hoja. Va con 2 pt por lado (`PADDING_X`): fijas + relleno + la
  // descripción tienen que entrar en los 724 pt útiles de la Carta apaisada.
  const widths = [
    14,
    ...(conAlmacen ? [54] : []),
    54,
    52,
    "*",
    50,
    36,
    // 33 y no 30: «ENTRADAS» en negrita no entraba y se partía en «ENTRADA S».
    33,
    33,
    33,
    33,
    42,
    42,
    42,
    42,
  ]

  return {
    pageSize: "LETTER",
    pageOrientation: "landscape",
    pageMargins: [
      MARGEN_PDF,
      MARGEN_PDF + ALTO_MEMBRETE,
      MARGEN_PDF,
      MARGEN_PDF,
    ],
    info: {
      title: `Existencias SCIPA ${fechaCorta(emitidoEn)}`,
      creator: "Sistema de almacenes INIAF",
    },
    defaultStyle: { font: "Helvetica", fontSize: 6.5, lineHeight: 1.05 },
    styles: { th: { bold: true, fontSize: 6, alignment: "center" } },
    header: membreteRepetido(TITULO_SCIPA, logos, emitidoEn, {
      leyenda: leyendaScipa(consultadoEn),
      ancho: ANCHO_UTIL_APAISADO,
    }),
    content: [
      ...datosCabecera(almacen, emitidoEn),
      filas.length === 0
        ? { text: "Sin existencias para los filtros elegidos.", italics: true }
        : {
            table: { headerRows: 2, widths, body: cuerpo },
            layout: {
              hLineWidth: () => 0.4,
              vLineWidth: () => 0.4,
              hLineColor: () => "#999999",
              vLineColor: () => "#999999",
              fillColor: (fila) => (fila < 2 ? "#dddddd" : null),
              paddingLeft: () => PADDING_X,
              paddingRight: () => PADDING_X,
              paddingTop: () => 1.5,
              paddingBottom: () => 1.5,
            },
          },
      {
        text:
          "Fuente: sistema SCIPA (producción de semillas), gestión activa. " +
          "Las cantidades no se totalizan porque son presentaciones distintas.",
        fontSize: 6,
        color: "#666666",
        margin: [0, 6, 0, 0],
      },
    ],
    footer: pieReporte(usuario, emitidoEn),
  }
}
