import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { Logger } from '@nestjs/common';
import { CreateCdrCommand } from '../create-cdr.command.js';

@CommandHandler(CreateCdrCommand)
export class CreateCdrHandler implements ICommandHandler<CreateCdrCommand> {
  private readonly logger = new Logger(CreateCdrHandler.name);

  execute(command: CreateCdrCommand): Promise<void> {
    const cdrId = crypto.randomUUID();

    this.logger.log(`⚡ CDR CREATED: ${cdrId}`);
    this.logger.log(`   Session: ${command.session_id}`);
    this.logger.log(`   Energy:  ${command.kwh} kWh`);
    this.logger.log(`   Cost:    ${command.total_cost} ${command.currency}`);
    this.logger.log(`   End:     ${command.end_date_time}`);
    this.logger.log(
      `   Periods: ${command.charging_periods.length} charging period(s)`,
    );
    return Promise.resolve();
  }
}
