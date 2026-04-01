import { Query } from '@nestjs/cqrs';
import { SessionReadModel } from '@app/domain';

export class GetAllSessionsQuery extends Query<SessionReadModel[]> {
  constructor() {
    super();
  }
}
