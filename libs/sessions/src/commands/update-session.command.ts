import { Command } from '@nestjs/cqrs';

export class UpdateSessionCommand extends Command<void> {
  constructor(
    public readonly session_id: string,
    public readonly kwh: number,
    public readonly total_cost: number,
  ) {
    super();
  }
}
