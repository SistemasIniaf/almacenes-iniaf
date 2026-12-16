## Reportes oficiales

El sistema distingue entre lo que se ve en pantalla y lo que se imprime para archivar o rendir
cuentas. Cada módulo de movimientos (Ingresos, Egresos, Kardex, Stock) tiene su propio botón
«Reporte», y además existe una pantalla propia de **Reportes** (menú Consultas → Reportes) con los
dos reportes oficiales que exige el Manual de Administración de Almacenes para el control
patrimonial consolidado. Todos los reportes se generan en dos formatos: **PDF**, pensado para
imprimir y archivar, y **Excel**, con el mismo contenido pero con los importes como números y
fórmulas (sirve para seguir calculando sobre él). Pueden acceder `super_admin`, `admin`,
`responsable_almacen` y `observador_almacen`; el circuito de egresos (`solicitador`, `aprobador`)
no los necesita para hacer su trabajo diario.

### Pantalla de Reportes

Al entrar a Reportes, el sistema muestra un bloque de filtros (fecha de corte, almacén, fuente de
financiamiento y partida) y, debajo, un resumen en vivo con la cantidad de ítems y el valor total
que arrojarían esos filtros antes de generar nada:

![Pantalla de Reportes con filtros y resumen](imagenes/reportes-01-pantalla.png)

*Imagen — Pantalla de Reportes: filtros y resumen «2 ítems · Total valorizado Bs 145,00»*

*Fuente: Elaboración propia*

Debajo de los filtros hay dos tarjetas, una por cada reporte oficial. Son el MISMO dato, mirado
desde dos ángulos distintos, así que sus totales **siempre cuadran entre sí**:

- **Estado de almacenes consolidado por ítem**: el detalle. Cada ítem con su cantidad, precio y
  valor, agrupado por partida y con la fuente de financiamiento como columna de cada fila.
- **Estado de almacenes consolidado por partida**: el resumen contable. Sin ítems, solo cuánto hay
  por partida y, dentro, por fuente — es el número que se reporta hacia arriba.

![Reporte PDF: Estado de almacenes consolidado por ítem](imagenes/reportes-02-estado-por-item.png)

*Imagen — Estado de almacenes consolidado por ítem, en PDF*

*Fuente: Elaboración propia*

![Reporte PDF: Estado de almacenes consolidado por partida](imagenes/reportes-03-estado-por-partida.png)

*Imagen — Estado de almacenes consolidado por partida, en PDF*

*Fuente: Elaboración propia*

Sin elegir un almacén puntual, el título del reporte agrega la leyenda «NACIONAL»: es la foto de
**todos** los almacenes juntos, no de uno en particular.

### Registro de Ingresos y Registro de Egresos

Desde el listado de Ingresos y el de Egresos, el botón «Reporte» (arriba a la derecha) despliega
las mismas dos salidas, PDF y Excel. El de Ingresos imprime un renglón por documento, en orden
cronológico, con el concepto de cada uno; los **anulados aparecen en gris, con el importe entre
paréntesis, y no suman al total general** — así el papel coincide exactamente con lo que muestra la
pantalla.

![Reporte PDF: Registro de ingresos, con un anulado en gris y un reingreso de conteo físico](imagenes/reportes-04-registro-ingresos.png)

*Imagen — Registro de ingresos en PDF: el ingreso anulado sale en gris sin sumar, y el reingreso de
un sobrante de conteo físico aparece como una fila más, a valor Bs 0*

*Fuente: Elaboración propia*

El Registro de Egresos sigue la misma lógica, pero por pedido: número, almacén, unidad,
solicitante, justificación, estado y total. Un pedido que todavía no fue entregado se valoriza por
lo **solicitado** (todavía no salió nada del almacén), y eso se aclara al pie del reporte.

![Reporte PDF: Registro de egresos](imagenes/reportes-05-registro-egresos.png)

*Imagen — Registro de egresos en PDF*

*Fuente: Elaboración propia*

### Reporte de Kardex

Desde la pantalla de Kardex, eligiendo almacén e ítem, el botón «Reporte» imprime el libro completo
de ese ítem en ese almacén: saldo de apertura, cada movimiento con su tipo (I = ingreso, E = egreso,
T = traspaso, B = baja, R = reversión) y el saldo corriente después de cada uno. Al pie deja espacio
para las firmas de Encargado de Almacén y VoBo Jefe Administrativo.

![Reporte PDF de Kardex de un ítem, mostrando entrada, salida por egreso, traspaso y baja](imagenes/reportes-06-kardex.png)

*Imagen — Kardex de Guantes de Cuero en Oficina Nacional: entrada por compra, salida por egreso
entregado, salida por traspaso y salida por baja, con el saldo corriente columna por columna*

*Fuente: Elaboración propia*

### Existencias disponibles

Desde Stock, el botón «Reporte» ofrece un tercer documento, **Existencias disponibles**: es la
misma tabla que se ve en pantalla, llevada al papel, con las columnas Saldo, Reservado y
Disponible. A diferencia de los dos reportes oficiales (que muestran el saldo «en el estante», sin
mirar los pedidos en curso), este SÍ descuenta lo reservado por pedidos pendientes — por eso lleva
la hora exacta en el encabezado, no solo la fecha: lo reservado cambia con cada pedido nuevo que se
registra.

![Reporte PDF: Existencias disponibles](imagenes/reportes-07-existencias-disponibles.png)

*Imagen — Existencias disponibles, con Saldo/Reservado/Disponible por ítem*

*Fuente: Elaboración propia*

### Resumen de para qué sirve cada uno

| Reporte | Para qué sirve |
|---|---|
| Estado de almacenes por ítem | El detalle patrimonial: qué hay, a qué precio, de qué fuente |
| Estado de almacenes por partida | El resumen contable que se reporta hacia arriba |
| Registro de ingresos | El libro de compras/donaciones/transferencias de un período |
| Registro de egresos | El libro de lo solicitado y entregado a las unidades |
| Kardex de un ítem | La trazabilidad completa de un ítem en un almacén |
| Existencias disponibles | Una foto operativa de qué se puede comprometer en un pedido nuevo, ahora mismo |
