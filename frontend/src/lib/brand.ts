/**

 * Brand constants that must stay in one place.

 *

 * The wordmark, tagline, legal age and storage key appear in more than one

 * surface (age gate, metadata, registration). Keeping them here means a future

 * rename cannot leave the gate asking people to enter a different site than the

 * one they are on.

 */

export const BRAND = {

  name: 'Spargs',

  shortName: 'Spargs',

  tagline: 'your local store',

  legalName: 'Spargs',

  domain: 'spargs.co.za',

  supportEmail: 'hello@spargs.co.za',

  /** Minimum age for membership, in whole years. */

  minimumAge: 18,

} as const

