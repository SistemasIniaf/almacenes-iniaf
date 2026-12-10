import { IsOptional } from 'class-validator';

import { EsDia } from '../../../common/dto/validadores';

/** El organigrama a una fecha (ver `UnidadesService.organigrama`). */
export class QueryOrganigramaDto {
  /** `AAAA-MM-DD`: como estaba al CIERRE de ese dia. Sin fecha, el de hoy. */
  @IsOptional()
  @EsDia('La fecha debe tener el formato AAAA-MM-DD')
  fecha?: string;
}
