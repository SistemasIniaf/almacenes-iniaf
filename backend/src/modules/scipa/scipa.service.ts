import {
  BadGatewayException,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

/**
 * Cliente de SCIPA, el sistema de PRODUCCIÓN DE SEMILLAS del INIAF (otro
 * sistema, en Laravel, con sus propios almacenes: Chachacomani, Zudañez,
 * Betanzos…). Expone una API REST de solo lectura con clave (`X-API-KEY`).
 *
 * Decisiones (2026-12-01):
 * - Se LEE en el momento, no se importa a nuestras tablas: el dato vivo es de
 *   SCIPA, y copiarlo como ingresos dejaría nuestro kardex desfasado con cada
 *   salida que registren allá.
 * - Lo llama el BACKEND, no el navegador: así la clave queda en el `.env` del
 *   servidor y nunca llega al cliente (y no hay problema de CORS).
 * - Sus almacenes NO son los nuestros (confirmado con el usuario): se muestran
 *   por su nombre, sin correspondencia.
 * - Hoy `getSaldos` devuelve solo la gestión ACTIVA de SCIPA (su vista filtra
 *   `gestiones.status = 1`) y no trae partida ni fuente. Para consolidar con los
 *   reportes propios hace falta resolver las dos cosas (pedido a su desarrollador).
 */

/** Una fila de `getSaldos`, tal como la manda SCIPA (números como texto). */
interface SaldoScipaCrudo {
  almacen: string;
  codigo_producto: string;
  lote_produccion: string | null;
  descripcion_producto: string;
  unidad_medida: string | null;
  inv_inicial_costo_unitario: string | number;
  inv_inicial_cantidad: string | number;
  ingresos_cantidad: string | number;
  salidas_cantidad: string | number;
  existencia_cantidad: string | number;
  inv_inicial_valor: string | number;
  ingresos_valor: string | number;
  salidas_valor: string | number;
  existencia_valor: string | number;
}

/** Una fila normalizada, con nuestros nombres y números de verdad. */
export interface ExistenciaScipa {
  almacen: string;
  codigo: string;
  lote: string;
  descripcion: string;
  unidadMedida: string;
  precio: number;
  cantInicial: number;
  cantEntradas: number;
  cantSalidas: number;
  cantFinal: number;
  valInicial: number;
  valEntradas: number;
  valSalidas: number;
  valFinal: number;
}

/** SCIPA está en la red interna: si no contesta en esto, no va a contestar. */
const TIMEOUT_MS = 15_000;

@Injectable()
export class ScipaService {
  private readonly logger = new Logger(ScipaService.name);

  constructor(private readonly config: ConfigService) {}

  async existencias() {
    const respuesta = await this.consultar<{
      total_registros?: number;
      saldos?: SaldoScipaCrudo[];
    }>('getSaldos');

    const saldos = respuesta?.saldos;
    if (!Array.isArray(saldos)) {
      throw new BadGatewayException(
        'SCIPA respondió con un formato inesperado (falta la lista de saldos)',
      );
    }

    return {
      consultadoEn: new Date().toISOString(),
      filas: saldos.map((s) => this.normalizar(s)),
    };
  }

  private normalizar(s: SaldoScipaCrudo): ExistenciaScipa {
    return {
      almacen: texto(s.almacen),
      codigo: texto(s.codigo_producto),
      lote: texto(s.lote_produccion),
      descripcion: texto(s.descripcion_producto),
      unidadMedida: texto(s.unidad_medida),
      precio: numero(s.inv_inicial_costo_unitario),
      cantInicial: numero(s.inv_inicial_cantidad),
      cantEntradas: numero(s.ingresos_cantidad),
      cantSalidas: numero(s.salidas_cantidad),
      cantFinal: numero(s.existencia_cantidad),
      valInicial: numero(s.inv_inicial_valor),
      valEntradas: numero(s.ingresos_valor),
      valSalidas: numero(s.salidas_valor),
      valFinal: numero(s.existencia_valor),
    };
  }

  /**
   * GET a un servicio de SCIPA. Traduce cada forma de fallar a un mensaje que
   * se pueda mostrar tal cual: 503 si falta configurarlo de nuestro lado, 502
   * si el problema es de SCIPA o de la red.
   */
  private async consultar<T>(servicio: string): Promise<T> {
    const base = this.config.get<string>('SCIPA_API_URL')?.trim();
    const clave = this.config.get<string>('SCIPA_API_KEY')?.trim();
    if (!base || !clave) {
      throw new ServiceUnavailableException(
        'La conexión con SCIPA no está configurada en el servidor (SCIPA_API_URL y SCIPA_API_KEY)',
      );
    }

    const url = `${base.replace(/\/+$/, '')}/${servicio}`;
    let res: Response;
    try {
      res = await fetch(url, {
        headers: { 'X-API-KEY': clave, Accept: 'application/json' },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch (error) {
      this.logger.warn(`SCIPA no respondió (${url}): ${String(error)}`);
      throw new BadGatewayException(
        'No se pudo conectar con SCIPA. Revisá que el servidor de SCIPA esté encendido y accesible desde la red.',
      );
    }

    if (res.status === 401) {
      throw new BadGatewayException(
        'SCIPA rechazó la clave de acceso (SCIPA_API_KEY)',
      );
    }

    let cuerpo: { success?: boolean; message?: string; data?: T };
    try {
      cuerpo = (await res.json()) as typeof cuerpo;
    } catch {
      throw new BadGatewayException(
        `SCIPA respondió algo que no es JSON (HTTP ${res.status})`,
      );
    }

    if (!res.ok || !cuerpo?.success) {
      throw new BadGatewayException(
        `SCIPA respondió con un error: ${cuerpo?.message ?? `HTTP ${res.status}`}`,
      );
    }
    return cuerpo.data as T;
  }
}

const texto = (valor: unknown) =>
  typeof valor === 'string'
    ? valor.trim()
    : typeof valor === 'number'
      ? String(valor)
      : '';

/** SCIPA manda los números como texto ("1980.00"); un vacío vale 0. */
const numero = (valor: unknown) => {
  const n = Number(valor);
  return Number.isFinite(n) ? n : 0;
};
