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
import { ConteosFisicosService } from './conteos-fisicos.service';
import { CreateConteoDto } from './dto/create-conteo.dto';
import { QueryConteosDto } from './dto/query-conteos.dto';
import { ReingresarSobranteDto } from './dto/reingresar-sobrante.dto';
import { ResolverFaltanteDto } from './dto/resolver-faltante.dto';

/**
 * Conteo Físico de inventario (2026-12-15, ver docs/pendientes.md §0.2):
 * compara, por ítem, lo que dice el sistema contra lo contado a mano. Es
 * diagnóstico — no mueve stock por sí mismo. Escritura: super_admin, admin,
 * responsable_almacen (mismo criterio que Ingresos y Bajas). Lectura además
 * para observador_almacen. El scope por almacén lo aplica el service.
 */
@Roles(
  Rol.super_admin,
  Rol.admin,
  Rol.responsable_almacen,
  Rol.observador_almacen,
)
@Controller('conteos-fisicos')
export class ConteosFisicosController {
  constructor(private readonly conteosFisicosService: ConteosFisicosService) {}

  @Roles(Rol.super_admin, Rol.admin, Rol.responsable_almacen)
  @Post()
  create(@Body() dto: CreateConteoDto, @CurrentUser() user: AuthenticatedUser) {
    return this.conteosFisicosService.create(dto, user);
  }

  @Get()
  findAll(
    @Query() query: QueryConteosDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.conteosFisicosService.findAll(query, user);
  }

  @Get(':id')
  findOne(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.conteosFisicosService.findOne(id, user);
  }

  /** Reingresa un sobrante de este conteo: crea un Ingreso real a precio 0. */
  @Roles(Rol.super_admin, Rol.admin, Rol.responsable_almacen)
  @Post(':id/reingresar-sobrante')
  reingresarSobrante(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ReingresarSobranteDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.conteosFisicosService.reingresarSobrante(id, dto, user);
  }

  /** Registra la reposición o el descargo de un faltante (Manual 5.3). */
  @Roles(Rol.super_admin, Rol.admin, Rol.responsable_almacen)
  @Post(':id/detalles/:detalleId/resolver-faltante')
  resolverFaltante(
    @Param('id', ParseIntPipe) id: number,
    @Param('detalleId', ParseIntPipe) detalleId: number,
    @Body() dto: ResolverFaltanteDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.conteosFisicosService.resolverFaltante(
      id,
      detalleId,
      dto,
      user,
    );
  }
}
