import {
  Location,
  Tariff,
  ConnectorType,
  PowerType,
  EvseStatus,
} from './location.types.js';

/**
 * Mock OCPI 2.2.1 Locations & Tariffs — realistic Dutch EV charging network.
 *
 * Simulates a CPO called "GreenCharge NL" (party_id: "GCN")
 * operating charging stations across the Netherlands.
 *
 * All data follows OCPI 2.2.1 structure with real-world
 * Dutch addresses, coordinates, and EUR tariffs.
 */

// ─── TARIFFS ──────────────────────────────────────────────

export const TARIFFS: Tariff[] = [
  {
    country_code: 'NL',
    party_id: 'GCN',
    id: 'TARIFF-AC-STD',
    currency: 'EUR',
    price_per_kwh: 0.35,
    price_per_hour: 0,
    parking_price_per_hour: 0,
    last_updated: '2026-01-01T00:00:00Z',
  },
  {
    country_code: 'NL',
    party_id: 'GCN',
    id: 'TARIFF-DC-FAST',
    currency: 'EUR',
    price_per_kwh: 0.59,
    price_per_hour: 0,
    parking_price_per_hour: 5.0,
    last_updated: '2026-01-01T00:00:00Z',
  },
  {
    country_code: 'NL',
    party_id: 'GCN',
    id: 'TARIFF-DC-ULTRA',
    currency: 'EUR',
    price_per_kwh: 0.69,
    price_per_hour: 0,
    parking_price_per_hour: 10.0,
    last_updated: '2026-01-01T00:00:00Z',
  },
  {
    country_code: 'DE',
    party_id: 'GCN',
    id: 'TARIFF-DE-AC',
    currency: 'EUR',
    price_per_kwh: 0.45,
    price_per_hour: 0,
    parking_price_per_hour: 0,
    last_updated: '2026-01-01T00:00:00Z',
  },
];

// ─── LOCATIONS ────────────────────────────────────────────

export const LOCATIONS: Location[] = [
  // ── Location 1: Amsterdam city center ──
  {
    country_code: 'NL',
    party_id: 'GCN',
    id: 'AMS-001',
    name: 'Amsterdam Centraal Parking',
    address: 'De Ruijterkade 5',
    city: 'Amsterdam',
    postal_code: '1012 AA',
    country: 'NLD',
    coordinates: { latitude: '52.378906', longitude: '4.900270' },
    operator: { name: 'GreenCharge NL' },
    time_zone: 'Europe/Amsterdam',
    last_updated: '2026-01-15T10:00:00Z',
    evses: [
      {
        uid: 'AMS-001-E1',
        evse_id: 'NL*GCN*E001001',
        status: EvseStatus.AVAILABLE,
        physical_reference: 'Parking P2, spot 42',
        connectors: [
          {
            id: 'C1',
            standard: ConnectorType.IEC_62196_T2,
            format: 'SOCKET',
            power_type: PowerType.AC_3_PHASE,
            max_voltage: 400,
            max_amperage: 32,
            max_electric_power: 22,
            tariff_id: 'TARIFF-AC-STD',
          },
        ],
      },
      {
        uid: 'AMS-001-E2',
        evse_id: 'NL*GCN*E001002',
        status: EvseStatus.AVAILABLE,
        physical_reference: 'Parking P2, spot 43',
        connectors: [
          {
            id: 'C1',
            standard: ConnectorType.IEC_62196_T2,
            format: 'SOCKET',
            power_type: PowerType.AC_3_PHASE,
            max_voltage: 400,
            max_amperage: 32,
            max_electric_power: 22,
            tariff_id: 'TARIFF-AC-STD',
          },
        ],
      },
    ],
  },

  // ── Location 2: Rotterdam highway fast charger ──
  {
    country_code: 'NL',
    party_id: 'GCN',
    id: 'RTM-001',
    name: 'Rotterdam A15 Fast Charge Hub',
    address: 'Europaweg 200',
    city: 'Rotterdam',
    postal_code: '3199 LD',
    country: 'NLD',
    coordinates: { latitude: '51.907845', longitude: '4.489988' },
    operator: { name: 'GreenCharge NL' },
    time_zone: 'Europe/Amsterdam',
    last_updated: '2026-01-20T14:00:00Z',
    evses: [
      {
        uid: 'RTM-001-E1',
        evse_id: 'NL*GCN*E002001',
        status: EvseStatus.AVAILABLE,
        physical_reference: 'Station A, bay 1',
        connectors: [
          {
            id: 'C1',
            standard: ConnectorType.IEC_62196_T2_COMBO,
            format: 'CABLE',
            power_type: PowerType.DC,
            max_voltage: 920,
            max_amperage: 200,
            max_electric_power: 150,
            tariff_id: 'TARIFF-DC-FAST',
          },
          {
            id: 'C2',
            standard: ConnectorType.CHADEMO,
            format: 'CABLE',
            power_type: PowerType.DC,
            max_voltage: 500,
            max_amperage: 120,
            max_electric_power: 50,
            tariff_id: 'TARIFF-DC-FAST',
          },
        ],
      },
      {
        uid: 'RTM-001-E2',
        evse_id: 'NL*GCN*E002002',
        status: EvseStatus.AVAILABLE,
        physical_reference: 'Station A, bay 2',
        connectors: [
          {
            id: 'C1',
            standard: ConnectorType.IEC_62196_T2_COMBO,
            format: 'CABLE',
            power_type: PowerType.DC,
            max_voltage: 920,
            max_amperage: 200,
            max_electric_power: 150,
            tariff_id: 'TARIFF-DC-FAST',
          },
        ],
      },
    ],
  },

  // ── Location 3: Utrecht ultra-fast charging plaza ──
  {
    country_code: 'NL',
    party_id: 'GCN',
    id: 'UTR-001',
    name: 'Utrecht Jaarbeurs Ultra-Fast',
    address: 'Jaarbeursplein 22',
    city: 'Utrecht',
    postal_code: '3521 AP',
    country: 'NLD',
    coordinates: { latitude: '52.088722', longitude: '5.110500' },
    operator: { name: 'GreenCharge NL' },
    time_zone: 'Europe/Amsterdam',
    last_updated: '2026-02-01T09:00:00Z',
    evses: [
      {
        uid: 'UTR-001-E1',
        evse_id: 'NL*GCN*E003001',
        status: EvseStatus.AVAILABLE,
        physical_reference: 'Ultra-fast bay 1',
        connectors: [
          {
            id: 'C1',
            standard: ConnectorType.IEC_62196_T2_COMBO,
            format: 'CABLE',
            power_type: PowerType.DC,
            max_voltage: 920,
            max_amperage: 500,
            max_electric_power: 350,
            tariff_id: 'TARIFF-DC-ULTRA',
          },
        ],
      },
      {
        uid: 'UTR-001-E2',
        evse_id: 'NL*GCN*E003002',
        status: EvseStatus.AVAILABLE,
        physical_reference: 'Ultra-fast bay 2',
        connectors: [
          {
            id: 'C1',
            standard: ConnectorType.IEC_62196_T2_COMBO,
            format: 'CABLE',
            power_type: PowerType.DC,
            max_voltage: 920,
            max_amperage: 500,
            max_electric_power: 350,
            tariff_id: 'TARIFF-DC-ULTRA',
          },
        ],
      },
    ],
  },

  // ── Location 4: German cross-border location ──
  {
    country_code: 'DE',
    party_id: 'GCN',
    id: 'DUS-001',
    name: 'Düsseldorf Königsallee Charger',
    address: 'Königsallee 60',
    city: 'Düsseldorf',
    postal_code: '40212',
    country: 'DEU',
    coordinates: { latitude: '51.225402', longitude: '6.782048' },
    operator: { name: 'GreenCharge NL' },
    time_zone: 'Europe/Berlin',
    last_updated: '2026-02-10T12:00:00Z',
    evses: [
      {
        uid: 'DUS-001-E1',
        evse_id: 'DE*GCN*E004001',
        status: EvseStatus.AVAILABLE,
        physical_reference: 'Parking level -1, spot 8',
        connectors: [
          {
            id: 'C1',
            standard: ConnectorType.IEC_62196_T2,
            format: 'SOCKET',
            power_type: PowerType.AC_3_PHASE,
            max_voltage: 400,
            max_amperage: 32,
            max_electric_power: 22,
            tariff_id: 'TARIFF-DE-AC',
          },
        ],
      },
    ],
  },
];
