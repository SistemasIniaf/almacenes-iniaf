## Acceso al Sistema

El Sistema de Almacenes del INIAF fue desarrollado bajo una arquitectura web, por lo que se accede
desde cualquier navegador mediante la dirección que la institución habilite para el efecto. El
acceso está restringido exclusivamente a usuarios previamente registrados y habilitados por el
administrador del sistema: **no existe una pantalla de registro público**, ni una opción de "crear
cuenta nueva". Toda cuenta se crea desde el módulo de Usuarios, exclusivamente por quien tiene el
rol de **Super administrador**.

Para ingresar, el usuario debe escribir su **Usuario** y su **Contraseña** en la pantalla de
inicio y presionar "Iniciar sesión".

![Pantalla de inicio de sesión](../imagenes/acceso-01-login.png)

*Imagen — Pantalla de inicio de sesión*

*Fuente: Elaboración propia*

Es importante señalar que el sistema distingue mayúsculas de minúsculas **únicamente en la
contraseña**; el nombre de usuario sí se interpreta tal cual se escribió, sin forzar mayúsculas
(a diferencia de casi todos los demás campos de texto del sistema, que si se escriben en
mayúsculas automáticamente). Si el usuario o la contraseña no coinciden con lo registrado, el
sistema no indica cuál de los dos campos falló —por seguridad— y muestra un único aviso:

![Aviso de usuario o contraseña incorrectos](../imagenes/acceso-02-login-error.png)

*Imagen — Aviso de usuario o contraseña incorrectos*

*Fuente: Elaboración propia*

Si el inicio de sesión es correcto, el sistema redirige a la pantalla de **Inicio**, que varía
según el rol: un responsable de almacén ve accesos directos para registrar un ingreso, ver el
stock y el kardex, y tarjetas con la cantidad de pedidos pendientes de aprobación, de revisión, de
entrega y de autorización (estas últimas solo si su almacén la requiere).

![Pantalla de Inicio tras un ingreso correcto](../imagenes/acceso-03-inicio.png)

*Imagen — Pantalla de Inicio tras un ingreso correcto (responsable de almacén)*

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
