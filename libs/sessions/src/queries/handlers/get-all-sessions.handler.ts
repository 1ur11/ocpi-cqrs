import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { Logger } from '@nestjs/common';
import { GetAllSessionsQuery } from '../get-all-sessions.query.js';
import { SessionProjectionHandler } from '../../events/handlers/session-projection.handler.js';
import { SessionReadModel } from '@app/domain';

@QueryHandler(GetAllSessionsQuery)
export class GetAllSessionsHandler implements IQueryHandler<GetAllSessionsQuery> {
  private readonly logger = new Logger(GetAllSessionsHandler.name);

  constructor(private readonly projection: SessionProjectionHandler) {}

  async execute(): Promise<SessionReadModel[]> {
    this.logger.debug('Query: get all sessions');
    return this.projection.findAll();
  }
}
