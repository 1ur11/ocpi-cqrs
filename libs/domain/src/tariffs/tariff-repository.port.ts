import { Tariff } from './tariff.interfaces.js';

/**
 * Tariff Repository Port — domain boundary.
 *
 * Defines data access operations for the Tariff bounded context.
 * Infrastructure layer provides the TypeORM implementation.
 */
export abstract class ITariffRepository {
  /** Find a tariff by ID with nested elements and price components */
  abstract findById(tariffId: string): Promise<Tariff | null>;

  /** Find a tariff by composite key */
  abstract findByKey(
    countryCode: string,
    partyId: string,
    tariffId: string,
  ): Promise<Tariff | null>;

  /** Get all tariffs with nested elements and price components */
  abstract getAllTariffs(): Promise<Tariff[]>;
}
