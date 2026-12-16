## Catálogo: Almacenes

El catálogo de Almacenes lista los almacenes físicos de la institución. Cada almacén lleva su
**propio stock y sus propios correlativos** de documentos (un ingreso en La Paz y uno en Oficina
Nacional pueden compartir el mismo número, porque cada serie es independiente), aunque todos
comparten el mismo catálogo de ítems, partidas y fuentes de financiamiento. Solo el Super
administrador escribe en este catálogo.

![Listado de Almacenes](../imagenes/almacenes-01-listado.png)

*Imagen — Listado de Almacenes*

*Fuente: Elaboración propia*

Cada almacén tiene un **Nombre** y una **Abreviatura** (única, en mayúsculas, hasta 20
caracteres), que es la que se imprime en el número de cada documento (`LPZ-00001-2026`). Además,
se eligen qué **Unidades solicitantes** ofrece ese almacén al registrar un ingreso (de toda la
estructura del organigrama, normalmente solo tiene sentido ofrecer las unidades de esa zona o
cercanas), y si está **activo**.

### Requiere autorización

Un interruptor, "Requiere autorización", agrega un paso extra al circuito de egresos de ESE
almacén: después de que el aprobador de la unidad aprueba el pedido y el responsable del almacén
revisa las cantidades, un **Autorizador de almacén** (un rol propio, único por almacén) tiene que
autorizar antes de que el material salga. Está pensado para almacenes grandes (como Oficina
Nacional) donde conviene un control adicional del Jefe de la Unidad Administrativa antes de la
entrega. Los almacenes con el interruptor apagado siguen el circuito normal de dos pasos (aprobar
y entregar).

![Formulario de edición de un Almacén, con "Requiere autorización" activo y sus unidades solicitantes](../imagenes/almacenes-02-requiere-autorizacion.png)

*Imagen — Formulario de edición de un Almacén, con "Requiere autorización" activo*

*Fuente: Elaboración propia*

### Dar de baja un almacén

Igual que una unidad, un almacén solo se da de baja **vacío**: sin pedidos sin cerrar (ni
siquiera los que todavía no se enviaron, porque ya reservan material), sin lotes con saldo y sin
usuarios activos asignados a él. Si queda material, primero hay que trasladarlo a otro almacén
(ver "Traspasos entre almacenes").
