import { Module } from '@nestjs/common';

import { ConteosFisicosController } from './conteos-fisicos.controller';
import { ConteosFisicosService } from './conteos-fisicos.service';

@Module({
  controllers: [ConteosFisicosController],
  providers: [ConteosFisicosService],
})
export class ConteosFisicosModule {}
