import { ChargingPeriod } from '../../sessions/domain/charging-period.vo.js';

/**
 * Command: Create a Charge Detail Record (CDR).
 *
 * Dispatched automatically by the SessionSaga when a session completes.
 * In OCPI 2.2.1, the CDR is the final billing document that the CPO
 * sends to the eMSP after a charging session ends.
 *
 * In a full implementation, the CDR would include:
 * - All charging periods with detailed cost breakdowns
 * - Tariff references
 * - Location/EVSE/Connector details
 * - Total energy, time, parking time, costs
 *
 * For our demo, we carry the essential fields from the completed session.
 */
export class CreateCdrCommand {
  constructor(
    /** The session this CDR is based on */
    public readonly session_id: string,

    /** Total energy delivered (kWh) */
    public readonly kwh: number,

    /** Total cost of the session */
    public readonly total_cost: number,

    /** When the session ended */
    public readonly end_date_time: string,

    /** Charging period breakdown */
    public readonly charging_periods: ChargingPeriod[],

    /** Currency code (ISO-4217) */
    public readonly currency: string,
  ) {}
}
