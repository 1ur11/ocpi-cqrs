import { EventsHandler, IEventHandler } from '@nestjs/cqrs';
import { Injectable, Logger } from '@nestjs/common';
import { SessionStartedEvent } from '../session-started.event.js';
import { SessionUpdatedEvent } from '../session-updated.event.js';
import { SessionCompletedEvent } from '../session-completed.event.js';
import { SessionReadModel } from '../../read-models/session.read-model.js';
import { SessionStatus } from '../../domain/enums/index.js';

/**
 * Session Projection Handler — builds the READ MODEL from events.
 *
 * This is the "Q" side of CQRS:
 *   EventBus → SessionProjectionHandler → updates in-memory Map
 *
 * Every time a SessionStarted/Updated/Completed event is published,
 * this handler updates a Map<session_id, SessionReadModel> so that
 * query handlers (Step 8) can return current session state instantly
 * without replaying events.
 *
 * Think of it as a "materialized view" that stays in sync with
 * the event store — but optimized for reads.
 *
 * In production, this would write to a read-optimized DB
 * (separate PostgreSQL table, Redis, Elasticsearch, etc.)
 */
@Injectable()
@EventsHandler(SessionStartedEvent, SessionUpdatedEvent, SessionCompletedEvent)
export class SessionProjectionHandler implements IEventHandler<
  SessionStartedEvent | SessionUpdatedEvent | SessionCompletedEvent
> {
  private readonly logger = new Logger(SessionProjectionHandler.name);

  /**
   * In-memory read model store.
   * Key: session_id, Value: current session snapshot.
   *
   * In production → replace with a database repository.
   */
  private readonly sessions = new Map<string, SessionReadModel>();

  /**
   * Called by EventBus whenever any of the 3 session events is published.
   * We check event_type to decide how to update the read model.
   */
  handle(
    event: SessionStartedEvent | SessionUpdatedEvent | SessionCompletedEvent,
  ): void {
    switch (event.event_type) {
      case 'SessionStartedEvent':
        this.onSessionStarted(event as SessionStartedEvent);
        break;
      case 'SessionUpdatedEvent':
        this.onSessionUpdated(event as SessionUpdatedEvent);
        break;
      case 'SessionCompletedEvent':
        this.onSessionCompleted(event as SessionCompletedEvent);
        break;
    }
  }

  /**
   * Create a new read model entry when session starts.
   */
  private onSessionStarted(event: SessionStartedEvent): void {
    const d = event.data;

    const readModel: SessionReadModel = {
      id: d.session_id,
      country_code: d.country_code,
      party_id: d.party_id,
      location_id: d.location_id,
      evse_uid: d.evse_uid,
      connector_id: d.connector_id,
      token_uid: d.token_uid,
      auth_method: d.auth_method,
      currency: d.currency,
      status: d.status,
      start_date_time: d.start_date_time,
      kwh: d.kwh,
      total_cost: d.total_cost,
      charging_periods: [],
      last_updated: event.occurred_at,
    };

    this.sessions.set(d.session_id, readModel);
    this.logger.log(
      `📖 Projection CREATED: session ${d.session_id} [${d.status}]`,
    );
  }

  /**
   * Update read model with latest kwh / cost / charging periods.
   */
  private onSessionUpdated(event: SessionUpdatedEvent): void {
    const d = event.data;
    const existing = this.sessions.get(d.session_id);

    if (!existing) {
      this.logger.warn(
        `Projection: received update for unknown session ${d.session_id}`,
      );
      return;
    }

    existing.kwh = d.kwh;
    existing.total_cost = d.total_cost;
    existing.charging_periods = d.charging_periods;
    existing.last_updated = d.last_updated;

    this.logger.log(
      `📖 Projection UPDATED: session ${d.session_id} → ${d.kwh} kWh, €${d.total_cost}`,
    );
  }

  /**
   * Mark session as COMPLETED in the read model.
   */
  private onSessionCompleted(event: SessionCompletedEvent): void {
    const d = event.data;
    const existing = this.sessions.get(d.session_id);

    if (!existing) {
      this.logger.warn(
        `Projection: received complete for unknown session ${d.session_id}`,
      );
      return;
    }

    existing.status = SessionStatus.COMPLETED;
    existing.kwh = d.kwh;
    existing.total_cost = d.total_cost;
    existing.end_date_time = d.end_date_time;
    existing.charging_periods = d.charging_periods;
    existing.last_updated = d.last_updated;

    this.logger.log(
      `📖 Projection COMPLETED: session ${d.session_id} → ${d.kwh} kWh, €${d.total_cost}`,
    );
  }

  // ─── Query methods (used by query handlers in Step 8) ───

  /** Get a single session's current state */
  findById(sessionId: string): SessionReadModel | undefined {
    return this.sessions.get(sessionId);
  }

  /**
   * Find an ACTIVE session on a specific EVSE.
   * An EVSE is a physical charging point — only one car can charge at a time.
   * Returns the active session if found, undefined otherwise.
   */
  findActiveByEvse(
    locationId: string,
    evseUid: string,
  ): SessionReadModel | undefined {
    return Array.from(this.sessions.values()).find(
      (s) =>
        s.location_id === locationId &&
        s.evse_uid === evseUid &&
        s.status === SessionStatus.ACTIVE,
    );
  }

  /** Get all sessions as an array */
  findAll(): SessionReadModel[] {
    return Array.from(this.sessions.values());
  }

  /** Get total count of sessions in the read model */
  count(): number {
    return this.sessions.size;
  }
}
