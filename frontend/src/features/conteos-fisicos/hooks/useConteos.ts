import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query"
import { toast } from "sonner"

import {
  crearConteo,
  listarConteos,
  obtenerConteo,
  reingresarSobrante,
  resolverFaltante,
} from "@/features/conteos-fisicos/conteos.api"
import { etiquetaNumero } from "@/features/conteos-fisicos/conteos.types"
import { getApiErrorMessage } from "@/lib/api"

import type {
  CreateConteoPayload,
  QueryConteos,
  ReingresarSobrantePayload,
  ResolverFaltantePayload,
} from "@/features/conteos-fisicos/conteos.types"

export const conteosKeys = {
  all: ["conteos-fisicos"] as const,
  lista: (query: QueryConteos) => ["conteos-fisicos", "lista", query] as const,
  detalle: (id: number) => ["conteos-fisicos", "detalle", id] as const,
}

export function useConteos(query: QueryConteos) {
  return useQuery({
    queryKey: conteosKeys.lista(query),
    queryFn: () => listarConteos(query),
    placeholderData: keepPreviousData,
  })
}

export function useConteo(id: number | undefined) {
  return useQuery({
    queryKey: conteosKeys.detalle(id ?? 0),
    queryFn: () => obtenerConteo(id as number),
    enabled: id != null,
  })
}

export function useCrearConteo() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: CreateConteoPayload) => crearConteo(payload),
    onSuccess: (conteo) => {
      void queryClient.invalidateQueries({ queryKey: conteosKeys.all })
      toast.success(`Conteo ${etiquetaNumero(conteo)} registrado`)
    },
    onError: (error) => toast.error(getApiErrorMessage(error)),
  })
}

export function useReingresarSobrante(conteoId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: ReingresarSobrantePayload) =>
      reingresarSobrante(conteoId, payload),
    onSuccess: () => {
      // Crea un ingreso real: todo lo que muestra stock queda viejo.
      // La ficha del conteo muestra lo ya reingresado.
      for (const clave of ["stock", "kardex", "ingresos", ...conteosKeys.all]) {
        void queryClient.invalidateQueries({ queryKey: [clave] })
      }
      toast.success("Sobrante reingresado")
    },
    onError: (error) => toast.error(getApiErrorMessage(error)),
  })
}

export function useResolverFaltante(conteoId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      detalleId,
      ...payload
    }: ResolverFaltantePayload & { detalleId: number }) =>
      resolverFaltante(conteoId, detalleId, payload),
    onSuccess: (conteo) => {
      // No mueve stock: solo cambia la ficha del conteo.
      queryClient.setQueryData(conteosKeys.detalle(conteoId), conteo)
      void queryClient.invalidateQueries({ queryKey: conteosKeys.all })
      toast.success("Faltante resuelto")
    },
    onError: (error) => toast.error(getApiErrorMessage(error)),
  })
}
