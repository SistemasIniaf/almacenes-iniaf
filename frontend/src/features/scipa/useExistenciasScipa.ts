import { useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { toast } from "sonner"

import { useAuth } from "@/features/auth/hooks/useAuth"
import { obtenerExistenciasScipa } from "@/features/scipa/scipa.api"
import { abrirPestanaPdf, mostrarPdf } from "@/lib/pdf"

import type { DatosReporteScipa } from "@/features/scipa/lib/existencias-scipa-pdf"
import type { ExistenciaScipa } from "@/features/scipa/scipa.types"

export type FormatoReporte = "pdf" | "excel"

export function useExistenciasScipa() {
  return useQuery({
    queryKey: ["scipa", "existencias"],
    queryFn: obtenerExistenciasScipa,
    // Es otro sistema y cada consulta viaja por la red: no se repite al volver
    // a la pestaña. Para lo último está el botón «Actualizar».
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
    // Sin reintentos: un 502 es SCIPA caído o con error, y el backend ya espera
    // hasta 15 s por intento — tres reintentos dejaban el botón girando casi un
    // minuto antes de avisar. El que quiera reintentar tiene el botón.
    retry: false,
  })
}

/**
 * Reporte de lo que se ve en pantalla (ya filtrado): se arma con las filas que
 * la página ya tiene, sin volver a consultar a SCIPA — así el papel dice
 * exactamente lo mismo que la tabla.
 */
export function useReporteScipa() {
  const [generando, setGenerando] = useState(false)
  const { user } = useAuth()

  async function generar(
    filas: ExistenciaScipa[],
    almacen: string | null,
    consultadoEn: Date,
    formato: FormatoReporte
  ) {
    // La pestaña se abre DENTRO del gesto del clic (ver `abrirPestanaPdf`).
    const ventana = formato === "pdf" ? abrirPestanaPdf() : null
    setGenerando(true)
    try {
      const datos: DatosReporteScipa = {
        filas,
        almacen,
        consultadoEn,
        emitidoEn: new Date(),
        usuario: user?.nombre ?? "—",
      }
      if (formato === "excel") {
        const { descargarExistenciasScipaExcel } =
          await import("@/features/scipa/lib/existencias-scipa-excel")
        await descargarExistenciasScipaExcel(datos)
        return
      }
      const { crearExistenciasScipaPdf, nombreArchivoScipa } =
        await import("@/features/scipa/lib/existencias-scipa-pdf")
      await mostrarPdf(
        ventana,
        await crearExistenciasScipaPdf(datos),
        nombreArchivoScipa(datos, "pdf")
      )
    } catch (error) {
      ventana?.close()
      toast.error(
        error instanceof Error
          ? error.message
          : "No se pudo generar el reporte de existencias SCIPA"
      )
    } finally {
      setGenerando(false)
    }
  }

  return { generar, generando }
}
