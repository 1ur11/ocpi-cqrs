import { Command } from '@nestjs/cqrs';
import { AuthMethod } from '@app/domain';

export class StartSessionCommand extends Command<string> {
  constructor(
    public readonly country_code: string,
    public readonly party_id: string,
    public readonly location_id: string,
    public readonly evse_uid: string,
    public readonly connector_id: string,
    public readonly token_uid: string,
    public readonly auth_method: AuthMethod,
  ) {
    super();
  }
}
