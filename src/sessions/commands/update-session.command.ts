import { ICommand } from '@nestjs/cqrs';

/**
 * Command: Update a running charging session with new meter values.
 *
 * Dispatched when new energy/cost data arrives from the charge point.
 * Handled by UpdateSessionHandler → rehydrates aggregate → produces SessionUpdatedEvent.
 */
export class UpdateSessionCommand implements ICommand {
  constructor(
    public readonly session_id: string,
    public readonly kwh: number,
    public readonly total_cost: number,
  ) {}
}
