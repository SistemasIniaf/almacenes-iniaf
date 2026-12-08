import { Recortar } from '../../../common/dto/validadores';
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
 * Campos base de un usuario. Las reglas de qué campos son requeridos/prohibidos
 * segun el rol (unidad, almacen, almacenes observados) se validan en el service,
 * porque dependen del valor de `rol` y no se expresan bien con class-validator.
 */
export class CreateUsuarioDto {
  @IsString()
  @Recortar()
  @IsNotEmpty({ message: 'El nombre es requerido' })
  nombre!: string;

  /**
   * Carnet de identidad de la PERSONA (2026-12-07). Es lo que reconoce que dos
   * cuentas son de la misma persona (su cuenta de solicitador y la de puesto),
   * asi que es obligatorio. Si ya existe, la cuenta se liga a esa persona.
   */
  @IsString()
  @Recortar()
  @IsNotEmpty({ message: 'El CI es requerido' })
  @MaxLength(20, { message: 'El CI no puede superar 20 caracteres' })
  ci!: string;

  // Obligatorio salvo para super_admin/admin (lo valida el service, porque
  // depende del rol). Se guarda en MAYUSCULAS.
  @IsOptional()
  @IsString()
  cargo?: string | null;

  @IsString()
  @Recortar()
  @IsNotEmpty({ message: 'El usuario (username) es requerido' })
  @Recortar()
  @MinLength(3, { message: 'El usuario debe tener al menos 3 caracteres' })
  usuario!: string;

  // SIN contraseña (2026-10-29): toda cuenta nueva nace con la contraseña
  // inicial generica (`ConfiguracionSistema.claveInicial`); el usuario la cambia
  // si quiere. Mandarla da 400 (`forbidNonWhitelisted`).

  @IsEnum(Rol, { message: 'El rol no es valido' })
  rol!: Rol;

  @IsOptional()
  @IsBoolean()
  activo?: boolean;

  // Requerido para solicitador/aprobador/responsable_almacen; prohibido para el
  // resto (validado en el service).
  @IsOptional()
  @IsInt({ message: 'unidadId debe ser un entero' })
  unidadId?: number | null;

  // Requerido para solicitador/aprobador/responsable_almacen; prohibido para el resto.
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

  // Solo para observador_almacen (relacion muchos-a-muchos).
  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @IsInt({ each: true, message: 'Cada almacen observado debe ser un entero' })
  almacenesObservados?: number[];
}
