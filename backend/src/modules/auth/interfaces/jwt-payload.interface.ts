import { Rol } from '../../../generated/prisma/enums';

/** Contenido del access token. `sub` es el id del usuario. */
export interface JwtPayload {
  sub: number;
  usuario: string;
  rol: Rol;
  unidadId: number | null;
  almacenId: number | null;
  /**
   * `Usuario.tokenVersion` al emitirlo. Si no coincide con el de la BD, la
   * cuenta cambio de titular despues: el token es de la persona anterior y no
   * vale. Un token sin `tv` cuenta como 0.
   */
  tv?: number;
}

/** Contenido del refresh token (minimo, solo identifica al usuario). */
export interface JwtRefreshPayload {
  sub: number;
  usuario: string;
  tv?: number;
}

/** Usuario autenticado que queda en `request.user` tras validar el access token. */
export interface AuthenticatedUser {
  id: number;
  usuario: string;
  rol: Rol;
  unidadId: number | null;
  almacenId: number | null;
  /**
   * La PERSONA titular de la cuenta. Se lee de la BD en cada request (no viaja
   * en el token). Es lo que compara la regla de no aprobar ni entregar el
   * propio pedido: la misma persona puede tener dos cuentas.
   */
  personaId: number;
  tokenVersion: number;
}
