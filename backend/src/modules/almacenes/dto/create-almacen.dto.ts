import { Recortar } from '../../../common/dto/validadores';
import {
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

export class CreateAlmacenDto {
  @IsString()
  @Recortar()
  @IsNotEmpty({ message: 'El nombre es requerido' })
  @MaxLength(150)
  nombre!: string;

  /** Abreviatura (ej. «LPZ»): obligatoria, única y en MAYÚSCULAS (la normaliza el service). */
  @IsString()
  @Recortar()
  @IsNotEmpty({ message: 'La abreviatura es requerida' })
  @MaxLength(20, {
    message: 'La abreviatura no puede superar los 20 caracteres',
  })
  abreviatura!: string;

  @IsOptional()
  @IsBoolean()
  activo?: boolean;

  /** Los pedidos pasan por la autorización del autorizador_almacen (2026-12-10). */
  @IsOptional()
  @IsBoolean()
  requiereAutorizacion?: boolean;

  /**
   * Unidades (del catálogo compartido) que este almacén muestra en el selector
   * de "unidad solicitante" del Ingreso. Muchos-a-muchos; se pueden repetir
   * entre almacenes (ej. varios departamentales comparten los mismos rubros).
   */
  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @IsInt({ each: true, message: 'Cada unidad debe ser un id valido' })
  unidadIds?: number[];
}
