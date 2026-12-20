/**
 * Age helpers for member registration.
 *
 * The server enforces the rule; this only lets the form explain it before a
 * round-trip. ISO `YYYY-MM-DD` dates are parsed as local calendar days so a
 * birthday today counts as today in every timezone.
 */
export function ageInYears(isoDate: string, now: Date = new Date()): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return null;

  const dob = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(dob.getTime())) return null;
  if (dob.getTime() > now.getTime()) return null;

  let age = now.getFullYear() - dob.getFullYear();
  const monthDelta = now.getMonth() - dob.getMonth();
  if (monthDelta < 0 || (monthDelta === 0 && now.getDate() < dob.getDate())) {
    age -= 1;
  }
  return age;
}

export function isAtLeastYears(isoDate: string, years: number, now: Date = new Date()): boolean {
  const age = ageInYears(isoDate, now);
  return age !== null && age >= years;
}
