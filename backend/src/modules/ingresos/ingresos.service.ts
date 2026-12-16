import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { paginated } from '../../common/dto/paginated-result';
import { bloquearSerie } from '../../common/correlativo/bloquear-serie';
import { exigirGestionAbierta } from '../../common/cierre/gestion-cerrada';
import {
  diaDe,
  fechaDeReversion,
  fechaHoraBolivia,
  gestionDe,
  inicioDelDia,
  moverAlDia,
} from '../../common/fechas/zona-horaria';
import { formatearNumero } from '../../common/formato/numero-documento';
import {
  egresoReservaWhere,
  ESTADOS_CON_RELOJ,
  vencimientoReserva,
} from '../../common/stock/reserva';
import type { Prisma } from '../../generated/prisma/client';
import {
  almacenesPermitidos,
  filtroAlmacen,
} from '../../common/scope/almacenes-permitidos';
import { buscarIdsPorTexto } from '../../common/search/busqueda-texto';
import {
  EstadoEgreso,
  EstadoIngreso,
  Rol,
  TipoIngreso,
  TipoMovimiento,
} from '../../generated/prisma/enums';
import {
  asignacionVigente,
  conFirmantes,
  FIRMA,
} from '../../common/firma/firma';
import {
  conUnidadesEmitidas,
  UNIDAD_EMITIDA,
  versionVigenteUnidad,
} from '../../common/unidad/version-unidad';
import { PrismaService } from '../../prisma/prisma.service';
import { AuthenticatedUser } from '../auth/interfaces/jwt-payload.interface';
import { AnularIngresoDto } from './dto/anular-ingreso.dto';
import { CreateIngresoDto } from './dto/create-ingreso.dto';
import { IngresoDetalleDto } from './dto/ingreso-detalle.dto';
import { QueryIngresosDto } from './dto/query-ingresos.dto';
import { UpdateIngresoDto } from './dto/update-ingreso.dto';

/**
 * Rango sobre `fechaIngreso` para el `where` de Prisma.
 *
 * Los dos extremos son INCLUSIVOS: `hasta` se lleva al dia siguiente y se
 * compara con `lt`, porque la fecha guardada tiene hora y un `lte` sobre la
 * medianoche dejaria afuera todo lo registrado ese mismo dia. Los dias son de
 * Bolivia, igual que en el kardex (ver `common/fechas/zona-horaria.ts`).
 */
function rangoFechaIngreso(
  desde?: string,
  hasta?: string,
): { fechaIngreso?: { gte?: Date; lt?: Date } } {
  if (!desde && !hasta) return {};

  return {
    fechaIngreso: {
      ...(desde ? { gte: inicioDelDia(desde) } : {}),
      ...(hasta ? { lt: inicioDelDia(hasta, 1) } : {}),
    },
  };
}

/**
 * Total de un ingreso: la suma de sus lineas (cantidad x precio).
 *
 * No es una columna de la tabla y no se puede resolver con un `groupBy` de
 * Prisma, que solo agrega columnas sueltas y no un producto. Con una pagina de
 * filas —o un reporte de un rango— el costo de sumarlo aca es despreciable.
 */
function totalDeLineas(
  detalles: { cantidad: unknown; precioUnitario: unknown }[],
): string {
  return detalles
    .reduce(
      (suma, d) => suma + Number(d.cantidad) * Number(d.precioUnitario),
      0,
    )
    .toFixed(2);
}

/** Cadena vacia o solo espacios -> null; recorta el resto. */
function normalizar(valor?: string | null): string | null | undefined {
  if (valor === undefined) return undefined;
  if (valor === null) return null;
  const limpio = valor.trim();
  return limpio === '' ? null : limpio;
}

/**
 * Fecha de SOLO DIA (remision, informe): se guarda como el inicio de ese dia en
 * Bolivia. Con `new Date('2026-03-15')` quedaba la medianoche UTC —las 20:00
 * del 14 en Bolivia—, y el listado y la nota impresa mostraban un dia menos
 * (2026-11-18).
 */
function aFecha(valor?: string | null): Date | null | undefined {
  if (valor === undefined) return undefined;
  return valor ? inicioDelDia(valor) : null;
}

/** Campos de cabecera comunes a crear y editar (todos opcionales). */
type DatosCabecera = {
  fechaRemision?: string;
  notaRemision?: string;
  procesoC31?: string;
  certificacion?: string;
  informeConformidad?: string;
  fechaInformeConformidad?: string;
  numeroFactura?: string;
  observacion?: string;
  entidadOrigen?: string;
  proveedorId?: number | null;
  fuenteFinanciamientoId?: number | null;
  responsableConformidadId?: number | null;
  unidadSolicitanteId?: number | null;
};

const ingresoListSelect = {
  id: true,
  estado: true,
  numero: true,
  gestion: true,
  almacenId: true,
  fechaIngreso: true,
  fechaRemision: true,
  notaRemision: true,
  procesoC31: true,
  numeroFactura: true,
  // La observacion es columna del listado (dice de que fue la compra).
  observacion: true,
  tipo: true,
  entidadOrigen: true,
  createdAt: true,
  updatedAt: true,
  almacen: { select: { id: true, nombre: true, abreviatura: true } },
  proveedor: { select: { id: true, nombre: true } },
  fuenteFinanciamiento: { select: { id: true, nombre: true } },
  _count: { select: { detalles: true } },
  // Solo para sumar el total de la cabecera (ver `findAll`); las lineas
  // completas las trae `ingresoFullSelect`.
  detalles: { select: { cantidad: true, precioUnitario: true } },
} as const;

const ingresoFullSelect = {
  id: true,
  estado: true,
  numero: true,
  gestion: true,
  almacenId: true,
  fechaIngreso: true,
  fechaRemision: true,
  notaRemision: true,
  procesoC31: true,
  certificacion: true,
  informeConformidad: true,
  fechaInformeConformidad: true,
  numeroFactura: true,
  observacion: true,
  tipo: true,
  entidadOrigen: true,
  proveedorId: true,
  fuenteFinanciamientoId: true,
  responsableConformidadId: true,
  unidadSolicitanteId: true,
  registradoPorId: true,
  anuladoPorId: true,
  anuladoEn: true,
  motivoAnulacion: true,
  createdAt: true,
  updatedAt: true,
  almacen: { select: { id: true, nombre: true, abreviatura: true } },
  // El `nit` del proveedor y el `cargo` de las personas los pide la nota de
  // ingreso impresa (encabezado y pies de firma); no los usa el formulario.
  proveedor: { select: { id: true, nombre: true, nit: true } },
  fuenteFinanciamiento: { select: { id: true, nombre: true } },
  responsableConformidad: { select: { id: true, nombre: true, cargo: true } },
  // Miembros ADICIONALES de la comision de recepcion (2026-12-15, Manual 4.2).
  // `findOne` los aplana a una lista de personas, igual forma que el
  // responsable unico.
  comision: {
    select: { usuario: { select: { id: true, nombre: true, cargo: true } } },
    orderBy: { id: 'asc' },
  },
  // Como se llamaba la unidad al registrarse (ver common/unidad):
  // `conUnidadesEmitidas` la devuelve como `unidadSolicitante`.
  unidadSolicitanteVersion: UNIDAD_EMITIDA,
  // La PERSONA que firmo, no el titular de hoy de la cuenta (ver
  // common/firma): `conFirmantes` las devuelve como `registradoPor` / `anuladoPor`.
  registradoPorAsignacion: FIRMA,
  anuladoPorAsignacion: FIRMA,
  detalles: {
    select: {
      id: true,
      itemId: true,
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
          // La foto de catalogo: el formulario la muestra junto a cada linea como
          // referencia (el lote no lleva foto propia desde el 2026-10-20).
          imagenUrl: true,
          // La partida va como columna propia en la nota impresa (el codigo del
          // item la lleva de prefijo, pero el documento oficial la separa).
          partida: { select: { id: true, codigo: true } },
        },
      },
    },
    orderBy: { id: 'asc' },
  },
} as const;

@Injectable()
export class IngresosService {
  constructor(private readonly prisma: PrismaService) {}

  // ---------------------------------------------------------------------------
  // Lectura
  // ---------------------------------------------------------------------------

  /**
   * `where` del listado, compartido con el reporte imprimible: los dos tienen
   * que responder a los MISMOS filtros o el papel no coincidiria con lo que se
   * ve en pantalla.
   */
  private async armarWhere(query: QueryIngresosDto, user: AuthenticatedUser) {
    // Los tres campos por los que se busca un ingreso en la practica. Cada uno
    // tiene su indice GIN (migracion 20260803150000_ingresos_busqueda_campos):
    // agregar una columna aca sin su indice deja la busqueda andando pero con
    // scan secuencial.
    const idsBusqueda = query.q
      ? await buscarIdsPorTexto(
          this.prisma,
          'ingresos',
          ['proceso_c31', 'certificacion', 'observacion'],
          query.q,
        )
      : null;

    const scope = await this.almacenesPermitidos(user);

    return {
      // El helper compartido cruza el scope del rol con el almacen pedido; no
      // repetir la regla aca (la misma la aplican stock y kardex).
      ...filtroAlmacen(scope, query.almacenId),
      // Los portadores de lotes traspasados no son compras: su documento es el
      // traspaso, y contarlos aca duplicaria el total del reporte nacional.
      traspasoId: null,
      // La carga inicial de saldos tampoco es una compra del año: sumaria al
      // registro de ingresos material que ya estaba en el almacen.
      saldoInicial: false,
      ...(query.estado ? { estado: query.estado } : {}),
      ...(query.gestion ? { gestion: query.gestion } : {}),
      ...(query.proveedorId ? { proveedorId: query.proveedorId } : {}),
      ...(query.fuenteFinanciamientoId
        ? { fuenteFinanciamientoId: query.fuenteFinanciamientoId }
        : {}),
      ...rangoFechaIngreso(query.desde, query.hasta),
      ...(idsBusqueda ? { id: { in: idsBusqueda } } : {}),
    };
  }

  async findAll(query: QueryIngresosDto, user: AuthenticatedUser) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;

    const where = await this.armarWhere(query, user);

    const [data, total] = await Promise.all([
      this.prisma.ingreso.findMany({
        where,
        select: ingresoListSelect,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.ingreso.count({ where }),
    ]);

    // Las lineas se descartan despues de sumarlas: el listado sigue devolviendo
    // la forma liviana.
    const filas = data.map(({ detalles, ...ingreso }) => ({
      ...ingreso,
      total: totalDeLineas(detalles),
    }));

    return paginated(filas, total, page, pageSize);
  }

  /**
   * Los ingresos del rango, SIN paginar, para el reporte imprimible.
   *
   * Responde a los mismos filtros que el listado (incluido el rango de fechas)
   * pero en orden CRONOLOGICO ascendente: en el papel se lee como un libro, no
   * como una bandeja de novedades.
   */
  async reporte(query: QueryIngresosDto, user: AuthenticatedUser) {
    const where = await this.armarWhere(query, user);

    const ingresos = await this.prisma.ingreso.findMany({
      where,
      select: {
        id: true,
        estado: true,
        numero: true,
        gestion: true,
        fechaIngreso: true,
        observacion: true,
        almacen: { select: { id: true, nombre: true, abreviatura: true } },
        detalles: { select: { cantidad: true, precioUnitario: true } },
      },
      orderBy: [{ fechaIngreso: 'asc' }, { id: 'asc' }],
    });

    return ingresos.map(({ detalles, ...ingreso }) => ({
      ...ingreso,
      total: totalDeLineas(detalles),
    }));
  }

  async findOne(id: number, user: AuthenticatedUser) {
    const ingreso = await this.prisma.ingreso.findUnique({
      where: { id },
      select: ingresoFullSelect,
    });
    if (!ingreso) {
      throw new NotFoundException(`No existe el ingreso con id ${id}`);
    }
    await this.verificarScope(ingreso.almacenId, user);
    return {
      ...conUnidadesEmitidas(conFirmantes(ingreso)),
      comision: ingreso.comision.map((c) => c.usuario),
    };
  }

  // ---------------------------------------------------------------------------
  // Crear (registra el ingreso DEFINITIVO: numero + lotes + Kardex, en una
  // transaccion; ya no hay borrador)
  // ---------------------------------------------------------------------------

  /**
   * Registra un ingreso en un solo paso. Valida respaldos + >=1 item, estampa el
   * numero correlativo por almacen+gestion, crea los lotes (saldo = cantidad) y
   * una ENTRADA de Kardex por linea. Si falta algun dato, responde con la lista
   * de pendientes y no crea nada.
   */
  async create(dto: CreateIngresoDto, user: AuthenticatedUser) {
    const almacenId = this.resolverAlmacen(dto.almacenId, user);
    await this.validarAlmacen(almacenId);
    this.validarObligatorios(dto);
    await this.validarReferencias(dto);
    await this.validarItems(dto.detalles);
    await this.validarResponsableConformidad(
      dto.responsableConformidadId ?? null,
    );
    await this.validarComision(dto.comisionIds, dto.responsableConformidadId);
    await this.validarUnidadEnAlmacen(
      dto.unidadSolicitanteId as number,
      almacenId,
    );

    // La fecha del ingreso es el momento del registro: no la elige nadie, asi
    // que no se puede equivocar ni manipular. De ella salen la gestion (y con
    // ella el correlativo) y la fecha del Kardex. La de remision es del
    // documento del proveedor y ya no gobierna nada. Solo el super_admin puede
    // corregirla despues (ver `update`).
    const fechaIngreso = new Date();
    const gestion = gestionDe(fechaIngreso);

    const id = await this.prisma.$transaction(async (tx) => {
      // Si la gestion en curso ya se cerro (cierre anticipado), el almacen no
      // registra nada hasta el 1/1.
      await exigirGestionAbierta(tx, almacenId, [gestion]);
      // Correlativo por almacen + gestion. El bloqueo hace que dos registros
      // simultaneos del mismo almacen no lean el mismo MAX.
      await bloquearSerie(tx, 'ingresos', almacenId);
      const agg = await tx.ingreso.aggregate({
        _max: { numero: true },
        where: { almacenId, gestion },
      });
      const numero = (agg._max.numero ?? 0) + 1;

      const ingreso = await tx.ingreso.create({
        data: {
          estado: EstadoIngreso.CONFIRMADO,
          numero,
          gestion,
          fechaIngreso,
          almacenId,
          registradoPorId: user.id,
          registradoPorAsignacionId: await asignacionVigente(tx, user.id),
          tipo: dto.tipo ?? TipoIngreso.COMPRA,
          ...this.datosDesdeDto(dto),
          unidadSolicitanteVersionId:
            dto.unidadSolicitanteId != null
              ? await versionVigenteUnidad(tx, dto.unidadSolicitanteId)
              : null,
        },
        select: { id: true },
      });

      if (dto.comisionIds && dto.comisionIds.length > 0) {
        await tx.ingresoComisionMiembro.createMany({
          data: dto.comisionIds.map((usuarioId) => ({
            ingresoId: ingreso.id,
            usuarioId,
          })),
        });
      }

      // Un lote + una ENTRADA de Kardex por linea (el saldo del lote es = cantidad).
      for (const d of dto.detalles as IngresoDetalleDto[]) {
        const lote = await tx.ingresoDetalle.create({
          data: { ingresoId: ingreso.id, ...this.datosLote(d) },
          select: { id: true },
        });
        await tx.movimientoKardex.create({
          data: {
            tipo: TipoMovimiento.ENTRADA,
            itemId: d.itemId,
            almacenId,
            cantidad: d.cantidad,
            precioUnitario: d.precioUnitario,
            ingresoId: ingreso.id,
            ingresoDetalleId: lote.id,
            fecha: fechaIngreso,
          },
        });
      }

      return ingreso.id;
    });

    return this.findOne(id, user);
  }

  // ---------------------------------------------------------------------------
  // Editar (la cabecera documental; NO las lineas, el almacen, la fuente ni la
  // fecha de remision -> eso toca stock/valorizacion: para corregirlo se anula y
  // se vuelve a registrar).
  //
  // La excepcion es la FECHA DE INGRESO, que solo el super_admin puede corregir:
  // arrastra la gestion, el correlativo y el Kardex, y por eso se resuelve
  // entera dentro de una transaccion.
  // ---------------------------------------------------------------------------

  async update(id: number, dto: UpdateIngresoDto, user: AuthenticatedUser) {
    const existente = await this.cargarParaEscritura(id, user);
    if (existente.estado !== EstadoIngreso.CONFIRMADO) {
      throw new BadRequestException('Un ingreso anulado no se puede editar');
    }
    if (existente.traspasoId != null) {
      throw new BadRequestException(
        'Estos lotes llegaron por un traspaso: no es un ingreso que se edite',
      );
    }
    // Sus respaldos son copia de los del sistema anterior. SI se puede anular
    // (sin salidas ni reservas, como cualquiera): es la salida para un lote
    // migrado con el ítem equivocado — anulado, el lote se puede volver a
    // importar con la correspondencia corregida.
    if (existente.saldoInicial) {
      throw new BadRequestException(
        'Es la carga inicial de saldos del sistema anterior: no se edita. Si está mal, anulalo y volvé a importar ese lote.',
      );
    }

    await this.validarReferencias(dto);
    // El responsable se valida SOLO si cambia. Reenviar el que ya tenia se
    // acepta aunque hoy este dado de baja: un ingreso ya registrado es un hecho
    // historico y no puede quedar bloqueado porque esa persona dejo la
    // institucion. Los catalogos filtran activos para lo NUEVO; los documentos
    // ya emitidos conservan su referencia.
    if (
      dto.responsableConformidadId != null &&
      dto.responsableConformidadId !== existente.responsableConformidadId
    ) {
      await this.validarResponsableConformidad(dto.responsableConformidadId);
    }
    if (dto.unidadSolicitanteId != null) {
      await this.validarUnidadEnAlmacen(
        dto.unidadSolicitanteId,
        existente.almacenId,
      );
    }
    // Misma regla que el responsable: solo se validan los miembros NUEVOS,
    // asi reenviar la lista tal cual no se traba porque alguno se dio de baja.
    if (dto.comisionIds !== undefined) {
      const yaEstaban = new Set(existente.comision.map((c) => c.usuarioId));
      const nuevos = dto.comisionIds.filter((id) => !yaEstaban.has(id));
      const responsableFinal =
        dto.responsableConformidadId !== undefined
          ? dto.responsableConformidadId
          : existente.responsableConformidadId;
      await this.validarComision(dto.comisionIds, responsableFinal, nuevos);
    }

    this.validarNoVaciarObligatorios(dto, existente.tipo);
    const nuevaFecha = this.resolverCorreccionDeFecha(dto, existente, user);

    await this.prisma.$transaction(async (tx) => {
      // Una gestion cerrada queda congelada: ni la cabecera se edita. Y la
      // fecha corregida no puede caer en una gestion cerrada, ni salir de una.
      await exigirGestionAbierta(tx, existente.almacenId, [
        gestionDe(existente.fechaIngreso),
        ...(nuevaFecha ? [gestionDe(nuevaFecha)] : []),
      ]);
      await tx.ingreso.update({
        where: { id },
        data: {
          ...this.datosDesdeDto(dto),
          ...(nuevaFecha ? { fechaIngreso: nuevaFecha } : {}),
          // Cambiar la unidad solicitante toma su nombre de HOY; reenviar la
          // misma conserva el que tenia al registrarse (ver common/unidad).
          ...(dto.unidadSolicitanteId !== undefined &&
          dto.unidadSolicitanteId !== existente.unidadSolicitanteId
            ? {
                unidadSolicitanteVersionId:
                  dto.unidadSolicitanteId != null
                    ? await versionVigenteUnidad(tx, dto.unidadSolicitanteId)
                    : null,
              }
            : {}),
        },
      });

      if (dto.comisionIds !== undefined) {
        await tx.ingresoComisionMiembro.deleteMany({
          where: { ingresoId: id },
        });
        if (dto.comisionIds.length > 0) {
          await tx.ingresoComisionMiembro.createMany({
            data: dto.comisionIds.map((usuarioId) => ({
              ingresoId: id,
              usuarioId,
            })),
          });
        }
      }

      if (!nuevaFecha) return;

      // La entrada no puede quedar DESPUES de una salida de sus lotes (una
      // entrega o un traspaso): el kardex mostraria saldo negativo y, si
      // cruza de gestion, el cierre abriria con saldo inicial negativo.
      const primeraSalida = await tx.movimientoKardex.findFirst({
        where: {
          ingresoDetalle: { ingresoId: id },
          OR: [{ ingresoId: null }, { ingresoId: { not: id } }],
        },
        orderBy: { fecha: 'asc' },
        select: { fecha: true },
      });
      if (
        primeraSalida &&
        nuevaFecha.getTime() > primeraSalida.fecha.getTime()
      ) {
        throw new ConflictException(
          `La fecha no puede ser posterior al ${fechaHoraBolivia(primeraSalida.fecha)}: ese día ya salió material de este ingreso`,
        );
      }

      // El Kardex se ordena por la fecha del movimiento, no por la del ingreso:
      // si no se mueven, el libro queda contando la entrada en el dia viejo.
      await tx.movimientoKardex.updateMany({
        where: { ingresoId: id },
        data: { fecha: nuevaFecha },
      });

      // Cambiar de gestion obliga a re-estampar el correlativo: el numero se
      // asigno dentro de la secuencia de la gestion anterior y ahi no vale
      // (`@@unique([almacenId, gestion, numero])`). Va en la misma transaccion
      // que el resto para que el ingreso nunca quede con la gestion nueva y el
      // numero viejo.
      const gestion = gestionDe(nuevaFecha);
      if (gestion === existente.gestion) return;

      await bloquearSerie(tx, 'ingresos', existente.almacenId);
      const agg = await tx.ingreso.aggregate({
        _max: { numero: true },
        where: { almacenId: existente.almacenId, gestion },
      });
      await tx.ingreso.update({
        where: { id },
        data: { gestion, numero: (agg._max.numero ?? 0) + 1 },
      });
    });

    return this.findOne(id, user);
  }

  /**
   * Fecha de ingreso corregida, o null si no hay que tocarla. Solo el
   * super_admin puede correr esta fecha: de ella salen la gestion, el
   * correlativo y el Kardex, asi que no es un dato de cabecera cualquiera.
   * El caso previsto es el cierre de gestion (material que entro el 28/12 y se
   * registro el 2/1).
   */
  private resolverCorreccionDeFecha(
    dto: UpdateIngresoDto,
    existente: { fechaIngreso: Date },
    user: AuthenticatedUser,
  ): Date | null {
    if (dto.fechaIngreso === undefined) return null;

    if (user.rol !== Rol.super_admin) {
      throw new ForbiddenException(
        'Solo el super_admin puede corregir la fecha de ingreso',
      );
    }

    // Del formulario llega SOLO EL DIA. Si es el mismo dia (de Bolivia) que ya
    // tiene, no hay correccion: antes se comparaba contra la medianoche UTC,
    // que nunca coincide, y cada guardado del super_admin —aunque solo tocara
    // la factura— corria la fecha contable y el kardex un dia atras
    // (2026-11-18). Si cambia, se conserva la hora del registro.
    const dia = dto.fechaIngreso.slice(0, 10);
    if (dia === diaDe(existente.fechaIngreso)) return null;
    const fecha = moverAlDia(existente.fechaIngreso, dia);
    if (Number.isNaN(fecha.getTime())) {
      throw new BadRequestException('La fecha de ingreso no es valida');
    }
    // Una fecha futura no significa nada: el material ya esta en el almacen.
    if (fecha.getTime() > Date.now()) {
      throw new BadRequestException(
        'La fecha de ingreso no puede ser posterior a hoy',
      );
    }
    return fecha;
  }

  // ---------------------------------------------------------------------------
  // Anular (revierte la entrada)
  // ---------------------------------------------------------------------------

  async anular(id: number, dto: AnularIngresoDto, user: AuthenticatedUser) {
    const ingreso = await this.prisma.ingreso.findUnique({
      where: { id },
      include: { detalles: true },
    });
    if (!ingreso) {
      throw new NotFoundException(`No existe el ingreso con id ${id}`);
    }
    await this.verificarScope(ingreso.almacenId, user);

    if (ingreso.estado !== EstadoIngreso.CONFIRMADO) {
      throw new BadRequestException(
        'Solo se puede anular un ingreso confirmado',
      );
    }
    // Deshacer un traspaso no es anular un ingreso: el material salio de otro
    // almacen y tendria que volver alla. Los traspasos no se anulan (por ahora).
    if (ingreso.traspasoId != null) {
      throw new BadRequestException(
        'Estos lotes llegaron por un traspaso: no se anulan como un ingreso',
      );
    }
    // Hoy, salvo que el ingreso sea de una gestion anterior sin cerrar: ver
    // `fechaDeReversion`.
    const fechaReversion = fechaDeReversion(ingreso.fechaIngreso);
    await this.prisma.$transaction(async (tx) => {
      // Ni el ingreso de una gestion cerrada se anula, ni la REVERSION puede
      // caer en una gestion ya cerrada.
      await exigirGestionAbierta(tx, ingreso.almacenId, [
        gestionDe(ingreso.fechaIngreso),
        gestionDe(fechaReversion),
      ]);
      // Lo PRIMERO: pasar a ANULADO solo si sigue confirmado. Dos anulaciones
      // simultaneas (doble clic) duplicaban las REVERSIONES del Kardex; la
      // segunda espera esta fila y, al tomarla, ya no lo encuentra confirmado.
      const { count } = await tx.ingreso.updateMany({
        where: { id, estado: EstadoIngreso.CONFIRMADO },
        data: {
          estado: EstadoIngreso.ANULADO,
          anuladoPorId: user.id,
          anuladoPorAsignacionId: await asignacionVigente(tx, user.id),
          anuladoEn: new Date(),
          motivoAnulacion: dto.motivo.trim(),
        },
      });
      if (count !== 1) {
        throw new ConflictException(
          'El ingreso cambió de estado mientras tanto: actualizá la página para ver cómo quedó',
        );
      }

      await this.verificarLotesSinUso(
        tx,
        ingreso.detalles.map((d) => d.id),
      );

      for (const d of ingreso.detalles) {
        await tx.movimientoKardex.create({
          data: {
            tipo: TipoMovimiento.REVERSION,
            itemId: d.itemId,
            almacenId: ingreso.almacenId,
            cantidad: d.cantidad,
            precioUnitario: d.precioUnitario,
            ingresoId: id,
            ingresoDetalleId: d.id,
            fecha: fechaReversion,
            motivo: dto.motivo.trim(),
          },
        });
        // El lote deja de aportar stock (ademas queda excluido por estado ANULADO).
        await tx.ingresoDetalle.update({
          where: { id: d.id },
          data: { saldoCantidad: 0 },
        });
      }
    });

    return this.findOne(id, user);
  }

  /**
   * Un ingreso no se puede anular si alguno de sus lotes esta EN USO:
   *
   * - si ya salio material (saldo distinto de la cantidad): hay que anular
   *   primero esos egresos;
   * - si un pedido lo tiene RESERVADO (pendiente, o borrador dentro de sus
   *   48 h). Antes esto no se miraba: el ingreso se anulaba, el lote quedaba en
   *   cero y el pedido seguia el circuito hasta que, al entregar, el almacen
   *   recibia «el lote ya no tiene saldo suficiente», buscando un faltante que
   *   no existia.
   *
   * Lo reservado se mide con `egresoReservaWhere`, la MISMA definicion que usa
   * el disponible del stock y de los egresos: si hubiera dos reglas de que esta
   * reservado, el ingreso se podria anular con un lote que el stock muestra
   * comprometido.
   *
   * Bloquea los lotes ANTES de mirar, igual que `EgresosService.bloquearLotes`
   * (mismo orden por id, para no trabarse con un pedido): un pedido que se graba
   * en este mismo instante o entra antes y se ve aca, o espera y despues
   * encuentra el lote anulado.
   */
  private async verificarLotesSinUso(
    tx: Prisma.TransactionClient,
    loteIds: number[],
  ) {
    if (loteIds.length === 0) return;
    // Los ids vienen de la base, no del usuario.
    await tx.$queryRawUnsafe(
      `SELECT id FROM ingreso_detalles WHERE id IN (${loteIds.join(',')}) ORDER BY id FOR UPDATE`,
    );

    // Leidos DESPUES del bloqueo: el saldo pudo moverse desde que se cargo el
    // ingreso, fuera de la transaccion.
    const lotes = await tx.ingresoDetalle.findMany({
      where: { id: { in: loteIds } },
      select: { cantidad: true, saldoCantidad: true },
    });
    if (lotes.some((l) => !l.saldoCantidad.equals(l.cantidad))) {
      throw new ConflictException(
        'No se puede anular: ya salió material de alguno de sus lotes (por un egreso o un traspaso). Anulá primero esos egresos.',
      );
    }

    const egresos = await tx.egreso.findMany({
      where: {
        ...egresoReservaWhere(),
        detalles: { some: { ingresoDetalleId: { in: loteIds } } },
      },
      select: {
        estado: true,
        numero: true,
        gestion: true,
        reservaDesde: true,
        almacen: { select: { abreviatura: true } },
      },
      orderBy: [{ gestion: 'asc' }, { numero: 'asc' }],
    });
    if (egresos.length === 0) return;

    // Se separan por ESTADO y no por si tienen numero: un pedido rechazado
    // vuelve a borrador CON su numero, y decirle al almacen que «hay que
    // rechazarlo» seria pedirle algo que ya hizo. Los que circulan se nombran
    // por su numero, que es como los encuentra el almacen; los que estan en
    // manos del solicitante se cuentan, y se nombran los DEVUELTOS (los unicos
    // con numero).
    const enManos = (e: { estado: EstadoEgreso }) =>
      ESTADOS_CON_RELOJ.includes(e.estado);
    const enCurso = egresos
      .filter((e) => !enManos(e))
      .map((e) => formatearNumero(e.numero, e.gestion, e.almacen.abreviatura));
    const borradores = egresos.filter(enManos);
    const borradoresConNumero = borradores
      .filter((e) => e.estado === EstadoEgreso.DEVUELTO)
      .map((e) => formatearNumero(e.numero, e.gestion, e.almacen.abreviatura))
      .filter((n): n is string => n !== null);
    const uno = borradores.length === 1;

    const partes = [
      enCurso.length
        ? `${enCurso.length === 1 ? 'el pedido' : 'los pedidos'} ${enCurso.join(', ')}, que hay que rechazar primero`
        : null,
      borradores.length
        ? `${uno ? 'un pedido' : `${borradores.length} pedidos`} sin enviar` +
          (borradoresConNumero.length
            ? ` (${borradoresConNumero.join(', ')}, devuelto${borradoresConNumero.length === 1 ? '' : 's'} al solicitante)`
            : '') +
          // El ultimo vencimiento: es cuando se puede anular sin que nadie
          // haga nada, si ninguno se envia.
          `, que lo ${uno ? 'reserva' : 'reservan'} hasta el ${fechaHoraBolivia(
            vencimientoReserva(
              new Date(
                Math.max(...borradores.map((e) => e.reservaDesde.getTime())),
              ),
            ),
          )} si no se envía`
        : null,
    ].filter(Boolean);

    throw new ConflictException(
      `No se puede anular: hay material de este ingreso reservado por ${partes.join(' y ')}.`,
    );
  }

  // ---------------------------------------------------------------------------
  // Helpers de scope / almacen
  // ---------------------------------------------------------------------------

  /**
   * null = sin restriccion (admin/super_admin). Array = almacenes que puede ver.
   * La regla vive en `common/scope`: la comparten stock, kardex y egresos.
   */
  private almacenesPermitidos(user: AuthenticatedUser) {
    return almacenesPermitidos(this.prisma, user);
  }

  private async verificarScope(almacenId: number, user: AuthenticatedUser) {
    const permitidos = await this.almacenesPermitidos(user);
    if (permitidos !== null && !permitidos.includes(almacenId)) {
      // No se filtra informacion de otros almacenes: se responde como no encontrado.
      throw new NotFoundException('No existe el ingreso');
    }
  }

  /** Carga el ingreso para escritura (existe + dentro del scope del usuario). */
  private async cargarParaEscritura(id: number, user: AuthenticatedUser) {
    const ingreso = await this.prisma.ingreso.findUnique({
      where: { id },
      select: {
        id: true,
        estado: true,
        almacenId: true,
        // Lo necesita el update para saber si el responsable CAMBIO (ver abajo).
        responsableConformidadId: true,
        // Idem para saber que miembros de la comision ya estaban (ver abajo).
        comision: { select: { usuarioId: true } },
        // Para saber si la unidad solicitante CAMBIO (y tomar su version de hoy).
        unidadSolicitanteId: true,
        // Los necesita la correccion de fecha del super_admin: para saber si la
        // fecha cambio de verdad y si hay que re-estampar el correlativo.
        fechaIngreso: true,
        gestion: true,
        traspasoId: true,
        saldoInicial: true,
        // Decide qué respaldos no se pueden vaciar al editar.
        tipo: true,
      },
    });
    if (!ingreso) {
      throw new NotFoundException(`No existe el ingreso con id ${id}`);
    }
    await this.verificarScope(ingreso.almacenId, user);
    return ingreso;
  }

  /** Resuelve el almacen del ingreso segun el rol de quien lo crea. */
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
    // super_admin / admin: deben elegir a que almacen entra.
    if (almacenIdDto == null) {
      throw new BadRequestException('Elegí el almacén del ingreso');
    }
    return almacenIdDto;
  }

  // ---------------------------------------------------------------------------
  // Validaciones
  // ---------------------------------------------------------------------------

  private async validarAlmacen(almacenId: number) {
    const almacen = await this.prisma.almacen.findUnique({
      where: { id: almacenId },
      select: { activo: true },
    });
    if (!almacen) {
      throw new BadRequestException(`No existe el almacén con id ${almacenId}`);
    }
    if (!almacen.activo) {
      throw new BadRequestException(
        `El almacén con id ${almacenId} está inactivo`,
      );
    }
  }

  /** Verifica que las referencias enviadas (proveedor, fuente, etc.) existan. */
  private async validarReferencias(dto: DatosCabecera) {
    if (dto.proveedorId != null) {
      const x = await this.prisma.proveedor.findUnique({
        where: { id: dto.proveedorId },
        select: { id: true },
      });
      if (!x) {
        throw new BadRequestException(
          `No existe el proveedor con id ${dto.proveedorId}`,
        );
      }
    }
    if (dto.fuenteFinanciamientoId != null) {
      const x = await this.prisma.fuenteFinanciamiento.findUnique({
        where: { id: dto.fuenteFinanciamientoId },
        select: { id: true },
      });
      if (!x) {
        throw new BadRequestException(
          `No existe la fuente de financiamiento con id ${dto.fuenteFinanciamientoId}`,
        );
      }
    }
    if (dto.responsableConformidadId != null) {
      const x = await this.prisma.usuario.findUnique({
        where: { id: dto.responsableConformidadId },
        select: { id: true },
      });
      if (!x) {
        throw new BadRequestException(
          `No existe el responsable / comision de recepcion con id ${dto.responsableConformidadId}`,
        );
      }
    }
    if (dto.unidadSolicitanteId != null) {
      const x = await this.prisma.unidad.findUnique({
        where: { id: dto.unidadSolicitanteId },
        select: { id: true },
      });
      if (!x) {
        throw new BadRequestException(
          `No existe la unidad solicitante con id ${dto.unidadSolicitanteId}`,
        );
      }
    }
  }

  private async validarItems(detalles?: IngresoDetalleDto[]) {
    if (!detalles || detalles.length === 0) return;
    const ids = [...new Set(detalles.map((d) => d.itemId))];
    const encontrados = await this.prisma.item.count({
      where: { id: { in: ids }, activo: true },
    });
    if (encontrados !== ids.length) {
      throw new BadRequestException(
        'Alguno de los ítems no existe o está inactivo',
      );
    }
  }

  /**
   * Antes de registrar: los respaldos obligatorios + al menos un ítem. Cuáles
   * son depende del TIPO (2026-12-15): una compra trae su proceso (remisión,
   * C31, certificación, proveedor); una donación o transferencia no lo tiene,
   * y en su lugar pide QUIÉN entrega. El acta de conformidad/recepción, la
   * fuente, el responsable, la unidad y la observación valen para los tres.
   * Una REPOSICIÓN de gastos (reembolso) tiene proveedor, FACTURA y
   * certificación, pero no proceso de compra: C31 y remisión son opcionales.
   */
  private validarObligatorios(dto: CreateIngresoDto) {
    const faltan: string[] = [];
    const esCompra = (dto.tipo ?? TipoIngreso.COMPRA) === TipoIngreso.COMPRA;
    if (dto.tipo === TipoIngreso.REPOSICION) {
      if (!dto.numeroFactura?.trim()) faltan.push('nº de factura');
      if (!dto.certificacion?.trim()) faltan.push('certificación');
      if (dto.proveedorId == null) faltan.push('proveedor');
    } else if (esCompra) {
      if (!dto.fechaRemision) faltan.push('fecha de remisión');
      if (!dto.notaRemision?.trim()) faltan.push('nota de remisión');
      if (!dto.procesoC31?.trim()) faltan.push('proceso Nº / C31');
      if (!dto.certificacion?.trim()) faltan.push('certificación');
      // El numero de factura NO se exige: hay material que entra sin factura.
      // En el sistema anterior el 17% de los ingresos no tenia uno util. Ver
      // docs/decisiones-ingresos.md, punto 4.
      if (dto.proveedorId == null) faltan.push('proveedor');
    } else if (!dto.entidadOrigen?.trim()) {
      faltan.push(
        dto.tipo === TipoIngreso.DONACION
          ? 'entidad donante'
          : 'entidad que transfiere',
      );
    }
    if (!dto.informeConformidad?.trim())
      faltan.push('informe/acta de conformidad');
    if (!dto.fechaInformeConformidad) faltan.push('fecha del informe/acta');
    if (dto.fuenteFinanciamientoId == null)
      faltan.push('fuente de financiamiento');
    if (dto.responsableConformidadId == null)
      faltan.push('responsable / comisión de recepción');
    if (dto.unidadSolicitanteId == null) faltan.push('unidad solicitante');
    // Obligatoria desde el 2026-10-30 (pedido del usuario): es lo que dice de
    // qué fue la compra en el listado y en el registro de ingresos.
    if (!dto.observacion?.trim()) faltan.push('concepto');
    if (!dto.detalles || dto.detalles.length === 0)
      faltan.push('al menos un ítem');
    if (faltan.length > 0) {
      throw new BadRequestException(
        `Faltan datos para registrar el ingreso: ${faltan.join(', ')}`,
      );
    }
  }

  /**
   * Al EDITAR no se puede vaciar un respaldo obligatorio. Solo mira lo que
   * vino en el PATCH: un ingreso viejo al que le falta un dato se puede seguir
   * editando mientras no se lo mande en blanco. La regla vive aca y no solo en
   * el formulario (2026-11-18): la API aceptaba `procesoC31: ""`.
   */
  private validarNoVaciarObligatorios(
    dto: UpdateIngresoDto,
    tipo: TipoIngreso,
  ) {
    const vacio = (v: unknown) =>
      v === null || (typeof v === 'string' && v.trim() === '');
    const segunTipo: [unknown, string][] =
      tipo === TipoIngreso.REPOSICION
        ? [
            [dto.numeroFactura, 'nº de factura'],
            [dto.certificacion, 'certificación'],
            [dto.proveedorId, 'proveedor'],
          ]
        : tipo === TipoIngreso.COMPRA
          ? [
              [dto.fechaRemision, 'fecha de remisión'],
              [dto.notaRemision, 'nota de remisión'],
              [dto.procesoC31, 'proceso Nº / C31'],
              [dto.certificacion, 'certificación'],
              [dto.proveedorId, 'proveedor'],
            ]
          : [[dto.entidadOrigen, 'entidad de origen']];
    const campos: [unknown, string][] = [
      ...segunTipo,
      [dto.informeConformidad, 'informe/acta de conformidad'],
      [dto.fechaInformeConformidad, 'fecha del informe/acta'],
      [dto.responsableConformidadId, 'responsable / comisión de recepción'],
      [dto.unidadSolicitanteId, 'unidad solicitante'],
      [dto.observacion, 'concepto'],
    ];
    const faltan = campos.filter(([v]) => vacio(v)).map(([, n]) => n);
    if (faltan.length > 0) {
      throw new BadRequestException(
        `No se pueden dejar vacíos: ${faltan.join(', ')}`,
      );
    }
  }

  /** El responsable / comision de recepcion debe ser un usuario con rol solicitador activo. */
  private async validarResponsableConformidad(usuarioId: number | null) {
    if (usuarioId == null) return; // ya cubierto por validarRespaldos
    const usuario = await this.prisma.usuario.findUnique({
      where: { id: usuarioId },
      select: { rol: true, activo: true },
    });
    if (!usuario || !usuario.activo || usuario.rol !== Rol.solicitador) {
      throw new BadRequestException(
        'El responsable / comisión de recepción debe ser un usuario activo con rol solicitador',
      );
    }
  }

  /**
   * Miembros ADICIONALES de la comisión de recepción (2026-12-15, Manual de
   * Administración de Almacenes 4.2): mismo requisito que el responsable
   * (solicitador activo), sin repetidos y sin duplicar al responsable. Al
   * editar, `nuevos` acota la consulta a los recién agregados — reenviar la
   * lista tal cual no se traba porque algún miembro viejo se dio de baja
   * (mismo criterio que `validarResponsableConformidad`).
   */
  private async validarComision(
    ids: number[] | undefined,
    responsableConformidadId?: number | null,
    nuevos?: number[],
  ) {
    if (!ids || ids.length === 0) return;
    if (new Set(ids).size !== ids.length) {
      throw new BadRequestException(
        'Un miembro de la comisión de recepción está repetido',
      );
    }
    if (
      responsableConformidadId != null &&
      ids.includes(responsableConformidadId)
    ) {
      throw new BadRequestException(
        'El responsable de conformidad no puede figurar también como miembro de la comisión',
      );
    }
    const aValidar = nuevos ?? ids;
    if (aValidar.length === 0) return;
    const usuarios = await this.prisma.usuario.findMany({
      where: { id: { in: aValidar } },
      select: { id: true, rol: true, activo: true },
    });
    const invalido = aValidar.some((id) => {
      const u = usuarios.find((x) => x.id === id);
      return !u || !u.activo || u.rol !== Rol.solicitador;
    });
    if (invalido) {
      throw new BadRequestException(
        'Los miembros de la comisión deben ser usuarios activos con rol solicitador',
      );
    }
  }

  /** La unidad solicitante debe estar entre las que muestra el almacén. */
  private async validarUnidadEnAlmacen(unidadId: number, almacenId: number) {
    const enlace = await this.prisma.almacenUnidad.findUnique({
      where: { almacenId_unidadId: { almacenId, unidadId } },
      select: { almacenId: true },
    });
    if (!enlace) {
      throw new BadRequestException(
        'La unidad solicitante no pertenece a este almacén',
      );
    }
  }

  // ---------------------------------------------------------------------------
  // Armado de datos
  // ---------------------------------------------------------------------------

  /** Campos de cabecera provistos por el DTO (solo los que vinieron). */
  private datosDesdeDto(dto: DatosCabecera) {
    return {
      ...(dto.fechaRemision !== undefined
        ? { fechaRemision: aFecha(dto.fechaRemision) }
        : {}),
      ...(dto.notaRemision !== undefined
        ? { notaRemision: normalizar(dto.notaRemision) }
        : {}),
      ...(dto.procesoC31 !== undefined
        ? { procesoC31: normalizar(dto.procesoC31) }
        : {}),
      ...(dto.certificacion !== undefined
        ? { certificacion: normalizar(dto.certificacion) }
        : {}),
      ...(dto.informeConformidad !== undefined
        ? { informeConformidad: normalizar(dto.informeConformidad) }
        : {}),
      ...(dto.fechaInformeConformidad !== undefined
        ? { fechaInformeConformidad: aFecha(dto.fechaInformeConformidad) }
        : {}),
      ...(dto.numeroFactura !== undefined
        ? { numeroFactura: normalizar(dto.numeroFactura) }
        : {}),
      ...(dto.observacion !== undefined
        ? { observacion: normalizar(dto.observacion) }
        : {}),
      ...(dto.entidadOrigen !== undefined
        ? { entidadOrigen: normalizar(dto.entidadOrigen) }
        : {}),
      ...(dto.proveedorId !== undefined
        ? { proveedorId: dto.proveedorId ?? null }
        : {}),
      ...(dto.fuenteFinanciamientoId !== undefined
        ? { fuenteFinanciamientoId: dto.fuenteFinanciamientoId ?? null }
        : {}),
      ...(dto.responsableConformidadId !== undefined
        ? { responsableConformidadId: dto.responsableConformidadId ?? null }
        : {}),
      ...(dto.unidadSolicitanteId !== undefined
        ? { unidadSolicitanteId: dto.unidadSolicitanteId ?? null }
        : {}),
    };
  }

  /** Datos de un lote: el saldo inicial es la cantidad. */
  private datosLote(d: IngresoDetalleDto) {
    return {
      itemId: d.itemId,
      cantidad: d.cantidad,
      precioUnitario: d.precioUnitario,
      saldoCantidad: d.cantidad,
      observacion: normalizar(d.observacion),
    };
  }
}
