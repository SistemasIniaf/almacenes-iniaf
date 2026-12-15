import { cantidad } from "@/lib/formato"
import {
  cargarPdfMake,
  columnaLogo,
  logosMembrete,
  MARGEN_PDF,
} from "@/lib/pdf"
import {
  diferenciaDe,
  etiquetaNumero,
  RESOLUCION_LABEL,
} from "@/features/conteos-fisicos/conteos.types"

import type {
  Conteo,
  ConteoDetalle,
} from "@/features/conteos-fisicos/conteos.types"
import type {
  Content,
  CustomTableLayout,
  TableCell,
  TDocumentDefinitions,
} from "pdfmake/interfaces"

/**
 * «REPORTE DE FALTANTES Y SOBRANTES» de un conteo físico (2026-12-15, Manual de
 * Administración de Almacenes 3.2 j: el encargado lo emite para consideración
 * del Jefe de la Unidad Administrativa). Hoja Carta vertical (544 pt útiles),
 * mismo membrete que los demás documentos.
 *
 * Lista solo las filas con DIFERENCIA, con su situación: un faltante repuesto,
 * con descargo o pendiente (con el plazo de 48 h del punto 5.3), y un sobrante
 * reingresado o pendiente. Las que cuadran se resumen en una línea.
 *
 * Sale de lo REGISTRADO, así se reimprime igual. Ojo: Helvetica estándar no
 * tiene «−» (U+2212): el signo de la diferencia es el guion ASCII.
 */

const MARGEN = MARGEN_PDF
const ANCHO_UTIL = 612 - MARGEN * 2

const BORDE_FINO: CustomTableLayout = {
  hLineWidth: () => 0.5,
  vLineWidth: () => 0.5,
  hLineColor: () => "#888888",
  vLineColor: () => "#888888",
  paddingTop: () => 2.5,
  paddingBottom: () => 2.5,
}

const fecha = (iso: string) =>
  new Date(iso).toLocaleDateString("es-BO", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  })

const fechaHora = (iso: string) =>
  `${fecha(iso)} ${new Date(iso).toLocaleTimeString("es-BO", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  })}`

/** La situación de una fila con diferencia, en texto para el papel. */
export function situacionDe(
  conteo: Conteo,
  d: ConteoDetalle,
  ahora = new Date()
): string {
  const diff = diferenciaDe(d)
  if (diff < 0) {
    if (d.resolucion) {
      const quien = d.resueltoPor ? ` por ${d.resueltoPor.nombre}` : ""
      const cuando = d.resueltoEn ? ` el ${fecha(d.resueltoEn)}` : ""
      const obs = d.resolucionObservacion ? `: ${d.resolucionObservacion}` : ""
      return `${RESOLUCION_LABEL[d.resolucion]}${quien}${cuando}${obs}`
    }
    const vencido = new Date(conteo.plazoReposicion) < ahora
    return vencido
      ? `PENDIENTE - plazo de reposición vencido el ${fechaHora(conteo.plazoReposicion)}`
      : `Pendiente - reponer hasta el ${fechaHora(conteo.plazoReposicion)}`
  }
  const r = d.reingresado
  if (!r) return "Pendiente de reingreso"
  const enIngresos = ` (${r.ingresos.join(", ")})`
  return r.cantidad >= diff
    ? `Reingresado${enIngresos}`
    : `Reingresado ${cantidad(r.cantidad)} de ${cantidad(diff)}${enIngresos}`
}

export async function crearFaltantesSobrantesPdf(conteo: Conteo) {
  const pdfMake = await cargarPdfMake()
  return pdfMake.createPdf(await definicion(conteo))
}

/** `faltantes-sobrantes-LPZ-00001-2026.pdf`. */
export const nombreArchivoFaltantes = (conteo: Conteo) =>
  `faltantes-sobrantes-${etiquetaNumero(conteo)}.pdf`

async function definicion(conteo: Conteo): Promise<TDocumentDefinitions> {
  const { iniaf: logoIniaf, ministerio: logoMinisterio } = await logosMembrete()
  const conDiferencia = conteo.detalles.filter((d) => diferenciaDe(d) !== 0)
  const faltantes = conDiferencia.filter((d) => diferenciaDe(d) < 0)
  const sobrantes = conDiferencia.filter((d) => diferenciaDe(d) > 0)
  const cuadran = conteo.detalles.length - conDiferencia.length

  const encabezado: Content = {
    columns: [
      columnaLogo(logoIniaf, [99, 43], "left"),
      {
        width: "*",
        stack: [
          { text: "REPORTE DE FALTANTES Y SOBRANTES", style: "titulo" },
          { text: conteo.almacen.nombre.toUpperCase(), style: "subtitulo" },
          {
            text: `Conteo físico Nº ${etiquetaNumero(conteo)} · ${fecha(conteo.fecha)}`,
            fontSize: 8.5,
            margin: [0, 3, 0, 0],
          },
        ],
        alignment: "center",
      },
      columnaLogo(logoMinisterio, [72, 57], "right"),
    ],
    columnGap: 8,
  }

  const dato = (rotulo: string, valor: string): Content => ({
    text: [{ text: `${rotulo}: `, bold: true }, valor],
    margin: [0, 1, 0, 1],
  })
  const datos: Content = {
    stack: [
      dato("Contexto del conteo", conteo.observacion),
      dato(
        "Registrado por",
        `${conteo.registradoPor.nombre}${
          conteo.registradoPor.cargo ? ` - ${conteo.registradoPor.cargo}` : ""
        }`
      ),
      dato(
        "Resultado",
        `${conteo.detalles.length} ítems contados: ${faltantes.length} con faltante, ` +
          `${sobrantes.length} con sobrante y ${cuadran} sin diferencia.`
      ),
      dato(
        "Plazo de reposición de faltantes (Manual 5.3, 48 horas)",
        fechaHora(conteo.plazoReposicion)
      ),
    ],
    margin: [0, 10, 0, 0],
  }

  const ahora = new Date()
  const cuerpo: TableCell[][] = [
    [
      { text: "Nº", style: "th", alignment: "center" },
      { text: "Código", style: "th" },
      { text: "Descripción", style: "th" },
      { text: "Unidad", style: "th", alignment: "center" },
      { text: "Sistema", style: "th", alignment: "right" },
      { text: "Contado", style: "th", alignment: "right" },
      { text: "Diferencia", style: "th", alignment: "right" },
      { text: "Situación", style: "th" },
    ],
    ...conDiferencia.map((d, i): TableCell[] => {
      const diff = diferenciaDe(d)
      const pendiente = diff < 0 ? !d.resolucion : !d.reingresado
      return [
        { text: String(i + 1), alignment: "center" },
        { text: d.item.codigo, noWrap: true },
        d.item.descripcion,
        { text: d.item.unidadMedida, alignment: "center" },
        { text: cantidad(d.cantidadSistema), alignment: "right" },
        { text: cantidad(d.cantidadFisica), alignment: "right" },
        {
          text: `${diff > 0 ? "+" : "-"}${cantidad(Math.abs(diff))}`,
          alignment: "right",
          bold: true,
          color: diff < 0 ? "#b00020" : "#1b5e20",
        },
        {
          text: `${diff < 0 ? "FALTANTE" : "SOBRANTE"}. ${situacionDe(conteo, d, ahora)}`,
          fontSize: 6.5,
          bold: pendiente,
        },
      ]
    }),
  ]

  const tabla: Content =
    conDiferencia.length === 0
      ? {
          text: "El conteo no encontró faltantes ni sobrantes: todo lo contado coincide con el sistema.",
          italics: true,
          margin: [0, 12, 0, 0],
        }
      : {
          table: {
            headerRows: 1,
            // Suman los 544 pt útiles con la descripción flexible.
            widths: [16, 58, "*", 38, 40, 40, 42, 130],
            body: cuerpo,
          },
          layout: {
            ...BORDE_FINO,
            fillColor: (i) => (i === 0 ? "#eeeeee" : null),
          },
          margin: [0, 10, 0, 0],
        }

  // Para consideración del Jefe de la Unidad Administrativa (Manual 3.2 j).
  const firmas: Content = {
    table: {
      widths: ["*"],
      body: [
        [{ text: "OBSERVACIONES:", bold: true, fontSize: 7 }],
        [
          {
            columns: [
              {
                stack: [
                  { text: conteo.registradoPor.nombre, fontSize: 7 },
                  { text: "Encargado de Almacén", bold: true },
                ],
                alignment: "center",
              },
              {
                text: "Jefe de la Unidad Administrativa",
                alignment: "center",
                bold: true,
                margin: [0, 9, 0, 0],
              },
            ],
            // El margen superior es el espacio para firmar.
            margin: [0, 70, 0, 2],
          },
        ],
      ],
    },
    layout: {
      hLineWidth: () => 0.8,
      vLineWidth: () => 0.8,
      hLineColor: () => "#000000",
      vLineColor: () => "#000000",
    },
    unbreakable: true,
    margin: [0, 12, 0, 0],
  }

  return {
    pageSize: "LETTER",
    pageOrientation: "portrait",
    pageMargins: [MARGEN, MARGEN, MARGEN, MARGEN + 10],
    info: {
      title: `Faltantes y sobrantes - conteo ${etiquetaNumero(conteo)}`,
      creator: "Sistema de almacenes INIAF",
    },
    defaultStyle: { font: "Helvetica", fontSize: 7.5, lineHeight: 1.1 },
    styles: {
      titulo: { fontSize: 12, bold: true },
      subtitulo: { fontSize: 9.5, bold: true, margin: [0, 2, 0, 0] },
      th: { bold: true, fontSize: 7 },
    },
    content: [
      encabezado,
      {
        canvas: [
          { type: "line", x1: 0, y1: 0, x2: ANCHO_UTIL, y2: 0, lineWidth: 1.5 },
        ],
        margin: [0, 6, 0, 0],
      },
      datos,
      tabla,
      firmas,
    ],
    footer: (paginaActual, totalPaginas) => ({
      columns: [
        {
          text: `Emitido el ${fechaHora(ahora.toISOString())} · Sistema de almacenes INIAF`,
          fontSize: 6,
          color: "#777777",
        },
        {
          text: `Página ${paginaActual} de ${totalPaginas}`,
          fontSize: 6,
          color: "#777777",
          alignment: "right",
          width: 70,
        },
      ],
      margin: [MARGEN, 6, MARGEN, 0],
    }),
  }
}
