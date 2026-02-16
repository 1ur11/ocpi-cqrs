import { CdrDimensionType } from './enums/index.js';

/**
 * OCPI 2.2.1 CDR Dimension
 * @see https://github.com/ocpi/ocpi/blob/master/mod_cdrs.asciidoc#133-cdrdimension-class
 *
 * A single dimension of a charging period (e.g. 15.5 kWh of ENERGY).
 */
export interface CdrDimension {
  /** Type of CDR dimension */
  type: CdrDimensionType;

  /** Volume of the dimension (e.g. 15.5 for 15.5 kWh) */
  volume: number;
}

/**
 * OCPI 2.2.1 Charging Period
 * @see https://github.com/ocpi/ocpi/blob/master/mod_cdrs.asciidoc#132-chargingperiod-class
 *
 * A period of charging within a session, broken down by dimensions.
 * A session can have multiple charging periods (e.g. charging + parking).
 */
export interface ChargingPeriod {
  /** Start timestamp of this period (ISO 8601) */
  start_date_time: string;

  /** List of dimensions that describe this period */
  dimensions: CdrDimension[];
}
