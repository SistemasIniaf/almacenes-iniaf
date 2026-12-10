import { Link, useLocation } from "react-router-dom"
import { SearchX } from "lucide-react"

import { Button } from "@/components/ui/button"

/**
 * Una dirección que no existe DENTRO del sistema (2026-12-10): un enlace mal
 * copiado, un favorito de una pantalla que cambió de nombre. Se dibuja dentro
 * del layout, con el menú a la vista, así el usuario sigue en el sistema y no
 * en una pantalla de error. Hermana del aviso de `RutaConPermiso`.
 *
 * Sin sesión no se llega acá: `ProtectedRoute` manda antes al login, y después
 * de entrar vuelve a esta dirección.
 */
export function PaginaNoEncontrada() {
  const { pathname } = useLocation()

  return (
    <div className="flex flex-col items-center justify-center gap-4 py-20 text-center">
      <SearchX className="size-10 text-muted-foreground/60" />
      <div>
        <h1 className="text-xl font-semibold tracking-tight">
          Página no encontrada
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          La dirección{" "}
          <code className="rounded bg-muted px-1.5 py-0.5 text-xs">
            {pathname}
          </code>{" "}
          no existe en el sistema. Revisá el enlace o volvé al inicio.
        </p>
      </div>
      <Button asChild variant="outline">
        <Link to="/">Volver al inicio</Link>
      </Button>
    </div>
  )
}
