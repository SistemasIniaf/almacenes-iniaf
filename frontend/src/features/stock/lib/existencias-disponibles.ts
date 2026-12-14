import { aIsoLocal } from "@/lib/fechas"
import {
  cargarExcelJs,
  crearTabla,
  datosCabeceraExcel,
  descargarExcel,
  FORMATO_CANTIDAD,
  FORMATO_MONEDA,
  membreteExcel,
  prepararImpresion,
} from "@/lib/excel"
import { cargarPdfMake, logosMembrete, MARGEN_PDF } from "@/lib/pdf"
import {
  ALTO_MEMBRETE,
  cantidad,
  datosCabecera,
  fechaCorta,
  membreteRepetido,
  moneda,
  pieReporte,
} from "@/lib/reporte-comun"

import type { DatosReporteStock } from "@/features/stock/lib/estado-almacenes-pdf"
import type {
  FilaReporteStock,
  PartidaStock,
} from "@/features/stock/stock.types"
import type { TableCell, TDocumentDefinitions } from "pdfmake/interfaces"

/**
 * Reporte «Existencias disponibles» (2026-12-14, pedido del usuario): la tabla
 * de la PANTALLA de stock en papel — una fila por ítem con saldo, reservado,
 * disponible y valor, agrupada por partida. PDF y Excel viven juntos porque
 * comparten la agrupación por ítem.
 *
 * Existe para cerrar una confusión: los dos «Estado de almacenes» abren cada
 * ítem por fuente y precio (son para RENDIR), así que no se parecen a la
 * pantalla. Este sí. Es un reporte para OPERAR: lo reservado cambia con cada
 * pedido, por eso la leyenda lleva la HORA y no solo la fecha. El saldo y el
 * valor son los mismos de los reportes oficiales — el total general cuadra.
 *
 * Sale del mismo `GET /stock/reporte` que los otros dos (con los filtros de la
 * pantalla), sumando por ítem las filas ítem+fuente+precio.
 */

const TITULO = "EXISTENCIAS DISPONIBLES"

const NOTA =
  "Reservado: comprometido por pedidos en curso o sin enviar (aún no salió del almacén). " +
  "Disponible = saldo - reservado: lo que un pedido nuevo puede llevar. " +
  "El saldo y el valor son los oficiales; lo reservado cambia con cada pedido."

interface FilaItem {
  id: number
  codigo: string
  descripcion: string
  unidadMedida: string
  partida: PartidaStock
  saldo: number
  reservado: number
  disponible: number
  valor: number
}

const redondear2 = (n: number) => Math.round(n * 100) / 100

/** Suma las filas ítem+fuente+precio del backend en UNA por ítem, como la pantalla. */
export function agruparPorItem(filas: FilaReporteStock[]): FilaItem[] {
  const porItem = new Map<number, FilaItem>()
  for (const fila of filas) {
    const acumulada = porItem.get(fila.item.id)
    if (acumulada) {
      acumulada.saldo += fila.cantidad
      acumulada.reservado += fila.reservado
      acumulada.valor += fila.valor
    } else {
      porItem.set(fila.item.id, {
        id: fila.item.id,
        codigo: fila.item.codigo,
        descripcion: fila.item.descripcion,
        unidadMedida: fila.item.unidadMedida,
        partida: fila.item.partida,
        saldo: fila.cantidad,
        reservado: fila.reservado,
        disponible: 0,
        valor: fila.valor,
      })
    }
  }
  // Las filas llegan ordenadas por partida → descripción, así que el orden de
  // inserción del Map ya es el del reporte.
  return [...porItem.values()].map((f) => {
    const saldo = redondear2(f.saldo)
    const reservado = redondear2(f.reservado)
    return {
      ...f,
      saldo,
      reservado,
      disponible: redondear2(saldo - reservado),
    }
  })
}

const hora = (fecha: Date) =>
  fecha.toLocaleTimeString("es-BO", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  })

/** «AL: 14/12/2026 10:35» — con hora: lo reservado es una foto de ese momento. */
const leyenda = (emitidoEn: Date) =>
  `AL: ${fechaCorta(emitidoEn)} ${hora(emitidoEn)}`

const etiquetaPartida = (p: PartidaStock) => `${p.codigo} · ${p.denominacion}`

export function nombreArchivoExistencias(
  datos: DatosReporteStock,
  formato: "pdf" | "xlsx"
): string {
  return `existencias-disponibles-${aIsoLocal(datos.emitidoEn)}.${formato}`
}

// ─── PDF ─────────────────────────────────────────────────────────────────────

export async function crearExistenciasPdf(datos: DatosReporteStock) {
  const pdfMake = await cargarPdfMake()
  return pdfMake.createPdf(await definicionExistencias(datos))
}

async function definicionExistencias(
  datos: DatosReporteStock
): Promise<TDocumentDefinitions> {
  const logos = await logosMembrete()
  const { almacen, emitidoEn, usuario } = datos
  const items = agruparPorItem(datos.filas)

  // CÓDIGO · ÍTEM · UNIDAD · SALDO · RESERVADO · DISPONIBLE · VALOR
  const COLUMNAS = 7
  const relleno = (cuantas: number): TableCell[] =>
    Array.from({ length: cuantas }, () => ({}) as TableCell)

  const cuerpo: TableCell[][] = [
    [
      { text: "CÓDIGO", style: "th" },
      { text: "ÍTEM", style: "th" },
      { text: "UNIDAD", style: "th", alignment: "center" },
      { text: "SALDO", style: "th", alignment: "right" },
      { text: "RESERVADO", style: "th", alignment: "right" },
      { text: "DISPONIBLE", style: "th", alignment: "right" },
      { text: "VALOR", style: "th", alignment: "right" },
    ],
  ]

  const filaResumen = (
    etiqueta: string,
    monto: number,
    gris: boolean
  ): TableCell[] => [
    {
      text: etiqueta,
      colSpan: COLUMNAS - 1,
      alignment: "right",
      bold: true,
      fillColor: gris ? "#f4f4f4" : undefined,
    },
    ...relleno(COLUMNAS - 2),
    {
      text: moneda(monto),
      alignment: "right",
      bold: true,
      fillColor: gris ? "#f4f4f4" : undefined,
    },
  ]

  let partidaActual: number | null = null
  let totalPartida = 0
  let total = 0

  for (const item of items) {
    if (item.partida.id !== partidaActual) {
      if (partidaActual !== null) {
        cuerpo.push(filaResumen("Subtotal partida:", totalPartida, true))
      }
      cuerpo.push([
        {
          text: etiquetaPartida(item.partida).toUpperCase(),
          colSpan: COLUMNAS,
          bold: true,
          fontSize: 8,
          fillColor: "#e4e4e4",
          margin: [0, 1, 0, 1],
        },
        ...relleno(COLUMNAS - 1),
      ])
      partidaActual = item.partida.id
      totalPartida = 0
    }

    cuerpo.push([
      { text: item.codigo, noWrap: true },
      { text: item.descripcion },
      { text: item.unidadMedida, alignment: "center" },
      { text: cantidad(item.saldo), alignment: "right" },
      {
        text: item.reservado > 0 ? cantidad(item.reservado) : "—",
        alignment: "right",
      },
      { text: cantidad(item.disponible), alignment: "right", bold: true },
      { text: moneda(item.valor), alignment: "right" },
    ])
    totalPartida += item.valor
    total += item.valor
  }

  if (partidaActual !== null) {
    cuerpo.push(filaResumen("Subtotal partida:", totalPartida, true))
    cuerpo.push(filaResumen("TOTAL GENERAL Bs", total, false))
  }

  return {
    pageSize: "LETTER",
    pageMargins: [
      MARGEN_PDF,
      MARGEN_PDF + ALTO_MEMBRETE,
      MARGEN_PDF,
      MARGEN_PDF,
    ],
    info: {
      title: `Existencias disponibles ${fechaCorta(emitidoEn)}`,
      creator: "Sistema de almacenes INIAF",
    },
    defaultStyle: { font: "Helvetica", fontSize: 7, lineHeight: 1.05 },
    styles: { th: { bold: true, fontSize: 7 } },
    header: membreteRepetido(TITULO, logos, emitidoEn, {
      leyenda: leyenda(emitidoEn),
    }),
    content: [
      ...datosCabecera(almacen, emitidoEn),
      items.length === 0
        ? { text: "Sin existencias para los filtros elegidos.", italics: true }
        : {
            table: {
              headerRows: 1,
              // Suman el ancho útil (544 pt).
              widths: [56, "*", 44, 50, 52, 56, 60],
              body: cuerpo,
            },
            layout: {
              hLineWidth: () => 0.4,
              vLineWidth: () => 0.4,
              hLineColor: () => "#999999",
              vLineColor: () => "#999999",
              fillColor: (fila) => (fila === 0 ? "#dddddd" : null),
              paddingTop: () => 1.5,
              paddingBottom: () => 1.5,
            },
          },
      { text: NOTA, fontSize: 6.5, color: "#555555", margin: [0, 6, 0, 0] },
    ],
    footer: pieReporte(usuario, emitidoEn),
  }
}

// ─── Excel ───────────────────────────────────────────────────────────────────

/**
 * Mismo criterio que «Estado de almacenes por ítem» en Excel: filas planas,
 * subtotales y total como fórmulas, sin autofiltro (con subtotales intercalados
 * filtrar deja sumas que no corresponden a lo que se ve).
 */
export async function descargarExistenciasExcel(datos: DatosReporteStock) {
  const ExcelJS = await cargarExcelJs()
  const { almacen, emitidoEn, usuario } = datos
  const items = agruparPorItem(datos.filas)

  const workbook = new ExcelJS.Workbook()
  workbook.creator = "Sistema de almacenes INIAF"
  workbook.created = emitidoEn

  const hoja = workbook.addWorksheet("Existencias", {
    views: [{ showGridLines: false }],
  })

  const numero = (header: string, formato: string) => ({
    header,
    width: 13,
    align: "right" as const,
    formato,
  })
  const columnas = [
    { header: "CÓDIGO", width: 16 },
    { header: "ÍTEM", width: 52 },
    { header: "UNIDAD", width: 12, align: "center" as const },
    numero("SALDO", FORMATO_CANTIDAD),
    numero("RESERVADO", FORMATO_CANTIDAD),
    numero("DISPONIBLE", FORMATO_CANTIDAD),
    { ...numero("VALOR", FORMATO_MONEDA), width: 15 },
  ]
  hoja.columns = columnas.map((c) => ({ width: c.width }))

  const filaDatos = await membreteExcel(workbook, hoja, {
    titulo: TITULO,
    leyenda: leyenda(emitidoEn),
    anchos: columnas.map((c) => c.width),
  })

  const filaEncabezado = datosCabeceraExcel(hoja, filaDatos, [
    { rotulo: "OFICINA:", valor: almacen ?? "NACIONAL (todos los almacenes)" },
    { rotulo: "GESTIÓN:", valor: emitidoEn.getFullYear() },
  ])

  const tabla = crearTabla(hoja, columnas, filaEncabezado)

  const letra = (col: number) => hoja.getColumn(col).letter
  const valor = letra(columnas.length)
  const filasSubtotal: number[] = []
  let desdeGrupo = 0
  let partidaActual: number | null = null
  let totalPartida = 0
  let total = 0

  const cerrarPartida = () => {
    tabla.resumen("Subtotal partida:", totalPartida, {
      formula: `SUM(${valor}${desdeGrupo}:${valor}${tabla.ultimaFila})`,
    })
    filasSubtotal.push(tabla.ultimaFila)
  }

  for (const item of items) {
    if (item.partida.id !== partidaActual) {
      if (partidaActual !== null) cerrarPartida()
      tabla.grupo(etiquetaPartida(item.partida).toUpperCase())
      desdeGrupo = tabla.ultimaFila + 1
      partidaActual = item.partida.id
      totalPartida = 0
    }

    const renglon = tabla.fila([
      item.codigo,
      item.descripcion,
      item.unidadMedida,
      item.saldo,
      item.reservado,
      item.disponible,
      item.valor,
    ])
    // El disponible como FÓRMULA (saldo − reservado): si alguien corrige una
    // de las dos en la planilla, se acomoda solo.
    const n = renglon.number
    renglon.getCell(6).value = {
      formula: `${letra(4)}${n}-${letra(5)}${n}`,
      result: item.disponible,
    }
    renglon.getCell(6).font = { ...renglon.getCell(6).font, bold: true }

    totalPartida += item.valor
    total += item.valor
  }

  if (partidaActual !== null) {
    cerrarPartida()
    tabla.resumen("TOTAL GENERAL Bs", total, {
      destacado: true,
      formula: `SUM(${filasSubtotal.map((f) => `${valor}${f}`).join(",")})`,
    })
  } else {
    tabla.nota("Sin existencias para los filtros elegidos.")
  }

  tabla.nota(NOTA)
  tabla.nota(
    `Emitido por ${usuario} el ${fechaCorta(emitidoEn)} ${hora(emitidoEn)} · Sistema de almacenes INIAF`
  )

  hoja.views = [
    { state: "frozen", ySplit: filaEncabezado, showGridLines: false },
  ]
  prepararImpresion(hoja, filaEncabezado)

  await descargarExcel(workbook, nombreArchivoExistencias(datos, "xlsx"))
}
