import { Body, Controller, Get, Put, Query } from '@nestjs/common';

import { Rol } from '../../generated/prisma/enums';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import type { AuthenticatedUser } from '../auth/interfaces/jwt-payload.interface';
import { QueryStockDto } from './dto/query-stock.dto';
import { SetLimiteStockDto } from './dto/set-limite-stock.dto';
import { StockService } from './stock.service';

/**
 * Existencias, solo lectura, con scope por almacen: responsable, solicitador y
 * aprobador ven el suyo, el observador los que observa, admin/super_admin todos
 * (ver `almacenesPermitidos`).
 *
 * El SOLICITADOR entra desde 2026-07-29: su pedido apunta a un LOTE, asi que
 * necesita ver que lotes hay y cuanto disponible tiene cada uno. Sin esto no
 * puede armar un egreso.
 *
 * El APROBADOR entra desde 2026-07-31: firma sabiendo si queda material. El
 * disponible se valido cuando se armo el pedido, pero entre eso y su firma
 * pueden pasar dias y otro pedido puede haberse llevado el lote.
 */
@Roles(
  Rol.super_admin,
  Rol.admin,
  Rol.responsable_almacen,
  Rol.observador_almacen,
  Rol.solicitador,
  Rol.aprobador,
  Rol.autorizador_almacen,
)
@Controller('stock')
export class StockController {
  constructor(private readonly stockService: StockService) {}

  @Get()
  findAll(
    @Query() query: QueryStockDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.stockService.findAll(query, user);
  }

  /**
   * Todas las existencias, sin paginar, para los reportes imprimibles.
   *
   * Roles MAS ACOTADOS que la consulta de stock (2026-08-07): el `solicitador` y
   * el `aprobador` entran a `GET /stock` porque lo necesitan para armar y firmar
   * un pedido (ver que hay y con cuanto disponible), pero el «Estado de
   * almacenes» es un documento de almacen y administracion. Mismo criterio que
   * ingresos, egresos y kardex.
   */
  @Roles(
    Rol.super_admin,
    Rol.admin,
    Rol.responsable_almacen,
    Rol.observador_almacen,
  )
  @Get('reporte')
  reporte(
    @Query() query: QueryStockDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.stockService.reporte(query, user);
  }

  /** Partidas con existencias, para el selector de la pantalla de stock. */
  @Get('partidas')
  partidas(
    @Query() query: QueryStockDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.stockService.partidasConStock(query, user);
  }

  /**
   * Fija el mínimo/máximo de un ítem en un almacén (2026-12-15, Art. 5.4 del
   * Manual de Administración de Almacenes). Mismo criterio de escritura que
   * Ingresos/Bajas/Conteos: rutina del almacén, no un cambio estructural.
   */
  @Roles(Rol.super_admin, Rol.admin, Rol.responsable_almacen)
  @Put('limite')
  setLimite(
    @Body() dto: SetLimiteStockDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.stockService.setLimite(dto, user);
  }
}
