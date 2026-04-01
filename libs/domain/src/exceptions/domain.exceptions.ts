/**
 * Domain-specific exception hierarchy.
 *
 * These exceptions are thrown by command handlers and the domain aggregate
 * to signal well-understood failure conditions. The OCPI exception filter
 * maps them to appropriate HTTP status codes and OCPI response envelopes.
 */

export class DomainException extends Error {
  constructor(message: string) {
    super(message);
    this.name = this.constructor.name;
    // Maintains proper stack trace in V8
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, this.constructor);
    }
  }
}

/** Thrown when a location cannot be found. */
export class LocationNotFoundException extends DomainException {
  constructor(message: string) {
    super(message);
  }
}

/** Thrown when an EVSE cannot be found at a location. */
export class EvseNotFoundException extends DomainException {
  constructor(message: string) {
    super(message);
  }
}

/** Thrown when a connector cannot be found on an EVSE. */
export class ConnectorNotFoundException extends DomainException {
  constructor(message: string) {
    super(message);
  }
}

/** Thrown when an EVSE is already in use or out of service. */
export class EvseNotAvailableException extends DomainException {
  constructor(message: string) {
    super(message);
  }
}

/** Thrown when a session cannot be found in the event store. */
export class SessionNotFoundException extends DomainException {
  constructor(sessionId: string) {
    super(`Session ${sessionId} not found`);
  }
}

/** Thrown when a domain invariant is violated (e.g. kwh decrease, wrong status). */
export class SessionInvariantViolationException extends DomainException {
  constructor(message: string) {
    super(message);
  }
}

/** Thrown when an optimistic concurrency conflict is detected in the event store. */
export class ConcurrencyConflictException extends DomainException {
  constructor(message: string) {
    super(message);
  }
}
