import { SessionStatus, AuthMethod, CdrDimensionType } from './enums/index.js';
import { ChargingPeriod } from './charging-period.vo.js';
import { SessionInvariantViolationException } from './exceptions/domain.exceptions.js';

/**
 * Domain event interfaces used by the aggregate.
 * These are simple shapes — the actual event classes are defined in Step 4.
 * The aggregate only produces plain data, no framework dependencies.
 */
export interface SessionStartedData {
  session_id: string;
  country_code: string;
  party_id: string;
  location_id: string;
  evse_uid: string;
  connector_id: string;
  token_uid: string;
  auth_method: AuthMethod;
  currency: string;
  start_date_time: string;
  kwh: number;
  total_cost: number;
  status: SessionStatus;
}

export interface SessionUpdatedData {
  session_id: string;
  kwh: number;
  total_cost: number;
  charging_periods: ChargingPeriod[];
  last_updated: string;
}

export interface SessionCompletedData {
  session_id: string;
  kwh: number;
  total_cost: number;
  end_date_time: string;
  charging_periods: ChargingPeriod[];
  status: SessionStatus;
  last_updated: string;
}

/**
 * Session Aggregate — The heart of the domain.
 *
 * Enforces all business rules for an OCPI 2.2.1 charging session.
 * Pure domain logic — NO framework imports, NO database, NO HTTP.
 *
 * Usage:
 *   1. Create new aggregate → call start() → get SessionStartedData
 *   2. Load from events → call apply() for each past event → then call update()/complete()
 */
export class SessionAggregate {
  private _id: string = '';
  private _country_code: string = '';
  private _party_id: string = '';
  private _location_id: string = '';
  private _evse_uid: string = '';
  private _connector_id: string = '';
  private _token_uid: string = '';
  private _auth_method: AuthMethod = AuthMethod.AUTH_REQUEST;
  private _currency: string = 'EUR';
  private _status: SessionStatus | null = null;
  private _kwh: number = 0;
  private _total_cost: number = 0;
  private _start_date_time: string = '';
  private _end_date_time: string | null = null;
  private _charging_periods: ChargingPeriod[] = [];
  private _version: number = 0;

  /** Current aggregate version (number of events applied) */
  get version(): number {
    return this._version;
  }

  get id(): string {
    return this._id;
  }

  get status(): SessionStatus | null {
    return this._status;
  }

  /**
   * Start a new charging session.
   *
   * Business rules:
   * - Session can only be started once
   * - Must have location, EVSE, connector, and token
   */
  start(params: {
    session_id: string;
    country_code: string;
    party_id: string;
    location_id: string;
    evse_uid: string;
    connector_id: string;
    token_uid: string;
    auth_method: AuthMethod;
    currency?: string;
  }): SessionStartedData {
    // Invariant: cannot start an already-started session
    if (this._status !== null) {
      throw new SessionInvariantViolationException(
        `Session already exists with status ${this._status}`,
      );
    }

    // Business rule: required fields
    if (!params.location_id)
      throw new SessionInvariantViolationException('location_id is required');
    if (!params.evse_uid)
      throw new SessionInvariantViolationException('evse_uid is required');
    if (!params.connector_id)
      throw new SessionInvariantViolationException('connector_id is required');
    if (!params.token_uid)
      throw new SessionInvariantViolationException('token_uid is required');

    const now = new Date().toISOString();

    return {
      session_id: params.session_id,
      country_code: params.country_code,
      party_id: params.party_id,
      location_id: params.location_id,
      evse_uid: params.evse_uid,
      connector_id: params.connector_id,
      token_uid: params.token_uid,
      auth_method: params.auth_method,
      currency: params.currency ?? 'EUR',
      start_date_time: now,
      kwh: 0,
      total_cost: 0,
      status: SessionStatus.ACTIVE,
    };
  }

  /**
   * Update a running session with new meter values.
   *
   * Business rules:
   * - Can only update ACTIVE sessions
   * - kwh cannot decrease (energy doesn't flow backwards)
   * - total_cost cannot decrease
   */
  update(params: { kwh: number; total_cost: number }): SessionUpdatedData {
    // Invariant: must be active
    if (this._status !== SessionStatus.ACTIVE) {
      throw new SessionInvariantViolationException(
        `Cannot update session with status ${this._status}`,
      );
    }

    // Business rule: energy can't decrease
    if (params.kwh < this._kwh) {
      throw new SessionInvariantViolationException(
        `kwh cannot decrease: current=${this._kwh}, received=${params.kwh}`,
      );
    }

    // Business rule: cost can't decrease
    if (params.total_cost < this._total_cost) {
      throw new SessionInvariantViolationException(
        `total_cost cannot decrease: current=${this._total_cost}, received=${params.total_cost}`,
      );
    }

    const now = new Date().toISOString();

    // Build a new charging period for the energy added
    const energyDelta = params.kwh - this._kwh;
    const charging_periods: ChargingPeriod[] = [
      ...this._charging_periods,
      {
        start_date_time: now,
        dimensions: [{ type: CdrDimensionType.ENERGY, volume: energyDelta }],
      },
    ];

    return {
      session_id: this._id,
      kwh: params.kwh,
      total_cost: params.total_cost,
      charging_periods,
      last_updated: now,
    };
  }

  /**
   * Complete the charging session.
   *
   * Business rules:
   * - Can only complete ACTIVE sessions
   */
  complete(): SessionCompletedData {
    // Invariant: must be active
    if (this._status !== SessionStatus.ACTIVE) {
      throw new SessionInvariantViolationException(
        `Cannot complete session with status ${this._status}`,
      );
    }

    const now = new Date().toISOString();

    return {
      session_id: this._id,
      kwh: this._kwh,
      total_cost: this._total_cost,
      end_date_time: now,
      charging_periods: this._charging_periods,
      status: SessionStatus.COMPLETED,
      last_updated: now,
    };
  }

  /**
   * Apply a past event to rebuild aggregate state (event sourcing).
   *
   * Called when loading an aggregate from the event store:
   * 1. Load all events for this session ID
   * 2. Call apply() for each event in order
   * 3. Aggregate now has current state
   */
  applyStarted(data: SessionStartedData): void {
    this._id = data.session_id;
    this._country_code = data.country_code;
    this._party_id = data.party_id;
    this._location_id = data.location_id;
    this._evse_uid = data.evse_uid;
    this._connector_id = data.connector_id;
    this._token_uid = data.token_uid;
    this._auth_method = data.auth_method;
    this._currency = data.currency;
    this._status = SessionStatus.ACTIVE;
    this._kwh = 0;
    this._total_cost = 0;
    this._start_date_time = data.start_date_time;
    this._version++;
  }

  applyUpdated(data: SessionUpdatedData): void {
    this._kwh = data.kwh;
    this._total_cost = data.total_cost;
    this._charging_periods = data.charging_periods;
    this._version++;
  }

  applyCompleted(data: SessionCompletedData): void {
    this._status = SessionStatus.COMPLETED;
    this._end_date_time = data.end_date_time;
    this._kwh = data.kwh;
    this._total_cost = data.total_cost;
    this._charging_periods = data.charging_periods;
    this._version++;
  }
}
