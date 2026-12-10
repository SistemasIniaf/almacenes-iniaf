import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

import { Recortar } from '../../../common/dto/validadores';

/**
 * Motivo de un cambio en el organigrama (ej. «MOF 2027, RA Nº 12/2027»). Queda
 * en la historia de la unidad (`UnidadVersion`). Lo pide la baja.
 */
export class MotivoUnidadDto {
  @IsString()
  @Recortar()
  @IsNotEmpty({ message: 'Indicá el motivo de la baja' })
  @MaxLength(300)
  motivo!: string;
}
