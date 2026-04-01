import { Injectable, Logger } from '@nestjs/common';
import { Saga, ICommand, ofType } from '@nestjs/cqrs';
import { Observable, mergeMap, from } from 'rxjs';
import { SessionCompletedEvent } from '@app/domain';
import { CreateCdrCommand } from '@app/cdr';
import { SessionProjectionHandler } from '../events/handlers/session-projection.handler.js';

@Injectable()
export class SessionSaga {
  private readonly logger = new Logger(SessionSaga.name);

  constructor(private readonly projection: SessionProjectionHandler) {}

  @Saga()
  sessionCompleted = (events$: Observable<unknown>): Observable<ICommand> => {
    return events$.pipe(
      ofType(SessionCompletedEvent),
      mergeMap((event: SessionCompletedEvent) =>
        from(this.buildCdrCommand(event)),
      ),
    );
  };

  private async buildCdrCommand(
    event: SessionCompletedEvent,
  ): Promise<CreateCdrCommand> {
    this.logger.log(
      `🔄 Saga triggered: session ${event.data.session_id} completed → creating CDR`,
    );

    const session = await this.projection.findById(event.data.session_id);
    const currency = session?.currency ?? 'EUR';

    return new CreateCdrCommand(
      event.data.session_id,
      event.data.kwh,
      event.data.total_cost,
      event.data.end_date_time,
      event.data.charging_periods,
      currency,
    );
  }
}
