import { CausalBaja } from '../../generated/prisma/enums';

/**
 * Nombre legible de cada causal del Capítulo VI del Manual de Administración
 * de Almacenes (ver docs/pendientes.md §0.1). Lo usan el motivo que queda en
 * el Kardex (`BajasService`) y el detalle del reporte de kardex
 * (`KardexService`) — un solo lugar para que una baja no se lea distinto en
 * los dos papeles.
 */
export const ETIQUETA_CAUSAL_BAJA: Record<CausalBaja, string> = {
  DISPOSICION_DEFINITIVA: 'Disposición definitiva',
  HURTO_ROBO_PERDIDA: 'Hurto, robo o pérdida fortuita',
  MERMA_VENCIMIENTO_DETERIORO: 'Merma, vencimiento o deterioro',
  INUTILIZACION_OBSOLESCENCIA: 'Inutilización u obsolescencia',
  SINIESTRO: 'Siniestro',
};
