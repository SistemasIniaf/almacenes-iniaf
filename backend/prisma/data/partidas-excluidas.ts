/**
 * Partidas del grupo 30000 que el Manual de Administración de Almacenes del
 * INIAF EXCLUYE de los materiales y suministros que pasan por el almacén
 * (2026-12-15): alimentos y refrigerios (31100 y sus hijas 31110–31150),
 * periódicos (32500), combustibles y energía para comercialización (34120,
 * 34130), material militar (34900), material deportivo (39200), utensilios de
 * cocina (39300) y acuñación/impresión de billetes (39910 y sus hijas).
 *
 * El seed las crea DESACTIVADAS y la migración `…_partidas_excluidas_manual`
 * las desactiva en las bases que ya existían. Si el super_admin necesita una,
 * la reactiva desde Partidas: ni el seed ni la migración la vuelven a tocar.
 */
export const PARTIDAS_EXCLUIDAS = [
  '31100',
  '31110',
  '31120',
  '31130',
  '31140',
  '31150',
  '32500',
  '34120',
  '34130',
  '34900',
  '39200',
  '39300',
  '39910',
  '39911',
  '39912',
];
