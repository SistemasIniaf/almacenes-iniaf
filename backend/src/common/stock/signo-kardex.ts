import { Prisma } from '../../generated/prisma/client';

/**
 * Signo de un movimiento de kardex en SQL (alias `m` = movimientos_kardex). Es
 * `KardexService.signo` traducido: ENTRADA suma, SALIDA resta, y una REVERSION
 * depende de que revierte — la de un ingreso resta (deshace una entrada) y la
 * de un egreso suma. Si cambia alla, cambia aca.
 *
 * Lo usan el cierre de gestion (la foto) y el «Estado de almacenes» a una
 * fecha: los dos reconstruyen el saldo desde el kardex, no desde
 * `saldoCantidad`, que es el saldo de HOY.
 */
export const SIGNO_KARDEX = Prisma.sql`(CASE WHEN m.tipo = 'ENTRADA' THEN 1 WHEN m.tipo = 'SALIDA' THEN -1 WHEN m.ingreso_id IS NOT NULL THEN -1 ELSE 1 END)`;
