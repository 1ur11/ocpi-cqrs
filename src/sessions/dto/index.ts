import { AuthMethod } from '../domain/enums/index.js';

/**
 * DTO for POST /cpo/sessions/start
 *
 * What you send from Postman to simulate an eMSP requesting
 * the CPO to start a charging session.
 *
 * All fields use snake_case per OCPI 2.2.1 spec.
 *
 * Example Postman body (Amsterdam AC 22kW):
 * {
 *   "country_code": "NL",
 *   "party_id": "GCN",
 *   "location_id": "AMS-001",
 *   "evse_uid": "AMS-001-E1",
 *   "connector_id": "C1",
 *   "token_uid": "TOKEN-001",
 *   "auth_method": "WHITELIST"
 * }
 *
 * Example (Rotterdam DC 150kW fast charge):
 * {
 *   "country_code": "NL",
 *   "party_id": "GCN",
 *   "location_id": "RTM-001",
 *   "evse_uid": "RTM-001-E1",
 *   "connector_id": "C1",
 *   "token_uid": "TOKEN-002",
 *   "auth_method": "AUTH_REQUEST"
 * }
 *
 * Note: currency is auto-resolved from the tariff — no need to send it.
 */
export class StartSessionDto {
  /** ISO-3166 alpha-2 country code of the CPO (e.g. "NL") */
  country_code!: string;

  /** CPO's party_id (e.g. "TNM") */
  party_id!: string;

  /** Location where charging should start */
  location_id!: string;

  /** EVSE within the location */
  evse_uid!: string;

  /** Connector on the EVSE */
  connector_id!: string;

  /** Token that authorized this session */
  token_uid!: string;

  /** How the driver authenticated */
  auth_method!: AuthMethod;

  /** ISO-4217 currency code — auto-resolved from tariff if not provided */
  currency?: string;
}

/**
 * DTO for PATCH /cpo/sessions/:id/update
 *
 * Simulates new meter values arriving from the charge point.
 *
 * Example Postman body:
 * {
 *   "kwh": 15.5,
 *   "total_cost": 7.75
 * }
 */
export class UpdateSessionDto {
  /** Total energy delivered so far (kWh) — must be >= previous value */
  kwh!: number;

  /** Total cost so far — must be >= previous value */
  total_cost!: number;
}
