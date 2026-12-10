import { isRouteErrorResponse, useRouteError } from "react-router-dom"
import { SearchX, TriangleAlert } from "lucide-react"

import { Button } from "@/components/ui/button"

/**
 * Red de seguridad de TODO el router (`errorElement` de la raíz, 2026-12-10):
 * reemplaza la pantalla de desarrollo de React Router («Unexpected Application
 * Error!», en inglés). Atrapa una dirección inexistente fuera del sistema
 * (`/login` en vez de `/auth/login`) y cualquier error al dibujar una pantalla.
 *
 * Pantalla completa y sin depender de la sesión ni del layout: si lo que falló
 * es justamente eso, no puede volver a usarlo. Por eso los botones recargan
 * (`href`, no `Link`): arrancar de cero es lo más seguro después de un error.
 */
export function ErrorDeRuta() {
  const error = useRouteError()
  const noEncontrada = isRouteErrorResponse(error) && error.status === 404

  // El detalle queda en la consola para quien tenga que diagnosticarlo.
  if (!noEncontrada) console.error(error)

  const Icono = noEncontrada ? SearchX : TriangleAlert

  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-4 bg-background p-6 text-center">
      <Icono className="size-10 text-muted-foreground/60" />
      <div>
        <h1 className="text-xl font-semibold tracking-tight">
          {noEncontrada ? "Página no encontrada" : "Algo salió mal"}
        </h1>
        <p className="mt-1 max-w-md text-sm text-muted-foreground">
          {noEncontrada
            ? "La dirección no existe en el sistema. Revisá el enlace o volvé al inicio."
            : "La pantalla no se pudo mostrar. Probá recargarla; si vuelve a pasar, avisá al administrador del sistema."}
        </p>
      </div>
      <div className="flex gap-2">
        {!noEncontrada && (
          <Button variant="outline" onClick={() => window.location.reload()}>
            Recargar
          </Button>
        )}
        <Button asChild>
          <a href="/">Volver al inicio</a>
        </Button>
      </div>
    </div>
  )
}
