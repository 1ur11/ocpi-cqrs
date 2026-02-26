/**
 * OCPI 2.2.1 Connector Types
 * @see https://github.com/ocpi/ocpi/blob/master/mod_locations.asciidoc
 */
export enum ConnectorType {
  /** Type 2 — standard EU AC connector */
  IEC_62196_T2 = 'IEC_62196_T2',

  /** CCS2 — Combined Charging System (DC fast charge, EU) */
  IEC_62196_T2_COMBO = 'IEC_62196_T2_COMBO',

  /** CHAdeMO — Japanese DC fast charge standard */
  CHADEMO = 'CHADEMO',

  /** Standard household socket */
  DOMESTIC_E = 'DOMESTIC_E',
}

/**
 * OCPI 2.2.1 Power Type
 */
export enum PowerType {
  AC_1_PHASE = 'AC_1_PHASE',
  AC_3_PHASE = 'AC_3_PHASE',
  DC = 'DC',
}

/**
 * OCPI 2.2.1 EVSE Status
 */
export enum EvseStatus {
  AVAILABLE = 'AVAILABLE',
  CHARGING = 'CHARGING',
  BLOCKED = 'BLOCKED',
  OUT_OF_ORDER = 'OUT_OF_ORDER',
  REMOVED = 'REMOVED',
}

/**
 * OCPI 2.2.1 Connector
 */
export interface Connector {
  id: string;
  standard: ConnectorType;
  format: 'SOCKET' | 'CABLE';
  power_type: PowerType;
  max_voltage: number;
  max_amperage: number;
  /** Max power in kW */
  max_electric_power: number;
  tariff_id: string;
}

/**
 * OCPI 2.2.1 EVSE
 */
export interface Evse {
  uid: string;
  evse_id: string;
  status: EvseStatus;
  connectors: Connector[];
  /** Physical reference (printed on the station) */
  physical_reference?: string;
}

/**
 * OCPI 2.2.1 GeoLocation
 */
export interface GeoLocation {
  latitude: string;
  longitude: string;
}

/**
 * OCPI 2.2.1 Location
 */
export interface Location {
  country_code: string;
  party_id: string;
  id: string;
  name: string;
  address: string;
  city: string;
  postal_code: string;
  country: string;
  coordinates: GeoLocation;
  evses: Evse[];
  /** Charging network operator name */
  operator?: { name: string };
  /** Timezone */
  time_zone: string;
  last_updated: string;
}

/**
 * OCPI 2.2.1 Tariff (simplified for demo)
 */
export interface Tariff {
  country_code: string;
  party_id: string;
  id: string;
  currency: string;
  /** Price per kWh */
  price_per_kwh: number;
  /** Optional time-based cost (per hour) */
  price_per_hour?: number;
  /** Optional parking fee (per hour, after charging) */
  parking_price_per_hour?: number;
  last_updated: string;
}
