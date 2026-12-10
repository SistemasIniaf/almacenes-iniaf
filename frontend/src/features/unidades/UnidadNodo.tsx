import {
  ChevronDown,
  ChevronRight,
  CornerDownRight,
  History,
  Pencil,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { IconAction } from "@/components/data/IconAction"
import { cn } from "@/lib/utils"

import type { UnidadArbol } from "@/features/unidades/unidades.types"
import type { Usuario } from "@/features/usuarios/usuarios.types"

interface UnidadNodoProps {
  unidad: UnidadArbol
  /** Profundidad visual (0 = raiz); solo afecta la sangria. */
  profundidad: number
  expandidos: Set<number>
  onToggle: (id: number) => void
  puedeEscribir: boolean
  onEditar: (unidad: UnidadArbol) => void
  onActivar: (unidad: UnidadArbol) => void
  onDesactivar: (unidad: UnidadArbol) => void
  /** Abre la historia de la unidad (la ven también quienes solo leen). */
  onHistorial: (unidad: UnidadArbol) => void
  /** id → unidad, para nombrar a la unidad que aprueba sus pedidos. */
  porId: Map<number, UnidadArbol>
  /** id de unidad → su aprobador activo, para nombrar la CUENTA que aprueba. */
  aprobadorDe: Map<number, Usuario>
}

export function UnidadNodo({
  unidad,
  profundidad,
  expandidos,
  onToggle,
  puedeEscribir,
  onEditar,
  onActivar,
  onDesactivar,
  onHistorial,
  porId,
  aprobadorDe,
}: UnidadNodoProps) {
  const tieneHijos = unidad.hijos.length > 0
  const aprobadora =
    unidad.unidadAprobadoraId != null
      ? porId.get(unidad.unidadAprobadoraId)
      : undefined
  // Quién aprueba sus pedidos: el aprobador de la unidad en la que delega, o
  // el PROPIO. Se muestra en todas las filas, igual que en el formulario.
  const aprobador = aprobadorDe.get(aprobadora?.id ?? unidad.id)
  const expandido = expandidos.has(unidad.id)

  return (
    <>
      <div
        className={cn(
          "flex items-center gap-2 border-b px-2 py-1.5 last:border-b-0 hover:bg-muted/50",
          !unidad.activo && "opacity-60"
        )}
        style={{ paddingLeft: `${profundidad * 1.5 + 0.5}rem` }}
      >
        {tieneHijos ? (
          <Button
            variant="ghost"
            size="sm"
            className="size-6 shrink-0 p-0"
            onClick={() => onToggle(unidad.id)}
            aria-label={expandido ? "Contraer" : "Expandir"}
            aria-expanded={expandido}
          >
            {expandido ? (
              <ChevronDown className="size-4" />
            ) : (
              <ChevronRight className="size-4" />
            )}
          </Button>
        ) : (
          // Hueco del mismo ancho que el chevron, para que las hojas no bailen.
          <span className="size-6 shrink-0" />
        )}

        <span className="flex-1 truncate text-sm font-medium">
          {unidad.nombre}
        </span>

        <Badge variant="outline" className="shrink-0 font-mono">
          {unidad.sigla}
        </Badge>

        {aprobador ? (
          <Badge
            variant="secondary"
            className="shrink-0"
            title={
              aprobadora
                ? `Delega: sus pedidos los aprueba ${aprobador.nombre}, aprobador de «${aprobadora.nombre}»`
                : `Sus pedidos los aprueba ${aprobador.nombre}, aprobador propio de la unidad`
            }
          >
            {/* La flecha distingue al aprobador PRESTADO de otra unidad. */}
            {aprobadora && <CornerDownRight className="size-3" />}
            Aprueba:{" "}
            {/* La cuenta en una etiqueta verde institucional: en el mismo tono
                que «Aprueba:» se perdía (pedido del usuario). */}
            <span className="rounded bg-primary px-1.5 py-px font-mono font-semibold text-primary-foreground">
              {aprobador.usuario}
            </span>
          </Badge>
        ) : aprobadora ? (
          // Delega en una unidad que hoy no tiene aprobador activo: sus
          // pedidos esperan, y eso se tiene que ver.
          <Badge
            variant="destructive"
            className="shrink-0"
            title={`Delega en «${aprobadora.nombre}», que no tiene aprobador activo: sus pedidos esperan`}
          >
            Aprueba: sin aprobador ({aprobadora.sigla})
          </Badge>
        ) : (
          unidad.activo && (
            <Badge
              variant="outline"
              className="shrink-0 text-muted-foreground"
              title="La unidad no tiene aprobador activo ni delega: sus pedidos esperan"
            >
              Sin aprobador
            </Badge>
          )
        )}

        {!unidad.activo && !puedeEscribir && (
          <Badge variant="destructive" className="shrink-0">
            Inactiva
          </Badge>
        )}

        <IconAction
          icono={History}
          etiqueta="Historial"
          onClick={() => onHistorial(unidad)}
        />

        {puedeEscribir && (
          <span className="flex shrink-0 items-center gap-0.5">
            {/* Switch de estado (2026-12-08, igual que usuarios): apagar
                confirma —cascadea a los hijos—, prender no. */}
            <Switch
              checked={unidad.activo}
              onCheckedChange={(prender) =>
                prender ? onActivar(unidad) : onDesactivar(unidad)
              }
              className="mx-1.5"
              title={unidad.activo ? "Desactivar" : "Activar"}
              aria-label={
                unidad.activo
                  ? `Desactivar ${unidad.nombre}`
                  : `Activar ${unidad.nombre}`
              }
            />
            <IconAction
              icono={Pencil}
              etiqueta="Editar"
              onClick={() => onEditar(unidad)}
            />
          </span>
        )}
      </div>

      {tieneHijos &&
        expandido &&
        unidad.hijos.map((hijo) => (
          <UnidadNodo
            key={hijo.id}
            unidad={hijo}
            profundidad={profundidad + 1}
            expandidos={expandidos}
            onToggle={onToggle}
            puedeEscribir={puedeEscribir}
            onEditar={onEditar}
            onActivar={onActivar}
            onDesactivar={onDesactivar}
            onHistorial={onHistorial}
            porId={porId}
            aprobadorDe={aprobadorDe}
          />
        ))}
    </>
  )
}
