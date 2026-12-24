'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import dynamic from 'next/dynamic'
import {
  Search, AlertCircle, Motorcycle, Car, Edit3, X, Save, Star, Package, MapPin,
  CheckCircle, ShieldX, ShieldCheck, Phone, Mail, Clock, History as HistoryIcon,
  ArrowLeft, ArrowRight,
} from '@/components/icons'
import {
  useAdminRiders, useAdminRider, useUpdateAdminRider,
  useApproveAdminRider, useSuspendAdminRider, useUnsuspendAdminRider, useStores,
} from '@/lib/query'
import { useAuthStore } from '@/stores/auth-store'
import { toast } from 'sonner'
import { fadeUpTight as fadeUp, staggerTight as stagger } from '@/lib/motion/variants'
import type { Rider } from '@/types'
import { vehicleTypeLabel } from '@/lib/labels'
import Select from '@/components/ui/select'
import Tooltip from '@/components/ui/tooltip'
import { RiderMoto } from '@/icons/spargs'

const MapContainer = dynamic(() => import('@/components/MapContainer'), { ssr: false })

const MANAGE_ROLES = ['developer', 'store_owner', 'store_manager', 'logistics_officer']

type StatusFilter = '' | 'pending' | 'approved' | 'suspended'

const STATUS_TABS: Array<{ value: StatusFilter; label: string }> = [
  { value: '', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'approved', label: 'Approved' },
  { value: 'suspended', label: 'Suspended' },
]

function formatRating(value: unknown): string {
  const n = Number(value)
  return Number.isFinite(n) && n > 0 ? n.toFixed(1) : '—'
}

function timeAgo(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime()
  const mins = Math.max(0, Math.round(diffMs / 60000))
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins} min ago`
  const hours = Math.round(mins / 60)
  if (hours < 24) return `${hours} h ago`
  return `${Math.round(hours / 24)} d ago`
}

function StateBadge({ rider }: { rider: Rider }) {
  if (rider.is_suspended) return <span className="text-[10px] px-2 py-0.5 rounded-full bg-red-100 text-red-700">Suspended</span>
  if (!rider.is_approved) return <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-100 text-amber-700">Pending</span>
  return <span className="text-[10px] px-2 py-0.5 rounded-full bg-green-100 text-green-700">Approved</span>
}

/** Collapse legacy free-text values into the canonical motorcycle | vehicle. */
function isVehicleType(value?: string | null): 'motorcycle' | 'vehicle' {
  const v = value?.trim().toLowerCase() ?? ''
  return ['vehicle', 'car', 'truck', 'van'].includes(v) ? 'vehicle' : 'motorcycle'
}

function normalizeVehicle(value?: string | null): string {
  if (!value) return 'motorcycle'
  return isVehicleType(value)
}

export default function RidersClient() {
  const { user } = useAuthStore()
  const canManage = MANAGE_ROLES.includes(user?.role ?? '')
  const isDeveloper = user?.role === 'developer'

  const [status, setStatus] = useState<StatusFilter>('')
  const [search, setSearch] = useState('')
  const [editing, setEditing] = useState<Rider | null>(null)
  /** Rider awaiting suspend/unsuspend confirmation (animated modal). */
  const [suspendTarget, setSuspendTarget] = useState<Rider | null>(null)
  const [detailId, setDetailId] = useState<number | null>(null)
  const [storeId, setStoreId] = useState<string>('')
  const [vehicle, setVehicle] = useState('')
  const [licensePlate, setLicensePlate] = useState('')
  const [maxRadius, setMaxRadius] = useState('10')
  const [showMap, setShowMap] = useState(false)

  const { data: riders = [], isLoading, error, refetch } = useAdminRiders(
    status ? { status } : undefined,
    { enabled: canManage },
  )
  const { data: stores = [] } = useStores()

  const updateMut = useUpdateAdminRider()
  const approveMut = useApproveAdminRider()
  const suspendMut = useSuspendAdminRider()
  const unsuspendMut = useUnsuspendAdminRider()

  const openEdit = (r: Rider) => {
    setEditing(r)
    setStoreId(r.store_id ? String(r.store_id) : '')
    setVehicle(normalizeVehicle(r.vehicle_type))
    setLicensePlate(r.license_plate ?? '')
    setMaxRadius(String(r.max_radius_km ?? 10))
  }

  const handleUpdate = () => {
    if (!editing) return
    const payload: Record<string, unknown> = {
      vehicle_type: vehicle || null,
      license_plate: licensePlate.trim() || null,
      max_radius_km: Number(maxRadius) || 10,
    }
    if (isDeveloper) payload.store_id = storeId ? Number(storeId) : null
    updateMut.mutate({ id: editing.id, ...payload }, {
      onSuccess: () => { toast.success('Rider updated'); setEditing(null) },
      onError: (e: Error) => toast.error(e.message || 'Update failed'),
    })
  }

  const handleApprove = (r: Rider) => {
    approveMut.mutate(r.id, {
      onSuccess: () => toast.success(`${r.user?.name ?? 'Rider'} approved`),
      onError: (e: Error) => toast.error(e.message || 'Approval failed'),
    })
  }

  const handleSuspend = (r: Rider) => setSuspendTarget(r)

  const confirmSuspend = () => {
    if (!suspendTarget) return
    const r = suspendTarget
    const mut = r.is_suspended ? unsuspendMut : suspendMut
    mut.mutate(r.id, {
      onSuccess: () => {
        toast.success(r.is_suspended ? 'Rider unsuspended' : 'Rider suspended')
        setSuspendTarget(null)
      },
      onError: (e: Error) => toast.error(e.message || 'Action failed'),
    })
  }

  const filtered = riders.filter(r => {
    if (!search.trim()) return true
    const q = search.toLowerCase()
    return (
      r.user?.name?.toLowerCase().includes(q) ||
      r.user?.email?.toLowerCase().includes(q) ||
      r.vehicle_type?.toLowerCase().includes(q) ||
      r.license_plate?.toLowerCase().includes(q) ||
      r.store?.name?.toLowerCase().includes(q)
    )
  })

  if (!canManage) {
    return (
      <main className="max-w-4xl mx-auto px-4 py-16 text-center">
        <h1 className="text-xl font-semibold">Staff only</h1>
        <p className="text-sm text-gray-500 mt-2">Rider management is available to store staff.</p>
      </main>
    )
  }

  return (
    <main className="max-w-6xl mx-auto px-4 py-8">
      <motion.div initial="hidden" animate="show" variants={stagger}>
        <motion.div variants={fadeUp} className="flex items-center justify-between mb-6">
          <div>
            <h1 className="font-display text-3xl font-bold flex items-center gap-2"><RiderMoto size={28} treatment="accent" /> Riders</h1>
            <p className="text-sm text-gray-500">{filtered.length} riders{status ? ` · ${STATUS_TABS.find(t => t.value === status)?.label}` : ''}</p>
          </div>
        </motion.div>

        <motion.div variants={fadeUp} className="mb-6 bg-white border rounded-xl p-4 space-y-3">
          <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Rider status">
            {STATUS_TABS.map(tab => (
              <button
                key={tab.value || 'all'}
                role="tab"
                aria-selected={status === tab.value}
                onClick={() => setStatus(tab.value)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${status === tab.value ? 'bg-primary text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search riders…" className="w-full pl-9 pr-3 py-2.5 border rounded-lg text-sm focus:ring-2 focus:ring-primary/30 outline-none" />
          </div>
        </motion.div>

        {error && (
          <motion.div variants={fadeUp} className="mb-6 bg-accent/5 border rounded-xl p-4 flex items-center gap-2">
            <AlertCircle size={16} className="text-foreground" />
            <span className="text-sm">{(error as Error).message}</span>
            <button onClick={() => refetch()} className="ml-auto text-primary text-sm">Retry</button>
          </motion.div>
        )}

        {isLoading ? (
          <div className="space-y-2">{[1, 2, 3].map(i => <div key={i} className="bg-white border rounded-xl p-4 animate-pulse h-20" />)}</div>
        ) : filtered.length === 0 ? (
          <div className="bg-white border rounded-xl p-10 text-center text-sm text-gray-500">No riders match this view.</div>
        ) : (
          <motion.div variants={fadeUp} className="bg-white border rounded-xl overflow-hidden divide-y">
            {filtered.map(r => (
              <div key={r.id} className="p-4 flex items-center gap-4 hover:bg-gray-50">
                <button
                  onClick={() => setDetailId(r.id)}
                  aria-label={`View ${r.user?.name ?? `rider ${r.id}`}`}
                  className="flex items-center gap-4 flex-1 min-w-0 text-left rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                >
                  <div className="w-10 h-10 bg-primary-light rounded-full flex items-center justify-center shrink-0"><RiderMoto size={20} treatment="accent" /></div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium text-sm">{r.user?.name ?? `Rider #${r.id}`}</span>
                      <StateBadge rider={r} />
                      <span className={`text-[10px] px-2 py-0.5 rounded-full ${r.is_available ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>{r.is_available ? 'Available' : 'Offline'}</span>
                    </div>
                    <div className="text-xs text-gray-400 flex items-center gap-3 mt-0.5 flex-wrap">
                      <span className="flex items-center gap-1"><MapPin size={11} />{r.store?.name ?? 'Unassigned'}</span>
                      <span className="flex items-center gap-1"><Package size={11} />{r.total_deliveries} deliveries</span>
                      <span className="flex items-center gap-1"><Star size={11} />{formatRating(r.average_rating)}</span>
                      <span className="flex items-center gap-1">
                        {isVehicleType(r.vehicle_type) === 'vehicle' ? <Car size={11} /> : <Motorcycle size={11} />}
                        {vehicleTypeLabel(r.vehicle_type)}
                        {r.license_plate ? <span className="text-gray-300">·</span> : null}
                        {r.license_plate}
                      </span>
                    </div>
                  </div>
                </button>
                <div className="flex items-center gap-1 shrink-0">
                  {!r.is_approved && (
                    <Tooltip content="Approve rider">
                      <button
                        onClick={() => handleApprove(r)}
                        aria-label={`Approve ${r.user?.name ?? `rider ${r.id}`}`}
                        className="p-2 text-green-600 hover:bg-green-50 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                      ><CheckCircle size={16} /></button>
                    </Tooltip>
                  )}
                  <Tooltip content={r.is_suspended ? 'Unsuspend rider' : 'Suspend rider'}>
                    <button
                      onClick={() => handleSuspend(r)}
                      aria-label={`${r.is_suspended ? 'Unsuspend' : 'Suspend'} ${r.user?.name ?? `rider ${r.id}`}`}
                      className={`p-2 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${r.is_suspended ? 'text-green-600 hover:bg-green-50' : 'text-red-500 hover:bg-red-50'}`}
                    >{r.is_suspended ? <ShieldCheck size={16} /> : <ShieldX size={16} />}</button>
                  </Tooltip>
                  <Tooltip content="Edit rider">
                    <button
                      onClick={() => openEdit(r)}
                      aria-label={`Edit ${r.user?.name ?? `rider ${r.id}`}`}
                      className="p-2 text-gray-400 hover:text-primary rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                    ><Edit3 size={14} /></button>
                  </Tooltip>
                </div>
              </div>
            ))}
          </motion.div>
        )}
      </motion.div>

      {editing && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md">
            <div className="px-6 py-4 border-b flex items-center justify-between">
              <h2 className="font-semibold">Edit Rider — {editing.user?.name ?? editing.id}</h2>
              <button onClick={() => setEditing(null)} aria-label="Close editor"><X size={18} /></button>
            </div>
            <div className="p-6 space-y-4">
              {isDeveloper && (
                <div>
                  <label className="text-xs text-gray-500">Store</label>
                  <div className="mt-1">
                    <Select ariaLabel="Store" value={String(storeId)} onChange={setStoreId} options={[{ value: '', label: 'No store' }, ...stores.map((s) => ({ value: String(s.id), label: s.name }))]} placeholder="No store" />
                  </div>
                </div>
              )}
              <div>
                <label className="text-xs text-gray-500">Vehicle type</label>
                <div className="mt-1">
                  <Select
                    ariaLabel="Vehicle type"
                    value={vehicle}
                    onChange={setVehicle}
                    options={[
                      { value: 'motorcycle', label: 'Motorcycle' },
                      { value: 'vehicle', label: 'Vehicle' },
                    ]}
                    placeholder="Select vehicle type"
                  />
                </div>
              </div>
              <div><label className="text-xs text-gray-500">Registration number</label><input value={licensePlate} onChange={e => setLicensePlate(e.target.value)} placeholder="e.g. ND 48291" maxLength={20} className="w-full border rounded-lg px-3 py-2 text-sm mt-1" /></div>
              <div><label className="text-xs text-gray-500">Max radius km</label><input value={maxRadius} onChange={e => setMaxRadius(e.target.value)} type="number" className="w-full border rounded-lg px-3 py-2 text-sm mt-1" /></div>
              <div className="flex justify-end gap-2">
                <button onClick={() => setEditing(null)} className="px-4 py-2 text-sm">Cancel</button>
                <button onClick={handleUpdate} className="px-4 py-2 bg-primary text-white rounded-lg text-sm flex items-center gap-2"><Save size={14} />Update</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Suspend / unsuspend confirmation: spring-scaled card over a fading
          backdrop (motion.dev, already the app's motion library). */}
      <AnimatePresence>
        {suspendTarget && (
          <motion.div
            key="suspend-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4"
            onClick={() => setSuspendTarget(null)}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={suspendTarget.is_suspended ? 'Unsuspend rider' : 'Suspend rider'}
              initial={{ opacity: 0, scale: 0.92, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ type: 'spring', stiffness: 420, damping: 32 }}
              onClick={e => e.stopPropagation()}
              className="bg-white rounded-2xl w-full max-w-sm p-6 text-center shadow-xl"
            >
              <motion.div
                initial={{ scale: 0.6, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 380, damping: 22, delay: 0.05 }}
                className={`w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-4 ${suspendTarget.is_suspended ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-500'}`}
              >
                {suspendTarget.is_suspended ? <ShieldCheck size={22} /> : <ShieldX size={22} />}
              </motion.div>
              <h2 className="font-semibold text-gray-900">
                {suspendTarget.is_suspended ? 'Unsuspend' : 'Suspend'} {suspendTarget.user?.name ?? `rider #${suspendTarget.id}`}?
              </h2>
              <p className="text-sm text-gray-500 mt-1.5">
                {suspendTarget.is_suspended
                  ? 'They will be able to go available and receive deliveries again.'
                  : 'They will stop receiving deliveries and disappear from the dispatch pool until unsuspended.'}
              </p>
              <div className="flex justify-center gap-2 mt-6">
                <button onClick={() => setSuspendTarget(null)} className="px-4 py-2 text-sm rounded-lg border border-gray-200 hover:bg-gray-50">Cancel</button>
                <button
                  onClick={confirmSuspend}
                  disabled={suspendMut.isPending || unsuspendMut.isPending}
                  className={`px-4 py-2 text-sm rounded-lg text-white disabled:opacity-50 ${suspendTarget.is_suspended ? 'bg-green-600 hover:bg-green-700' : 'bg-red-500 hover:bg-red-600'}`}
                >
                  {(suspendMut.isPending || unsuspendMut.isPending) ? 'Working…' : suspendTarget.is_suspended ? 'Unsuspend' : 'Suspend'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {detailId != null && <RiderDetailDrawer riderId={detailId} onClose={() => setDetailId(null)} />}
    </main>
  )
}

function RiderDetailDrawer({ riderId, onClose }: { riderId: number; onClose: () => void }) {
  const [historyPage, setHistoryPage] = useState(1)
  const { data: rider, isLoading } = useAdminRider(riderId, historyPage)

  const lastLocation = rider?.last_location
  const lat = lastLocation ? Number(lastLocation.latitude) : null
  const lng = lastLocation ? Number(lastLocation.longitude) : null
  const hasLocation = lat != null && lng != null && Number.isFinite(lat) && Number.isFinite(lng)
  const history = rider?.history

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Rider details">
      <div className="absolute inset-0 bg-black/30" onClick={onClose} aria-hidden="true" />
      <aside className="relative w-full max-w-lg bg-white h-full overflow-y-auto shadow-xl">
        <div className="sticky top-0 bg-white border-b px-5 py-4 flex items-center justify-between z-10">
          <h2 className="font-semibold text-sm">{rider?.user?.name ?? `Rider #${riderId}`}</h2>
          <button onClick={onClose} aria-label="Close rider details"><X size={18} /></button>
        </div>

        {isLoading || !rider ? (
          <div className="p-5 space-y-3">{[1, 2, 3].map(i => <div key={i} className="h-16 bg-gray-100 rounded-xl animate-pulse" />)}</div>
        ) : (
          <div className="p-5 space-y-6">
            <section className="space-y-2">
              <div className="flex items-center gap-2 flex-wrap">
                <StateBadge rider={rider} />
                <span className={`text-[10px] px-2 py-0.5 rounded-full ${rider.is_available ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>{rider.is_available ? 'Available' : 'Offline'}</span>
              </div>
              <div className="flex flex-wrap gap-3 text-sm">
                {rider.user?.email && (
                  <a href={`mailto:${rider.user.email}`} className="flex items-center gap-1.5 text-primary hover:underline"><Mail size={14} />{rider.user.email}</a>
                )}
                {rider.user?.phone && (
                  <a href={`tel:${rider.user.phone}`} className="flex items-center gap-1.5 text-primary hover:underline"><Phone size={14} />{rider.user.phone}</a>
                )}
              </div>
            </section>

            <section className="grid grid-cols-2 gap-3 text-sm">
              <div><p className="text-xs text-gray-400">Store</p><p className="font-medium">{rider.store?.name ?? 'Unassigned'}</p></div>
              <div><p className="text-xs text-gray-400">Vehicle</p><p className="font-medium flex items-center gap-1">{isVehicleType(rider.vehicle_type) === 'vehicle' ? <Car size={13} /> : <Motorcycle size={13} />}{vehicleTypeLabel(rider.vehicle_type)}{rider.license_plate ? ` · ${rider.license_plate}` : ''}</p></div>
              <div><p className="text-xs text-gray-400">Approval</p><p className="font-medium">{rider.is_approved ? `Approved ${rider.approved_at ? timeAgo(rider.approved_at) : ''}` : 'Pending'}</p></div>
              <div><p className="text-xs text-gray-400">Suspension</p><p className="font-medium">{rider.is_suspended ? `Suspended ${rider.suspended_at ? timeAgo(rider.suspended_at) : ''}` : 'None'}</p></div>
            </section>

            <section className="grid grid-cols-3 gap-3 text-center">
              <div className="border rounded-xl p-3"><p className="text-lg font-semibold flex items-center justify-center gap-1"><Star size={14} className="text-amber-500" />{formatRating(rider.average_rating)}</p><p className="text-[11px] text-gray-400">Rating</p></div>
              <div className="border rounded-xl p-3"><p className="text-lg font-semibold flex items-center justify-center gap-1"><Package size={14} />{rider.total_deliveries}</p><p className="text-[11px] text-gray-400">Deliveries</p></div>
              <div className="border rounded-xl p-3"><p className="text-lg font-semibold">L{rider.level}</p><p className="text-[11px] text-gray-400">{rider.xp} XP</p></div>
            </section>

            <section>
              <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-400 mb-2 flex items-center gap-1"><Star size={12} /> Reviews &amp; comments</h3>
              {!rider.reviews || rider.reviews.length === 0 ? (
                <p className="text-sm text-gray-500">No reviews left yet.</p>
              ) : (
                <ul className="space-y-2">
                  {rider.reviews.map(rev => (
                    <li key={rev.id} className="border rounded-lg px-3 py-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-0.5" aria-label={`${rev.rating} out of 5 stars`}>
                          {Array.from({ length: 5 }).map((_, i) => (
                            <Star key={i} size={12} weight={i < rev.rating ? 'fill' : 'regular'} className={i < rev.rating ? 'text-amber-400' : 'text-gray-200'} />
                          ))}
                        </span>
                        <span className="text-[11px] text-gray-400">{timeAgo(rev.created_at)}</span>
                      </div>
                      {rev.comment && <p className="text-sm text-gray-600 mt-1">{rev.comment}</p>}
                      <p className="text-[11px] text-gray-400 mt-1">
                        {rev.reviewer?.name ?? 'Customer'} · Order #{rev.order_id}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section>
              <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-400 mb-2">Active deliveries</h3>
              {rider.active_deliveries.length === 0 ? (
                <p className="text-sm text-gray-500">No active deliveries.</p>
              ) : (
                <ul className="space-y-2">
                  {rider.active_deliveries.map(o => (
                    <li key={o.id} className="border rounded-lg px-3 py-2 text-sm flex items-center justify-between">
                      <span className="font-medium">{o.order_number}</span>
                      <span className="text-xs text-gray-500">{o.status}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section>
              <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-400 mb-2 flex items-center gap-1"><MapPin size={12} /> Last known location</h3>
              {hasLocation ? (
                <>
                  <div className="rounded-xl overflow-hidden border" style={{ height: 180 }}>
                    <MapContainer
                      center={[lat as number, lng as number]}
                      zoom={14}
                      markers={[{ position: [lat as number, lng as number], popup: rider.user?.name ?? 'Rider' }]}
                      style={{ height: '100%', width: '100%' }}
                    />
                  </div>
                  <p className="text-xs text-gray-500 mt-1 flex items-center gap-1"><Clock size={11} />Last seen {timeAgo(lastLocation!.recorded_at)}</p>
                </>
              ) : (
                <p className="text-sm text-gray-500">No location reported yet.</p>
              )}
            </section>

            <section>
              <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-400 mb-2 flex items-center gap-1"><HistoryIcon size={12} /> Delivery history</h3>
              {!history || history.data.length === 0 ? (
                <p className="text-sm text-gray-500">No delivered orders yet.</p>
              ) : (
                <>
                  <ul className="space-y-2">
                    {history.data.map(o => (
                      <li key={o.id} className="border rounded-lg px-3 py-2 text-sm flex items-center justify-between">
                        <span className="font-medium">{o.order_number}</span>
                        <span className="text-xs text-gray-500">{new Date(o.created_at).toLocaleDateString()} · R{Number(o.total).toFixed(2)}</span>
                      </li>
                    ))}
                  </ul>
                  {history.last_page > 1 && (
                    <div className="flex items-center justify-between mt-3 text-sm">
                      <button onClick={() => setHistoryPage(p => Math.max(1, p - 1))} disabled={history.current_page <= 1} className="flex items-center gap-1 px-2 py-1 border rounded-lg disabled:opacity-40"><ArrowLeft size={13} />Prev</button>
                      <span className="text-xs text-gray-500">Page {history.current_page} of {history.last_page}</span>
                      <button onClick={() => setHistoryPage(p => p + 1)} disabled={history.current_page >= history.last_page} className="flex items-center gap-1 px-2 py-1 border rounded-lg disabled:opacity-40">Next<ArrowRight size={13} /></button>
                    </div>
                  )}
                </>
              )}
            </section>
          </div>
        )}
      </aside>
    </div>
  )
}
