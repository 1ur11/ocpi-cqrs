import { CommandHandler, ICommandHandler, EventBus } from '@nestjs/cqrs';
import { Logger } from '@nestjs/common';
import { CompleteSessionCommand } from '../complete-session.command.js';
import {
  SessionAggregate,
  SessionStartedData,
  SessionUpdatedData,
  SessionCompletedData,
} from '../../domain/session.aggregate.js';
import { SessionCompletedEvent } from '../../events/session-completed.event.js';
import { EventStoreService } from '../../../event-store/event-store.service.js';
import { LocationService } from '../../../locations/location.service.js';
import { EvseStatus } from '../../../locations/location.types.js';

/**
 * Handles CompleteSessionCommand.
 *
 * Flow:
 * 1. Load all past events for this session from EventStore
 * 2. Replay events on a new aggregate → rebuild current state
 * 3. Call aggregate.complete() → get SessionCompletedData
 * 4. Save new event to EventStore
 * 5. Publish SessionCompletedEvent to EventBus
 *    → This triggers the Saga which dispatches CreateCdrCommand
 */
@CommandHandler(CompleteSessionCommand)
export class CompleteSessionHandler implements ICommandHandler<CompleteSessionCommand> {
  private readonly logger = new Logger(CompleteSessionHandler.name);

  constructor(
    private readonly eventStore: EventStoreService,
    private readonly eventBus: EventBus,
    private readonly locationService: LocationService,
  ) {}

  async execute(command: CompleteSessionCommand): Promise<void> {
    const { session_id } = command;

    // 1. Load past events from store
    const storedEvents = this.eventStore.getEvents(session_id);
    if (storedEvents.length === 0) {
      throw new Error(`Session ${session_id} not found`);
    }

    // 2. Rehydrate aggregate by replaying events
    const aggregate = new SessionAggregate();
    for (const stored of storedEvents) {
      switch (stored.event_type) {
        case 'SessionStartedEvent':
          aggregate.applyStarted(stored.data as unknown as SessionStartedData);
          break;
        case 'SessionUpdatedEvent':
          aggregate.applyUpdated(stored.data as unknown as SessionUpdatedData);
          break;
        case 'SessionCompletedEvent':
          aggregate.applyCompleted(
            stored.data as unknown as SessionCompletedData,
          );
          break;
      }
    }

    // 3. Execute domain logic (validates: must be ACTIVE)
    const eventData = aggregate.complete();

    // 4. Persist new event
    this.eventStore.save(
      session_id,
      'Session',
      'SessionCompletedEvent',
      eventData as unknown as Record<string, unknown>,
      storedEvents.length,
    );

    // 5. Publish to EventBus → triggers projection + eMSP push + saga
    const event = new SessionCompletedEvent(eventData);
    this.eventBus.publish(event);

    // 6. Mark EVSE as AVAILABLE again (physical state)
    const startEvent = storedEvents.find(
      (e) => e.event_type === 'SessionStartedEvent',
    );
    if (startEvent) {
      const startData = startEvent.data as unknown as SessionStartedData;
      this.locationService.setEvseStatus(
        startData.country_code,
        startData.party_id,
        startData.location_id,
        startData.evse_uid,
        EvseStatus.AVAILABLE,
      );
    }

    this.logger.log(`Session ${session_id} completed`);
  }
}
