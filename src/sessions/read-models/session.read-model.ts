import { SessionStatus, AuthMethod } from '../domain/enums/index.js';
import { ChargingPeriod } from '../domain/charging-period.vo.js';

/**
 * Session Read Model — the "Q" side of CQRS.
 *
 * This is a flat, denormalized snapshot of a session's CURRENT state.
 * Built and maintained by the projection handler as events arrive.
 *
 * Unlike the event store (append-only log of what happened),
 * the read model is overwritten on every event so it always
 * reflects the latest state — optimized for fast queries.
 *
 * In production this could live in:
 * - A separate PostgreSQL table
 * - Redis (for fast lookups)
 * - Elasticsearch (for full-text search)
 * - MongoDB (for flexible querying)
 *
 * For our demo, it's an in-memory Map.
 */
export interface SessionReadModel {
  /** Unique session ID (UUID) */
  id: string;

  /** ISO-3166 alpha-2 country code of the CPO */
  country_code: string;

  /** CPO party ID (OCPI party_id) */
  party_id: string;

  /** Location where charging happens */
  location_id: string;

  /** EVSE within the location */
  evse_uid: string;

  /** Connector on the EVSE */
  connector_id: string;

  /** Token that authorized this session */
  token_uid: string;

  /** How the driver authenticated */
  auth_method: AuthMethod;

  /** Currency code (ISO-4217, e.g. "EUR") */
  currency: string;

  /** Current session status */
  status: SessionStatus;

  /** When the session started */
  start_date_time: string;

  /** When the session ended (only set after COMPLETED) */
  end_date_time?: string;

  /** Total energy delivered so far (kWh) */
  kwh: number;

  /** Total cost so far */
  total_cost: number;

  /** Charging period breakdown */
  charging_periods: ChargingPeriod[];

  /** Last time this read model was updated */
  last_updated: string;
}
