import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

import { Recortar } from '../../../common/dto/validadores';

/**
 * Cambio de TITULAR de una cuenta de puesto (2026-12-07): `resp.nacional` pasa
 * a otra persona. Si el CI ya existe, se liga a esa persona (y el nombre tiene
 * que coincidir); si no, se crea.
 */
export class CambiarTitularDto {
  @IsString()
  @Recortar()
  @IsNotEmpty({ message: 'El CI es requerido' })
  @MaxLength(20, { message: 'El CI no puede superar 20 caracteres' })
  ci!: string;

  @IsString()
  @Recortar()
  @IsNotEmpty({ message: 'El nombre es requerido' })
  nombre!: string;

  /** El cargo de la persona nueva en este puesto (obligatorio salvo admin). */
  @IsOptional()
  @IsString()
  cargo?: string | null;

  /** Por que cambia (ej. «RENUNCIA», «ROTACIÓN DE PERSONAL»). Opcional. */
  @IsOptional()
  @IsString()
  @MaxLength(300, { message: 'El motivo no puede superar 300 caracteres' })
  motivo?: string | null;
}
