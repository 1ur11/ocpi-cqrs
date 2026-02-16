import { CommandHandler, ICommandHandler, EventBus } from '@nestjs/cqrs';
import { Logger } from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';
import { StartSessionCommand } from '../start-session.command.js';
import { SessionAggregate } from '../../domain/session.aggregate.js';
import { SessionStartedEvent } from '../../events/session-started.event.js';
import { EventStoreService } from '../../../event-store/event-store.service.js';
import { LocationService } from '../../../locations/location.service.js';
import { EvseStatus } from '../../../locations/location.types.js';
import { SessionProjectionHandler } from '../../events/handlers/session-projection.handler.js';

/**
 * Handles StartSessionCommand.
 *
 * Flow:
 * 1. Validate location/EVSE/connector against known CPO locations
 * 2. Resolve currency from tariff (no need to pass it in the request)
 * 3. Generate a new session ID (UUID)
 * 4. Create a fresh SessionAggregate
 * 5. Call aggregate.start() → get SessionStartedData
 * 6. Save event to EventStore
 * 7. Publish SessionStartedEvent to EventBus
 * 8. Return the session ID
 */
@CommandHandler(StartSessionCommand)
export class StartSessionHandler implements ICommandHandler<StartSessionCommand> {
  private readonly logger = new Logger(StartSessionHandler.name);

  constructor(
    private readonly eventStore: EventStoreService,
    private readonly eventBus: EventBus,
    private readonly locationService: LocationService,
    private readonly projection: SessionProjectionHandler,
  ) {}

  async execute(command: StartSessionCommand): Promise<string> {
    // 1. Validate location exists and resolve tariff → currency
    const { currency } = this.locationService.validateAndResolve(
      command.country_code,
      command.party_id,
      command.location_id,
      command.evse_uid,
      command.connector_id,
    );

    // 2. Check if EVSE already has an active session (one plug = one car)
    const activeSession = this.projection.findActiveByEvse(
      command.location_id,
      command.evse_uid,
    );
    if (activeSession) {
      throw new Error(
        `EVSE ${command.evse_uid} at ${command.location_id} is already in use. ` +
          `Active session: ${activeSession.id} (started ${activeSession.start_date_time}). ` +
          `Complete or wait for the current session to finish.`,
      );
    }

    const sessionId = uuidv4();

    // 2. Create fresh aggregate (no prior events)
    const aggregate = new SessionAggregate();

    // 3. Execute domain logic — currency comes from tariff, not from request
    const eventData = aggregate.start({
      session_id: sessionId,
      country_code: command.country_code,
      party_id: command.party_id,
      location_id: command.location_id,
      evse_uid: command.evse_uid,
      connector_id: command.connector_id,
      token_uid: command.token_uid,
      auth_method: command.auth_method,
      currency,
    });

    // 4. Persist event to store
    this.eventStore.save(
      sessionId,
      'Session',
      'SessionStartedEvent',
      eventData as unknown as Record<string, unknown>,
      0, // expectedVersion: 0 (new aggregate, no prior events)
    );

    // 5. Publish to EventBus → triggers event handlers + sagas
    const event = new SessionStartedEvent(eventData);
    this.eventBus.publish(event);

    // 6. Mark EVSE as CHARGING (physical state)
    this.locationService.setEvseStatus(
      command.country_code,
      command.party_id,
      command.location_id,
      command.evse_uid,
      EvseStatus.CHARGING,
    );

    this.logger.log(
      `Session ${sessionId} started at location ${command.location_id}`,
    );

    return sessionId;
  }
}
