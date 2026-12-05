import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { SpargsCartItem, SERVICE_GROUPS, ServiceGroupKey } from '@/types'

export interface CartState {
  items: SpargsCartItem[]
  storeId: number | null
  serviceGroup: ServiceGroupKey | null
  addItem: (item: SpargsCartItem, storeId: number) => void
  removeItem: (productId: number, variantId?: number | null) => void
  clear: () => void
  itemCount: number
  total: number
  group: ServiceGroupKey | null
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      storeId: null,
      serviceGroup: null,
      addItem: (item, storeId) => {
        set(state => {
          const newGroup = item.serviceGroup || 'main'
          // Service group boundary enforcement (spec §8.3)
          // Main basket = grocery + express. Nxiba basket = separate.
          if (state.serviceGroup && state.serviceGroup !== newGroup) {
            // Cross-group add: clear previous basket
            return { items: [item], storeId, serviceGroup: newGroup }
          }

          const existingIndex = state.items.findIndex(
            i => i.product.id === item.product.id && i.productVariantId === item.productVariantId
          )

          if (existingIndex !== -1) {
            const newItems = [...state.items]
            newItems[existingIndex].quantity += item.quantity
            return { items: newItems, storeId, serviceGroup: newGroup }
          }

          return { items: [...state.items, item], storeId, serviceGroup: newGroup }
        })
      },
      removeItem: (productId, variantId = null) => {
        set(state => ({
          items: state.items.filter(i => i.product.id !== productId || i.productVariantId !== variantId),
        }))
      },
      clear: () => set({ items: [], storeId: null, serviceGroup: null }),
      get itemCount() {
        return get().items.reduce((sum, i) => sum + i.quantity, 0)
      },
      get total() {
        return get().items.reduce((sum, i) => sum + (i.product.effective_price || i.product.price) * i.quantity, 0)
      },
      get group() {
        return get().serviceGroup
      },
    }),
    {
      name: 'spargs-cart',
      partialize: state => ({ items: state.items, storeId: state.storeId, serviceGroup: state.serviceGroup }),
      merge: (persistedState, currentState) => {
        const persisted = persistedState as { items: SpargsCartItem[] } | undefined
        const items = persisted?.items ?? currentState.items
        return { ...currentState, ...{
          items,
          storeId: persisted?.storeId ?? currentState.storeId,
          serviceGroup: persisted?.serviceGroup ?? currentState.serviceGroup,
          itemCount: items.reduce((sum, i) => sum + i.quantity, 0),
          total: items.reduce((sum, i) => sum + (i.product.effective_price || i.product.price) * i.quantity, 0),
          group: persisted?.serviceGroup ?? null
        } },
    }
  )
)
