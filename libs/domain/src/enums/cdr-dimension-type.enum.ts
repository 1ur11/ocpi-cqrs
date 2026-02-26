/**
 * OCPI 2.2.1 CDR Dimension Type
 * @see https://github.com/ocpi/ocpi/blob/master/mod_cdrs.asciidoc#141-cdrdimensiontype-enum
 *
 * Used in ChargingPeriod dimensions to describe what was consumed.
 */
export enum CdrDimensionType {
  /** Average charging current during this period (A) */
  CURRENT = 'CURRENT',

  /** Total energy consumed during this period (kWh) */
  ENERGY = 'ENERGY',

  /** Total energy exported back to the grid (kWh) */
  ENERGY_EXPORT = 'ENERGY_EXPORT',

  /** Total energy imported from the grid (kWh) */
  ENERGY_IMPORT = 'ENERGY_IMPORT',

  /** Maximum current during this period (A) */
  MAX_CURRENT = 'MAX_CURRENT',

  /** Minimum current during this period (A) */
  MIN_CURRENT = 'MIN_CURRENT',

  /** Maximum power during this period (kW) */
  MAX_POWER = 'MAX_POWER',

  /** Minimum power during this period (kW) */
  MIN_POWER = 'MIN_POWER',

  /** Time not charging: EV is connected but not charging (hours) */
  PARKING_TIME = 'PARKING_TIME',

  /** Average power during this period (kW) */
  POWER = 'POWER',

  /** Time reserved but not yet charging (hours) */
  RESERVATION_TIME = 'RESERVATION_TIME',

  /** State of charge at start/end of this period (%) */
  STATE_OF_CHARGE = 'STATE_OF_CHARGE',

  /** Time charging: duration of this period (hours) */
  TIME = 'TIME',
}
