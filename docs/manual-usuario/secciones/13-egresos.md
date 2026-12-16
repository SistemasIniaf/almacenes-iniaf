## Egresos

El módulo de Egresos registra los pedidos de material que una unidad solicita al almacén. A
diferencia de un Ingreso —que lo registra directamente el encargado del almacén—, un Egreso pasa
por un circuito de decisiones antes de que el material salga físicamente del estante: lo arma el
solicitante, lo aprueba el jefe de su unidad, y lo entrega el encargado del almacén. En los
almacenes que lo requieran (ver más abajo), se suma un paso adicional de autorización antes de la
entrega.

### Quién participa

| Rol | Qué hace |
|---|---|
| Solicitador | Arma el pedido (qué lotes y qué cantidad) y lo envía. |
| Aprobador de Unidad | Aprueba o rechaza el pedido de los solicitadores de su unidad. |
| Encargado de Almacén (`responsable_almacen`) | Revisa/ajusta las cantidades finales y entrega el material. |
| Autorizador de Almacén | Solo en los almacenes que lo requieren: autoriza el pedido entre la revisión y la entrega. |

El almacén destino de un pedido es siempre el que tiene asignado el solicitante: no se elige al
armar el pedido.

### Armar y enviar un pedido

El solicitante ingresa a **Egresos → Nuevo pedido**, completa la **Justificación** (obligatoria,
hasta 300 caracteres: qué es y para qué se necesita) y agrega una o más líneas con el botón
**«Agregar ítem»**. Cada línea pide elegir un **Lote** — no un ítem suelto — de entre los que
tienen saldo disponible en el almacén; el selector muestra la descripción, cuánto hay disponible y
de qué fuente de financiamiento, y al lado de cada línea se ve la foto de catálogo del ítem como
referencia. Debajo del campo Cantidad se muestra el disponible del lote elegido, en rojo si lo
pedido lo supera.

![Formulario de un pedido nuevo con dos líneas cargadas](../imagenes/egresos-01-formulario.png)

*Imagen — Formulario de Nuevo pedido, con dos líneas (Guantes de Cuero y Papel Bond) y la
Justificación completa*

*Fuente: Elaboración propia*

Al guardar hay dos botones: **«Guardar sin enviar»** deja el pedido como borrador (reserva el
material por 48 horas; si no se envía en ese plazo, el pedido se vacía solo) y **«Guardar y enviar
al aprobador»** lo envía de una. Enviar pide confirmación y nombra a quién le llega el pedido —no
es un paso que se pueda deshacer con un botón «Cancelar»: una vez enviado, el solicitante ya no
puede editarlo ni retirarlo.

![Diálogo de confirmación antes de enviar, con el nombre del aprobador](../imagenes/egresos-02-confirmar-envio.png)

*Imagen — Confirmación de envío: el sistema nombra a PEDRO FERRANO LAURA, aprobador de la unidad*

*Fuente: Elaboración propia*

### Aprobación de unidad

El pedido enviado aparece en la bandeja del aprobador de esa unidad, marcado **«Te toca»** cuando
es su turno de decidir. El aprobador solo puede **Aprobar** o **Rechazar**: no ajusta cantidades ni
elige qué sale, esa decisión es del almacén más adelante.

![Bandeja del aprobador con el pedido marcado "Te toca"](../imagenes/egresos-03-bandeja-aprobador.png)

*Imagen — Bandeja de Egresos del aprobador, con el pedido OFNAL-00001 esperando decisión*

*Fuente: Elaboración propia*

Si aprueba, el pedido pasa al encargado del almacén. El encabezado de la ficha siempre dice con
quién está el pedido ahora mismo y desde hace cuánto tiempo.

![Pedido recién aprobado, esperando al encargado de almacén](../imagenes/egresos-04-aprobado.png)

*Imagen — Pedido aprobado: "Esperando a MAYRA RIVAS MALDONADO (resp.nacional)"*

*Fuente: Elaboración propia*

### Revisión y autorización (solo en almacenes que lo requieren)

Algunos almacenes —Oficina Nacional entre ellos— tienen activado el interruptor **«Requiere
autorización»**: en esos, entre la aprobación y la entrega se suma la revisión del encargado y la
autorización del Jefe de Unidad Administrativa. En un almacén sin ese interruptor el circuito es
más corto: aprobar alcanza para que el encargado entregue directo.

Con autorización activa, el encargado de almacén primero **revisa** las cantidades (columna
**«A entregar»**, editable) sin que esto todavía toque el stock, y envía el pedido a autorización.

![Ficha en modo revisión, con la columna editable "A entregar"](../imagenes/egresos-05-revision.png)

*Imagen — Modo revisión: el encargado puede ajustar la cantidad antes de mandarla a autorizar*

*Fuente: Elaboración propia*

![Pedido enviado a autorización](../imagenes/egresos-06-enviado-a-autorizacion.png)

*Imagen — El pedido pasa a "Pendiente de autorización"*

*Fuente: Elaboración propia*

El autorizador ve su propia bandeja y, en la ficha, solo tiene dos caminos: **Autorizar** (no
cambia cantidades, solo verifica que esté bien) o devolver —al solicitante si el problema es del
pedido, o al encargado si lo que hay que corregir es la revisión.

![Bandeja del autorizador](../imagenes/egresos-07-bandeja-autorizador.png)

*Imagen — Bandeja de MARCELO LASCANO MIRANDA (autorizador de almacén)*

*Fuente: Elaboración propia*

![Pedido autorizado, vuelve al encargado para la entrega](../imagenes/egresos-08-autorizado.png)

*Imagen — Pedido autorizado, pasa de nuevo al encargado de almacén*

*Fuente: Elaboración propia*

### Entrega

El encargado de almacén confirma la cantidad final de cada línea (puede bajarla si en el estante
hay menos de lo pedido/revisado, nunca subirla) y, al pie, toca **«Confirmar entrega»**. El sistema
pide una segunda confirmación antes de mover stock, porque esta acción es la que de verdad
descuenta el saldo del lote y genera la salida en el Kardex.

![Modo entrega, con la columna "A entregar" lista para confirmar](../imagenes/egresos-09-modo-entrega.png)

*Imagen — Modo entrega: últimas cantidades antes de confirmar*

*Fuente: Elaboración propia*

![Diálogo de confirmación de la entrega](../imagenes/egresos-10-confirmar-entrega-dialogo.png)

*Imagen — "¿Confirmar la entrega?": recién acá se descuenta el stock*

*Fuente: Elaboración propia*

![Pedido ya entregado, con stock descontado](../imagenes/egresos-11-entregado.png)

*Imagen — Pedido ENTREGADO: columnas Pedido, Revisado y Entregado, las tres en 3,00 y 10,00*

*Fuente: Elaboración propia*

### Impresión y anulación

Una vez entregado (o anulado), el encargado de almacén, el administrador o el super-administrador
pueden imprimir la **Solicitud de Materiales y/o Suministros de Almacén**: un PDF con el detalle de
lo pedido y lo despachado, y las firmas de quien aprobó, quien autorizó (si correspondió), quien
entregó y quien recibió conforme.

![PDF de la solicitud ya entregada, con las firmas de los cuatro roles que intervinieron](../imagenes/egresos-12-pdf-solicitud.png)

*Imagen — Solicitud de Materiales OFNAL-00001-2026, impresa con las firmas de Aprobador de Unidad,
Encargado de Almacenes, Autorizado por y Recibí conforme*

*Fuente: Elaboración propia*

Un pedido entregado se puede **anular** (botón rojo "Anular" en la ficha), con motivo obligatorio:
revierte el stock y deja un movimiento de reversión en el Kardex, igual que la anulación de un
ingreso.

### Reglas importantes a tener presentes

- **Un rechazo, en cualquier nivel, siempre vuelve al solicitante completo** — nunca al nivel
  anterior. El pedido queda «Devuelto», conserva su número, y el solicitante lo corrige y lo
  vuelve a enviar desde el principio del circuito.
- **Nadie puede aprobar, revisar, autorizar ni entregar su propio pedido.**
- **Sin aprobador activo en la unidad, o sin autorizador activo en el almacén, el pedido espera**:
  no hay suplencias ni se saltea ningún paso.
- El solicitante elige el **lote exacto** del que sale el material (no solo el ítem): dos lotes
  del mismo ítem pueden tener distinta fuente de financiamiento o distinto precio, y eso importa
  para la rendición de cuentas.
