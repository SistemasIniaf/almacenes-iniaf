# Manual de Usuario

## Sistema de Almacenes

**Instituto Nacional de Innovación Agropecuaria y Forestal (INIAF)**

Dirección General Ejecutiva — Área de Sistemas

La Paz – Bolivia

2026

---

El Sistema de Almacenes es una herramienta informática desarrollada para apoyar el registro,
control y seguimiento del manejo de almacenes del Instituto Nacional de Innovación Agropecuaria y
Forestal (INIAF), en cumplimiento del Manual de Administración de Almacenes institucional y del
Decreto Supremo 0181. El presente Manual de Usuario describe el funcionamiento de cada uno de los
módulos del sistema y proporciona una guía práctica para el registro, consulta y administración de
la información, facilitando el aprendizaje y uso de la aplicación por parte de los diferentes
usuarios de la institución.

---

## Tabla de Imágenes

1. Pantalla de inicio de sesión — `imagenes/acceso-01-login.png`
2. Aviso de usuario o contraseña incorrectos — `imagenes/acceso-02-login-error.png`
3. Pantalla de Inicio tras un ingreso correcto (responsable de almacén) — `imagenes/acceso-03-inicio.png`
4. Listado de usuarios, con el rol de cada cuenta, su unidad/almacén y el estado — `imagenes/usuarios-01-listado.png`
5. Formulario de alta de un usuario nuevo — `imagenes/usuarios-02-formulario-nuevo.png`
6. El sistema exige completar "Sus pedidos los aprueba" cuando la unidad elegida no tiene aprobador — `imagenes/usuarios-02b-creado-listado.png`
7. Datos de acceso copiados al portapapeles, listos para enviar al nuevo usuario — `imagenes/usuarios-02c-copiar-credenciales.png`
8. Selector de Titular al editar una cuenta de puesto (responsable de almacén) — `imagenes/usuarios-03-nueva-persona.png`
9. Bloque de entrega de almacén, sin conteos físicos disponibles todavía — `imagenes/usuarios-04-entrega-sin-conteo.png`
10. Bloque de entrega de almacén completo — `imagenes/usuarios-04b-entrega-completa.png`
11. Diálogo de datos de acceso tras un cambio de titular — `imagenes/usuarios-04c-guardado.png`
12. Panel de Titulares anteriores, mostrando la entrega de almacén verificada — `imagenes/usuarios-05-titulares.png`
13. Diálogo de Contraseña inicial — `imagenes/usuarios-06-clave-inicial.png`
14. Menú lateral completo, con los cuatro grupos desplegados — `imagenes/navegacion-01-menu-completo.png`
15. El grupo "Administración" plegado: el resto del menú sube y queda más a mano — `imagenes/navegacion-02-menu-plegado.png`
16. Árbol de Unidades — `imagenes/unidades-01-arbol.png`
17. Organigrama a una fecha, con los cambios registrados — `imagenes/unidades-02-organigrama.png`
18. Panel de Historial de una unidad — `imagenes/unidades-03-historial.png`
19. Listado de Almacenes — `imagenes/almacenes-01-listado.png`
20. Formulario de edición de un Almacén, con "Requiere autorización" activo — `imagenes/almacenes-02-requiere-autorizacion.png`
21. Árbol de Partidas (Clasificador por Objeto del Gasto) — `imagenes/partidas-01-arbol.png`
22. Listado de Ítems — `imagenes/items-01-listado.png`
23. Formulario de alta de un ítem, con la foto ya cargada — `imagenes/items-02-formulario-con-foto.png`
24. Listado de Ítems con las fotos ya cargadas — `imagenes/items-03-listado-con-fotos.png`
25. Listado de Proveedores — `imagenes/proveedores-01-listado.png`
26. Formulario de alta de un proveedor — `imagenes/proveedores-02-formulario.png`
27. Listado de Fuentes de Financiamiento (40 fuentes institucionales) — `imagenes/fuentes-01-listado.png`
28. Listado de Ingresos — `imagenes/ingresos-01-listado.png`
29. Formulario de Nuevo ingreso — `imagenes/ingresos-02-formulario-vacio.png`
30. Comisión de recepción — `imagenes/ingresos-03-comision.png`
31. Formulario de ingreso completo — `imagenes/ingresos-04-formulario-lleno.png`
32. Ingreso confirmado — `imagenes/ingresos-04b-despues-de-registrar.png`
33. Ficha del ingreso — `imagenes/ingresos-05-ficha-confirmado.png`
34. Ingreso de tipo Donación — `imagenes/ingresos-06-formulario-donacion.png`
35. Nota de Ingreso (PDF) — `imagenes/ingresos-07-pdf-nota-ingreso.png`
36. Ingreso anulado — `imagenes/ingresos-08-anulado.png`
37. Listado de Stock — `imagenes/stock-01-listado.png`
38. Detalle de lotes — `imagenes/stock-02-lotes.png`
39. Configurar límites de stock — `imagenes/stock-03-limites.png`
40. Kardex de un ítem — `imagenes/kardex-01-entrada.png`
41. Formulario de Nuevo pedido, con dos líneas (Guantes de Cuero y Papel Bond) y la
Justificación completa — `imagenes/egresos-01-formulario.png`
42. Confirmación de envío: el sistema nombra a PEDRO FERRANO LAURA, aprobador de la unidad — `imagenes/egresos-02-confirmar-envio.png`
43. Bandeja de Egresos del aprobador, con el pedido OFNAL-00001 esperando decisión — `imagenes/egresos-03-bandeja-aprobador.png`
44. Pedido aprobado: "Esperando a MAYRA RIVAS MALDONADO (resp.nacional)" — `imagenes/egresos-04-aprobado.png`
45. Modo revisión: el encargado puede ajustar la cantidad antes de mandarla a autorizar — `imagenes/egresos-05-revision.png`
46. El pedido pasa a "Pendiente de autorización" — `imagenes/egresos-06-enviado-a-autorizacion.png`
47. Bandeja de MARCELO LASCANO MIRANDA (autorizador de almacén) — `imagenes/egresos-07-bandeja-autorizador.png`
48. Pedido autorizado, pasa de nuevo al encargado de almacén — `imagenes/egresos-08-autorizado.png`
49. Modo entrega: últimas cantidades antes de confirmar — `imagenes/egresos-09-modo-entrega.png`
50. "¿Confirmar la entrega?": recién acá se descuenta el stock — `imagenes/egresos-10-confirmar-entrega-dialogo.png`
51. Pedido ENTREGADO: columnas Pedido, Revisado y Entregado, las tres en 3,00 y 10,00 — `imagenes/egresos-11-entregado.png`
52. Solicitud de Materiales OFNAL-00001-2026, impresa con las firmas de Aprobador de Unidad,
Encargado de Almacenes, Autorizado por y Recibí conforme — `imagenes/egresos-12-pdf-solicitud.png`
53. Nuevo traspaso: 2,00 PAR de Guantes de Cuero de OFICINA NACIONAL a OFICINA DEPARTAMENTAL
DE SEMILLAS - LA PAZ — `imagenes/traspasos-01-formulario.png`
54. Traspaso OFNAL-00001-2026 registrado, con el detalle del lote movido — `imagenes/traspasos-02-ficha.png`
55. Nueva baja: 2,00 PAR de Guantes de Cuero, causal Merma/vencimiento/deterioro, con
respaldo y motivo completos — `imagenes/bajas-01-formulario.png`
56. Baja OFNAL-00001-2026 registrada, con la causal, el respaldo y el motivo — `imagenes/bajas-02-ficha.png`
57. Nuevo conteo físico en LA PAZ: Guantes de Cuero contado en 1 (el sistema decía 2) y Papel
Bond contado en 4 (el sistema decía 1) — `imagenes/conteo-01-formulario.png`
58. Conteo LPZ-00001-2026: 1,00 PAR falta de Guantes de Cuero y 3,00 PAQUETE sobran de Papel
Bond — `imagenes/conteo-02-ficha-diferencias.png`
59. Resolver faltante de Guantes de Cuero como Descargo, citando la baja ya registrada — `imagenes/conteo-03-resolver-faltante.png`
60. Reingresar 3,00 PAQUETE de Papel Bond, fuente REC.PROPIOS — `imagenes/conteo-04-reingresar-sobrante.png`
61. Reporte de faltantes y sobrantes del conteo LPZ-00001-2026 — `imagenes/conteo-06-reporte-pdf.png`
62. Pantalla de Reportes: filtros y resumen «2 ítems · Total valorizado Bs 145,00» — `imagenes/reportes-01-pantalla.png`
63. Estado de almacenes consolidado por ítem, en PDF — `imagenes/reportes-02-estado-por-item.png`
64. Estado de almacenes consolidado por partida, en PDF — `imagenes/reportes-03-estado-por-partida.png`
65. Registro de ingresos en PDF: el ingreso anulado sale en gris sin sumar, y el reingreso de
un sobrante de conteo físico aparece como una fila más, a valor Bs 0 — `imagenes/reportes-04-registro-ingresos.png`
66. Registro de egresos en PDF — `imagenes/reportes-05-registro-egresos.png`
67. Kardex de Guantes de Cuero en Oficina Nacional: entrada por compra, salida por egreso
entregado, salida por traspaso y salida por baja, con el saldo corriente columna por columna — `imagenes/reportes-06-kardex.png`
68. Existencias disponibles, con Saldo/Reservado/Disponible por ítem — `imagenes/reportes-07-existencias-disponibles.png`
69. Estado de cada almacén frente al cierre de la gestión 2026: Cochabamba y Santa Cruz sin
movimientos, La Paz en condiciones de cerrar, y Oficina Nacional bloqueada porque todavía no tiene
ningún Conteo Físico registrado de esa gestión — `imagenes/cierre-01-estado.png`
70. Confirmación de cierre: qué se congela, que no hay reapertura, y la advertencia de cierre
ANTICIPADO cuando se cierra antes de que termine el año — `imagenes/cierre-02-confirmar.png`
71. Cierres realizados: los dos almacenes marcados «anticipado» (se cerraron antes de fin de
año), con su saldo final en bolivianos — `imagenes/cierre-03-historial.png`
72. Acta de cierre de gestión 2026 de Oficina Nacional: resumen valorado, documentos de la
gestión y conteos físicos que la respaldan — `imagenes/cierre-04-acta-pdf.png`
73. Cuadro 6 (DGCF — R1.06), consolidado institucional al 31 de diciembre de 2026 — `imagenes/cierre-05-cuadros-dgcf.png`
74. Pantalla de Logos: INIAF e INIAF (fondo oscuro) con el original de fábrica, y Ministerio ya
reemplazado por una prueba — `imagenes/logos-01-pantalla.png`
75. Historial del casillero Ministerio: la versión anterior queda disponible para volver a
usarla con un clic, o para eliminarla — `imagenes/logos-02-historial.png`

---

## Objetivo General

El presente Manual de Usuario tiene como objetivo proporcionar una guía práctica para el uso del
Sistema de Almacenes del Instituto Nacional de Innovación Agropecuaria y Forestal (INIAF),
describiendo los procedimientos necesarios para el registro, consulta, actualización y seguimiento
de la información administrada por la aplicación en sus **9 o más almacenes** institucionales.

El sistema reemplaza al anterior sistema de almacenes del INIAF, incorporando control de stock por
LOTE y por fuente de financiamiento, una cadena de aprobación de dos a cuatro niveles según el
almacén, trazabilidad completa de quién firmó cada documento (incluso cuando cambia el titular de
una cuenta), y el cumplimiento de las disposiciones del Manual de Administración de Almacenes del
INIAF (abril 2018) y del Decreto Supremo 0181 (Normas Básicas del Sistema de Administración de
Bienes y Servicios).

Este manual describe el funcionamiento de cada uno de los módulos del sistema y proporciona una
guía práctica para facilitar su aprendizaje y uso por parte del personal del Instituto.

## Acceso al Sistema

El Sistema de Almacenes del INIAF fue desarrollado bajo una arquitectura web, por lo que se accede
desde cualquier navegador mediante la dirección que la institución habilite para el efecto. El
acceso está restringido exclusivamente a usuarios previamente registrados y habilitados por el
administrador del sistema: **no existe una pantalla de registro público**, ni una opción de "crear
cuenta nueva". Toda cuenta se crea desde el módulo de Usuarios, exclusivamente por quien tiene el
rol de **Super administrador**.

Para ingresar, el usuario debe escribir su **Usuario** y su **Contraseña** en la pantalla de
inicio y presionar "Iniciar sesión".

![Pantalla de inicio de sesión](imagenes/acceso-01-login.png)

*Imagen 1. Pantalla de inicio de sesión*

*Fuente: Elaboración propia*

Es importante señalar que el sistema distingue mayúsculas de minúsculas **únicamente en la
contraseña**; el nombre de usuario sí se interpreta tal cual se escribió, sin forzar mayúsculas
(a diferencia de casi todos los demás campos de texto del sistema, que si se escriben en
mayúsculas automáticamente). Si el usuario o la contraseña no coinciden con lo registrado, el
sistema no indica cuál de los dos campos falló —por seguridad— y muestra un único aviso:

![Aviso de usuario o contraseña incorrectos](imagenes/acceso-02-login-error.png)

*Imagen 2. Aviso de usuario o contraseña incorrectos*

*Fuente: Elaboración propia*

Si el inicio de sesión es correcto, el sistema redirige a la pantalla de **Inicio**, que varía
según el rol: un responsable de almacén ve accesos directos para registrar un ingreso, ver el
stock y el kardex, y tarjetas con la cantidad de pedidos pendientes de aprobación, de revisión, de
entrega y de autorización (estas últimas solo si su almacén la requiere).

![Pantalla de Inicio tras un ingreso correcto](imagenes/acceso-03-inicio.png)

*Imagen 3. Pantalla de Inicio tras un ingreso correcto (responsable de almacén)*

*Fuente: Elaboración propia*

### Cierre de sesión por inactividad

Por seguridad, la sesión se cierra automáticamente a los **30 minutos sin actividad** del mouse o
el teclado. Un minuto antes de que esto ocurra, el sistema muestra un aviso ("¿Seguís ahí?") que
permite continuar trabajando sin perder lo que se estaba haciendo. Si la sesión se cierra, basta
con volver a iniciar sesión con las mismas credenciales.

### Olvido de contraseña o cuenta bloqueada

El sistema no tiene una opción de "recuperar contraseña" autoservicio: si el usuario olvida su
contraseña, debe comunicarse con el administrador del sistema para que la restablezca a la
contraseña inicial institucional (que el administrador le volverá a indicar). Como medida de
seguridad adicional, **10 intentos fallidos seguidos** con la misma cuenta la bloquean durante 15
minutos.

## Usuarios y Roles

El acceso al Sistema de Almacenes se controla mediante usuarios y roles. Cada usuario dispone de
credenciales personales (usuario y contraseña) y es responsable de las operaciones realizadas bajo
su cuenta. El módulo de Usuarios, dentro de "Administración" en el menú lateral, es accesible
**únicamente para el Super administrador**: es quien crea, edita, da de baja y restablece la
contraseña de cualquier cuenta del sistema. El rol Administrador puede ENTRAR a la pantalla y ver
el listado, pero no tiene ninguna acción de escritura disponible (ni botón "Nuevo usuario", ni
íconos de editar).

![Listado de usuarios](imagenes/usuarios-01-listado.png)

*Imagen 4. Listado de usuarios, con el rol de cada cuenta, su unidad/almacén y el estado*

*Fuente: Elaboración propia*

### Roles del sistema

El sistema define siete roles fijos. Cada cuenta tiene exactamente uno:

| Rol | Descripción |
|---|---|
| **Super administrador** | Acceso total al sistema. Es **único**: no puede existir una segunda cuenta con este rol, ni siquiera inactiva. Su rol no se puede cambiar a otro, y nadie —ni él mismo— puede desactivar su propia cuenta. No necesita unidad, almacén ni cargo. |
| **Administrador** | Igual que el Super administrador salvo en cuatro catálogos: no crea, edita ni da de baja Unidades, Almacenes, Partidas ni Fuentes de Financiamiento (solo los lee, para usarlos en los selectores de otras pantallas), y sobre Usuarios solo mira. Es único mientras está activo (puede haber varios a lo largo del tiempo, pero nunca dos activos a la vez). |
| **Solicitador** | Pide materiales para su unidad. Requiere unidad y almacén (el destino fijo de sus pedidos). Puede haber varios solicitadores por unidad. |
| **Aprobador** | Aprueba o rechaza los pedidos (egresos) de su unidad, en el primer nivel del circuito. Único activo por unidad. |
| **Responsable de almacén** | Registra los ingresos de su almacén y entrega el material de los pedidos ya aprobados (y autorizados, si el almacén lo requiere). Único activo por almacén. |
| **Autorizador de almacén** | Solo existe en los almacenes marcados "Requiere autorización" (ver Catálogo de Almacenes): autoriza la entrega después de que el responsable revisó las cantidades, antes de que el material salga. Único activo por almacén. |
| **Observador de almacén** | Rol de solo consulta, para auditoría: ve el movimiento de uno o varios almacenes (los que se le asignen) sin poder registrar ni aprobar nada. |

### Registrar un nuevo usuario

Para crear una cuenta, el Super administrador presiona "Nuevo usuario" en la esquina superior
derecha del listado. El formulario pide, en este orden: **Rol**, **Almacén** y/o **Unidad** (los
campos que correspondan según el rol elegido — un Solicitador necesita los dos, un Administrador no
necesita ninguno), **Nombre completo**, **CI**, **Cargo** (obligatorio salvo para Administrador y
Super administrador, que no ocupan un puesto en el organigrama), y **Usuario** (el nombre con el
que inicia sesión). Los campos marcados con asterisco rojo (*) son obligatorios.

![Formulario de alta de un usuario nuevo, con un Solicitador en la Unidad de Planificación y Gestión Institucional](imagenes/usuarios-02-formulario-nuevo.png)

*Imagen 5. Formulario de alta de un usuario nuevo*

*Fuente: Elaboración propia*

Una cosa importante: **al crear un usuario no se elige contraseña**. Toda cuenta nace con una
**contraseña inicial** única para todo el sistema (que el Super administrador puede consultar o
cambiar desde el botón "Contraseña inicial", ver más abajo), y el nuevo usuario puede cambiarla
después si quiere, desde su propio menú ("Cambiar contraseña") — no es obligatorio.

Si el solicitador que se está creando pertenece a una unidad que **no tiene un aprobador activo**
(o cuyo aprobador es la misma persona que está solicitando), el sistema exige elegir manualmente
quién va a aprobar sus pedidos, con un aviso en rojo:

![Aviso cuando la unidad no tiene aprobador activo](imagenes/usuarios-02b-creado-listado.png)

*Imagen 6. El sistema exige completar "Sus pedidos los aprueba" cuando la unidad elegida no tiene aprobador*

*Fuente: Elaboración propia*

Una vez creada la cuenta, en la fila del usuario aparece un pequeño ícono de copiar (⧉) junto a su
nombre de usuario: al presionarlo, el sistema copia al portapapeles un texto listo para pegar en
WhatsApp o correo, con el enlace del sistema, el usuario y la contraseña (esta última solo si la
cuenta todavía tiene la contraseña inicial sin cambiar).

![Aviso de datos de acceso copiados al portapapeles](imagenes/usuarios-02c-copiar-credenciales.png)

*Imagen 7. Datos de acceso copiados al portapapeles, listos para enviar al nuevo usuario*

*Fuente: Elaboración propia*

### Editar un usuario y cambiar de titular (cuentas de puesto)

Los roles **Responsable de almacén**, **Autorizador de almacén**, **Aprobador**, **Administrador**
y **Super administrador** son "cuentas de puesto": no pertenecen a una persona para siempre, sino
al cargo (ej. `resp.lapaz` es "la cuenta del responsable del almacén La Paz", pase quien pase por
ese puesto). Al editar una de estas cuentas, el formulario muestra un selector **Titular**:

- **Mismo titular**: el Nombre y el CI que se editen corrigen a la persona que ya ocupa la cuenta
  (por ejemplo, si se cargó mal un apellido). No es un cambio de persona.
- **Nueva persona**: se usa cuando el puesto cambió de responsable. El sistema pide el nombre y el
  CI de quien entra, cierra el período de quien sale (que queda en el historial, con todo lo que
  firmó a su nombre), **pasa la contraseña a la inicial** y **cierra cualquier sesión abierta** de
  quien salió. Los pedidos que estuvieran esperando en esa cuenta pasan directamente a la persona
  nueva, sin que haya que hacer nada más.

![Selector de Titular: "Mismo titular" o "Nueva persona", al editar una cuenta de puesto](imagenes/usuarios-03-nueva-persona.png)

*Imagen 8. Selector de Titular al editar una cuenta de puesto (responsable de almacén)*

*Fuente: Elaboración propia*

### Entrega del almacén al cambiar de encargado

Cuando la cuenta que cambia de titular es un **Responsable de almacén**, el formulario agrega un
bloque adicional, pensado para cumplir con el Manual de Administración de Almacenes: la entrega del
cargo debería hacerse bajo un inventario físico, supervisado por el Jefe de la Unidad
Administrativa. El sistema ofrece dos campos para dejar esto registrado:

- **Conteo físico de entrega**: un selector con los Conteos Físicos ya registrados para ESE
  almacén. Si todavía no hay ninguno, el selector aparece vacío y el sistema ofrece un atajo
  ("Registrar el conteo físico de entrega") que abre, en una pestaña nueva, el formulario para
  cargarlo ahí mismo.
- **Supervisado por**: el nombre de quien supervisó la entrega (normalmente el Jefe de la Unidad
  Administrativa), en texto libre.

![El combo de Conteo físico sale vacío si el almacén todavía no tiene ninguno registrado](imagenes/usuarios-04-entrega-sin-conteo.png)

*Imagen 9. Bloque de entrega de almacén, sin conteos físicos disponibles todavía*

*Fuente: Elaboración propia*

Los dos campos son **opcionales**: completarlos deja el registro a la vista para una auditoría
futura, pero NO completarlos no impide el cambio de titular — un cambio de encargado urgente (una
renuncia, por ejemplo) no puede quedar trabado esperando un inventario que todavía no se hizo.

![Bloque de entrega de almacén completo, con el supervisor indicado](imagenes/usuarios-04b-entrega-completa.png)

*Imagen 10. Bloque de entrega de almacén completo*

*Fuente: Elaboración propia*

Guardado el cambio, el sistema muestra automáticamente un diálogo de "datos de acceso" para
pasarle las credenciales a la persona nueva (el mismo que aparece al restablecer una contraseña;
al CREAR una cuenta este diálogo ya no se muestra, alcanza con el ícono de copiar de la fila):

![Diálogo de datos de acceso tras un cambio de titular](imagenes/usuarios-04c-guardado.png)

*Imagen 11. Diálogo de datos de acceso tras un cambio de titular*

*Fuente: Elaboración propia*

### Ver quién ocupó una cuenta (Titulares anteriores)

En cada cuenta de puesto, el ícono de reloj (🕐) junto al nombre abre un panel con el historial
completo de titulares: quién la ocupó, desde y hasta cuándo, el motivo del cambio, quién hizo el
cambio y — si corresponde — con qué conteo físico se verificó la entrega y quién la supervisó.

![Panel de Titulares anteriores de una cuenta, con el detalle de la entrega de almacén](imagenes/usuarios-05-titulares.png)

*Imagen 12. Panel de Titulares anteriores, mostrando la entrega de almacén verificada*

*Fuente: Elaboración propia*

### Contraseña inicial

El botón "Contraseña inicial", arriba del listado, le permite al Super administrador consultar y
cambiar la contraseña con la que nace toda cuenta nueva (y a la que vuelve una cuenta cuando se le
restablece la contraseña). Cambiarla rige solo para las cuentas que se creen o restablezcan **de
ahí en adelante**: las que ya la tenían asignada conservan la anterior.

![Diálogo de Contraseña inicial](imagenes/usuarios-06-clave-inicial.png)

*Imagen 13. Diálogo de Contraseña inicial*

*Fuente: Elaboración propia*

## Convenciones Utilizadas

Con el propósito de facilitar la comprensión del presente Manual de Usuario, se describen a
continuación las convenciones, símbolos y elementos gráficos empleados para representar las
diferentes acciones y componentes de la interfaz del Sistema de Almacenes.

### Campos obligatorios

En los formularios del sistema, los campos obligatorios se marcan con un asterisco rojo (**\***)
junto a su rótulo. Si alguno de estos campos no es completado, el sistema impide el registro de la
información y muestra un mensaje indicando qué dato falta.

### Botones e íconos del sistema

| Ícono / Botón | Acción | Descripción |
|---|---|---|
| Lápiz (✏️) | Editar | Abre el formulario de un registro existente para modificar sus datos. |
| Interruptor (encendido/apagado) | Activar / Desactivar | En las tablas, la columna **Estado** es un interruptor: apagarlo da de baja el registro (pide confirmación); encenderlo lo reactiva de inmediato, sin confirmación. |
| "+ Nuevo..." | Agregar | Abre el formulario para registrar un elemento nuevo en el módulo correspondiente. |
| Reloj (🕑) | Ver historial | Muestra la línea de tiempo de quién hizo qué y cuándo sobre ese documento o cuenta. |
| Llave (🔑) | Datos de acceso | Permite copiar o consultar las credenciales de una cuenta. |
| Equis (✕) | Quitar línea | En los formularios con líneas repetibles (ítems de un ingreso, miembros de una comisión, lotes de un egreso), quita esa línea del formulario. |
| Botón punteado "Agregar..." | Agregar línea | Suma una fila nueva a una lista repetible dentro de un formulario. |
| Lupa de búsqueda | Buscar | Filtra el listado por texto, sin distinguir mayúsculas ni acentos. |

### Mensajes del sistema

Las acciones que modifican datos muestran un aviso emergente (*toast*) en la parte superior de la
pantalla: verde para confirmar que la operación se realizó con éxito, y rojo cuando algo falló,
indicando el motivo.

### Documentos impresos

Los documentos oficiales (notas de ingreso, solicitudes de egreso, reportes, actas) se abren
siempre en una **pestaña nueva** del navegador, en formato PDF, listos para imprimir o descargar.
Un documento anulado se imprime con una marca de agua cruzada que dice "ANULADO".

## Navegación

El sistema presenta una interfaz web compuesta por un **menú lateral** a la izquierda, una **barra
superior** (con el nombre del almacén o la institución, el interruptor de tema claro/oscuro y el
menú de usuario) y un **área de trabajo** donde se despliegan los listados, formularios y
reportes. La disponibilidad de los módulos del menú depende del rol y los permisos de la cuenta
conectada: un solicitador, por ejemplo, no ve "Usuarios" ni "Cierre de gestión".

![Menú lateral completo, con los cuatro grupos desplegados (cuenta de Super administrador)](imagenes/navegacion-01-menu-completo.png)

*Imagen 14. Menú lateral completo, con los cuatro grupos desplegados*

*Fuente: Elaboración propia*

El menú se organiza en cuatro grupos, en este orden:

- **Administración**: Usuarios, Unidades, Almacenes, Logos, Cierre de gestión (y, para datos de
  migración, Saldos iniciales).
- **Movimientos**: Ingresos, Egresos, Traspasos, Bajas de bienes, Conteo físico — lo que se
  registra día a día.
- **Catálogos**: Ítems, Partidas, Proveedores, Fuentes de financiamiento — las listas de las que
  se elige al cargar un documento.
- **Consultas**: Stock, Kardex, Reportes (y Existencias SCIPA, que consulta otro sistema del
  INIAF).

Cada grupo se puede **plegar o desplegar** haciendo clic en su título, para no tener que scrollear
un menú largo cuando se trabaja siempre en el mismo grupo. El sistema recuerda qué grupos dejó
plegados **cada cuenta**, así que en una computadora compartida lo que un usuario pliega no le
cambia el menú a otro que inicie sesión después.

![Menú lateral con el grupo "Administración" plegado](imagenes/navegacion-02-menu-plegado.png)

*Imagen 15. El grupo "Administración" plegado: el resto del menú sube y queda más a mano*

*Fuente: Elaboración propia*

Cuando un pedido de egreso está esperando la decisión del usuario conectado (porque le toca
aprobarlo, revisarlo o entregarlo), el ítem "Egresos" del menú muestra una pequeña pastilla con el
número de pedidos pendientes — así se nota que hay trabajo esperando sin necesidad de entrar al
módulo.

## Módulos del Sistema

El Sistema de Almacenes fue desarrollado de forma modular. Los módulos con los que cuenta
actualmente son los siguientes:

- Catálogos compartidos: Unidades, Almacenes, Partidas (Clasificador por Objeto del Gasto), Ítems,
  Proveedores y Fuentes de Financiamiento.
- Ingresos, Stock y Kardex.
- Egresos.
- Traspasos entre Almacenes.
- Bajas de Bienes.
- Conteo Físico.
- Reportes oficiales.
- Cierre de Gestión.
- Administración: Logos institucionales.

### Catálogo: Unidades

"Unidades" es el catálogo de áreas administrativas del INIAF (direcciones, unidades, centros de
innovación tecnológica, etc.), organizado en forma de **árbol jerárquico** según el organigrama
institucional. Es un catálogo **compartido**: no pertenece a un almacén en particular — cada
almacén elige, desde su propia ficha (ver Catálogo de Almacenes), cuáles de estas unidades ofrece
como "unidad solicitante" al registrar un ingreso o como unidad de sus usuarios.

Solo el **Super administrador** crea, edita o da de baja unidades; el **Administrador** solo las
lee (las necesita para los selectores de otras pantallas, pero no administra el organigrama).

![Árbol de Unidades](imagenes/unidades-01-arbol.png)

*Imagen 16. Árbol de Unidades*

*Fuente: Elaboración propia*

#### Organigrama a una fecha

El botón "Organigrama" arma un árbol de cómo estaban las unidades (nombres, siglas y
dependencias) al cierre de un día elegido — útil porque el organigrama institucional cambia de un
año a otro y los documentos ya emitidos no deben reflejar un cambio posterior. El diálogo ofrece
además los días en que el organigrama cambió de verdad, para no tener que adivinar una fecha, y
permite descargar un PDF con el detalle.

![Organigrama a una fecha, con los cambios registrados](imagenes/unidades-02-organigrama.png)

*Imagen 17. Organigrama a una fecha, con los cambios registrados*

*Fuente: Elaboración propia*

#### Historial de una unidad

Cada fila del árbol tiene un botón "Historial" que muestra cómo fue cambiando esa unidad en el
tiempo (nombre, sigla, de quién depende): cada cambio queda registrado con el motivo y quién lo
hizo, y los documentos ya emitidos (ingresos, egresos) siguen mostrando el nombre que la unidad
tenía en el momento en que se generaron, no el actual.

![Panel de Historial de una unidad](imagenes/unidades-03-historial.png)

*Imagen 18. Panel de Historial de una unidad*

*Fuente: Elaboración propia*

#### Dar de baja una unidad

Una unidad solo se puede dar de baja si está **vacía**: sin pedidos sin cerrar, sin usuarios
activos asignados a ella (ni a sus unidades dependientes) y sin otra unidad que dependa de ella
para que le aprueben sus pedidos. El sistema explica, con nombres, qué falta resolver si la unidad
todavía no está vacía.

### Catálogo: Almacenes

El catálogo de Almacenes lista los almacenes físicos de la institución. Cada almacén lleva su
**propio stock y sus propios correlativos** de documentos (un ingreso en La Paz y uno en Oficina
Nacional pueden compartir el mismo número, porque cada serie es independiente), aunque todos
comparten el mismo catálogo de ítems, partidas y fuentes de financiamiento. Solo el Super
administrador escribe en este catálogo.

![Listado de Almacenes](imagenes/almacenes-01-listado.png)

*Imagen 19. Listado de Almacenes*

*Fuente: Elaboración propia*

Cada almacén tiene un **Nombre** y una **Abreviatura** (única, en mayúsculas, hasta 20
caracteres), que es la que se imprime en el número de cada documento (`LPZ-00001-2026`). Además,
se eligen qué **Unidades solicitantes** ofrece ese almacén al registrar un ingreso (de toda la
estructura del organigrama, normalmente solo tiene sentido ofrecer las unidades de esa zona o
cercanas), y si está **activo**.

#### Requiere autorización

Un interruptor, "Requiere autorización", agrega un paso extra al circuito de egresos de ESE
almacén: después de que el aprobador de la unidad aprueba el pedido y el responsable del almacén
revisa las cantidades, un **Autorizador de almacén** (un rol propio, único por almacén) tiene que
autorizar antes de que el material salga. Está pensado para almacenes grandes (como Oficina
Nacional) donde conviene un control adicional del Jefe de la Unidad Administrativa antes de la
entrega. Los almacenes con el interruptor apagado siguen el circuito normal de dos pasos (aprobar
y entregar).

![Formulario de edición de un Almacén, con "Requiere autorización" activo y sus unidades solicitantes](imagenes/almacenes-02-requiere-autorizacion.png)

*Imagen 20. Formulario de edición de un Almacén, con "Requiere autorización" activo*

*Fuente: Elaboración propia*

#### Dar de baja un almacén

Igual que una unidad, un almacén solo se da de baja **vacío**: sin pedidos sin cerrar (ni
siquiera los que todavía no se enviaron, porque ya reservan material), sin lotes con saldo y sin
usuarios activos asignados a él. Si queda material, primero hay que trasladarlo a otro almacén
(ver "Traspasos entre almacenes").

### Catálogo: Partidas (Clasificador por Objeto del Gasto)

Las "Partidas" son el Clasificador por Objeto del Gasto oficial del Ministerio de Economía y
Finanzas Públicas: un árbol de hasta 5 niveles (Grupo → Subgrupo → Partida → Subpartida →
Sub-subpartida) que define bajo qué código contable entra cada material. **No se crean ni editan
a mano**: el catálogo completo (505 partidas, agrupadas en 9 grupos del `10000` al `90000`) viene
precargado desde el documento oficial. Desde esta pantalla solo se puede **activar o desactivar**
un nodo — el resto es de solo lectura.

![Árbol de Partidas, con el grupo 30000 "Materiales y Suministros" activo](imagenes/partidas-01-arbol.png)

*Imagen 21. Árbol de Partidas (Clasificador por Objeto del Gasto)*

*Fuente: Elaboración propia*

Solo las partidas **hoja** (las que no tienen hijas, marcadas "Asignable" al expandir el árbol)
se pueden asociar a un Ítem del catálogo. De los 9 grupos, el que de verdad se usa para los
materiales de almacén es el **30000 — Materiales y Suministros**; el resto del clasificador existe
en el sistema por completitud, pero nace desactivado.

Desactivar un grupo o una rama completa (por ejemplo, el grupo 30000 entero) inhabilita
automáticamente TODAS las partidas que cuelgan de ella para crear ítems nuevos, aunque cada hoja
individual conserve su propio estado interno — si se vuelve a activar el grupo, las hojas que ya
estaban activas vuelven a estar disponibles sin tener que tocarlas una por una.

El buscador filtra por código o denominación; al buscar, el árbol se expande solo para mostrar
las coincidencias (con sus antecesores, para no perder el contexto de a qué grupo pertenecen).

### Catálogo: Ítems

El catálogo de Ítems es, junto con Unidades y Partidas, uno de los catálogos **compartidos entre
todos los almacenes**: un mismo ítem (por ejemplo "PAPEL BOND T/CARTA") puede tener stock en
Oficina Nacional y en La Paz al mismo tiempo, cada uno con su propio saldo.

![Listado de Ítems, con la columna de miniaturas](imagenes/items-01-listado.png)

*Imagen 22. Listado de Ítems*

*Fuente: Elaboración propia*

#### Registrar un ítem nuevo

Al presionar "Nuevo ítem" se abre un formulario con tres campos obligatorios:

- **Partida**: el código del Clasificador al que pertenece el ítem (ver Catálogo de Partidas).
  Solo se pueden elegir partidas "hoja" y activas.
- **Descripción**: el nombre del ítem, tal como va a figurar en los documentos.
- **Unidad de medida**: en qué se mide (PIEZA, PAQUETE, PAR, KILOGRAMO, etc.).

El **código** del ítem **no se escribe**: el sistema lo genera solo, a partir del código de la
partida elegida más un correlativo interno (por ejemplo, `34400-000001` para el primer ítem de la
partida "Productos de Cuero y Caucho").

#### Foto referencial

A la derecha del formulario se puede subir una **foto** del ítem (opcional): haciendo clic,
arrastrando un archivo o pegando con **Ctrl+V** un recorte de pantalla. Acepta JPG, PNG o WebP,
hasta 5 MB. La foto es solo una referencia visual para distinguir ítems con descripciones
parecidas al elegirlos en los formularios de ingreso y egreso — no es un dato oficial del
documento.

![Formulario de alta de un ítem, con la foto ya cargada](imagenes/items-02-formulario-con-foto.png)

*Imagen 23. Formulario de alta de un ítem, con la foto ya cargada*

*Fuente: Elaboración propia*

Una vez guardados, los ítems muestran su miniatura en el listado:

![Listado de Ítems con las miniaturas de las fotos cargadas](imagenes/items-03-listado-con-fotos.png)

*Imagen 24. Listado de Ítems con las fotos ya cargadas*

*Fuente: Elaboración propia*

#### Qué no se puede cambiar una vez que el ítem tiene movimientos

Apenas un ítem figura en al menos un lote de ingreso (aunque ese ingreso después se anule), la
**Partida** y la **Unidad de medida** dejan de poder editarse: cambiarlas reescribiría lo que ya
quedó registrado en kardex y reportes de gestiones anteriores. Si de verdad hace falta corregir
alguno de los dos datos, la salida es anular los ingresos donde aparece, dar de baja el ítem y
crear uno nuevo con los datos correctos. La **Descripción**, en cambio, se puede corregir siempre.

### Catálogo: Proveedores

El catálogo de Proveedores lista a quienes venden materiales a la institución. Lo administra el
Super administrador y el Administrador; el Responsable de almacén solo lo **lee**, porque lo
necesita para elegir el proveedor al registrar un ingreso de tipo Compra.

![Listado de Proveedores](imagenes/proveedores-01-listado.png)

*Imagen 25. Listado de Proveedores*

*Fuente: Elaboración propia*

El **Nombre o razón social** es el único campo obligatorio, y a propósito **se puede repetir**:
la razón social de una misma empresa suele escribirse de formas distintas en los documentos que
llegan al almacén, así que el sistema no fuerza que sea único. El **NIT**, en cambio, si se carga,
no puede repetirse entre dos proveedores — aunque sí pueden convivir varios proveedores sin NIT
cargado.

![Formulario de alta de un proveedor](imagenes/proveedores-02-formulario.png)

*Imagen 26. Formulario de alta de un proveedor*

*Fuente: Elaboración propia*

Un proveedor nunca se borra del sistema (quedaría roto el historial de los ingresos que lo
referencian): se da de baja lógicamente, y deja de ofrecerse en el selector de ingresos nuevos,
pero los ya registrados lo siguen mostrando.

### Catálogo: Fuentes de Financiamiento

Una "Fuente de Financiamiento" es el origen de los recursos con los que se compró un material
(Recursos Específicos, Banco Mundial, COSUDE, un programa del TGN, etc.). Es un dato clave del
sistema: **el stock se lleva separado por fuente** — el mismo ítem comprado con dos fuentes
distintas son dos saldos distintos, porque cada financiador exige rendir cuentas de su propio
dinero. Solo el **Super administrador** crea, edita o da de baja fuentes; el resto de los roles
que arman un ingreso (Administrador, Responsable de almacén) solo las leen, para el selector de
la cabecera.

![Listado de Fuentes de Financiamiento](imagenes/fuentes-01-listado.png)

*Imagen 27. Listado de Fuentes de Financiamiento (40 fuentes institucionales)*

*Fuente: Elaboración propia*

Cada ingreso registra **una sola fuente** en su cabecera (va para todas las líneas de ese
ingreso). Una fuente no se borra nunca —queda referenciada por los lotes históricos—, solo se da
de baja lógicamente, y deja de ofrecerse para ingresos nuevos.

### Módulo de Ingresos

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

*Imagen 28. Listado de Ingresos*

*Fuente: Elaboración propia*

#### Tipos de ingreso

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

*Imagen 29. Formulario de Nuevo ingreso*

*Fuente: Elaboración propia*

#### Responsable y Comisión de recepción

Todo ingreso lleva un **Responsable de recepción**, obligatorio: es la persona (con perfil
solicitador) que certificó que el material llegó conforme. Para los casos en que la verificación
del bien requiere más de una persona —por ejemplo, equipo técnico especializado que necesita ser
revisado por varios funcionarios— el sistema permite sumar una **Comisión de recepción**, opcional,
con tantos miembros como haga falta. Los miembros tienen que ser también solicitadores activos de
la institución, no pueden repetirse entre sí y ninguno puede coincidir con el responsable principal
(el sistema avisa si se intenta). El responsable sigue siendo, en todos los casos, quien firma el
documento; la comisión acompaña.

![Comisión de recepción con un miembro agregado](imagenes/ingresos-03-comision.png)

*Imagen 30. Comisión de recepción*

*Fuente: Elaboración propia*

#### Ítems del ingreso

Debajo de la cabecera, el usuario agrega una o varias líneas con «Agregar ítem»: cada línea indica
el ítem del catálogo (con buscador, mostrando la foto de catálogo si existe), la cantidad y el
precio unitario. El sistema calcula el subtotal de cada línea y el total del ingreso en vivo, a
medida que se completan los datos. Cada línea admite además una observación corta (por ejemplo, el
color o la marca del lote), que se imprime junto a la descripción del ítem en el documento.

![Formulario de ingreso completo, listo para registrar](imagenes/ingresos-04-formulario-lleno.png)

*Imagen 31. Formulario de ingreso completo*

*Fuente: Elaboración propia*

Al presionar «Registrar ingreso», el sistema asigna el número correlativo del documento (por
almacén y por gestión, con el formato `ABREVIATURA-00001-2026`), crea los lotes de stock con el
saldo igual a la cantidad ingresada, y asienta el movimiento de ENTRADA en el Kardex. La fecha de
ingreso —la que define la gestión y el orden del Kardex— la asigna el sistema automáticamente en
ese momento; no se tipea.

![Ingreso recién registrado, con su número y en el listado](imagenes/ingresos-04b-despues-de-registrar.png)

*Imagen 32. Ingreso confirmado*

*Fuente: Elaboración propia*

#### Ficha del ingreso y edición

Una vez confirmado, el ingreso puede abrirse desde el listado para ver su ficha completa. Mientras
el ingreso esté en estado «Confirmado», el responsable de almacén puede corregir los datos de la
cabecera (factura, respaldos, proveedor, responsable, unidad) desde la misma pantalla, con el botón
«Guardar cambios» al pie. Los ítems, el almacén y la fuente de financiamiento, en cambio, quedan
fijos una vez registrados: si hubo un error ahí, la corrección es anular el ingreso y registrarlo de
nuevo.

![Ficha de un ingreso confirmado](imagenes/ingresos-05-ficha-confirmado.png)

*Imagen 33. Ficha del ingreso*

*Fuente: Elaboración propia*

En un ingreso de tipo Donación o Transferencia, el formulario cambia los campos del proveedor y sus
respaldos por un único campo «Entidad donante» o «Entidad que transfiere», según corresponda.

![Ficha de un ingreso de tipo Donación](imagenes/ingresos-06-formulario-donacion.png)

*Imagen 34. Ingreso de tipo Donación*

*Fuente: Elaboración propia*

#### Impresión (Ver PDF)

Desde la ficha, el botón «Ver PDF» genera la Nota de Ingreso oficial y la abre en una pestaña nueva
del navegador, lista para imprimir o descargar. El documento repite el membrete institucional, los
datos de la cabecera, el detalle de ítems con su partida presupuestaria, el total en letras y, al
pie, los espacios para las firmas de Encargado de Almacén, Unidad Solicitante y VoBo Jefe
Administrativo. Cuando el ingreso lleva miembros en la Comisión de recepción, sus nombres se
imprimen junto al del responsable.

![Nota de Ingreso impresa en PDF](imagenes/ingresos-07-pdf-nota-ingreso.png)

*Imagen 35. Nota de Ingreso (PDF)*

*Fuente: Elaboración propia*

#### Anulación

Un ingreso confirmado **no se puede eliminar**: la corrección de un error se hace anulándolo. El
botón «Anular» pide un motivo obligatorio y, al confirmar, el sistema revierte el saldo de los
lotes a cero, registra un movimiento de REVERSIÓN en el Kardex y deja constancia de quién anuló, en
qué momento y por qué. Un ingreso solo se puede anular si ninguno de sus lotes tuvo salidas ni está
reservado por un pedido en curso; de lo contrario, el sistema lo impide y explica el motivo.

![Ingreso anulado, con el motivo a la vista](imagenes/ingresos-08-anulado.png)

*Imagen 36. Ingreso anulado*

*Fuente: Elaboración propia*

### Módulo de Stock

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

*Imagen 37. Listado de Stock*

*Fuente: Elaboración propia*

El listado puede filtrarse por fuente de financiamiento, por partida presupuestaria o por el
estado «Solo bajo mínimo» (ver más abajo), y se puede buscar un ítem por su código o su
descripción. Arriba de la tabla se muestra el total de ítems filtrados y su valor total
valorizado.

#### Lotes de un ítem

Al presionar sobre la fila de un ítem (la flecha a la izquierda), el sistema despliega el detalle de
sus lotes: de qué ingreso proviene cada uno, la fecha, la fuente de financiamiento, el proveedor, el
precio unitario y el saldo. Dos columnas adicionales acompañan siempre al saldo:

- **Reservado**: la cantidad de ese lote que ya está comprometida por pedidos de egreso en curso
  (enviados y todavía no entregados).
- **Disponible**: lo que de verdad se puede pedir ahora mismo (`saldo − reservado`).

![Lotes desplegados de un ítem](imagenes/stock-02-lotes.png)

*Imagen 38. Detalle de lotes*

*Fuente: Elaboración propia*

#### Stock mínimo y máximo

Para cada ítem y almacén, el responsable de almacén (también el administrador y el super
administrador) puede configurar un stock mínimo y un stock máximo de referencia, con el ícono
correspondiente en la fila del ítem. Los dos valores son independientes y opcionales: se puede
fijar solo uno de los dos, o dejarlo vacío para quitar el límite. Esta configuración es puramente
informativa: no bloquea ningún ingreso ni egreso, solo enciende un aviso «Bajo mínimo» o «Sobre
máximo» en la fila del ítem, y habilita el filtro «Solo bajo mínimo» del listado — útil para
planificar cuándo reponer existencias.

![Diálogo de Configurar límites](imagenes/stock-03-limites.png)

*Imagen 39. Configurar límites de stock*

*Fuente: Elaboración propia*

### Módulo de Kardex

El Kardex es el libro de movimientos de un ítem dentro de un almacén: cada entrada, cada salida y
cada reversión, en orden cronológico, con el saldo corriendo después de cada una. Acceden a él los
mismos roles que al Stock (responsable de almacén, administrador, super administrador y
observador). Se encuentra en el grupo «Consultas» del menú principal.

A diferencia del Stock, que agrupa toda la existencia de un ítem, el Kardex necesita que el usuario
elija primero el ítem puntual que quiere consultar — el saldo corriente no tiene sentido si se
mezclan ítems distintos en la misma lectura. Si el usuario ve más de un almacén, también elige el
almacén; el responsable de almacén ve directamente el suyo.

![Kardex de un ítem, con la ENTRADA del ingreso registrado](imagenes/kardex-01-entrada.png)

*Imagen 40. Kardex de un ítem*

*Fuente: Elaboración propia*

#### Qué muestra cada fila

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

#### Filtros

Los filtros van de lo general a lo específico: gestión, almacén, fuente de financiamiento, rango de
fechas y, por último, el ítem. Sin filtrar por fuente, el Kardex muestra todos los movimientos
juntos (es la forma más cómoda de operar); el reporte imprimible, en cambio, siempre los separa por
fuente, porque en el papel cada financiador tiene que poder rendir cuentas de su parte por
separado.

Desde la pantalla de Stock, cada ítem tiene un atajo directo «Ver kardex» que lleva ya elegidos el
ítem y el almacén.

### Egresos

El módulo de Egresos registra los pedidos de material que una unidad solicita al almacén. A
diferencia de un Ingreso —que lo registra directamente el encargado del almacén—, un Egreso pasa
por un circuito de decisiones antes de que el material salga físicamente del estante: lo arma el
solicitante, lo aprueba el jefe de su unidad, y lo entrega el encargado del almacén. En los
almacenes que lo requieran (ver más abajo), se suma un paso adicional de autorización antes de la
entrega.

#### Quién participa

| Rol | Qué hace |
|---|---|
| Solicitador | Arma el pedido (qué lotes y qué cantidad) y lo envía. |
| Aprobador de Unidad | Aprueba o rechaza el pedido de los solicitadores de su unidad. |
| Encargado de Almacén (`responsable_almacen`) | Revisa/ajusta las cantidades finales y entrega el material. |
| Autorizador de Almacén | Solo en los almacenes que lo requieren: autoriza el pedido entre la revisión y la entrega. |

El almacén destino de un pedido es siempre el que tiene asignado el solicitante: no se elige al
armar el pedido.

#### Armar y enviar un pedido

El solicitante ingresa a **Egresos → Nuevo pedido**, completa la **Justificación** (obligatoria,
hasta 300 caracteres: qué es y para qué se necesita) y agrega una o más líneas con el botón
**«Agregar ítem»**. Cada línea pide elegir un **Lote** — no un ítem suelto — de entre los que
tienen saldo disponible en el almacén; el selector muestra la descripción, cuánto hay disponible y
de qué fuente de financiamiento, y al lado de cada línea se ve la foto de catálogo del ítem como
referencia. Debajo del campo Cantidad se muestra el disponible del lote elegido, en rojo si lo
pedido lo supera.

![Formulario de un pedido nuevo con dos líneas cargadas](imagenes/egresos-01-formulario.png)

*Imagen 41. Formulario de Nuevo pedido, con dos líneas (Guantes de Cuero y Papel Bond) y la
Justificación completa*

*Fuente: Elaboración propia*

Al guardar hay dos botones: **«Guardar sin enviar»** deja el pedido como borrador (reserva el
material por 48 horas; si no se envía en ese plazo, el pedido se vacía solo) y **«Guardar y enviar
al aprobador»** lo envía de una. Enviar pide confirmación y nombra a quién le llega el pedido —no
es un paso que se pueda deshacer con un botón «Cancelar»: una vez enviado, el solicitante ya no
puede editarlo ni retirarlo.

![Diálogo de confirmación antes de enviar, con el nombre del aprobador](imagenes/egresos-02-confirmar-envio.png)

*Imagen 42. Confirmación de envío: el sistema nombra a PEDRO FERRANO LAURA, aprobador de la unidad*

*Fuente: Elaboración propia*

#### Aprobación de unidad

El pedido enviado aparece en la bandeja del aprobador de esa unidad, marcado **«Te toca»** cuando
es su turno de decidir. El aprobador solo puede **Aprobar** o **Rechazar**: no ajusta cantidades ni
elige qué sale, esa decisión es del almacén más adelante.

![Bandeja del aprobador con el pedido marcado "Te toca"](imagenes/egresos-03-bandeja-aprobador.png)

*Imagen 43. Bandeja de Egresos del aprobador, con el pedido OFNAL-00001 esperando decisión*

*Fuente: Elaboración propia*

Si aprueba, el pedido pasa al encargado del almacén. El encabezado de la ficha siempre dice con
quién está el pedido ahora mismo y desde hace cuánto tiempo.

![Pedido recién aprobado, esperando al encargado de almacén](imagenes/egresos-04-aprobado.png)

*Imagen 44. Pedido aprobado: "Esperando a MAYRA RIVAS MALDONADO (resp.nacional)"*

*Fuente: Elaboración propia*

#### Revisión y autorización (solo en almacenes que lo requieren)

Algunos almacenes —Oficina Nacional entre ellos— tienen activado el interruptor **«Requiere
autorización»**: en esos, entre la aprobación y la entrega se suma la revisión del encargado y la
autorización del Jefe de Unidad Administrativa. En un almacén sin ese interruptor el circuito es
más corto: aprobar alcanza para que el encargado entregue directo.

Con autorización activa, el encargado de almacén primero **revisa** las cantidades (columna
**«A entregar»**, editable) sin que esto todavía toque el stock, y envía el pedido a autorización.

![Ficha en modo revisión, con la columna editable "A entregar"](imagenes/egresos-05-revision.png)

*Imagen 45. Modo revisión: el encargado puede ajustar la cantidad antes de mandarla a autorizar*

*Fuente: Elaboración propia*

![Pedido enviado a autorización](imagenes/egresos-06-enviado-a-autorizacion.png)

*Imagen 46. El pedido pasa a "Pendiente de autorización"*

*Fuente: Elaboración propia*

El autorizador ve su propia bandeja y, en la ficha, solo tiene dos caminos: **Autorizar** (no
cambia cantidades, solo verifica que esté bien) o devolver —al solicitante si el problema es del
pedido, o al encargado si lo que hay que corregir es la revisión.

![Bandeja del autorizador](imagenes/egresos-07-bandeja-autorizador.png)

*Imagen 47. Bandeja de MARCELO LASCANO MIRANDA (autorizador de almacén)*

*Fuente: Elaboración propia*

![Pedido autorizado, vuelve al encargado para la entrega](imagenes/egresos-08-autorizado.png)

*Imagen 48. Pedido autorizado, pasa de nuevo al encargado de almacén*

*Fuente: Elaboración propia*

#### Entrega

El encargado de almacén confirma la cantidad final de cada línea (puede bajarla si en el estante
hay menos de lo pedido/revisado, nunca subirla) y, al pie, toca **«Confirmar entrega»**. El sistema
pide una segunda confirmación antes de mover stock, porque esta acción es la que de verdad
descuenta el saldo del lote y genera la salida en el Kardex.

![Modo entrega, con la columna "A entregar" lista para confirmar](imagenes/egresos-09-modo-entrega.png)

*Imagen 49. Modo entrega: últimas cantidades antes de confirmar*

*Fuente: Elaboración propia*

![Diálogo de confirmación de la entrega](imagenes/egresos-10-confirmar-entrega-dialogo.png)

*Imagen 50. "¿Confirmar la entrega?": recién acá se descuenta el stock*

*Fuente: Elaboración propia*

![Pedido ya entregado, con stock descontado](imagenes/egresos-11-entregado.png)

*Imagen 51. Pedido ENTREGADO: columnas Pedido, Revisado y Entregado, las tres en 3,00 y 10,00*

*Fuente: Elaboración propia*

#### Impresión y anulación

Una vez entregado (o anulado), el encargado de almacén, el administrador o el super-administrador
pueden imprimir la **Solicitud de Materiales y/o Suministros de Almacén**: un PDF con el detalle de
lo pedido y lo despachado, y las firmas de quien aprobó, quien autorizó (si correspondió), quien
entregó y quien recibió conforme.

![PDF de la solicitud ya entregada, con las firmas de los cuatro roles que intervinieron](imagenes/egresos-12-pdf-solicitud.png)

*Imagen 52. Solicitud de Materiales OFNAL-00001-2026, impresa con las firmas de Aprobador de Unidad,
Encargado de Almacenes, Autorizado por y Recibí conforme*

*Fuente: Elaboración propia*

Un pedido entregado se puede **anular** (botón rojo "Anular" en la ficha), con motivo obligatorio:
revierte el stock y deja un movimiento de reversión en el Kardex, igual que la anulación de un
ingreso.

#### Reglas importantes a tener presentes

- **Un rechazo, en cualquier nivel, siempre vuelve al solicitante completo** — nunca al nivel
  anterior. El pedido queda «Devuelto», conserva su número, y el solicitante lo corrige y lo
  vuelve a enviar desde el principio del circuito.
- **Nadie puede aprobar, revisar, autorizar ni entregar su propio pedido.**
- **Sin aprobador activo en la unidad, o sin autorizador activo en el almacén, el pedido espera**:
  no hay suplencias ni se saltea ningún paso.
- El solicitante elige el **lote exacto** del que sale el material (no solo el ítem): dos lotes
  del mismo ítem pueden tener distinta fuente de financiamiento o distinto precio, y eso importa
  para la rendición de cuentas.

### Traspasos entre almacenes

El Traspaso mueve material de un almacén a otro — típico cuando un almacén se cierra o cuando hace
falta reforzar el stock de otra sede. Es una operación **exclusiva del super-administrador** y, a
diferencia de un Egreso, es **inmediata**: no pasa por ningún circuito de aprobación.

#### Registrar un traspaso

Desde **Administración → Traspasos → Nuevo traspaso**, se elige el **Almacén de origen** y el
**Almacén de destino** (no pueden ser el mismo) y se escribe el **Motivo**. Al elegir el origen, el
sistema trae la lista de sus lotes con saldo, cada uno con su Fuente de financiamiento, precio
unitario, saldo y lo reservado por pedidos en curso. Se marcan los lotes a mover con el casillero
de la izquierda (o con **«Elegir todo el almacén»**) y, para cada uno, se puede bajar la cantidad
propuesta (que por defecto es todo lo disponible).

![Formulario de traspaso: origen Oficina Nacional, destino La Paz, un lote de Guantes de Cuero seleccionado](imagenes/traspasos-01-formulario.png)

*Imagen 53. Nuevo traspaso: 2,00 PAR de Guantes de Cuero de OFICINA NACIONAL a OFICINA DEPARTAMENTAL
DE SEMILLAS - LA PAZ*

*Fuente: Elaboración propia*

Al confirmar, el sistema avisa que la acción **no se puede deshacer** y resume cuántos lotes y por
cuánto valor se van a mover. Una vez registrado, el saldo baja en el origen y aparece en el destino
con el mismo precio y la misma fuente de financiamiento.

![Ficha del traspaso ya registrado](imagenes/traspasos-02-ficha.png)

*Imagen 54. Traspaso OFNAL-00001-2026 registrado, con el detalle del lote movido*

*Fuente: Elaboración propia*

#### Detalles a tener en cuenta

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

### Bajas de Bienes

La Baja de Bienes registra que algo salió del almacén **sin que lo haya retirado un solicitante
ni se haya traspasado a otro almacén**: una merma, un vencimiento, un hurto, un siniestro o una
disposición definitiva ya resuelta (con Resolución, acta de destrucción, denuncia o aviso a la
aseguradora) por fuera del sistema. El sistema **no tramita** esos procesos administrativos —eso
pasa por Asesoría Legal, la Policía o la aseguradora, según corresponda—, solo deja registrado que
el bien salió y por qué.

#### Quién la registra

El encargado de almacén de ese almacén, el administrador o el super-administrador. Es una
operación de rutina (como un ingreso), no un cambio estructural como un traspaso.

#### Registrar una baja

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

![Formulario de una baja, con causal "Merma, vencimiento o deterioro" y un lote marcado](imagenes/bajas-01-formulario.png)

*Imagen 55. Nueva baja: 2,00 PAR de Guantes de Cuero, causal Merma/vencimiento/deterioro, con
respaldo y motivo completos*

*Fuente: Elaboración propia*

Al confirmar, el sistema avisa que **no se puede deshacer**, descuenta el saldo del lote al
instante y dentro del Kardex el movimiento queda marcado con el origen «B» (de Baja) y el detalle
cita la causal.

![Ficha de la baja ya registrada](imagenes/bajas-02-ficha.png)

*Imagen 56. Baja OFNAL-00001-2026 registrada, con la causal, el respaldo y el motivo*

*Fuente: Elaboración propia*

#### Detalles a tener en cuenta

- **Solo se da de baja lo DISPONIBLE**: nunca material que un pedido en curso ya tiene reservado.
- No crea ningún lote nuevo en ningún lado — a diferencia de un Traspaso, que sí lo hace en el
  destino.
- No se edita ni se anula: un error se corrige dando de alta una baja nueva (y, si corresponde, con
  la corrección administrativa aparte que haga falta).
- Está pensada para enlazarse con el módulo de **Conteo Físico**: cuando un conteo detecta un
  faltante que se resuelve como descargo, el atajo «Dar de baja» de esa pantalla abre este mismo
  formulario con el ítem y la referencia del conteo ya precargados (ver la sección de Conteo
  Físico).

### Conteo Físico

El Conteo Físico compara lo que dice el sistema contra lo que de verdad hay en el estante. Responde
al Art. 119 del D.S. 0181 y al Manual de Administración de Almacenes (5.1–5.3), que exigen
recuentos periódicos y sorpresivos. Es un registro **puramente diagnóstico**: contarlo **no mueve
stock ni Kardex** por sí mismo — solo deja asentada la comparación, con fecha y firma. Las
diferencias que aparezcan se resuelven después, desde la misma ficha.

#### Quién lo registra

El encargado de almacén de ese almacén, el administrador o el super-administrador. Lectura además
para el observador del almacén.

#### Registrar un conteo

Desde **Movimientos → Conteo físico → Nuevo conteo físico**, se escribe la **Observación** (el
contexto: «Conteo sorpresivo trimestral», «Revisión puntual tras aviso de faltante»…) y se buscan
los ítems contados uno por uno con el buscador — no hace falta declarar el almacén entero: un
recuento de 5 productos es un conteo tan válido como uno completo. Por cada ítem agregado, el
sistema muestra cuánto dice el sistema (recalculado al guardar, no al mirar la pantalla) y pide la
**cantidad contada**.

![Formulario de un conteo físico con dos líneas: una contada de menos y otra de más](imagenes/conteo-01-formulario.png)

*Imagen 57. Nuevo conteo físico en LA PAZ: Guantes de Cuero contado en 1 (el sistema decía 2) y Papel
Bond contado en 4 (el sistema decía 1)*

*Fuente: Elaboración propia*

Al confirmar, el sistema avisa que **no mueve stock** y que las diferencias se resuelven después.
La ficha muestra cada ítem contado con su diferencia resaltada: en rojo si **falta** (se contó
menos de lo que decía el sistema) y en gris con el signo **+** si **sobra**.

![Ficha del conteo con un faltante y un sobrante, cada uno con su botón de acción](imagenes/conteo-02-ficha-diferencias.png)

*Imagen 58. Conteo LPZ-00001-2026: 1,00 PAR falta de Guantes de Cuero y 3,00 PAQUETE sobran de Papel
Bond*

*Fuente: Elaboración propia*

#### Resolver un faltante

El botón **«Resolver»** de la fila abre un diálogo donde se elige cómo se resolvió: **Reposición**
(el material físicamente volvió al almacén — no mueve stock, porque el sistema nunca dejó de
contarlo) o **Descargo** (se justifica con una Baja, una Resolución o una denuncia ya tramitada por
fuera del sistema), con una observación obligatoria. El Manual da **48 horas** desde el conteo para
reponerlo; ese plazo se muestra en la ficha, pero es solo informativo — una reposición tardía igual
se registra.

![Diálogo "Resolver faltante" con la opción Descargo elegida](imagenes/conteo-03-resolver-faltante.png)

*Imagen 59. Resolver faltante de Guantes de Cuero como Descargo, citando la baja ya registrada*

*Fuente: Elaboración propia*

Si el descargo es una baja de bienes, conviene registrarla primero (desde **Bajas de bienes**, ver
esa sección) y citar acá su número — la ficha del conteo tiene, de hecho, un atajo **«Dar de
baja»** junto a cada faltante que abre el formulario de Baja con el ítem ya elegido.

#### Reingresar un sobrante

El botón **«Reingresar»** de la fila crea un **Ingreso real** de la diferencia, eligiendo solo la
**Fuente de financiamiento** — sin proveedor ni respaldos (nadie puede certificar de dónde vino) y
**siempre a precio Bs 0,00**, como lo exige el Manual para no inventar un costo.

![Diálogo "Reingresar sobrante" con la fuente elegida](imagenes/conteo-04-reingresar-sobrante.png)

*Imagen 60. Reingresar 3,00 PAQUETE de Papel Bond, fuente REC.PROPIOS*

*Fuente: Elaboración propia*

Hecho esto, la ficha queda con las dos diferencias resueltas: el faltante marcado «Descargo» con
quién y cuándo lo registró, y el sobrante marcado «Reingresado» con el número del ingreso que
generó.

#### Reporte de faltantes y sobrantes

El botón **«Reporte de faltantes y sobrantes»** genera un PDF pensado para el Jefe de la Unidad
Administrativa (Manual 3.2.j): lista solo las filas con diferencia, con su situación (repuesto,
descargo, reingresado o pendiente con el plazo), y cierra con las firmas del Encargado de Almacén y
del Jefe de la Unidad Administrativa.

![PDF del reporte de faltantes y sobrantes del conteo](imagenes/conteo-06-reporte-pdf.png)

*Imagen 61. Reporte de faltantes y sobrantes del conteo LPZ-00001-2026*

*Fuente: Elaboración propia*

#### Detalles a tener en cuenta

- Es **por ÍTEM, no por lote**: físicamente no se puede distinguir de qué ingreso viene cada unidad
  en el estante.
- El **Cierre de Gestión exige al menos un Conteo Físico de esa gestión** en el almacén que se
  quiere cerrar (alcanza con que exista uno, aunque sea parcial) — ver la sección de Cierre de
  Gestión.

### Reportes oficiales

El sistema distingue entre lo que se ve en pantalla y lo que se imprime para archivar o rendir
cuentas. Cada módulo de movimientos (Ingresos, Egresos, Kardex, Stock) tiene su propio botón
«Reporte», y además existe una pantalla propia de **Reportes** (menú Consultas → Reportes) con los
dos reportes oficiales que exige el Manual de Administración de Almacenes para el control
patrimonial consolidado. Todos los reportes se generan en dos formatos: **PDF**, pensado para
imprimir y archivar, y **Excel**, con el mismo contenido pero con los importes como números y
fórmulas (sirve para seguir calculando sobre él). Pueden acceder `super_admin`, `admin`,
`responsable_almacen` y `observador_almacen`; el circuito de egresos (`solicitador`, `aprobador`)
no los necesita para hacer su trabajo diario.

#### Pantalla de Reportes

Al entrar a Reportes, el sistema muestra un bloque de filtros (fecha de corte, almacén, fuente de
financiamiento y partida) y, debajo, un resumen en vivo con la cantidad de ítems y el valor total
que arrojarían esos filtros antes de generar nada:

![Pantalla de Reportes con filtros y resumen](imagenes/reportes-01-pantalla.png)

*Imagen 62. Pantalla de Reportes: filtros y resumen «2 ítems · Total valorizado Bs 145,00»*

*Fuente: Elaboración propia*

Debajo de los filtros hay dos tarjetas, una por cada reporte oficial. Son el MISMO dato, mirado
desde dos ángulos distintos, así que sus totales **siempre cuadran entre sí**:

- **Estado de almacenes consolidado por ítem**: el detalle. Cada ítem con su cantidad, precio y
  valor, agrupado por partida y con la fuente de financiamiento como columna de cada fila.
- **Estado de almacenes consolidado por partida**: el resumen contable. Sin ítems, solo cuánto hay
  por partida y, dentro, por fuente — es el número que se reporta hacia arriba.

![Reporte PDF: Estado de almacenes consolidado por ítem](imagenes/reportes-02-estado-por-item.png)

*Imagen 63. Estado de almacenes consolidado por ítem, en PDF*

*Fuente: Elaboración propia*

![Reporte PDF: Estado de almacenes consolidado por partida](imagenes/reportes-03-estado-por-partida.png)

*Imagen 64. Estado de almacenes consolidado por partida, en PDF*

*Fuente: Elaboración propia*

Sin elegir un almacén puntual, el título del reporte agrega la leyenda «NACIONAL»: es la foto de
**todos** los almacenes juntos, no de uno en particular.

#### Registro de Ingresos y Registro de Egresos

Desde el listado de Ingresos y el de Egresos, el botón «Reporte» (arriba a la derecha) despliega
las mismas dos salidas, PDF y Excel. El de Ingresos imprime un renglón por documento, en orden
cronológico, con el concepto de cada uno; los **anulados aparecen en gris, con el importe entre
paréntesis, y no suman al total general** — así el papel coincide exactamente con lo que muestra la
pantalla.

![Reporte PDF: Registro de ingresos, con un anulado en gris y un reingreso de conteo físico](imagenes/reportes-04-registro-ingresos.png)

*Imagen 65. Registro de ingresos en PDF: el ingreso anulado sale en gris sin sumar, y el reingreso de
un sobrante de conteo físico aparece como una fila más, a valor Bs 0*

*Fuente: Elaboración propia*

El Registro de Egresos sigue la misma lógica, pero por pedido: número, almacén, unidad,
solicitante, justificación, estado y total. Un pedido que todavía no fue entregado se valoriza por
lo **solicitado** (todavía no salió nada del almacén), y eso se aclara al pie del reporte.

![Reporte PDF: Registro de egresos](imagenes/reportes-05-registro-egresos.png)

*Imagen 66. Registro de egresos en PDF*

*Fuente: Elaboración propia*

#### Reporte de Kardex

Desde la pantalla de Kardex, eligiendo almacén e ítem, el botón «Reporte» imprime el libro completo
de ese ítem en ese almacén: saldo de apertura, cada movimiento con su tipo (I = ingreso, E = egreso,
T = traspaso, B = baja, R = reversión) y el saldo corriente después de cada uno. Al pie deja espacio
para las firmas de Encargado de Almacén y VoBo Jefe Administrativo.

![Reporte PDF de Kardex de un ítem, mostrando entrada, salida por egreso, traspaso y baja](imagenes/reportes-06-kardex.png)

*Imagen 67. Kardex de Guantes de Cuero en Oficina Nacional: entrada por compra, salida por egreso
entregado, salida por traspaso y salida por baja, con el saldo corriente columna por columna*

*Fuente: Elaboración propia*

#### Existencias disponibles

Desde Stock, el botón «Reporte» ofrece un tercer documento, **Existencias disponibles**: es la
misma tabla que se ve en pantalla, llevada al papel, con las columnas Saldo, Reservado y
Disponible. A diferencia de los dos reportes oficiales (que muestran el saldo «en el estante», sin
mirar los pedidos en curso), este SÍ descuenta lo reservado por pedidos pendientes — por eso lleva
la hora exacta en el encabezado, no solo la fecha: lo reservado cambia con cada pedido nuevo que se
registra.

![Reporte PDF: Existencias disponibles](imagenes/reportes-07-existencias-disponibles.png)

*Imagen 68. Existencias disponibles, con Saldo/Reservado/Disponible por ítem*

*Fuente: Elaboración propia*

#### Resumen de para qué sirve cada uno

| Reporte | Para qué sirve |
|---|---|
| Estado de almacenes por ítem | El detalle patrimonial: qué hay, a qué precio, de qué fuente |
| Estado de almacenes por partida | El resumen contable que se reporta hacia arriba |
| Registro de ingresos | El libro de compras/donaciones/transferencias de un período |
| Registro de egresos | El libro de lo solicitado y entregado a las unidades |
| Kardex de un ítem | La trazabilidad completa de un ítem en un almacén |
| Existencias disponibles | Una foto operativa de qué se puede comprometer en un pedido nuevo, ahora mismo |

### Cierre de Gestión

El Cierre de Gestión es la acción que congela una gestión (año fiscal) en un almacén: a partir de
ese momento no se puede registrar, editar ni anular ningún ingreso, egreso, traspaso o baja con
fecha de esa gestión, y los saldos finales de cada lote pasan a ser el saldo inicial de la gestión
siguiente. Solo lo ejecuta `super_admin` (menú Administración → Cierre de gestión); `admin` lo ve
pero sin el botón.

#### Qué exige el sistema antes de dejar cerrar

Cada almacén cierra sus gestiones **en orden**, una por una, y el sistema muestra para cada uno su
situación real:

![Pantalla de Cierre de Gestión: LPZ lista para cerrar, OFNAL bloqueada por falta de conteo físico](imagenes/cierre-01-estado.png)

*Imagen 69. Estado de cada almacén frente al cierre de la gestión 2026: Cochabamba y Santa Cruz sin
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

#### Cerrar la gestión

Al apretar «Cerrar 2026», el sistema explica con claridad qué va a pasar y, si la gestión **todavía
no terminó** (un cierre anticipado, a mitad de año), exige marcar que se entiende que el almacén
queda congelado hasta el 1º de enero siguiente:

![Diálogo de confirmación de cierre anticipado, con el checkbox marcado](imagenes/cierre-02-confirmar.png)

*Imagen 70. Confirmación de cierre: qué se congela, que no hay reapertura, y la advertencia de cierre
ANTICIPADO cuando se cierra antes de que termine el año*

*Fuente: Elaboración propia*

Una vez confirmado, la fila pasa a «Al día» y el cierre queda en la tabla de abajo, con el saldo
final valorizado y el acta a mano:

![Historial de cierres realizados, con los dos almacenes ya cerrados](imagenes/cierre-03-historial.png)

*Imagen 71. Cierres realizados: los dos almacenes marcados «anticipado» (se cerraron antes de fin de
año), con su saldo final en bolivianos*

*Fuente: Elaboración propia*

#### El acta de cierre

Cada cierre genera un acta en PDF, con el resumen valorizado, los documentos de la gestión
(válidos y anulados), los Conteos Físicos que lo respaldan, y los últimos ingresos y salidas de esa
gestión a modo de verificación:

![Acta de cierre de gestión en PDF](imagenes/cierre-04-acta-pdf.png)

*Imagen 72. Acta de cierre de gestión 2026 de Oficina Nacional: resumen valorado, documentos de la
gestión y conteos físicos que la respaldan*

*Fuente: Elaboración propia*

#### Cuadros 5 y 6 para el Ministerio de Economía

Aparte del acta (que es el documento INTERNO del cierre), el botón «Reportes» de esta misma
pantalla genera los **Cuadros 5 y 6** que pide la Dirección General de Contabilidad Fiscal (DGCF)
para el cierre contable: el Cuadro 5 es el resumen por partida y el Cuadro 6 el detalle por ítem,
los dos con saldo inicial, entradas, salidas y saldo final en cantidades y en bolivianos. Se eligen
por gestión y por almacén, o «institucional» (todos los almacenes juntos, sin contar los
traspasos entre ellos dos veces):

![Cuadro 6 de la DGCF: detalle institucional por ítem](imagenes/cierre-05-cuadros-dgcf.png)

*Imagen 73. Cuadro 6 (DGCF — R1.06), consolidado institucional al 31 de diciembre de 2026*

*Fuente: Elaboración propia*

Si se pide el cuadro de un almacén que **todavía no cerró** esa gestión, el sistema igual lo arma
en el momento (una vista previa de lo que daría cerrar hoy mismo), marcado como **PROVISIONAL**.

#### En una frase

El acta certifica que SE HIZO el cierre y con qué respaldo; los Cuadros DGCF son el formato que
exige el Ministerio para rendir cuentas de ese cierre. Los dos salen de los mismos datos guardados,
así que siempre van a coincidir entre sí.

### Administración: Logos institucionales

El sistema permite reemplazar los logos que aparecen en el login, en el menú lateral y en el
membrete de todos los documentos impresos (PDF y Excel), sin tocar código y sin esperar un nuevo
despliegue. Es exclusivo de `super_admin` (menú Administración → Logos), porque lo que se cambia acá
sale impreso en documentos oficiales de toda la institución.

Hay **tres casilleros fijos**, cada uno con un uso distinto:

- **INIAF**: el logo en fondo claro — login y menú en modo claro, y el membrete de TODOS los
  documentos (el papel es blanco, así que los documentos siempre usan este, nunca el de fondo
  oscuro).
- **INIAF (fondo oscuro)**: solo para el login y el menú cuando el usuario tiene el tema oscuro
  activado.
- **Ministerio**: va del lado derecho del membrete de cada documento.

![Pantalla de Logos con los tres casilleros, el de Ministerio ya reemplazado](imagenes/logos-01-pantalla.png)

*Imagen 74. Pantalla de Logos: INIAF e INIAF (fondo oscuro) con el original de fábrica, y Ministerio ya
reemplazado por una prueba*

*Fuente: Elaboración propia*

#### Reemplazar un logo

El botón «Reemplazar» de cada casillero abre el selector de archivos (acepta JPG, PNG o WebP, hasta
5 MB). Apenas se sube uno nuevo, el cambio **rige de inmediato** en todo el sistema — el login, el
menú y cualquier documento que se genere desde ese momento. Los documentos que ya se habían impreso
**no cambian**: quedan con el logo que tenían al momento de generarse.

#### Historial: nada se pierde

Cada logo subido anteriormente **no se borra**, queda guardado en el «Historial» de su casillero,
con la fecha, quién lo subió y dos acciones: volver a usarlo, o eliminarlo del todo (salvo el que
está vigente, que no se puede borrar porque el casillero quedaría sin nada).

![Historial de versiones del casillero Ministerio, con una versión anterior](imagenes/logos-02-historial.png)

*Imagen 75. Historial del casillero Ministerio: la versión anterior queda disponible para volver a
usarla con un clic, o para eliminarla*

*Fuente: Elaboración propia*

Si un casillero nunca se tocó, su historial dice «Sin logos anteriores»: el logo original de fábrica
no es un archivo subido por nadie, así que no aparece como una versión — recién cuando se reemplaza
por primera vez empieza a acumularse historial. El botón **«Restaurar original»** vuelve al logo de
fábrica en cualquier momento, sin perder lo que se había subido mientras tanto.

## Conclusiones

El presente Manual de Usuario del Sistema de Almacenes del INIAF constituye una guía de referencia
para el personal encargado de operar las diferentes funcionalidades implementadas en el sistema,
proporcionando los procedimientos necesarios para el registro, consulta, actualización y
seguimiento de la información institucional relacionada con el manejo de almacenes.

La implementación del sistema permite integrar en una única plataforma los procesos de ingreso,
egreso, traspaso, baja y conteo físico de bienes, el control de stock por lote y por fuente de
financiamiento, la cadena de aprobaciones institucional, y la generación de los reportes oficiales
exigidos por la normativa vigente (incluidos los Cuadros 5 y 6 para el Ministerio de Economía y
Finanzas Públicas), reduciendo la dispersión de información y facilitando la trazabilidad de los
bienes desde su ingreso al almacén hasta su entrega, baja o cierre de gestión.

El correcto funcionamiento del sistema depende no solamente de sus componentes tecnológicos, sino
también del registro oportuno, completo y correcto de la información por parte de cada usuario.
Por este motivo, el presente manual constituye un instrumento fundamental para uniformar los
procedimientos de operación y garantizar el aprovechamiento adecuado de las funcionalidades
implementadas.

## Consideraciones y Recomendaciones para el Uso del Sistema

Para garantizar el adecuado uso del sistema y mantener la calidad de la información registrada, se
recomienda a los usuarios y responsables de los diferentes módulos considerar los siguientes
aspectos:

**Registrar la información de manera oportuna.** Los ingresos, egresos, traspasos, bajas y conteos
físicos deben registrarse en el sistema en el momento en que ocurren, evitando acumular operaciones
pendientes que afecten la actualización del stock y los reportes.

**Verificar la información antes de confirmar un registro.** Antes de guardar o enviar una
operación, se debe comprobar que los datos ingresados sean correctos: cantidades, precios, lotes,
fechas, almacén, fuente de financiamiento y demás información que afecte el Kardex o los reportes
oficiales. Un ingreso confirmado o un egreso entregado no se pueden editar en lo que afecta al
stock: un error se corrige anulando y volviendo a registrar.

**No compartir las credenciales de acceso.** Cada usuario debe utilizar exclusivamente su propia
cuenta y mantener la confidencialidad de su contraseña. Las operaciones realizadas con una cuenta
quedarán asociadas a la persona titular en ese momento, incluso si la cuenta cambia de titular más
adelante.

**Respetar el circuito de aprobación de los pedidos.** Un pedido de egreso no puede saltear
niveles ni ser aprobado o entregado por la misma persona que lo solicitó. Si el aprobador o el
responsable de almacén correspondiente no están disponibles, el pedido debe esperar: el sistema no
contempla suplencias automáticas.

**Mantener actualizado el inventario físico.** Se recomienda realizar Conteos Físicos periódicos,
y obligatoriamente antes de cada Cierre de Gestión y al cambiar de encargado de un almacén,
registrando quién supervisó la entrega.

**Comunicar al administrador cualquier necesidad sobre los catálogos.** Las unidades, almacenes,
partidas y fuentes de financiamiento son catálogos compartidos entre todos los almacenes; su
creación o modificación debe solicitarse al Super Administrador del sistema.

**Respetar los procedimientos institucionales.** El sistema es una herramienta para apoyar y
registrar los procesos de administración de almacenes del INIAF, por lo que su utilización debe
realizarse de acuerdo con el Manual de Administración de Almacenes, el Decreto Supremo 0181 y las
demás disposiciones vigentes de la institución.
