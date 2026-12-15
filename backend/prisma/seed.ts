import 'dotenv/config';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

import { PrismaPg } from '@prisma/adapter-pg';
import * as bcrypt from 'bcrypt';

import { PrismaClient } from '../src/generated/prisma/client';
import { opcionesConexion } from '../src/prisma/opciones-conexion';
import { abrirVersiones } from '../src/common/unidad/version-unidad';
import { FUENTES_INIAF } from './data/fuentes-iniaf';
import { PARTIDAS_EXCLUIDAS } from './data/partidas-excluidas';
import { UNIDADES_INIAF } from './data/unidades-iniaf';

/**
 * Seed del Clasificador por Objeto del Gasto (Partidas).
 *
 * NO se inventan codigos: se leen del documento oficial exportado a CSV en
 *   prisma/data/clasificador.csv   (columnas: codigo,denominacion)
 *
 * El seed calcula automaticamente, para cada fila:
 *   - nivel         = 5 - (cantidad de ceros finales del codigo de 5 digitos)
 *   - padreId       = enlaza al codigo del nivel superior (mismo prefijo)
 *   - seleccionable = true SOLO en nodos hoja (codigos sin hijos en el dataset)
 *
 * Es idempotente (upsert por codigo). Al re-ejecutar NO pisa `ultimoCorrelativo`
 * (para no perder la numeracion de Items ya generados).
 *
 * Alcance: los 9 grupos del Clasificador por Objeto del Gasto (10000 a 90000).
 * Solo nace ACTIVO el grupo que usa el almacen (GRUPOS_ACTIVOS: 30000
 * Materiales y Suministros; hasta el 2026-12-04 tambien 20000 Servicios No
 * Personales, pedido del usuario); el resto se crea desactivado y el super_admin lo habilita desde la UI si hace
 * falta. Al re-ejecutar NO se toca `activo`: lo que se cambio a mano se respeta.
 */

const CSV_PATH = join(__dirname, 'data', 'clasificador.csv');
const GRUPOS_PERMITIDOS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];
/** Grupos que nacen activos: los unicos que el almacen asigna a items. Dentro
 * de ellos, las que excluye el Manual nacen desactivadas (`PARTIDAS_EXCLUIDAS`). */
const GRUPOS_ACTIVOS = ['3'];

interface FilaClasificador {
  codigo: string;
  denominacion: string;
}

const adapter = new PrismaPg(opcionesConexion());
const prisma = new PrismaClient({ adapter });

/** nivel = 5 - ceros finales. 20000 -> 1, 21000 -> 2, 21100 -> 3, 21110 -> 4, 21111 -> 5. */
function nivelDe(codigo: string): number {
  const ceros = codigo.match(/0+$/)?.[0].length ?? 0;
  return 5 - ceros;
}

/** Codigo del padre: pone en cero el digito significativo del nivel actual. null si es grupo (nivel 1). */
function codigoPadre(codigo: string, nivel: number): string | null {
  if (nivel <= 1) return null;
  const arr = codigo.split('');
  arr[nivel - 1] = '0';
  return arr.join('');
}

/** Parser CSV minimo: detecta delimitador (`,` o `;`), soporta comillas y BOM. */
function parseCsv(contenido: string): FilaClasificador[] {
  const texto = contenido.replace(/^\uFEFF/, '');
  const lineas = texto.split(/\r?\n/).filter((l) => l.trim() !== '');
  if (lineas.length === 0) return [];

  const delimitador =
    (lineas[0].match(/;/g)?.length ?? 0) > (lineas[0].match(/,/g)?.length ?? 0)
      ? ';'
      : ',';

  const partirLinea = (linea: string): string[] => {
    const campos: string[] = [];
    let actual = '';
    let entreComillas = false;
    for (let i = 0; i < linea.length; i++) {
      const ch = linea[i];
      if (ch === '"') {
        if (entreComillas && linea[i + 1] === '"') {
          actual += '"';
          i++;
        } else {
          entreComillas = !entreComillas;
        }
      } else if (ch === delimitador && !entreComillas) {
        campos.push(actual);
        actual = '';
      } else {
        actual += ch;
      }
    }
    campos.push(actual);
    return campos.map((c) => c.trim());
  };

  // Descartar cabecera si la primera celda no es un codigo numerico.
  const primeraCelda = partirLinea(lineas[0])[0];
  const inicio = /^\d+$/.test(primeraCelda) ? 0 : 1;

  const filas: FilaClasificador[] = [];
  for (let i = inicio; i < lineas.length; i++) {
    const [codigo, ...resto] = partirLinea(lineas[i]);
    const denominacion = resto.join(delimitador).trim();
    if (codigo) filas.push({ codigo: codigo.trim(), denominacion });
  }
  return filas;
}

function validar(filas: FilaClasificador[]): FilaClasificador[] {
  const vistos = new Map<string, FilaClasificador>();
  const errores: string[] = [];

  for (const fila of filas) {
    if (!/^\d{5}$/.test(fila.codigo)) {
      errores.push(`Codigo invalido (debe ser 5 digitos): "${fila.codigo}"`);
      continue;
    }
    if (!GRUPOS_PERMITIDOS.includes(fila.codigo[0])) {
      errores.push(
        `Codigo fuera de alcance (grupos 10000 a 90000): "${fila.codigo}"`,
      );
      continue;
    }
    if (!fila.denominacion) {
      errores.push(`Codigo sin denominacion: "${fila.codigo}"`);
      continue;
    }
    if (vistos.has(fila.codigo)) {
      errores.push(`Codigo duplicado en el CSV: "${fila.codigo}"`);
      continue;
    }
    vistos.set(fila.codigo, fila);
  }

  if (errores.length > 0) {
    throw new Error(
      `Se encontraron ${errores.length} problema(s) en el CSV:\n  - ${errores.join('\n  - ')}`,
    );
  }
  return [...vistos.values()];
}

/**
 * Bootstrap del super_admin inicial. El sistema no tiene registro publico, asi
 * que se necesita un primer usuario para poder ingresar y crear a los demas.
 * Idempotente: solo crea uno si NO existe ningun super_admin.
 */
async function sembrarSuperAdmin() {
  const yaExiste = await prisma.usuario.findFirst({
    where: { rol: 'super_admin' },
    select: { id: true },
  });
  if (yaExiste) {
    console.log('ℹ️  Ya existe un super_admin, no se crea otro.');
    return;
  }

  // `||` y no `??`: Docker Compose pasa una variable que falta como cadena
  // VACIA, y el super_admin nacia con contraseña "" — que el login rechaza, y
  // como es unico no habia forma de entrar (2026-11-18).
  const username = process.env.SEED_ADMIN_USER || 'superadmin';
  const passwordPlano = process.env.SEED_ADMIN_PASSWORD || 'admin123';
  const nombre = process.env.SEED_ADMIN_NOMBRE || 'SUPERADMIN SISTEMA';

  const password = await bcrypt.hash(passwordPlano, 10);
  // Cuenta ≠ persona (2026-12-07): nace con su persona (sin CI; se completa
  // al editarla) y su primera asignacion como titular.
  const creado = await prisma.usuario.create({
    data: {
      nombre,
      usuario: username,
      password,
      rol: 'super_admin',
      persona: { create: { nombre } },
    },
    select: { id: true, personaId: true },
  });
  await prisma.asignacionUsuario.create({
    data: {
      usuarioId: creado.id,
      personaId: creado.personaId,
      desde: new Date(),
    },
  });

  console.log(`✅ super_admin inicial creado (usuario: "${username}").`);
}

/**
 * La cuenta del administrador (2026-12-07, pedido del usuario: el padrón arranca
 * con superadmin, admin y después los aprobadores, en ese orden). Cuenta de
 * PUESTO, sin CI, con la contraseña inicial. Solo si no hay NINGÚN admin: el
 * admin es único mientras está activo, y uno dado de baja ya es historia.
 */
async function sembrarAdmin() {
  const yaExiste = await prisma.usuario.findFirst({
    where: { rol: 'admin' },
    select: { id: true },
  });
  if (yaExiste) {
    console.log('ℹ️  Ya existe un admin, no se crea otro.');
    return;
  }
  const config = await prisma.configuracionSistema.findUnique({
    where: { id: 1 },
    select: { claveInicial: true },
  });
  const nombre = 'ADMINISTRADOR';
  const persona = await prisma.persona.create({
    data: { nombre },
    select: { id: true },
  });
  const creado = await prisma.usuario.create({
    data: {
      nombre,
      usuario: 'admin',
      password: await bcrypt.hash(config?.claveInicial ?? 'iniaf2026', 10),
      conClaveInicial: true,
      rol: 'admin',
      personaId: persona.id,
    },
    select: { id: true },
  });
  await prisma.asignacionUsuario.create({
    data: { usuarioId: creado.id, personaId: persona.id, desde: new Date() },
  });
  console.log('✅ admin creado (usuario: "admin").');
}

/**
 * Organigrama real del INIAF. Idempotente (upsert por sigla). Dos
 * pasadas: primero crea/actualiza todas, despues resuelve el padre por sigla,
 * asi el orden del array no importa.
 */
async function sembrarUnidades() {
  // Paso 1: crear las que FALTAN, sin padre todavia. Las que ya
  // existen no se tocan (2026-11-18): antes volver a correr el seed reactivaba
  // las dadas de baja y les reponia el nombre y el padre originales, pisando
  // lo que el super_admin habia cambiado desde la pantalla.
  const existentes = new Set(
    (await prisma.unidad.findMany({ select: { sigla: true } })).map(
      (u) => u.sigla,
    ),
  );
  const nuevas = UNIDADES_INIAF.filter((u) => !existentes.has(u.sigla));
  for (const u of nuevas) {
    await prisma.unidad.create({
      data: { nombre: u.nombre, sigla: u.sigla },
    });
  }

  // Paso 2: resolver el padre por sigla.
  const filas = await prisma.unidad.findMany({
    select: { id: true, sigla: true },
  });
  const idPorSigla = new Map(filas.map((f) => [f.sigla, f.id]));

  // Solo a las recien creadas.
  for (const u of nuevas) {
    await prisma.unidad.update({
      where: { sigla: u.sigla },
      data: { padreId: u.padre ? (idPorSigla.get(u.padre) ?? null) : null },
    });
  }

  // Su primera version (ver UnidadVersion): sin ella ningun pedido ni ingreso
  // podria apuntarles.
  await abrirVersiones(
    prisma,
    nuevas.map((u) => idPorSigla.get(u.sigla)!),
    'CARGA INICIAL (ORGANIGRAMA DEL SEED)',
    null,
  );

  console.log(
    `✅ Unidades del organigrama: ${nuevas.length} creadas, ${UNIDADES_INIAF.length - nuevas.length} ya existían (no se tocan).`,
  );
}

/**
 * Una cuenta de aprobador por cada unidad raíz del organigrama (2026-12-07,
 * pedido del usuario: toda unidad tiene que tener quien apruebe sus pedidos).
 * Son cuentas de PUESTO: nacen con nombre y cargo genéricos («APROBADOR UPGI»)
 * y sin CI, y el super_admin las completa al editarlas o con «Cambiar titular».
 * Almacén: el de `SEED_APROBADORES_ALMACEN` (abreviatura, default OFNAL); si no
 * existe todavía, no crea ninguna. Idempotente: no toca una cuenta que ya
 * existe ni crea un segundo aprobador en una unidad que ya tiene uno activo.
 */
const APROBADORES: { usuario: string; sigla: string; etiqueta: string }[] = [
  { usuario: 'aprob.coord', sigla: 'CO-DGE/', etiqueta: 'COORD' },
  { usuario: 'aprob.daf', sigla: 'DAF/', etiqueta: 'DAF' },
  { usuario: 'aprob.dge', sigla: 'INIAF/DGE/', etiqueta: 'DGE' },
  { usuario: 'aprob.dni', sigla: 'DNI/', etiqueta: 'DNI' },
  { usuario: 'aprob.dns', sigla: 'DNS/', etiqueta: 'DNS' },
  { usuario: 'aprob.ual', sigla: 'UAL/', etiqueta: 'UAL' },
  { usuario: 'aprob.uai', sigla: 'UAI/', etiqueta: 'UAI' },
  { usuario: 'aprob.uiid', sigla: 'UIID/', etiqueta: 'UIID' },
  { usuario: 'aprob.upgi', sigla: 'UPGI/', etiqueta: 'UPGI' },
  { usuario: 'aprob.ut', sigla: 'UT/', etiqueta: 'UT' },
  { usuario: 'aprob.sniaf', sigla: 'SNIAF/', etiqueta: 'SNIAF' },
];

async function sembrarAprobadores() {
  const abreviatura = process.env.SEED_APROBADORES_ALMACEN || 'OFNAL';
  const almacen = await prisma.almacen.findUnique({
    where: { abreviatura },
    select: { id: true },
  });
  if (!almacen) {
    console.log(
      `ℹ️  No existe el almacén «${abreviatura}»: no se crean los aprobadores (volvé a correr el seed después de crearlo).`,
    );
    return;
  }

  const config = await prisma.configuracionSistema.findUnique({
    where: { id: 1 },
    select: { claveInicial: true },
  });
  const password = await bcrypt.hash(config?.claveInicial ?? 'iniaf2026', 10);

  let creados = 0;
  for (const a of APROBADORES) {
    const unidad = await prisma.unidad.findUnique({
      where: { sigla: a.sigla },
      select: { id: true, activo: true, unidadAprobadoraId: true },
    });
    if (!unidad?.activo || unidad.unidadAprobadoraId !== null) continue;
    const yaHay = await prisma.usuario.findFirst({
      where: {
        OR: [
          { usuario: a.usuario },
          { rol: 'aprobador', activo: true, unidadId: unidad.id },
        ],
      },
      select: { id: true },
    });
    if (yaHay) continue;

    const nombre = `APROBADOR ${a.etiqueta}`;
    const persona = await prisma.persona.create({
      data: { nombre },
      select: { id: true },
    });
    const creado = await prisma.usuario.create({
      data: {
        nombre,
        cargo: nombre,
        usuario: a.usuario,
        password,
        conClaveInicial: true,
        rol: 'aprobador',
        unidadId: unidad.id,
        almacenId: almacen.id,
        personaId: persona.id,
      },
      select: { id: true, personaId: true },
    });
    await prisma.asignacionUsuario.create({
      data: {
        usuarioId: creado.id,
        personaId: creado.personaId,
        cargo: nombre,
        desde: new Date(),
      },
    });
    creados++;
  }

  console.log(
    `✅ Aprobadores de unidad: ${creados} creados, ${APROBADORES.length - creados} ya existían o no correspondían.`,
  );
}

/**
 * Fuentes de financiamiento del INIAF. Idempotente (upsert por nombre) y SIN
 * pisar nada: una fuente que ya existe queda como está, así no se reactiva una
 * que la institución dio de baja a propósito.
 */
async function sembrarFuentes() {
  for (const nombre of FUENTES_INIAF) {
    await prisma.fuenteFinanciamiento.upsert({
      where: { nombre },
      create: { nombre },
      update: {},
    });
  }

  console.log(
    `✅ ${FUENTES_INIAF.length} fuentes de financiamiento sembradas.`,
  );
}

async function main() {
  await sembrarSuperAdmin();
  await sembrarAdmin();
  await sembrarUnidades();
  await sembrarAprobadores();
  await sembrarFuentes();

  if (!existsSync(CSV_PATH)) {
    throw new Error(
      `No se encontro el archivo del Clasificador en:\n  ${CSV_PATH}\n\n` +
        `Exporta el Clasificador oficial (grupos 20000 y 30000) a CSV con columnas ` +
        `"codigo,denominacion" y guardalo en esa ruta. Hay una plantilla en ` +
        `prisma/data/clasificador.example.csv`,
    );
  }

  const filas = validar(parseCsv(readFileSync(CSV_PATH, 'utf8')));
  const codigos = new Set(filas.map((f) => f.codigo));

  // Deteccion de hojas: un codigo es hoja si ningun otro codigo lo tiene como padre.
  const tieneHijos = new Set<string>();
  for (const { codigo } of filas) {
    const padre = codigoPadre(codigo, nivelDe(codigo));
    if (padre) tieneHijos.add(padre);
  }

  // Advertir si algun padre referenciado no esta en el dataset (arbol incompleto).
  const padresFaltantes = new Set<string>();
  for (const { codigo } of filas) {
    const padre = codigoPadre(codigo, nivelDe(codigo));
    if (padre && !codigos.has(padre))
      padresFaltantes.add(`${codigo} -> falta padre ${padre}`);
  }
  if (padresFaltantes.size > 0) {
    console.warn(
      `⚠️  ${padresFaltantes.size} codigo(s) referencian un padre que no esta en el CSV ` +
        `(quedaran sin padreId):\n  - ${[...padresFaltantes].join('\n  - ')}`,
    );
  }

  // Paso 1: upsert de todas las partidas (sin padreId). Al actualizar no se
  // tocan ultimoCorrelativo ni activo (la numeracion y lo decidido en la UI).
  for (const { codigo, denominacion } of filas) {
    const nivel = nivelDe(codigo);
    const seleccionable = !tieneHijos.has(codigo);
    await prisma.partida.upsert({
      where: { codigo },
      create: {
        codigo,
        denominacion,
        nivel,
        seleccionable,
        activo:
          GRUPOS_ACTIVOS.includes(codigo[0]) &&
          !PARTIDAS_EXCLUIDAS.includes(codigo),
      },
      update: { denominacion, nivel, seleccionable },
    });
  }

  // Paso 2: enlazar padreId ahora que todas existen.
  let enlazadas = 0;
  for (const { codigo } of filas) {
    const padre = codigoPadre(codigo, nivelDe(codigo));
    if (!padre || !codigos.has(padre)) continue;
    const padreRow = await prisma.partida.findUnique({
      where: { codigo: padre },
      select: { id: true },
    });
    if (padreRow) {
      await prisma.partida.update({
        where: { codigo },
        data: { padreId: padreRow.id },
      });
      enlazadas++;
    }
  }

  const total = filas.length;
  const hojas = filas.filter((f) => !tieneHijos.has(f.codigo)).length;
  console.log('✅ Seed de Partidas completado:');
  console.log(`   - ${total} partidas cargadas/actualizadas`);
  console.log(`   - ${enlazadas} enlaces padre-hijo`);
  console.log(`   - ${hojas} nodos hoja (seleccionable = true)`);
  console.log(
    `   - nacen activos solo los grupos: ${GRUPOS_ACTIVOS.map((g) => `${g}0000`).join(' y ')}`,
  );
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error('❌ Error en el seed:', e instanceof Error ? e.message : e);
    await prisma.$disconnect();
    process.exit(1);
  });
