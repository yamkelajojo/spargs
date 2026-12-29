'use client'







import { useState, useMemo } from 'react'



import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'



import { motion } from 'motion/react'



import { api, ApiError } from '@/lib/api'



import { useAuthStore } from '@/stores/auth-store'



import { useStores } from '@/lib/query'



import Select from '@/components/ui/select'



import Tooltip from '@/components/ui/tooltip'



import { Modal, ModalContent, ModalDescription, ModalTitle } from '@/components/ui/modal'



import { SpargsLoadingIndicator } from '@/components/brand/SpargsLoadingIndicator'



import { toast } from 'sonner'



import {



  Package, Search, AlertTriangle, RefreshCw,



  Check, X, Edit3, Lock, Store as StoreIcon,



  ArrowUpDown, Filter



} from '@/components/icons'



import { fadeUpTight as fadeUp, staggerTight as stagger } from '@/lib/motion/variants'



import Link from 'next/link'



import { hasRole, type Product } from '@/types'



import { SpargsIcon, SpargsScene } from '@/icons/spargs'
import { AddStoreItemModal } from '@/components/admin/AddStoreItemModal'







interface InventoryItem {



  id: number



  store_id: number



  product_id: number



  is_available: boolean



  product?: Product



}







type FilterType = 'all' | 'available' | 'out'







export default function InventoryClient() {



  const { user, isLoading: authLoading } = useAuthStore()



  const queryClient = useQueryClient()



  const [search, setSearch] = useState('')



  const [filter, setFilter] = useState<FilterType>('all')



  const [storeIdInput, setStoreIdInput] = useState('')



  /** Row awaiting In/Out-of-stock confirmation. */



  const [availabilityTarget, setAvailabilityTarget] = useState<InventoryItem | null>(null)







  const allowedRoles = ['store_manager', 'logistics_officer', 'store_owner', 'developer']



  const authResolved = !authLoading && !!user



  const authorized = authResolved && hasRole(user, allowedRoles)







  const { data: stores = [] } = useStores()



  const activeStoreId = user?.role === 'developer' && storeIdInput ? Number(storeIdInput) : undefined







  // For developer, require explicit store_id



  const shouldFetch = authorized && (user?.role !== 'developer' || !!activeStoreId)







  const { data: inventoryData, isLoading, error, refetch, isFetching } = useQuery({



    queryKey: ['store-inventory', activeStoreId],



    queryFn: () => api.getStoreInventory(activeStoreId).then(r => r.data),



    enabled: shouldFetch,



  })







  const updateMutation = useMutation({



    meta: { silent: true },



    mutationFn: ({ productId, data }: { productId: number; data: { is_available: boolean } }) =>



      api.updateStoreInventory(productId, data, activeStoreId),



    onSuccess: () => {



      queryClient.invalidateQueries({ queryKey: ['store-inventory'] })



      toast.success('Availability updated')



    },



    onError: (err) => {



      const msg = err instanceof ApiError ? err.message : 'Could not update inventory'



      toast.error(msg)



    },



  })







  const inventory: InventoryItem[] = useMemo(() => (inventoryData as InventoryItem[]) ?? [], [inventoryData])







  const filtered = useMemo(() => {



    let items = inventory



    if (search.trim()) {



      const q = search.toLowerCase()



      items = items.filter(i =>



        i.product?.name.toLowerCase().includes(q) ||



        i.product?.slug.toLowerCase().includes(q) ||



        String(i.product_id).includes(q)



      )



    }



    if (filter === 'available') items = items.filter(i => i.is_available)



    if (filter === 'out') items = items.filter(i => !i.is_available)



    return items



  }, [inventory, search, filter])







  const outOfStockCount = useMemo(() => inventory.filter(i => !i.is_available).length, [inventory])







  if (authLoading) {



    return (



      <main className="flex min-h-[40vh] items-center justify-center px-4 py-20">



        <SpargsLoadingIndicator size={40} />



      </main>



    )



  }







  if (!authorized) {



    return (



      <main className="max-w-4xl mx-auto px-4 py-16 text-center">



        <div className="w-12 h-12 rounded-full bg-rose-100 flex items-center justify-center mx-auto mb-4">



          <Lock size={20} className="text-rose-500" />



        </div>



        <h1 className="text-xl font-semibold">Not authorized</h1>



        <p className="text-sm text-gray-500 mt-2">



          Inventory management requires Store Manager, Logistics Officer, Store Owner or Developer access.



        </p>



        <Link href="/admin/dashboard" className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline mt-4">



          Back to Dashboard



        </Link>



      </main>



    )



  }







  return (



    <main className="max-w-6xl mx-auto px-4 py-8">



      <motion.div initial="hidden" animate="show" variants={stagger}>



        <motion.div variants={fadeUp} className="mb-6 flex items-start justify-between gap-4">



          <div>



            <h1 className="flex items-center gap-3 font-display text-3xl font-bold text-gray-900 mb-1">



              <SpargsIcon name="inventory" size={30} treatment="accent" />



              Inventory



            </h1>



            <p className="text-gray-500 text-sm">



              {inventory.length} product{inventory.length !== 1 ? 's' : ''} tracked



              {outOfStockCount > 0 && <span className="text-red-500"> Â· {outOfStockCount} out of stock</span>}



            </p>



          </div>



          <div className="flex items-center gap-2">
            <AddStoreItemModal
              storeSelected={user?.role !== 'developer' || !!activeStoreId}
              canPublish={['developer', 'store_manager', 'store_owner'].includes(user?.role ?? '')}
            />
            <button onClick={() => refetch()} className="p-2 text-gray-400 hover:text-primary transition-colors" aria-label="Refresh inventory">
              <RefreshCw size={16} className={isFetching ? 'animate-spin text-primary' : ''} />
            </button>
          </div>



        </motion.div>







        {user?.role === 'developer' && (



          <motion.div variants={fadeUp} className="mb-6 bg-amber-50 border border-amber-200 rounded-xl p-4">



            <label htmlFor="inventory-store-select" className="block text-xs font-medium text-amber-800 mb-1 flex items-center gap-1.5">



              <StoreIcon size={12} /> Developer: pick a store



            </label>



            <Select



              id="inventory-store-select"



              value={storeIdInput}



              onChange={setStoreIdInput}



              options={[



                { value: '', label: 'Select storeâ€¦' },



                ...stores.map(s => ({



                  value: String((s as { id: number }).id),



                  label: (s as { name: string }).name,



                })),



              ]}



              placeholder="Select storeâ€¦"



              className="min-w-56"



            />



            {!activeStoreId && (



              <p className="text-xs text-amber-700 mt-2">Select a store to load its inventory. This is required for the developer role.</p>



            )}



          </motion.div>



        )}







        {/* Filters */}



        <motion.div variants={fadeUp} className="mb-6 bg-white border border-gray-100 rounded-xl p-4">



          <div className="flex flex-col sm:flex-row gap-3">



            <div className="relative flex-1">



              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />



              <input



                value={search}



                onChange={e => setSearch(e.target.value)}



                placeholder="Search products by name or IDâ€¦"



                className="w-full pl-9 pr-3 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"



              />



            </div>



            <div className="flex gap-1.5 overflow-x-auto">



              <FilterButton active={filter === 'all'} onClick={() => setFilter('all')} label={`All (${inventory.length})`} />



              <FilterButton active={filter === 'available'} onClick={() => setFilter('available')} label={`Available (${inventory.length - outOfStockCount})`} variant="green" />



              <FilterButton active={filter === 'out'} onClick={() => setFilter('out')} label={`Out (${outOfStockCount})`} variant="red" />





            </div>



          </div>



        </motion.div>







        {/* Error */}



        {error && (



          <motion.div variants={fadeUp} className="mb-6 bg-accent/5 border border-accent/20 rounded-xl p-4 flex items-center gap-3">



            <AlertTriangle size={18} className="text-foreground shrink-0" />



            <p className="text-sm text-gray-600">{(error as Error).message}</p>



            <button onClick={() => refetch()} className="ml-auto text-primary text-sm font-medium hover:underline flex items-center gap-1">



              <RefreshCw size={13} /> Retry



            </button>



          </motion.div>



        )}







        {/* Loading */}



        {isLoading ? (



          <div className="space-y-3">



            {[1, 2, 3, 4, 5].map(i => (



              <div key={i} className="bg-white border border-gray-100 rounded-xl p-4">



                <div className="animate-pulse flex gap-4">



                  <div className="h-12 w-12 bg-gray-100 rounded-lg" />



                  <div className="flex-1 space-y-2">



                    <div className="h-4 w-48 bg-gray-100 rounded" />



                    <div className="h-3 w-32 bg-gray-100 rounded" />



                  </div>



                  <div className="h-8 w-20 bg-gray-100 rounded" />



                </div>



              </div>



            ))}



          </div>



        ) : user?.role === 'developer' && !activeStoreId ? (



          <motion.div variants={fadeUp} className="bg-white border border-gray-100 rounded-xl p-12 text-center">



            <StoreIcon size={40} className="text-gray-200 mx-auto mb-3" />



            <p className="text-gray-500 font-medium mb-1">Select a store to view inventory</p>



            <p className="text-sm text-gray-400">Developers must specify a store ID to access store-scoped data.</p>



          </motion.div>



        ) : filtered.length === 0 ? (



          <motion.div variants={fadeUp} className="bg-white border border-gray-100 rounded-xl p-12 text-center">



            <SpargsScene name="inventory" width={220} className="mx-auto mb-3" />



            <p className="text-gray-500 font-medium mb-1">



              {inventory.length === 0 ? 'No inventory found' : 'No matching products'}



            </p>



            <p className="text-sm text-gray-400">



              {inventory.length === 0 ? 'This store has no products assigned yet.' : 'Try adjusting your search or filters.'}



            </p>



          </motion.div>



        ) : (



          <motion.div variants={fadeUp} className="space-y-3">



            {filtered.map(item => {



              const product = item.product







              return (



                <div key={item.id} className="bg-white border border-gray-100 rounded-xl p-4 hover:shadow-sm transition-shadow">



                  <div className="flex items-center gap-4">



                    {/* Product image placeholder */}



                    <div className="w-12 h-12 rounded-lg bg-gray-50 border border-gray-100 flex items-center justify-center shrink-0 overflow-hidden">



                      {product?.image ? (



                        // eslint-disable-next-line @next/next/no-img-element



                        <img src={product.image} alt={product.name} className="w-full h-full object-cover" />



                      ) : (



                        <Package size={20} className="text-gray-300" />



                      )}



                    </div>







                    <div className="min-w-0 flex-1">



                      <div className="flex items-center gap-2 flex-wrap">



                        <span className="font-medium text-sm text-gray-900 truncate">{product?.name ?? `Product #${item.product_id}`}</span>





                      </div>



                      <div className="flex items-center gap-3 text-xs text-gray-400 mt-0.5 tabular-nums">



                        <span>ID {item.product_id}</span>

                        {product?.unit && <span>· {product.unit}</span>}

                      </div>



                    </div>







                    <div className="flex items-center gap-2 shrink-0">



                      <span className={item.is_available

                        ? 'text-xs font-medium text-emerald-700'

                        : 'text-xs font-medium text-red-600'}>

                        {item.is_available ? 'Available to order' : 'Out of stock'}

                      </span>



                      {/* Availability: a state, not a count. Flipping it is



                          confirmed in a modal because it changes what every



                          customer at this store can buy. */}



                      <button



                        onClick={() => setAvailabilityTarget(item)}



                        aria-label={`Mark ${product?.name ?? `product ${item.product_id}`} ${item.is_available ? 'out of stock' : 'in stock'}`}



                        className={item.is_available



                          ? 'inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-medium text-emerald-700 transition-colors hover:bg-emerald-100'



                          : 'inline-flex items-center gap-1 rounded-lg bg-red-50 px-2.5 py-1.5 text-xs font-medium text-red-600 transition-colors hover:bg-red-100'}



                      >



                        {item.is_available ? <Check size={12} /> : <X size={12} />}



                        {item.is_available ? 'In stock' : 'Out of stock'}



                      </button>



                    </div>



                  </div>



                </div>



              )



            })}



          </motion.div>



        )}







        <motion.div variants={fadeUp} className="mt-8 bg-gray-50 border border-gray-200 rounded-xl p-4 text-xs text-gray-500">



          <p className="font-medium text-gray-700 mb-1 flex items-center gap-1.5"><ArrowUpDown size={12} /> How inventory works</p>



          <p>This page is an ordering availability control. Mark an item out of stock when your store cannot fulfil it; turn it back on when customers can order it again. Physical quantities stay in your store inventory system.</p>



        </motion.div>



      </motion.div>







      {/* In/Out-of-stock confirmation: the toggle changes what every customer



          at this store can buy, so it is never one click. */}



      <Modal



        open={availabilityTarget !== null}



        onOpenChange={(next) => {



          if (!next) setAvailabilityTarget(null)



        }}



      >



        <ModalContent className="w-[min(26rem,calc(100vw-2rem))] p-0">



          <ModalTitle className="sr-only">Availability</ModalTitle>



          <ModalDescription className="sr-only">Confirm the stock status change</ModalDescription>



          {availabilityTarget && (



            <div className="p-5">



              <div



                className={`mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full ${



                  availabilityTarget.is_available ? 'bg-red-100 text-red-500' : 'bg-emerald-100 text-emerald-600'



                }`}



              >



                {availabilityTarget.is_available ? <X size={20} /> : <Check size={20} />}



              </div>



              <h2 className="text-center font-semibold text-gray-900">



                Mark &quot;{availabilityTarget.product?.name ?? `product ${availabilityTarget.product_id}`}&quot;{' '}



                {availabilityTarget.is_available ? 'out of stock' : 'in stock'}?



              </h2>



              <p className="mt-1.5 text-center text-sm text-gray-500">



                {availabilityTarget.is_available



                  ? "Customers won't be able to buy it at this store until it's back in stock."



                  : 'Customers will be able to buy it again at this store.'}



              </p>



              <div className="mt-5 flex justify-center gap-2">



                <button



                  onClick={() => setAvailabilityTarget(null)}



                  className="rounded-lg border border-gray-200 px-4 py-2 text-sm hover:bg-gray-50"



                >



                  Cancel



                </button>



                <button



                  onClick={() => {



                    const target = availabilityTarget



                    updateMutation.mutate(



                      { productId: target.product_id, data: { is_available: !target.is_available } },



                      { onSuccess: () => setAvailabilityTarget(null) },



                    )



                  }}



                  disabled={updateMutation.isPending}



                  className={`rounded-lg px-4 py-2 text-sm text-white transition-colors disabled:opacity-50 ${



                    availabilityTarget.is_available ? 'bg-red-500 hover:bg-red-600' : 'bg-emerald-600 hover:bg-emerald-700'



                  }`}



                >



                  {updateMutation.isPending ? 'Workingâ€¦' : availabilityTarget.is_available ? 'Mark out of stock' : 'Mark in stock'}



                </button>



              </div>



            </div>



          )}



        </ModalContent>



      </Modal>



    </main>



  )



}







function FilterButton({ active, onClick, label, variant = 'default' }: { active: boolean; onClick: () => void; label: string; variant?: 'default' | 'green' | 'red' }) {



  const base = 'px-3 py-1.5 rounded-full text-xs font-medium border transition-colors whitespace-nowrap'



  const activeStyles = {



    default: 'bg-primary text-white border-primary',



    green: 'bg-emerald-600 text-white border-emerald-600',



    red: 'bg-red-500 text-white border-red-500',






  }



  const inactiveStyles = {



    default: 'bg-white text-gray-600 border-gray-200 hover:border-gray-300',



    green: 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100',



    red: 'bg-red-50 text-red-700 border-red-200 hover:bg-red-100',






  }



  return (



    <button onClick={onClick} className={`${base} ${active ? activeStyles[variant] : inactiveStyles[variant]}`}>



      {label}



    </button>



  )



}
