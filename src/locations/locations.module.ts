import { Module } from '@nestjs/common';
import { LocationService } from './location.service.js';
import { LocationsController } from './locations.controller.js';

@Module({
  controllers: [LocationsController],
  providers: [LocationService],
  exports: [LocationService],
})
export class LocationsModule {}
