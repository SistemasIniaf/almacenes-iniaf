import {
  conProveedor,
  etiquetaNumero,
  ROTULO_ENTIDAD_ORIGEN,
  TIPO_INGRESO_LABEL,
} from "@/features/ingresos/ingresos.types"
import { cantidad, moneda, precio } from "@/lib/formato"
import { montoALiteral } from "@/lib/numero-literal"
import {
  cargarPdfMake,
  columnaLogo,
  logosMembrete,
  MARGEN_PDF,
} from "@/lib/pdf"

import type { Ingreso } from "@/features/ingresos/ingresos.types"
import type {
  Content,
  TableCell,
  TDocumentDefinitions,
} from "pdfmake/interfaces"

/**
 * Nota de ingreso a almacén, como PDF de verdad.
 *
 * Se genera en el NAVEGADOR con pdfmake y se abre en el visor del navegador
 * (miniaturas, zoom, descargar, imprimir), igual que el sistema anterior — que
 * lo armaba en el servidor con PHP. Hacerlo acá evita meterle un Chrome headless
 * al backend on-premise, y el PDF sale vectorial: texto seleccionable y nítido a
 * cualquier zoom, no una captura de pantalla.
 *
 * Las medidas van en PUNTOS, que es la unidad de un PDF: 1 pulgada = 72 pt.
 * La hoja es Carta APAISADA (11 x 8,5 in = 792 x 612 pt) con márgenes de 12 mm
 * (34 pt), así que el ancho útil es 724 pt — el número al que tienen que sumar
 * los anchos de las tablas.
 */

const MARGEN = MARGEN_PDF
/** Carta apaisada: el lado largo (11 in = 792 pt) es el horizontal. */
const ANCHO_UTIL = 792 - MARGEN * 2

/** Tal cual lo titula la institución (así figura en el reporte anterior). */
const TITULO_DOCUMENTO = "INGRESO ALMACEN MATERIAL Y/O SUMINISTROS"

// Los formatos son los de todo el sistema (`lib/formato.ts`): el documento
// impreso tiene que decir los mismos números que la pantalla de la que salió.

const fecha = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleDateString("es-BO", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      })
    : "—"

const fechaHora = (iso: string) =>
  `${fecha(iso)} ${new Date(iso).toLocaleTimeString("es-BO", {
    hour: "2-digit",
    minute: "2-digit",
  })}`

/**
 * Rótulo chico arriba y valor abajo, como los campos del formulario. El margen
 * derecho deja un canal entre campos para que el texto no toque el de al lado.
 */
const campo = (rotulo: string, valor: string) => ({
  stack: [
    { text: rotulo.toUpperCase(), style: "rotulo" },
    { text: valor || "—", style: "valor" },
  ],
  margin: [0, 0, 8, 0] as [number, number, number, number],
})

/**
 * Una fila de datos, con los MISMOS anchos que el formulario (grilla de 12).
 *
 * Se arma con `columns` (no con `colSpan` de tabla) porque pdfmake NO limita el
 * ancho del texto en una celda con `colSpan`: la del extremo derecho (ej. el
 * proveedor con su NIT) se desbordaba fuera de la hoja en vez de cortar a la
 * línea siguiente. Cada campo declara cuántas de las 12 columnas ocupa y su
 * ancho sale de ahí; `columns` sí ajusta el texto a ese ancho. La fila entera va
 * dentro de una celda de una tabla de una sola columna, que es la que dibuja la
 * línea separadora de abajo.
 */
const fila = (
  campos: [ancho: number, rotulo: string, valor: string][]
): Content => ({
  columns: campos.map(([ancho, rotulo, valor]) => ({
    // Multiplico antes de dividir para que los anchos sumen EXACTO el ancho útil
    // (si no, el redondeo podría empujar la última columna a otra línea).
    width: (ancho * ANCHO_UTIL) / 12,
    ...campo(rotulo, valor),
  })),
})

/** Rótulos del pie de firmas: son cargos fijos, no salen de la base. */
const FIRMAS = [
  "Encargado Almacén",
  "Unidad Solicitante",
  "VoBo Jefe Administrativo",
]

/** Arma el PDF (la carga de pdfmake y la fuente van en `lib/pdf`). */
export async function crearNotaIngresoPdf(ingreso: Ingreso) {
  const pdfMake = await cargarPdfMake()
  return pdfMake.createPdf(await definicionNotaIngreso(ingreso))
}

/** Nombre del archivo al descargar: `nota-ingreso-001-2026.pdf`. */
export function nombreArchivo(ingreso: Ingreso): string {
  return `nota-ingreso-${etiquetaNumero(ingreso).replace("/", "-")}.pdf`
}

export async function definicionNotaIngreso(
  ingreso: Ingreso
): Promise<TDocumentDefinitions> {
  const { iniaf: logoIniaf, ministerio: logoMinisterio } = await logosMembrete()

  const numero = etiquetaNumero(ingreso)
  const anulado = ingreso.estado === "ANULADO"
  // Compra / donación / transferencia: cambia el bloque de respaldos (no hay
  // proceso de compra en las dos últimas, sino quién entrega).
  const tipo = ingreso.tipo ?? "COMPRA"
  // Compra y reposición de gastos llevan proveedor y respaldos de compra.
  const esCompra = conProveedor(tipo)

  const lineas = ingreso.detalles.map((d) => {
    const cantidad = Number(d.cantidad)
    const precio = Number(d.precioUnitario)
    return { ...d, cantidad, precio, subtotal: cantidad * precio }
  })
  const total = lineas.reduce((suma, l) => suma + l.subtotal, 0)

  const encabezado: Content = {
    columns: [
      // Cajas en pt: las que ocupaban los logos originales. Un logo
      // reemplazado se encaja adentro sin mover el resto del membrete.
      columnaLogo(logoIniaf, [99, 43], "left"),
      {
        width: "*",
        stack: [
          { text: TITULO_DOCUMENTO, style: "titulo" },
          { text: ingreso.almacen.nombre.toUpperCase(), style: "subtitulo" },
          // El "Nº" va del mismo tamaño y peso que el número: en dos estilos
          // distintos queda como pegoteado de otro texto.
          {
            text: `Nº ${numero}`,
            fontSize: 13,
            bold: true,
            margin: [0, 3, 0, 0],
          },
          // La fecha del INGRESO va pegada al número a propósito: la gestión del
          // número (`001/2026`) sale de esta fecha, así que juntas se explican
          // solas. No es la fecha de remisión, que es del documento del
          // proveedor y vive abajo, en el bloque de respaldos.
          {
            text: `Fecha: ${fecha(ingreso.fechaIngreso)}`,
            fontSize: 8.5,
            margin: [0, 2, 0, 0],
          },
          // Una donación o transferencia lo dice bajo el número: el bloque de
          // respaldos ya no tiene proveedor ni C31 que lo delaten.
          ...(tipo === "COMPRA"
            ? []
            : [
                {
                  text: TIPO_INGRESO_LABEL[ingreso.tipo].toUpperCase(),
                  bold: true,
                  fontSize: 9,
                  characterSpacing: 1,
                  margin: [0, 2, 0, 0] as [number, number, number, number],
                },
              ]),
          // Además de la marca de agua: en una fotocopia en blanco y negro el
          // gris claro puede perderse, este renglón no.
          ...(anulado
            ? [
                {
                  text: "ANULADO",
                  bold: true,
                  fontSize: 9,
                  characterSpacing: 1.5,
                  margin: [0, 2, 0, 0] as [number, number, number, number],
                },
              ]
            : []),
        ],
        alignment: "center",
      },
      columnaLogo(logoMinisterio, [72, 57], "right"),
    ],
    columnGap: 8,
  }

  // El NIT no es un campo del formulario (deriva del proveedor), pero un
  // documento fiscal lo lleva: va pegado al nombre en la misma celda.
  const proveedor = ingreso.proveedor
    ? ingreso.proveedor.nombre +
      (ingreso.proveedor.nit ? `  ·  NIT ${ingreso.proveedor.nit}` : "")
    : ""

  const datos: Content = {
    table: {
      // Una sola columna: cada fila es una celda que adentro reparte sus campos
      // con `columns`. La tabla existe solo para dibujar la línea separadora.
      widths: ["*"],
      body: [
        // Mismo ORDEN que el formulario, pero en cuatro columnas iguales (3+3+
        // 3+3). En pantalla los recuadros de los inputs marcan las columnas y
        // anchos distintos por fila se ven bien; acá son rótulos sueltos, y si
        // cada fila empieza en otro punto el bloque queda desalineado.
        esCompra
          ? [
              fila([
                [3, "Fecha de remisión", fecha(ingreso.fechaRemision)],
                [3, "Nota de remisión", ingreso.notaRemision ?? ""],
                [3, "Nº de factura", ingreso.numeroFactura ?? ""],
                [3, "Proveedor", proveedor],
              ]),
            ]
          : [
              fila([
                [3, "Tipo de ingreso", TIPO_INGRESO_LABEL[ingreso.tipo]],
                [
                  9,
                  ROTULO_ENTIDAD_ORIGEN[
                    ingreso.tipo as "DONACION" | "TRANSFERENCIA"
                  ],
                  ingreso.entidadOrigen ?? "",
                ],
              ]),
            ],
        [
          fila([
            [
              3,
              "Fecha del informe/acta",
              fecha(ingreso.fechaInformeConformidad),
            ],
            [
              3,
              esCompra
                ? "Informe/acta de conformidad"
                : "Acta de entrega/recepción",
              ingreso.informeConformidad ?? "",
            ],
            [
              6,
              "Responsable / Comisión de recepción",
              // Miembros ADICIONALES de la comisión (2026-12-15, Manual 4.2),
              // si los hay: el responsable sigue siendo quien firma.
              (ingreso.responsableConformidad?.nombre ?? "") +
                (ingreso.comision.length > 0
                  ? `  ·  Comisión: ${ingreso.comision.map((m) => m.nombre).join(", ")}`
                  : ""),
            ],
          ]),
        ],
        [
          fila([
            // Sin la sigla: el nombre solo.
            [
              esCompra ? 3 : 6,
              "Unidad solicitante",
              ingreso.unidadSolicitante?.nombre ?? "",
            ],
            ...(esCompra
              ? ([
                  [3, "Proceso Nº / C31", ingreso.procesoC31 ?? ""],
                  [3, "Certificación", ingreso.certificacion ?? ""],
                ] as [number, string, string][])
              : []),
            [
              esCompra ? 3 : 6,
              "Fuente de financiamiento",
              ingreso.fuenteFinanciamiento?.nombre ?? "",
            ],
          ]),
        ],
      ],
    },
    // Solo una línea fina bajo cada fila; la de arriba de todo no se dibuja.
    layout: {
      hLineWidth: (i) => (i === 0 ? 0 : 0.5),
      vLineWidth: () => 0,
      hLineColor: () => "#bbbbbb",
      paddingTop: () => 4,
      paddingBottom: () => 2,
      paddingLeft: () => 0,
      paddingRight: () => 0,
    },
    margin: [0, 10, 0, 0],
  }

  // Mismas columnas que el reporte del sistema anterior. El ancho flexible se
  // lo lleva la descripción; el resto es fijo y suma con ella los 724 pt útiles.
  const cabeceraDetalle: TableCell[] = [
    { text: "Nº", style: "th", alignment: "center" },
    { text: "Ítem", style: "th" },
    { text: "Partida", style: "th", alignment: "center" },
    { text: "Código", style: "th" },
    { text: "Unidad", style: "th", alignment: "center" },
    { text: "Cantidad", style: "th", alignment: "right" },
    { text: "P. unitario", style: "th", alignment: "right" },
    { text: "Total", style: "th", alignment: "right" },
  ]

  const detalle: Content = {
    table: {
      // La cabecera se repite sola en cada hoja cuando el detalle es largo.
      headerRows: 1,
      widths: [20, "*", 45, 80, 50, 58, 65, 68],
      body: [
        cabeceraDetalle,
        ...lineas.map((linea, indice): TableCell[] => [
          { text: String(indice + 1), alignment: "center" },
          {
            // La observación de la línea se imprime pegada a la descripción,
            // como en el sistema anterior: "BOTAS DE AGUA (COLOR NEGRO)".
            text: linea.observacion
              ? `${linea.item.descripcion} (${linea.observacion})`
              : linea.item.descripcion,
          },
          {
            text: linea.item.partida?.codigo ?? "",
            alignment: "center",
            noWrap: true,
          },
          { text: linea.item.codigo, noWrap: true },
          { text: linea.item.unidadMedida, alignment: "center" },
          { text: cantidad(linea.cantidad), alignment: "right" },
          { text: precio(linea.precio), alignment: "right" },
          { text: moneda(linea.subtotal), alignment: "right" },
        ]),
        [
          {
            text: "TOTAL Bs",
            colSpan: 7,
            alignment: "right",
            bold: true,
          },
          {},
          {},
          {},
          {},
          {},
          {},
          { text: moneda(total), alignment: "right", bold: true },
        ],
      ],
    },
    layout: {
      hLineWidth: () => 0.5,
      vLineWidth: () => 0.5,
      hLineColor: () => "#888888",
      vLineColor: () => "#888888",
      fillColor: (fila) => (fila === 0 ? "#eeeeee" : null),
      paddingTop: () => 3,
      paddingBottom: () => 3,
    },
    margin: [0, 10, 0, 0],
  }

  const literal: Content = {
    table: {
      widths: ["*"],
      body: [[{ text: montoALiteral(total), bold: true }]],
    },
    layout: {
      hLineWidth: () => 0.5,
      vLineWidth: () => 0.5,
      hLineColor: () => "#888888",
      vLineColor: () => "#888888",
    },
    margin: [0, 6, 0, 0],
  }

  // Observación y firmas en un solo recuadro, como el reporte anterior: el
  // texto arriba, espacio en blanco para firmar y sellar, y los cargos abajo.
  const observacionYFirmas: Content = {
    table: {
      widths: ["*"],
      body: [
        [{ text: "CONCEPTO:", bold: true, fontSize: 7 }],
        [{ text: ingreso.observacion ?? " " }],
        [
          {
            columns: FIRMAS.map((firma) => ({
              text: firma,
              alignment: "center" as const,
              bold: true,
            })),
            // El margen superior es el espacio para firmar (~30 mm).
            margin: [0, 85, 0, 2],
          },
        ],
      ],
    },
    layout: {
      // Todas las líneas, incluida la de abajo: el espacio para firmar y los
      // cargos van en la MISMA celda (separados por un margen), así que no hay
      // ninguna raya que suprimir entre ellos.
      hLineWidth: () => 0.8,
      vLineWidth: () => 0.8,
      hLineColor: () => "#000000",
      vLineColor: () => "#000000",
    },
    unbreakable: true,
    margin: [0, 8, 0, 0],
  }

  // El motivo va en un recuadro propio, con el mismo rótulo que la
  // observación y ANTES de ella: en una línea suelta al pie se perdía
  // (2026-10-30, pedido del usuario). Quién y cuándo va debajo, en chico.
  const avisoAnulacion: Content[] = anulado
    ? [
        {
          table: {
            widths: ["*"],
            body: [
              [{ text: "MOTIVO DE LA ANULACIÓN:", bold: true, fontSize: 7 }],
              [
                {
                  text: ingreso.motivoAnulacion || "—",
                  bold: true,
                  fontSize: 9,
                },
              ],
              [
                {
                  text: [
                    "Anulado",
                    ingreso.anuladoPor
                      ? ` por ${ingreso.anuladoPor.nombre}`
                      : "",
                    ingreso.anuladoEn
                      ? ` el ${fechaHora(ingreso.anuladoEn)}`
                      : "",
                  ],
                  fontSize: 7,
                  color: "#444444",
                },
              ],
            ],
          },
          layout: {
            hLineWidth: (fila: number) => (fila === 2 ? 0 : 0.8),
            vLineWidth: () => 0.8,
            hLineColor: () => "#000000",
            vLineColor: () => "#000000",
          },
          unbreakable: true,
          margin: [0, 8, 0, 0],
        },
      ]
    : []

  return {
    pageSize: "LETTER",
    pageOrientation: "landscape",
    pageMargins: [MARGEN, MARGEN, MARGEN, MARGEN],
    // El visor del navegador usa este título en la pestaña, y es el nombre que
    // propone al descargar.
    info: {
      title: `Nota de ingreso ${numero.replace("/", "-")}`,
      subject: `Ingreso de almacén ${numero} — ${ingreso.almacen.nombre}`,
      creator: "Sistema de almacenes INIAF",
    },
    watermark: anulado
      ? {
          text: "ANULADO",
          color: "#999999",
          opacity: 0.25,
          bold: true,
          angle: -30,
        }
      : undefined,
    defaultStyle: { font: "Helvetica", fontSize: 8, lineHeight: 1.1 },
    styles: {
      titulo: { fontSize: 11, bold: true },
      subtitulo: { fontSize: 9.5, bold: true, margin: [0, 1, 0, 0] },
      rotulo: { fontSize: 6, color: "#666666" },
      valor: { fontSize: 8.5, margin: [0, 1, 0, 0] },
      th: { bold: true, fontSize: 7.5 },
    },
    content: [
      encabezado,
      // Raya bajo el membrete, de margen a margen.
      {
        canvas: [
          { type: "line", x1: 0, y1: 0, x2: ANCHO_UTIL, y2: 0, lineWidth: 1.5 },
        ],
        margin: [0, 6, 0, 0],
      },
      datos,
      detalle,
      literal,
      ...avisoAnulacion,
      observacionYFirmas,
    ],
    footer: (paginaActual, totalPaginas) => ({
      columns: [
        {
          text:
            `Registrado por ${ingreso.registradoPor.nombre} el ${fechaHora(ingreso.createdAt)}` +
            ` · ${ingreso.almacen.nombre} · Sistema de almacenes INIAF`,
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
