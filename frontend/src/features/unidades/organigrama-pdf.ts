import {
  aplanar,
  contarUnidades,
  fechaDia,
  porGrupo,
} from "@/features/unidades/organigrama"
import { cargarPdfMake, logosMembrete, MARGEN_PDF } from "@/lib/pdf"
import {
  ALTO_MEMBRETE,
  membreteRepetido,
  pieReporte,
} from "@/lib/reporte-comun"

import type { NodoOrganigrama } from "@/features/unidades/unidades.types"
import type { TableCell, TDocumentDefinitions } from "pdfmake/interfaces"

/**
 * «ORGANIGRAMA DE UNIDADES AL dd/mm/aaaa»: la estructura COMO ERA al cierre de
 * ese día, reconstruida de la historia de las unidades (`UnidadVersion`). Una
 * tabla por grupo, con la jerarquía como sangría —un árbol dibujado en cajas
 * no entra en una hoja con 50 unidades—, la sigla y en quién delegaba la
 * aprobación. Sirve de anexo al cambio anual del MOF: «así estaba antes».
 */

export interface DatosOrganigrama {
  /** Día pedido, `AAAA-MM-DD`. */
  fecha: string
  unidades: NodoOrganigrama[]
  emitidoEn: Date
  usuario: string
}

export function nombreArchivoOrganigrama(datos: DatosOrganigrama): string {
  return `organigrama-${datos.fecha}.pdf`
}

export async function crearOrganigramaPdf(datos: DatosOrganigrama) {
  const pdfMake = await cargarPdfMake()
  return pdfMake.createPdf(await definicionOrganigrama(datos))
}

/**
 * Nº · Unidad · Sigla · Aprueba. pdfmake suma a cada columna su relleno (4 pt
 * por lado) y las rayas: 504 + 4 × 8 + 5 ≈ 541, dentro de los 544 útiles.
 */
const ANCHOS = [20, 290, 92, 102]
/** Sangría por nivel de la jerarquía, en pt. */
const SANGRIA = 12

const encabezado = (texto: string, alineacion = "left"): TableCell => ({
  text: texto,
  bold: true,
  fontSize: 7,
  fillColor: "#e8ece9",
  alignment: alineacion as "left",
})

async function definicionOrganigrama(
  datos: DatosOrganigrama
): Promise<TDocumentDefinitions> {
  const logos = await logosMembrete()
  const { fecha, unidades, emitidoEn, usuario } = datos
  const total = contarUnidades(unidades)

  const tablas = porGrupo(unidades).flatMap(([grupo, raices]) => {
    const filas = aplanar(raices)
    const cuerpo: TableCell[][] = [
      [
        encabezado("Nº", "center"),
        encabezado("UNIDAD"),
        encabezado("SIGLA"),
        encabezado("APRUEBA SUS PEDIDOS"),
      ],
      ...filas.map(({ nodo, nivel }, i): TableCell[] => [
        { text: String(i + 1), alignment: "center", color: "#666666" },
        {
          text: nodo.nombre,
          bold: nivel <= 1,
          margin: [nivel * SANGRIA, 0, 0, 0],
        },
        { text: nodo.sigla },
        {
          text: nodo.unidadAprobadora ? nodo.unidadAprobadora.sigla : "Propio",
          color: nodo.unidadAprobadora ? "#000000" : "#777777",
        },
      ]),
    ]
    return [
      {
        text: `${grupo} — ${filas.length} ${filas.length === 1 ? "unidad" : "unidades"}`,
        bold: true,
        fontSize: 9,
        margin: [0, 10, 0, 4] as [number, number, number, number],
      },
      {
        table: { headerRows: 1, widths: ANCHOS, body: cuerpo },
        layout: {
          hLineWidth: () => 0.5,
          vLineWidth: () => 0.5,
          hLineColor: () => "#bbbbbb",
          vLineColor: () => "#bbbbbb",
          paddingTop: () => 1.5,
          paddingBottom: () => 1.5,
        },
        fontSize: 7,
      },
    ]
  })

  return {
    pageSize: "LETTER",
    pageMargins: [MARGEN_PDF, MARGEN_PDF + ALTO_MEMBRETE, MARGEN_PDF, 40],
    header: membreteRepetido("ORGANIGRAMA DE UNIDADES", logos, emitidoEn, {
      leyenda: `AL: ${fechaDia(fecha)}`,
    }),
    footer: pieReporte(usuario, emitidoEn),
    defaultStyle: { font: "Helvetica", fontSize: 8 },
    content: [
      {
        text:
          total === 0
            ? "No había unidades registradas en esa fecha."
            : `${total} unidades activas al cierre del ${fechaDia(fecha)}, con el nombre, la sigla y la dependencia que tenían ese día.`,
        fontSize: 8,
        margin: [0, 6, 0, 0],
      },
      // Arriba y no al final: al pie caía sola en una hoja nueva.
      {
        text: "Reconstruido de la historia de las unidades registrada en el sistema: figuran las dadas de baja después de esa fecha y no las creadas después. «Aprueba sus pedidos»: Propio = su aprobador; una sigla = delega en esa unidad.",
        fontSize: 6.5,
        color: "#777777",
        margin: [0, 2, 0, 0],
      },
      ...tablas,
    ],
  }
}
