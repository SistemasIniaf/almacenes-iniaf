import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Query,
} from '@nestjs/common';

import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import type { AuthenticatedUser } from '../auth/interfaces/jwt-payload.interface';
import { Rol } from '../../generated/prisma/enums';
import { BajasService } from './bajas.service';
import { CreateBajaDto } from './dto/create-baja.dto';
import { QueryBajasDto, QueryLotesBajaDto } from './dto/query-bajas.dto';

/**
 * Baja de Bienes (2026-12-14, ver docs/pendientes.md §0.1): reduce el saldo de
 * un lote por una causal del Manual de Administración de Almacenes (merma,
 * vencimiento o deterioro; hurto, robo o pérdida fortuita; inutilización u
 * obsolescencia; siniestro; disposición definitiva) cuando el bien NO sale por
 * un Egreso ni un Traspaso. El trámite administrativo (Resolución, informe de
 * comisión, denuncia) se resuelve FUERA del sistema; acá solo se referencia en
 * `respaldo` y queda la salida en el Kardex.
 *
 * Escritura: super_admin, admin, responsable_almacen — mismo criterio que
 * Ingresos (rutina del almacén, sin aprobación de otro nivel). Lectura además
 * para observador_almacen (auditoría). El scope por almacén lo aplica el
 * service: el responsable ve/opera solo SU almacén; el observador, solo los
 * que observa; admin/super_admin, todos.
 */
@Roles(
  Rol.super_admin,
  Rol.admin,
  Rol.responsable_almacen,
  Rol.observador_almacen,
)
@Controller('bajas')
export class BajasController {
  constructor(private readonly bajasService: BajasService) {}

  @Roles(Rol.super_admin, Rol.admin, Rol.responsable_almacen)
  @Post()
  create(@Body() dto: CreateBajaDto, @CurrentUser() user: AuthenticatedUser) {
    return this.bajasService.create(dto, user);
  }

  @Get()
  findAll(
    @Query() query: QueryBajasDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.bajasService.findAll(query, user);
  }

  /**
   * Lotes con saldo del almacén, con su disponible, para armar la baja.
   *
   * VA ANTES de `:id` (si no, `lotes` entraría por el `ParseIntPipe`).
   */
  @Roles(Rol.super_admin, Rol.admin, Rol.responsable_almacen)
  @Get('lotes')
  lotes(
    @Query() query: QueryLotesBajaDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.bajasService.lotesDisponibles(query.almacenId, user);
  }

  @Get(':id')
  findOne(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.bajasService.findOne(id, user);
  }
}
