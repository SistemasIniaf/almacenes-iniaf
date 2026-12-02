import { Module } from '@nestjs/common';

import { ScipaController } from './scipa.controller';
import { ScipaService } from './scipa.service';

@Module({
  controllers: [ScipaController],
  providers: [ScipaService],
})
export class ScipaModule {}
