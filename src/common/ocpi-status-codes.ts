/**
 * OCPI 2.2.1 Status Codes
 * @see https://github.com/ocpi/ocpi/blob/master/status_codes.asciidoc
 *
 * 1xxx: Success
 * 2xxx: Client errors
 * 3xxx: Server errors
 */
export enum OcpiStatusCode {
  /** Generic success */
  SUCCESS = 1000,

  /** Generic client error */
  CLIENT_ERROR = 2000,

  /** Invalid or missing parameters */
  INVALID_PARAMETERS = 2001,

  /** Not enough information, for example: Authorization request with too little information */
  NOT_ENOUGH_INFORMATION = 2002,

  /** Unknown location, for example: Command START_SESSION with unknown location */
  UNKNOWN_LOCATION = 2003,

  /** Generic server error */
  SERVER_ERROR = 3000,

  /** Unable to use the client's API */
  UNABLE_TO_USE_CLIENT_API = 3001,

  /** Unsupported version */
  UNSUPPORTED_VERSION = 3002,

  /** No matching endpoints or expected endpoints missing between parties */
  NO_MATCHING_ENDPOINTS = 3003,
}
