## Usuarios y Roles

El acceso al Sistema de Almacenes se controla mediante usuarios y roles. Cada usuario dispone de
credenciales personales (usuario y contraseña) y es responsable de las operaciones realizadas bajo
su cuenta. El módulo de Usuarios, dentro de "Administración" en el menú lateral, es accesible
**únicamente para el Super administrador**: es quien crea, edita, da de baja y restablece la
contraseña de cualquier cuenta del sistema. El rol Administrador puede ENTRAR a la pantalla y ver
el listado, pero no tiene ninguna acción de escritura disponible (ni botón "Nuevo usuario", ni
íconos de editar).

![Listado de usuarios](../imagenes/usuarios-01-listado.png)

*Imagen — Listado de usuarios, con el rol de cada cuenta, su unidad/almacén y el estado*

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

![Formulario de alta de un usuario nuevo, con un Solicitador en la Unidad de Planificación y Gestión Institucional](../imagenes/usuarios-02-formulario-nuevo.png)

*Imagen — Formulario de alta de un usuario nuevo*

*Fuente: Elaboración propia*

Una cosa importante: **al crear un usuario no se elige contraseña**. Toda cuenta nace con una
**contraseña inicial** única para todo el sistema (que el Super administrador puede consultar o
cambiar desde el botón "Contraseña inicial", ver más abajo), y el nuevo usuario puede cambiarla
después si quiere, desde su propio menú ("Cambiar contraseña") — no es obligatorio.

Si el solicitador que se está creando pertenece a una unidad que **no tiene un aprobador activo**
(o cuyo aprobador es la misma persona que está solicitando), el sistema exige elegir manualmente
quién va a aprobar sus pedidos, con un aviso en rojo:

![Aviso cuando la unidad no tiene aprobador activo](../imagenes/usuarios-02b-creado-listado.png)

*Imagen — El sistema exige completar "Sus pedidos los aprueba" cuando la unidad elegida no tiene aprobador*

*Fuente: Elaboración propia*

Una vez creada la cuenta, en la fila del usuario aparece un pequeño ícono de copiar (⧉) junto a su
nombre de usuario: al presionarlo, el sistema copia al portapapeles un texto listo para pegar en
WhatsApp o correo, con el enlace del sistema, el usuario y la contraseña (esta última solo si la
cuenta todavía tiene la contraseña inicial sin cambiar).

![Aviso de datos de acceso copiados al portapapeles](../imagenes/usuarios-02c-copiar-credenciales.png)

*Imagen — Datos de acceso copiados al portapapeles, listos para enviar al nuevo usuario*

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

![Selector de Titular: "Mismo titular" o "Nueva persona", al editar una cuenta de puesto](../imagenes/usuarios-03-nueva-persona.png)

*Imagen — Selector de Titular al editar una cuenta de puesto (responsable de almacén)*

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

![El combo de Conteo físico sale vacío si el almacén todavía no tiene ninguno registrado](../imagenes/usuarios-04-entrega-sin-conteo.png)

*Imagen — Bloque de entrega de almacén, sin conteos físicos disponibles todavía*

*Fuente: Elaboración propia*

Los dos campos son **opcionales**: completarlos deja el registro a la vista para una auditoría
futura, pero NO completarlos no impide el cambio de titular — un cambio de encargado urgente (una
renuncia, por ejemplo) no puede quedar trabado esperando un inventario que todavía no se hizo.

![Bloque de entrega de almacén completo, con el supervisor indicado](../imagenes/usuarios-04b-entrega-completa.png)

*Imagen — Bloque de entrega de almacén completo*

*Fuente: Elaboración propia*

Guardado el cambio, el sistema muestra automáticamente un diálogo de "datos de acceso" para
pasarle las credenciales a la persona nueva (el mismo que aparece al restablecer una contraseña;
al CREAR una cuenta este diálogo ya no se muestra, alcanza con el ícono de copiar de la fila):

![Diálogo de datos de acceso tras un cambio de titular](../imagenes/usuarios-04c-guardado.png)

*Imagen — Diálogo de datos de acceso tras un cambio de titular*

*Fuente: Elaboración propia*

### Ver quién ocupó una cuenta (Titulares anteriores)

En cada cuenta de puesto, el ícono de reloj (🕐) junto al nombre abre un panel con el historial
completo de titulares: quién la ocupó, desde y hasta cuándo, el motivo del cambio, quién hizo el
cambio y — si corresponde — con qué conteo físico se verificó la entrega y quién la supervisó.

![Panel de Titulares anteriores de una cuenta, con el detalle de la entrega de almacén](../imagenes/usuarios-05-titulares.png)

*Imagen — Panel de Titulares anteriores, mostrando la entrega de almacén verificada*

*Fuente: Elaboración propia*

### Contraseña inicial

El botón "Contraseña inicial", arriba del listado, le permite al Super administrador consultar y
cambiar la contraseña con la que nace toda cuenta nueva (y a la que vuelve una cuenta cuando se le
restablece la contraseña). Cambiarla rige solo para las cuentas que se creen o restablezcan **de
ahí en adelante**: las que ya la tenían asignada conservan la anterior.

![Diálogo de Contraseña inicial](../imagenes/usuarios-06-clave-inicial.png)

*Imagen — Diálogo de Contraseña inicial*

*Fuente: Elaboración propia*
