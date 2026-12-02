import { Controller, Get } from '@nestjs/common';

import { Roles } from '../auth/decorators/roles.decorator';
import { Rol } from '../../generated/prisma/enums';
import { ScipaService } from './scipa.service';

/**
 * Datos del sistema SCIPA (producción de semillas), de solo lectura.
 *
 * Solo super_admin y admin: sus almacenes no son ninguno de los nuestros, así
 * que el responsable y el observador —que tienen alcance por almacén— no
 * tienen un «suyo» que mirar ahí. Si se quiere abrir, es este @Roles más
 * `scipaLeer` en `permisos.ts` del frontend.
 */
@Roles(Rol.super_admin, Rol.admin)
@Controller('scipa')
export class ScipaController {
  constructor(private readonly scipaService: ScipaService) {}

  /** Existencias por lote de la gestión activa de SCIPA. */
  @Get('existencias')
  existencias() {
    return this.scipaService.existencias();
  }
}
