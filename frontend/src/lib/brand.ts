/**
 * Brand constants that must stay in one place.
 *
 * The wordmark, tagline, legal age and storage key appear in more than one
 * surface (age gate, metadata, registration). Keeping them here means a future
 * rename cannot leave the gate asking people to enter a different site than the
 * one they are on.
 */
export const BRAND = {
  name: 'Canna Collective',
  shortName: 'Canna',
  tagline: "members' collective",
  legalName: 'Canna Collective',
  domain: 'cannacollective.club',
  supportEmail: 'hello@cannacollective.club',
  /** Minimum age for membership, in whole years. */
  minimumAge: 18,
  /** localStorage key holding the browser-side age confirmation. */
  ageStorageKey: 'cc_age_verified',
} as const
