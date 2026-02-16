import { Injectable, Logger } from '@nestjs/common';
import {
  Location,
  Evse,
  Connector,
  Tariff,
  EvseStatus,
} from './location.types.js';
import { LOCATIONS, TARIFFS } from './mock-locations.js';

/**
 * Location Service — validates location/EVSE/connector references.
 *
 * In production, this would query a Location database.
 * For our demo, it reads from the mock data.
 *
 * Used by the start session flow to:
 * 1. Validate that the location/EVSE/connector exist
 * 2. Resolve the tariff → get the correct currency
 */
@Injectable()
export class LocationService {
  private readonly logger = new Logger(LocationService.name);

  /** Find a location by country_code + party_id + location_id */
  findLocation(
    countryCode: string,
    partyId: string,
    locationId: string,
  ): Location | undefined {
    return LOCATIONS.find(
      (loc) =>
        loc.country_code === countryCode &&
        loc.party_id === partyId &&
        loc.id === locationId,
    );
  }

  /** Find an EVSE within a location */
  findEvse(location: Location, evseUid: string): Evse | undefined {
    return location.evses.find((e) => e.uid === evseUid);
  }

  /** Find a connector within an EVSE */
  findConnector(evse: Evse, connectorId: string): Connector | undefined {
    return evse.connectors.find((c) => c.id === connectorId);
  }

  /** Resolve the tariff for a connector → includes currency */
  findTariff(tariffId: string): Tariff | undefined {
    return TARIFFS.find((t) => t.id === tariffId);
  }

  /**
   * Validate a full location reference and return the resolved currency.
   *
   * @throws Error if location, EVSE, or connector not found
   * @returns { currency, connector, tariff } resolved data
   */
  validateAndResolve(
    countryCode: string,
    partyId: string,
    locationId: string,
    evseUid: string,
    connectorId: string,
  ): { currency: string; connector: Connector; tariff: Tariff } {
    const location = this.findLocation(countryCode, partyId, locationId);
    if (!location) {
      throw new Error(
        `Unknown location: ${countryCode}/${partyId}/${locationId}. ` +
          `Available: ${LOCATIONS.map((l) => `${l.country_code}/${l.party_id}/${l.id}`).join(', ')}`,
      );
    }

    const evse = this.findEvse(location, evseUid);
    if (!evse) {
      throw new Error(
        `Unknown EVSE: ${evseUid} at ${location.name}. ` +
          `Available: ${location.evses.map((e) => e.uid).join(', ')}`,
      );
    }

    const connector = this.findConnector(evse, connectorId);
    if (!connector) {
      throw new Error(
        `Unknown connector: ${connectorId} on EVSE ${evseUid}. ` +
          `Available: ${evse.connectors.map((c) => c.id).join(', ')}`,
      );
    }

    const tariff = this.findTariff(connector.tariff_id);
    if (!tariff) {
      throw new Error(`Tariff ${connector.tariff_id} not found`);
    }

    this.logger.log(
      `✅ Validated: ${location.name} → ${evse.uid}/${connector.id} ` +
        `(${connector.standard}, ${connector.max_electric_power}kW, ` +
        `${tariff.price_per_kwh} ${tariff.currency}/kWh)`,
    );

    return { currency: tariff.currency, connector, tariff };
  }

  /**
   * Update the status of an EVSE (e.g. AVAILABLE → CHARGING).
   *
   * In OCPI 2.2.1, EVSE status reflects the physical state:
   * - AVAILABLE: ready for a new session
   * - CHARGING: a session is active on this EVSE
   *
   * In production, this would be updated by the charge point (OCPP)
   * and pushed to eMSPs. For our demo, we update it from session events.
   */
  setEvseStatus(
    countryCode: string,
    partyId: string,
    locationId: string,
    evseUid: string,
    status: EvseStatus,
  ): void {
    const location = this.findLocation(countryCode, partyId, locationId);
    if (!location) return;

    const evse = this.findEvse(location, evseUid);
    if (!evse) return;

    const oldStatus = evse.status;
    evse.status = status;
    this.logger.log(`⚡ EVSE ${evseUid} status: ${oldStatus} → ${status}`);
  }

  /** Get all locations */
  getAllLocations(): Location[] {
    return LOCATIONS;
  }

  /** Get all tariffs */
  getAllTariffs(): Tariff[] {
    return TARIFFS;
  }
}
