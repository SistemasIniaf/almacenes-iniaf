## Catálogo: Partidas (Clasificador por Objeto del Gasto)

Las "Partidas" son el Clasificador por Objeto del Gasto oficial del Ministerio de Economía y
Finanzas Públicas: un árbol de hasta 5 niveles (Grupo → Subgrupo → Partida → Subpartida →
Sub-subpartida) que define bajo qué código contable entra cada material. **No se crean ni editan
a mano**: el catálogo completo (505 partidas, agrupadas en 9 grupos del `10000` al `90000`) viene
precargado desde el documento oficial. Desde esta pantalla solo se puede **activar o desactivar**
un nodo — el resto es de solo lectura.

![Árbol de Partidas, con el grupo 30000 "Materiales y Suministros" activo](../imagenes/partidas-01-arbol.png)

*Imagen — Árbol de Partidas (Clasificador por Objeto del Gasto)*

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
