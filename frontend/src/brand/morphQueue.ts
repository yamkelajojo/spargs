// GENERATED from brand/. Do not edit. Run `npm run brand:sync`.
import type { BrandState } from "./morphs";



/**

 * Tiny state queue for the logo morph.

 *

 * A morph can take most of a second, so navigation can request several states

 * while one is still running. Instead of restarting (which pops) or replaying

 * every intermediate state (which lags), we finish the current morph and then

 * go straight to the newest request.

 */

export interface MorphQueue {

  /** The state being displayed, or the target of the running morph. */

  displayed: BrandState;

  /** Newest request received while a morph was running. */

  queued: BrandState | null;

}



export function initialMorphQueue(state: BrandState): MorphQueue {

  return { displayed: state, queued: null };

}



/**

 * Record a request. `start` is the state to animate to now, or null when a

 * morph is already running and the request has been queued.

 */

export function requestMorph(

  queue: MorphQueue,

  next: BrandState,

  running: boolean,

): { queue: MorphQueue; start: BrandState | null } {

  if (running) {

    if (queue.queued === next) return { queue, start: null };

    return { queue: { ...queue, queued: next }, start: null };

  }

  if (queue.displayed === next) return { queue, start: null };

  return { queue: { displayed: next, queued: null }, start: next };

}



/**

 * Called when the running morph finishes. Returns the queued state to start,

 * coalescing away a request equal to the state we just reached.

 */

export function completeMorph(queue: MorphQueue): {

  queue: MorphQueue;

  start: BrandState | null;

} {

  const next = queue.queued;

  if (!next || next === queue.displayed) {

    return { queue: { ...queue, queued: null }, start: null };

  }

  return { queue: { displayed: next, queued: null }, start: next };

}

