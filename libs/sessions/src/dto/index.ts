import { AuthMethod } from '@app/domain';

export class StartSessionDto {
  country_code!: string;
  party_id!: string;
  location_id!: string;
  evse_uid!: string;
  connector_id!: string;
  token_uid!: string;
  auth_method!: AuthMethod;
}

export class UpdateSessionDto {
  kwh!: number;
  total_cost!: number;
}
