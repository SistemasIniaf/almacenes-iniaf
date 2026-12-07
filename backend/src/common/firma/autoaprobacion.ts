import { Rol } from '../../generated/prisma/enums';
import type { PrismaService } from '../../prisma/prisma.service';

/**
 * Nadie aprueba ni entrega SU PROPIO pedido (2026-12-07, regla del encargado).
 * Se compara la PERSONA y no la cuenta: Pedro puede ser titular de
 * `aprob.upgi` y tener ademas su cuenta de solicitador en UPGI.
 *
 * Cuando el que deberia decidir es el mismo que pidio, el paso lo resuelve el
 * ADMINISTRADOR (admin y super_admin ya podian aprobar y entregar en los dos
 * niveles). Asi el pedido no queda trabado y nadie se autoaprueba. Para una
 * unidad de una sola persona sigue existiendo la delegacion en Unidades, que
 * es lo prolijo; esto es la red para lo que la delegacion no cubre (el jefe
 * que pide para si, el encargado que pide de su almacen).
 */
export const ROLES_RESOLUTORES: Rol[] = [Rol.admin, Rol.super_admin];

/** Quien resuelve: el admin activo; si no hay, el super_admin. */
export async function resolutorDeConflicto(
  prisma: Pick<PrismaService, 'usuario'>,
) {
  const candidatos = await prisma.usuario.findMany({
    where: { activo: true, rol: { in: ROLES_RESOLUTORES } },
    select: {
      id: true,
      nombre: true,
      cargo: true,
      usuario: true,
      rol: true,
      personaId: true,
    },
  });
  return (
    candidatos.find((u) => u.rol === Rol.admin) ??
    candidatos.find((u) => u.rol === Rol.super_admin) ??
    null
  );
}
