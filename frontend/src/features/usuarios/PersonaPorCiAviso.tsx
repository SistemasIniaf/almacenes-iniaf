import { UserCheck } from "lucide-react"

import { Button } from "@/components/ui/button"
import { ROL_LABEL } from "@/features/auth/lib/auth.types"
import { usePersonaPorCi } from "@/features/usuarios/useUsuarios"
import { useDebouncedValue } from "@/hooks/use-debounced-value"

interface PersonaPorCiAvisoProps {
  /** El CI tal como se está tipeando (el componente lo difiere). */
  ci: string
  /** El nombre que tiene el formulario ahora. */
  nombre: string
  /** Al editar: la persona de la propia cuenta, que no hay que «encontrar». */
  personaPropiaId?: number
  /** Copia el nombre registrado al formulario. */
  onUsarNombre: (nombre: string) => void
  /**
   * `vincular`: al crear o cambiar de titular, encontrarla es lo esperado (la
   * cuenta se liga a esa persona). `corregir`: al editar, el CI de otra persona
   * no se puede usar, porque sería cambiar de persona y no corregir.
   */
  modo: "vincular" | "corregir"
}

/**
 * Reconoce a la persona por su CI mientras se tipea (2026-12-07). Es lo que
 * evita cargar dos veces a la misma persona: si ya tiene otra cuenta, se
 * muestran sus cuentas y se ofrece usar su nombre tal como está registrado
 * (el backend exige que coincida).
 */
export function PersonaPorCiAviso({
  ci,
  nombre,
  personaPropiaId,
  onUsarNombre,
  modo,
}: PersonaPorCiAvisoProps) {
  const ciDiferido = useDebouncedValue(ci)
  const { data: persona } = usePersonaPorCi(ciDiferido)

  // El CI diferido va ~300 ms atrás de lo tipeado: al vaciar el campo (pasar a
  // «Nueva persona») seguía mostrando un instante a la persona del CI anterior.
  // Solo se habla del CI que está escrito AHORA.
  const vigente = ciDiferido.trim().toUpperCase() === ci.trim().toUpperCase()
  if (!vigente || !persona || persona.id === personaPropiaId) return null

  const cuentas = persona.cuentas
    .map(
      (c) => `${c.usuario} (${ROL_LABEL[c.rol]}${c.activo ? "" : ", inactiva"})`
    )
    .join(", ")

  if (modo === "corregir") {
    return (
      <p className="text-sm text-destructive sm:col-span-2">
        El CI {persona.ci} ya es de {persona.nombre}. Si este puesto pasa a esa
        persona, elegí «Nueva persona» en Titular.
      </p>
    )
  }

  const coincide = nombre.trim().toUpperCase() === persona.nombre

  return (
    <div className="flex items-start gap-2 rounded-md border bg-muted/30 p-3 text-sm sm:col-span-2">
      <UserCheck className="mt-0.5 size-4 shrink-0 text-primary" />
      <div className="flex flex-1 flex-col gap-1">
        <p>
          <span className="font-medium">{persona.nombre}</span> ya está
          registrada con este CI
          {cuentas ? `: ${cuentas}` : ""}. La cuenta queda ligada a esa misma
          persona.
        </p>
        {!coincide && (
          <div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => onUsarNombre(persona.nombre)}
            >
              Usar su nombre registrado
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}
