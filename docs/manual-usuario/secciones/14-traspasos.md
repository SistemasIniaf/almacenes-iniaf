## Traspasos entre almacenes

El Traspaso mueve material de un almacén a otro — típico cuando un almacén se cierra o cuando hace
falta reforzar el stock de otra sede. Es una operación **exclusiva del super-administrador** y, a
diferencia de un Egreso, es **inmediata**: no pasa por ningún circuito de aprobación.

### Registrar un traspaso

Desde **Administración → Traspasos → Nuevo traspaso**, se elige el **Almacén de origen** y el
**Almacén de destino** (no pueden ser el mismo) y se escribe el **Motivo**. Al elegir el origen, el
sistema trae la lista de sus lotes con saldo, cada uno con su Fuente de financiamiento, precio
unitario, saldo y lo reservado por pedidos en curso. Se marcan los lotes a mover con el casillero
de la izquierda (o con **«Elegir todo el almacén»**) y, para cada uno, se puede bajar la cantidad
propuesta (que por defecto es todo lo disponible).

![Formulario de traspaso: origen Oficina Nacional, destino La Paz, un lote de Guantes de Cuero seleccionado](../imagenes/traspasos-01-formulario.png)

*Imagen — Nuevo traspaso: 2,00 PAR de Guantes de Cuero de OFICINA NACIONAL a OFICINA DEPARTAMENTAL
DE SEMILLAS - LA PAZ*

*Fuente: Elaboración propia*

Al confirmar, el sistema avisa que la acción **no se puede deshacer** y resume cuántos lotes y por
cuánto valor se van a mover. Una vez registrado, el saldo baja en el origen y aparece en el destino
con el mismo precio y la misma fuente de financiamiento.

![Ficha del traspaso ya registrado](../imagenes/traspasos-02-ficha.png)

*Imagen — Traspaso OFNAL-00001-2026 registrado, con el detalle del lote movido*

*Fuente: Elaboración propia*

### Detalles a tener en cuenta

- **Solo se traspasa lo DISPONIBLE**, nunca lo reservado por un pedido en curso: si hay material
  comprometido, primero hay que resolver esos pedidos (entregarlos, rechazarlos o esperar a que
  venzan).
- En el almacén de destino, el lote que llega queda como un lote más: el stock, los egresos, el
  kardex y los reportes lo tratan igual que a cualquier otro — no se nota que vino de un traspaso,
  salvo en el detalle del lote, donde figura el documento de origen.
- El correlativo del traspaso es propio por almacén de ORIGEN y gestión (serie `OFNAL-00001-2026`
  en este ejemplo).
- No se edita ni se anula: un error se corrige con un traspaso nuevo en sentido contrario.
- El documento se puede imprimir con el botón **«Ver PDF»** de la ficha.
