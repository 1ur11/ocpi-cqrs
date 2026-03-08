/**
 * DTO for POST /simulate/start
 *
 * Location fields are required (which charger to use).
 * Car fields are optional — omitted values are randomly generated.
 */
export class SimulateChargingDto {
  /** ISO-3166 alpha-2 country code of the CPO (e.g. "NL") */
  country_code!: string;

  /** CPO's party_id (e.g. "GCN") */
  party_id!: string;

  /** Location where charging should start (e.g. "AMS-001") */
  location_id!: string;

  /** EVSE within the location (e.g. "AMS-001-E1") */
  evse_uid!: string;

  /** Connector on the EVSE (e.g. "C1") */
  connector_id!: string;

  /** Token UID — auto-generated if omitted */
  token_uid?: string;

  /** Auth method — defaults to "WHITELIST" */
  auth_method?: string;

  /** Car model name — random if omitted (e.g. "Tesla Model 3 LR") */
  car_model?: string;

  /** Current battery level in % (0–100) — random 10–60 if omitted */
  battery_level?: number;

  /** Target state of charge in % — random 80–100 if omitted */
  target_soc?: number;

  /** Override max charging speed in kW */
  charging_speed_kw?: number;

  /** Connector max power in kW (used for effective speed calculation) */
  connector_power_kw?: number;

  /** Tariff price per kWh in EUR (used for cost calculation) */
  tariff_price_per_kwh?: number;

  /** Simulated interval tick in ms — defaults to 5000 (5s) */
  tick_interval_ms?: number;

  /** Simulated minutes of charging per tick — defaults to 5 */
  simulated_minutes_per_tick?: number;
}
