## Bajas de Bienes

La Baja de Bienes registra que algo salió del almacén **sin que lo haya retirado un solicitante
ni se haya traspasado a otro almacén**: una merma, un vencimiento, un hurto, un siniestro o una
disposición definitiva ya resuelta (con Resolución, acta de destrucción, denuncia o aviso a la
aseguradora) por fuera del sistema. El sistema **no tramita** esos procesos administrativos —eso
pasa por Asesoría Legal, la Policía o la aseguradora, según corresponda—, solo deja registrado que
el bien salió y por qué.

### Quién la registra

El encargado de almacén de ese almacén, el administrador o el super-administrador. Es una
operación de rutina (como un ingreso), no un cambio estructural como un traspaso.

### Registrar una baja

Desde **Movimientos → Bajas de bienes → Nueva baja**: el almacén queda fijo en el del encargado que
la registra (solo el administrador o el super-administrador lo eligen). Hay que elegir una
**Causal**, de las cinco que prevé el Manual de Administración de Almacenes:

| Causal |
|---|
| Disposición definitiva |
| Hurto, robo o pérdida fortuita |
| Merma, vencimiento o deterioro |
| Inutilización u obsolescencia |
| Siniestro |

Además se pide el **Respaldo** (texto libre: número de Resolución, de acta de la comisión, de
denuncia o de aviso a la aseguradora — el documento ya existe afuera del sistema, acá solo se cita)
y el **Motivo**, en lenguaje llano.

Igual que en un Traspaso, debajo aparece la lista de lotes de ese almacén con saldo, se marca el o
los lotes a dar de baja, y se puede ajustar la cantidad (por defecto propone todo el disponible).

![Formulario de una baja, con causal "Merma, vencimiento o deterioro" y un lote marcado](../imagenes/bajas-01-formulario.png)

*Imagen — Nueva baja: 2,00 PAR de Guantes de Cuero, causal Merma/vencimiento/deterioro, con
respaldo y motivo completos*

*Fuente: Elaboración propia*

Al confirmar, el sistema avisa que **no se puede deshacer**, descuenta el saldo del lote al
instante y dentro del Kardex el movimiento queda marcado con el origen «B» (de Baja) y el detalle
cita la causal.

![Ficha de la baja ya registrada](../imagenes/bajas-02-ficha.png)

*Imagen — Baja OFNAL-00001-2026 registrada, con la causal, el respaldo y el motivo*

*Fuente: Elaboración propia*

### Detalles a tener en cuenta

- **Solo se da de baja lo DISPONIBLE**: nunca material que un pedido en curso ya tiene reservado.
- No crea ningún lote nuevo en ningún lado — a diferencia de un Traspaso, que sí lo hace en el
  destino.
- No se edita ni se anula: un error se corrige dando de alta una baja nueva (y, si corresponde, con
  la corrección administrativa aparte que haga falta).
- Está pensada para enlazarse con el módulo de **Conteo Físico**: cuando un conteo detecta un
  faltante que se resuelve como descargo, el atajo «Dar de baja» de esa pantalla abre este mismo
  formulario con el ítem y la referencia del conteo ya precargados (ver la sección de Conteo
  Físico).
