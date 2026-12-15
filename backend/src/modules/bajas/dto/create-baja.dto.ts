import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsPositive,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';

import {
  EsDecimal,
  MAX_CANTIDAD,
  Recortar,
} from '../../../common/dto/validadores';
import { CausalBaja } from '../../../generated/prisma/enums';

/** Una linea de la baja: de que lote sale y cuanto. */
export class BajaDetalleDto {
  @IsInt({ message: 'ingresoDetalleId debe ser un entero' })
  ingresoDetalleId!: number;

  @EsDecimal(2, {
    max: MAX_CANTIDAD,
    message: 'La cantidad admite hasta 2 decimales (maximo 9.999.999.999,99)',
  })
  @IsPositive({ message: 'La cantidad debe ser mayor a 0' })
  cantidad!: number;
}

export class CreateBajaDto {
  /** Solo super_admin/admin eligen almacen; responsable_almacen usa el suyo. */
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  almacenId?: number;

  @IsEnum(CausalBaja, { message: 'Elegí la causal de la baja' })
  causal!: CausalBaja;

  /** Nº de Resolución, de acta de comisión, de denuncia, de póliza... */
  @IsString()
  @Recortar()
  @IsNotEmpty({
    message: 'Escribí el respaldo (Resolución, acta, denuncia, póliza...)',
  })
  @MaxLength(200, { message: 'El respaldo admite hasta 200 caracteres' })
  respaldo!: string;

  @IsString()
  @Recortar()
  @IsNotEmpty({ message: 'Escribí el motivo de la baja' })
  @MaxLength(500, { message: 'El motivo admite hasta 500 caracteres' })
  motivo!: string;

  @IsArray()
  @ArrayMinSize(1, { message: 'Elegí al menos un lote para dar de baja' })
  @ValidateNested({ each: true })
  @Type(() => BajaDetalleDto)
  detalles!: BajaDetalleDto[];
}
