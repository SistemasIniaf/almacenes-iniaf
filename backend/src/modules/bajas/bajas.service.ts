import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { ETIQUETA_CAUSAL_BAJA } from '../../common/bajas/etiqueta-causal';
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
import { disponibleDe, reservadoPorLote } from '../../common/stock/reserva';
import type { Prisma } from '../../generated/prisma/client';
import {
  EstadoIngreso,
  Rol,
  TipoMovimiento,
} from '../../generated/prisma/enums';
import { PrismaService } from '../../prisma/prisma.service';
import { AuthenticatedUser } from '../auth/interfaces/jwt-payload.interface';
import { CreateBajaDto } from './dto/create-baja.dto';
import { QueryBajasDto } from './dto/query-bajas.dto';

/** El lote tal como lo necesita el selector y la ficha de la baja. */
const loteSelect = {
  id: true,
  cantidad: true,
  precioUnitario: true,
  saldoCantidad: true,
  observacion: true,
  item: {
    select: {
      id: true,
      codigo: true,
      descripcion: true,
      unidadMedida: true,
      partida: { select: { id: true, codigo: true } },
    },
  },
  ingreso: {
    select: {
      id: true,
      numero: true,
      gestion: true,
      fechaIngreso: true,
      almacen: { select: { abreviatura: true } },
      fuenteFinanciamiento: { select: { id: true, nombre: true } },
      proveedor: { select: { id: true, nombre: true } },
      traspaso: {
        select: {
          id: true,
          numero: true,
          gestion: true,
          almacenOrigen: { select: { abreviatura: true } },
        },
      },
    },
  },
} as const;

const listSelect = {
  id: true,
  numero: true,
  gestion: true,
  fecha: true,
  causal: true,
  respaldo: true,
  motivo: true,
  almacen: { select: { id: true, nombre: true, abreviatura: true } },
  registradoPorAsignacion: FIRMA,
  detalles: {
    select: {
      cantidad: true,
      ingresoDetalle: { select: { precioUnitario: true } },
    },
  },
} as const;

/**
 * BAJA DE BIENES (2026-12-14, ver docs/pendientes.md §0.1): reduce el saldo de
 * un lote por una causal del Manual de Administracion de Almacenes (Capitulo
 * VI) cuando el bien NO sale por un Egreso ni un Traspaso. El tramite
 * administrativo (Resolucion, acta de comision, denuncia...) se resuelve FUERA
 * del sistema — aca solo se referencia (`respaldo`) y queda la salida en el
 * Kardex. Calcada de `TraspasosService`, salvo que no crea un lote nuevo en
 * ningun lado: solo descuenta.
 */
@Injectable()
export class BajasService {
  constructor(private readonly prisma: PrismaService) {}

  // ---------------------------------------------------------------------------
  // Scope (mismo patron que Ingresos: responsable_almacen opera SU almacen)
  // ---------------------------------------------------------------------------

  private async verificarScope(almacenId: number, user: AuthenticatedUser) {
    const permitidos = await almacenesPermitidos(this.prisma, user);
    if (permitidos !== null && !permitidos.includes(almacenId)) {
      throw new NotFoundException('No existe el almacén');
    }
  }

  /** Resuelve el almacen segun el rol de quien registra, igual que Ingresos. */
  private resolverAlmacen(
    almacenIdDto: number | undefined,
    user: AuthenticatedUser,
  ): number {
    if (user.rol === Rol.responsable_almacen) {
      if (user.almacenId == null) {
        throw new ForbiddenException('Tu usuario no tiene un almacén asignado');
      }
      return user.almacenId; // ignora lo que venga en el DTO
    }
    if (almacenIdDto == null) {
      throw new BadRequestException('Elegí el almacén de la baja');
    }
    return almacenIdDto;
  }

  // ---------------------------------------------------------------------------
  // Lectura
  // ---------------------------------------------------------------------------

  async findAll(query: QueryBajasDto, user: AuthenticatedUser) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    const scope = await almacenesPermitidos(this.prisma, user);
    const where: Prisma.BajaWhereInput = {
      ...filtroAlmacen(scope, query.almacenId),
      ...(query.gestion ? { gestion: query.gestion } : {}),
      ...(query.causal ? { causal: query.causal } : {}),
    };

    const [data, total] = await Promise.all([
      this.prisma.baja.findMany({
        where,
        select: listSelect,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.baja.count({ where }),
    ]);

    const filas = data.map(({ detalles, ...b }) => ({
      ...b,
      lineas: detalles.length,
      total: detalles.reduce(
        (s, d) =>
          s + Number(d.cantidad) * Number(d.ingresoDetalle.precioUnitario),
        0,
      ),
    }));
    return paginated(conFirmantes(filas), total, page, pageSize);
  }

  async findOne(id: number, user: AuthenticatedUser) {
    const baja = await this.prisma.baja.findUnique({
      where: { id },
      select: {
        id: true,
        numero: true,
        gestion: true,
        fecha: true,
        causal: true,
        respaldo: true,
        motivo: true,
        createdAt: true,
        almacen: { select: { id: true, nombre: true, abreviatura: true } },
        registradoPorAsignacion: FIRMA,
        detalles: {
          select: {
            id: true,
            cantidad: true,
            ingresoDetalle: { select: loteSelect },
          },
          orderBy: { id: 'asc' },
        },
      },
    });
    if (!baja) throw new NotFoundException('No existe la baja');
    await this.verificarScope(baja.almacen.id, user);
    return conFirmantes(baja);
  }

  /**
   * Lotes con saldo del almacen, con lo reservado por pedidos y el disponible.
   * Igual que un Traspaso: una baja nunca toca material que un pedido en curso
   * ya tiene comprometido, aunque sea por un motivo distinto (acá es para no
   * dejar sin stock a un pedido ya aprobado, no por cuidar el destino).
   */
  async lotesDisponibles(almacenId: number, user: AuthenticatedUser) {
    await this.verificarScope(almacenId, user);
    const lotes = await this.prisma.ingresoDetalle.findMany({
      where: {
        saldoCantidad: { gt: 0 },
        ingreso: { almacenId, estado: EstadoIngreso.CONFIRMADO },
      },
      select: loteSelect,
      orderBy: [
        { item: { partida: { codigo: 'asc' } } },
        { item: { descripcion: 'asc' } },
        { ingreso: { fechaIngreso: 'asc' } },
        { id: 'asc' },
      ],
    });
    const reservado = await reservadoPorLote(
      this.prisma,
      lotes.map((l) => l.id),
    );
    return lotes.map((l) => {
      const enReserva = reservado.get(l.id) ?? 0;
      return {
        ...l,
        reservado: enReserva,
        disponible: disponibleDe(l.saldoCantidad, enReserva),
      };
    });
  }

  // ---------------------------------------------------------------------------
  // Registrar
  // ---------------------------------------------------------------------------

  async create(dto: CreateBajaDto, user: AuthenticatedUser) {
    const almacenId = this.resolverAlmacen(dto.almacenId, user);
    const almacen = await this.prisma.almacen.findUnique({
      where: { id: almacenId },
    });
    if (!almacen) throw new NotFoundException('No existe el almacén');

    const ids = dto.detalles.map((d) => d.ingresoDetalleId);
    if (new Set(ids).size !== ids.length) {
      throw new BadRequestException(
        'Un mismo lote no puede ir en dos líneas de la baja',
      );
    }

    const fecha = new Date();
    const gestion = gestionDe(fecha);
    const respaldo = dto.respaldo.trim().toUpperCase();
    const motivo = dto.motivo.trim().toUpperCase();

    const id = await this.prisma.$transaction(async (tx) => {
      // Si la gestion en curso ya se cerro (cierre anticipado), el almacen no
      // registra nada hasta el 1/1 — misma regla que ingresos/egresos/traspasos.
      await exigirGestionAbierta(tx, almacenId, [gestion]);
      // Mismo bloqueo y mismo orden que traspasos/egresos (`bloquearLotes`):
      // dos operaciones sobre el mismo lote no se pisan.
      await tx.$queryRawUnsafe(
        `SELECT id FROM ingreso_detalles WHERE id IN (${[...ids]
          .sort((a, b) => a - b)
          .join(',')}) ORDER BY id FOR UPDATE`,
      );

      const lotes = await tx.ingresoDetalle.findMany({
        where: { id: { in: ids } },
        select: {
          id: true,
          itemId: true,
          precioUnitario: true,
          saldoCantidad: true,
          item: { select: { codigo: true, descripcion: true } },
          ingreso: { select: { id: true, almacenId: true, estado: true } },
        },
      });
      const porId = new Map(lotes.map((l) => [l.id, l]));

      // Leido DESPUES del bloqueo: solo se da de baja lo DISPONIBLE, la misma
      // regla que stock, egresos y traspasos.
      const reservado = await reservadoPorLote(tx, ids);
      const problemas: string[] = [];
      for (const d of dto.detalles) {
        const lote = porId.get(d.ingresoDetalleId);
        if (
          !lote ||
          lote.ingreso.almacenId !== almacenId ||
          lote.ingreso.estado !== EstadoIngreso.CONFIRMADO
        ) {
          problemas.push(`el lote ${d.ingresoDetalleId} no es de este almacén`);
          continue;
        }
        const disponible = disponibleDe(
          lote.saldoCantidad,
          reservado.get(lote.id) ?? 0,
        );
        if (d.cantidad > disponible) {
          problemas.push(
            `${lote.item.codigo} ${lote.item.descripcion}: pide ${d.cantidad} y hay ${disponible} disponible`,
          );
        }
      }
      if (problemas.length) {
        throw new ConflictException(
          `No se puede dar de baja: ${problemas.slice(0, 5).join('; ')}${
            problemas.length > 5 ? ` (y ${problemas.length - 5} más)` : ''
          }.`,
        );
      }

      const firma = await asignacionVigente(tx, user.id);
      await bloquearSerie(tx, 'bajas', almacenId);
      const agg = await tx.baja.aggregate({
        _max: { numero: true },
        where: { almacenId, gestion },
      });
      const baja = await tx.baja.create({
        data: {
          numero: (agg._max.numero ?? 0) + 1,
          gestion,
          almacenId,
          causal: dto.causal,
          fecha,
          respaldo,
          motivo,
          registradoPorId: user.id,
          registradoPorAsignacionId: firma,
        },
        select: { id: true },
      });

      const motivoKardex = `BAJA DE BIENES (${ETIQUETA_CAUSAL_BAJA[dto.causal].toUpperCase()}): ${motivo}`;
      for (const d of dto.detalles) {
        const lote = porId.get(d.ingresoDetalleId)!;

        // Condicional, como la entrega de un egreso o un traspaso: la base
        // garantiza que el saldo no quede negativo.
        const { count } = await tx.ingresoDetalle.updateMany({
          where: { id: lote.id, saldoCantidad: { gte: d.cantidad } },
          data: { saldoCantidad: { decrement: d.cantidad } },
        });
        if (count !== 1) {
          throw new ConflictException(
            `El saldo de ${lote.item.descripcion} cambió mientras tanto: volvé a cargar la lista`,
          );
        }

        await tx.bajaDetalle.create({
          data: {
            bajaId: baja.id,
            ingresoDetalleId: lote.id,
            cantidad: d.cantidad,
          },
        });
        await tx.movimientoKardex.create({
          data: {
            tipo: TipoMovimiento.SALIDA,
            itemId: lote.itemId,
            almacenId,
            cantidad: d.cantidad,
            precioUnitario: lote.precioUnitario,
            ingresoDetalleId: lote.id,
            bajaId: baja.id,
            fecha,
            motivo: motivoKardex,
          },
        });
      }

      return baja.id;
    });

    return this.findOne(id, user);
  }
}
