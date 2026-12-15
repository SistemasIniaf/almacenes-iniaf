import { Rol } from '../../generated/prisma/enums';
import { PrismaService } from '../../prisma/prisma.service';
import { AuthenticatedUser } from '../../modules/auth/interfaces/jwt-payload.interface';

/**
 * Que almacenes puede VER un usuario.
 *
 * `null` = sin restriccion (super_admin / admin). Un array = exactamente esos
 * almacenes; un array vacio significa "ninguno" y el que consulta debe tratarlo
 * como tal, no como "todos".
 *
 * Vive en `common/` y no dentro de un modulo porque la misma regla la aplican
 * ingresos, stock y kardex — y la va a aplicar egresos. Duplicarla es lo que
 * hace que un rol nuevo se arregle en un lado y se olvide en otro.
 */
export async function almacenesPermitidos(
  prisma: PrismaService,
  user: AuthenticatedUser,
): Promise<number[] | null> {
  // Solicitador y aprobador ven SU almacen, igual que el responsable. El
  // solicitador porque su pedido apunta a un LOTE y necesita ver cuales hay; el
  // aprobador porque firma sabiendo si queda material — entre que se arma el
  // pedido y su firma pueden pasar dias, y otro pedido puede haberse llevado el
  // lote. Que esto viva aca y no solo en el `@Roles` del controlador es lo que
  // impide que abrirles un endpoint les muestre de paso los otros ocho almacenes.
  if (
    user.rol === Rol.responsable_almacen ||
    user.rol === Rol.autorizador_almacen ||
    user.rol === Rol.solicitador ||
    user.rol === Rol.aprobador
  ) {
    return user.almacenId != null ? [user.almacenId] : [];
  }
  if (user.rol === Rol.observador_almacen) {
    const observados = await prisma.usuarioAlmacenObservado.findMany({
      where: { usuarioId: user.id },
      select: { almacenId: true },
    });
    return observados.map((o) => o.almacenId);
  }
  return null; // super_admin / admin
}

/**
 * Filtro de almacen listo para el `where` de Prisma, combinando el scope del
 * usuario con el almacen que haya pedido en la query.
 *
 * El scope ACOTA, la query AFINA: el almacen pedido se cruza contra lo
 * permitido, nunca lo amplia. Pedir uno que no esta en el scope devuelve
 * "ninguno" (array vacio) y no "todos" — que es el error clasico de tratar el
 * array vacio como falta de filtro.
 *
 * Que el cruce sea una interseccion y no un "si tiene scope, ignoro la query"
 * es lo que le permite al `observador_almacen` filtrar ENTRE los almacenes que
 * observa: ve varios, asi que elegir uno es una necesidad real y no un intento
 * de ver de mas.
 */
export function filtroAlmacen(
  scope: number[] | null,
  almacenIdPedido?: number,
): { almacenId?: number | { in: number[] } } {
  if (scope === null) {
    return almacenIdPedido ? { almacenId: almacenIdPedido } : {};
  }
  if (!almacenIdPedido) return { almacenId: { in: scope } };
  return { almacenId: { in: scope.filter((id) => id === almacenIdPedido) } };
}

/**
 * El almacen UNICO que queda resuelto, cruzando el scope del usuario con lo
 * pedido en la query — la misma interseccion que hace `filtroAlmacen`, pero
 * devuelta como un solo id (o `null` si la consulta sigue abarcando varios).
 *
 * Lo usa el stock para saber si tiene sentido comparar contra un
 * `LimiteStock`: un minimo/maximo es por almacen, asi que una fila que suma
 * VARIOS almacenes (ej. admin mirando "todos") no tiene contra que compararse.
 */
export function almacenUnico(
  scope: number[] | null,
  almacenIdPedido?: number,
): number | null {
  if (scope === null) return almacenIdPedido ?? null;
  const efectivo = almacenIdPedido
    ? scope.filter((id) => id === almacenIdPedido)
    : scope;
  return efectivo.length === 1 ? efectivo[0] : null;
}
