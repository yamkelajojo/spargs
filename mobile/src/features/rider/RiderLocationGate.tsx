import { useRiderLocationUpdates } from './useRiderLocationUpdates';

/**
 * Headless owner of the rider's foreground location updates.
 *
 * Rendered once, as a sibling of the root stack in the rider branch, so the
 * periodic location sender is mounted for every rider session — including
 * sessions entered from a notification, which skip RiderHome entirely.
 * Rendering it outside any screen also keeps it from remounting when the
 * navigator key changes.
 */
export function RiderLocationGate() {
  useRiderLocationUpdates();
  return null;
}
