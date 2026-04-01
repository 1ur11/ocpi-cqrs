import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { Logger } from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';
import { CreateCdrCommand } from '../create-cdr.command.js';

/**
 * Handles CreateCdrCommand — creates a Charge Detail Record.
 *
 * In a full implementation, this handler would:
 * 1. Create a CDR aggregate with all billing details
 * 2. Apply tariff calculations
 * 3. Save CDR events to the event store
 * 4. Publish CdrCreatedEvent → triggers push to eMSP
 *
 * For our demo, it logs the CDR creation to show the saga worked.
 * The important thing to see is that this handler is triggered
 * AUTOMATICALLY when a session completes — no manual API call needed.
 *
 * Flow:
 *   SessionCompletedEvent → Saga → CreateCdrCommand → THIS HANDLER
 */
@CommandHandler(CreateCdrCommand)
export class CreateCdrHandler implements ICommandHandler<CreateCdrCommand> {
  private readonly logger = new Logger(CreateCdrHandler.name);

  execute(command: CreateCdrCommand): Promise<void> {
    const cdrId = uuidv4();

    this.logger.log(`⚡ CDR CREATED: ${cdrId}`);
    this.logger.log(`   Session: ${command.session_id}`);
    this.logger.log(`   Energy:  ${command.kwh} kWh`);
    this.logger.log(`   Cost:    ${command.total_cost} ${command.currency}`);
    this.logger.log(`   End:     ${command.end_date_time}`);
    this.logger.log(
      `   Periods: ${command.charging_periods.length} charging period(s)`,
    );

    // In production:
    // const aggregate = new CdrAggregate();
    // const eventData = aggregate.create({ ... });
    // this.eventStore.save(cdrId, 'Cdr', 'CdrCreatedEvent', eventData, 0);
    // this.eventBus.publish(new CdrCreatedEvent(eventData));
    //   → CdrProjectionHandler updates CDR read model
    //   → EmspCdrPushHandler sends CDR to eMSP via PUT /cdrs/{cdr_id}
    return Promise.resolve();
  }
}
