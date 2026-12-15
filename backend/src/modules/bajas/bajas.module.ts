import { Module } from '@nestjs/common';

import { BajasController } from './bajas.controller';
import { BajasService } from './bajas.service';

@Module({
  controllers: [BajasController],
  providers: [BajasService],
})
export class BajasModule {}
