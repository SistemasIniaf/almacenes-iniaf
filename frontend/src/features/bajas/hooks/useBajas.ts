import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query"
import { toast } from "sonner"

import {
  crearBaja,
  listarBajas,
  lotesDeAlmacen,
  obtenerBaja,
} from "@/features/bajas/bajas.api"
import { etiquetaNumero } from "@/features/bajas/bajas.types"
import { getApiErrorMessage } from "@/lib/api"

import type { CreateBajaPayload, QueryBajas } from "@/features/bajas/bajas.types"

export const bajasKeys = {
  all: ["bajas"] as const,
  lista: (query: QueryBajas) => ["bajas", "lista", query] as const,
  detalle: (id: number) => ["bajas", "detalle", id] as const,
  lotes: (almacenId: number) => ["bajas", "lotes", almacenId] as const,
}

export function useBajas(query: QueryBajas) {
  return useQuery({
    queryKey: bajasKeys.lista(query),
    queryFn: () => listarBajas(query),
    placeholderData: keepPreviousData,
  })
}

export function useBaja(id: number | undefined) {
  return useQuery({
    queryKey: bajasKeys.detalle(id ?? 0),
    queryFn: () => obtenerBaja(id as number),
    enabled: id != null,
  })
}

export function useLotesDeAlmacen(almacenId: number | undefined) {
  return useQuery({
    queryKey: bajasKeys.lotes(almacenId ?? 0),
    queryFn: () => lotesDeAlmacen(almacenId as number),
    enabled: almacenId != null,
    // El disponible cambia con cada pedido: siempre fresco al elegir almacén.
    staleTime: 0,
  })
}

export function useCrearBaja() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: CreateBajaPayload) => crearBaja(payload),
    onSuccess: (baja) => {
      // Reduce el saldo de un lote: todo lo que muestra stock queda viejo.
      for (const clave of ["bajas", "stock", "kardex"]) {
        void queryClient.invalidateQueries({ queryKey: [clave] })
      }
      toast.success(`Baja ${etiquetaNumero(baja)} registrada`)
    },
    onError: (error) => toast.error(getApiErrorMessage(error)),
  })
}
