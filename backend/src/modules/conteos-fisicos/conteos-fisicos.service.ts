import {
  BadRequestException,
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
 * resuelven aparte: un faltante se da de baja (módulo `bajas`, ya existente,
 * sin cambios) y un sobrante se reingresa (`reingresarSobrante` de este mismo
 * service, que SÍ crea un Ingreso real).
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
          },
          orderBy: { id: 'asc' },
        },
      },
    });
    if (!conteo) throw new NotFoundException('No existe el conteo');
    await this.verificarScope(conteo.almacen.id, user);
    return conFirmantes(conteo);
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
