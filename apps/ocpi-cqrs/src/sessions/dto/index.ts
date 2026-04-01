import {
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsString,
  Length,
  Min,
} from 'class-validator';
import { AuthMethod } from '@app/domain';

/**
 * DTO for POST /cpo/sessions/start
 *
 * What you send from Postman to simulate an eMSP requesting
 * the CPO to start a charging session.
 *
 * All fields use snake_case per OCPI 2.2.1 spec.
 */
export class StartSessionDto {
  /** ISO-3166 alpha-2 country code of the CPO (e.g. "NL") */
  @IsString()
  @IsNotEmpty()
  @Length(2, 2)
  country_code!: string;

  /** CPO's party_id (e.g. "TNM") */
  @IsString()
  @IsNotEmpty()
  @Length(3, 3)
  party_id!: string;

  /** Location where charging should start */
  @IsString()
  @IsNotEmpty()
  location_id!: string;

  /** EVSE within the location */
  @IsString()
  @IsNotEmpty()
  evse_uid!: string;

  /** Connector on the EVSE */
  @IsString()
  @IsNotEmpty()
  connector_id!: string;

  /** Token that authorized this session */
  @IsString()
  @IsNotEmpty()
  token_uid!: string;

  /** How the driver authenticated */
  @IsEnum(AuthMethod)
  auth_method!: AuthMethod;
}

/**
 * DTO for PATCH /cpo/sessions/:id/update
 *
 * Simulates new meter values arriving from the charge point.
 */
export class UpdateSessionDto {
  /** Total energy delivered so far (kWh) — must be >= previous value */
  @IsNumber()
  @Min(0)
  kwh!: number;

  /** Total cost so far — must be >= previous value */
  @IsNumber()
  @Min(0)
  total_cost!: number;
}
