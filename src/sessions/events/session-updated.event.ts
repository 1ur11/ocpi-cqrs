import { IEvent } from '@nestjs/cqrs';
import { SessionUpdatedData } from '../domain/session.aggregate.js';

/**
 * Domain Event: A charging session has been updated with new meter values.
 *
 * Published periodically as the charge point reports new energy/cost data.
 *
 * Listeners:
 * - Projection handler → updates session in read model
 * - eMSP push handler → PATCH session to eMSP
 */
export class SessionUpdatedEvent implements IEvent {
  public readonly event_type = 'SessionUpdatedEvent' as const;
  public readonly occurred_at: string;

  constructor(public readonly data: SessionUpdatedData) {
    this.occurred_at = new Date().toISOString();
  }
}
