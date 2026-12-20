import type { ApiCartSyncResponse } from '../../lib/types';
import type { CartAddTarget, CartItem } from './types';

const cap = (n: number) => Math.min(Math.max(n, 0), 8);

export interface ServerMergeResult {
  items: CartItem[];
  droppedCount: number;
}

/**
 * Replaces the local draft with the authoritative server response after a
 * cart sync. Server lines win for content and quantity (capped at 8); the
 * draft only decides ordering so the list does not jump, and the number of
 * dropped lines is surfaced for the toast.
 */
function toCartItem(line: ApiCartSyncResponse['data'][number]): CartItem {
  return { productId: String(line.product_id), quantity: cap(line.quantity), storeProductId: line.store_product_id != null ? String(line.store_product_id) : null };
}

/** Server sync lines as cart items (one shape everywhere). */
export function serverCartItems(response: ApiCartSyncResponse): CartItem[] {
  return response.data.map(toCartItem);
}

export function applyServerMerge(draft: CartItem[], response: ApiCartSyncResponse): ServerMergeResult {
  const pending = new Map(response.data.map((line) => [String(line.product_id), line]));
  const items: CartItem[] = [];
  for (const item of draft) {
    const line = pending.get(item.productId);
    if (line == null) continue;
    items.push(toCartItem(line));
    pending.delete(item.productId);
  }
  for (const line of pending.values()) {
    items.push(toCartItem(line));
  }
  return { items, droppedCount: response.dropped.length };
}

function normalizeId(id: string | number | null | undefined): string | null {
  if (id == null) return null;
  return String(id);
}

/**
 * One line identity everywhere: same product, and the store binding matches
 * when both sides have one. A line without a store id is unbound (e.g. added
 * from a product page) and must match any store line for the same product,
 * otherwise one product becomes two lines and decrements hit only one.
 */
function linesMatch(
  line: { productId: string; storeProductId?: string | number | null },
  target: { productId: string; storeProductId?: string | number | null },
): boolean {
  if (line.productId !== target.productId) return false;
  const lineStore = normalizeId(line.storeProductId);
  const targetStore = normalizeId(target.storeProductId);
  return lineStore == null || targetStore == null || lineStore === targetStore;
}

export const cartRules = {
  addItem(items: CartItem[], target: CartAddTarget, quantity: number): CartItem[] {
    const targetStoreId = normalizeId(target.storeProductId);
    const existingIdx = items.findIndex((i) => linesMatch(i, target));
    if (existingIdx === -1) {
      return [...items, { productId: target.productId, quantity: cap(quantity), storeProductId: targetStoreId }];
    }
    return items.map((item, idx) =>
      idx === existingIdx
        // Bind the store id once it is known, so later store-scoped
        // decrements/removals address this same line.
        ? { ...item, quantity: cap(item.quantity + quantity), storeProductId: item.storeProductId ?? targetStoreId }
        : item,
    );
  },

  removeItem(items: CartItem[], productId: string, storeProductId?: string | number | null): CartItem[] {
    return items.filter((i) => !linesMatch(i, { productId, storeProductId }));
  },

  decrementItem(items: CartItem[], productId: string, storeProductId?: string | number | null): CartItem[] {
    const existing = items.find((i) => linesMatch(i, { productId, storeProductId }));
    if (!existing) return items;
    if (existing.quantity <= 1) return cartRules.removeItem(items, productId, storeProductId);
    return items.map((i) =>
      linesMatch(i, { productId, storeProductId }) ? { ...i, quantity: i.quantity - 1 } : i
    );
  },

  /**
   * Merges the authoritative server cart into the local one: server wins for
   * products it has, local-only products (added offline or while the server
   * cart was stale) are kept, every quantity capped at 8.
   */
  mergeWithServer(local: CartItem[], server: CartItem[]): CartItem[] {
    const merged: CartItem[] = server.map((s) => ({ ...s, quantity: cap(s.quantity) }));
    for (const item of local) {
      if (!merged.some((m) => linesMatch(m, item))) {
        merged.push(item);
      }
    }
    return merged;
  },

  revalidateForStore(items: CartItem[], availableProductIds: string[]): { items: CartItem[]; removed: CartItem[] } {
    const available = new Set(availableProductIds);
    return {
      items: items.filter((i) => available.has(i.productId)),
      removed: items.filter((i) => !available.has(i.productId)),
    };
  },

  subtotalCents(items: CartItem[], unitPriceOf: (productId: string) => number): number {
    return items.reduce((sum, i) => sum + unitPriceOf(i.productId) * i.quantity, 0);
  },

  totalQuantity(items: CartItem[]): number {
    return items.reduce((sum, i) => sum + i.quantity, 0);
  },
};