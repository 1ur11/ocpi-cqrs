import { IEvent } from '@nestjs/cqrs';
import { SessionCompletedData } from '../domain/session.aggregate.js';

/**
 * Domain Event: A charging session has been completed.
 *
 * Published when charging finishes and the session is finalized.
 *
 * Listeners:
 * - Projection handler → updates session status to COMPLETED in read model
 * - eMSP push handler → PATCH session COMPLETED to eMSP
 * - Saga → triggers CreateCdrCommand (cross-aggregate orchestration)
 */
export class SessionCompletedEvent implements IEvent {
  public readonly event_type = 'SessionCompletedEvent' as const;
  public readonly occurred_at: string;

  constructor(public readonly data: SessionCompletedData) {
    this.occurred_at = new Date().toISOString();
  }
}
