import { IsEnum, IsNotEmpty, IsString, MaxLength } from 'class-validator';

import { Recortar } from '../../../common/dto/validadores';
import { ResolucionFaltante } from '../../../generated/prisma/enums';

/**
 * Cierra un FALTANTE de un conteo (Manual de Administración de Almacenes 5.3):
 * REPOSICION si el encargado repuso el material, DESCARGO si presentó descargos
 * (la referencia va en la observación: la Baja, la Resolución, la denuncia...).
 */
export class ResolverFaltanteDto {
  @IsEnum(ResolucionFaltante, { message: 'Elegí cómo se resolvió el faltante' })
  resolucion!: ResolucionFaltante;

  @Recortar()
  @IsString()
  @IsNotEmpty({ message: 'Escribí la observación' })
  @MaxLength(300, { message: 'La observación admite hasta 300 caracteres' })
  observacion!: string;
}
