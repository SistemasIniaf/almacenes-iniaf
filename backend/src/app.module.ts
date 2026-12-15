import { PrismaModule } from './prisma/prisma.module';

import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';

import { ConfigModule } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';

import { AlmacenesModule } from './modules/almacenes/almacenes.module';
import { AuthModule } from './modules/auth/auth.module';
import { BajasModule } from './modules/bajas/bajas.module';
import { CierresModule } from './modules/cierres/cierres.module';
import { ConteosFisicosModule } from './modules/conteos-fisicos/conteos-fisicos.module';
import { EgresosModule } from './modules/egresos/egresos.module';
import { FuentesFinanciamientoModule } from './modules/fuentes-financiamiento/fuentes-financiamiento.module';
import { IngresosModule } from './modules/ingresos/ingresos.module';
import { ItemsModule } from './modules/items/items.module';
import { KardexModule } from './modules/kardex/kardex.module';
import { LogosModule } from './modules/logos/logos.module';
import { PartidasModule } from './modules/partidas/partidas.module';
import { ProveedoresModule } from './modules/proveedores/proveedores.module';
import { StockModule } from './modules/stock/stock.module';
import { SaldosInicialesModule } from './modules/saldos-iniciales/saldos-iniciales.module';
import { ScipaModule } from './modules/scipa/scipa.module';
import { TraspasosModule } from './modules/traspasos/traspasos.module';
import { UnidadesModule } from './modules/unidades/unidades.module';
import { UsuariosModule } from './modules/usuarios/usuarios.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    // Tareas periodicas. Hoy una sola: vaciar los pedidos de egreso cuya
    // reserva de 48 h vencio sin enviarse (`EgresosService.vaciarVencidos`).
    ScheduleModule.forRoot(),
    PrismaModule,
    AuthModule,
    UsuariosModule,
    UnidadesModule,
    AlmacenesModule,
    PartidasModule,
    ItemsModule,
    ProveedoresModule,
    FuentesFinanciamientoModule,
    IngresosModule,
    EgresosModule,
    StockModule,
    KardexModule,
    TraspasosModule,
    BajasModule,
    ConteosFisicosModule,
    SaldosInicialesModule,
    CierresModule,
    LogosModule,
    ScipaModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
