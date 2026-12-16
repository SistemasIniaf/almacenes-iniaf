## Módulo de Kardex

El Kardex es el libro de movimientos de un ítem dentro de un almacén: cada entrada, cada salida y
cada reversión, en orden cronológico, con el saldo corriendo después de cada una. Acceden a él los
mismos roles que al Stock (responsable de almacén, administrador, super administrador y
observador). Se encuentra en el grupo «Consultas» del menú principal.

A diferencia del Stock, que agrupa toda la existencia de un ítem, el Kardex necesita que el usuario
elija primero el ítem puntual que quiere consultar — el saldo corriente no tiene sentido si se
mezclan ítems distintos en la misma lectura. Si el usuario ve más de un almacén, también elige el
almacén; el responsable de almacén ve directamente el suyo.

![Kardex de un ítem, con la ENTRADA del ingreso registrado](imagenes/kardex-01-entrada.png)

*Imagen — Kardex de un ítem*

*Fuente: Elaboración propia*

### Qué muestra cada fila

- **Fecha**: la del movimiento (para una entrada, la fecha de ingreso; para una salida, la de
  entrega).
- **Movimiento**: ENTRADA, SALIDA o REVERSIÓN (esta última, cuando se anula un ingreso o un
  egreso ya entregado).
- **Documento**: el número del ingreso, egreso, traspaso o baja que originó el movimiento — con su
  gestión a la vista solo si pertenece a una gestión anterior, para no repetir el año corriente en
  cada fila.
- **Fuente de financiamiento**, **precio unitario**, y las columnas **Entrada**, **Salida** y
  **Saldo**, que van acumulando el saldo corriente.

Arriba de la tabla, la línea **«Saldo al cierre de…»** muestra el saldo de apertura: todo lo que
existía antes del período filtrado. Si se filtra un rango de fechas, ese saldo de apertura se
recalcula al primer día del rango — así la primera fila que se ve siempre parte de un saldo
correcto.

### Filtros

Los filtros van de lo general a lo específico: gestión, almacén, fuente de financiamiento, rango de
fechas y, por último, el ítem. Sin filtrar por fuente, el Kardex muestra todos los movimientos
juntos (es la forma más cómoda de operar); el reporte imprimible, en cambio, siempre los separa por
fuente, porque en el papel cada financiador tiene que poder rendir cuentas de su parte por
separado.

Desde la pantalla de Stock, cada ítem tiene un atajo directo «Ver kardex» que lleva ya elegidos el
ítem y el almacén.
