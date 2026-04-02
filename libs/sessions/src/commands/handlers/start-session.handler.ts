import { CommandHandler, ICommandHandler, EventBus } from '@nestjs/cqrs';
import { Inject, Logger } from '@nestjs/common';
import { StartSessionCommand } from '../start-session.command.js';
import { SessionAggregate } from '@app/domain';
import { SessionStartedEvent } from '@app/domain';
import {
  ILocationRepository,
  ITariffRepository,
  LocationNotFoundException,
  EvseNotFoundException,
  ConnectorNotFoundException,
  EvseNotAvailableException,
} from '@app/domain';
import { EventStoreService } from '@app/event-store';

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

    let currency = 'EUR';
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

    const sessionId = crypto.randomUUID();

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

    try {
      const aggregate = new SessionAggregate();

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

      await this.eventStore.save(
        sessionId,
        'Session',
        'SessionStartedEvent',
        eventData as unknown as Record<string, unknown>,
        0,
      );

      const event = new SessionStartedEvent(eventData);
      this.eventBus.publish(event);

      this.logger.log(
        `Session ${sessionId} started at location ${command.location_id}`,
      );

      return sessionId;
    } catch (error) {
      // Roll back the EVSE lock so it becomes available again.
      await this.locationRepo.releaseEvse(
        command.country_code,
        command.party_id,
        command.location_id,
        command.evse_uid,
      );
      throw error;
    }
  }
}
