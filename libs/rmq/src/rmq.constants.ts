/**
 * RMQ constants shared between apps.
 *
 * Both ocpi-cqrs and ocpp-simulator import these
 * so queue names and patterns stay in sync.
 */

/** Injection token for the RMQ client proxy */
export const RMQ_SERVICE = Symbol('RMQ_SERVICE');

/** Queue consumed by ocpi-cqrs (commands from simulator) */
export const OCPI_COMMANDS_QUEUE = 'ocpi_commands_queue';

/** Dead letter queue for failed messages */
export const OCPI_COMMANDS_DLQ = 'ocpi_commands_dlq';

/** Message patterns (used by @MessagePattern / client.send) */
export const RmqPatterns = {
  SESSION_START: 'session.start.requested',
  SESSION_UPDATE: 'session.update.requested',
  SESSION_COMPLETE: 'session.complete.requested',
} as const;
