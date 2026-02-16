/**
 * OCPI 2.2.1 Auth Method
 * @see https://github.com/ocpi/ocpi/blob/master/mod_sessions.asciidoc#141-authmethod-enum
 */
export enum AuthMethod {
  /** Authentication request from the eMSP (real-time authorization) */
  AUTH_REQUEST = 'AUTH_REQUEST',

  /** Command like StartSession was used to start the session */
  COMMAND = 'COMMAND',

  /** Whitelist used for authentication, no real-time authorization */
  WHITELIST = 'WHITELIST',
}
