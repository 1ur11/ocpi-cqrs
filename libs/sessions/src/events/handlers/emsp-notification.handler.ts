import { EventsHandler, IEventHandler } from '@nestjs/cqrs';
import { Logger } from '@nestjs/common';
import {
  SessionStartedEvent,
  SessionUpdatedEvent,
  SessionCompletedEvent,
} from '@app/domain';

@EventsHandler(SessionStartedEvent, SessionUpdatedEvent, SessionCompletedEvent)
export class EmspNotificationHandler implements IEventHandler<
  SessionStartedEvent | SessionUpdatedEvent | SessionCompletedEvent
> {
  private readonly logger = new Logger(EmspNotificationHandler.name);

  handle(
    event: SessionStartedEvent | SessionUpdatedEvent | SessionCompletedEvent,
  ): void {
    const sessionId = event.data.session_id;

    switch (event.event_type) {
      case 'SessionStartedEvent':
        this.logger.log(`📤 → eMSP PUSH: New session ${sessionId} started`);
        break;

      case 'SessionUpdatedEvent': {
        const updated = event;
        this.logger.log(
          `📤 → eMSP PUSH: Session ${sessionId} updated ` +
            `(${updated.data.kwh} kWh, €${updated.data.total_cost})`,
        );
        break;
      }

      case 'SessionCompletedEvent':
        this.logger.log(`📤 → eMSP PUSH: Session ${sessionId} COMPLETED`);
        break;
    }
  }
}
