import { OcpiStatusCode } from './ocpi-status-codes.js';

/**
 * OCPI 2.2.1 Standard Response Envelope
 * @see https://github.com/ocpi/ocpi/blob/master/transport_and_format.asciidoc#116-response-format
 *
 * Every OCPI response wraps data in this format.
 */
export interface OcpiResponse<T = unknown> {
  /** OCPI status code (1000 = success, 2xxx = client error, 3xxx = server error) */
  status_code: OcpiStatusCode;

  /** Optional human-readable status message */
  status_message?: string;

  /** Response payload */
  data?: T;

  /** ISO 8601 timestamp of the response */
  timestamp: string;
}

/**
 * Helper to build a successful OCPI response
 */
export function ocpiSuccess<T>(data: T, message?: string): OcpiResponse<T> {
  return {
    status_code: OcpiStatusCode.SUCCESS,
    status_message: message ?? 'Success',
    data,
    timestamp: new Date().toISOString(),
  };
}

/**
 * Helper to build an error OCPI response
 */
export function ocpiError(
  status_code: OcpiStatusCode,
  message: string,
): OcpiResponse<null> {
  return {
    status_code,
    status_message: message,
    data: null,
    timestamp: new Date().toISOString(),
  };
}
