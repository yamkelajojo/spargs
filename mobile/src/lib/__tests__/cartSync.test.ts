import { performCartSync } from '../cartSync';
import { applyServerMerge } from '../../features/cart/model';
import type { CartItem } from '../../features/cart/types';

const line = (productId: string, quantity: number): CartItem => ({ productId, quantity, storeProductId: null });

describe('performCartSync', () => {
  it('syncs local draft and replaces with server result', async () => {
    const local = [line('1', 2)];
    const response = { data: [{ product_id: 1, quantity: 5, store_product_id: 10 }], dropped: [] };
    const syncCart = jest.fn().mockResolvedValue(response);
    let stored: CartItem[] | null = null;
    const hasSynced = { current: false };
    const result = await performCartSync(hasSynced, {
      syncCart,
      getLocalCart: () => local,
      setCart: (draft, resp) => {
        const merged = applyServerMerge(draft, resp);
        stored = merged.items;
        return merged;
      },
    });
    expect(syncCart).toHaveBeenCalledWith([{ product_id: 1, quantity: 2 }]);
    expect(stored).toEqual([{ productId: '1', quantity: 5, storeProductId: '10' }]);
    expect(result?.droppedCount).toBe(0);
    expect(hasSynced.current).toBe(true);
  });

  it('pulls the server cart when the local cart is empty (marks synced)', async () => {
    const response = { data: [{ product_id: 3, quantity: 1, store_product_id: null }], dropped: [] };
    const syncCart = jest.fn().mockResolvedValue(response);
    let stored: CartItem[] = [];
    const hasSynced = { current: false };
    const result = await performCartSync(hasSynced, {
      syncCart,
      getLocalCart: () => [],
      setCart: (draft, resp) => {
        const merged = applyServerMerge(draft, resp);
        stored = merged.items;
        return merged;
      },
    });
    expect(syncCart).toHaveBeenCalledWith([]);
    expect(stored).toEqual([{ productId: '3', quantity: 1, storeProductId: null }]);
    expect(result?.droppedCount).toBe(0);
    expect(hasSynced.current).toBe(true);
  });

  it('never re-posts a cart already merged for the signed-in user', async () => {
    // The persisted cart mirrors the server cart after a merge. Posting it
    // again on the next app launch would double every quantity.
    const local = [line('1', 2)];
    const syncCart = jest.fn();
    const hasSynced = { current: false };
    const result = await performCartSync(hasSynced, {
      syncCart,
      getLocalCart: () => local,
      getUserId: () => 7,
      getMergedOwnerId: () => 7,
      markMerged: jest.fn(),
      setCart: () => ({ items: [], droppedCount: 0 }),
    });
    expect(syncCart).not.toHaveBeenCalled();
    expect(result).toBeNull();
    expect(hasSynced.current).toBe(true);
  });

  it('marks the cart merged for the user after a draft merge', async () => {
    const local = [line('1', 1)];
    const response = { data: [{ product_id: 1, quantity: 1, store_product_id: null }], dropped: [] };
    const markMerged = jest.fn();
    await performCartSync({ current: false }, {
      syncCart: jest.fn().mockResolvedValue(response),
      getLocalCart: () => local,
      getUserId: () => 7,
      getMergedOwnerId: () => null,
      markMerged,
      setCart: (draft, resp) => applyServerMerge(draft, resp),
    });
    expect(markMerged).toHaveBeenCalledWith(7);
  });

  it('syncs exactly once when called twice', async () => {
    const local = [line('1', 1)];
    const response = { data: [{ product_id: 1, quantity: 1, store_product_id: null }], dropped: [] };
    const syncCart = jest.fn().mockResolvedValue(response);
    const hasSynced = { current: false };
    const deps = { syncCart, getLocalCart: () => local, setCart: () => ({ items: [], droppedCount: 0 }) };
    await performCartSync(hasSynced, deps);
    await performCartSync(hasSynced, deps);
    expect(syncCart).toHaveBeenCalledTimes(1);
  });

  it('only posts once when two callers race before the first resolves', async () => {
    let resolveSync!: (value: { data: never[]; dropped: never[] }) => void;
    const syncCart = jest.fn(
      () => new Promise<{ data: never[]; dropped: never[] }>((resolve) => { resolveSync = resolve; }),
    );
    const hasSynced = { current: false };
    const deps = {
      syncCart,
      getLocalCart: () => [line('1', 1)],
      setCart: () => ({ items: [], droppedCount: 0 }),
    };
    const first = performCartSync(hasSynced, deps);
    const second = performCartSync(hasSynced, deps);
    resolveSync({ data: [], dropped: [] });
    await Promise.all([first, second]);
    expect(syncCart).toHaveBeenCalledTimes(1);
  });

  it('surfaces dropped count via applyServerMerge', async () => {
    const local = [line('1', 1), line('2', 1)];
    const response = { data: [{ product_id: 2, quantity: 1, store_product_id: null }], dropped: [{ product_id: 1, reason: 'unavailable' }] };
    const syncCart = jest.fn().mockResolvedValue(response);
    let stored: CartItem[] = [];
    const hasSynced = { current: false };
    const result = await performCartSync(hasSynced, {
      syncCart,
      getLocalCart: () => local,
      setCart: (draft, resp) => {
        const merged = applyServerMerge(draft, resp);
        stored = merged.items;
        return merged;
      },
    });
    expect(stored.map((i) => i.productId)).toEqual(['2']);
    expect(result?.droppedCount).toBe(1);
  });
});