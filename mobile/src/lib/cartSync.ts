import { applyServerMerge, type ServerMergeResult } from '../features/cart/model';
import type { CartItem } from '../features/cart/types';
import type { ApiCartSyncResponse } from './types';

export interface CartSyncDeps {
  syncCart: (items: { product_id: number; quantity: number }[]) => Promise<ApiCartSyncResponse>;
  getLocalCart: () => CartItem[];
  setCart: (items: CartItem[], response: ApiCartSyncResponse) => ServerMergeResult;
  /** Merge the server cart into the local one without re-posting the draft. */
  pullServerCart?: (response: ApiCartSyncResponse) => void;
  /** Id of the signed-in user, if any. */
  getUserId?: () => number | null;
  /** User whose server cart this device already merged with (persisted). */
  getMergedOwnerId?: () => number | null;
  /** Record that the local cart now mirrors this user's server cart. */
  markMerged?: (userId: number) => void;
}

function applyPull(deps: CartSyncDeps, response: ApiCartSyncResponse): number {
  if (deps.pullServerCart) {
    deps.pullServerCart(response);
    return response.dropped.length;
  }
  return deps.setCart([], response).droppedCount;
}

/**
 * One-shot cart sync after authentication.
 * The server merge is additive, so a cart that is already a mirror of the
 * server cart must never be posted again (it would double every quantity on
 * each app launch). A persisted owner marker distinguishes an unsynced draft
 * from such a mirror; for a mirror we only pull the server cart.
 */
export async function performCartSync(
  hasSyncedRef: { current: boolean },
  deps: CartSyncDeps,
): Promise<{ droppedCount: number } | null> {
  if (hasSyncedRef.current) return null;

  const userId = deps.getUserId?.() ?? null;
  const mergedOwnerId = deps.getMergedOwnerId?.() ?? null;

  // Already merged for this user in an earlier session: the local cart IS
  // the server cart, so re-posting (or pulling) would undo local edits.
  if (userId !== null && mergedOwnerId === userId) {
    hasSyncedRef.current = true;
    return null;
  }

  const local = deps.getLocalCart();
  if (local.length === 0) {
    // Nothing to merge, but the server cart may hold lines from another
    // device: pull it so this device sees them.
    const response = await deps.syncCart([]);
    const droppedCount = applyPull(deps, response);
    if (userId !== null) deps.markMerged?.(userId);
    hasSyncedRef.current = true;
    return { droppedCount };
  }
  const payload = local.map((i) => ({ product_id: Number(i.productId), quantity: i.quantity }));
  const response = await deps.syncCart(payload);
  const result = deps.setCart(local, response);
  if (userId !== null) deps.markMerged?.(userId);
  hasSyncedRef.current = true;
  return { droppedCount: result.droppedCount };
}

let globalHasSynced = false;

export function resetCartSyncForTests(): void {
  globalHasSynced = false;
}

export function getGlobalSyncRef(): { current: boolean } {
  return {
    get current() {
      return globalHasSynced;
    },
    set current(v: boolean) {
      globalHasSynced = v;
    },
  };
}
