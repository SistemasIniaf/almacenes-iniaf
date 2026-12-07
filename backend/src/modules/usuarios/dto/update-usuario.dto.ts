import { OpcionalNoNulo, Recortar } from '../../../common/dto/validadores';
import {
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

import { Rol } from '../../../generated/prisma/enums';

/**
 * Todos los campos opcionales. Enviar un campo con valor lo actualiza; omitirlo
 * lo deja igual. `password` solo se re-hashea si se envia.
 *
 * Se define explicito (no con PartialType) para evitar el problema de metadata
 * duplicada de class-validator bajo pnpm, que dejaba el DTO sin propiedades.
 */
export class UpdateUsuarioDto {
  @OpcionalNoNulo()
  @IsString()
  @Recortar()
  @IsNotEmpty({ message: 'El nombre no puede estar vacio' })
  nombre?: string;

  /**
   * Corrige el CI de la persona titular (no la cambia de persona: para eso
   * esta «cambiar titular»). Igual que `nombre`, corrige a la PERSONA, asi que
   * rige en todas sus cuentas.
   */
  @OpcionalNoNulo()
  @IsString()
  @Recortar()
  @IsNotEmpty({ message: 'El CI no puede estar vacio' })
  @MaxLength(20, { message: 'El CI no puede superar 20 caracteres' })
  ci?: string;

  @IsOptional()
  @IsString()
  cargo?: string | null;

  @OpcionalNoNulo()
  @Recortar()
  @IsString()
  @MinLength(3, { message: 'El usuario debe tener al menos 3 caracteres' })
  usuario?: string;

  @OpcionalNoNulo()
  @IsString()
  @MinLength(6, { message: 'La contrasena debe tener al menos 6 caracteres' })
  password?: string;

  @OpcionalNoNulo()
  @IsEnum(Rol, { message: 'El rol no es valido' })
  rol?: Rol;

  @OpcionalNoNulo()
  @IsBoolean()
  activo?: boolean;

  @IsOptional()
  @IsInt({ message: 'unidadId debe ser un entero' })
  unidadId?: number | null;

  @IsOptional()
  @IsInt({ message: 'almacenId debe ser un entero' })
  almacenId?: number | null;

  @OpcionalNoNulo()
  @IsArray()
  @ArrayUnique()
  @IsInt({ each: true, message: 'Cada almacen observado debe ser un entero' })
  almacenesObservados?: number[];
}
