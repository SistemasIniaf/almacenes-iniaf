import { OpcionalNoNulo, Recortar } from '../../../common/dto/validadores';
import {
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

/** Campos opcionales (definido explicito, no con PartialType — ver CLAUDE.md). */
export class UpdateUnidadDto {
  @OpcionalNoNulo()
  @IsString()
  @Recortar()
  @IsNotEmpty({ message: 'El nombre no puede estar vacio' })
  @MaxLength(150)
  nombre?: string;

  @OpcionalNoNulo()
  @IsString()
  @Recortar()
  @IsNotEmpty({ message: 'La sigla no puede estar vacia' })
  @MaxLength(20)
  sigla?: string;

  @OpcionalNoNulo()
  @IsBoolean()
  activo?: boolean;

  /** null = mover a raiz; number = cambiar padre. */
  @IsOptional()
  @IsInt({ message: 'El padre debe ser un id de unidad valido' })
  padreId?: number | null;

  /** null = quitar la delegación (aprueba su propio aprobador). */
  @IsOptional()
  @IsInt({ message: 'La unidad aprobadora debe ser un id de unidad valido' })
  unidadAprobadoraId?: number | null;

  /**
   * Por que cambia (ej. «MOF 2027, RA Nº 12/2027»). Queda en la historia de la
   * unidad. El service lo EXIGE si cambian nombre, sigla o padre, o si se da de
   * baja: son los cambios de organigrama.
   */
  @IsOptional()
  @IsString()
  @Recortar()
  @MaxLength(300)
  motivo?: string;
}
