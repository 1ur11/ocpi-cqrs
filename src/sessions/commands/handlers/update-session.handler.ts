import { CommandHandler, ICommandHandler, EventBus } from '@nestjs/cqrs';
import { Logger } from '@nestjs/common';
import { UpdateSessionCommand } from '../update-session.command.js';
import {
  SessionAggregate,
  SessionStartedData,
  SessionUpdatedData,
  SessionCompletedData,
} from '../../domain/session.aggregate.js';
import { SessionUpdatedEvent } from '../../events/session-updated.event.js';
import { EventStoreService } from '../../../event-store/event-store.service.js';

/**
 * Handles UpdateSessionCommand.
 *
 * Flow:
 * 1. Load all past events for this session from EventStore
 * 2. Replay events on a new aggregate → rebuild current state
 * 3. Call aggregate.update() → get SessionUpdatedData
 * 4. Save new event to EventStore
 * 5. Publish SessionUpdatedEvent to EventBus
 */
@CommandHandler(UpdateSessionCommand)
export class UpdateSessionHandler implements ICommandHandler<UpdateSessionCommand> {
  private readonly logger = new Logger(UpdateSessionHandler.name);

  constructor(
    private readonly eventStore: EventStoreService,
    private readonly eventBus: EventBus,
  ) {}

  async execute(command: UpdateSessionCommand): Promise<void> {
    const { session_id, kwh, total_cost } = command;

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

    // 3. Execute domain logic (validates rules: must be ACTIVE, kwh can't decrease, etc.)
    const eventData = aggregate.update({ kwh, total_cost });

    // 4. Persist new event
    this.eventStore.save(
      session_id,
      'Session',
      'SessionUpdatedEvent',
      eventData as unknown as Record<string, unknown>,
      storedEvents.length, // expectedVersion = number of existing events
    );

    // 5. Publish to EventBus
    const event = new SessionUpdatedEvent(eventData);
    this.eventBus.publish(event);

    this.logger.log(
      `Session ${session_id} updated: ${kwh} kWh, €${total_cost}`,
    );
  }
}
