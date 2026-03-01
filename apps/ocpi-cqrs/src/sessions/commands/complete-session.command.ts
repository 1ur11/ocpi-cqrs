import { Command } from '@nestjs/cqrs';

/**
 * Command: Complete a charging session.
 *
 * Dispatched when charging finishes.
 * Handled by CompleteSessionHandler → rehydrates aggregate → produces SessionCompletedEvent.
 */
export class CompleteSessionCommand extends Command<void> {
  constructor(public readonly session_id: string) {
    super();
  }
}
