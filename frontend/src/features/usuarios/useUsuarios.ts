import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query"
import { toast } from "sonner"

import {
  activarUsuario,
  actualizarClaveInicial,
  actualizarUsuario,
  buscarPersonaPorCi,
  cambiarTitular,
  crearUsuario,
  listarTitulares,
  desactivarUsuario,
  listarUsuarios,
  obtenerClaveInicial,
  obtenerMiAprobador,
  restablecerClaveUsuario,
} from "@/features/usuarios/usuarios.api"
import { getApiErrorMessage } from "@/lib/api"

import type {
  CambiarTitularPayload,
  CreateUsuarioPayload,
  QueryUsuarios,
  UpdateUsuarioPayload,
} from "@/features/usuarios/usuarios.types"

export const usuariosKeys = {
  all: ["usuarios"] as const,
  lista: (query: QueryUsuarios) => ["usuarios", "lista", query] as const,
}

export function useUsuarios(query: QueryUsuarios) {
  return useQuery({
    queryKey: usuariosKeys.lista(query),
    queryFn: () => listarUsuarios(query),
    placeholderData: keepPreviousData,
  })
}

/**
 * Quién aprueba mis pedidos. Lo pide el diálogo que confirma el envío, para
 * nombrar a la persona que va a recibir la solicitud. `enabled` para no pedirlo
 * antes de abrir el diálogo: el resto de la pantalla no lo necesita.
 */
export function useMiAprobador(habilitado = true) {
  return useQuery({
    queryKey: ["usuarios", "mi-aprobador"],
    queryFn: obtenerMiAprobador,
    enabled: habilitado,
  })
}

const CLAVE_INICIAL_KEY = ["usuarios", "clave-inicial"] as const

/** La contraseña inicial vigente: la muestran el alta de usuarios y su diálogo. */
export function useClaveInicial(habilitado = true) {
  return useQuery({
    queryKey: CLAVE_INICIAL_KEY,
    queryFn: obtenerClaveInicial,
    enabled: habilitado,
  })
}

export function useActualizarClaveInicial() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: actualizarClaveInicial,
    onSuccess: (dato) => {
      queryClient.setQueryData(CLAVE_INICIAL_KEY, dato)
      toast.success("Contraseña inicial actualizada")
    },
    onError: (error) => toast.error(getApiErrorMessage(error)),
  })
}

export function useRestablecerClave() {
  const invalidar = useInvalidarUsuarios()
  return useMutation({
    mutationFn: restablecerClaveUsuario,
    onSuccess: (usuario) => {
      invalidar()
      toast.success(
        `Contraseña de "${usuario.usuario}" restablecida a la inicial`
      )
    },
    onError: (error) => toast.error(getApiErrorMessage(error)),
  })
}

function useInvalidarUsuarios() {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: usuariosKeys.all })
}

export function useCrearUsuario() {
  const invalidar = useInvalidarUsuarios()

  return useMutation({
    mutationFn: (payload: CreateUsuarioPayload) => crearUsuario(payload),
    onSuccess: (usuario) => {
      invalidar()
      toast.success(`Usuario "${usuario.usuario}" creado`)
    },
    // Los errores utiles vienen del backend (username en uso, ya hay un
    // aprobador en esa unidad, la unidad esta inactiva...): se muestran tal cual.
    onError: (error) => toast.error(getApiErrorMessage(error)),
  })
}

export function useActualizarUsuario() {
  const invalidar = useInvalidarUsuarios()

  return useMutation({
    mutationFn: ({ id, ...payload }: UpdateUsuarioPayload & { id: number }) =>
      actualizarUsuario(id, payload),
    onSuccess: (usuario) => {
      invalidar()
      toast.success(`Usuario "${usuario.usuario}" actualizado`)
    },
    onError: (error) => toast.error(getApiErrorMessage(error)),
  })
}

export function useDesactivarUsuario() {
  const invalidar = useInvalidarUsuarios()

  return useMutation({
    mutationFn: (id: number) => desactivarUsuario(id),
    onSuccess: (usuario) => {
      invalidar()
      toast.success(`Usuario "${usuario.usuario}" desactivado`)
    },
    onError: (error) => toast.error(getApiErrorMessage(error)),
  })
}

/** Historial de titulares de una cuenta. Se monta al abrir el panel. */
export function useTitulares(id: number) {
  return useQuery({
    queryKey: ["usuarios", "titulares", id],
    queryFn: () => listarTitulares(id),
  })
}

/**
 * La persona de un CI, mientras se tipea (el formulario pasa el valor ya
 * diferido). Sin CI no consulta.
 */
export function usePersonaPorCi(ci: string) {
  const limpio = ci.trim()
  return useQuery({
    queryKey: ["usuarios", "persona-por-ci", limpio.toUpperCase()],
    queryFn: () => buscarPersonaPorCi(limpio),
    enabled: limpio.length >= 3,
  })
}

export function useCambiarTitular() {
  const invalidar = useInvalidarUsuarios()
  return useMutation({
    mutationFn: ({ id, ...payload }: CambiarTitularPayload & { id: number }) =>
      cambiarTitular(id, payload),
    onSuccess: (usuario) => {
      invalidar()
      toast.success(`«${usuario.usuario}» ahora es de ${usuario.nombre}`)
    },
    onError: (error) => toast.error(getApiErrorMessage(error)),
  })
}

export function useActivarUsuario() {
  const invalidar = useInvalidarUsuarios()

  return useMutation({
    mutationFn: (id: number) => activarUsuario(id),
    onSuccess: (usuario) => {
      invalidar()
      toast.success(`Usuario "${usuario.usuario}" reactivado`)
    },
    onError: (error) => toast.error(getApiErrorMessage(error)),
  })
}
