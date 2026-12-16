import { EsDia } from '../../../common/dto/validadores';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';

import { TipoIngreso } from '../../../generated/prisma/enums';
import { IngresoDetalleDto } from './ingreso-detalle.dto';

/**
 * Registra un Ingreso DEFINITIVO (ya no hay borrador). Los campos van opcionales
 * a nivel de tipo, pero el service exige TODOS los respaldos + >=1 ítem antes de
 * crear y responde con la lista de lo que falta (mensaje claro, un solo lugar).
 */
export class CreateIngresoDto {
  /**
   * Solo lo mandan super_admin/admin (eligen a que almacen entra). El
   * responsable_almacen usa siempre SU almacen (se ignora lo que mande).
   */
  @IsOptional()
  @IsInt({ message: 'almacenId debe ser un entero' })
  almacenId?: number;

  /**
   * Compra (por defecto), donación o transferencia: decide qué respaldos exige
   * el service. Se elige al registrar y no se cambia.
   */
  @IsOptional()
  @IsEnum(TipoIngreso, { message: 'Tipo de ingreso no válido' })
  tipo?: TipoIngreso;

  /** Quién dona o transfiere. Obligatorio si no es una compra. */
  @IsOptional()
  @IsString()
  @MaxLength(200)
  entidadOrigen?: string;

  @IsOptional()
  @EsDia('La fecha de remision no es valida')
  fechaRemision?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  notaRemision?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  procesoC31?: string;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  certificacion?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  informeConformidad?: string;

  @IsOptional()
  @EsDia('La fecha del informe/acta no es valida')
  fechaInformeConformidad?: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  numeroFactura?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  observacion?: string;

  @IsOptional()
  @IsInt()
  proveedorId?: number;

  @IsOptional()
  @IsInt()
  fuenteFinanciamientoId?: number;

  @IsOptional()
  @IsInt()
  responsableConformidadId?: number;

  /**
   * Miembros ADICIONALES de la comisión de recepción (2026-12-15, Manual de
   * Administración de Almacenes 4.2), para cuando la verificación es
   * prolongada o técnica. Opcional: `responsableConformidadId` sigue siendo
   * el único obligatorio.
   */
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10)
  @IsInt({ each: true, message: 'Cada miembro de la comisión debe ser válido' })
  comisionIds?: number[];

  @IsOptional()
  @IsInt()
  unidadSolicitanteId?: number;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => IngresoDetalleDto)
  detalles?: IngresoDetalleDto[];
}
