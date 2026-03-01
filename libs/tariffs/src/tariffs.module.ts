import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ITariffRepository } from '@app/domain';
import {
  TariffEntity,
  TariffElementEntity,
  PriceComponentEntity,
} from './entities/index.js';
import { TypeOrmTariffRepository } from './repositories/typeorm-tariff.repository.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      TariffEntity,
      TariffElementEntity,
      PriceComponentEntity,
    ]),
  ],
  providers: [
    {
      provide: ITariffRepository,
      useClass: TypeOrmTariffRepository,
    },
  ],
  exports: [ITariffRepository],
})
export class TariffsModule {}
