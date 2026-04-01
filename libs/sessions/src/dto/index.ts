import {
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsString,
  Length,
  Min,
} from 'class-validator';
import { AuthMethod } from '@app/domain';

export class StartSessionDto {
  @IsString()
  @IsNotEmpty()
  @Length(2, 2)
  country_code!: string;

  @IsString()
  @IsNotEmpty()
  @Length(3, 3)
  party_id!: string;

  @IsString()
  @IsNotEmpty()
  location_id!: string;

  @IsString()
  @IsNotEmpty()
  evse_uid!: string;

  @IsString()
  @IsNotEmpty()
  connector_id!: string;

  @IsString()
  @IsNotEmpty()
  token_uid!: string;

  @IsEnum(AuthMethod)
  auth_method!: AuthMethod;
}

export class UpdateSessionDto {
  @IsNumber()
  @Min(0)
  kwh!: number;

  @IsNumber()
  @Min(0)
  total_cost!: number;
}
