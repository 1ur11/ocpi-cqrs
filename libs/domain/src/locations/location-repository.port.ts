import { Location, Evse, Connector } from './location.interfaces.js';

/**
 * Location Repository Port — domain boundary.
 *
 * Defines data access operations for the Location bounded context.
 * Infrastructure layer provides the TypeORM implementation.
 */
export abstract class ILocationRepository {
  /** Find a location with nested EVSEs and connectors */
  abstract findLocation(
    countryCode: string,
    partyId: string,
    locationId: string,
  ): Promise<Location | null>;

  /** Find a specific EVSE */
  abstract findEvse(
    countryCode: string,
    partyId: string,
    locationId: string,
    evseUid: string,
  ): Promise<Evse | null>;

  /** Find a specific connector */
  abstract findConnector(
    countryCode: string,
    partyId: string,
    locationId: string,
    evseUid: string,
    connectorId: string,
  ): Promise<Connector | null>;

  /** Get all locations with nested EVSEs and connectors */
  abstract getAllLocations(): Promise<Location[]>;

  /**
   * Atomically lock an EVSE for a session.
   * Returns true if locked successfully, false if EVSE not available.
   */
  abstract lockEvse(
    countryCode: string,
    partyId: string,
    locationId: string,
    evseUid: string,
    sessionId: string,
  ): Promise<boolean>;

  /**
   * Release an EVSE back to AVAILABLE status.
   */
  abstract releaseEvse(
    countryCode: string,
    partyId: string,
    locationId: string,
    evseUid: string,
  ): Promise<void>;
}
