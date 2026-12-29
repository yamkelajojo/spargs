/**

 * Age helpers shared by the registration form and its tests.

 *

 * The server is the source of truth (RegisterRequest enforces 18+), but the

 * form should explain the rule before a round-trip. Dates are treated as local

 * calendar days: an ISO `YYYY-MM-DD` is parsed at local midnight so a birthday

 * today counts as today regardless of UTC offset.

 */

export function ageInYears(isoDate: string, now: Date = new Date()): number | null {

  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return null



  const dob = new Date(`${isoDate}T00:00:00`)

  if (Number.isNaN(dob.getTime())) return null

  if (dob.getTime() > now.getTime()) return null



  let age = now.getFullYear() - dob.getFullYear()

  const monthDelta = now.getMonth() - dob.getMonth()

  if (monthDelta < 0 || (monthDelta === 0 && now.getDate() < dob.getDate())) {

    age -= 1

  }

  return age

}



export function isAtLeastYears(isoDate: string, years: number, now: Date = new Date()): boolean {

  const age = ageInYears(isoDate, now)

  return age !== null && age >= years

}

