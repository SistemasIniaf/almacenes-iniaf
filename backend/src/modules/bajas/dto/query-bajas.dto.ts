import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional } from 'class-validator';

import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';
import { CausalBaja } from '../../../generated/prisma/enums';

export class QueryBajasDto extends PaginationQueryDto {
  /** Scope aparte: lo intersecta `filtroAlmacen` con lo que ve el usuario. */
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  almacenId?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  gestion?: number;

  @IsOptional()
  @IsEnum(CausalBaja)
  causal?: CausalBaja;
}

export class QueryLotesBajaDto {
  @Type(() => Number)
  @IsInt({ message: 'Elegí el almacén' })
  almacenId!: number;
}
