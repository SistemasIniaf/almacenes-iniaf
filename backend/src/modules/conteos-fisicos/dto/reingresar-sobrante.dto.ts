import { IsInt, IsPositive } from 'class-validator';

import { EsDecimal, MAX_CANTIDAD } from '../../../common/dto/validadores';

/**
 * Reingresa un SOBRANTE detectado en un conteo: crea un Ingreso real (con
 * número normal) sin respaldos y a precio Bs 0,00 — ver `ConteosFisicosService`.
 */
export class ReingresarSobranteDto {
  @IsInt({ message: 'itemId debe ser un entero' })
  itemId!: number;

  @EsDecimal(2, {
    max: MAX_CANTIDAD,
    message: 'La cantidad admite hasta 2 decimales (maximo 9.999.999.999,99)',
  })
  @IsPositive({ message: 'La cantidad debe ser mayor a 0' })
  cantidad!: number;

  @IsInt({ message: 'Elegí la fuente de financiamiento' })
  fuenteFinanciamientoId!: number;
}
