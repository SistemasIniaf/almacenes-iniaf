## Cierre de Gestión

El Cierre de Gestión es la acción que congela una gestión (año fiscal) en un almacén: a partir de
ese momento no se puede registrar, editar ni anular ningún ingreso, egreso, traspaso o baja con
fecha de esa gestión, y los saldos finales de cada lote pasan a ser el saldo inicial de la gestión
siguiente. Solo lo ejecuta `super_admin` (menú Administración → Cierre de gestión); `admin` lo ve
pero sin el botón.

### Qué exige el sistema antes de dejar cerrar

Cada almacén cierra sus gestiones **en orden**, una por una, y el sistema muestra para cada uno su
situación real:

![Pantalla de Cierre de Gestión: LPZ lista para cerrar, OFNAL bloqueada por falta de conteo físico](imagenes/cierre-01-estado.png)

*Imagen — Estado de cada almacén frente al cierre de la gestión 2026: Cochabamba y Santa Cruz sin
movimientos, La Paz en condiciones de cerrar, y Oficina Nacional bloqueada porque todavía no tiene
ningún Conteo Físico registrado de esa gestión*

*Fuente: Elaboración propia*

Dos condiciones bloquean el cierre, y el sistema las nombra en la misma pantalla, con enlace directo
a resolverlas:

1. **Pedidos de egreso sin resolver** (ni entregados ni desistidos) de esa gestión.
2. **Falta de Conteo Físico**: exige la Ley (Art. 119 D.S. 0181) un inventario físico antes de
   cerrar — alcanza con que exista al menos un Conteo Físico de esa gestión en ese almacén, aunque
   sea parcial (no hace falta contar todo el catálogo). Mientras falte, el botón «Cerrar» queda
   deshabilitado y el aviso enlaza directo a «Registrar el conteo físico».

### Cerrar la gestión

Al apretar «Cerrar 2026», el sistema explica con claridad qué va a pasar y, si la gestión **todavía
no terminó** (un cierre anticipado, a mitad de año), exige marcar que se entiende que el almacén
queda congelado hasta el 1º de enero siguiente:

![Diálogo de confirmación de cierre anticipado, con el checkbox marcado](imagenes/cierre-02-confirmar.png)

*Imagen — Confirmación de cierre: qué se congela, que no hay reapertura, y la advertencia de cierre
ANTICIPADO cuando se cierra antes de que termine el año*

*Fuente: Elaboración propia*

Una vez confirmado, la fila pasa a «Al día» y el cierre queda en la tabla de abajo, con el saldo
final valorizado y el acta a mano:

![Historial de cierres realizados, con los dos almacenes ya cerrados](imagenes/cierre-03-historial.png)

*Imagen — Cierres realizados: los dos almacenes marcados «anticipado» (se cerraron antes de fin de
año), con su saldo final en bolivianos*

*Fuente: Elaboración propia*

### El acta de cierre

Cada cierre genera un acta en PDF, con el resumen valorizado, los documentos de la gestión
(válidos y anulados), los Conteos Físicos que lo respaldan, y los últimos ingresos y salidas de esa
gestión a modo de verificación:

![Acta de cierre de gestión en PDF](imagenes/cierre-04-acta-pdf.png)

*Imagen — Acta de cierre de gestión 2026 de Oficina Nacional: resumen valorado, documentos de la
gestión y conteos físicos que la respaldan*

*Fuente: Elaboración propia*

### Cuadros 5 y 6 para el Ministerio de Economía

Aparte del acta (que es el documento INTERNO del cierre), el botón «Reportes» de esta misma
pantalla genera los **Cuadros 5 y 6** que pide la Dirección General de Contabilidad Fiscal (DGCF)
para el cierre contable: el Cuadro 5 es el resumen por partida y el Cuadro 6 el detalle por ítem,
los dos con saldo inicial, entradas, salidas y saldo final en cantidades y en bolivianos. Se eligen
por gestión y por almacén, o «institucional» (todos los almacenes juntos, sin contar los
traspasos entre ellos dos veces):

![Cuadro 6 de la DGCF: detalle institucional por ítem](imagenes/cierre-05-cuadros-dgcf.png)

*Imagen — Cuadro 6 (DGCF — R1.06), consolidado institucional al 31 de diciembre de 2026*

*Fuente: Elaboración propia*

Si se pide el cuadro de un almacén que **todavía no cerró** esa gestión, el sistema igual lo arma
en el momento (una vista previa de lo que daría cerrar hoy mismo), marcado como **PROVISIONAL**.

### En una frase

El acta certifica que SE HIZO el cierre y con qué respaldo; los Cuadros DGCF son el formato que
exige el Ministerio para rendir cuentas de ese cierre. Los dos salen de los mismos datos guardados,
así que siempre van a coincidir entre sí.
