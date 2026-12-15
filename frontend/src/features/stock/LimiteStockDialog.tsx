import { useState } from "react"
import { Loader2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useSetLimiteStock } from "@/features/stock/useStock"
import {
  completarDecimales,
  decimalesEscritos,
  numeroAInterno,
  numeroAPantalla,
} from "@/lib/formato"

import type { ItemStock } from "@/features/stock/stock.types"

/**
 * Mínimo/máximo de un ítem en un almacén (2026-12-15, Art. 5.4 del Manual de
 * Administración de Almacenes). Los dos campos son independientes: dejar uno
 * vacío lo limpia (no lo deja como estaba) — el PUT siempre manda la foto
 * completa, no un parche.
 */
export function LimiteStockDialog({
  item,
  almacenId,
  onClose,
}: {
  item: ItemStock
  almacenId: number
  onClose: () => void
}) {
  const [minimo, setMinimo] = useState(item.stockMinimo ?? "")
  const [maximo, setMaximo] = useState(item.stockMaximo ?? "")
  const setLimite = useSetLimiteStock()

  const errorMinimo =
    minimo.trim() !== "" &&
    (!Number.isFinite(Number(minimo)) ||
      Number(minimo) < 0 ||
      decimalesEscritos(minimo) > 2)
      ? "Tiene que ser un número válido, mayor o igual a 0"
      : null
  const errorMaximo =
    maximo.trim() !== "" &&
    (!Number.isFinite(Number(maximo)) ||
      Number(maximo) < 0 ||
      decimalesEscritos(maximo) > 2)
      ? "Tiene que ser un número válido, mayor o igual a 0"
      : null
  const errorRelacion =
    !errorMinimo &&
    !errorMaximo &&
    minimo.trim() !== "" &&
    maximo.trim() !== "" &&
    Number(maximo) < Number(minimo)
      ? "El máximo no puede ser menor que el mínimo"
      : null

  const faltante = errorMinimo ?? errorMaximo ?? errorRelacion

  function guardar() {
    setLimite.mutate(
      {
        itemId: item.id,
        almacenId,
        stockMinimo: minimo.trim() === "" ? null : Number(minimo),
        stockMaximo: maximo.trim() === "" ? null : Number(maximo),
      },
      { onSuccess: onClose }
    )
  }

  return (
    <Dialog open onOpenChange={(abierto) => !abierto && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Configurar límites</DialogTitle>
          <DialogDescription>
            {item.descripcion} ({item.codigo}) — solo rigen para este almacén.
            Dejar un campo vacío borra ese límite.
          </DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="stock-minimo">Mínimo</Label>
            <Input
              id="stock-minimo"
              type="text"
              inputMode="decimal"
              autoComplete="off"
              value={numeroAPantalla(minimo)}
              onChange={(e) => setMinimo(numeroAInterno(e.target.value))}
              onBlur={() => {
                if (minimo.trim() === "" || errorMinimo) return
                setMinimo(completarDecimales(minimo, 2))
              }}
              aria-invalid={errorMinimo != null}
            />
            {errorMinimo && (
              <span className="text-xs text-destructive">{errorMinimo}</span>
            )}
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="stock-maximo">Máximo</Label>
            <Input
              id="stock-maximo"
              type="text"
              inputMode="decimal"
              autoComplete="off"
              value={numeroAPantalla(maximo)}
              onChange={(e) => setMaximo(numeroAInterno(e.target.value))}
              onBlur={() => {
                if (maximo.trim() === "" || errorMaximo) return
                setMaximo(completarDecimales(maximo, 2))
              }}
              aria-invalid={errorMaximo != null}
            />
            {errorMaximo && (
              <span className="text-xs text-destructive">{errorMaximo}</span>
            )}
          </div>
          {errorRelacion && (
            <span className="col-span-2 text-xs text-destructive">
              {errorRelacion}
            </span>
          )}
        </div>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={onClose}
            disabled={setLimite.isPending}
          >
            Cancelar
          </Button>
          <Button
            disabled={faltante != null || setLimite.isPending}
            onClick={guardar}
          >
            {setLimite.isPending && <Loader2 className="size-4 animate-spin" />}
            Guardar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
