## Catálogo: Proveedores

El catálogo de Proveedores lista a quienes venden materiales a la institución. Lo administra el
Super administrador y el Administrador; el Responsable de almacén solo lo **lee**, porque lo
necesita para elegir el proveedor al registrar un ingreso de tipo Compra.

![Listado de Proveedores](../imagenes/proveedores-01-listado.png)

*Imagen — Listado de Proveedores*

*Fuente: Elaboración propia*

El **Nombre o razón social** es el único campo obligatorio, y a propósito **se puede repetir**:
la razón social de una misma empresa suele escribirse de formas distintas en los documentos que
llegan al almacén, así que el sistema no fuerza que sea único. El **NIT**, en cambio, si se carga,
no puede repetirse entre dos proveedores — aunque sí pueden convivir varios proveedores sin NIT
cargado.

![Formulario de alta de un proveedor](../imagenes/proveedores-02-formulario.png)

*Imagen — Formulario de alta de un proveedor*

*Fuente: Elaboración propia*

Un proveedor nunca se borra del sistema (quedaría roto el historial de los ingresos que lo
referencian): se da de baja lógicamente, y deja de ofrecerse en el selector de ingresos nuevos,
pero los ya registrados lo siguen mostrando.
