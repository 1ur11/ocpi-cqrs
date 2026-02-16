import { Injectable, Logger } from '@nestjs/common';
import { Saga, ICommand, ofType } from '@nestjs/cqrs';
import { Observable, map } from 'rxjs';
import { SessionCompletedEvent } from '../events/session-completed.event.js';
import { CreateCdrCommand } from '../../cdr/commands/create-cdr.command.js';
import { SessionProjectionHandler } from '../events/handlers/session-projection.handler.js';

/**
 * Session Saga — cross-domain workflow orchestrator.
 *
 * Watches the EventBus stream and reacts to SessionCompletedEvent
 * by dispatching a CreateCdrCommand to the CDR bounded context.
 *
 * This demonstrates the saga pattern:
 *   Event in domain A → Saga → Command in domain B
 *   SessionCompleted   → this → CreateCdr
 *
 * The saga itself has NO business logic — it simply translates
 * "session completed" into "create a CDR". The CDR handler
 * is responsible for CDR-specific rules.
 *
 * In production, this saga might also:
 * - Dispatch commands to update billing systems
 * - Trigger notification to fleet management
 * - Start a reservation release workflow
 *
 * How @Saga() works under the hood:
 * 1. NestJS scans for @Saga() decorated properties at startup
 * 2. It subscribes the returned Observable to the EventBus stream
 * 3. Any ICommand emitted by the Observable is dispatched to CommandBus
 * 4. The saga runs for the lifetime of the application
 */
@Injectable()
export class SessionSaga {
  private readonly logger = new Logger(SessionSaga.name);

  constructor(private readonly projection: SessionProjectionHandler) {}

  /**
   * When a session completes → create a CDR.
   *
   * events$ receives ALL events in the system.
   * ofType() filters to only SessionCompletedEvent.
   * map() transforms each event into a CreateCdrCommand.
   * NestJS dispatches the returned command to CommandBus automatically.
   */
  @Saga()
  sessionCompleted = (events$: Observable<unknown>): Observable<ICommand> => {
    return events$.pipe(
      ofType(SessionCompletedEvent),
      map((event: SessionCompletedEvent) => {
        this.logger.log(
          `🔄 Saga triggered: session ${event.data.session_id} completed → creating CDR`,
        );

        // Get currency from the read model (it's not on SessionCompletedData)
        const session = this.projection.findById(event.data.session_id);
        const currency = session?.currency ?? 'EUR';

        return new CreateCdrCommand(
          event.data.session_id,
          event.data.kwh,
          event.data.total_cost,
          event.data.end_date_time,
          event.data.charging_periods,
          currency,
        );
      }),
    );
  };
}
