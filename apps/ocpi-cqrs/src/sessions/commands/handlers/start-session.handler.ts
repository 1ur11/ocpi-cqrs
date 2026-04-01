import { CommandHandler, ICommandHandler, EventBus } from '@nestjs/cqrs';
import { Inject, Logger } from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';
import { StartSessionCommand } from '../start-session.command.js';
import { SessionAggregate } from '@app/domain';
import { SessionStartedEvent } from '@app/domain';
import { ILocationRepository, ITariffRepository } from '@app/domain';
import {
  LocationNotFoundException,
  EvseNotFoundException,
  ConnectorNotFoundException,
  EvseNotAvailableException,
} from '@app/domain';
import { EventStoreService } from '@app/event-store';

/**
 * Handles StartSessionCommand.
 *
 * Flow:
 * 1. Validate location/EVSE/connector exist in PostgreSQL
 * 2. Resolve tariff → currency from connector's tariff_id
 * 3. Atomically lock EVSE (prevents race conditions)
 * 4. Generate a new session ID (UUID)
 * 5. Create a fresh SessionAggregate
 * 6. Call aggregate.start() → get SessionStartedData
 * 7. Save event to EventStore
 * 8. Publish SessionStartedEvent to EventBus
 * 9. Return the session ID
 */
@CommandHandler(StartSessionCommand)
export class StartSessionHandler implements ICommandHandler<StartSessionCommand> {
  private readonly logger = new Logger(StartSessionHandler.name);

  constructor(
    private readonly eventStore: EventStoreService,
    private readonly eventBus: EventBus,
    @Inject(ILocationRepository)
    private readonly locationRepo: ILocationRepository,
    @Inject(ITariffRepository)
    private readonly tariffRepo: ITariffRepository,
  ) {}

  async execute(command: StartSessionCommand): Promise<string> {
    // 1. Validate location exists
    const location = await this.locationRepo.findLocation(
      command.country_code,
      command.party_id,
      command.location_id,
    );
    if (!location) {
      throw new LocationNotFoundException(
        `Location ${command.location_id} not found for ${command.country_code}/${command.party_id}`,
      );
    }

    // 2. Validate EVSE exists
    const evse = await this.locationRepo.findEvse(
      command.country_code,
      command.party_id,
      command.location_id,
      command.evse_uid,
    );
    if (!evse) {
      throw new EvseNotFoundException(
        `EVSE ${command.evse_uid} not found at location ${command.location_id}`,
      );
    }

    // 3. Validate connector exists
    const connector = await this.locationRepo.findConnector(
      command.country_code,
      command.party_id,
      command.location_id,
      command.evse_uid,
      command.connector_id,
    );
    if (!connector) {
      throw new ConnectorNotFoundException(
        `Connector ${command.connector_id} not found on EVSE ${command.evse_uid}`,
      );
    }

    // 4. Resolve tariff → currency
    let currency = 'EUR'; // default fallback
    if (connector.tariff_id) {
      const tariff = await this.tariffRepo.findByKey(
        command.country_code,
        command.party_id,
        connector.tariff_id,
      );
      if (tariff) {
        currency = tariff.currency;
      }
    }

    const sessionId = uuidv4();

    // 5. Atomically lock EVSE — prevents race conditions
    const locked = await this.locationRepo.lockEvse(
      command.country_code,
      command.party_id,
      command.location_id,
      command.evse_uid,
      sessionId,
    );
    if (!locked) {
      throw new EvseNotAvailableException(
        `EVSE ${command.evse_uid} at ${command.location_id} is not available for charging. ` +
          `It may already have an active session or be out of service.`,
      );
    }

    // 6. Create fresh aggregate (no prior events)
    const aggregate = new SessionAggregate();

    // 7. Execute domain logic — currency comes from tariff, not from request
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

    // 8. Persist event to store
    await this.eventStore.save(
      sessionId,
      'Session',
      'SessionStartedEvent',
      eventData as unknown as Record<string, unknown>,
      0, // expectedVersion: 0 (new aggregate, no prior events)
    );

    // 9. Publish to EventBus → triggers event handlers + sagas
    const event = new SessionStartedEvent(eventData);
    this.eventBus.publish(event);

    this.logger.log(
      `Session ${sessionId} started at location ${command.location_id}`,
    );

    return sessionId;
  }
}
