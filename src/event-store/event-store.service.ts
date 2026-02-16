import { Injectable, Logger } from '@nestjs/common';
import { StoredEvent } from './stored-event.js';

/**
 * In-Memory Event Store
 *
 * Stores all domain events in a Map keyed by aggregate ID.
 * Each aggregate has an ordered list of events (version 1, 2, 3...).
 *
 * In production this would be PostgreSQL / EventStoreDB.
 * The interface stays the same — only the storage backend changes.
 */
@Injectable()
export class EventStoreService {
  private readonly logger = new Logger(EventStoreService.name);

  /** Events grouped by aggregate ID */
  private readonly store = new Map<string, StoredEvent[]>();

  /** Global sequence counter (like a DB auto-increment) */
  private sequence = 0;

  /**
   * Save a new event for an aggregate.
   *
   * @param aggregateId - The aggregate (session) ID
   * @param aggregateType - Type name (e.g. 'Session')
   * @param eventType - Event class name (e.g. 'SessionStartedEvent')
   * @param data - The event payload
   * @param expectedVersion - Optimistic concurrency: the version we expect the aggregate to be at
   *
   * @throws Error if expectedVersion doesn't match (concurrent modification)
   */
  save(
    aggregateId: string,
    aggregateType: string,
    eventType: string,
    data: Record<string, unknown>,
    expectedVersion: number,
  ): StoredEvent {
    const events = this.store.get(aggregateId) ?? [];
    const currentVersion = events.length;

    // Optimistic concurrency check
    if (currentVersion !== expectedVersion) {
      throw new Error(
        `Concurrency conflict for ${aggregateType} ${aggregateId}: ` +
          `expected version ${expectedVersion}, but current is ${currentVersion}`,
      );
    }

    const storedEvent: StoredEvent = {
      sequence: ++this.sequence,
      aggregate_id: aggregateId,
      aggregate_type: aggregateType,
      event_type: eventType,
      data,
      version: currentVersion + 1,
      created_at: new Date().toISOString(),
    };

    events.push(storedEvent);
    this.store.set(aggregateId, events);

    this.logger.log(
      `[${eventType}] aggregate=${aggregateId} version=${storedEvent.version} seq=${storedEvent.sequence}`,
    );

    return storedEvent;
  }

  /**
   * Get all events for a specific aggregate, ordered by version.
   * Used to rehydrate (rebuild) an aggregate from its event history.
   */
  getEvents(aggregateId: string): StoredEvent[] {
    return this.store.get(aggregateId) ?? [];
  }

  /**
   * Get ALL events across ALL aggregates, ordered by global sequence.
   * Used for the demo browsing endpoint.
   */
  getAllEvents(): StoredEvent[] {
    const allEvents: StoredEvent[] = [];
    for (const events of this.store.values()) {
      allEvents.push(...events);
    }
    return allEvents.sort((a, b) => a.sequence - b.sequence);
  }

  /**
   * Get the total number of events stored.
   */
  getEventCount(): number {
    let count = 0;
    for (const events of this.store.values()) {
      count += events.length;
    }
    return count;
  }

  /**
   * Get the number of distinct aggregates.
   */
  getAggregateCount(): number {
    return this.store.size;
  }
}
