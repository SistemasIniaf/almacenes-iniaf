import { ConflictException } from '@nestjs/common';

import type { Prisma } from '../../generated/prisma/client';

/**
 * VERSIONES DE UNIDAD (2026-12-10). El organigrama cambia cada año, y lo ya
 * emitido no puede cambiar con él: cada pedido e ingreso guarda, además de la
 * unidad, la VERSION vigente al emitirse (ver `UnidadVersion` en el schema).
 * Es el mismo criterio que las firmas (`common/firma`): lo que se muestra e
 * imprime sale de ahí, así que un renombre no reescribe lo anterior.
 */

type TxVersion = Pick<Prisma.TransactionClient, 'unidadVersion'>;
type TxAbrir = Pick<Prisma.TransactionClient, 'unidadVersion' | 'unidad'>;

/** Id de la versión VIGENTE de una unidad (hay una sola, índice parcial). */
export async function versionVigenteUnidad(
  tx: TxVersion,
  unidadId: number,
): Promise<number> {
  const version = await tx.unidadVersion.findFirst({
    where: { unidadId, hasta: null },
    select: { id: true },
  });
  if (!version) {
    // No debería pasar: toda unidad nace con su versión.
    throw new ConflictException(
      'La unidad no tiene una versión vigente: avisá al administrador',
    );
  }
  return version.id;
}

/** Quién hizo el cambio: la cuenta y la persona que la ocupaba. */
export interface AutorCambio {
  usuarioId: number;
  asignacionId: number;
}

/**
 * Cierra la versión vigente de cada unidad y abre otra con lo que la unidad
 * tiene AHORA en la tabla. Se llama dentro de la misma transacción, DESPUÉS de
 * escribir la unidad. Una unidad cuya foto no cambió no abre versión nueva:
 * así una cascada que no la tocó de verdad no ensucia su historia.
 */
export async function abrirVersiones(
  tx: TxAbrir,
  unidadIds: number[],
  motivo: string | null,
  autor: AutorCambio | null,
  ahora = new Date(),
): Promise<void> {
  if (unidadIds.length === 0) return;
  const unidades = await tx.unidad.findMany({
    where: { id: { in: unidadIds } },
    select: {
      id: true,
      nombre: true,
      sigla: true,
      grupo: true,
      activo: true,
      padreId: true,
      unidadAprobadoraId: true,
    },
  });
  const vigentes = await tx.unidadVersion.findMany({
    where: { unidadId: { in: unidadIds }, hasta: null },
  });
  const vigentePorUnidad = new Map(vigentes.map((v) => [v.unidadId, v]));

  for (const u of unidades) {
    const vigente = vigentePorUnidad.get(u.id);
    if (
      vigente &&
      vigente.nombre === u.nombre &&
      vigente.sigla === u.sigla &&
      vigente.grupo === u.grupo &&
      vigente.activo === u.activo &&
      vigente.padreId === u.padreId &&
      vigente.unidadAprobadoraId === u.unidadAprobadoraId
    ) {
      continue;
    }
    if (vigente) {
      await tx.unidadVersion.update({
        where: { id: vigente.id },
        data: { hasta: ahora },
      });
    }
    await tx.unidadVersion.create({
      data: {
        unidadId: u.id,
        nombre: u.nombre,
        sigla: u.sigla,
        grupo: u.grupo,
        activo: u.activo,
        padreId: u.padreId,
        unidadAprobadoraId: u.unidadAprobadoraId,
        desde: ahora,
        motivo,
        registradoPorId: autor?.usuarioId ?? null,
        registradoPorAsignacionId: autor?.asignacionId ?? null,
      },
    });
  }
}

/**
 * Select de una versión para mostrar la unidad de un documento. Va en lugar
 * del select de la unidad (`unidad: { select: … }` → `unidadVersion:
 * UNIDAD_EMITIDA`) y `conUnidadesEmitidas` la devuelve con la forma de siempre.
 */
export const UNIDAD_EMITIDA = {
  select: { unidadId: true, nombre: true, sigla: true },
} as const;

/** `{ id, nombre, sigla }`: la forma que la API devolvía de la unidad. */
export interface UnidadEmitida {
  id: number;
  nombre: string;
  sigla: string;
}

/** Relación de versión → clave con la que sale en la respuesta. */
const CLAVES = {
  unidadVersion: 'unidad',
  unidadSolicitanteVersion: 'unidadSolicitante',
} as const;
type Claves = typeof CLAVES;

type ConUnidades<T> = T extends (infer U)[]
  ? ConUnidades<U>[]
  : T extends Date | Prisma.Decimal
    ? T
    : T extends object
      ? {
          [
            K in keyof T as K extends keyof Claves ? Claves[K] : K
          ]: K extends keyof Claves
            ? T[K] extends null
              ? null
              : null extends T[K]
                ? UnidadEmitida | null
                : UnidadEmitida
            : ConUnidades<T[K]>;
        }
      : T;

function esObjetoPlano(v: unknown): v is Record<string, unknown> {
  return (
    v !== null &&
    typeof v === 'object' &&
    Object.getPrototypeOf(v) === Object.prototype
  );
}

/**
 * Recorre una respuesta y reemplaza `unidadVersion` / `unidadSolicitanteVersion`
 * (seleccionadas con `UNIDAD_EMITIDA`) por `unidad` / `unidadSolicitante`, con
 * el nombre y la sigla que tenía la unidad al emitirse el documento. El
 * frontend sigue leyendo `egreso.unidad.nombre` sin enterarse.
 */
export function conUnidadesEmitidas<T>(valor: T): ConUnidades<T> {
  if (Array.isArray(valor)) {
    return (valor as unknown[]).map((v) =>
      conUnidadesEmitidas(v),
    ) as ConUnidades<T>;
  }
  if (!esObjetoPlano(valor)) return valor as ConUnidades<T>;

  const salida: Record<string, unknown> = {};
  for (const [clave, v] of Object.entries(valor)) {
    if (clave in CLAVES) {
      const base = CLAVES[clave as keyof Claves];
      const version = v as { unidadId: number; nombre: string; sigla: string };
      salida[base] =
        v == null
          ? null
          : {
              id: version.unidadId,
              nombre: version.nombre,
              sigla: version.sigla,
            };
    } else {
      salida[clave] = conUnidadesEmitidas(v);
    }
  }
  return salida as ConUnidades<T>;
}
