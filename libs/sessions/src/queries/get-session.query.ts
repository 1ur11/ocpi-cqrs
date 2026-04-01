import { Query } from '@nestjs/cqrs';
import { SessionReadModel } from '@app/domain';

export class GetSessionQuery extends Query<SessionReadModel | null> {
  constructor(public readonly sessionId: string) {
    super();
  }
}
