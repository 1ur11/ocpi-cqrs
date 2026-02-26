import { ICommand } from '@nestjs/cqrs';

/**
 * Command: Complete a charging session.
 *
 * Dispatched when charging finishes.
 * Handled by CompleteSessionHandler → rehydrates aggregate → produces SessionCompletedEvent.
 */
export class CompleteSessionCommand implements ICommand {
  constructor(public readonly session_id: string) {}
}
