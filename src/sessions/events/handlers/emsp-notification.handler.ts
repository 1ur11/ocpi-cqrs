import { EventsHandler, IEventHandler } from '@nestjs/cqrs';
import { Logger } from '@nestjs/common';
import { SessionStartedEvent } from '../session-started.event.js';
import { SessionUpdatedEvent } from '../session-updated.event.js';
import { SessionCompletedEvent } from '../session-completed.event.js';

/**
 * eMSP Notification Handler — simulates pushing session updates to eMSP.
 *
 * In OCPI 2.2.1, the CPO is responsible for pushing session changes
 * to the eMSP via PUT /sessions/{country_code}/{party_id}/{session_id}.
 *
 * This handler listens to all session events and logs what would
 * be sent. In production, this would make an HTTP PUT call to
 * the eMSP's OCPI receiver endpoint.
 *
 * Note: This is a separate handler from the projection. NestJS EventBus
 * delivers the same event to ALL handlers registered for that event type.
 * The projection and this notification handler run independently.
 */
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
        this.logger.log(
          `📤 → eMSP PUSH: New session ${sessionId} started ` +
            `(would PUT to eMSP receiver endpoint)`,
        );
        break;

      case 'SessionUpdatedEvent': {
        const updated = event as SessionUpdatedEvent;
        this.logger.log(
          `📤 → eMSP PUSH: Session ${sessionId} updated ` +
            `(${updated.data.kwh} kWh, €${updated.data.total_cost})`,
        );
        break;
      }

      case 'SessionCompletedEvent':
        this.logger.log(
          `📤 → eMSP PUSH: Session ${sessionId} COMPLETED ` +
            `(would send final session object to eMSP)`,
        );
        break;
    }

    // In production:
    // await this.httpService.put(
    //   `${emspReceiverUrl}/sessions/${country_code}/${party_id}/${sessionId}`,
    //   sessionData,
    //   { headers: { Authorization: `Token ${ocpiToken}` } }
    // );
  }
}
