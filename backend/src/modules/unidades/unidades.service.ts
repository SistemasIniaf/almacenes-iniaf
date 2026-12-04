import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { paginated } from '../../common/dto/paginated-result';
import { buscarIdsPorTexto } from '../../common/search/busqueda-texto';
import { PrismaService } from '../../prisma/prisma.service';
import { Unidad } from '../../generated/prisma/client';
import { Rol } from '../../generated/prisma/enums';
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

@Injectable()
export class UnidadesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateUnidadDto) {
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

    return this.prisma.unidad.create({
      data: {
        nombre: dto.nombre,
        sigla: dto.sigla,
        grupo,
        activo: dto.activo ?? true,
        padreId: dto.padreId ?? null,
        unidadAprobadoraId: dto.unidadAprobadoraId ?? null,
      },
      include: INCLUDE_UNIDAD,
    });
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

  async update(id: number, dto: UpdateUnidadDto) {
    const existente = await this.prisma.unidad.findUnique({ where: { id } });
    if (!existente) {
      throw new NotFoundException(`No existe la unidad con id ${id}`);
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
    if (darDeBaja) await this.validarBajaSinDelegadas([id, ...descendientes]);

    return this.prisma.$transaction(async (tx) => {
      if (descendientes.length > 0) {
        await tx.unidad.updateMany({
          where: { id: { in: descendientes } },
          data: {
            ...(darDeBaja ? { activo: false } : {}),
            ...(cambiaGrupo ? { grupo: grupoHeredado } : {}),
          },
        });
      }
      return tx.unidad.update({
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
    });
  }

  /**
   * Baja logica (desactiva) en cascada: la unidad y todos sus descendientes.
   * No se borra para preservar la referencia de usuarios.
   */
  async remove(id: number) {
    const existente = await this.prisma.unidad.findUnique({
      where: { id },
      select: { id: true, activo: true },
    });
    if (!existente) {
      throw new NotFoundException(`No existe la unidad con id ${id}`);
    }

    if (existente.activo) {
      // Obtener todos los ids de descendientes para desactivar en cascada.
      const idsADesactivar = await this.obtenerDescendientes(id);
      idsADesactivar.push(id);
      await this.validarBajaSinDelegadas(idsADesactivar);

      await this.prisma.unidad.updateMany({
        where: { id: { in: idsADesactivar } },
        data: { activo: false },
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
   * No se da de baja una unidad en la que DELEGAN otras que siguen activas
   * (fuera de las que caen en la misma baja en cascada): sus pedidos quedarían
   * sin nadie que los apruebe.
   */
  private async validarBajaSinDelegadas(ids: number[]) {
    const huerfanas = await this.prisma.unidad.findMany({
      where: {
        activo: true,
        unidadAprobadoraId: { in: ids },
        id: { notIn: ids },
      },
      select: { nombre: true },
    });
    if (huerfanas.length > 0) {
      throw new ConflictException(
        `Aprueba los pedidos de ${huerfanas.map((h) => `«${h.nombre}»`).join(', ')}: cambiá primero quién aprueba esas unidades`,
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
