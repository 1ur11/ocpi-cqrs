import { Inject, Injectable, Logger } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { RMQ_SERVICE, RmqPatterns } from './rmq.constants.js';
import {
  StartChargingMessage,
  UpdateChargingMessage,
  CompleteChargingMessage,
} from './rmq.contracts.js';

/**
 * RMQ Service — thin wrapper around ClientProxy for type-safe messaging.
 *
 * Used by the simulator app to send commands to ocpi-cqrs.
 */
@Injectable()
export class RmqService {
  private readonly logger = new Logger(RmqService.name);

  constructor(@Inject(RMQ_SERVICE) private readonly client: ClientProxy) {}

  /** Emit a session start event. Fire-and-forget. */
  async startSession(msg: StartChargingMessage): Promise<void> {
    this.logger.log(
      `Publishing ${RmqPatterns.SESSION_START} → ${msg.location_id}/${msg.evse_uid}`,
    );
    await firstValueFrom(this.client.emit(RmqPatterns.SESSION_START, msg));
  }

  /** Emit meter value update. Fire-and-forget. */
  async updateSession(msg: UpdateChargingMessage): Promise<void> {
    this.logger.log(
      `Publishing ${RmqPatterns.SESSION_UPDATE} → tx=${msg.transaction_id} kwh=${msg.kwh}`,
    );
    await firstValueFrom(this.client.emit(RmqPatterns.SESSION_UPDATE, msg));
  }

  /** Emit transaction complete. Fire-and-forget. */
  async completeSession(msg: CompleteChargingMessage): Promise<void> {
    this.logger.log(
      `Publishing ${RmqPatterns.SESSION_COMPLETE} → tx=${msg.transaction_id}`,
    );
    await firstValueFrom(this.client.emit(RmqPatterns.SESSION_COMPLETE, msg));
  }
}
