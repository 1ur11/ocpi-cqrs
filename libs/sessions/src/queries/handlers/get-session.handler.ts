import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { Logger } from '@nestjs/common';
import { GetSessionQuery } from '../get-session.query.js';
import { SessionProjectionHandler } from '../../events/handlers/session-projection.handler.js';
import { SessionReadModel } from '@app/domain';

@QueryHandler(GetSessionQuery)
export class GetSessionHandler implements IQueryHandler<GetSessionQuery> {
  private readonly logger = new Logger(GetSessionHandler.name);

  constructor(private readonly projection: SessionProjectionHandler) {}

  async execute(query: GetSessionQuery): Promise<SessionReadModel | null> {
    this.logger.debug(`Query: get session ${query.sessionId}`);
    return this.projection.findById(query.sessionId);
  }
}
