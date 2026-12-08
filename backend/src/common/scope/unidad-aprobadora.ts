import { ConflictException } from '@nestjs/common';

import type { Prisma } from '../../generated/prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

type Lector = PrismaService | Prisma.TransactionClient;

/**
 * QuiÃ©n aprueba los pedidos de cada unidad (2026-12-04).
 *
 * Una unidad puede DELEGAR la aprobaciÃ³n en otra (`Unidad.unidadAprobadoraId`):
 * es para unidades de una sola persona, como Transparencia, donde la misma
 * persona serÃ­a solicitador y aprobador â€” autoaprobarse, observable por
 * auditorÃ­a. Sin delegaciÃ³n, aprueba el aprobador de la propia unidad.
 *
 * La regla vive SOLO acÃ¡: la usan el alcance y la bandeja del aprobador, el
 * permiso de aprobar/devolver, Â«con quiÃ©n estÃ¡ el pedidoÂ» y el destinatario
 * que nombra el diÃ¡logo de envÃ­o. Sin cadenas (lo valida UnidadesService), asÃ­
 * que alcanza con un salto.
 *
 * Y por encima de la unidad, la EXCEPCIÃ“N POR CUENTA (2026-12-08):
 * `Usuario.aprobadorId` del solicitante. Es para la persona que es aprobador
 * de su propia unidad y ademÃ¡s pide con su cuenta de solicitador: sus pedidos
 * los aprueba la cuenta elegida. Con valor, MANDA sobre la unidad.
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

/** Lo mismo para varias unidades a la vez: unidad â†’ unidad aprobadora. */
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
 * Las unidades cuyos pedidos aprueba el aprobador de `unidadId`: la suya â€”salvo
 * que la propia delegueâ€” mÃ¡s las que delegan en ella.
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

const cuentaAprobadorSelect = {
  id: true,
  nombre: true,
  cargo: true,
  usuario: true,
  activo: true,
  personaId: true,
  unidadId: true,
} as const;

/**
 * El aprobador ACTIVO de una unidad (el propio, o el de la unidad en la que
 * delega), o null si no tiene. Es Â«el de su unidadÂ», lo que rige para un
 * solicitador sin excepciÃ³n.
 */
export async function aprobadorDeUnidad(prisma: Lector, unidadId: number) {
  const aprobadora = await unidadAprobadoraDe(prisma, unidadId);
  return prisma.usuario.findFirst({
    where: { rol: 'aprobador', activo: true, unidadId: aprobadora },
    select: cuentaAprobadorSelect,
  });
}

/**
 * La cuenta que aprueba los pedidos de un solicitante: la que tiene asignada
 * (aunque hoy estÃ© inactiva: entonces el pedido espera), o si no, el aprobador
 * de su unidad. null = nadie.
 */
export async function aprobadorDeSolicitante(
  prisma: Lector,
  solicitanteId: number,
) {
  const s = await prisma.usuario.findUnique({
    where: { id: solicitanteId },
    select: {
      unidadId: true,
      aprobador: { select: cuentaAprobadorSelect },
    },
  });
  if (!s) return null;
  if (s.aprobador) return s.aprobador;
  return s.unidadId == null ? null : aprobadorDeUnidad(prisma, s.unidadId);
}

/**
 * QuÃ© pedidos le tocan a una cuenta aprobador (filtro de `Egreso`): los de los
 * solicitantes que la tienen asignada, mÃ¡s los de las unidades que aprueba
 * cuyos solicitantes NO tienen una excepciÃ³n.
 */
export async function filtroPedidosDeAprobador(
  prisma: Lector,
  aprobador: { id: number; unidadId: number | null },
) {
  const unidades =
    aprobador.unidadId == null
      ? []
      : await unidadesQueAprueba(prisma, aprobador.unidadId);
  return {
    OR: [
      { solicitante: { aprobadorId: aprobador.id } },
      { unidadId: { in: unidades }, solicitante: { aprobadorId: null } },
    ],
  };
}

/**
 * Sin aprobador no hay pedido (2026-12-07, pedido del usuario): todo
 * solicitante tiene que tener quien apruebe â€”el de su unidad, el de la unidad
 * en la que delega o el que tiene asignadoâ€”. Antes el pedido se enviaba igual
 * y quedaba esperando sin nadie que lo viera. Lo exigen crear y enviar
 * (tambiÃ©n el reenvÃ­o de un devuelto).
 */
export async function exigirAprobadorActivo(
  prisma: Lector,
  solicitanteId: number,
): Promise<void> {
  const aprobador = await aprobadorDeSolicitante(prisma, solicitanteId);
  if (!aprobador?.activo) {
    throw new ConflictException(
      aprobador
        ? `Tu aprobador (Â«${aprobador.usuario}Â») estÃ¡ dado de baja: no se pueden registrar ni enviar pedidos hasta que el administrador del sistema te asigne otro.`
        : 'Tu unidad no tiene un aprobador de unidad activo: no se pueden registrar ni enviar pedidos hasta que el administrador del sistema designe uno.',
    );
  }
}
