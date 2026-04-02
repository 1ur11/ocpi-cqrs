import { CommandHandler, ICommandHandler, EventBus } from '@nestjs/cqrs';
import { Inject, Logger } from '@nestjs/common';
import { CompleteSessionCommand } from '../complete-session.command.js';
import {
  SessionAggregate,
  SessionStartedData,
  SessionUpdatedData,
  SessionCompletedData,
} from '@app/domain';
import { SessionCompletedEvent } from '@app/domain';
import {
  ILocationRepository,
  SessionNotFoundException,
  SessionInvariantViolationException,
} from '@app/domain';
import { EventStoreService } from '@app/event-store';

@CommandHandler(CompleteSessionCommand)
export class CompleteSessionHandler implements ICommandHandler<CompleteSessionCommand> {
  private readonly logger = new Logger(CompleteSessionHandler.name);

  constructor(
    private readonly eventStore: EventStoreService,
    private readonly eventBus: EventBus,
    @Inject(ILocationRepository)
    private readonly locationRepo: ILocationRepository,
  ) {}

  async execute(command: CompleteSessionCommand): Promise<void> {
    const { session_id } = command;

    const storedEvents = await this.eventStore.getEvents(session_id);
    if (storedEvents.length === 0) {
      throw new SessionNotFoundException(session_id);
    }

    // Needed for EVSE release — guard early so we don't save and then fail
    const startEvent = storedEvents.find(
      (e) => e.event_type === 'SessionStartedEvent',
    );
    if (!startEvent) {
      throw new SessionInvariantViolationException(
        `Session ${session_id} has no SessionStartedEvent — cannot release EVSE`,
      );
    }

    // Idempotency guard: if SessionCompletedEvent is already in the store
    // (e.g. DLQ retry after a partial failure), skip the save but still
    // release the EVSE and re-publish so the projection gets updated.
    const existingComplete = storedEvents.find(
      (e) => e.event_type === 'SessionCompletedEvent',
    );

    let eventData: SessionCompletedData;

    if (existingComplete) {
      this.logger.warn(
        `Session ${session_id} already completed — skipping save (idempotent retry)`,
      );
      eventData = existingComplete.data as unknown as SessionCompletedData;
    } else {
      const aggregate = new SessionAggregate();
      for (const stored of storedEvents) {
        switch (stored.event_type) {
          case 'SessionStartedEvent':
            aggregate.applyStarted(
              stored.data as unknown as SessionStartedData,
            );
            break;
          case 'SessionUpdatedEvent':
            aggregate.applyUpdated(
              stored.data as unknown as SessionUpdatedData,
            );
            break;
        }
      }

      eventData = aggregate.complete();

      await this.eventStore.save(
        session_id,
        'Session',
        'SessionCompletedEvent',
        eventData as unknown as Record<string, unknown>,
        storedEvents.length,
      );
    }

    // Release EVSE BEFORE publishing so a subsequent StartSession for the
    // same EVSE can succeed immediately.
    const startData = startEvent.data as unknown as SessionStartedData;
    await this.locationRepo.releaseEvse(
      startData.country_code,
      startData.party_id,
      startData.location_id,
      startData.evse_uid,
    );

    // Publish to EventBus → triggers projection + eMSP push + saga
    const event = new SessionCompletedEvent(eventData);
    this.eventBus.publish(event);

    this.logger.log(`Session ${session_id} completed`);
  }
}
