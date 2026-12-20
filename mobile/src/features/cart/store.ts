import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { cartRules, applyServerMerge, type ServerMergeResult } from './model';
import type { CartItem } from './types';
import type { ApiCartSyncResponse } from '../../lib/types';
import { getWithLegacyFallback, LEGACY_STORAGE_KEYS, STORAGE_KEYS } from '../../lib/storage';

interface CartState {
  items: CartItem[];
  /** User whose server cart this device last merged with (persisted). */
  mergedForUserId: number | null;
  add: (productId: string, quantity?: number, storeProductId?: number | string | null) => void;
  decrement: (productId: string, storeProductId?: number | string | null) => void;
  remove: (productId: string, storeProductId?: number | string | null) => void;
  syncFromServer: (lines: CartItem[]) => void;
  mergeLocalOntoServer: (local: CartItem[], serverResponse: ApiCartSyncResponse) => ServerMergeResult;
  markMerged: (userId: number) => void;
  clear: () => void;
}

function normalizeStoreProductId(id: number | string | null | undefined): string | null {
  if (id == null) return null;
  return String(id);
}

/**
 * One cart, one key: the persisted store reads the canonical cart key and
 * falls back to the pre-consolidation key so existing drafts are not lost.
 */
const cartStorage = createJSONStorage(() => ({
  getItem: (name: string) => getWithLegacyFallback(name, LEGACY_STORAGE_KEYS.cart),
  setItem: (name: string, value: string) => AsyncStorage.setItem(name, value),
  removeItem: (name: string) => AsyncStorage.removeItem(name),
}));

export const useCart = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      mergedForUserId: null,

      add(productId, quantity = 1, storeProductId = null) {
        const normalized = normalizeStoreProductId(storeProductId as number | string | null);
        set((state) => ({
          items: cartRules.addItem(state.items, { productId, storeProductId: normalized }, quantity),
        }));
      },

  decrement(productId, storeProductId) {
    const normalized = normalizeStoreProductId(storeProductId as unknown as number | string | null);
    set((state) => ({ items: cartRules.decrementItem(state.items, productId, normalized) }));
  },

      remove(productId, storeProductId) {
        const normalized = normalizeStoreProductId(storeProductId as unknown as number | string | null);
        set((state) => ({ items: cartRules.removeItem(state.items, productId, normalized) }));
      },

      syncFromServer(lines) {
        set({ items: cartRules.mergeWithServer(get().items, lines) });
      },

      mergeLocalOntoServer(local, serverResponse) {
        const { items, droppedCount } = applyServerMerge(local, serverResponse);
        set({ items });
        return { items, droppedCount };
      },

      markMerged(userId) {
        set({ mergedForUserId: userId });
      },

      clear() {
        // The marker describes a cart that no longer exists; keeping it
        // would make the next login skip a merge it still needs.
        set({ items: [], mergedForUserId: null });
      },
    }),
    {
      name: STORAGE_KEYS.cart,
      storage: cartStorage,
    },
  ),
);