import { IEvent } from '@nestjs/cqrs';
import { SessionStartedData } from '../domain/session.aggregate.js';

/**
 * Domain Event: A new charging session has started.
 *
 * Published when a driver taps RFID / eMSP sends StartSession command
 * and the CPO creates the session.
 *
 * Listeners:
 * - Projection handler → creates session in read model
 * - eMSP push handler → PUT session to eMSP
 */
export class SessionStartedEvent implements IEvent {
  public readonly event_type = 'SessionStartedEvent' as const;
  public readonly occurred_at: string;

  constructor(public readonly data: SessionStartedData) {
    this.occurred_at = new Date().toISOString();
  }
}
