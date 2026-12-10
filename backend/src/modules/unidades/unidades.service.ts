import { ESTADOS_EN_CIRCUITO } from '../../common/stock/reserva';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { paginated } from '../../common/dto/paginated-result';
import {
  asignacionVigente,
  conFirmantes,
  FIRMA,
} from '../../common/firma/firma';
import { formatearNumero } from '../../common/formato/numero-documento';
import { buscarIdsPorTexto } from '../../common/search/busqueda-texto';
import {
  abrirVersiones,
  AutorCambio,
} from '../../common/unidad/version-unidad';
import { PrismaService } from '../../prisma/prisma.service';
import { Prisma, Unidad } from '../../generated/prisma/client';
import { EstadoEgreso, Rol } from '../../generated/prisma/enums';
import { AuthenticatedUser } from '../auth/interfaces/jwt-payload.interface';
import { diaDe, inicioDelDia } from '../../common/fechas/zona-horaria';
import { CreateUnidadDto } from './dto/create-unidad.dto';
import { QueryArbolUnidadesDto } from './dto/query-arbol-unidades.dto';
import { QueryUnidadesDto } from './dto/query-unidades.dto';
import { UpdateUnidadDto } from './dto/update-unidad.dto';

/** Lo que acompaña a una unidad en las respuestas de detalle. */
const INCLUDE_UNIDAD = {
  padre: true,
  unidadAprobadora: { select: { id: true, nombre: true, sigla: true } },
} as const;

/** Nodo del arbol jerarquico: la unidad mas sus hijos anidados. */
export type UnidadArbol = Unidad & { hijos: UnidadArbol[] };

/** Nodo del organigrama a una fecha: la unidad COMO ERA ese dia. */
export interface NodoOrganigrama {
  id: number;
  nombre: string;
  sigla: string;
  grupo: string | null;
  /** En quien delegaba la aprobacion ese dia (con su nombre de entonces). */
  unidadAprobadora: { id: number; nombre: string; sigla: string } | null;
  hijos: NodoOrganigrama[];
}

/** Pedidos que todavia no se cerraron: traban la baja de su unidad. */
const ESTADOS_ABIERTOS: EstadoEgreso[] = [
  EstadoEgreso.BORRADOR,
  EstadoEgreso.DEVUELTO,
  ...ESTADOS_EN_CIRCUITO,
];

/** Cuantos nombres se listan en un mensaje antes de resumir «y N más». */
const MAX_NOMBRES = 8;

function listar(nombres: string[]): string {
  const vistos = nombres.slice(0, MAX_NOMBRES).join(', ');
  const resto = nombres.length - MAX_NOMBRES;
  return resto > 0 ? `${vistos} y ${resto} más` : vistos;
}

@Injectable()
export class UnidadesService {
  constructor(private readonly prisma: PrismaService) {}

  /** La cuenta y la persona que hacen el cambio, para la historia. */
  private async autor(
    tx: Prisma.TransactionClient,
    user: AuthenticatedUser,
  ): Promise<AutorCambio> {
    return {
      usuarioId: user.id,
      asignacionId: await asignacionVigente(tx, user.id),
    };
  }

  async create(dto: CreateUnidadDto, user: AuthenticatedUser) {
    await this.validarUnicidad(dto.nombre, dto.sigla);
    if (dto.unidadAprobadoraId != null) {
      await this.validarDelegacion(null, dto.unidadAprobadoraId);
    }

    // El grupo lo elige la RAIZ; el hijo lo hereda del padre.
    let grupo: string;
    if (dto.padreId !== undefined && dto.padreId !== null) {
      const padre = await this.prisma.unidad.findUnique({
        where: { id: dto.padreId },
        select: { id: true, grupo: true },
      });
      if (!padre) {
        throw new BadRequestException(
          `No existe la unidad padre con id ${dto.padreId}`,
        );
      }
      grupo = padre.grupo ?? this.normalizarGrupo(dto.grupo);
    } else {
      grupo = this.normalizarGrupo(dto.grupo);
    }

    // La unidad nace con su primera version: sin ella, ningun pedido ni
    // ingreso podria apuntarle.
    return this.prisma.$transaction(async (tx) => {
      const creada = await tx.unidad.create({
        data: {
          nombre: dto.nombre,
          sigla: dto.sigla,
          grupo,
          activo: dto.activo ?? true,
          padreId: dto.padreId ?? null,
          unidadAprobadoraId: dto.unidadAprobadoraId ?? null,
        },
        select: { id: true },
      });
      await abrirVersiones(
        tx,
        [creada.id],
        dto.motivo || 'ALTA',
        await this.autor(tx, user),
      );
      return tx.unidad.findUniqueOrThrow({
        where: { id: creada.id },
        include: INCLUDE_UNIDAD,
      });
    });
  }

  /**
   * El organigrama COMO ERA al cierre de `fecha` (dia de Bolivia; sin fecha,
   * ahora): las versiones vigentes en ese instante, ACTIVAS, armadas en arbol
   * por el padre que tenian entonces. Aparecen las que ese dia existian aunque
   * hoy esten dadas de baja, y no las creadas despues. No guarda nada: sale de
   * `UnidadVersion`.
   */
  /**
   * Los DIAS en que cambio el organigrama, del mas reciente al primero: cuantas
   * unidades se tocaron y con que motivos. El organigrama no cambia solo al
   * cierre de gestion (un MOF nuevo puede regir desde marzo), asi que la
   * pantalla ofrece estas fechas para ver «antes» y «despues» de cada cambio.
   * La carga inicial (migracion y seed, sin autor) no es un cambio.
   */
  async cambiosOrganigrama() {
    const versiones = await this.prisma.unidadVersion.findMany({
      where: { registradoPorId: { not: null } },
      select: { unidadId: true, desde: true, motivo: true },
      orderBy: [{ desde: 'desc' }, { id: 'desc' }],
    });
    const porDia = new Map<
      string,
      { dia: string; unidades: Set<number>; motivos: Set<string> }
    >();
    for (const v of versiones) {
      const dia = diaDe(v.desde);
      const grupo = porDia.get(dia) ?? {
        dia,
        unidades: new Set<number>(),
        motivos: new Set<string>(),
      };
      grupo.unidades.add(v.unidadId);
      if (v.motivo) grupo.motivos.add(v.motivo);
      porDia.set(dia, grupo);
    }
    return [...porDia.values()].map((g) => ({
      dia: g.dia,
      unidades: g.unidades.size,
      motivos: [...g.motivos],
    }));
  }

  async organigrama(fecha?: string) {
    const ahora = new Date();
    const finDelDia = fecha
      ? new Date(inicioDelDia(fecha, 1).getTime() - 1)
      : ahora;
    const instante = finDelDia > ahora ? ahora : finDelDia;

    const versiones = await this.prisma.unidadVersion.findMany({
      where: {
        desde: { lte: instante },
        OR: [{ hasta: null }, { hasta: { gt: instante } }],
      },
      orderBy: { nombre: 'asc' },
      select: {
        unidadId: true,
        nombre: true,
        sigla: true,
        grupo: true,
        activo: true,
        padreId: true,
        unidadAprobadoraId: true,
      },
    });
    const porUnidad = new Map(versiones.map((v) => [v.unidadId, v]));

    const nodos = new Map<number, NodoOrganigrama>();
    for (const v of versiones) {
      if (!v.activo) continue;
      const aprobadora =
        v.unidadAprobadoraId != null
          ? porUnidad.get(v.unidadAprobadoraId)
          : undefined;
      nodos.set(v.unidadId, {
        id: v.unidadId,
        nombre: v.nombre,
        sigla: v.sigla,
        grupo: v.grupo,
        unidadAprobadora: aprobadora
          ? {
              id: aprobadora.unidadId,
              nombre: aprobadora.nombre,
              sigla: aprobadora.sigla,
            }
          : null,
        hijos: [],
      });
    }

    const raices: NodoOrganigrama[] = [];
    for (const v of versiones) {
      const nodo = nodos.get(v.unidadId);
      if (!nodo) continue;
      const padre = v.padreId != null ? nodos.get(v.padreId) : undefined;
      // Un padre inactivo ese dia no deberia existir (la baja cascadea); si
      // pasara, la unidad sale como raiz antes que desaparecer.
      if (padre) padre.hijos.push(nodo);
      else raices.push(nodo);
    }

    return { instante, unidades: raices };
  }

  /**
   * Historia de una unidad: sus versiones, de la mas reciente a la primera.
   * Cada una dice como era la unidad en ese periodo, por que cambio y quien lo
   * hizo. El padre y la unidad aprobadora se nombran COMO ERAN en ese momento
   * (su version vigente al `desde`), no con el nombre de hoy.
   */
  async versiones(id: number) {
    await this.findOne(id);
    const versiones = await this.prisma.unidadVersion.findMany({
      where: { unidadId: id },
      orderBy: [{ desde: 'desc' }, { id: 'desc' }],
      select: {
        id: true,
        nombre: true,
        sigla: true,
        grupo: true,
        activo: true,
        padreId: true,
        unidadAprobadoraId: true,
        desde: true,
        hasta: true,
        motivo: true,
        registradoPorAsignacion: FIRMA,
      },
    });

    const referidas = [
      ...new Set(
        versiones.flatMap((v) =>
          [v.padreId, v.unidadAprobadoraId].filter(
            (x): x is number => x != null,
          ),
        ),
      ),
    ];
    const deReferidas = await this.prisma.unidadVersion.findMany({
      where: { unidadId: { in: referidas } },
      select: {
        unidadId: true,
        nombre: true,
        sigla: true,
        desde: true,
        hasta: true,
      },
      orderBy: { desde: 'asc' },
    });
    /** Como se llamaba `unidadId` en el instante `t`. */
    const comoEra = (unidadId: number | null, t: Date) => {
      if (unidadId == null) return null;
      const candidatas = deReferidas.filter((r) => r.unidadId === unidadId);
      const vigente =
        candidatas.find(
          (r) => r.desde <= t && (r.hasta == null || r.hasta > t),
        ) ??
        // Una referencia anterior a la primera version conocida (la carga
        // inicial se fecha con la creacion): se nombra con la primera.
        candidatas[0];
      return vigente
        ? { id: unidadId, nombre: vigente.nombre, sigla: vigente.sigla }
        : { id: unidadId, nombre: '(desconocida)', sigla: '' };
    };

    return conFirmantes(
      versiones.map(({ padreId, unidadAprobadoraId, ...v }) => ({
        ...v,
        padre: comoEra(padreId, v.desde),
        unidadAprobadora: comoEra(unidadAprobadoraId, v.desde),
      })),
    );
  }

  /** Grupos existentes (distinct), para el selector al crear una unidad raiz. */
  async grupos(): Promise<string[]> {
    const filas = await this.prisma.unidad.findMany({
      where: { grupo: { not: null } },
      distinct: ['grupo'],
      select: { grupo: true },
      orderBy: { grupo: 'asc' },
    });
    return filas
      .map((f) => f.grupo)
      .filter((g): g is string => g != null && g !== '');
  }

  async findAll(query: QueryUnidadesDto) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;

    // Busqueda sin acentos: se resuelve en SQL crudo y vuelve como lista de ids.
    const idsBusqueda = query.q
      ? await buscarIdsPorTexto(
          this.prisma,
          'unidades',
          ['nombre', 'sigla'],
          query.q,
        )
      : null;

    const where = {
      ...(query.activo !== undefined ? { activo: query.activo } : {}),
      ...(idsBusqueda ? { id: { in: idsBusqueda } } : {}),
    };

    const [data, total] = await Promise.all([
      this.prisma.unidad.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: INCLUDE_UNIDAD,
      }),
      this.prisma.unidad.count({ where }),
    ]);

    return paginated(data, total, page, pageSize);
  }

  /**
   * Arbol jerarquico completo (nodos raiz con sus hijos anidados).
   * Como la institucion tiene decenas de unidades (no miles), se arma en memoria.
   */
  async arbol(query: QueryArbolUnidadesDto): Promise<UnidadArbol[]> {
    const todas = await this.prisma.unidad.findMany({
      orderBy: [{ nombre: 'asc' }],
    });

    const porId = new Map<number, UnidadArbol>();
    for (const u of todas) {
      porId.set(u.id, { ...u, hijos: [] });
    }

    const raices: UnidadArbol[] = [];
    for (const u of todas) {
      const nodo = porId.get(u.id)!;
      if (u.padreId != null && porId.has(u.padreId)) {
        porId.get(u.padreId)!.hijos.push(nodo);
      } else {
        raices.push(nodo);
      }
    }

    if (query.soloActivas) {
      return this.podarInactivas(raices);
    }
    return raices;
  }

  async findOne(id: number) {
    const unidad = await this.prisma.unidad.findUnique({
      where: { id },
      include: INCLUDE_UNIDAD,
    });
    if (!unidad) {
      throw new NotFoundException(`No existe la unidad con id ${id}`);
    }
    return unidad;
  }

  async update(id: number, dto: UpdateUnidadDto, user: AuthenticatedUser) {
    const existente = await this.prisma.unidad.findUnique({ where: { id } });
    if (!existente) {
      throw new NotFoundException(`No existe la unidad con id ${id}`);
    }

    // Los cambios de ORGANIGRAMA llevan motivo: quedan en la historia de la
    // unidad y es lo que un auditor va a preguntar («¿por que se llama asi
    // desde marzo?»). Cambiar la delegacion o reactivar no lo exigen.
    const cambiosDeOrganigrama = [
      dto.nombre !== undefined && dto.nombre !== existente.nombre && 'nombre',
      dto.sigla !== undefined && dto.sigla !== existente.sigla && 'sigla',
      dto.padreId !== undefined &&
        dto.padreId !== existente.padreId &&
        'unidad superior',
      dto.activo === false && existente.activo && 'baja',
    ].filter(Boolean);
    if (cambiosDeOrganigrama.length > 0 && !dto.motivo) {
      throw new BadRequestException(
        `Indicá el motivo del cambio (${cambiosDeOrganigrama.join(', ')}), ej. «MOF 2027, RA Nº …»: queda en la historia de la unidad`,
      );
    }

    const nombre =
      dto.nombre !== undefined && dto.nombre !== existente.nombre
        ? dto.nombre
        : undefined;
    const sigla =
      dto.sigla !== undefined && dto.sigla !== existente.sigla
        ? dto.sigla
        : undefined;
    await this.validarUnicidad(nombre, sigla, id);

    // Si cambia de padre, hereda el grupo del nuevo (con todo su subarbol): la
    // regla es que el subarbol entero comparte grupo, y antes una unidad
    // movida de MOF a OTROS seguia figurando en MOF (2026-11-18).
    let grupoHeredado: string | null = null;

    // Reactivar bajo un padre inactivo dejaria una unidad activa colgando de
    // una rama dada de baja.
    if (dto.activo === true && !existente.activo) {
      const padreFinal =
        dto.padreId !== undefined ? dto.padreId : existente.padreId;
      if (padreFinal != null) {
        const padre = await this.prisma.unidad.findUnique({
          where: { id: padreFinal },
          select: { activo: true, nombre: true },
        });
        if (padre && !padre.activo) {
          throw new BadRequestException(
            `Reactivá primero la unidad superior («${padre.nombre}»)`,
          );
        }
      }
    }

    if (
      dto.unidadAprobadoraId !== undefined &&
      dto.unidadAprobadoraId !== existente.unidadAprobadoraId &&
      dto.unidadAprobadoraId !== null
    ) {
      await this.validarDelegacion(id, dto.unidadAprobadoraId);
    }

    // Reactivar una unidad que delega en otra dada de baja dejaria sus pedidos
    // sin nadie que los apruebe.
    if (dto.activo === true && !existente.activo) {
      const delegaEn =
        dto.unidadAprobadoraId !== undefined
          ? dto.unidadAprobadoraId
          : existente.unidadAprobadoraId;
      if (delegaEn != null) {
        const destino = await this.prisma.unidad.findUnique({
          where: { id: delegaEn },
          select: { activo: true, nombre: true },
        });
        if (destino && !destino.activo) {
          throw new BadRequestException(
            `Sus pedidos los aprueba «${destino.nombre}», que está dada de baja: cambiá quién aprueba antes de reactivarla`,
          );
        }
      }
    }

    // Validar cambio de padre.
    if (dto.padreId !== undefined) {
      // null = mover a raiz.
      if (dto.padreId !== null) {
        // Verificar que el padre existe.
        const padre = await this.prisma.unidad.findUnique({
          where: { id: dto.padreId },
          select: { id: true, grupo: true },
        });
        if (!padre) {
          throw new BadRequestException(
            `No existe la unidad padre con id ${dto.padreId}`,
          );
        }
        grupoHeredado = padre.grupo;

        // Prevenir ciclos: no puedo ser mi propio ancestro.
        if (dto.padreId === id) {
          throw new BadRequestException(
            'Una unidad no puede ser su propio padre',
          );
        }

        // Verificar que el nuevo padre no sea un descendiente mio.
        const esDescendiente = await this.esDescendiente(dto.padreId, id);
        if (esDescendiente) {
          throw new BadRequestException(
            'No se puede mover una unidad a uno de sus propios descendientes (se crearia un ciclo)',
          );
        }
      }
    }

    // La baja por el checkbox del formulario hace lo MISMO que el boton: baja
    // en cascada. Antes desactivaba solo el nodo y dejaba hijas activas bajo
    // un padre inactivo.
    const darDeBaja = dto.activo === false && existente.activo;
    const cambiaGrupo =
      grupoHeredado != null && grupoHeredado !== existente.grupo;
    const descendientes =
      darDeBaja || cambiaGrupo ? await this.obtenerDescendientes(id) : [];
    if (darDeBaja) await this.validarBajaVacia([id, ...descendientes]);

    return this.prisma.$transaction(async (tx) => {
      const autor = await this.autor(tx, user);
      if (descendientes.length > 0) {
        await tx.unidad.updateMany({
          where: { id: { in: descendientes } },
          data: {
            ...(darDeBaja ? { activo: false } : {}),
            ...(cambiaGrupo ? { grupo: grupoHeredado } : {}),
          },
        });
      }
      const actualizada = await tx.unidad.update({
        where: { id },
        data: {
          ...(dto.nombre !== undefined ? { nombre: dto.nombre } : {}),
          ...(dto.sigla !== undefined ? { sigla: dto.sigla } : {}),
          ...(dto.activo !== undefined ? { activo: dto.activo } : {}),
          ...(dto.padreId !== undefined ? { padreId: dto.padreId } : {}),
          ...(dto.unidadAprobadoraId !== undefined
            ? { unidadAprobadoraId: dto.unidadAprobadoraId }
            : {}),
          ...(cambiaGrupo ? { grupo: grupoHeredado } : {}),
        },
        include: INCLUDE_UNIDAD,
      });

      // La historia: una version nueva de la unidad (si algo cambio de verdad)
      // y de cada descendiente que arrastro la baja o el grupo.
      const motivo = dto.motivo || null;
      await abrirVersiones(tx, [id], motivo, autor);
      if (descendientes.length > 0) {
        const porQue = darDeBaja
          ? `BAJA DE LA UNIDAD SUPERIOR «${existente.nombre}»`
          : `CAMBIO DE GRUPO AL MOVER «${existente.nombre}»`;
        await abrirVersiones(
          tx,
          descendientes,
          motivo ? `${porQue}: ${motivo}` : porQue,
          autor,
        );
      }
      return actualizada;
    });
  }

  /**
   * Baja logica (desactiva) en cascada: la unidad y todos sus descendientes.
   * No se borra: la siguen nombrando sus pedidos, ingresos y su historia.
   */
  async remove(id: number, motivo: string, user: AuthenticatedUser) {
    const existente = await this.prisma.unidad.findUnique({
      where: { id },
      select: { id: true, activo: true, nombre: true },
    });
    if (!existente) {
      throw new NotFoundException(`No existe la unidad con id ${id}`);
    }

    if (existente.activo) {
      // Obtener todos los ids de descendientes para desactivar en cascada.
      const descendientes = await this.obtenerDescendientes(id);
      await this.validarBajaVacia([id, ...descendientes]);

      await this.prisma.$transaction(async (tx) => {
        const autor = await this.autor(tx, user);
        await tx.unidad.updateMany({
          where: { id: { in: [id, ...descendientes] } },
          data: { activo: false },
        });
        await abrirVersiones(tx, [id], motivo, autor);
        await abrirVersiones(
          tx,
          descendientes,
          `BAJA DE LA UNIDAD SUPERIOR «${existente.nombre}»: ${motivo}`,
          autor,
        );
      });
    }

    return this.findOne(id);
  }

  /**
   * Delegar la aprobación (2026-12-04, ver common/scope/unidad-aprobadora):
   * - no en sí misma;
   * - en una unidad ACTIVA que apruebe sus propios pedidos (sin cadenas: si la
   *   destino delegara a su vez, el pedido saltaría dos unidades);
   * - una unidad en la que otras ya delegan no puede delegar (mismo motivo);
   * - una unidad con aprobador activo no puede delegar: habría dos personas
   *   para el mismo pedido. Primero se da de baja o se mueve al aprobador.
   * `id` es null al crear (la unidad todavía no existe).
   */
  private async validarDelegacion(id: number | null, aprobadoraId: number) {
    if (aprobadoraId === id) {
      throw new BadRequestException(
        'Una unidad no puede delegar la aprobación en sí misma',
      );
    }
    const destino = await this.prisma.unidad.findUnique({
      where: { id: aprobadoraId },
      select: {
        activo: true,
        nombre: true,
        unidadAprobadora: { select: { nombre: true } },
      },
    });
    if (!destino) {
      throw new BadRequestException(
        `No existe la unidad aprobadora con id ${aprobadoraId}`,
      );
    }
    if (!destino.activo) {
      throw new BadRequestException(`«${destino.nombre}» está dada de baja`);
    }
    if (destino.unidadAprobadora) {
      throw new BadRequestException(
        `«${destino.nombre}» también delega sus pedidos (en «${destino.unidadAprobadora.nombre}»): elegí directamente esa unidad`,
      );
    }
    if (id == null) return;

    const delegadas = await this.prisma.unidad.findMany({
      where: { unidadAprobadoraId: id },
      select: { nombre: true },
    });
    if (delegadas.length > 0) {
      throw new BadRequestException(
        `Esta unidad aprueba los pedidos de ${delegadas.map((d) => `«${d.nombre}»`).join(', ')}: no puede delegar los suyos`,
      );
    }
    const aprobador = await this.prisma.usuario.findFirst({
      where: { rol: Rol.aprobador, activo: true, unidadId: id },
      select: { usuario: true },
    });
    if (aprobador) {
      throw new ConflictException(
        `La unidad tiene un aprobador activo («${aprobador.usuario}»): dalo de baja o cambiale la unidad antes de delegar la aprobación`,
      );
    }
  }

  /**
   * Una unidad se da de baja VACIA (2026-12-10, mismo criterio que el cierre
   * de almacenes): si no, quedan cosas colgadas de una unidad que ya no
   * existe. `ids` son la unidad y sus descendientes, que caen en la misma baja.
   * Se responde con TODO lo que falta resolver de una vez:
   *
   * - Pedidos sin cerrar de esas unidades (incluidos los sin enviar): esperan a
   *   un aprobador de una unidad dada de baja. Se entregan, se devuelven y
   *   desisten, o se descartan.
   * - Usuarios activos con esa unidad: hay que pasarlos a su unidad nueva (o
   *   darlos de baja). Es lo que en una reestructuracion se olvida.
   * - Unidades que DELEGAN su aprobacion en ellas (fuera de la cascada): sus
   *   pedidos quedarian sin nadie que los apruebe.
   *
   * Verificacion previa, no transaccional: solo el super_admin da de baja
   * unidades, igual que almacenes.
   */
  private async validarBajaVacia(ids: number[]) {
    const [pedidos, usuarios, delegadas] = await Promise.all([
      this.prisma.egreso.findMany({
        where: { unidadId: { in: ids }, estado: { in: ESTADOS_ABIERTOS } },
        select: {
          numero: true,
          gestion: true,
          almacen: { select: { abreviatura: true } },
          solicitante: { select: { usuario: true } },
        },
        orderBy: { id: 'asc' },
      }),
      this.prisma.usuario.findMany({
        where: { unidadId: { in: ids }, activo: true },
        select: { usuario: true },
        orderBy: { usuario: 'asc' },
      }),
      this.prisma.unidad.findMany({
        where: {
          activo: true,
          unidadAprobadoraId: { in: ids },
          id: { notIn: ids },
        },
        select: { nombre: true },
      }),
    ]);

    const pendientes: string[] = [];
    if (pedidos.length > 0) {
      const nombres = pedidos.map(
        (p) =>
          formatearNumero(p.numero, p.gestion, p.almacen.abreviatura) ??
          `sin enviar de ${p.solicitante.usuario}`,
      );
      pendientes.push(
        `${pedidos.length} ${pedidos.length === 1 ? 'pedido sin cerrar' : 'pedidos sin cerrar'} (${listar(nombres)}): entregar, devolver y desistir, o descartar`,
      );
    }
    if (usuarios.length > 0) {
      pendientes.push(
        `${usuarios.length} ${usuarios.length === 1 ? 'usuario activo' : 'usuarios activos'} (${listar(usuarios.map((u) => u.usuario))}): pasarlos a su unidad nueva o darlos de baja`,
      );
    }
    if (delegadas.length > 0) {
      pendientes.push(
        `aprueba los pedidos de ${listar(delegadas.map((d) => `«${d.nombre}»`))}: cambiá primero quién aprueba esas unidades`,
      );
    }
    if (pendientes.length > 0) {
      const alcance =
        ids.length > 1 ? ' (contando sus unidades dependientes)' : '';
      throw new ConflictException(
        `No se puede dar de baja la unidad todavía${alcance}. Falta resolver: ${pendientes.join('; ')}.`,
      );
    }
  }

  /** Normaliza el grupo a MAYUSCULAS y exige que venga (para unidades raiz). */
  private normalizarGrupo(grupo?: string): string {
    const limpio = grupo?.trim().toUpperCase();
    if (!limpio) {
      throw new BadRequestException(
        'El grupo es requerido para una unidad de primer nivel',
      );
    }
    return limpio;
  }

  /** Valida unicidad de nombre y sigla (excluyendo el propio id en updates). */
  private async validarUnicidad(
    nombre?: string,
    sigla?: string,
    excluirId?: number,
  ) {
    const excluir = excluirId ? { id: { not: excluirId } } : {};

    if (nombre !== undefined) {
      const existe = await this.prisma.unidad.findFirst({
        where: { nombre, ...excluir },
        select: { id: true },
      });
      if (existe) {
        throw new ConflictException(
          `Ya existe una unidad con el nombre "${nombre}"`,
        );
      }
    }

    if (sigla !== undefined) {
      const existe = await this.prisma.unidad.findFirst({
        where: { sigla, ...excluir },
        select: { id: true },
      });
      if (existe) {
        throw new ConflictException(
          `Ya existe una unidad con la sigla "${sigla}"`,
        );
      }
    }
  }

  /**
   * Verifica si `posibleDescendienteId` es descendiente de `ancestroId`.
   * Se usa para prevenir ciclos al cambiar padre.
   */
  private async esDescendiente(
    posibleDescendienteId: number,
    ancestroId: number,
  ): Promise<boolean> {
    const unidad = await this.prisma.unidad.findUnique({
      where: { id: posibleDescendienteId },
      select: { padreId: true },
    });
    if (!unidad || unidad.padreId === null) {
      return false;
    }
    if (unidad.padreId === ancestroId) {
      return true;
    }
    return this.esDescendiente(unidad.padreId, ancestroId);
  }

  /**
   * Obtiene los ids de todos los descendientes (hijos, nietos, etc.) de una unidad.
   * Se usa para la desactivacion en cascada.
   */
  private async obtenerDescendientes(unidadId: number): Promise<number[]> {
    const hijos = await this.prisma.unidad.findMany({
      where: { padreId: unidadId },
      select: { id: true },
    });

    const ids: number[] = [];
    for (const hijo of hijos) {
      ids.push(hijo.id);
      const descendientesHijo = await this.obtenerDescendientes(hijo.id);
      ids.push(...descendientesHijo);
    }
    return ids;
  }

  /**
   * Poda las ramas que no contienen ninguna unidad activa. Un nodo se conserva
   * si esta activo o si alguno de sus descendientes lo esta (ancestros de activos).
   */
  private podarInactivas(nodos: UnidadArbol[]): UnidadArbol[] {
    const resultado: UnidadArbol[] = [];
    for (const nodo of nodos) {
      const hijos = this.podarInactivas(nodo.hijos);
      if (nodo.activo || hijos.length > 0) {
        resultado.push({ ...nodo, hijos });
      }
    }
    return resultado;
  }
}
