import { create } from 'zustand';
import { addFavorite, removeFavorite, fetchAllFavorites } from '../lib/apiClient';
import { mapProduct, type ProductVO } from '../lib/product';
import { queryClient, queryKeys } from '../lib/queryKeys';
import { storage } from '../lib/storage';

const FAVORITES_STORAGE_KEY = 'cannacollective.favorites.v1';

interface StoredFavorites {
  ids: number[];
  products: Record<number, ProductVO>;
  /** Account this cache mirrors; absent = guest favorites. */
  ownerId?: number | null;
}

interface FavoritesState {
  favorites: Set<number>;
  favoriteProducts: Record<number, ProductVO>;
  ownerId: number | null;
  loaded: boolean;
  toggleFavorite: (productId: number, product?: ProductVO) => Promise<void>;
  loadFavorites: (ownerId?: number | null) => Promise<void>;
  syncFromServer: (products: ProductVO[]) => void;
  clearFavorites: () => Promise<void>;
  isFavorite: (productId: number) => boolean;
}

async function persistFavorites(
  ids: Set<number>,
  products: Record<number, ProductVO>,
  ownerId: number | null,
): Promise<void> {
  try {
    await storage.set<StoredFavorites>(FAVORITES_STORAGE_KEY, {
      ids: Array.from(ids),
      products,
      ownerId,
    });
  } catch {
    // Non-fatal
  }
}

export const useFavoritesStore = create<FavoritesState>((set, get) => ({
  favorites: new Set(),
  favoriteProducts: {},
  ownerId: null,
  loaded: false,

  async toggleFavorite(productId: number, product?: ProductVO) {
    const { favorites, favoriteProducts } = get();
    const isFav = favorites.has(productId);

    const next = new Set(favorites);
    const nextProducts = { ...favoriteProducts };
    if (isFav) {
      next.delete(productId);
      delete nextProducts[productId];
    } else {
      next.add(productId);
      if (product) {
        nextProducts[productId] = product;
      }
    }
    set({ favorites: next, favoriteProducts: nextProducts });
    await persistFavorites(next, nextProducts, get().ownerId);

    try {
      if (isFav) {
        await removeFavorite(productId);
      } else {
        await addFavorite(productId);
      }
      queryClient.invalidateQueries({ queryKey: queryKeys.favorites }).catch(() => {});
    } catch (err: any) {
      const status = err?.status ?? err?.statusCode;
      // 409 = already favorited on server — keep local favorited state
      if (!isFav && status === 409) {
        queryClient.invalidateQueries({ queryKey: queryKeys.favorites }).catch(() => {});
        return;
      }
      // 401 = guest user — keep local favorite in storage so guests can still save items
      if (status === 401) {
        return;
      }
      set({ favorites, favoriteProducts });
      await persistFavorites(favorites, favoriteProducts, get().ownerId);
    }
  },

  async loadFavorites(ownerId: number | null = null) {
    let cachedIds: number[] = [];
    let cachedProducts: Record<number, ProductVO> = {};
    let cachedOwnerId: number | null = null;
    try {
      const stored = await storage.get<StoredFavorites>(FAVORITES_STORAGE_KEY);
      if (stored) {
        cachedIds = Array.isArray(stored.ids) ? stored.ids : [];
        cachedProducts = stored.products ?? {};
        cachedOwnerId = stored.ownerId ?? null;
      }
    } catch {}

    try {
      const items = await fetchAllFavorites();
      const serverIds = new Set<number>();
      const serverProducts: Record<number, ProductVO> = {};

      for (const item of items) {
        const raw = item?.product ?? item;
        const pid = Number(item?.product_id ?? raw?.id);
        if (!Number.isFinite(pid) || pid <= 0) continue;
        serverIds.add(pid);
        if (raw && typeof raw === 'object' && raw.name) {
          try {
            serverProducts[pid] = Array.isArray(raw.stores) && typeof raw.effectivePriceCents === 'number'
              ? (raw as ProductVO)
              : mapProduct(raw);
          } catch {}
        }
      }

      // A cache owned by this account is a mirror: ids missing on the server
      // were removed elsewhere and must disappear here too. A guest cache (or
      // one from another account) is merged up once so pre-login favorites are
      // not lost.
      const pushIds = ownerId !== null && cachedOwnerId !== ownerId
        ? cachedIds.filter((id) => !serverIds.has(id))
        : [];

      const pushed = new Set<number>();
      if (pushIds.length > 0) {
        const results = await Promise.allSettled(pushIds.map((id) => addFavorite(id)));
        results.forEach((result, i) => {
          if (result.status === 'fulfilled') {
            pushed.add(pushIds[i]);
            return;
          }
          const status = (result.reason as any)?.status ?? (result.reason as any)?.statusCode;
          if (status === 409) pushed.add(pushIds[i]); // already favorited on the server
        });
      }

      const ids = new Set<number>([...serverIds, ...pushed]);
      const products: Record<number, ProductVO> = {};
      for (const id of ids) {
        const product = serverProducts[id] ?? cachedProducts[id];
        if (product) products[id] = product;
      }

      set({ favorites: ids, favoriteProducts: products, ownerId, loaded: true });
      await persistFavorites(ids, products, ownerId);
    } catch {
      set({
        favorites: new Set<number>(cachedIds),
        favoriteProducts: cachedProducts,
        ownerId: cachedOwnerId,
        loaded: true,
      });
    }
  },

  /**
   * Server list is authoritative (the caller passes every page): local ids
   * that the server no longer has are dropped instead of lingering forever.
   */
  syncFromServer(products: ProductVO[]) {
    const ids = new Set<number>();
    const nextProducts: Record<number, ProductVO> = {};
    for (const p of products) {
      if (p && typeof p.id === 'number') {
        ids.add(p.id);
        nextProducts[p.id] = p;
      }
    }
    set({ favorites: ids, favoriteProducts: nextProducts, loaded: true });
    persistFavorites(ids, nextProducts, get().ownerId);
  },

  async clearFavorites() {
    set({ favorites: new Set(), favoriteProducts: {}, ownerId: null, loaded: false });
    try {
      await storage.remove(FAVORITES_STORAGE_KEY);
    } catch {}
  },

  isFavorite(productId: number) {
    return get().favorites.has(productId);
  },
}));
