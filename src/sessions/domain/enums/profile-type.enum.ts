/**
 * OCPI 2.2.1 Profile Type
 * @see https://github.com/ocpi/ocpi/blob/master/mod_sessions.asciidoc#141-profiletype-enum
 *
 * The profile type the EV driver selected for this session.
 */
export enum ProfileType {
  /** Driver wants to use the cheapest charging profile */
  CHEAP = 'CHEAP',

  /** Driver wants to charge as fast as possible */
  FAST = 'FAST',

  /** Driver wants to use the greenest available energy */
  GREEN = 'GREEN',

  /** No specific profile selected, use default */
  REGULAR = 'REGULAR',
}
