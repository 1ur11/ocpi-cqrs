import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { SimulatorModule } from './simulator/simulator.module.js';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true }), SimulatorModule],
})
export class AppModule {}
