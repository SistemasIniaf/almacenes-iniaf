import { readFileSync, writeFileSync } from "node:fs"
import { join } from "node:path"

const DIR = "secciones"

// Las primeras tres quedan en H2 tal cual (Acceso, Usuarios y Roles, Navegación
// se intercalan con Convenciones más abajo). Las de catálogos y módulos se
// insertan bajo "## Módulos del Sistema" y por eso bajan un nivel (## -> ###,
// ### -> ####).
const PLANAS = ["01-acceso-al-sistema.md", "02-usuarios-y-roles.md", "03-navegacion.md"]
const MODULOS = [
  "04-catalogo-unidades.md",
  "05-catalogo-almacenes.md",
  "06-catalogo-partidas.md",
  "07-catalogo-items.md",
  "08-catalogo-proveedores.md",
  "09-catalogo-fuentes.md",
  "10-ingresos.md",
  "11-stock.md",
  "12-kardex.md",
  "13-egresos.md",
  "14-traspasos.md",
  "15-bajas.md",
  "16-conteo-fisico.md",
  "17-reportes.md",
  "18-cierre-gestion.md",
  "19-logos.md",
]

function arreglarRutas(texto) {
  return texto.replaceAll("](../imagenes/", "](imagenes/")
}

function bajarNivel(texto) {
  return texto
    .split("\n")
    .map((linea) => {
      if (linea.startsWith("## ")) return "#" + linea
      if (linea.startsWith("### ")) return "#" + linea
      return linea
    })
    .join("\n")
}

function leer(nombre) {
  return readFileSync(join(DIR, nombre), "utf8").trimEnd()
}

const planas = PLANAS.map((n) => arreglarRutas(leer(n)))
const modulos = MODULOS.map((n) => bajarNivel(arreglarRutas(leer(n))))

const [acceso, usuarios, navegacion] = planas

const objetivoGeneral = `## Objetivo General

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
guía práctica para facilitar su aprendizaje y uso por parte del personal del Instituto.`

const convenciones = `## Convenciones Utilizadas

Con el propósito de facilitar la comprensión del presente Manual de Usuario, se describen a
continuación las convenciones, símbolos y elementos gráficos empleados para representar las
diferentes acciones y componentes de la interfaz del Sistema de Almacenes.

### Campos obligatorios

En los formularios del sistema, los campos obligatorios se marcan con un asterisco rojo (**\\***)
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
Un documento anulado se imprime con una marca de agua cruzada que dice "ANULADO".`

const conclusiones = `## Conclusiones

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
implementadas.`

const recomendaciones = `## Consideraciones y Recomendaciones para el Uso del Sistema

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
demás disposiciones vigentes de la institución.`

const introModulos = `## Módulos del Sistema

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
- Administración: Logos institucionales.`

let cuerpo = [
  objetivoGeneral,
  acceso,
  usuarios,
  convenciones,
  navegacion,
  introModulos,
  ...modulos,
  conclusiones,
  recomendaciones,
].join("\n\n")

// Numeración GLOBAL de imágenes: reemplaza "*Imagen — Título*" por
// "*Imagen N. Título*" en el orden en que aparecen, y arma la Tabla de
// Imágenes con la ruta de archivo que la precede.
let contador = 0
const tabla = []
const regex = /!\[([^\]]*)\]\((imagenes\/[^)]+)\)\s*\n\s*\n\*Imagen — ([^*]+)\*/g
cuerpo = cuerpo.replace(regex, (_match, _alt, ruta, titulo) => {
  contador += 1
  tabla.push({ n: contador, titulo: titulo.trim(), ruta })
  return `![${_alt}](${ruta})\n\n*Imagen ${contador}. ${titulo.trim()}*`
})

const tablaImagenes = tabla
  .map((t) => `${t.n}. ${t.titulo} — \`${t.ruta}\``)
  .join("\n")

const portada = `# Manual de Usuario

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

${tablaImagenes}

---
`

const documentoFinal = portada + "\n" + cuerpo + "\n"

writeFileSync("MANUAL-DE-USUARIO.md", documentoFinal, "utf8")
console.log("Imágenes numeradas:", contador, "de 75 esperadas")
console.log("Documento escrito en MANUAL-DE-USUARIO.md,", documentoFinal.length, "caracteres")
