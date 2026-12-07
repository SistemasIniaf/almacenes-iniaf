import { useForm, useWatch } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { Loader2, TriangleAlert } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { InputField } from "@/components/form/InputField"
import { TextareaField } from "@/components/form/TextareaField"
import { PersonaPorCiAviso } from "@/features/usuarios/PersonaPorCiAviso"
import { cambiarTitularSchema } from "@/features/usuarios/usuarios.schema.titular"
import { requiereCargo } from "@/features/usuarios/usuarios.types"
import { useCambiarTitular } from "@/features/usuarios/useUsuarios"

import type { CambiarTitularValues } from "@/features/usuarios/usuarios.schema.titular"
import type { Usuario } from "@/features/usuarios/usuarios.types"

interface CambiarTitularDialogProps {
  usuario: Usuario
  onClose: () => void
  /** Tras el cambio: la página ofrece copiar los datos de acceso. */
  onCambiado: (usuario: Usuario) => void
}

/**
 * Pasa una cuenta de PUESTO a otra persona (2026-12-07): `resp.nacional` deja
 * de ser de Mayra y pasa a Juan. No es editar el nombre: lo que Mayra firmó
 * sigue a su nombre, y queda el historial de quién ocupó el puesto y cuándo.
 */
export function CambiarTitularDialog({
  usuario,
  onClose,
  onCambiado,
}: CambiarTitularDialogProps) {
  const cambiar = useCambiarTitular()
  const exigeCargo = requiereCargo(usuario.rol)

  const { control, handleSubmit, setValue } = useForm<CambiarTitularValues>({
    resolver: zodResolver(cambiarTitularSchema(exigeCargo)),
    defaultValues: {
      ci: "",
      nombre: "",
      // El cargo suele ser el del puesto: se propone el actual.
      cargo: usuario.cargo ?? "",
      motivo: "",
    },
  })
  const ci = useWatch({ control, name: "ci" })
  const nombre = useWatch({ control, name: "nombre" })

  async function onSubmit(valores: CambiarTitularValues) {
    try {
      const actualizado = await cambiar.mutateAsync({
        id: usuario.id,
        ci: valores.ci,
        nombre: valores.nombre,
        cargo: valores.cargo || null,
        motivo: valores.motivo || null,
      })
      onCambiado(actualizado)
    } catch {
      // El toast de error lo emite la mutación.
    }
  }

  return (
    <Dialog open onOpenChange={(abierto) => !abierto && onClose()}>
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Cambiar titular de «{usuario.usuario}»</DialogTitle>
          <DialogDescription>
            Hoy es de <span className="font-medium">{usuario.nombre}</span>.
            Cargá a la persona que ocupa el puesto desde ahora.
          </DialogDescription>
        </DialogHeader>

        <div className="flex items-start gap-2 rounded-md border border-amber-500/40 bg-amber-500/5 p-3 text-sm">
          <TriangleAlert className="mt-0.5 size-4 shrink-0 text-amber-600" />
          <ul className="list-disc space-y-1 pl-4">
            <li>
              Lo que {usuario.nombre} ya firmó queda a su nombre: no cambia
              ningún documento.
            </li>
            <li>
              Los pedidos que esperan en esta cuenta pasan a la persona nueva.
            </li>
            <li>
              La contraseña vuelve a la inicial y se cierran las sesiones
              abiertas de {usuario.nombre}.
            </li>
          </ul>
        </div>

        <form
          onSubmit={handleSubmit(onSubmit)}
          className="grid grid-cols-1 gap-4 sm:grid-cols-2"
        >
          <InputField
            name="ci"
            label="CI"
            control={control}
            placeholder="4567890 LP"
            autoComplete="off"
            disabled={cambiar.isPending}
          />
          <InputField
            name="nombre"
            label="Nombre completo"
            control={control}
            disabled={cambiar.isPending}
          />
          <PersonaPorCiAviso
            ci={ci}
            nombre={nombre}
            modo="vincular"
            onUsarNombre={(registrado) =>
              setValue("nombre", registrado, { shouldValidate: true })
            }
          />
          <InputField
            name="cargo"
            label="Cargo"
            control={control}
            required={exigeCargo}
            disabled={cambiar.isPending}
            className="sm:col-span-2"
          />
          <TextareaField
            name="motivo"
            label="Motivo"
            control={control}
            required={false}
            rows={2}
            maxLength={300}
            placeholder="Ej.: rotación de personal, renuncia, designación…"
            disabled={cambiar.isPending}
            className="sm:col-span-2"
          />

          <DialogFooter className="sm:col-span-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={cambiar.isPending}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={cambiar.isPending}>
              {cambiar.isPending && <Loader2 className="size-4 animate-spin" />}
              Cambiar titular
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
