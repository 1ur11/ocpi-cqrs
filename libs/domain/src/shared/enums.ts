/**
 * OCPI 2.2.1 Connector Types
 * @see https://github.com/ocpi/ocpi/blob/master/mod_locations.asciidoc
 */
export enum ConnectorType {
  IEC_62196_T2 = 'IEC_62196_T2',
  IEC_62196_T2_COMBO = 'IEC_62196_T2_COMBO',
  CHADEMO = 'CHADEMO',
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
 * OCPI 2.2.1 Tariff Dimension Type
 */
export enum TariffDimensionType {
  ENERGY = 'ENERGY',
  FLAT = 'FLAT',
  PARKING_TIME = 'PARKING_TIME',
  TIME = 'TIME',
}
