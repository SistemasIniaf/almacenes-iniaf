import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';

import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import type { AuthenticatedUser } from '../auth/interfaces/jwt-payload.interface';
import { Rol } from '../../generated/prisma/enums';
import { CreateUnidadDto } from './dto/create-unidad.dto';
import { MotivoUnidadDto } from './dto/motivo-unidad.dto';
import { QueryArbolUnidadesDto } from './dto/query-arbol-unidades.dto';
import { QueryOrganigramaDto } from './dto/query-organigrama.dto';
import { QueryUnidadesDto } from './dto/query-unidades.dto';
import { UpdateUnidadDto } from './dto/update-unidad.dto';
import { UnidadesService } from './unidades.service';

/**
 * Gestion de unidades. Escritura solo super_admin (admin NO gestiona unidades,
 * ver CLAUDE.md). Lectura tambien admin, para poblar selectores al crear usuarios.
 */
@Roles(Rol.super_admin, Rol.admin)
@Controller('unidades')
export class UnidadesController {
  constructor(private readonly unidadesService: UnidadesService) {}

  @Roles(Rol.super_admin)
  @Post()
  create(@Body() dto: CreateUnidadDto, @CurrentUser() user: AuthenticatedUser) {
    return this.unidadesService.create(dto, user);
  }

  @Get()
  findAll(@Query() query: QueryUnidadesDto) {
    return this.unidadesService.findAll(query);
  }

  /** Arbol jerarquico completo de unidades (para la vista de arbol). */
  @Get('arbol')
  arbol(@Query() query: QueryArbolUnidadesDto) {
    return this.unidadesService.arbol(query);
  }

  /**
   * El organigrama COMO ERA a una fecha (por defecto, hoy): para auditar y
   * para documentar el cambio anual. Va antes de `:id`.
   */
  /** Los dias en que cambio el organigrama (para ver antes y despues). */
  @Get('organigrama/cambios')
  cambiosOrganigrama() {
    return this.unidadesService.cambiosOrganigrama();
  }

  @Get('organigrama')
  organigrama(@Query() query: QueryOrganigramaDto) {
    return this.unidadesService.organigrama(query.fecha);
  }

  /** Grupos existentes (distinct), para el selector al crear una unidad raiz. */
  @Get('grupos')
  grupos() {
    return this.unidadesService.grupos();
  }

  /** Historia de la unidad: como fue cambiando, por que y quien lo hizo. */
  @Get(':id/versiones')
  versiones(@Param('id', ParseIntPipe) id: number) {
    return this.unidadesService.versiones(id);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.unidadesService.findOne(id);
  }

  @Roles(Rol.super_admin)
  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateUnidadDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.unidadesService.update(id, dto, user);
  }

  /** Baja logica (desactiva), con su motivo: queda en la historia. */
  @Roles(Rol.super_admin)
  @Delete(':id')
  remove(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: MotivoUnidadDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.unidadesService.remove(id, dto.motivo, user);
  }
}
