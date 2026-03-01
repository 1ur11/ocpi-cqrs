import { Query } from '@nestjs/cqrs';
import { SessionReadModel } from '@app/domain';

/**
 * Query: Get all sessions.
 *
 * Dispatched via QueryBus, handled by GetAllSessionsHandler.
 * Returns an array of all session snapshots from the read model.
 */
export class GetAllSessionsQuery extends Query<SessionReadModel[]> {
  constructor() {
    super();
  }
}
