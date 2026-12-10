import { Recortar } from '../../../common/dto/validadores';
import {
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

export class CreateUnidadDto {
  @IsString()
  @Recortar()
  @IsNotEmpty({ message: 'El nombre es requerido' })
  @MaxLength(150)
  nombre!: string;

  @IsString()
  @Recortar()
  @IsNotEmpty({ message: 'La sigla es requerida' })
  @MaxLength(20)
  sigla!: string;

  /**
   * Grupo (MOF, OTROS...). Obligatorio para una unidad RAIZ; en un hijo se
   * ignora (hereda el del padre). Lo valida el service. Se guarda en MAYUSCULAS.
   */
  @IsOptional()
  @IsString()
  @MaxLength(50)
  grupo?: string;

  @IsOptional()
  @IsBoolean()
  activo?: boolean;

  /** Id de la unidad padre. null/omitido = raiz (Oficina Inicial). */
  @IsOptional()
  @IsInt({ message: 'El padre debe ser un id de unidad valido' })
  padreId?: number;

  /**
   * Unidad cuyo aprobador decide los pedidos de esta (delegación). null/omitido
   * = su propio aprobador. Lo valida el service (sin cadenas, sin sí misma).
   */
  @IsOptional()
  @IsInt({ message: 'La unidad aprobadora debe ser un id de unidad valido' })
  unidadAprobadoraId?: number | null;

  /** Por que se crea (ej. «MOF 2027»). Opcional; queda en su historia. */
  @IsOptional()
  @IsString()
  @Recortar()
  @MaxLength(300)
  motivo?: string;
}
