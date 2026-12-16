## Administración: Logos institucionales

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

*Imagen — Pantalla de Logos: INIAF e INIAF (fondo oscuro) con el original de fábrica, y Ministerio ya
reemplazado por una prueba*

*Fuente: Elaboración propia*

### Reemplazar un logo

El botón «Reemplazar» de cada casillero abre el selector de archivos (acepta JPG, PNG o WebP, hasta
5 MB). Apenas se sube uno nuevo, el cambio **rige de inmediato** en todo el sistema — el login, el
menú y cualquier documento que se genere desde ese momento. Los documentos que ya se habían impreso
**no cambian**: quedan con el logo que tenían al momento de generarse.

### Historial: nada se pierde

Cada logo subido anteriormente **no se borra**, queda guardado en el «Historial» de su casillero,
con la fecha, quién lo subió y dos acciones: volver a usarlo, o eliminarlo del todo (salvo el que
está vigente, que no se puede borrar porque el casillero quedaría sin nada).

![Historial de versiones del casillero Ministerio, con una versión anterior](imagenes/logos-02-historial.png)

*Imagen — Historial del casillero Ministerio: la versión anterior queda disponible para volver a
usarla con un clic, o para eliminarla*

*Fuente: Elaboración propia*

Si un casillero nunca se tocó, su historial dice «Sin logos anteriores»: el logo original de fábrica
no es un archivo subido por nadie, así que no aparece como una versión — recién cuando se reemplaza
por primera vez empieza a acumularse historial. El botón **«Restaurar original»** vuelve al logo de
fábrica en cualquier momento, sin perder lo que se había subido mientras tanto.
