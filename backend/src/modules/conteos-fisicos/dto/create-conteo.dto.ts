import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Min,
  MaxLength,
  ValidateNested,
} from 'class-validator';

import {
  EsDecimal,
  MAX_CANTIDAD,
  Recortar,
} from '../../../common/dto/validadores';

/** Una linea del conteo: un ITEM y cuanto se encontro al contarlo a mano. */
export class ConteoDetalleDto {
  @IsInt({ message: 'itemId debe ser un entero' })
  itemId!: number;

  @EsDecimal(2, {
    max: MAX_CANTIDAD,
    message: 'La cantidad admite hasta 2 decimales (maximo 9.999.999.999,99)',
  })
  @Min(0, { message: 'La cantidad contada no puede ser negativa' })
  cantidadFisica!: number;
}

export class CreateConteoDto {
  /** Solo super_admin/admin eligen almacen; responsable_almacen usa el suyo. */
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  almacenId?: number;

  /** Contexto del conteo (ej. "CONTEO SORPRESIVO TRIMESTRAL"). */
  @IsString()
  @Recortar()
  @IsNotEmpty({ message: 'Escribí el contexto del conteo' })
  @MaxLength(300, { message: 'La observación admite hasta 300 caracteres' })
  observacion!: string;

  @IsArray()
  @ArrayMinSize(1, { message: 'Agregá al menos un ítem al conteo' })
  @ValidateNested({ each: true })
  @Type(() => ConteoDetalleDto)
  detalles!: ConteoDetalleDto[];
}
