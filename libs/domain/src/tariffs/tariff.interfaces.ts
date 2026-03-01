import { TariffDimensionType } from '../shared/enums.js';

/**
 * OCPI 2.2.1 PriceComponent — pure domain interface
 */
export interface PriceComponent {
  type: TariffDimensionType;
  price: number;
  vat?: number;
  step_size: number;
}

/**
 * OCPI 2.2.1 TariffElement — pure domain interface
 */
export interface TariffElement {
  price_components: PriceComponent[];
  sort_order: number;
}

/**
 * OCPI 2.2.1 Tariff — pure domain interface (proper nested structure)
 */
export interface Tariff {
  country_code: string;
  party_id: string;
  id: string;
  currency: string;
  type?: string;
  elements: TariffElement[];
  start_date_time?: string;
  end_date_time?: string;
  last_updated: string;
}
