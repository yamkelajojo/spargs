import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { SpargsCartItem, ServiceGroupKey } from '../../types';
import type { ApiCartSyncResponse } from '../../lib/types';

interface CartState {
  items: SpargsCartItem[];
  storeId: number | null;
  serviceGroup: ServiceGroupKey | null;
  add: (item: SpargsCartItem, storeId: number) => void;
  decrement: (productId: number, variantId?: number | null) => void;
  remove: (productId: number, variantId?: number | null) => void;
  syncFromServer: (lines: SpargsCartItem[]) => void;
  mergeLocalOntoServer: (local: SpargsCartItem[], serverResponse: ApiCartSyncResponse) => { items: SpargsCartItem[]; droppedCount: number };
  clear: () => void;
  itemCount: number;
  total: number;
  group: ServiceGroupKey | null;
}

export const useCart = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      storeId: null,
      serviceGroup: null,

      add(item, storeId) {
        set((state) => {
          // Service group boundary enforcement (spec §8.3)
          // Main basket = grocery + express. Nxiba basket = separate.
          const newGroup = item.serviceGroup || 'main';
          if (state.serviceGroup && state.serviceGroup !== newGroup) {
            // Cross-group add: clear previous basket
            return { 
              items: [item], 
              storeId, 
              serviceGroup: newGroup,
              itemCount: item.quantity,
              total: (item.product.effective_price || item.product.price) * item.quantity,
              group: newGroup
            };
          }

          const existingIndex = state.items.findIndex(
            i => i.product.id === item.product.id && i.productVariantId === item.productVariantId
          );

          let nextItems: SpargsCartItem[];
          if (existingIndex !== -1) {
            nextItems = [...state.items];
            nextItems[existingIndex].quantity += item.quantity;
          } else {
            nextItems = [...state.items, item];
          }

          const itemCount = nextItems.reduce((sum, i) => sum + i.quantity, 0);
          const total = nextItems.reduce((sum, i) => sum + (i.product.effective_price || i.product.price) * i.quantity, 0);

          return { 
            items: nextItems, 
            storeId, 
            serviceGroup: newGroup,
            itemCount,
            total,
            group: newGroup
          };
        });
      },

      decrement(productId, variantId = null) {
        set((state) => {
          const nextItems = state.items.filter(i => !(i.product.id === productId && i.productVariantId === variantId));
          const itemCount = nextItems.reduce((sum, i) => sum + i.quantity, 0);
          const total = nextItems.reduce((sum, i) => sum + (i.product.effective_price || i.product.price) * i.quantity, 0);
          const newGroup = nextItems.length > 0 ? nextItems[0].serviceGroup : null;
          const newStoreId = nextItems.length > 0 ? state.storeId : null;
          
          return { 
            items: nextItems, 
            storeId: newStoreId,
            serviceGroup: newGroup,
            itemCount,
            total,
            group: newGroup
          };
        });
      },

      remove(productId, variantId = null) {
        set((state) => {
          const nextItems = state.items.filter(i => !(i.product.id === productId && i.productVariantId === variantId));
          const itemCount = nextItems.reduce((sum, i) => sum + i.quantity, 0);
          const total = nextItems.reduce((sum, i) => sum + (i.product.effective_price || i.product.price) * i.quantity, 0);
          const newGroup = nextItems.length > 0 ? nextItems[0].serviceGroup : null;
          const newStoreId = nextItems.length > 0 ? state.storeId : null;
          
          return { 
            items: nextItems, 
            storeId: newStoreId,
            serviceGroup: newGroup,
            itemCount,
            total,
            group: newGroup
          };
        });
      },

      syncFromServer(lines) {
        set((state) => {
          const itemCount = lines.reduce((sum, i) => sum + i.quantity, 0);
          const total = lines.reduce((sum, i) => sum + (i.product.effective_price || i.product.price) * i.quantity, 0);
          const newGroup = lines.length > 0 ? lines[0].serviceGroup : null;
          const newStoreId = lines.length > 0 ? state.storeId : null;
          
          return { 
            items: lines, 
            storeId: newStoreId,
            serviceGroup: newGroup,
            itemCount,
            total,
            group: newGroup
          };
        });
      },

      mergeLocalOntoServer(local, serverResponse) {
        // Simplified merge for Phase 3 (server response format adaptation)
        const serverLines = serverResponse.data?.map(l => ({
          ...l,
          serviceGroup: l.serviceGroup || 'main',
          productVariantId: l.productVariantId || null
        })) || [];
        
        set((state) => {
          const itemCount = serverLines.reduce((sum, i) => sum + i.quantity, 0);
          const total = serverLines.reduce((sum, i) => sum + (i.product.effective_price || i.product.price) * i.quantity, 0);
          const newGroup = serverLines.length > 0 ? serverLines[0].serviceGroup : null;
          const newStoreId = serverLines.length > 0 ? state.storeId : null;
          
          return { 
            items: serverLines, 
            storeId: newStoreId,
            serviceGroup: newGroup,
            itemCount,
            total,
            group: newGroup
          };
        });
        
        return { items: serverLines, droppedCount: 0 };
      },

      clear() {
        set({ items: [], storeId: null, serviceGroup: null, itemCount: 0, total: 0, group: null });
      },

      get itemCount() { return get().itemCount; },
      get total() { return get().total; },
      get group() { return get().group; },
    }),
    {
      name: 'spargs-cart',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({ items: state.items, storeId: state.storeId, serviceGroup: state.serviceGroup }),
      merge: (persistedState, currentState) => {
        const persisted = persistedState as { items: SpargsCartItem[]; storeId?: number | null; serviceGroup?: ServiceGroupKey | null } | undefined;
        const items = persisted?.items ?? currentState.items;
        const itemCount = items.reduce((sum, i) => sum + i.quantity, 0);
        const total = items.reduce((sum, i) => sum + (i.product.effective_price || i.product.price) * i.quantity, 0);
        const group = persisted?.serviceGroup ?? null;
        const storeId = persisted?.storeId ?? null;
        
        return { 
          ...currentState, 
          items, 
          storeId, 
          serviceGroup: group,
          itemCount,
          total,
          group
        };
      }
    },
  ),
);
