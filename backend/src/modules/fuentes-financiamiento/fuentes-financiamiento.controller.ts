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

import { Roles } from '../auth/decorators/roles.decorator';
import { Rol } from '../../generated/prisma/enums';
import { CreateFuenteFinanciamientoDto } from './dto/create-fuente-financiamiento.dto';
import { QueryFuentesFinanciamientoDto } from './dto/query-fuentes-financiamiento.dto';
import { UpdateFuenteFinanciamientoDto } from './dto/update-fuente-financiamiento.dto';
import { FuentesFinanciamientoService } from './fuentes-financiamiento.service';

/**
 * Catalogo de fuentes de financiamiento. Escritura solo super_admin
 * (2026-09-29: paso a ser el cuarto catalogo estructural junto a unidades,
 * almacenes y partidas — antes el admin tambien escribia). Lectura tambien
 * para admin y responsable_almacen: necesitan el selector de fuente en la
 * cabecera al registrar un Ingreso (una sola fuente por ingreso).
 */
// Las LEEN todos los roles desde el 2026-11-18: sin eso el filtro «Fuente» de
// stock (y de kardex, para el observador) quedaba vacio. No abre nada nuevo:
// la fuente de cada lote ya viaja en el stock que esos roles consultan.
@Roles(
  Rol.super_admin,
  Rol.admin,
  Rol.responsable_almacen,
  Rol.observador_almacen,
  Rol.solicitador,
  Rol.aprobador,
  Rol.autorizador_almacen,
)
@Controller('fuentes-financiamiento')
export class FuentesFinanciamientoController {
  constructor(private readonly fuentesService: FuentesFinanciamientoService) {}

  @Roles(Rol.super_admin)
  @Post()
  create(@Body() dto: CreateFuenteFinanciamientoDto) {
    return this.fuentesService.create(dto);
  }

  @Get()
  findAll(@Query() query: QueryFuentesFinanciamientoDto) {
    return this.fuentesService.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.fuentesService.findOne(id);
  }

  @Roles(Rol.super_admin)
  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateFuenteFinanciamientoDto,
  ) {
    return this.fuentesService.update(id, dto);
  }

  /** Baja logica (desactiva). */
  @Roles(Rol.super_admin)
  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.fuentesService.remove(id);
  }
}
