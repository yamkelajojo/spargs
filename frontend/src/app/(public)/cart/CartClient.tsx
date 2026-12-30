'use client'

import { useState, useEffect, useRef, useMemo } from 'react'
import Link from 'next/link'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { motion, AnimatePresence, useReducedMotion } from 'motion/react'

import { useCartStore } from '@/stores/cart-store'
import { useAuthStore } from '@/stores/auth-store'
import { usePlaceOrder, usePricing, useStores } from '@/lib/query'
import { api, ApiError } from '@/lib/api'
import { hasRole, type CartItem, type Dispatch, type FulfilmentMethod, type Order, type PaymentMethod, type Store as StoreType, type UserAddress } from '@/types'
import { ShoppingBag, ArrowRight, CreditCard, Loader2, MapPin, Store as StoreIcon } from '@/components/icons'

import OrderConfirmation from './OrderConfirmation'
import AuthRequiredModal from '@/components/AuthRequiredModal'
import LocationFallbackNotice from '@/components/LocationFallbackNotice'
import Select from '@/components/ui/select'

// Extracted components
import CartList from '@/components/cart/CartList'
import OrderSummary from '@/components/cart/OrderSummary'
import AddressPicker from '@/components/cart/AddressPicker'
import PaymentSection from '@/components/cart/PaymentSection'

// Extracted services
import { addressService } from '@/lib/address-service'
import { resolveAddressCoordinates } from '@/lib/address-suggestions'
import { pricingService } from '@/lib/pricing-service'
import { cartService } from '@/lib/cart-service'
import { paymentService, isOnlinePaymentMethod, paymentFailureMessage, refundedPaymentMessage } from '@/lib/payment-service'

import { spring, ease } from '@/lib/motion/tokens'

export default function CartClient() {
  const queryClient = useQueryClient()

  const {
    items: allItems,
    removeItem,
    decrementItem,
    addItem: storeAddItem,
    restoreItem,
    clearCart,
    syncToServer,
  } = useCartStore()

  const items = allItems
  const itemCount = cartService.totalQuantity(items)

  const isAuthenticated = useAuthStore(s => s.isAuthenticated)
  const isStaffAccount = useAuthStore(s => hasRole(s.user, ['store_owner', 'store_manager', 'logistics_officer', 'developer']))

  // ---- Local UI state (orchestration owns "why/when") ----
  const [undoItem, setUndoItem] = useState<CartItem | null>(null)
  const undoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => () => { if (undoTimerRef.current) clearTimeout(undoTimerRef.current) }, [])

  const [showCheckoutForm, setShowCheckoutForm] = useState(false)
  const [placeError, setPlaceError] = useState('')
  const [authModalOpen, setAuthModalOpen] = useState(false)
  const [placedOrder, setPlacedOrder] = useState<{
    order_number: string
    id: number
    payment_status?: string
    items?: { name: string; quantity: number; lineTotal: number }[]
    subtotal?: number
    deliveryFee?: number
    discount?: number
    total?: number
    paymentMethod?: string
  } | null>(null)

  const [dispatch, setDispatch] = useState<Dispatch | null>(null)
  const [coords, setCoords] = useState<{ latitude: number; longitude: number; usedFallback: boolean } | null>(null)
  const [fulfilment, setFulfilment] = useState<FulfilmentMethod>('delivery')
  const [selectedAddressId, setSelectedAddressId] = useState<number | 'new'>('new')
  const [selectedStoreId, setSelectedStoreId] = useState<number | ''>('')
  const [saveAddress, setSaveAddress] = useState(false)
  const [addressLabel, setAddressLabel] = useState('Home')
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash_on_delivery')
  const [card, setCard] = useState({ number: '', expiry: '', cvc: '', name: '' })
  const [paymentStage, setPaymentStage] = useState<'idle' | 'processing' | 'failed'>('idle')
  const [placingOrder, setPlacingOrder] = useState(false)
  const [ageConfirmed, setAgeConfirmed] = useState(false)
  const [promoInput, setPromoInput] = useState('')
  const [promo, setPromo] = useState<{ code: string; discountCents: number; subtotalCents: number } | null>(null)
  const [promoError, setPromoError] = useState('')
  const [promoLoading, setPromoLoading] = useState(false)
  const [pendingCardOrder, setPendingCardOrder] = useState<{ order: Order; dispatch: Dispatch | null; paymentMethod: PaymentMethod } | null>(null)
  const [deliveryAddress, setDeliveryAddressState] = useState('')

  const checkoutKeyRef = useRef('')
  const cardIntentKeyRef = useRef('')
  const addressAutoSelectedRef = useRef(false)
  const shouldReduce = useReducedMotion()

  const hasAgeRestricted = items.some((i) => i.product.age_restricted === true)

  // ---- Server data ----
  const placeOrderMutation = usePlaceOrder()
  const { data: addressesData, isLoading: addressesLoading } = useQuery({
    queryKey: ['addresses'],
    queryFn: api.getAddresses,
    enabled: showCheckoutForm && isAuthenticated,
  })
  const { data: allStores, isLoading: storesLoading } = useStores()
  const { data: pricing } = usePricing()
  pricingService.setPricing(pricing ?? null)

  const savedAddresses: UserAddress[] = useMemo(() => addressesData?.data ?? [], [addressesData])

  // ---- Store eligibility (delegated to cartService) ----
  const requiredServices = useMemo(() => cartService.requiredServices(items), [items])
  const stores: StoreType[] = useMemo(() => cartService.eligibleStores(allStores ?? [], items, requiredServices), [allStores, items, requiredServices])

  useEffect(() => {
    if (selectedStoreId !== '' && !stores.some(s => s.id === selectedStoreId)) setSelectedStoreId('')
  }, [stores, selectedStoreId])

  // ---- Address auto-select (once) ----
  useEffect(() => {
    if (addressAutoSelectedRef.current) return
    if (savedAddresses.length === 0) return
    const preferred = savedAddresses.find(a => a.is_default) ?? savedAddresses[0]
    setSelectedAddressId(preferred.id)
    addressAutoSelectedRef.current = true
  }, [savedAddresses])

  // ---- Auto-select first eligible store ----
  useEffect(() => {
    if (selectedStoreId === '' && stores.length > 0) {
      setSelectedStoreId(stores[0].id)
    }
  }, [stores, selectedStoreId])

  // ---- Undo mechanics ----
  const offerUndo = (item: CartItem) => {
    setUndoItem(item)
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current)
    undoTimerRef.current = setTimeout(() => setUndoItem(null), 5000)
  }

  const handleRemove = (item: CartItem) => {
    removeItem(item.product.id)
    offerUndo(item)
  }

  const handleDecrement = (item: CartItem) => {
    decrementItem(item.product.id)
    if (item.quantity <= 1) offerUndo(item)
  }

  const undoRemove = () => {
    if (!undoItem) return
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current)
    restoreItem(undoItem.product, undoItem.quantity)
    setUndoItem(null)
  }

  // ---- Proceed to checkout ----
  const handleProceedToCheckout = () => {
    if (isStaffAccount) return
    if (!isAuthenticated) {
      setAuthModalOpen(true)
      return
    }
    setShowCheckoutForm(true)
  }

  // ---- Device location ----
  const applyDeviceLocation = async () => {
    setPlaceError('')
    try {
      const { coords: fix, address, error } = await addressService.deviceLocation()
      setCoords(fix)
      if (address) setDeliveryAddressState(address.address)
      setShowSuggestions(false)
      if (error) setPlaceError(error)
    } catch {
      setPlaceError('Could not get your location. Choose a Kokstad suggestion instead.')
    }
  }

  // ---- Idempotency ----
  const newIdempotencyKey = () =>
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `pay-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`

  // ---- Card payment ----
  const paymentSectionRef = useRef<{ validateCard: () => { valid: boolean; problem: string | null } | null }>(null)

  const runOnlinePayment = async (orderId: number, method: PaymentMethod) => {
    const idempotencyKey = cardIntentKeyRef.current || (cardIntentKeyRef.current = paymentService.newIdempotencyKey())
    const cardDigits = card.number.replace(/\D/g, '')
    const result = await paymentService.runPayment(orderId, idempotencyKey, cardDigits, method)
    // Keep the same idempotency key after transport failures: the server may
    // have created/confirmed the intent even though its response was lost.
    // A completed intent is safe to forget; later retries otherwise reconcile.
    if (result.succeeded || ('result' in result && 'status' in result.result && ['requires_payment_method', 'refunded'].includes(result.result.status))) {
      cardIntentKeyRef.current = ''
    }
    return result
  }

  const paymentMethodsLocked = placingOrder || paymentStage === 'processing' || pendingCardOrder !== null

  const saveNewAddress = async (payload: Parameters<typeof api.placeOrder>[0]) => {
    if (fulfilment !== 'delivery' || selectedAddressId !== 'new' || !saveAddress || !payload.delivery_address || payload.delivery_latitude == null) return
    try {
      await api.createAddress({
        label: addressLabel.trim() || 'Home',
        address: payload.delivery_address,
        latitude: payload.delivery_latitude,
        longitude: payload.delivery_longitude!,
        is_default: savedAddresses.length === 0,
      })
      queryClient.invalidateQueries({ queryKey: ['addresses'] })
    } catch {}
  }

  // ---- Place order ----
  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault()
    setPlaceError('')

    if (placingOrder || placeOrderMutation.isPending || paymentStage === 'processing') return

    if (pendingCardOrder) {
      setPlaceError('Finish the payment for the order you already placed first.')
      return
    }

    if (isStaffAccount) {
      setPlaceError('Staff accounts cannot place customer orders.')
      return
    }

    if (paymentMethod === 'card') {
      const validation = paymentSectionRef.current?.validateCard()
      if (validation && !validation.valid) {
        setPlaceError(validation.problem!)
        return
      }
    }

    if (hasAgeRestricted && !ageConfirmed) {
      setPlaceError('Confirm that you are 18 or older to order age-restricted items.')
      return
    }

    // Snapshot the selection: the payment method must not change underneath
    // the request, and every later receipt/refund uses the order's stored method.
    const selectedPaymentMethod = paymentMethod

    let payload: Parameters<typeof api.placeOrder>[0] = {
      items: cartService.linePayload(items),
      fulfilment_method: fulfilment,
      payment_method: selectedPaymentMethod,
      idempotency_key: checkoutKeyRef.current || (checkoutKeyRef.current = newIdempotencyKey()),
    }

    if (hasAgeRestricted) payload.age_confirmed = true
    if (promo) payload.promotion_code = promo.code

    if (fulfilment === 'pickup') {
      if (!selectedStoreId) {
        setPlaceError('Please choose a store to collect from.')
        return
      }
      payload.store_id = selectedStoreId
    } else {
      const saved = selectedAddressId === 'new' ? null : savedAddresses.find(a => a.id === selectedAddressId)
      if (saved) {
        payload.delivery_address = saved.address
        payload.delivery_latitude = saved.latitude
        payload.delivery_longitude = saved.longitude
      } else {
        if (!deliveryAddress.trim()) {
          setPlaceError('Please enter a delivery address.')
          return
        }
        const resolved = coords
          ? { latitude: coords.latitude, longitude: coords.longitude }
          : resolveAddressCoordinates(deliveryAddress.trim())
        if (!resolved) {
          setPlaceError('Choose a Kokstad suggestion or use your current location.')
          return
        }
        payload.delivery_address = deliveryAddress.trim()
        payload.delivery_latitude = resolved.latitude
        payload.delivery_longitude = resolved.longitude
      }
    }

    setPlacingOrder(true)
    try {
      const result = await placeOrderMutation.mutateAsync(payload)
      await saveNewAddress(payload)
      let finalDispatch = result.dispatch
      const orderPaymentMethod: PaymentMethod = isOnlinePaymentMethod(result.data.payment_method)
        ? result.data.payment_method
        : selectedPaymentMethod

      if (orderPaymentMethod !== 'cash_on_delivery') {
        setPaymentStage('processing')
        try {
          const paymentResult = await runOnlinePayment(result.data.id, orderPaymentMethod)
          if (!paymentResult.succeeded) {
            if ('result' in paymentResult && 'status' in paymentResult.result && paymentResult.result.status === 'refunded') {
              checkoutKeyRef.current = ''
              setPaymentStage('idle')
              setPlacedOrder({ ...receiptFor(result.data, 'refunded'), paymentMethod: orderPaymentMethod })
              setDispatch({ ...result.dispatch, status: 'cancelled' })
              setPlaceError(`${refundedPaymentMessage(orderPaymentMethod)} Your cart is ready to try again.`)
              return
            }
            setPendingCardOrder({ order: result.data, dispatch: result.dispatch, paymentMethod: orderPaymentMethod })
            setPaymentStage('failed')
            setPlaceError(paymentFailureMessage(paymentResult.result))
            return
          }
          if ('result' in paymentResult && 'dispatch' in paymentResult.result && paymentResult.result.dispatch) {
            finalDispatch = { ...finalDispatch, ...paymentResult.result.dispatch }
          }
        } catch (payErr) {
          setPendingCardOrder({ order: result.data, dispatch: result.dispatch, paymentMethod: orderPaymentMethod })
          setPaymentStage('failed')
          setPlaceError(payErr instanceof Error ? payErr.message : 'The payment did not go through. Try again.')
          return
        }
        setPaymentStage('idle')
      }

      if (finalDispatch.status !== 'cancelled') clearPlacedItems()
      checkoutKeyRef.current = ''
      setPlacedOrder({
        ...receiptFor(result.data, orderPaymentMethod !== 'cash_on_delivery' ? 'paid' : undefined),
        paymentMethod: orderPaymentMethod,
      })
      setDispatch(finalDispatch)
    } catch (err: any) {
      if (err instanceof ApiError && err.status === 401) {
        setAuthModalOpen(true)
        return
      }
      const msg = err.message || 'Failed to place order.'
      if (/insufficient stock|out of stock|marked out/i.test(msg)) {
        setPlaceError('Some items just sold out — we’ve updated your cart. Please review and try again.')
        try { await syncToServer() } catch {}
        queryClient.invalidateQueries({ queryKey: ['products'] })
      } else {
        setPlaceError(msg)
      }
    } finally {
      setPlacingOrder(false)
    }
  }

  const clearPlacedItems = () => clearCart()

  // ---- Retry card payment ----
  const retryCardPayment = async () => {
    if (!pendingCardOrder) return
    // Always retry against the order's stored method, never the current form selection.
    const storedMethod: PaymentMethod = isOnlinePaymentMethod(pendingCardOrder.order.payment_method)
      ? pendingCardOrder.order.payment_method
      : pendingCardOrder.paymentMethod
    setPlaceError('')
    setPaymentStage('processing')
    try {
      const confirmed = await runOnlinePayment(pendingCardOrder.order.id, storedMethod)
      if (!confirmed.succeeded) {
        if ('result' in confirmed && 'status' in confirmed.result && confirmed.result.status === 'refunded') {
          checkoutKeyRef.current = ''
          setPlacedOrder({ ...receiptFor(pendingCardOrder.order, 'refunded'), paymentMethod: storedMethod })
          setDispatch(pendingCardOrder.dispatch ? { ...pendingCardOrder.dispatch, status: 'cancelled' } : {
            status: 'cancelled', claim_latency_ms: null, rider_id: null, store_id: null,
          })
          setPendingCardOrder(null)
          setPaymentStage('idle')
          setPlaceError(`${refundedPaymentMessage(storedMethod)} Your cart is ready to try again.`)
          return
        }
        setPaymentStage('failed')
        setPlaceError(paymentFailureMessage(confirmed.result))
        return
      }
      const paymentDispatch = 'result' in confirmed && 'dispatch' in confirmed.result
        ? confirmed.result.dispatch
        : undefined
      const baseDispatch: Dispatch = pendingCardOrder.dispatch ?? {
        status: 'confirmed', claim_latency_ms: null, rider_id: null, store_id: null,
      }
      const finalDispatch: Dispatch = paymentDispatch ? {
        ...baseDispatch,
        ...paymentDispatch,
        claim_latency_ms: baseDispatch.claim_latency_ms ?? null,
        rider_id: paymentDispatch.rider_id ?? baseDispatch.rider_id,
        store_id: paymentDispatch.store_id ?? baseDispatch.store_id,
      } : baseDispatch
      if (finalDispatch.status !== 'cancelled') clearPlacedItems()
      checkoutKeyRef.current = ''
      setPlacedOrder({
        ...receiptFor(pendingCardOrder.order, 'paid'),
        paymentMethod: storedMethod,
      })
      setDispatch(finalDispatch)
      setPendingCardOrder(null)
      setPaymentStage('idle')
    } catch (payErr) {
      setPaymentStage('failed')
      setPlaceError(payErr instanceof Error ? payErr.message : 'The payment did not go through. Try again.')
    }
  }

  // ---- Derived pricing (delegated to pricingService) ----
  const subtotal = cartService.subtotal(items)
  const { deliveryFee, progress, free, moreNeeded } = pricingService.deliveryPricing(subtotal, fulfilment)
  const discount = promo ? promo.discountCents / 100 : 0
  const orderTotal = Math.max(0, subtotal + deliveryFee - discount)

  // Promo tie-break: a quote only holds for the subtotal it was computed against
  useEffect(() => {
    if (promo && promo.subtotalCents !== Math.round(subtotal * 100)) setPromo(null)
  }, [promo, subtotal])

  const applyPromotion = async () => {
    const code = promoInput.trim()
    if (!code) return
    setPromoLoading(true)
    setPromoError('')
    try {
      const quote = await api.validatePromotion({ code, subtotal_cents: Math.round(subtotal * 100) })
      setPromo({ code: quote.code, discountCents: quote.discount_cents, subtotalCents: Math.round(subtotal * 100) })
      setPromoInput('')
    } catch (err) {
      setPromo(null)
      const reason = err instanceof ApiError ? (err.payload as { error?: string } | null)?.error : null
      setPromoError(reason ?? (err instanceof Error ? err.message : 'Could not apply that code.'))
    } finally {
      setPromoLoading(false)
    }
  }

  const receiptFor = (order: Order, paymentStatus?: string) => ({
    order_number: order.order_number,
    id: order.id,
    payment_status: paymentStatus ?? order.payment_status,
    items: order.items?.map((i) => ({
      name: i.product_snapshot?.name ?? 'Item',
      quantity: i.quantity,
      lineTotal: Number(i.total_price),
    })),
    subtotal: Number(order.subtotal),
    deliveryFee: Number(order.delivery_fee),
    discount: Number(order.discount ?? 0),
    total: Number(order.total),
  })

  // ---- Render ----
  if (placedOrder) {
    return <OrderConfirmation order={placedOrder} dispatch={dispatch} />
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <motion.div
        initial={shouldReduce ? { opacity: 0 } : { opacity: 0, y: 16, filter: 'blur(6px)' }}
        animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
        transition={{ duration: 0.5, ease: ease.apple }}
      >
        <motion.div
          initial={shouldReduce ? { opacity: 0 } : { opacity: 0, y: 12, filter: 'blur(4px)' }}
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          transition={{ duration: 0.4, ease: ease.apple, delay: 0.06 }}
          className="flex items-center justify-between mb-8"
        >
          <h1 className="font-display text-xl sm:text-3xl font-bold tracking-tight">Your Cart</h1>
          {items.length > 0 && (
            <span className="text-sm text-gray-500 tabular-nums">{itemCount} {itemCount === 1 ? 'item' : 'items'}</span>
          )}
        </motion.div>

        {items.length === 0 ? (
          <motion.div
            initial={shouldReduce ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.97, filter: 'blur(6px)' }}
            animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
            transition={{ type: 'spring', ...spring.apple, delay: 0.1 }}
            className="text-center py-20 bg-white rounded-card border border-gray-100 shadow-[0_2px_12px_rgba(0,0,0,0.04)]"
          >
            <motion.div
              initial={shouldReduce ? undefined : { scale: 0.8, rotate: -4 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: 'spring', ...spring.appleBounce, delay: 0.15 }}
            >
              <ShoppingBag size={48} className="mx-auto text-gray-200 mb-4" />
            </motion.div>
            <h2 className="text-[15px] font-semibold text-gray-900 tracking-tight mb-2">Your cart is empty</h2>
            <p className="text-[13px] text-gray-500 mb-6 leading-relaxed max-w-[28ch] mx-auto">Add something from the members&apos; range to get started.</p>
            <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }} transition={{ type: 'spring', ...spring.press }}>
              <Link
                href="/products"
                className="inline-flex items-center gap-2 bg-gray-900 text-white px-6 py-2.5 rounded-full text-[13px] font-semibold hover:bg-black shadow-[0_2px_8px_rgba(0,0,0,0.15)] transition-colors"
              >
                Browse Products <ArrowRight size={16} />
              </Link>
            </motion.div>
          </motion.div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2">
              <CartList
                items={items}
                onRemove={handleRemove}
                onDecrement={handleDecrement}
                onAdd={(productId: number) => {
                  const product = items.find(i => i.product.id === productId)?.product
                  if (product) storeAddItem(product, 1)
                }}
                shouldReduce={!!shouldReduce}
              />
            </div>

            <div className="lg:col-span-1">
              <OrderSummary
                items={items.map(i => ({ product: i.product, quantity: i.quantity }))}
                fulfilment={fulfilment}
                promo={promo}
                promoInput={promoInput}
                promoLoading={promoLoading}
                promoError={promoError}
                onPromoChange={setPromoInput}
                onApplyPromo={applyPromotion}
                onRemovePromo={() => setPromo(null)}
              />

              {!showCheckoutForm ? (
                isStaffAccount ? (
                  <p className="mt-5 rounded-button border border-paleBlue bg-powder px-4 py-3 text-[12px] leading-relaxed text-slate-600">
                    You are signed in with a staff account. Staff can browse and manage the store, but
                    customer orders can only be placed from a customer account.
                  </p>
                ) : (
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.97 }}
                    transition={{ type: 'spring', ...spring.press }}
                    onClick={handleProceedToCheckout}
                    className="w-full mt-5 bg-gray-900 text-white py-3 rounded-full text-[13px] font-semibold hover:bg-black shadow-[0_2px_8px_rgba(0,0,0,0.15)] transition-colors flex items-center justify-center gap-2"
                  >
                    Proceed to Checkout <ArrowRight size={15} strokeWidth={2} />
                  </motion.button>
                )
              ) : (
                <motion.form
                  initial={shouldReduce ? { opacity: 0 } : { opacity: 0, y: 12, filter: 'blur(4px)' }}
                  animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                  transition={{ duration: 0.35, ease: ease.apple }}
                  onSubmit={handlePlaceOrder}
                  className="mt-5 space-y-3"
                >
                  {placeError && (
                    <motion.p initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className="text-[11px] text-red-500 font-medium bg-red-50 border border-red-100 rounded-sm px-3 py-2">{placeError}</motion.p>
                  )}

                  <div className="grid grid-cols-2 gap-1 p-1 bg-gray-100 rounded-full" role="group" aria-label="Fulfilment method">
                    {(['delivery', 'pickup'] as const).map((method) => (
                      <motion.button
                        key={method}
                        type="button"
                        whileTap={{ scale: 0.96 }}
                        aria-pressed={fulfilment === method}
                        onClick={() => { setFulfilment(method); setPlaceError('') }}
                        className={`flex items-center justify-center gap-1.5 py-2 rounded-full text-[12px] font-semibold tracking-wide transition-all ${
                          fulfilment === method
                            ? 'bg-white text-gray-900 shadow-[0_1px_4px_rgba(0,0,0,0.08)]'
                            : 'text-gray-500 hover:text-gray-700'
                        }`}
                      >
                        {method === 'delivery' ? <MapPin size={13} strokeWidth={2} /> : <StoreIcon size={13} strokeWidth={2} />}
                        {method === 'delivery' ? 'Deliver' : 'Pickup'}
                      </motion.button>
                    ))}
                  </div>

                  {coords?.usedFallback && fulfilment === 'delivery' && selectedAddressId === 'new' && <LocationFallbackNotice />}

                  {fulfilment === 'delivery' ? (
                    <AddressPicker
                      fulfilment={fulfilment}
                      selectedAddressId={selectedAddressId}
                      savedAddresses={savedAddresses}
                      addressesLoading={addressesLoading}
                      deliveryAddress={deliveryAddress}
                      coords={coords}
                      onAddressChange={(value) => { setDeliveryAddressState(value); setCoords(null) }}
                      onSelectAddressId={(id) => { setSelectedAddressId(id); if (id === 'new') setCoords(null) }}
                      onUseCurrentLocation={applyDeviceLocation}
                      onSuggestionSelect={(c) => setCoords(c)}
                      showSuggestions={showSuggestions}
                      onToggleSuggestions={setShowSuggestions}
                      onBlur={() => {}}
                      saveAddress={saveAddress}
                      addressLabel={addressLabel}
                      onSaveAddressChange={setSaveAddress}
                      onAddressLabelChange={setAddressLabel}
                    />
                  ) : (
                    <div>
                      <label htmlFor="pickup-store" className="block text-[11px] font-semibold tracking-wide text-gray-600 mb-1.5 uppercase">
                        Collect from
                      </label>
                      <Select
                        id="pickup-store"
                        value={selectedStoreId === '' ? '' : String(selectedStoreId)}
                        onChange={(v) => setSelectedStoreId(v === '' ? '' : Number(v))}
                        options={stores.map((s) => ({ value: String(s.id), label: `${s.name} — ${s.address}` }))}
                        placeholder={storesLoading ? 'Loading stores…' : stores.length === 0 ? 'No store can serve this basket' : 'Select a store'}
                      />
                      <p className="text-[11px] text-gray-400 mt-2 leading-relaxed">We&apos;ll pack your order ready for you to collect. No delivery fee.</p>
                    </div>
                  )}

                  <PaymentSection
                    ref={paymentSectionRef}
                    paymentMethod={pendingCardOrder?.paymentMethod ?? paymentMethod}
                    fulfilment={fulfilment}
                    hasAgeRestricted={hasAgeRestricted}
                    ageConfirmed={ageConfirmed}
                    pendingCardOrder={pendingCardOrder}
                    methodsLocked={paymentMethodsLocked}
                    onPaymentMethodChange={(m) => {
                      if (paymentMethodsLocked) return
                      setPaymentMethod(m)
                      setPlaceError('')
                    }}
                    onAgeConfirmChange={setAgeConfirmed}
                    onCardChange={(field, value) => setCard(current => ({ ...current, [field]: value }))}
                    card={card}
                  />

                  <div className="flex gap-2 pt-1">
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.97 }}
                      onClick={() => setShowCheckoutForm(false)}
                      className="flex-1 px-4 py-2.5 border border-gray-200 rounded-full text-[13px] font-medium text-gray-600 hover:bg-gray-50 transition-colors"
                    >
                      Back
                    </motion.button>
                    {pendingCardOrder ? (
                      <motion.button
                        type="button"
                        onClick={retryCardPayment}
                        disabled={paymentStage === 'processing'}
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.97 }}
                        transition={{ type: 'spring', ...spring.press }}
                        className="flex-1 bg-primary text-white py-2.5 rounded-full text-[13px] font-semibold hover:bg-primary-dark shadow-[0_2px_8px_rgba(0,0,0,0.15)] transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
                      >
                        {paymentStage === 'processing' ? <Loader2 size={14} className="animate-spin" /> : <CreditCard size={14} />}
                        {paymentStage === 'processing' ? 'Processing...' : 'Retry payment'}
                      </motion.button>
                    ) : (
                      <motion.button
                        type="submit"
                        disabled={placingOrder || placeOrderMutation.isPending || paymentStage === 'processing' || (hasAgeRestricted && !ageConfirmed)}
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.97 }}
                        transition={{ type: 'spring', ...spring.press }}
                        className="flex-1 bg-gray-900 text-white py-2.5 rounded-full text-[13px] font-semibold hover:bg-black shadow-[0_2px_8px_rgba(0,0,0,0.15)] transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
                      >
                        {placingOrder || placeOrderMutation.isPending || paymentStage === 'processing' ? <Loader2 size={14} className="animate-spin" /> : null}
                        {placingOrder || placeOrderMutation.isPending || paymentStage === 'processing'
                          ? 'Placing...'
                          : paymentMethod !== 'cash_on_delivery'
                            ? 'Pay & Place Order'
                            : 'Place Order'}
                      </motion.button>
                    )}
                  </div>
                </motion.form>
              )}
            </div>
          </div>
        )}
      </motion.div>

      <AnimatePresence>
        {undoItem && (
          <motion.div
            key={undoItem.product.id}
            initial={{ y: 24, opacity: 0, scale: 0.96, x: '-50%', filter: 'blur(4px)' }}
            animate={{ y: 0, opacity: 1, scale: 1, x: '-50%', filter: 'blur(0px)' }}
            exit={{ y: 12, opacity: 0, scale: 0.98, x: '-50%', filter: 'blur(2px)' }}
            transition={{ type: 'spring', stiffness: 400, damping: 28 }}
            role="status"
            aria-live="polite"
            className="fixed bottom-6 left-1/2 z-[60] flex max-w-[calc(100vw-2rem)] items-center gap-3 rounded-button border border-white/10 bg-gray-900/90 px-4 py-3 text-[13px] text-white shadow-[0_8px_24px_rgba(0,0,0,0.2),0_0_0_1px_rgba(255,255,255,0.1)] backdrop-blur-xl"
          >
            <span className="truncate font-medium">Removed {undoItem.product.name}</span>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={undoRemove}
              className="shrink-0 rounded-full bg-white/10 px-2.5 py-0.5 font-semibold underline underline-offset-2 transition-colors hover:bg-white/20"
            >
              Undo
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>

      <AuthRequiredModal open={authModalOpen} onClose={() => setAuthModalOpen(false)} redirectTo="/cart" />
    </div>
  )
}
