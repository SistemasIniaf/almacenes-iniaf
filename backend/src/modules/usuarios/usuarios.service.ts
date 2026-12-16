import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';

import { paginated } from '../../common/dto/paginated-result';
import { resolutorDeConflicto } from '../../common/firma/autoaprobacion';
import {
  asignacionVigente,
  conFirmantes,
  FIRMA,
} from '../../common/firma/firma';
import { buscarIdsPorTexto } from '../../common/search/busqueda-texto';
import {
  aprobadorDeSolicitante,
  aprobadorDeUnidad,
  unidadesQueAprueba,
} from '../../common/scope/unidad-aprobadora';
import type { Prisma } from '../../generated/prisma/client';
import { Rol } from '../../generated/prisma/enums';
import { PrismaService } from '../../prisma/prisma.service';
import type { AuthenticatedUser } from '../auth/interfaces/jwt-payload.interface';
import { CambiarTitularDto } from './dto/cambiar-titular.dto';
import { CreateUsuarioDto } from './dto/create-usuario.dto';
import { QueryUsuariosDto } from './dto/query-usuarios.dto';
import { UpdateUsuarioDto } from './dto/update-usuario.dto';

// Reglas de campos por rol.
// Los tres roles del circuito de egresos (solicitador -> aprobador ->
// responsable_almacen) llevan unidad Y almacen. La unicidad no va junta con eso:
// el aprobador es unico por UNIDAD y el responsable, unico por ALMACEN.
// El autorizador_almacen (2026-12-10) se calca del responsable: unidad y
// almacen, unico activo por almacen.
const ROLES_CON_UNIDAD: Rol[] = [
  Rol.solicitador,
  Rol.aprobador,
  Rol.responsable_almacen,
  Rol.autorizador_almacen,
];
const ROLES_CON_ALMACEN: Rol[] = [
  Rol.solicitador,
  Rol.aprobador,
  Rol.responsable_almacen,
  Rol.autorizador_almacen,
];
const ROLES_UNICOS_POR_UNIDAD: Rol[] = [Rol.aprobador];
const ROLES_UNICOS_POR_ALMACEN: Rol[] = [
  Rol.responsable_almacen,
  Rol.autorizador_almacen,
];

// Los dos roles administrativos no ocupan un puesto en el organigrama, asi que
// son los unicos sin cargo. Para el resto es obligatorio.
const ROLES_SIN_CARGO: Rol[] = [Rol.super_admin, Rol.admin];

/**
 * Cuentas de PUESTO (2026-12-07): la cuenta es el puesto (`resp.nacional`,
 * `aprob.upgi`, el admin) y por ella pasan distintas personas, con historial.
 * Las de solicitador y observador son PERSONALES: no cambian de titular.
 */
export const ROLES_DE_PUESTO: Rol[] = [
  Rol.responsable_almacen,
  Rol.autorizador_almacen,
  Rol.aprobador,
  Rol.admin,
  Rol.super_admin,
];

/** El CI se compara sin espacios de mas y en mayusculas (`4567890 LP`). */
function normalizarCi(ci: string): string {
  return ci.trim().replace(/\s+/g, ' ').toUpperCase();
}

/**
 * `nombre` y `cargo` se guardan en MAYUSCULAS (pedido de la institucion: es como
 * figuran en los documentos oficiales). El frontend ademas lo fuerza al escribir,
 * pero se normaliza aca tambien porque la API es la fuente de verdad.
 */
function aMayusculas(texto: string): string {
  return texto.trim().toUpperCase();
}

// Campos que se devuelven al cliente (nunca el password).
const usuarioSelect = {
  id: true,
  nombre: true,
  cargo: true,
  usuario: true,
  rol: true,
  activo: true,
  // Para que la tabla marque quien todavia no cambio la contraseña inicial.
  conClaveInicial: true,
  personaId: true,
  persona: { select: { id: true, ci: true } },
  unidadId: true,
  almacenId: true,
  unidad: { select: { id: true, nombre: true, sigla: true } },
  almacen: { select: { id: true, nombre: true } },
  almacenesObservados: {
    select: { almacen: { select: { id: true, nombre: true } } },
  },
  // «Sus pedidos los aprueba» (solo solicitadores; null = el de su unidad).
  aprobadorId: true,
  aprobador: {
    select: { id: true, nombre: true, usuario: true, activo: true },
  },
  createdAt: true,
  updatedAt: true,
} as const;

interface CamposRol {
  unidadId: number | null;
  almacenId: number | null;
  observados: number[];
}

@Injectable()
export class UsuariosService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateUsuarioDto, actingUser: AuthenticatedUser) {
    await this.validarUsernameLibre(dto.usuario);
    const activo = dto.activo ?? true;
    await this.validarSuperAdminUnico(dto.rol);
    await this.validarAdminUnico(dto.rol, activo);

    const campos = this.resolverCamposPorRol(dto.rol, dto, null);
    const cargo = this.resolverCargo(dto.rol, dto.cargo, null);

    await this.validarReferencias(campos);
    await this.validarUnicidadRol(dto.rol, campos, activo);
    const personaRef = { id: null, ci: dto.ci };
    const aprobadorId = await this.resolverAprobadorAsignado({
      rol: dto.rol,
      unidadId: campos.unidadId,
      activo,
      pedido: dto.aprobadorId,
      actual: null,
      persona: personaRef,
      exigirUnidad: true,
    });
    if (dto.rol === Rol.aprobador && activo) {
      await this.validarSinPedidosPropios(campos.unidadId, personaRef);
    }

    const password = await bcrypt.hash(await this.claveInicial(), 10);

    const id = await this.prisma.$transaction(async (tx) => {
      const persona = await this.resolverPersona(tx, dto.ci, dto.nombre);
      const usuario = await tx.usuario.create({
        data: {
          nombre: persona.nombre,
          personaId: persona.id,
          cargo,
          usuario: dto.usuario,
          password,
          conClaveInicial: true,
          rol: dto.rol,
          activo,
          unidadId: campos.unidadId,
          almacenId: campos.almacenId,
          aprobadorId,
        },
        select: { id: true },
      });
      // Su primer titular: la persona con la que se creo.
      await tx.asignacionUsuario.create({
        data: {
          usuarioId: usuario.id,
          personaId: persona.id,
          cargo,
          desde: new Date(),
          asignadoPorAsignacionId: await asignacionVigente(tx, actingUser.id),
        },
      });
      if (campos.observados.length > 0) {
        await tx.usuarioAlmacenObservado.createMany({
          data: campos.observados.map((almacenId) => ({
            usuarioId: usuario.id,
            almacenId,
          })),
        });
      }
      return usuario.id;
    });

    return this.findOne(id);
  }

  async findAll(query: QueryUsuariosDto) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;

    // Busqueda sin acentos: se resuelve en SQL crudo y vuelve como lista de ids.
    const idsBusqueda = query.q
      ? await buscarIdsPorTexto(
          this.prisma,
          'usuarios',
          ['nombre', 'usuario'],
          query.q,
        )
      : null;

    const where = {
      ...(query.rol ? { rol: query.rol } : {}),
      ...(query.activo !== undefined ? { activo: query.activo } : {}),
      ...(query.unidadId ? { unidadId: query.unidadId } : {}),
      ...(query.almacenId ? { almacenId: query.almacenId } : {}),
      ...(idsBusqueda ? { id: { in: idsBusqueda } } : {}),
    };

    const [data, total] = await Promise.all([
      this.prisma.usuario.findMany({
        where,
        select: usuarioSelect,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.usuario.count({ where }),
    ]);

    return paginated(data, total, page, pageSize);
  }

  async findOne(id: number) {
    const usuario = await this.prisma.usuario.findUnique({
      where: { id },
      select: usuarioSelect,
    });
    if (!usuario) {
      throw new NotFoundException(`No existe el usuario con id ${id}`);
    }
    return usuario;
  }

  /**
   * Lista chica de solicitadores activos (id, nombre, usuario), para el selector
   * de "responsable / comision de recepcion" del Ingreso. Accesible tambien al
   * responsable_almacen (que registra ingresos), a diferencia del CRUD completo.
   */
  async solicitadores() {
    return this.prisma.usuario.findMany({
      where: { rol: Rol.solicitador, activo: true },
      select: { id: true, nombre: true, usuario: true },
      orderBy: { nombre: 'asc' },
    });
  }

  /**
   * Quien aprueba los pedidos de una unidad: su `aprobador` ACTIVO (hay uno solo,
   * lo garantiza el indice unico parcial `uq_aprobador_por_unidad`). Devuelve
   * null si la unidad no tiene ninguno — caso real: el aprobador se dio de baja
   * y todavia no se designo el reemplazo. Ahi los pedidos esperan (no hay
   * suplencia, decision del encargado), y avisarlo ANTES de enviar le ahorra al
   * solicitante preguntarse por que su pedido no avanza.
   *
   * Si el titular de ese aprobador es la MISMA persona que pide (el jefe que
   * pide para si), el pedido lo resuelve el administrador: devuelve a ese.
   */
  async aprobadorDe(solicitanteId: number, personaId: number) {
    // El que tiene asignado, o el de su unidad (o en quien la unidad delega).
    const encontrado = await aprobadorDeSolicitante(this.prisma, solicitanteId);
    const aprobador = encontrado?.activo ? encontrado : null;
    if (aprobador?.personaId === personaId) {
      const resolutor = await resolutorDeConflicto(this.prisma);
      return resolutor
        ? { id: resolutor.id, nombre: resolutor.nombre, cargo: resolutor.cargo }
        : null;
    }
    return aprobador
      ? { id: aprobador.id, nombre: aprobador.nombre, cargo: aprobador.cargo }
      : null;
  }

  async update(
    id: number,
    dto: UpdateUsuarioDto,
    actingUser: AuthenticatedUser,
  ) {
    const existente = await this.prisma.usuario.findUnique({
      where: { id },
      include: { almacenesObservados: { select: { almacenId: true } } },
    });
    if (!existente) {
      throw new NotFoundException(`No existe el usuario con id ${id}`);
    }

    const rolFinal = dto.rol ?? existente.rol;
    const activoFinal = dto.activo ?? existente.activo;
    const esPropiaCuenta = id === actingUser.id;

    // Editar es exclusivo del super_admin (el controlador ya lo garantiza con
    // @Roles); acá solo queda la unica restriccion que rige incluso para el
    // super_admin: nadie se desactiva a si mismo.
    if (esPropiaCuenta && !activoFinal) {
      throw new ForbiddenException('No podés desactivar tu propia cuenta.');
    }

    // El super_admin es unico y el unico que gestiona usuarios: si su cuenta
    // pasara a otro rol, nadie podria crear otro (2026-10-30, pedido del
    // usuario). Mismo razonamiento que no poder desactivarse.
    if (existente.rol === Rol.super_admin && rolFinal !== Rol.super_admin) {
      throw new ForbiddenException(
        'El rol del super administrador no se puede cambiar.',
      );
    }

    if (dto.usuario && dto.usuario !== existente.usuario) {
      await this.validarUsernameLibre(dto.usuario);
    }
    await this.validarCambioDeCategoria(id, existente.rol, rolFinal);
    // «Nueva persona» en el selector Titular del formulario (2026-12-08): el
    // cambio de titular va en la MISMA edición, no en un diálogo aparte.
    const nuevoTitular = dto.nuevoTitular === true;
    if (nuevoTitular) {
      if (!ROLES_DE_PUESTO.includes(existente.rol)) {
        throw new BadRequestException(
          'Esta cuenta es personal: no cambia de titular. Si es otra persona, dala de baja y creá una cuenta nueva.',
        );
      }
      if (!dto.ci || !dto.nombre) {
        throw new BadRequestException(
          'Para el nuevo titular hacen falta nombre y CI.',
        );
      }
    } else {
      await this.exigirCorreccionExplicita(existente, dto);
    }

    await this.validarSuperAdminUnico(rolFinal, id);
    await this.validarAdminUnico(rolFinal, activoFinal, id);

    const campos = this.resolverCamposPorRol(rolFinal, dto, {
      unidadId: existente.unidadId,
      almacenId: existente.almacenId,
      observados: existente.almacenesObservados.map((o) => o.almacenId),
    });
    const cargo = this.resolverCargo(rolFinal, dto.cargo, existente.cargo);

    // Las referencias se validan SOLO si cambian (o si la cuenta se esta
    // reactivando): reenviar la unidad que ya tenia se acepta aunque hoy este
    // inactiva. Si no, a un usuario cuya unidad se dio de baja no se le podia
    // corregir ni el nombre (2026-11-18). Misma regla que los ingresos.
    const reactivando = activoFinal && !existente.activo;
    const yaObservados = new Set(
      existente.almacenesObservados.map((o) => o.almacenId),
    );
    await this.validarReferencias({
      unidadId:
        reactivando || campos.unidadId !== existente.unidadId
          ? campos.unidadId
          : null,
      almacenId:
        reactivando || campos.almacenId !== existente.almacenId
          ? campos.almacenId
          : null,
      observados: campos.observados.filter(
        (a) => reactivando || !yaObservados.has(a),
      ),
    });
    await this.validarUnicidadRol(rolFinal, campos, activoFinal, id);
    if (existente.rol === Rol.aprobador && rolFinal !== Rol.aprobador) {
      await this.validarSinSolicitadoresAsignados(id);
    }
    const cambiaRolOUnidad =
      rolFinal !== existente.rol || campos.unidadId !== existente.unidadId;
    const aprobadorId = await this.resolverAprobadorAsignado({
      rol: rolFinal,
      unidadId: campos.unidadId,
      activo: activoFinal,
      pedido: dto.aprobadorId,
      actual: existente.aprobadorId,
      persona: { id: existente.personaId, ci: null },
      exigirUnidad:
        cambiaRolOUnidad || reactivando || dto.aprobadorId !== undefined,
    });
    if (
      rolFinal === Rol.aprobador &&
      activoFinal &&
      (cambiaRolOUnidad || reactivando || nuevoTitular)
    ) {
      await this.validarSinPedidosPropios(
        campos.unidadId,
        nuevoTitular
          ? { id: null, ci: dto.ci! }
          : { id: existente.personaId, ci: null },
      );
    }

    // Un titular nuevo entra con la contraseña inicial (la del anterior no es
    // suya) y las sesiones del que sale mueren (`tokenVersion`).
    const password = nuevoTitular
      ? await bcrypt.hash(await this.claveInicial(), 10)
      : dto.password
        ? await bcrypt.hash(dto.password, 10)
        : undefined;

    await this.prisma.$transaction(async (tx) => {
      if (nuevoTitular) {
        await this.abrirTitular(tx, id, existente.personaId, {
          ci: dto.ci!,
          nombre: dto.nombre!,
          cargo,
          motivo: dto.motivoTitular,
          actingUser,
          rol: rolFinal,
          almacenId: campos.almacenId,
          conteoFisicoEntregaId: dto.conteoFisicoEntregaId,
          supervisadoPor: dto.supervisadoPor,
        });
      } else {
        // Nombre y CI son de la PERSONA: corregirlos rige en todas sus
        // cuentas. No es cambiar de persona (eso es «Nueva persona»).
        await this.corregirPersona(tx, existente.personaId, dto);
      }
      // El cargo es el del titular en ESTE puesto: se corrige tambien en su
      // asignacion vigente, que es lo que muestra el historial.
      if (!nuevoTitular && cargo !== existente.cargo) {
        await tx.asignacionUsuario.updateMany({
          where: { usuarioId: id, hasta: null },
          data: { cargo },
        });
      }
      await tx.usuario.update({
        where: { id },
        data: {
          // `cargo` se recalcula siempre: al cambiar de rol puede pasar a ser
          // requerido (o dejar de serlo) sin que el cliente lo mande.
          cargo,
          ...(dto.usuario !== undefined ? { usuario: dto.usuario } : {}),
          // Una contraseña puesta por el super_admin se la DIERON, igual que la
          // inicial: queda marcada. Salvo que se la esté poniendo a sí mismo.
          ...(password
            ? {
                password,
                conClaveInicial: nuevoTitular || id !== actingUser.id,
              }
            : {}),
          ...(nuevoTitular ? { tokenVersion: { increment: 1 } } : {}),
          rol: rolFinal,
          activo: activoFinal,
          unidadId: campos.unidadId,
          almacenId: campos.almacenId,
          aprobadorId,
        },
      });
      // Reconciliar los almacenes observados (reemplazo del conjunto).
      await tx.usuarioAlmacenObservado.deleteMany({ where: { usuarioId: id } });
      if (campos.observados.length > 0) {
        await tx.usuarioAlmacenObservado.createMany({
          data: campos.observados.map((almacenId) => ({
            usuarioId: id,
            almacenId,
          })),
        });
      }
    });

    return this.findOne(id);
  }

  /** Baja logica: desactiva al usuario (libera su cupo de rol unico). Nunca se borra. */
  async remove(id: number, actingUser: AuthenticatedUser) {
    if (id === actingUser.id) {
      throw new ForbiddenException('No podés desactivar tu propia cuenta.');
    }

    const existente = await this.prisma.usuario.findUnique({
      where: { id },
      select: { id: true, activo: true, rol: true },
    });
    if (!existente) {
      throw new NotFoundException(`No existe el usuario con id ${id}`);
    }
    if (existente.activo) {
      await this.prisma.usuario.update({
        where: { id },
        data: { activo: false },
      });
    }
    return this.findOne(id);
  }

  /**
   * Reactiva (inverso de la baja logica). A diferencia de `remove`, no hace
   * falta bloquear la propia cuenta (reactivarse a uno mismo no tiene el
   * riesgo de quedarse afuera).
   */
  async activar(id: number) {
    const existente = await this.prisma.usuario.findUnique({
      where: { id },
      select: {
        id: true,
        activo: true,
        rol: true,
        unidadId: true,
        almacenId: true,
        personaId: true,
      },
    });
    if (!existente) {
      throw new NotFoundException(`No existe el usuario con id ${id}`);
    }
    if (!existente.activo) {
      // Su unidad o su almacen pudieron darse de baja mientras tanto: un
      // almacen solo se cierra sin usuarios activos, y reactivar a uno de los
      // suyos le saltaba esa regla (2026-11-18).
      await this.validarReferencias({
        unidadId: existente.unidadId,
        almacenId: existente.almacenId,
        observados: [],
      });
      // El cupo de rol unico (aprobador por unidad, responsable por almacen)
      // pudo haberse ocupado mientras esta cuenta estaba inactiva.
      await this.validarUnicidadRol(
        existente.rol,
        {
          unidadId: existente.unidadId,
          almacenId: existente.almacenId,
          observados: [],
        },
        true,
        id,
      );
      // Mismo motivo: si mientras tanto se creo un super_admin nuevo (el
      // unico camino posible, porque nadie puede desactivarse a si mismo),
      // reactivar esta cuenta dejaria dos activos a la vez.
      await this.validarSuperAdminUnico(existente.rol, id);
      await this.validarAdminUnico(existente.rol, true, id);
      if (existente.rol === Rol.aprobador) {
        await this.validarSinPedidosPropios(existente.unidadId, {
          id: existente.personaId,
          ci: null,
        });
      }
      await this.prisma.usuario.update({
        where: { id },
        data: { activo: true },
      });
    }
    return this.findOne(id);
  }

  // ---------------------------------------------------------------------------
  // Titulares (2026-12-07)
  // ---------------------------------------------------------------------------

  /**
   * Pasa una cuenta de PUESTO a otra persona. En una transaccion: cierra la
   * asignacion vigente, abre la nueva, pone el nombre y el cargo del nuevo
   * titular, vuelve la contraseña a la inicial y sube `tokenVersion`, que
   * invalida las sesiones abiertas de la persona saliente (si no, seguiria
   * entrando hasta 7 dias con su refresh token).
   *
   * Los pedidos pendientes siguen en la cuenta: los atiende la persona nueva
   * sin hacer nada. Lo ya firmado no cambia: los documentos apuntan a la
   * asignacion de quien actuo.
   */
  async cambiarTitular(
    id: number,
    dto: CambiarTitularDto,
    actingUser: AuthenticatedUser,
  ) {
    const existente = await this.prisma.usuario.findUnique({
      where: { id },
      select: {
        id: true,
        rol: true,
        personaId: true,
        unidadId: true,
        almacenId: true,
        activo: true,
      },
    });
    if (!existente) {
      throw new NotFoundException(`No existe el usuario con id ${id}`);
    }
    if (!ROLES_DE_PUESTO.includes(existente.rol)) {
      throw new BadRequestException(
        'Esta cuenta es personal: no cambia de titular. Si es otra persona, dala de baja y creá una cuenta nueva.',
      );
    }
    if (existente.rol === Rol.aprobador && existente.activo) {
      await this.validarSinPedidosPropios(existente.unidadId, {
        id: null,
        ci: dto.ci,
      });
    }
    const cargo = this.resolverCargo(existente.rol, dto.cargo, null);
    const password = await bcrypt.hash(await this.claveInicial(), 10);

    await this.prisma.$transaction(async (tx) => {
      await this.abrirTitular(tx, id, existente.personaId, {
        ci: dto.ci,
        nombre: dto.nombre,
        cargo,
        motivo: dto.motivo,
        actingUser,
        rol: existente.rol,
        almacenId: existente.almacenId,
        conteoFisicoEntregaId: dto.conteoFisicoEntregaId,
        supervisadoPor: dto.supervisadoPor,
      });
      await tx.usuario.update({
        where: { id },
        data: {
          cargo,
          password,
          conClaveInicial: true,
          tokenVersion: { increment: 1 },
        },
      });
    });

    return this.findOne(id);
  }

  /**
   * Cierra la asignación vigente y abre la de la persona nueva (la de ese CI, o
   * una nueva), y pasa la cuenta a ella. Lo usan «cambiar titular» y la
   * edición con «Nueva persona». La contraseña y `tokenVersion` los pone quien
   * llama, junto con el resto de su update.
   */
  private async abrirTitular(
    tx: Prisma.TransactionClient,
    usuarioId: number,
    personaActualId: number,
    datos: {
      ci: string;
      nombre: string;
      cargo: string | null;
      motivo?: string | null;
      actingUser: AuthenticatedUser;
      // Inventario de entrega del cargo (Manual 5.7). Solo rige para
      // `responsable_almacen`: es el unico rol de puesto con almacen y, por
      // lo tanto, con un Conteo Fisico contra el cual verificarlo.
      rol: Rol;
      almacenId: number | null;
      conteoFisicoEntregaId?: number | null;
      supervisadoPor?: string | null;
    },
  ) {
    const persona = await this.resolverPersona(tx, datos.ci, datos.nombre);
    if (persona.id === personaActualId) {
      throw new BadRequestException(
        `${persona.nombre} ya es el titular de esta cuenta`,
      );
    }
    const esEntregaDeAlmacen = datos.rol === Rol.responsable_almacen;
    if (esEntregaDeAlmacen && datos.conteoFisicoEntregaId != null) {
      const conteo = await tx.conteoFisico.findUnique({
        where: { id: datos.conteoFisicoEntregaId },
        select: { almacenId: true },
      });
      if (!conteo || conteo.almacenId !== datos.almacenId) {
        throw new BadRequestException(
          'El conteo físico de entrega debe ser de este almacén',
        );
      }
    }
    // La de quien hace el cambio, ANTES de cerrar nada: si el super_admin
    // cambia el titular de su propia cuenta, firma el que sale.
    const asignadoPor = await asignacionVigente(tx, datos.actingUser.id);
    const ahora = new Date();

    await tx.asignacionUsuario.updateMany({
      where: { usuarioId, hasta: null },
      data: { hasta: ahora },
    });
    await tx.asignacionUsuario.create({
      data: {
        usuarioId,
        personaId: persona.id,
        cargo: datos.cargo,
        desde: ahora,
        motivo: datos.motivo?.trim() ? aMayusculas(datos.motivo) : null,
        asignadoPorAsignacionId: asignadoPor,
        ...(esEntregaDeAlmacen
          ? {
              conteoFisicoEntregaId: datos.conteoFisicoEntregaId ?? null,
              supervisadoPor: datos.supervisadoPor?.trim()
                ? aMayusculas(datos.supervisadoPor)
                : null,
            }
          : {}),
      },
    });
    await tx.usuario.update({
      where: { id: usuarioId },
      data: { personaId: persona.id, nombre: persona.nombre },
    });
  }

  /** Quienes ocuparon la cuenta, del actual al primero. */
  async titulares(id: number) {
    const existe = await this.prisma.usuario.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!existe) {
      throw new NotFoundException(`No existe el usuario con id ${id}`);
    }
    const filas = await this.prisma.asignacionUsuario.findMany({
      where: { usuarioId: id },
      select: {
        id: true,
        cargo: true,
        desde: true,
        hasta: true,
        motivo: true,
        persona: { select: { id: true, nombre: true, ci: true } },
        asignadoPorAsignacion: FIRMA,
        // Inventario de entrega del cargo (Manual 5.7), solo en
        // `responsable_almacen` (ver `abrirTitular`).
        supervisadoPor: true,
        conteoFisicoEntrega: {
          select: { id: true, numero: true, gestion: true },
        },
      },
      orderBy: [{ desde: 'desc' }, { id: 'desc' }],
    });
    return conFirmantes(filas);
  }

  /**
   * Busca una persona por CI, para que el formulario la reconozca al tipear el
   * CI (llena el nombre y dice que cuentas tiene). `null` si no existe.
   */
  async personaPorCi(ci: string) {
    return this.prisma.persona.findUnique({
      where: { ci: normalizarCi(ci) },
      select: {
        id: true,
        nombre: true,
        ci: true,
        cuentas: {
          select: { id: true, usuario: true, rol: true, activo: true },
          orderBy: { id: 'asc' },
        },
      },
    });
  }

  // ---------------------------------------------------------------------------
  // Contraseña inicial (2026-10-29)
  // ---------------------------------------------------------------------------

  /**
   * Datos de acceso para copiar y mandar por WhatsApp o correo (el ícono junto
   * al usuario en la tabla). La contraseña va SOLO si la cuenta todavía tiene
   * la inicial VIGENTE; si no, `null` y la pantalla copia sin ella.
   *
   * Se compara contra el hash y no se confía en `conClaveInicial`: la marca
   * no distingue si la inicial cambió después de crear la cuenta (la cuenta
   * conserva la vieja), ni una contraseña puesta por el super_admin al editar.
   * Revelarla no filtra nada: es la inicial, que quien consulta (solo el
   * super_admin) ya puede ver.
   */
  async credenciales(id: number) {
    const usuario = await this.prisma.usuario.findUnique({
      where: { id },
      select: { usuario: true, password: true, conClaveInicial: true },
    });
    if (!usuario) {
      throw new NotFoundException(`No existe el usuario con id ${id}`);
    }
    const inicial = await this.claveInicial();
    const tieneLaInicial =
      usuario.conClaveInicial &&
      (await bcrypt.compare(inicial, usuario.password));
    return {
      usuario: usuario.usuario,
      claveInicial: tieneLaInicial ? inicial : null,
    };
  }

  /**
   * Vuelve la contraseña de un usuario a la INICIAL: es la salida para «me
   * olvidé la contraseña» sin que nadie tenga que inventar una. La propia no:
   * para eso está «Cambiar contraseña».
   */
  async restablecerClave(id: number, actingUser: AuthenticatedUser) {
    if (id === actingUser.id) {
      throw new BadRequestException(
        'Tu propia contraseña se cambia desde «Cambiar contraseña», en tu menú de usuario.',
      );
    }
    const existente = await this.prisma.usuario.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!existente) {
      throw new NotFoundException(`No existe el usuario con id ${id}`);
    }
    await this.prisma.usuario.update({
      where: { id },
      data: {
        password: await bcrypt.hash(await this.claveInicial(), 10),
        conClaveInicial: true,
      },
    });
    return this.findOne(id);
  }

  /**
   * La contraseña inicial vigente, para mostrársela al super_admin (tiene que
   * dársela al usuario nuevo) y con quién la cambió por última vez.
   */
  async obtenerClaveInicial() {
    return this.prisma.configuracionSistema.findUniqueOrThrow({
      where: { id: 1 },
      select: {
        claveInicial: true,
        updatedAt: true,
        actualizadoPor: { select: { id: true, nombre: true } },
      },
    });
  }

  /**
   * Cambia la contraseña inicial. Rige para las cuentas que se creen o
   * restablezcan DE ACÁ EN ADELANTE: las que ya la tienen pendiente de cambio
   * conservan la anterior (está hasheada en cada cuenta, no se puede
   * «re-aplicar» sin pisar algo).
   */
  async actualizarClaveInicial(
    claveInicial: string,
    actingUser: AuthenticatedUser,
  ) {
    await this.prisma.configuracionSistema.update({
      where: { id: 1 },
      data: { claveInicial, actualizadoPorId: actingUser.id },
    });
    return this.obtenerClaveInicial();
  }

  private async claveInicial(): Promise<string> {
    return (await this.obtenerClaveInicial()).claveInicial;
  }

  // ---------------------------------------------------------------------------
  // Personas
  // ---------------------------------------------------------------------------

  /**
   * La persona de ese CI: la existente o una nueva. Si ya existe, el nombre
   * tiene que coincidir — un CI mal tipeado que coincide con otra persona la
   * ligaria en silencio a una cuenta que no es suya.
   */
  private async resolverPersona(
    tx: Prisma.TransactionClient,
    ci: string,
    nombre: string,
  ) {
    const ciNorm = normalizarCi(ci);
    const nombreNorm = aMayusculas(nombre);
    const existente = await tx.persona.findUnique({
      where: { ci: ciNorm },
      select: { id: true, nombre: true },
    });
    if (existente) {
      if (existente.nombre !== nombreNorm) {
        throw new ConflictException(
          `El CI ${ciNorm} ya está registrado a nombre de ${existente.nombre}. Si es esa persona, usá ese nombre; si no, revisá el CI.`,
        );
      }
      return existente;
    }
    return tx.persona.create({
      data: { ci: ciNorm, nombre: nombreNorm },
      select: { id: true, nombre: true },
    });
  }

  /**
   * En una cuenta de PUESTO, editar nombre o CI de un titular ya identificado
   * (con CI) se toma como corrección SOLO si se dice explícitamente
   * (`corregirPersona`). Si no, lo más probable es que el puesto haya pasado a
   * otra persona y eso es «Cambiar titular», que deja historial (2026-12-08:
   * se editó un titular y se perdió quién había ocupado el puesto). Una cuenta
   * sin CI (las que siembra el seed con «APROBADOR X») se completa libremente:
   * ese nombre no es de nadie.
   */
  private async exigirCorreccionExplicita(
    existente: { rol: Rol; personaId: number },
    dto: UpdateUsuarioDto,
  ) {
    if (!ROLES_DE_PUESTO.includes(existente.rol) || dto.corregirPersona) {
      return;
    }
    const persona = await this.prisma.persona.findUnique({
      where: { id: existente.personaId },
      select: { nombre: true, ci: true },
    });
    if (!persona?.ci) return;
    const cambiaNombre =
      dto.nombre !== undefined && aMayusculas(dto.nombre) !== persona.nombre;
    const cambiaCi =
      dto.ci !== undefined && normalizarCi(dto.ci) !== persona.ci;
    if (cambiaNombre || cambiaCi) {
      throw new ConflictException(
        `Esta cuenta es de un puesto y hoy la ocupa ${persona.nombre}. Si pasa a otra persona, elegí «Nueva persona» en Titular (queda el historial); si es un error de tipeo, elegí «Mismo titular».`,
      );
    }
  }

  /**
   * Corrige nombre y/o CI de una persona y copia el nombre a TODAS sus cuentas
   * (`Usuario.nombre` es una copia del titular). Lo ya firmado lo muestra
   * corregido tambien: es la misma persona, no otra.
   */
  private async corregirPersona(
    tx: Prisma.TransactionClient,
    personaId: number,
    dto: { nombre?: string; ci?: string },
  ) {
    const data: { nombre?: string; ci?: string } = {};
    if (dto.nombre !== undefined) data.nombre = aMayusculas(dto.nombre);
    if (dto.ci !== undefined) {
      const ci = normalizarCi(dto.ci);
      const otra = await tx.persona.findFirst({
        where: { ci, id: { not: personaId } },
        select: { nombre: true },
      });
      if (otra) {
        throw new ConflictException(
          `El CI ${ci} ya pertenece a ${otra.nombre}. Si esta cuenta pasa a esa persona, elegí «Nueva persona» en Titular.`,
        );
      }
      data.ci = ci;
    }
    if (Object.keys(data).length === 0) return;
    await tx.persona.update({ where: { id: personaId }, data });
    if (data.nombre) {
      await tx.usuario.updateMany({
        where: { personaId },
        data: { nombre: data.nombre },
      });
    }
  }

  // ---------------------------------------------------------------------------
  // Validaciones
  // ---------------------------------------------------------------------------

  /**
   * Una cuenta PERSONAL que ya pidio material no pasa a ser de puesto: el dia
   * que cambiara de titular, sus pedidos (que leen el nombre de la cuenta)
   * mostrarian a la persona nueva como solicitante. Para eso, una cuenta nueva.
   */
  private async validarCambioDeCategoria(
    id: number,
    rolActual: Rol,
    rolNuevo: Rol,
  ) {
    if (
      ROLES_DE_PUESTO.includes(rolActual) ||
      !ROLES_DE_PUESTO.includes(rolNuevo)
    ) {
      return;
    }
    const [pedidos, recepciones] = await Promise.all([
      this.prisma.egreso.count({ where: { solicitanteId: id } }),
      this.prisma.ingreso.count({ where: { responsableConformidadId: id } }),
    ]);
    if (pedidos + recepciones > 0) {
      throw new ConflictException(
        'Esta cuenta personal ya figura en pedidos o ingresos: no puede pasar a ser una cuenta de puesto. Creá una cuenta nueva para el puesto.',
      );
    }
  }

  /**
   * Solo puede existir un super_admin en todo el sistema (mismo criterio que
   * el bootstrap del seed: busca CUALQUIER super_admin, activo o no). Es lo
   * que hace inofensivo que nadie mas pueda gestionar esa cuenta: si se
   * permitiera un segundo, un super_admin inactivo dejaria al otro sin forma
   * de reactivarlo salvo por acceso directo a la base.
   */
  private async validarSuperAdminUnico(rol: Rol, excluirId?: number) {
    if (rol !== Rol.super_admin) return;
    const existe = await this.prisma.usuario.findFirst({
      where: {
        rol: Rol.super_admin,
        ...(excluirId ? { id: { not: excluirId } } : {}),
      },
      select: { id: true },
    });
    if (existe) {
      throw new ConflictException(
        'Ya existe un super_admin en el sistema; no se puede crear otro.',
      );
    }
  }

  /**
   * Solo puede haber un `admin` ACTIVO a la vez (2026-10-12, pedido del
   * usuario) — a diferencia de `validarSuperAdminUnico`, acá alcanza con
   * mirar los activos: un admin siempre puede ser reactivado o reemplazado
   * por el super_admin (nunca hay riesgo de quedar sin nadie que lo pueda
   * tocar, como sí pasaba con el super_admin), así que no hace falta la
   * regla más estricta de "ningún otro registro, esté activo o no". Por eso
   * sigue el mismo patrón que `ROLES_UNICOS_POR_UNIDAD`/`_POR_ALMACEN`: solo
   * corre cuando el resultado de la operación deja la cuenta activa.
   */
  private async validarAdminUnico(
    rol: Rol,
    activo: boolean,
    excluirId?: number,
  ) {
    if (rol !== Rol.admin || !activo) return;
    const existe = await this.prisma.usuario.findFirst({
      where: {
        rol: Rol.admin,
        activo: true,
        ...(excluirId ? { id: { not: excluirId } } : {}),
      },
      select: { id: true, usuario: true },
    });
    if (existe) {
      throw new ConflictException(
        `Ya hay un admin activo (usuario "${existe.usuario}"); da de baja esa cuenta antes de activar o crear otra.`,
      );
    }
  }

  private async validarUsernameLibre(usuario: string) {
    const existe = await this.prisma.usuario.findUnique({
      where: { usuario },
      select: { id: true },
    });
    if (existe) {
      throw new ConflictException(`El usuario "${usuario}" ya esta en uso`);
    }
  }

  /**
   * Cargo final del usuario, ya en mayusculas. Es obligatorio para todos los
   * roles operativos; los administrativos (super_admin/admin) pueden no tenerlo.
   * En update, `undefined` significa "no lo mandaron" y se conserva el existente.
   */
  private resolverCargo(
    rol: Rol,
    entrada: string | null | undefined,
    existente: string | null,
  ): string | null {
    const valor = entrada !== undefined ? entrada : existente;
    const cargo = valor ? aMayusculas(valor) : null;

    if (!cargo && !ROLES_SIN_CARGO.includes(rol)) {
      throw new BadRequestException(`El rol ${rol} requiere un cargo`);
    }
    return cargo;
  }

  /**
   * Determina los valores finales de unidadId/almacenId/observados segun el rol.
   * - Rechaza campos prohibidos que se hayan enviado explicitamente.
   * - Exige los campos requeridos por el rol (tomando el valor enviado o el existente).
   */
  private resolverCamposPorRol(
    rol: Rol,
    entrada: {
      unidadId?: number | null;
      almacenId?: number | null;
      almacenesObservados?: number[];
    },
    existente: CamposRol | null,
  ): CamposRol {
    const requiereUnidad = ROLES_CON_UNIDAD.includes(rol);
    const requiereAlmacen = ROLES_CON_ALMACEN.includes(rol);
    const permiteObservados = rol === Rol.observador_almacen;

    if (!requiereUnidad && entrada.unidadId != null) {
      throw new BadRequestException(`El rol ${rol} no lleva unidad`);
    }
    if (!requiereAlmacen && entrada.almacenId != null) {
      throw new BadRequestException(`El rol ${rol} no lleva almacen`);
    }
    if (
      !permiteObservados &&
      entrada.almacenesObservados &&
      entrada.almacenesObservados.length > 0
    ) {
      throw new BadRequestException(
        'Solo el rol observador_almacen puede tener almacenes observados',
      );
    }

    const unidadId = requiereUnidad
      ? entrada.unidadId !== undefined
        ? entrada.unidadId
        : (existente?.unidadId ?? null)
      : null;
    const almacenId = requiereAlmacen
      ? entrada.almacenId !== undefined
        ? entrada.almacenId
        : (existente?.almacenId ?? null)
      : null;

    if (requiereUnidad && unidadId == null) {
      throw new BadRequestException(`El rol ${rol} requiere una unidad`);
    }
    if (requiereAlmacen && almacenId == null) {
      throw new BadRequestException(`El rol ${rol} requiere un almacen`);
    }

    let observados: number[] = [];
    if (permiteObservados) {
      observados =
        entrada.almacenesObservados !== undefined
          ? entrada.almacenesObservados
          : (existente?.observados ?? []);
    }

    return { unidadId, almacenId, observados };
  }

  /** Verifica que la unidad, el almacen y los almacenes observados existan y esten activos. */
  private async validarReferencias(campos: CamposRol) {
    if (campos.unidadId != null) {
      const unidad = await this.prisma.unidad.findUnique({
        where: { id: campos.unidadId },
        select: { activo: true },
      });
      if (!unidad) {
        throw new BadRequestException(
          `No existe la unidad con id ${campos.unidadId}`,
        );
      }
      if (!unidad.activo) {
        throw new BadRequestException(
          `La unidad con id ${campos.unidadId} esta inactiva`,
        );
      }
    }

    const almacenesARevisar = new Set<number>();
    if (campos.almacenId != null) almacenesARevisar.add(campos.almacenId);
    campos.observados.forEach((a) => almacenesARevisar.add(a));

    if (almacenesARevisar.size > 0) {
      const encontrados = await this.prisma.almacen.findMany({
        where: { id: { in: [...almacenesARevisar] } },
        select: { id: true, activo: true },
      });
      const porId = new Map(encontrados.map((a) => [a.id, a.activo]));
      for (const almacenId of almacenesARevisar) {
        if (!porId.has(almacenId)) {
          throw new BadRequestException(
            `No existe el almacen con id ${almacenId}`,
          );
        }
        if (!porId.get(almacenId)) {
          throw new BadRequestException(
            `El almacen con id ${almacenId} esta inactivo`,
          );
        }
      }
    }
  }

  /**
   * «Sus pedidos los aprueba» (2026-12-08, pedido del usuario): quién aprueba
   * los pedidos de un SOLICITADOR. Por defecto el aprobador de su unidad (o el
   * de la unidad en la que delega) y se guarda null. Hay que elegir otro
   * cuando ese no sirve:
   *  - es la MISMA persona (Pedro, titular de `aprob.upgi`, pide en UPGI con su
   *    cuenta de solicitador): nadie aprueba lo propio. Esto se exige SIEMPRE;
   *  - la unidad no tiene aprobador: se exige al crear y cuando cambian el rol,
   *    la unidad o el propio campo (`exigirUnidad`). Fuera de eso, un aprobador
   *    que falta un tiempo no obliga a tocar cada cuenta: los pedidos esperan.
   * Elegir al mismo de la unidad se guarda como null (no es una excepción).
   * Devuelve lo que va en `aprobadorId`.
   */
  private async resolverAprobadorAsignado(args: {
    rol: Rol;
    unidadId: number | null;
    activo: boolean;
    /** Lo que mandó el cliente: undefined = no lo tocó. */
    pedido: number | null | undefined;
    actual: number | null;
    persona: { id: number | null; ci: string | null };
    exigirUnidad: boolean;
  }): Promise<number | null> {
    if (args.rol !== Rol.solicitador) {
      if (args.pedido != null) {
        throw new BadRequestException(
          'Solo una cuenta de solicitador lleva «Sus pedidos los aprueba»',
        );
      }
      return null;
    }
    const deUnidad =
      args.unidadId == null
        ? null
        : await aprobadorDeUnidad(this.prisma, args.unidadId);
    const personaId = await this.personaIdDe(args.persona);
    // Elegir al mismo de la unidad no es una excepción: se guarda null y rige
    // la regla de la unidad (que también mira si es la misma persona).
    let elegido = args.pedido === undefined ? args.actual : args.pedido;
    if (deUnidad && elegido === deUnidad.id) elegido = null;

    if (elegido != null) {
      const cuenta = await this.prisma.usuario.findUnique({
        where: { id: elegido },
        select: { rol: true, activo: true, usuario: true, personaId: true },
      });
      if (!cuenta || cuenta.rol !== Rol.aprobador) {
        throw new BadRequestException(
          'La cuenta elegida en «Sus pedidos los aprueba» no es de un aprobador',
        );
      }
      if (elegido !== args.actual && !cuenta.activo) {
        throw new BadRequestException(
          `«${cuenta.usuario}» está dado de baja: elegí un aprobador activo`,
        );
      }
      if (personaId != null && cuenta.personaId === personaId) {
        throw new BadRequestException(
          `«${cuenta.usuario}» es la misma persona: nadie aprueba sus propios pedidos`,
        );
      }
      return elegido;
    }

    if (!args.activo) return null;
    if (deUnidad && personaId != null && deUnidad.personaId === personaId) {
      throw new BadRequestException(
        `Es la misma persona que «${deUnidad.usuario}», el aprobador de su unidad: elegí en «Sus pedidos los aprueba» otro aprobador para sus pedidos`,
      );
    }
    if (!deUnidad && args.exigirUnidad) {
      throw new BadRequestException(
        'Su unidad no tiene aprobador activo: elegí en «Sus pedidos los aprueba» quién aprueba los pedidos de esta cuenta',
      );
    }
    return null;
  }

  /**
   * El reverso de lo anterior: una persona que pasa a ser APROBADOR de una
   * unidad (alta, cambio de titular, de rol o de unidad, reactivación) y ya
   * pide en esa unidad —o en una que delega en ella— con su cuenta de
   * solicitador sin excepción, terminaría aprobando lo propio. Se frena y se
   * dice qué cuenta corregir primero.
   */
  private async validarSinPedidosPropios(
    unidadId: number | null,
    persona: { id: number | null; ci: string | null },
  ) {
    if (unidadId == null) return;
    const personaId = await this.personaIdDe(persona);
    if (personaId == null) return;
    const unidades = await unidadesQueAprueba(this.prisma, unidadId);
    const propia = await this.prisma.usuario.findFirst({
      where: {
        rol: Rol.solicitador,
        activo: true,
        personaId,
        aprobadorId: null,
        unidadId: { in: unidades },
      },
      select: { usuario: true, nombre: true },
    });
    if (propia) {
      throw new ConflictException(
        `${propia.nombre} también pide en esta unidad con la cuenta «${propia.usuario}» y terminaría aprobando sus propios pedidos. Primero editá «${propia.usuario}» y elegí otro aprobador en «Sus pedidos los aprueba».`,
      );
    }
  }

  /** Un aprobador que otros solicitadores tienen asignado no cambia de rol. */
  private async validarSinSolicitadoresAsignados(id: number) {
    const asignados = await this.prisma.usuario.findMany({
      where: { aprobadorId: id },
      select: { usuario: true },
      take: 5,
    });
    if (asignados.length > 0) {
      throw new ConflictException(
        `Esta cuenta aprueba los pedidos de ${asignados.map((u) => `«${u.usuario}»`).join(', ')}: asignales otro aprobador antes de cambiarle el rol.`,
      );
    }
  }

  /** La persona por id, o por CI si todavía no se resolvió (null si no existe). */
  private async personaIdDe(persona: {
    id: number | null;
    ci: string | null;
  }): Promise<number | null> {
    if (persona.id != null) return persona.id;
    if (!persona.ci) return null;
    const p = await this.prisma.persona.findUnique({
      where: { ci: normalizarCi(persona.ci) },
      select: { id: true },
    });
    return p?.id ?? null;
  }

  /**
   * Unicidad de roles (complementa los indices unicos parciales de la BD):
   * un aprobador activo por unidad y un responsable_almacen activo por almacen.
   * Solo aplica cuando el usuario queda ACTIVO.
   */
  private async validarUnicidadRol(
    rol: Rol,
    campos: CamposRol,
    activo: boolean,
    excluirId?: number,
  ) {
    if (!activo) return;
    const excluir = excluirId ? { id: { not: excluirId } } : {};

    // Una unidad que DELEGA la aprobación no lleva aprobador propio: habría
    // dos personas para el mismo pedido (2026-12-04).
    if (rol === Rol.aprobador && campos.unidadId != null) {
      const unidad = await this.prisma.unidad.findUnique({
        where: { id: campos.unidadId },
        select: { unidadAprobadora: { select: { nombre: true } } },
      });
      if (unidad?.unidadAprobadora) {
        throw new ConflictException(
          `Los pedidos de esta unidad los aprueba «${unidad.unidadAprobadora.nombre}»: no lleva aprobador propio. Quitá la delegación en Unidades si querés asignarle uno`,
        );
      }
    }

    if (ROLES_UNICOS_POR_UNIDAD.includes(rol) && campos.unidadId != null) {
      const otro = await this.prisma.usuario.findFirst({
        where: { rol, activo: true, unidadId: campos.unidadId, ...excluir },
        select: { id: true, usuario: true },
      });
      if (otro) {
        throw new ConflictException(
          `La unidad ya tiene un ${rol} activo (usuario "${otro.usuario}")`,
        );
      }
    }

    if (ROLES_UNICOS_POR_ALMACEN.includes(rol) && campos.almacenId != null) {
      const otro = await this.prisma.usuario.findFirst({
        where: { rol, activo: true, almacenId: campos.almacenId, ...excluir },
        select: { id: true, usuario: true },
      });
      if (otro) {
        throw new ConflictException(
          `El almacen ya tiene un ${rol} activo (usuario "${otro.usuario}")`,
        );
      }
    }
  }
}
