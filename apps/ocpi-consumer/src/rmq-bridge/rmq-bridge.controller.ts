import { Controller, Logger } from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { Ctx, EventPattern, Payload, RmqContext } from '@nestjs/microservices';
import { RmqPatterns } from '@app/rmq';
import { ConcurrencyConflictException } from '@app/domain';
import type {
  StartChargingMessage,
  UpdateChargingMessage,
  CompleteChargingMessage,
} from '@app/rmq';
import { AuthMethod } from '@app/domain';
import {
  StartSessionCommand,
  UpdateSessionCommand,
  CompleteSessionCommand,
} from '@app/sessions';
import { TransactionMappingService } from './transaction-mapping.service.js';

/**
 * RMQ Bridge — translates OCPP-style RMQ messages into OCPI CQRS commands.
 *
 * transaction_id (OCPP) → session_id (OCPI) mapping is handled by
 * TransactionMappingService (MongoDB-backed, survives restarts).
 *
 * Each handler:
 *  1. Extracts data from the RMQ message
 *  2. Maps transaction_id → session_id (or creates a new mapping)
 *  3. Dispatches the appropriate CQRS command
 *  4. ACKs the message on success
 */
@Controller()
export class RmqBridgeController {
  private readonly logger = new Logger(RmqBridgeController.name);

  constructor(
    private readonly commandBus: CommandBus,
    private readonly txMapping: TransactionMappingService,
  ) {}

  @EventPattern(RmqPatterns.SESSION_START)
  async handleStartSession(
    @Payload() data: StartChargingMessage,
    @Ctx() context: RmqContext,
  ): Promise<void> {
    this.logger.log(
      `📥 START: tx=${data.transaction_id} → dispatching StartSessionCommand`,
    );

    try {
      const sessionId = await this.commandBus.execute<
        StartSessionCommand,
        string
      >(
        new StartSessionCommand(
          data.country_code,
          data.party_id,
          data.location_id,
          data.evse_uid,
          data.connector_id,
          data.token_uid,
          data.auth_method as AuthMethod,
        ),
      );

      await this.txMapping.set(data.transaction_id, sessionId);
      this.logger.log(
        `✅ START: tx=${data.transaction_id} → session=${sessionId}`,
      );

      this.ack(context);
    } catch (error) {
      this.logger.error(
        `❌ START: tx=${data.transaction_id} failed — sending to DLQ`,
        error instanceof Error ? error.message : error,
      );
      this.nack(context);
    }
  }

  @EventPattern(RmqPatterns.SESSION_UPDATE)
  async handleUpdateSession(
    @Payload() data: UpdateChargingMessage,
    @Ctx() context: RmqContext,
  ): Promise<void> {
    const sessionId = await this.txMapping.get(data.transaction_id);
    if (!sessionId) {
      this.logger.warn(
        `⚠️ UPDATE: unknown transaction_id=${data.transaction_id} — skipping`,
      );
      this.ack(context);
      return;
    }

    this.logger.log(
      `📥 UPDATE: tx=${data.transaction_id} → session=${sessionId} (${data.kwh} kWh)`,
    );

    try {
      await this.withRetry(() =>
        this.commandBus.execute(
          new UpdateSessionCommand(sessionId, data.kwh, data.total_cost),
        ),
      );
      this.ack(context);
    } catch (error) {
      this.logger.error(
        `❌ UPDATE: tx=${data.transaction_id} failed — sending to DLQ`,
        error instanceof Error ? error.message : error,
      );
      this.nack(context);
    }
  }

  @EventPattern(RmqPatterns.SESSION_COMPLETE)
  async handleCompleteSession(
    @Payload() data: CompleteChargingMessage,
    @Ctx() context: RmqContext,
  ): Promise<void> {
    const sessionId = await this.txMapping.get(data.transaction_id);
    if (!sessionId) {
      this.logger.warn(
        `⚠️ COMPLETE: unknown transaction_id=${data.transaction_id} — skipping`,
      );
      this.ack(context);
      return;
    }

    this.logger.log(
      `📥 COMPLETE: tx=${data.transaction_id} → session=${sessionId}`,
    );

    try {
      await this.withRetry(() =>
        this.commandBus.execute(new CompleteSessionCommand(sessionId)),
      );

      // Clean up mapping after completion
      await this.txMapping.delete(data.transaction_id);
      this.ack(context);
    } catch (error) {
      this.logger.error(
        `❌ COMPLETE: tx=${data.transaction_id} failed — sending to DLQ`,
        error instanceof Error ? error.message : error,
      );
      this.nack(context);
    }
  }

  private ack(context: RmqContext): void {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
    const channel = context.getChannelRef();
    const originalMsg = context.getMessage();
    // eslint-disable-next-line @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-member-access
    channel.ack(originalMsg);
  }

  /**
   * Retry a command on concurrency conflict (optimistic locking).
   * With prefetchCount > 1, UPDATE and COMPLETE for the same session can race.
   * A short retry lets the loser reload the updated event stream and succeed.
   */
  private async withRetry<T>(
    fn: () => Promise<T>,
    retries = 3,
    delayMs = 50,
  ): Promise<T> {
    for (let attempt = 1; ; attempt++) {
      try {
        return await fn();
      } catch (error) {
        const isConcurrency = error instanceof ConcurrencyConflictException;
        if (isConcurrency && attempt < retries) {
          this.logger.warn(
            `Concurrency conflict — retrying (${attempt + 1}/${retries})`,
          );
          await new Promise((r) => setTimeout(r, delayMs * attempt));
          continue;
        }
        throw error;
      }
    }
  }

  /** Reject message without requeue — routes to DLQ via dead-letter exchange. */
  private nack(context: RmqContext): void {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
    const channel = context.getChannelRef();
    const originalMsg = context.getMessage();
    // eslint-disable-next-line @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-member-access
    channel.nack(originalMsg, false, false);
  }
}
