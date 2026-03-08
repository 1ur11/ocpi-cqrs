import { Module } from '@nestjs/common';
import { RmqModule } from '@app/rmq';
import { SimulatorController } from './simulator.controller';
import { SimulatorService } from './simulator.service';
import { CarGeneratorService } from './car-generator.service';

@Module({
  imports: [RmqModule.register()],
  controllers: [SimulatorController],
  providers: [SimulatorService, CarGeneratorService],
})
export class SimulatorModule {}
