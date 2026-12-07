import { ConflictException } from '@nestjs/common';

import type { Prisma } from '../../generated/prisma/client';

/**
 * Quien FIRMA un documento: la persona que ocupaba la cuenta en ese momento
 * (2026-12-07). Las cuentas de puesto (`resp.nacional`, `aprob.upgi`, admin)
 * pasan de una persona a otra, asi que cada documento guarda, ademas de la
 * cuenta, la ASIGNACION de quien actuo (ver `AsignacionUsuario`). Lo que se
 * muestra e imprime sale de ahi: un cambio de titular no reescribe lo emitido.
 */

type Tx = Pick<Prisma.TransactionClient, 'asignacionUsuario'>;

/**
 * Id de la asignacion VIGENTE de una cuenta (hay una sola, indice parcial
 * `uq_asignacion_vigente_por_usuario`). Se llama dentro de la transaccion que
 * graba la accion, junto con el id de la cuenta.
 */
export async function asignacionVigente(
  tx: Tx,
  usuarioId: number,
): Promise<number> {
  const asignacion = await tx.asignacionUsuario.findFirst({
    where: { usuarioId, hasta: null },
    select: { id: true },
  });
  if (!asignacion) {
    // No deberia pasar: toda cuenta nace con su asignacion.
    throw new ConflictException(
      'Tu cuenta no tiene un titular asignado: avisá al administrador',
    );
  }
  return asignacion.id;
}

/**
 * Select de una asignacion para mostrar al firmante. Va en lugar del select de
 * la cuenta (`registradoPor: { select: … }` → `registradoPorAsignacion: FIRMA`)
 * y `conFirmantes` lo devuelve con la forma de siempre.
 */
export const FIRMA = {
  select: {
    usuarioId: true,
    cargo: true,
    persona: { select: { nombre: true } },
    usuario: { select: { usuario: true } },
  },
} as const;

interface AsignacionFirma {
  usuarioId: number;
  cargo: string | null;
  persona: { nombre: string };
  usuario: { usuario: string };
}

/** `{ id, nombre, cargo, usuario }`: la forma que la API devolvia de la cuenta. */
export interface Firmante {
  id: number;
  nombre: string;
  cargo: string | null;
  usuario: string;
}

const SUFIJO = 'Asignacion';

function esObjetoPlano(v: unknown): v is Record<string, unknown> {
  return (
    v !== null &&
    typeof v === 'object' &&
    Object.getPrototypeOf(v) === Object.prototype
  );
}

function aFirmante(a: AsignacionFirma): Firmante {
  return {
    id: a.usuarioId,
    nombre: a.persona.nombre,
    cargo: a.cargo,
    usuario: a.usuario.usuario,
  };
}

/**
 * Recorre una respuesta y reemplaza cada `xxxAsignacion` (seleccionada con
 * `FIRMA`) por `xxx` con la forma de un firmante. Asi el frontend sigue leyendo
 * `registradoPor.nombre`, `historial[].usuario.nombre`, etc., pero el nombre
 * es el de quien firmo, no el del titular de hoy.
 *
 * Solo entra en objetos PLANOS: Date y Decimal quedan como estan.
 */
type ConFirmantes<T> = T extends (infer U)[]
  ? ConFirmantes<U>[]
  : T extends Date | Prisma.Decimal
    ? T
    : T extends object
      ? {
          [
            K in keyof T as K extends `${infer B}Asignacion` ? B : K
          ]: K extends `${string}Asignacion`
            ? T[K] extends null
              ? null
              : null extends T[K]
                ? Firmante | null
                : Firmante
            : ConFirmantes<T[K]>;
        }
      : T;

export function conFirmantes<T>(valor: T): ConFirmantes<T> {
  if (Array.isArray(valor)) {
    return (valor as unknown[]).map((v) => conFirmantes(v)) as ConFirmantes<T>;
  }
  if (!esObjetoPlano(valor)) return valor as ConFirmantes<T>;

  const salida: Record<string, unknown> = {};
  for (const [clave, v] of Object.entries(valor)) {
    if (clave.endsWith(SUFIJO) && clave.length > SUFIJO.length) {
      const base = clave.slice(0, -SUFIJO.length);
      salida[base] = v == null ? null : aFirmante(v as AsignacionFirma);
    } else {
      salida[clave] = conFirmantes(v);
    }
  }
  return salida as ConFirmantes<T>;
}
