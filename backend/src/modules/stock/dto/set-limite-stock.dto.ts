import { Type } from 'class-transformer';
import { IsInt, IsOptional, Min, ValidateIf } from 'class-validator';

import { EsDecimal, MAX_CANTIDAD } from '../../../common/dto/validadores';

/**
 * Fija (o limpia, mandando `null`) el mínimo y/o el máximo de un ítem en un
 * almacén. Reemplaza los dos valores enteros: no es un PATCH parcial, así que
 * el frontend siempre manda los dos campos (uno de ellos `null` si el usuario
 * lo dejó vacío).
 */
export class SetLimiteStockDto {
  /** Solo lo usan admin/super_admin; responsable_almacen usa el suyo. */
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  almacenId?: number;

  @Type(() => Number)
  @IsInt({ message: 'itemId debe ser un entero' })
  itemId!: number;

  @IsOptional()
  @ValidateIf((_o, v) => v !== null)
  @EsDecimal(2, {
    max: MAX_CANTIDAD,
    message: 'El mínimo admite hasta 2 decimales (máximo 9.999.999.999,99)',
  })
  @Min(0, { message: 'El mínimo no puede ser negativo' })
  stockMinimo?: number | null;

  @IsOptional()
  @ValidateIf((_o, v) => v !== null)
  @EsDecimal(2, {
    max: MAX_CANTIDAD,
    message: 'El máximo admite hasta 2 decimales (máximo 9.999.999.999,99)',
  })
  @Min(0, { message: 'El máximo no puede ser negativo' })
  stockMaximo?: number | null;
}
