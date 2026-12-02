import {
  cargarExcelJs,
  crearTabla,
  datosCabeceraExcel,
  descargarExcel,
  BORDE_TABLA,
  FORMATO_CANTIDAD,
  FORMATO_MONEDA,
  FORMATO_PRECIO,
  FUENTE_EXCEL,
  membreteExcel,
  prepararImpresion,
} from "@/lib/excel"
import { fechaCorta } from "@/lib/reporte-comun"
import {
  leyendaScipa,
  nombreArchivoScipa,
  TITULO_SCIPA,
} from "@/features/scipa/lib/existencias-scipa-pdf"
import { totalesScipa } from "@/features/scipa/scipa.types"

import type { ColumnaExcel } from "@/lib/excel"
import type { DatosReporteScipa } from "@/features/scipa/lib/existencias-scipa-pdf"

/**
 * «Existencias en almacenes de semillas (SCIPA)» en Excel: el mismo documento
 * del PDF, con importes como números, autofiltro, encabezado congelado y el
 * total general como fórmula (ver «Los cinco reportes salen también en
 * EXCEL» en CLAUDE.md).
 *
 * El encabezado es UNA fila (no las dos combinadas del PDF): el autofiltro
 * necesita una sola fila de títulos, así que cada columna lleva el suyo
 * completo («Cant. entradas», «Valor entradas»).
 */
export async function crearExistenciasScipaExcel(datos: DatosReporteScipa) {
  const ExcelJS = await cargarExcelJs()
  const { filas, almacen, emitidoEn, usuario, consultadoEn } = datos
  const conAlmacen = almacen === null

  const workbook = new ExcelJS.Workbook()
  workbook.creator = "Sistema de almacenes INIAF"
  workbook.created = emitidoEn
  const hoja = workbook.addWorksheet("Existencias SCIPA", {
    views: [{ showGridLines: false }],
  })

  const cant = (header: string): ColumnaExcel => ({
    header,
    width: 11,
    align: "right",
    formato: FORMATO_CANTIDAD,
  })
  const valor = (header: string): ColumnaExcel => ({
    header,
    width: 14,
    align: "right",
    formato: FORMATO_MONEDA,
  })

  const columnas: ColumnaExcel[] = [
    { header: "Nro", width: 6, align: "center" },
    ...(conAlmacen ? [{ header: "Almacén", width: 18 }] : []),
    { header: "Código", width: 16 },
    { header: "Lote", width: 18 },
    { header: "Descripción", width: 38 },
    { header: "Presentación", width: 18 },
    {
      header: "Precio unit. (Bs)",
      width: 12,
      align: "right",
      formato: FORMATO_PRECIO,
    },
    cant("Cant. saldo inicial"),
    cant("Cant. entradas"),
    cant("Cant. salidas"),
    cant("Cant. saldo final"),
    valor("Valor saldo inicial"),
    valor("Valor entradas"),
    valor("Valor salidas"),
    valor("Valor saldo final"),
  ]
  hoja.columns = columnas.map((c) => ({ width: c.width }))

  const filaDatos = await membreteExcel(workbook, hoja, {
    titulo: TITULO_SCIPA,
    leyenda: leyendaScipa(consultadoEn),
    anchos: columnas.map((c) => c.width),
  })
  const filaEncabezado = datosCabeceraExcel(hoja, filaDatos, [
    ...(conAlmacen ? [] : [{ rotulo: "OFICINA:", valor: almacen }]),
    { rotulo: "GESTIÓN:", valor: emitidoEn.getFullYear() },
  ])

  const tabla = crearTabla(hoja, columnas, filaEncabezado)
  // Los títulos son largos y se parten en dos renglones (el encabezado ya lleva
  // `wrapText`): se le da el alto para que se vean enteros.
  hoja.getRow(filaEncabezado).height = 30

  filas.forEach((f, i) => {
    tabla.fila([
      i + 1,
      ...(conAlmacen ? [f.almacen] : []),
      f.codigo,
      f.lote,
      f.descripcion,
      f.unidadMedida,
      f.precio,
      f.cantInicial,
      f.cantEntradas,
      f.cantSalidas,
      f.cantFinal,
      f.valInicial,
      f.valEntradas,
      f.valSalidas,
      f.valFinal,
    ])
  })
  const ultimaDato = tabla.ultimaFila

  if (filas.length === 0) {
    tabla.nota("Sin existencias para los filtros elegidos.")
  } else {
    // El total va en las CUATRO columnas de valor, cada una con su SUM: el
    // `resumen` de `crearTabla` solo escribe la última columna.
    const total = totalesScipa(filas)
    const montos = [
      total.valInicial,
      total.valEntradas,
      total.valSalidas,
      total.valFinal,
    ]
    const primeraValor = columnas.length - 3
    const filaTotal = ultimaDato + 1
    hoja.mergeCells(filaTotal, 1, filaTotal, primeraValor - 1)
    const rotulo = hoja.getCell(filaTotal, 1)
    rotulo.value = "TOTAL GENERAL Bs"
    rotulo.font = { name: FUENTE_EXCEL, size: 9, bold: true }
    rotulo.alignment = { horizontal: "right" }
    for (let col = 1; col <= columnas.length; col += 1)
      hoja.getCell(filaTotal, col).border = BORDE_TABLA
    montos.forEach((monto, i) => {
      const col = primeraValor + i
      const letra = hoja.getColumn(col).letter
      const celda = hoja.getCell(filaTotal, col)
      celda.value = {
        formula: `SUM(${letra}${filaEncabezado + 1}:${letra}${ultimaDato})`,
        result: monto,
      }
      celda.numFmt = FORMATO_MONEDA
      celda.font = { name: FUENTE_EXCEL, size: 9, bold: true }
    })

    hoja.autoFilter = {
      from: { row: filaEncabezado, column: 1 },
      to: { row: ultimaDato, column: columnas.length },
    }
  }

  const notas = [
    "Fuente: sistema SCIPA (producción de semillas), gestión activa. Las cantidades no se totalizan porque son presentaciones distintas.",
    `Emitido por ${usuario} el ${fechaCorta(emitidoEn)} · Sistema de almacenes INIAF`,
  ]
  let filaNota = Math.max(tabla.ultimaFila, ultimaDato + 1) + 2
  for (const texto of notas) {
    const celda = hoja.getCell(filaNota, 1)
    celda.value = texto
    celda.font = {
      name: FUENTE_EXCEL,
      size: 8,
      italic: true,
      color: { argb: "FF666666" },
    }
    filaNota += 1
  }

  hoja.views = [
    { state: "frozen", ySplit: filaEncabezado, showGridLines: false },
  ]
  prepararImpresion(hoja, filaEncabezado)
  return workbook
}

export async function descargarExistenciasScipaExcel(datos: DatosReporteScipa) {
  const workbook = await crearExistenciasScipaExcel(datos)
  await descargarExcel(workbook, nombreArchivoScipa(datos, "xlsx"))
}
