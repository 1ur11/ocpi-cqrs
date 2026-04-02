import { Inject, Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { Pool } from 'pg';
import { StoredEvent } from './stored-event.js';
import { ConcurrencyConflictException } from '@app/domain';

/** Injection token for the pg Pool instance */
export const PG_POOL = Symbol('PG_POOL');

/**
 * PostgreSQL Event Store
 *
 * Append-only event storage backed by a PostgreSQL `events` table.
 * Uses plain SQL via the `pg` driver — no ORM overhead.
 *
 * Optimistic concurrency is enforced by a UNIQUE(aggregate_id, version)
 * constraint in the database. If two concurrent writes target the same
 * version, PostgreSQL rejects the second INSERT automatically.
 *
 * Only two core queries:
 *   INSERT → append a new event
 *   SELECT → replay events for an aggregate
 */
@Injectable()
export class EventStoreService implements OnModuleDestroy {
  private readonly logger = new Logger(EventStoreService.name);

  constructor(@Inject(PG_POOL) private readonly pool: Pool) {}

  async onModuleDestroy(): Promise<void> {
    await this.pool.end();
  }

  /**
   * Append a new event for an aggregate.
   *
   * @param aggregateId - The aggregate (session) ID
   * @param aggregateType - Type name (e.g. 'Session')
   * @param eventType - Event class name (e.g. 'SessionStartedEvent')
   * @param data - The event payload (stored as JSONB)
   * @param expectedVersion - Number of existing events we expect (0 = new aggregate)
   *
   * @throws Error if version conflict (UNIQUE constraint violation)
   */
  async save(
    aggregateId: string,
    aggregateType: string,
    eventType: string,
    data: Record<string, unknown>,
    expectedVersion: number,
  ): Promise<StoredEvent> {
    const version = expectedVersion + 1;

    try {
      const result = await this.pool.query<StoredEvent>(
        `INSERT INTO events (aggregate_id, aggregate_type, event_type, version, data)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id AS sequence, aggregate_id, aggregate_type, event_type, version, data, created_at`,
        [aggregateId, aggregateType, eventType, version, JSON.stringify(data)],
      );

      const storedEvent = result.rows[0];
      // PostgreSQL returns created_at as Date object, convert to ISO string
      storedEvent.created_at = new Date(storedEvent.created_at).toISOString();

      this.logger.log(
        `[${eventType}] aggregate=${aggregateId} version=${version} seq=${storedEvent.sequence}`,
      );

      return storedEvent;
    } catch (error: unknown) {
      // PostgreSQL unique_violation = code 23505
      if (
        error instanceof Error &&
        'code' in error &&
        (error as { code: string }).code === '23505'
      ) {
        throw new ConcurrencyConflictException(
          `Concurrency conflict for ${aggregateType} ${aggregateId}: ` +
            `version ${version} already exists`,
        );
      }
      throw error;
    }
  }

  /**
   * Get all events for a specific aggregate, ordered by version.
   * Used to rehydrate (rebuild) an aggregate from its event history.
   */
  async getEvents(aggregateId: string): Promise<StoredEvent[]> {
    const result = await this.pool.query<StoredEvent>(
      `SELECT id AS sequence, aggregate_id, aggregate_type, event_type, version, data, created_at
       FROM events
       WHERE aggregate_id = $1
       ORDER BY version`,
      [aggregateId],
    );

    return result.rows.map((row) => ({
      ...row,
      created_at: new Date(row.created_at).toISOString(),
    }));
  }

  /**
   * Get ALL events across ALL aggregates, ordered by global sequence (id).
   * Used for the demo browsing endpoint.
   */
  async getAllEvents(): Promise<StoredEvent[]> {
    const result = await this.pool.query<StoredEvent>(
      `SELECT id AS sequence, aggregate_id, aggregate_type, event_type, version, data, created_at
       FROM events
       ORDER BY id`,
    );

    return result.rows.map((row) => ({
      ...row,
      created_at: new Date(row.created_at).toISOString(),
    }));
  }

  /**
   * Get the total number of events stored.
   */
  async getEventCount(): Promise<number> {
    const result = await this.pool.query<{ count: string }>(
      'SELECT COUNT(*)::int AS count FROM events',
    );
    return Number(result.rows[0].count);
  }

  /**
   * Get the number of distinct aggregates.
   */
  async getAggregateCount(): Promise<number> {
    const result = await this.pool.query<{ count: string }>(
      'SELECT COUNT(DISTINCT aggregate_id)::int AS count FROM events',
    );
    return Number(result.rows[0].count);
  }
}
