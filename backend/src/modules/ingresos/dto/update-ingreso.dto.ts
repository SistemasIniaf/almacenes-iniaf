import { EsDia } from '../../../common/dto/validadores';
import {
  ArrayMaxSize,
  IsArray,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

/**
 * Edita SOLO la cabecera documental de un ingreso ya registrado. A propósito NO
 * lleva `detalles`, `almacenId` ni `fuenteFinanciamientoId`: esos tocan stock /
 * valorización, y para corregirlos se anula el ingreso y se vuelve a registrar.
 * El service rechaza editar uno anulado.
 *
 * `fechaRemision` SÍ se edita (2026-10-30, pedido del usuario): desde el
 * 2026-07-29 es solo la fecha del documento del proveedor y no gobierna nada —
 * la gestión, el correlativo y el kardex salen de `fechaIngreso`.
 */
export class UpdateIngresoDto {
  /**
   * Correccion de la fecha con efecto contable. SOLO super_admin (lo valida el
   * service, que es quien conoce al usuario). El caso previsto es el cierre de
   * gestion: material que entro el 28/12 y se registro el 2/1. Si la correccion
   * cae en otra gestion, el service re-estampa el correlativo.
   */
  @IsOptional()
  @EsDia('La fecha de ingreso no es valida')
  fechaIngreso?: string;

  @IsOptional()
  @EsDia('La fecha de remision no es valida')
  fechaRemision?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  notaRemision?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  procesoC31?: string;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  certificacion?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  informeConformidad?: string;

  @IsOptional()
  @EsDia('La fecha del informe/acta no es valida')
  fechaInformeConformidad?: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  numeroFactura?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  observacion?: string;

  /** Quién dona o transfiere. Obligatorio si no es una compra. */
  @IsOptional()
  @IsString()
  @MaxLength(200)
  entidadOrigen?: string;

  @IsOptional()
  @IsInt()
  proveedorId?: number | null;

  @IsOptional()
  @IsInt()
  responsableConformidadId?: number | null;

  /**
   * Miembros ADICIONALES de la comisión de recepción (ver CreateIngresoDto).
   * Reemplaza la lista entera: `[]` la vacía, `undefined` no la toca.
   */
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10)
  @IsInt({ each: true, message: 'Cada miembro de la comisión debe ser válido' })
  comisionIds?: number[];

  @IsOptional()
  @IsInt()
  unidadSolicitanteId?: number | null;
}
