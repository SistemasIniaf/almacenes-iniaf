## Módulo de Ingresos

El módulo de Ingresos registra la entrada de material a un almacén: una compra, una reposición de
gastos, una donación o una transferencia recibida de otra entidad. Accede a él el usuario
responsable de almacén (encargado del almacén correspondiente), así como el administrador y el
super administrador para cualquier almacén. El usuario encuentra la opción «Ingresos» dentro del
grupo «Movimientos» del menú principal.

A diferencia de otros sistemas, el Ingreso **no tiene estado de borrador**: se completa el
formulario entero y, al presionar «Registrar ingreso», el sistema lo confirma de una sola vez,
numera el documento y actualiza el stock y el Kardex en el mismo momento. Si al usuario le falta
algún dato, el sistema no guarda nada y le indica exactamente qué información hace falta completar.

![Listado de Ingresos](imagenes/ingresos-01-listado.png)

*Imagen — Listado de Ingresos*

*Fuente: Elaboración propia*

### Tipos de ingreso

Al presionar «Nuevo ingreso», el usuario elige primero el **Tipo de ingreso**, que determina qué
respaldos documentales va a exigir el formulario:

| Tipo | Quién entrega | Respaldos que exige |
|---|---|---|
| **Compra** | Un proveedor registrado en el catálogo | Fecha y nota de remisión, proceso Nº/C31, certificación y proveedor |
| **Reposición de gastos** | Un proveedor (la compra ya se hizo con fondos propios o en avance) | Número de factura y certificación (la remisión y el C31 quedan opcionales) |
| **Donación** | La entidad que dona el material (no hay proveedor) | Entidad donante |
| **Transferencia** | La entidad que transfiere el material (no hay proveedor) | Entidad que transfiere |

En los cuatro casos son siempre obligatorios: la fecha y el número del informe o acta de
conformidad, el responsable de recepción, la unidad solicitante, la fuente de financiamiento y el
concepto (qué se compró o recibió, en pocas palabras). El tipo se elige una sola vez al registrar
el ingreso: después queda fijo y no se puede cambiar.

![Formulario de Nuevo ingreso vacío](imagenes/ingresos-02-formulario-vacio.png)

*Imagen — Formulario de Nuevo ingreso*

*Fuente: Elaboración propia*

### Responsable y Comisión de recepción

Todo ingreso lleva un **Responsable de recepción**, obligatorio: es la persona (con perfil
solicitador) que certificó que el material llegó conforme. Para los casos en que la verificación
del bien requiere más de una persona —por ejemplo, equipo técnico especializado que necesita ser
revisado por varios funcionarios— el sistema permite sumar una **Comisión de recepción**, opcional,
con tantos miembros como haga falta. Los miembros tienen que ser también solicitadores activos de
la institución, no pueden repetirse entre sí y ninguno puede coincidir con el responsable principal
(el sistema avisa si se intenta). El responsable sigue siendo, en todos los casos, quien firma el
documento; la comisión acompaña.

![Comisión de recepción con un miembro agregado](imagenes/ingresos-03-comision.png)

*Imagen — Comisión de recepción*

*Fuente: Elaboración propia*

### Ítems del ingreso

Debajo de la cabecera, el usuario agrega una o varias líneas con «Agregar ítem»: cada línea indica
el ítem del catálogo (con buscador, mostrando la foto de catálogo si existe), la cantidad y el
precio unitario. El sistema calcula el subtotal de cada línea y el total del ingreso en vivo, a
medida que se completan los datos. Cada línea admite además una observación corta (por ejemplo, el
color o la marca del lote), que se imprime junto a la descripción del ítem en el documento.

![Formulario de ingreso completo, listo para registrar](imagenes/ingresos-04-formulario-lleno.png)

*Imagen — Formulario de ingreso completo*

*Fuente: Elaboración propia*

Al presionar «Registrar ingreso», el sistema asigna el número correlativo del documento (por
almacén y por gestión, con el formato `ABREVIATURA-00001-2026`), crea los lotes de stock con el
saldo igual a la cantidad ingresada, y asienta el movimiento de ENTRADA en el Kardex. La fecha de
ingreso —la que define la gestión y el orden del Kardex— la asigna el sistema automáticamente en
ese momento; no se tipea.

![Ingreso recién registrado, con su número y en el listado](imagenes/ingresos-04b-despues-de-registrar.png)

*Imagen — Ingreso confirmado*

*Fuente: Elaboración propia*

### Ficha del ingreso y edición

Una vez confirmado, el ingreso puede abrirse desde el listado para ver su ficha completa. Mientras
el ingreso esté en estado «Confirmado», el responsable de almacén puede corregir los datos de la
cabecera (factura, respaldos, proveedor, responsable, unidad) desde la misma pantalla, con el botón
«Guardar cambios» al pie. Los ítems, el almacén y la fuente de financiamiento, en cambio, quedan
fijos una vez registrados: si hubo un error ahí, la corrección es anular el ingreso y registrarlo de
nuevo.

![Ficha de un ingreso confirmado](imagenes/ingresos-05-ficha-confirmado.png)

*Imagen — Ficha del ingreso*

*Fuente: Elaboración propia*

En un ingreso de tipo Donación o Transferencia, el formulario cambia los campos del proveedor y sus
respaldos por un único campo «Entidad donante» o «Entidad que transfiere», según corresponda.

![Ficha de un ingreso de tipo Donación](imagenes/ingresos-06-formulario-donacion.png)

*Imagen — Ingreso de tipo Donación*

*Fuente: Elaboración propia*

### Impresión (Ver PDF)

Desde la ficha, el botón «Ver PDF» genera la Nota de Ingreso oficial y la abre en una pestaña nueva
del navegador, lista para imprimir o descargar. El documento repite el membrete institucional, los
datos de la cabecera, el detalle de ítems con su partida presupuestaria, el total en letras y, al
pie, los espacios para las firmas de Encargado de Almacén, Unidad Solicitante y VoBo Jefe
Administrativo. Cuando el ingreso lleva miembros en la Comisión de recepción, sus nombres se
imprimen junto al del responsable.

![Nota de Ingreso impresa en PDF](imagenes/ingresos-07-pdf-nota-ingreso.png)

*Imagen — Nota de Ingreso (PDF)*

*Fuente: Elaboración propia*

### Anulación

Un ingreso confirmado **no se puede eliminar**: la corrección de un error se hace anulándolo. El
botón «Anular» pide un motivo obligatorio y, al confirmar, el sistema revierte el saldo de los
lotes a cero, registra un movimiento de REVERSIÓN en el Kardex y deja constancia de quién anuló, en
qué momento y por qué. Un ingreso solo se puede anular si ninguno de sus lotes tuvo salidas ni está
reservado por un pedido en curso; de lo contrario, el sistema lo impide y explica el motivo.

![Ingreso anulado, con el motivo a la vista](imagenes/ingresos-08-anulado.png)

*Imagen — Ingreso anulado*

*Fuente: Elaboración propia*
