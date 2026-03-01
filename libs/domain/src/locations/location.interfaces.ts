import { ConnectorType, PowerType, EvseStatus } from '../shared/enums.js';

/**
 * OCPI 2.2.1 GeoLocation
 */
export interface GeoLocation {
  latitude: string;
  longitude: string;
}

/**
 * OCPI 2.2.1 Connector — pure domain interface
 */
export interface Connector {
  id: string;
  standard: ConnectorType;
  format: 'SOCKET' | 'CABLE';
  power_type: PowerType;
  max_voltage: number;
  max_amperage: number;
  max_electric_power: number;
  tariff_id?: string;
  last_updated: string;
}

/**
 * OCPI 2.2.1 EVSE — pure domain interface
 */
export interface Evse {
  uid: string;
  evse_id?: string;
  status: EvseStatus;
  connectors: Connector[];
  physical_reference?: string;
  last_updated: string;
}

/**
 * OCPI 2.2.1 Location — pure domain interface
 */
export interface Location {
  country_code: string;
  party_id: string;
  id: string;
  name: string;
  address: string;
  city: string;
  postal_code?: string;
  country: string;
  coordinates: GeoLocation;
  evses: Evse[];
  operator?: { name: string };
  time_zone: string;
  publish: boolean;
  last_updated: string;
}
