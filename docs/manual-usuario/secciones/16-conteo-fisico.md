## Conteo Físico

El Conteo Físico compara lo que dice el sistema contra lo que de verdad hay en el estante. Responde
al Art. 119 del D.S. 0181 y al Manual de Administración de Almacenes (5.1–5.3), que exigen
recuentos periódicos y sorpresivos. Es un registro **puramente diagnóstico**: contarlo **no mueve
stock ni Kardex** por sí mismo — solo deja asentada la comparación, con fecha y firma. Las
diferencias que aparezcan se resuelven después, desde la misma ficha.

### Quién lo registra

El encargado de almacén de ese almacén, el administrador o el super-administrador. Lectura además
para el observador del almacén.

### Registrar un conteo

Desde **Movimientos → Conteo físico → Nuevo conteo físico**, se escribe la **Observación** (el
contexto: «Conteo sorpresivo trimestral», «Revisión puntual tras aviso de faltante»…) y se buscan
los ítems contados uno por uno con el buscador — no hace falta declarar el almacén entero: un
recuento de 5 productos es un conteo tan válido como uno completo. Por cada ítem agregado, el
sistema muestra cuánto dice el sistema (recalculado al guardar, no al mirar la pantalla) y pide la
**cantidad contada**.

![Formulario de un conteo físico con dos líneas: una contada de menos y otra de más](../imagenes/conteo-01-formulario.png)

*Imagen — Nuevo conteo físico en LA PAZ: Guantes de Cuero contado en 1 (el sistema decía 2) y Papel
Bond contado en 4 (el sistema decía 1)*

*Fuente: Elaboración propia*

Al confirmar, el sistema avisa que **no mueve stock** y que las diferencias se resuelven después.
La ficha muestra cada ítem contado con su diferencia resaltada: en rojo si **falta** (se contó
menos de lo que decía el sistema) y en gris con el signo **+** si **sobra**.

![Ficha del conteo con un faltante y un sobrante, cada uno con su botón de acción](../imagenes/conteo-02-ficha-diferencias.png)

*Imagen — Conteo LPZ-00001-2026: 1,00 PAR falta de Guantes de Cuero y 3,00 PAQUETE sobran de Papel
Bond*

*Fuente: Elaboración propia*

### Resolver un faltante

El botón **«Resolver»** de la fila abre un diálogo donde se elige cómo se resolvió: **Reposición**
(el material físicamente volvió al almacén — no mueve stock, porque el sistema nunca dejó de
contarlo) o **Descargo** (se justifica con una Baja, una Resolución o una denuncia ya tramitada por
fuera del sistema), con una observación obligatoria. El Manual da **48 horas** desde el conteo para
reponerlo; ese plazo se muestra en la ficha, pero es solo informativo — una reposición tardía igual
se registra.

![Diálogo "Resolver faltante" con la opción Descargo elegida](../imagenes/conteo-03-resolver-faltante.png)

*Imagen — Resolver faltante de Guantes de Cuero como Descargo, citando la baja ya registrada*

*Fuente: Elaboración propia*

Si el descargo es una baja de bienes, conviene registrarla primero (desde **Bajas de bienes**, ver
esa sección) y citar acá su número — la ficha del conteo tiene, de hecho, un atajo **«Dar de
baja»** junto a cada faltante que abre el formulario de Baja con el ítem ya elegido.

### Reingresar un sobrante

El botón **«Reingresar»** de la fila crea un **Ingreso real** de la diferencia, eligiendo solo la
**Fuente de financiamiento** — sin proveedor ni respaldos (nadie puede certificar de dónde vino) y
**siempre a precio Bs 0,00**, como lo exige el Manual para no inventar un costo.

![Diálogo "Reingresar sobrante" con la fuente elegida](../imagenes/conteo-04-reingresar-sobrante.png)

*Imagen — Reingresar 3,00 PAQUETE de Papel Bond, fuente REC.PROPIOS*

*Fuente: Elaboración propia*

Hecho esto, la ficha queda con las dos diferencias resueltas: el faltante marcado «Descargo» con
quién y cuándo lo registró, y el sobrante marcado «Reingresado» con el número del ingreso que
generó.

### Reporte de faltantes y sobrantes

El botón **«Reporte de faltantes y sobrantes»** genera un PDF pensado para el Jefe de la Unidad
Administrativa (Manual 3.2.j): lista solo las filas con diferencia, con su situación (repuesto,
descargo, reingresado o pendiente con el plazo), y cierra con las firmas del Encargado de Almacén y
del Jefe de la Unidad Administrativa.

![PDF del reporte de faltantes y sobrantes del conteo](../imagenes/conteo-06-reporte-pdf.png)

*Imagen — Reporte de faltantes y sobrantes del conteo LPZ-00001-2026*

*Fuente: Elaboración propia*

### Detalles a tener en cuenta

- Es **por ÍTEM, no por lote**: físicamente no se puede distinguir de qué ingreso viene cada unidad
  en el estante.
- El **Cierre de Gestión exige al menos un Conteo Físico de esa gestión** en el almacén que se
  quiere cerrar (alcanza con que exista uno, aunque sea parcial) — ver la sección de Cierre de
  Gestión.
