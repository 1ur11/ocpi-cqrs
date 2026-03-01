import { Query } from '@nestjs/cqrs';
import { SessionReadModel } from '@app/domain';

/**
 * Query: Get a single session by its ID.
 *
 * Dispatched via QueryBus, handled by GetSessionHandler.
 * Returns the current session snapshot from the read model (projection).
 */
export class GetSessionQuery extends Query<SessionReadModel | null> {
  constructor(public readonly sessionId: string) {
    super();
  }
}
