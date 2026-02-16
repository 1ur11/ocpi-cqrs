import { ICommand } from '@nestjs/cqrs';
import { AuthMethod } from '../domain/enums/index.js';

/**
 * Command: Start a new charging session.
 *
 * Dispatched when eMSP sends a start request (simulated via Postman).
 * Handled by StartSessionHandler → creates aggregate → produces SessionStartedEvent.
 */
export class StartSessionCommand implements ICommand {
  constructor(
    public readonly country_code: string,
    public readonly party_id: string,
    public readonly location_id: string,
    public readonly evse_uid: string,
    public readonly connector_id: string,
    public readonly token_uid: string,
    public readonly auth_method: AuthMethod,
    public readonly currency?: string,
  ) {}
}
