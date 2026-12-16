## Módulo de Stock

El módulo de Stock muestra las existencias de cada ítem en el almacén, en tiempo real. Acceden a él
el responsable de almacén, el administrador, el super administrador y el observador de almacén
(para auditoría). La opción «Stock» se encuentra en el grupo «Consultas» del menú principal.

Es importante entender que el sistema **no guarda un número único de existencias por ítem**: el
saldo que se ve en pantalla es la SUMA de los saldos de todos los lotes de ese ítem, donde cada lote
es la línea de un ingreso con su propia cantidad, su propio precio y su propia fuente de
financiamiento. Esto permite que el mismo ítem, comprado en momentos distintos a precios distintos
o con fuentes distintas, mantenga esa información separada para fines de rendición de cuentas y de
costo real en el Kardex.

![Listado de Stock](imagenes/stock-01-listado.png)

*Imagen — Listado de Stock*

*Fuente: Elaboración propia*

El listado puede filtrarse por fuente de financiamiento, por partida presupuestaria o por el
estado «Solo bajo mínimo» (ver más abajo), y se puede buscar un ítem por su código o su
descripción. Arriba de la tabla se muestra el total de ítems filtrados y su valor total
valorizado.

### Lotes de un ítem

Al presionar sobre la fila de un ítem (la flecha a la izquierda), el sistema despliega el detalle de
sus lotes: de qué ingreso proviene cada uno, la fecha, la fuente de financiamiento, el proveedor, el
precio unitario y el saldo. Dos columnas adicionales acompañan siempre al saldo:

- **Reservado**: la cantidad de ese lote que ya está comprometida por pedidos de egreso en curso
  (enviados y todavía no entregados).
- **Disponible**: lo que de verdad se puede pedir ahora mismo (`saldo − reservado`).

![Lotes desplegados de un ítem](imagenes/stock-02-lotes.png)

*Imagen — Detalle de lotes*

*Fuente: Elaboración propia*

### Stock mínimo y máximo

Para cada ítem y almacén, el responsable de almacén (también el administrador y el super
administrador) puede configurar un stock mínimo y un stock máximo de referencia, con el ícono
correspondiente en la fila del ítem. Los dos valores son independientes y opcionales: se puede
fijar solo uno de los dos, o dejarlo vacío para quitar el límite. Esta configuración es puramente
informativa: no bloquea ningún ingreso ni egreso, solo enciende un aviso «Bajo mínimo» o «Sobre
máximo» en la fila del ítem, y habilita el filtro «Solo bajo mínimo» del listado — útil para
planificar cuándo reponer existencias.

![Diálogo de Configurar límites](imagenes/stock-03-limites.png)

*Imagen — Configurar límites de stock*

*Fuente: Elaboración propia*
