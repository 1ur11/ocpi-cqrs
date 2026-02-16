import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { Logger } from '@nestjs/common';
import { GetAllSessionsQuery } from '../get-all-sessions.query.js';
import { SessionProjectionHandler } from '../../events/handlers/session-projection.handler.js';
import { SessionReadModel } from '../../read-models/session.read-model.js';

/**
 * Handles GetAllSessionsQuery — reads all sessions from the projection.
 *
 * Flow:
 *   Controller → QueryBus.execute(GetAllSessionsQuery) → this handler
 *     → SessionProjectionHandler.findAll()
 *     → returns SessionReadModel[]
 *
 * Returns the entire read model as an array.
 * In production with many sessions, you'd add pagination parameters
 * to the query (offset, limit, date_from, date_to per OCPI spec).
 */
@QueryHandler(GetAllSessionsQuery)
export class GetAllSessionsHandler implements IQueryHandler<GetAllSessionsQuery> {
  private readonly logger = new Logger(GetAllSessionsHandler.name);

  constructor(private readonly projection: SessionProjectionHandler) {}

  async execute(_query: GetAllSessionsQuery): Promise<SessionReadModel[]> {
    this.logger.debug(`Query: get all sessions`);
    return this.projection.findAll();
  }
}
