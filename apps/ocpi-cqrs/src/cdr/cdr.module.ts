import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { CreateCdrHandler } from './commands/handlers/create-cdr.handler.js';

/**
 * CDR Module — a separate bounded context for Charge Detail Records.
 *
 * In DDD terms, the CDR is a different aggregate/domain than Session.
 * They communicate through the saga: SessionCompletedEvent → CreateCdrCommand.
 *
 * For our demo, this module only has the CreateCdrHandler.
 * In production, it would also contain:
 * - CdrAggregate (domain logic for CDR creation, validation)
 * - CDR events (CdrCreatedEvent, CdrSentEvent, etc.)
 * - CDR projection (read model for CDR queries)
 * - CDR REST controller (GET /cpo/cdrs endpoints)
 */
@Module({
  imports: [CqrsModule],
  providers: [CreateCdrHandler],
})
export class CdrModule {}
