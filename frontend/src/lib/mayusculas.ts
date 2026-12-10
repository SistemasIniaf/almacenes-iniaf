/**
 * Pasa a MAYÚSCULAS el texto de un campo SIN mover el cursor (2026-12-10).
 *
 * Reemplazar el valor por uno distinto (la versión en mayúsculas) hace que
 * React lo reescriba en el DOM, y el navegador manda el cursor al FINAL: al
 * corregir una letra en medio de un nombre, la primera entraba bien y las
 * siguientes caían al final del texto. Se escribe la versión en mayúsculas en
 * el propio elemento ANTES de avisar a React y se restaura la posición; así,
 * cuando React compara, el valor ya coincide y no lo toca.
 */
export function aMayusculas(
  elemento: HTMLInputElement | HTMLTextAreaElement
): string {
  const original = elemento.value
  const mayus = original.toLocaleUpperCase()
  if (mayus === original) return original

  const { selectionStart, selectionEnd } = elemento
  elemento.value = mayus
  // Solo si la longitud no cambió (algún carácter raro, como «ß», pasa a dos
  // letras): ahí la posición vieja no apunta al mismo lugar.
  if (
    mayus.length === original.length &&
    selectionStart !== null &&
    selectionEnd !== null
  ) {
    elemento.setSelectionRange(selectionStart, selectionEnd)
  }
  return mayus
}
