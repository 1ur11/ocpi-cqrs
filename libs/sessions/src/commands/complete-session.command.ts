import { Command } from '@nestjs/cqrs';

export class CompleteSessionCommand extends Command<void> {
  constructor(public readonly session_id: string) {
    super();
  }
}
