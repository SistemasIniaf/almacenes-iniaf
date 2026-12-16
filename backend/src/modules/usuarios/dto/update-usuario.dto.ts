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

  /**
   * En una cuenta de PUESTO cuyo titular ya tiene CI, cambiar nombre o CI
   * exige decir que es una CORRECCIÓN (2026-12-08): si no, editar pisaba al
   * titular sin dejar historial, cuando lo que correspondía era «Cambiar
   * titular».
   */
  @IsOptional()
  @IsBoolean()
  corregirPersona?: boolean;

  /**
   * «Nueva persona» en el selector Titular (2026-12-08): `nombre` y `ci` son de
   * la persona que PASA a ocupar el puesto. Cierra la asignación vigente, abre
   * la nueva, vuelve la contraseña a la inicial y cierra las sesiones del que
   * sale. Solo cuentas de puesto.
   */
  @IsOptional()
  @IsBoolean()
  nuevoTitular?: boolean;

  /** Por qué cambia el titular (ej. «RENUNCIA»). Solo con `nuevoTitular`. */
  @IsOptional()
  @IsString()
  @MaxLength(300, { message: 'El motivo no puede superar 300 caracteres' })
  motivoTitular?: string | null;

  /**
   * Inventario de entrega del cargo (2026-12-15, Manual de Administración de
   * Almacenes 5.7), solo con `nuevoTitular` y solo rige en
   * `responsable_almacen` — ver `CambiarTitularDto`, donde se repiten estos
   * dos campos (los dos puntos de entrada de «Nueva persona»).
   */
  @IsOptional()
  @IsInt({ message: 'El conteo físico de entrega no es válido' })
  conteoFisicoEntregaId?: number;

  @IsOptional()
  @IsString()
  @MaxLength(200, { message: 'No puede superar 200 caracteres' })
  supervisadoPor?: string | null;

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

  /**
   * «Sus pedidos los aprueba» (2026-12-08): solo solicitadores. null = el
   * aprobador de su unidad. Obligatorio cuando ese no sirve (es la misma
   * persona, o la unidad no tiene): lo decide el service.
   */
  @IsOptional()
  @IsInt({ message: 'aprobadorId debe ser un entero' })
  aprobadorId?: number | null;

  @OpcionalNoNulo()
  @IsArray()
  @ArrayUnique()
  @IsInt({ each: true, message: 'Cada almacen observado debe ser un entero' })
  almacenesObservados?: number[];
}
