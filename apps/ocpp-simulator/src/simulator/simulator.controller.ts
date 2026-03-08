import {
  Controller,
  Post,
  Get,
  Param,
  Body,
  Logger,
  BadRequestException,
} from '@nestjs/common';
import { SimulatorService } from './simulator.service.js';
import { CarGeneratorService } from './car-generator.service.js';
import { SimulateChargingDto } from './dto/index.js';

/**
 * Simulator Controller — HTTP API for triggering charging simulations.
 *
 * Endpoints:
 *   POST /simulate/start           → start a charging simulation
 *   GET  /simulate/active          → list active simulations
 *   POST /simulate/:id/stop        → stop a simulation early
 *   GET  /simulate/models          → list available EV models
 */
@Controller('simulate')
export class SimulatorController {
  private readonly logger = new Logger(SimulatorController.name);

  constructor(
    private readonly simulator: SimulatorService,
    private readonly carGenerator: CarGeneratorService,
  ) {}

  @Post('start')
  async startSimulation(@Body() dto: SimulateChargingDto) {
    this.logger.log(
      `POST /simulate/start → ${dto.location_id}/${dto.evse_uid}`,
    );

    if (
      !dto.country_code ||
      !dto.party_id ||
      !dto.location_id ||
      !dto.evse_uid ||
      !dto.connector_id
    ) {
      throw new BadRequestException(
        'Required fields: country_code, party_id, location_id, evse_uid, connector_id',
      );
    }

    const result = await this.simulator.startSimulation(dto);
    return {
      message: 'Simulation started',
      ...result,
    };
  }

  @Get('active')
  getActive() {
    return this.simulator.getActive();
  }

  @Post(':id/stop')
  async stopSimulation(@Param('id') transactionId: string) {
    this.logger.log(`POST /simulate/${transactionId}/stop`);
    await this.simulator.stopSimulation(transactionId);
    return { message: `Simulation ${transactionId} stopped` };
  }

  @Get('models')
  getModels() {
    return this.carGenerator.getModels();
  }
}
