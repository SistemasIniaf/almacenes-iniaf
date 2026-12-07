import { ConflictException } from '@nestjs/common';

import type { Prisma } from '../../generated/prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

type Lector = PrismaService | Prisma.TransactionClient;

/**
 * Quién aprueba los pedidos de cada unidad (2026-12-04).
 *
 * Una unidad puede DELEGAR la aprobación en otra (`Unidad.unidadAprobadoraId`):
 * es para unidades de una sola persona, como Transparencia, donde la misma
 * persona sería solicitador y aprobador — autoaprobarse, observable por
 * auditoría. Sin delegación, aprueba el aprobador de la propia unidad.
 *
 * La regla vive SOLO acá: la usan el alcance y la bandeja del aprobador, el
 * permiso de aprobar/devolver, «con quién está el pedido» y el destinatario
 * que nombra el diálogo de envío. Sin cadenas (lo valida UnidadesService), así
 * que alcanza con un salto.
 */

/** La unidad cuyo aprobador decide los pedidos de `unidadId`. */
export async function unidadAprobadoraDe(
  prisma: Lector,
  unidadId: number,
): Promise<number> {
  const u = await prisma.unidad.findUnique({
    where: { id: unidadId },
    select: { unidadAprobadoraId: true },
  });
  return u?.unidadAprobadoraId ?? unidadId;
}

/** Lo mismo para varias unidades a la vez: unidad → unidad aprobadora. */
export async function unidadesAprobadorasDe(
  prisma: Lector,
  unidadIds: number[],
): Promise<Map<number, number>> {
  const filas = await prisma.unidad.findMany({
    where: { id: { in: [...new Set(unidadIds)] } },
    select: { id: true, unidadAprobadoraId: true },
  });
  const mapa = new Map<number, number>();
  for (const id of unidadIds) mapa.set(id, id);
  for (const f of filas) mapa.set(f.id, f.unidadAprobadoraId ?? f.id);
  return mapa;
}

/**
 * Las unidades cuyos pedidos aprueba el aprobador de `unidadId`: la suya —salvo
 * que la propia delegue— más las que delegan en ella.
 */
export async function unidadesQueAprueba(
  prisma: Lector,
  unidadId: number,
): Promise<number[]> {
  const [propia, delegadas] = await Promise.all([
    prisma.unidad.findUnique({
      where: { id: unidadId },
      select: { unidadAprobadoraId: true },
    }),
    prisma.unidad.findMany({
      where: { unidadAprobadoraId: unidadId },
      select: { id: true },
    }),
  ]);
  const ids = delegadas.map((d) => d.id);
  if (propia && propia.unidadAprobadoraId == null) ids.unshift(unidadId);
  return ids;
}

/**
 * Sin aprobador no hay pedido (2026-12-07, pedido del usuario): toda unidad
 * tiene que tener quien apruebe —el suyo o aquel en quien delega—. Antes el
 * pedido se enviaba igual y quedaba esperando sin nadie que lo viera. Lo
 * exigen crear y enviar (también el reenvío de un devuelto).
 */
export async function exigirAprobadorActivo(
  prisma: Lector,
  unidadId: number,
): Promise<void> {
  const aprobadora = await unidadAprobadoraDe(prisma, unidadId);
  const hay = await prisma.usuario.findFirst({
    where: { rol: 'aprobador', activo: true, unidadId: aprobadora },
    select: { id: true },
  });
  if (!hay) {
    throw new ConflictException(
      'Tu unidad no tiene un aprobador de unidad activo: no se pueden registrar ni enviar pedidos hasta que el administrador del sistema designe uno.',
    );
  }
}
