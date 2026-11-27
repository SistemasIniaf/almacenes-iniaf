/**
 * `LPZ-00001-2026`, como se imprime en todos los documentos: abreviatura del
 * almacen, correlativo de 5 digitos y gestion (2026-11-26, pedido de la
 * institucion: antes era `001-2026` y no decia de que almacen era). Un almacen
 * que todavia no tiene abreviatura sale sin ella: `00001-2026`.
 *
 * Del lado del servidor se usa en el REPORTE de kardex (en el papel el numero
 * va entero y la fila es una celda de texto) y en los mensajes de error que
 * nombran documentos.
 *
 * **Tiene que coincidir con `numeroDocumento()` de `lib/formato.ts` del
 * frontend.** Es el UNICO formateo de numero de documento del servidor. Si
 * vuelve a cambiar el formato, este es el segundo lugar a tocar.
 */
export const DIGITOS_CORRELATIVO = 5;

export function formatearNumero(
  numero?: number | null,
  gestion?: number | null,
  abreviatura?: string | null,
): string | null {
  if (numero == null || gestion == null) return null;
  const correlativo = `${String(numero).padStart(DIGITOS_CORRELATIVO, '0')}-${gestion}`;
  return abreviatura ? `${abreviatura}-${correlativo}` : correlativo;
}
