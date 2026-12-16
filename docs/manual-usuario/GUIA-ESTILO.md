# Guía de estilo del Manual de Usuario — Sistema de Almacenes INIAF

Esta guía fija cómo tiene que verse CADA sección que se escriba para el manual, calcada del
formato del "Manual de Usuario SCIPA" (el manual de otro sistema del INIAF que el usuario pasó
como referencia de formato — NO de contenido, el contenido es el nuestro).

## Estructura de cada sección

Cada módulo se redacta como prosa explicativa en párrafos, NO como lista de bullets fría. El tono
es formal-institucional, en tercera persona o impersonal ("el usuario debe...", "el sistema
presenta..."), igual que un manual de procedimientos. Ejemplo real del SCIPA:

> El módulo de Usuarios es accesible solamente para el usuario administrador del sistema, quien
> es el encargado de crear, activar o desactivar a los nuevos usuarios. El administrador una vez
> que haya ingresado al sistema con sus datos de acceso (nombre de usuario y contraseña), debe
> acceder a la opción de 'Administración' -> 'Usuarios' que se encuentra en el menú principal del
> sistema, posteriormente el sistema desplegará la lista de usuarios registrados en el sistema.

## Imágenes

Cada captura va seguida de su numeración y, debajo, la fuente:

```
Imagen N. Título descriptivo de qué muestra

Fuente: Elaboración propia
```

En Markdown esto se escribe así (el número de imagen lo asigna la numeración FINAL del
documento compilado, así que en el borrador de cada sección alcanza con un marcador temporal
`[IMG: nombre-de-archivo.png — descripción corta]`; quien compila el manual final les pone el
número correlativo):

```markdown
![Descripción corta](imagenes/nombre-de-archivo.png)

*Imagen — Título descriptivo de qué muestra*

*Fuente: Elaboración propia*
```

Las capturas van a `docs/manual-usuario/imagenes/`, en PNG, página completa (`fullPage: true` de
Playwright), a 1440×900 de viewport. Nombralas en kebab-case descriptivo con el prefijo del módulo
(ej. `ingresos-01-listado.png`, `ingresos-02-formulario-cabecera.png`,
`ingresos-03-formulario-comision.png`). NO uses números globales en el nombre de archivo — eso lo
resuelve quien compila.

## Qué explicar en cada módulo (como el SCIPA, pero con lo que SÍ tiene este sistema)

Para cada módulo, cubrir en este orden:
1. Quién puede acceder (qué roles) y por dónde se llega (ruta del menú).
2. Qué muestra el listado (columnas, filtros, buscador).
3. Cómo se crea/registra un ítem nuevo: cada campo del formulario, cuáles son obligatorios,
   validaciones relevantes (igual que el SCIPA marca "los campos con asterisco rojo son
   obligatorios").
4. Reglas de negocio que NO son obvias con solo mirar la pantalla (ej. "el responsable de
   conformidad tiene que ser un solicitador activo", "solo se puede dar de baja lo disponible").
   Estas reglas ya están documentadas en `CLAUDE.md` — hay que explicarlas en lenguaje de usuario
   final, no copiar el texto técnico de `CLAUDE.md` tal cual.
5. Qué pasa después (a quién le llega, qué estado toma, qué se imprime).

## Convenciones a nombrar UNA vez (no repetir en cada sección)

Ya están cubiertas en la sección «Convenciones utilizadas» del manual (que arma quien compila), no
hace falta que cada sección redefina qué es un ícono de editar o un asterisco rojo.

## Archivo de salida de cada tanda de trabajo

Cada sección redactada va en su propio archivo dentro de `docs/manual-usuario/secciones/`,
numerado según el orden del índice (ver `docs/manual-usuario/INDICE.md`), por ejemplo
`03-catalogo-items.md`. No editar el archivo de otra sección ni el índice (eso lo hace quien
compila el documento final).

## Idioma y mayúsculas

Español boliviano formal, igual que el resto del sistema. Los nombres propios de pantalla van tal
cual aparecen en la UI (ej. «Registrar ingreso», «Nuevo ítem», «Nueva persona»).
