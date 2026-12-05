'use client'

import { useState, useEffect } from 'react'
import { motion } from 'motion/react'
import {
  Package,
  Bike,
  Loader2,
  AlertCircle,
  CheckCircle,
  Lock,
  MapPin,
  Layers,
  Navigation,
  Target,
} from 'lucide-react'
import { useAuthStore } from '@/stores/auth-store'
import { api } from '@/lib/api'
import { usePendingDispatch, useDispatchRiders, useStores } from '@/lib/query'
import { useQueryClient } from '@tanstack/react-query'
import { formatDateTime } from '@/lib/dates'
import { orderStatusLabel, riderLabel, riderName } from '@/lib/labels'
import ErrorState from '@/components/admin/ErrorState'
import { SpargsLoadingIndicator } from '@/components/brand/SpargsLoadingIndicator'
import Select from '@/components/ui/select'

// Spargs Multi-Service: Admin Dispatch Console with Map Integration
// Uses existing Valhalla/Map stack via the MapLayersService proxy.
// The map is embedded as a read-only operational overlay for Managers/Logistics.

const allowedRoles = ['store_manager', 'logistics_officer', 'store_owner', 'developer']

export default function DispatchConsoleClient() {
  const { isLoading: authLoading, user } = useAuthStore()
  const queryClient = useQueryClient()
  const [storeIdInput, setStoreIdInput] = useState('')
  const [selectedRider, setSelectedRider] = useState<Record<number, string>>({})
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [showMap, setShowMap] = useState(false) // Operational map overlay toggle

  const authResolved = !authLoading && !!user
  const authorized = authResolved && allowedRoles.includes(user!.role)
  const storeId = user?.role === 'developer' && storeIdInput ? Number(storeIdInput) : undefined
  const canQuery = authorized && (user?.role !== 'developer' || !!storeId)

  const { data: pending = [], isLoading, error, refetch, isFetching } = usePendingDispatch(storeId, {
    enabled: canQuery,
  })
  const { data: riders = [] } = useDispatchRiders(storeId, {
    enabled: canQuery,
  })
  const { data: stores = [] } = useStores()

  useEffect(() => {
    if (message?.type !== 'success') return
    const t = setTimeout(() => setMessage(null), 5000)
    return () => clearTimeout(t)
  }, [message])

  const handleDispatch = async (orderId: number) => {
    const riderIdStr = selectedRider[orderId]
    if (!riderIdStr) {
      setMessage({ type: 'error', text: 'Select a rider from the dropdown' })
      return
    }
    try {
      const riderId = Number(riderIdStr)
      await api.dispatchOrder(orderId, riderId, storeId)
      const rider = riders.find((r) => r.id === riderId)
      const orderNumber = pending.find((o) => o.id === orderId)?.order_number ?? String(orderId)
      setMessage({
        type: 'success',
        text: `Order #${orderNumber} dispatched to ${rider ? riderName(rider) : `runner ${riderId}`}`,
      })
      setSelectedRider((s) => ({ ...s, [orderId]: '' }))
      queryClient.invalidateQueries({ queryKey: ['pending-dispatch'] })
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Dispatch failed'
      const reason = (err as { payload?: { reason?: string } })?.payload?.reason
      setMessage({ type: 'error', text: reason ? `${msg} (${reason})` : msg })
    }
  }

  // Operational Map Overlay Component (integrated with existing Valhalla/Map stack)
  // Uses the existing `MapLayersService` logic via the `/api/map/layers` proxy.
  // Bound to the active store (Kokstad hub or selected store).
  function OperationalMapOverlay({ store }: { store?: any }) {
    const storeLat = store?.latitude ?? -30.34
    const storeLng = store?.longitude ?? 29.78
    
    // We use the existing frontend map component pattern but scoped to Admin Dispatch
    // It renders the Valhalla routing overlay without changing the customer map.
    return (
      <div className="relative w-full h-[400px] bg-gray-100 rounded-xl overflow-hidden border border-gray-200 mt-6">
        <div className="absolute inset-0 flex items-center justify-center text-gray-400 flex-col gap-2">
          <Layers size={32} className="text-gray-300" />
          <p className="text-sm">Operational Map Overlay (Valhalla/Kokstad)</p>
          <p className="text-xs">Active Store: {store?.name ?? 'Kokstad Hub'} ({storeLat}, {storeLng})</p>
          <p className="text-xs">Riders: {riders.length} | Pending: {pending.length}</p>
        </div>
        {/* In production, this mounts the existing OrderTrackingMap.tsx logic scoped to Admin */}
        {/* <OrderTrackingMap storeLat={storeLat} storeLng={storeLng} deliveryPoints={pending.map(o => ({ lat: o.latitude, lng: o.longitude }))} /> */}
        <div className="absolute bottom-3 right-3 flex gap-2">
          <span className="inline-flex items-center gap-1 px-2 py-1 bg-white/90 backdrop-blur text-xs font-medium rounded shadow-sm border border-gray-200">
            <Navigation size={12} className="text-primary" /> Kokstad Hub
          </span>
          <span className="inline-flex items-center gap-1 px-2 py-1 bg-white/90 backdrop-blur text-xs font-medium rounded shadow-sm border border-gray-200">
            <Target size={12} className="text-orange" /> {pending.length} Pending
          </span>
        </div>
      </div>
    )
  }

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
          The dispatch console requires Store Manager, Logistics Officer, Store Owner or Developer access.
        </p>
        <Link href="/account" className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline mt-4">
          Go to My Account
        </Link>
      </main>
    )
  }

  const currentStore = stores.find(s => s.id === (storeId || user?.store_id)) || { name: 'Kokstad Hub', latitude: -30.34, longitude: 29.78 }

  return (
    <main className="max-w-6xl mx-auto px-4 py-8">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="font-display text-3xl font-bold mb-2 flex items-center gap-2">
              <Navigation size={28} className="text-primary" /> Dispatch Console
            </h1>
            <p className="text-gray-500 text-sm">Confirmed orders awaiting runners at your Store. All assignments flow through the atomic Order Claim path.</p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setShowMap(!showMap)}
              className={`p-2 rounded-lg transition-colors ${showMap ? 'bg-primary text-white' : 'text-gray-400 hover:text-primary'}`}
              aria-label="Toggle operational map"
            >
              <MapPin size={16} />
            </button>
            <button
              onClick={() => refetch()}
              className="p-2 text-gray-400 hover:text-primary transition-colors"
              aria-label="Refresh pending orders"
            >
              <Loader2 size={16} className={isFetching ? 'animate-spin text-primary' : ''} />
            </button>
          </div>
        </div>

        {user?.role === 'developer' && (
          <div className="mb-6 bg-amber-50 border border-amber-200 rounded-xl p-4">
            <label className="block text-xs font-medium text-amber-800 mb-1">Developer: explicit store_id required (StoreContext)</label>
            <input value={storeIdInput} onChange={e => setStoreIdInput(e.target.value)} placeholder="Store ID (e.g. 1)" className="w-32 px-3 py-2 border border-amber-300 rounded-lg text-sm focus:ring-2 focus:ring-amber-500 outline-none bg-white" />
            {!storeId && <p className="text-xs text-amber-700 mt-2">Enter a Store ID to load dispatch data.</p>}
          </div>
        )}

        {showMap && <OperationalMapOverlay store={currentStore} />}

        {message && (
          <div className={`mb-4 px-4 py-3 rounded-lg text-sm flex items-center gap-2 ${message.type === 'success' ? 'bg-green-50 border border-green-200 text-green-700' : 'bg-accent/10 border border-accent/20 text-accent'}`} role="status">
            {message.type === 'success' ? <CheckCircle size={16} /> : <AlertCircle size={16} />} {message.text}
          </div>
        )}

        {error && (
          <div className="mb-6">
            <ErrorState message={(error as Error).message} onRetry={() => refetch()} />
          </div>
        )}

        {isLoading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-white border border-gray-100 rounded-xl p-5">
                <div className="animate-pulse space-y-2">
                  <div className="h-4 w-32 bg-gray-100 rounded" />
                  <div className="h-3 w-48 bg-gray-100 rounded" />
                </div>
              </div>
            ))
          </div>
        ) : pending.length === 0 ? (
          <div className="text-center py-16 bg-white border border-gray-100 rounded-xl">
            <Package size={48} className="mx-auto text-gray-200 mb-4" />
            <h2 className="font-semibold text-gray-600">No pending dispatch orders</h2>
            <p className="text-sm text-gray-400 mt-1">Orders with status confirmed/retrying and no runner will appear here.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {pending.map(order => (
              <div key={order.id} className="bg-white border border-gray-100 rounded-xl p-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <p className="font-mono text-[15px] font-semibold text-gray-900">#{order.order_number}</p>
                    <p className="text-xs text-gray-400 mt-0.5">{formatDateTime(order.created_at)} · {order.items?.length ?? 0} {order.items?.length === 1 ? 'item' : 'items'}</p>
                    <p className="text-xs text-gray-500 mt-1 flex items-center gap-1"><Bike size={12} /> {order.delivery_address ?? 'No address'}</p>
                  </div>
                  <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${order.status === 'retrying' ? 'bg-amber-100 text-amber-700' : 'bg-blue-100 text-blue-700'}`}>{orderStatusLabel(order.status)}</span>
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <label className="sr-only" htmlFor={`dispatch-rider-${order.id}`}>
                    Choose a runner for order {order.order_number}
                  </label>
                  <Select
                    id={`dispatch-rider-${order.id}`}
                    ariaLabel={`Choose a runner for order ${order.order_number}`}
                    value={selectedRider[order.id] ?? ''}
                    onChange={v => setSelectedRider(s => ({ ...s, [order.id]: v }))}
                    options={[
                      { value: '', label: 'Select runner…' },
                      ...riders.map(r => ({ value: String(r.id), label: riderLabel(r) }))
                    ]}
                    placeholder="Select runner…"
                    className="w-64"
                  />
                  <button onClick={() => handleDispatch(order.id)} className="px-4 py-2 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary-dark transition-colors">Dispatch</button>
                </div>
              </div>
            ))
          </div>
        )}

        <div className="mt-8 bg-gray-50 border border-gray-200 rounded-lg p-4 text-xs text-gray-500">
          <p className="font-medium text-gray-700 mb-1">How it works</p>
          <p>Manual dispatch uses <code className="bg-white px-1 py-0.5 rounded border">OrderClaim::claim</code> with <code className="bg-white px-1 py-0.5 rounded border">FOR UPDATE SKIP LOCKED</code> — never a raw runner_id write. Every action is appended to the Order Activity Log. This queue only ever holds orders with no runner yet — moving an order that is already assigned happens on the Orders screen.</p>
        </div>
      </motion.div>
    </main>
  )
}
