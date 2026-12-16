## Catálogo: Ítems

El catálogo de Ítems es, junto con Unidades y Partidas, uno de los catálogos **compartidos entre
todos los almacenes**: un mismo ítem (por ejemplo "PAPEL BOND T/CARTA") puede tener stock en
Oficina Nacional y en La Paz al mismo tiempo, cada uno con su propio saldo.

![Listado de Ítems, con la columna de miniaturas](../imagenes/items-01-listado.png)

*Imagen — Listado de Ítems*

*Fuente: Elaboración propia*

### Registrar un ítem nuevo

Al presionar "Nuevo ítem" se abre un formulario con tres campos obligatorios:

- **Partida**: el código del Clasificador al que pertenece el ítem (ver Catálogo de Partidas).
  Solo se pueden elegir partidas "hoja" y activas.
- **Descripción**: el nombre del ítem, tal como va a figurar en los documentos.
- **Unidad de medida**: en qué se mide (PIEZA, PAQUETE, PAR, KILOGRAMO, etc.).

El **código** del ítem **no se escribe**: el sistema lo genera solo, a partir del código de la
partida elegida más un correlativo interno (por ejemplo, `34400-000001` para el primer ítem de la
partida "Productos de Cuero y Caucho").

### Foto referencial

A la derecha del formulario se puede subir una **foto** del ítem (opcional): haciendo clic,
arrastrando un archivo o pegando con **Ctrl+V** un recorte de pantalla. Acepta JPG, PNG o WebP,
hasta 5 MB. La foto es solo una referencia visual para distinguir ítems con descripciones
parecidas al elegirlos en los formularios de ingreso y egreso — no es un dato oficial del
documento.

![Formulario de alta de un ítem, con la foto ya cargada](../imagenes/items-02-formulario-con-foto.png)

*Imagen — Formulario de alta de un ítem, con la foto ya cargada*

*Fuente: Elaboración propia*

Una vez guardados, los ítems muestran su miniatura en el listado:

![Listado de Ítems con las miniaturas de las fotos cargadas](../imagenes/items-03-listado-con-fotos.png)

*Imagen — Listado de Ítems con las fotos ya cargadas*

*Fuente: Elaboración propia*

### Qué no se puede cambiar una vez que el ítem tiene movimientos

Apenas un ítem figura en al menos un lote de ingreso (aunque ese ingreso después se anule), la
**Partida** y la **Unidad de medida** dejan de poder editarse: cambiarlas reescribiría lo que ya
quedó registrado en kardex y reportes de gestiones anteriores. Si de verdad hace falta corregir
alguno de los dos datos, la salida es anular los ingresos donde aparece, dar de baja el ítem y
crear uno nuevo con los datos correctos. La **Descripción**, en cambio, se puede corregir siempre.
