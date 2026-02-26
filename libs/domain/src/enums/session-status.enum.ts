/**
 * OCPI 2.2.1 Session Status
 * @see https://github.com/ocpi/ocpi/blob/master/mod_sessions.asciidoc#141-sessionstatus-enum
 */
export enum SessionStatus {
  /** The session is accepted and active */
  ACTIVE = 'ACTIVE',

  /** The session is finished successfully */
  COMPLETED = 'COMPLETED',

  /** The session is declared invalid and will not be billed */
  INVALID = 'INVALID',

  /** The session is pending, not yet active (e.g. awaiting EVSE availability) */
  PENDING = 'PENDING',
}
