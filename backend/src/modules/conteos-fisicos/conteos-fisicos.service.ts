import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { bloquearSerie } from '../../common/correlativo/bloquear-serie';
import { exigirGestionAbierta } from '../../common/cierre/gestion-cerrada';
import { paginated } from '../../common/dto/paginated-result';
import {
  asignacionVigente,
  conFirmantes,
  FIRMA,
} from '../../common/firma/firma';
import { gestionDe } from '../../common/fechas/zona-horaria';
import { formatearNumero } from '../../common/formato/numero-documento';
import {
  almacenesPermitidos,
  filtroAlmacen,
} from '../../common/scope/almacenes-permitidos';
import type { Prisma } from '../../generated/prisma/client';
import {
  EstadoIngreso,
  Rol,
  TipoMovimiento,
} from '../../generated/prisma/enums';
import { PrismaService } from '../../prisma/prisma.service';
import { AuthenticatedUser } from '../auth/interfaces/jwt-payload.interface';
import { CreateConteoDto } from './dto/create-conteo.dto';
import { QueryConteosDto } from './dto/query-conteos.dto';
import { ReingresarSobranteDto } from './dto/reingresar-sobrante.dto';
import { ResolverFaltanteDto } from './dto/resolver-faltante.dto';

/** Manual de Administración de Almacenes 5.3: reposición en 48 horas. */
const HORAS_REPOSICION = 48;
const plazoReposicion = (fechaConteo: Date) =>
  new Date(fechaConteo.getTime() + HORAS_REPOSICION * 60 * 60 * 1000);

const itemSelect = {
  id: true,
  codigo: true,
  descripcion: true,
  unidadMedida: true,
} as const;

const listSelect = {
  id: true,
  numero: true,
  gestion: true,
  fecha: true,
  observacion: true,
  almacen: { select: { id: true, nombre: true, abreviatura: true } },
  registradoPorAsignacion: FIRMA,
  detalles: {
    select: { cantidadSistema: true, cantidadFisica: true },
  },
} as const;

/**
 * CONTEO FÍSICO de inventario (2026-12-15, ver docs/pendientes.md §0.2). Es
 * puramente DIAGNÓSTICO: compara, por ÍTEM, lo que dice el sistema contra lo
 * contado a mano, y no mueve stock ni Kardex por sí mismo. Las diferencias se
 * resuelven aparte (Manual 5.3): un faltante se REPONE en 48 h o se presentan
 * DESCARGOS (`resolverFaltante`; si corresponde, la Baja va por su módulo) y
 * un sobrante se reingresa (`reingresarSobrante` de este mismo service, que SÍ
 * crea un Ingreso real).
 */
@Injectable()
export class ConteosFisicosService {
  constructor(private readonly prisma: PrismaService) {}

  // ---------------------------------------------------------------------------
  // Scope (mismo patron que Ingresos/Bajas)
  // ---------------------------------------------------------------------------

  private async verificarScope(almacenId: number, user: AuthenticatedUser) {
    const permitidos = await almacenesPermitidos(this.prisma, user);
    if (permitidos !== null && !permitidos.includes(almacenId)) {
      throw new NotFoundException('No existe el almacén');
    }
  }

  private resolverAlmacen(
    almacenIdDto: number | undefined,
    user: AuthenticatedUser,
  ): number {
    if (user.rol === Rol.responsable_almacen) {
      if (user.almacenId == null) {
        throw new ForbiddenException('Tu usuario no tiene un almacén asignado');
      }
      return user.almacenId;
    }
    if (almacenIdDto == null) {
      throw new BadRequestException('Elegí el almacén del conteo');
    }
    return almacenIdDto;
  }

  // ---------------------------------------------------------------------------
  // Lectura
  // ---------------------------------------------------------------------------

  async findAll(query: QueryConteosDto, user: AuthenticatedUser) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    const scope = await almacenesPermitidos(this.prisma, user);
    const where: Prisma.ConteoFisicoWhereInput = {
      ...filtroAlmacen(scope, query.almacenId),
      ...(query.gestion ? { gestion: query.gestion } : {}),
    };

    const [data, total] = await Promise.all([
      this.prisma.conteoFisico.findMany({
        where,
        select: listSelect,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.conteoFisico.count({ where }),
    ]);

    const filas = data.map(({ detalles, ...c }) => ({
      ...c,
      itemsContados: detalles.length,
      diferencias: detalles.filter(
        (d) => Number(d.cantidadFisica) !== Number(d.cantidadSistema),
      ).length,
    }));
    return paginated(conFirmantes(filas), total, page, pageSize);
  }

  async findOne(id: number, user: AuthenticatedUser) {
    const conteo = await this.prisma.conteoFisico.findUnique({
      where: { id },
      select: {
        id: true,
        numero: true,
        gestion: true,
        fecha: true,
        observacion: true,
        createdAt: true,
        almacen: { select: { id: true, nombre: true, abreviatura: true } },
        registradoPorAsignacion: FIRMA,
        detalles: {
          select: {
            id: true,
            cantidadSistema: true,
            cantidadFisica: true,
            item: { select: itemSelect },
            resolucion: true,
            resolucionObservacion: true,
            resueltoEn: true,
            resueltoPorAsignacion: FIRMA,
          },
          orderBy: { id: 'asc' },
        },
        // Lo ya reingresado de cada sobrante: una fila por reingreso válido.
        ingresosReingreso: {
          where: { estado: EstadoIngreso.CONFIRMADO },
          select: {
            numero: true,
            gestion: true,
            detalles: { select: { itemId: true, cantidad: true } },
          },
        },
      },
    });
    if (!conteo) throw new NotFoundException('No existe el conteo');
    await this.verificarScope(conteo.almacen.id, user);

    const { ingresosReingreso, ...resto } = conteo;
    const reingresos = new Map<
      number,
      { cantidad: number; ingresos: string[] }
    >();
    for (const ingreso of ingresosReingreso) {
      for (const d of ingreso.detalles) {
        const r = reingresos.get(d.itemId) ?? { cantidad: 0, ingresos: [] };
        r.cantidad = Math.round((r.cantidad + Number(d.cantidad)) * 100) / 100;
        r.ingresos.push(
          formatearNumero(
            ingreso.numero,
            ingreso.gestion,
            conteo.almacen.abreviatura,
          ) ?? '—',
        );
        reingresos.set(d.itemId, r);
      }
    }
    return conFirmantes({
      ...resto,
      plazoReposicion: plazoReposicion(conteo.fecha),
      detalles: resto.detalles.map((d) => ({
        ...d,
        reingresado: reingresos.get(d.item.id) ?? null,
      })),
    });
  }

  // ---------------------------------------------------------------------------
  // Faltantes: reposición o descargo (Manual 5.3)
  // ---------------------------------------------------------------------------

  /**
   * Registra cómo se resolvió un FALTANTE: el encargado lo repuso (no mueve
   * stock: el sistema nunca dejó de contarlo) o presentó descargos (la Baja,
   * la Resolución o la denuncia van como referencia en la observación). Una
   * sola vez por fila; el plazo de 48 h se informa pero no bloquea: una
   * reposición tardía igual tiene que quedar registrada.
   */
  async resolverFaltante(
    conteoId: number,
    detalleId: number,
    dto: ResolverFaltanteDto,
    user: AuthenticatedUser,
  ) {
    const detalle = await this.prisma.conteoFisicoDetalle.findFirst({
      where: { id: detalleId, conteoId },
      select: {
        cantidadSistema: true,
        cantidadFisica: true,
        conteo: { select: { almacenId: true } },
      },
    });
    if (!detalle) throw new NotFoundException('No existe esa fila del conteo');
    await this.verificarScope(detalle.conteo.almacenId, user);
    if (Number(detalle.cantidadFisica) >= Number(detalle.cantidadSistema)) {
      throw new BadRequestException('Esa fila no tiene faltante');
    }

    await this.prisma.$transaction(async (tx) => {
      const firma = await asignacionVigente(tx, user.id);
      // Condicional a que siga pendiente: un doble clic no la pisa.
      const { count } = await tx.conteoFisicoDetalle.updateMany({
        where: { id: detalleId, resolucion: null },
        data: {
          resolucion: dto.resolucion,
          resolucionObservacion: dto.observacion.toUpperCase(),
          resueltoEn: new Date(),
          resueltoPorId: user.id,
          resueltoPorAsignacionId: firma,
        },
      });
      if (count === 0) {
        throw new ConflictException('Ese faltante ya estaba resuelto');
      }
    });

    return this.findOne(conteoId, user);
  }

  // ---------------------------------------------------------------------------
  // Registrar
  // ---------------------------------------------------------------------------

  async create(dto: CreateConteoDto, user: AuthenticatedUser) {
    const almacenId = this.resolverAlmacen(dto.almacenId, user);
    const almacen = await this.prisma.almacen.findUnique({
      where: { id: almacenId },
    });
    if (!almacen) throw new NotFoundException('No existe el almacén');

    const itemIds = dto.detalles.map((d) => d.itemId);
    if (new Set(itemIds).size !== itemIds.length) {
      throw new BadRequestException(
        'Un mismo ítem no puede ir en dos líneas del conteo',
      );
    }
    const items = await this.prisma.item.findMany({
      where: { id: { in: itemIds } },
      select: { id: true },
    });
    if (items.length !== itemIds.length) {
      throw new BadRequestException('Alguno de los ítems no existe');
    }

    const fecha = new Date();
    const gestion = gestionDe(fecha);
    const observacion = dto.observacion.trim().toUpperCase();

    const id = await this.prisma.$transaction(async (tx) => {
      // Un solo groupBy para todos los items a la vez: la foto del sistema es
      // del MISMO instante para toda la lista, no uno por uno.
      const agregados = await tx.ingresoDetalle.groupBy({
        by: ['itemId'],
        where: {
          itemId: { in: itemIds },
          ingreso: { almacenId, estado: EstadoIngreso.CONFIRMADO },
        },
        _sum: { saldoCantidad: true },
      });
      const sistemaPorItem = new Map(
        agregados.map((a) => [a.itemId, Number(a._sum.saldoCantidad ?? 0)]),
      );

      const firma = await asignacionVigente(tx, user.id);
      await bloquearSerie(tx, 'conteosFisicos', almacenId);
      const agg = await tx.conteoFisico.aggregate({
        _max: { numero: true },
        where: { almacenId, gestion },
      });

      const conteo = await tx.conteoFisico.create({
        data: {
          numero: (agg._max.numero ?? 0) + 1,
          gestion,
          almacenId,
          fecha,
          observacion,
          registradoPorId: user.id,
          registradoPorAsignacionId: firma,
          detalles: {
            create: dto.detalles.map((d) => ({
              itemId: d.itemId,
              cantidadSistema: sistemaPorItem.get(d.itemId) ?? 0,
              cantidadFisica: d.cantidadFisica,
            })),
          },
        },
        select: { id: true },
      });

      return conteo.id;
    });

    return this.findOne(id, user);
  }

  /**
   * Reingresa un SOBRANTE detectado en un conteo: a diferencia de crear el
   * conteo (que no toca nada), ESTO sí crea un Ingreso real —con número
   * normal, en la MISMA serie que cualquier otro— sin proveedor ni respaldos
   * (nadie puede certificar de dónde vino) y a precio SIEMPRE Bs 0,00 (lo
   * exige el manual, para no inventar un costo). Por eso no reusa
   * `IngresosService.create()` ni su `CreateIngresoDto`: esos exigen
   * respaldos que acá no existen — igual que `TraspasosService` y
   * `SaldosInicialesService`, escribe el Ingreso directo con Prisma.
   */
  async reingresarSobrante(
    conteoId: number,
    dto: ReingresarSobranteDto,
    user: AuthenticatedUser,
  ) {
    const conteo = await this.prisma.conteoFisico.findUnique({
      where: { id: conteoId },
      select: {
        id: true,
        numero: true,
        gestion: true,
        almacenId: true,
        detalles: { select: { itemId: true } },
      },
    });
    if (!conteo) throw new NotFoundException('No existe el conteo');
    await this.verificarScope(conteo.almacenId, user);
    if (!conteo.detalles.some((d) => d.itemId === dto.itemId)) {
      throw new BadRequestException('Ese ítem no está en este conteo');
    }

    const almacenId = conteo.almacenId;
    const fechaIngreso = new Date();
    const gestion = gestionDe(fechaIngreso);
    const refConteo = `CONTEO FÍSICO Nº ${conteo.numero}/${conteo.gestion}`;

    const id = await this.prisma.$transaction(async (tx) => {
      // Es un INGRESO real (mueve Kardex): respeta la gestión cerrada igual
      // que cualquier otro.
      await exigirGestionAbierta(tx, almacenId, [gestion]);
      await bloquearSerie(tx, 'ingresos', almacenId);
      const agg = await tx.ingreso.aggregate({
        _max: { numero: true },
        where: { almacenId, gestion },
      });
      const firma = await asignacionVigente(tx, user.id);

      const ingreso = await tx.ingreso.create({
        data: {
          estado: EstadoIngreso.CONFIRMADO,
          numero: (agg._max.numero ?? 0) + 1,
          gestion,
          fechaIngreso,
          almacenId,
          fuenteFinanciamientoId: dto.fuenteFinanciamientoId,
          observacion: `REINGRESO — SOBRANTE DETECTADO EN ${refConteo}`,
          registradoPorId: user.id,
          registradoPorAsignacionId: firma,
          conteoFisicoId: conteo.id,
        },
        select: { id: true, numero: true, gestion: true },
      });

      const lote = await tx.ingresoDetalle.create({
        data: {
          ingresoId: ingreso.id,
          itemId: dto.itemId,
          cantidad: dto.cantidad,
          precioUnitario: 0,
          saldoCantidad: dto.cantidad,
          observacion: 'REINGRESO',
        },
        select: { id: true },
      });

      await tx.movimientoKardex.create({
        data: {
          tipo: TipoMovimiento.ENTRADA,
          itemId: dto.itemId,
          almacenId,
          cantidad: dto.cantidad,
          precioUnitario: 0,
          ingresoId: ingreso.id,
          ingresoDetalleId: lote.id,
          fecha: fechaIngreso,
          motivo: `REINGRESO (${refConteo})`,
        },
      });

      return ingreso.id;
    });

    return this.prisma.ingreso.findUnique({
      where: { id },
      select: {
        id: true,
        numero: true,
        gestion: true,
        almacen: { select: { abreviatura: true } },
        detalles: { select: { item: { select: itemSelect }, cantidad: true } },
      },
    });
  }
}
