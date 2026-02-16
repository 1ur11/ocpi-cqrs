/**
 * Shape of an event persisted in the event store.
 *
 * This is what gets stored — the domain event data plus metadata
 * (aggregate ID, version, timestamp, event type).
 */
export interface StoredEvent {
  /** Auto-incremented global sequence number */
  sequence: number;

  /** ID of the aggregate this event belongs to (e.g. session ID) */
  aggregate_id: string;

  /** Type of aggregate (e.g. 'Session') */
  aggregate_type: string;

  /** Event class name (e.g. 'SessionStartedEvent') */
  event_type: string;

  /** The full event payload */
  data: Record<string, unknown>;

  /** Version within this aggregate (1, 2, 3...) for ordering and optimistic concurrency */
  version: number;

  /** When the event was stored (ISO 8601) */
  created_at: string;
}
