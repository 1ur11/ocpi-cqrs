import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { Logger } from '@nestjs/common';
import { GetSessionQuery } from '../get-session.query.js';
import { SessionProjectionHandler } from '../../events/handlers/session-projection.handler.js';
import { SessionReadModel } from '../../read-models/session.read-model.js';

/**
 * Handles GetSessionQuery — reads a single session from the projection.
 *
 * Flow:
 *   Controller → QueryBus.execute(GetSessionQuery) → this handler
 *     → SessionProjectionHandler.findById()
 *     → returns SessionReadModel | undefined
 *
 * No event replay, no aggregate — just a Map lookup.
 * This is the "Q" side of CQRS in action.
 */
@QueryHandler(GetSessionQuery)
export class GetSessionHandler implements IQueryHandler<GetSessionQuery> {
  private readonly logger = new Logger(GetSessionHandler.name);

  constructor(private readonly projection: SessionProjectionHandler) {}

  async execute(query: GetSessionQuery): Promise<SessionReadModel | undefined> {
    this.logger.debug(`Query: get session ${query.sessionId}`);
    return this.projection.findById(query.sessionId);
  }
}
