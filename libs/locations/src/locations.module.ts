import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ILocationRepository } from '@app/domain';
import {
  LocationEntity,
  EvseEntity,
  ConnectorEntity,
} from './entities/index.js';
import { TypeOrmLocationRepository } from './repositories/typeorm-location.repository.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([LocationEntity, EvseEntity, ConnectorEntity]),
  ],
  providers: [
    {
      provide: ILocationRepository,
      useClass: TypeOrmLocationRepository,
    },
  ],
  exports: [ILocationRepository],
})
export class LocationsModule {}
