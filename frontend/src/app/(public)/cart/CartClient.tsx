'use client'



import { useState, useEffect, useMemo, useRef } from 'react'

import Link from 'next/link'

import SafeImage from '@/components/SafeImage'

import { useQuery, useQueryClient } from '@tanstack/react-query'

import { motion, AnimatePresence, useReducedMotion } from 'motion/react'

import { Minus, Plus, Trash2, ShoppingBag, ArrowRight, Loader2, MapPin, Store as StoreIcon, CreditCard } from '@/components/icons'

import { useCartStore } from '@/stores/cart-store'

import { useAuthStore } from '@/stores/auth-store'

import AnimatedNumber from '@/components/AnimatedNumber'

import AuthRequiredModal from '@/components/AuthRequiredModal'

import { usePlaceOrder, usePricing, useStores } from '@/lib/query'

import { api, ApiError } from '@/lib/api'

import { getDeliveryCoords, type DeliveryCoords } from '@/lib/delivery-coords'

import { searchAddressSuggestions, resolveAddressCoordinates, reverseResolveAddress, type AddressSuggestion } from '@/lib/address-suggestions'

import LocationFallbackNotice from '@/components/LocationFallbackNotice'

import { hasRole, type CartItem, type Dispatch, type FulfilmentMethod, type Order, type Store as StoreType, type UserAddress } from '@/types'

import OrderConfirmation from './OrderConfirmation'

import { spring, ease } from '@/lib/motion/tokens'

import { formatAmount, formatZar } from '@/lib/money'

import Select from '@/components/ui/select'

import Checkbox from '@/components/ui/checkbox'



export default function CartClient() {

  const queryClient = useQueryClient()

  const { items: allItems, removeItem, restoreItem, updateQuantity, decrementItem, addItem, clearCart, syncToServer } = useCartStore()

  // One basket for everything: groceries and clothing share a single list and

  // a single order (clothes can be delivered too — see RetailOrderService).

  const items = allItems

  const itemCount = items.reduce((n, i) => n + i.quantity, 0)

  const total = items.reduce((n, i) => n + Number(i.product.effective_price ?? i.product.sale_price ?? i.product.price) * i.quantity, 0)

  const clearPlacedItems = () => clearCart()

  // Removing an item (trash or decrement to zero) offers a 5s undo so a

  // mis-tap does not force a trip back to the catalogue.

  const [undoItem, setUndoItem] = useState<CartItem | null>(null)

  const undoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => () => { if (undoTimerRef.current) clearTimeout(undoTimerRef.current) }, [])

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

  const isAuthenticated = useAuthStore(s => s.isAuthenticated)

  // Staff accounts run the platform; only customers buy. The backend refuses

  // their orders too (PlaceOrderRequest::authorize), this is the visible half.

  // The selector returns a boolean (not the user object) so the subscription

  // is stable and re-renders only when staff status actually changes.

  const isStaffAccount = useAuthStore(s => hasRole(s.user, ['store_owner', 'store_manager', 'logistics_officer', 'developer']))

  const [deliveryAddress, setDeliveryAddress] = useState('')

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

  const [coords, setCoords] = useState<DeliveryCoords | null>(null)

  const [fulfilment, setFulfilment] = useState<FulfilmentMethod>('delivery')

  const [selectedAddressId, setSelectedAddressId] = useState<number | 'new'>('new')

  const [selectedStoreId, setSelectedStoreId] = useState<number | ''>('')

  const [saveAddress, setSaveAddress] = useState(false)

  const [addressLabel, setAddressLabel] = useState('Home')

  const [showSuggestions, setShowSuggestions] = useState(false)

  const [paymentMethod, setPaymentMethod] = useState<'cash_on_delivery' | 'card'>('cash_on_delivery')

  const [card, setCard] = useState({ number: '', expiry: '', cvc: '', name: '' })

  const [paymentStage, setPaymentStage] = useState<'idle' | 'processing' | 'failed'>('idle')

  const [ageConfirmed, setAgeConfirmed] = useState(false)

  const [promoInput, setPromoInput] = useState('')

  const [promo, setPromo] = useState<{ code: string; discountCents: number; subtotalCents: number } | null>(null)

  const [promoError, setPromoError] = useState('')

  const [promoLoading, setPromoLoading] = useState(false)

  // Set after the order exists but the card charge did not go through: the

  // order must not be placed twice, only the payment retried.

  const [pendingCardOrder, setPendingCardOrder] = useState<{ order: Order; dispatch: Dispatch | null } | null>(null)

  // One key per checkout attempt: retries replay the same order server-side.

  const checkoutKeyRef = useRef('')

  // Reused across retries of the same card attempt, rotated after a decline.

  const cardIntentKeyRef = useRef('')

  const shouldReduce = useReducedMotion()



  const hasAgeRestricted = items.some((i) => i.product.age_restricted === true)



  const addressSuggestions = useMemo(

    () => searchAddressSuggestions(deliveryAddress, 5),

    [deliveryAddress],

  )



  const placeOrderMutation = usePlaceOrder()



  // The receipt must show what the server actually charged: it priced the

  // order in the fulfilling store (store specials, delivery fee, promo

  // discount). Re-deriving the total from cart snapshots could disagree.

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



  const { data: addressesData, isLoading: addressesLoading } = useQuery({

    queryKey: ['addresses'],

    queryFn: api.getAddresses,

    enabled: showCheckoutForm && isAuthenticated,

  })

  // Shares the ['stores'] cache entry with every other screen: caching the

  // raw envelope here while useStores caches Store[] corrupted the cache

  // for whichever screen loaded second.

  const { data: allStores, isLoading: storesLoading } = useStores()

  const { data: pricing } = usePricing()

  const savedAddresses: UserAddress[] = useMemo(() => addressesData?.data ?? [], [addressesData])

  // One store list for the whole basket: a store qualifies when it offers

  // every department the cart contains and can actually serve each line.

  // Lines without per-store stock data (an older cached cart) don't

  // constrain the list — the server is the final word either way.

  const requiredServices = useMemo(() => {

    const services = new Set<string>()

    services.add(items.every(i => i.product.department === 'nxiba') ? 'nxiba' : 'grocery')

    for (const item of items) {

      const department = item.product.department

      if (department === 'grocery' || department === 'nxiba' || department === 'fuel' || department === 'homeware') {

        services.add(department)

      }

    }

    return Array.from(services)

  }, [items])



  const stores: StoreType[] = useMemo(() => (allStores ?? []).filter(s => {

    if (!s.is_active) return false

    const offered = s.services?.length ? s.services : ['grocery']

    if (!requiredServices.every(service => offered.includes(service))) return false

    return items.every(i =>

      !i.product.stores?.length ||

      i.product.stores.some(p => p.id === s.id && p.is_available && p.available_quantity >= i.quantity),

    )

  }), [allStores, items, requiredServices])



  useEffect(() => {

    if (selectedStoreId !== '' && !stores.some(s => s.id === selectedStoreId)) setSelectedStoreId('')

  }, [stores, selectedStoreId])



  // Auto-select once; afterwards the customer's own choice (including

  // "Enter a new address…") must never be overridden.

  const addressAutoSelectedRef = useRef(false)

  useEffect(() => {

    if (addressAutoSelectedRef.current) return

    if (savedAddresses.length === 0) return

    const preferred = savedAddresses.find(a => a.is_default) ?? savedAddresses[0]

    setSelectedAddressId(preferred.id)

    addressAutoSelectedRef.current = true

  }, [savedAddresses])



  useEffect(() => {

    if (selectedStoreId === '' && stores.length > 0) {

      setSelectedStoreId(stores[0].id)

    }

  }, [stores, selectedStoreId])



  const handleProceedToCheckout = () => {

    if (isStaffAccount) return

    if (!isAuthenticated) {

      setAuthModalOpen(true)

      return

    }

    setShowCheckoutForm(true)

  }



  const applyDeviceLocation = async () => {

    setPlaceError('')

    try {

      const fix = await getDeliveryCoords()

      const resolved = reverseResolveAddress(fix.latitude, fix.longitude)

      setDeliveryAddress(resolved.address)

      setCoords({ ...resolved, usedFallback: fix.usedFallback })

      setShowSuggestions(false)

    } catch {

      setPlaceError('Could not get your location. Choose a Kokstad suggestion instead.')

    }

  }



  const cardDigits = card.number.replace(/\D/g, '')

  const cardDeclines = cardDigits.endsWith('0002')



  const newIdempotencyKey = () =>

    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'

      ? crypto.randomUUID()

      : `pay-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`



  const luhnValid = (digits: string): boolean => {

    let sum = 0

    let double = false

    for (let i = digits.length - 1; i >= 0; i--) {

      let digit = Number(digits[i])

      if (double) {

        digit *= 2

        if (digit > 9) digit -= 9

      }

      sum += digit

      double = !double

    }

    return sum % 10 === 0

  }



  const expiryInFuture = (value: string): boolean => {

    const match = value.trim().match(/^(\d{2})\s*\/\s*(\d{2})$/)

    if (!match) return false

    const month = Number(match[1])

    if (month < 1 || month > 12) return false

    // A card is valid through the last day of its expiry month.

    return new Date(2000 + Number(match[2]), month, 1) > new Date()

  }



  const validateCard = (): string | null => {

    if (cardDigits.length < 12 || !luhnValid(cardDigits)) return 'Enter a valid card number.'

    if (!expiryInFuture(card.expiry)) return 'Enter a valid expiry date (MM/YY).'

    if (!/^\d{3,4}$/.test(card.cvc.trim())) return 'Enter the 3-digit security code.'

    if (!card.name.trim()) return 'Enter the name on the card.'

    return null

  }



  /**

   * Runs the Stripe-shaped mock: create an intent for the placed order, then

   * confirm it. Card details never leave the browser — the mock only receives

   * a deterministic test outcome derived from the card number.

   */

  const runCardPayment = async (orderId: number) => {

    const idempotencyKey = cardIntentKeyRef.current || (cardIntentKeyRef.current = newIdempotencyKey())



    const intent = await api.createPaymentIntent({

      order_id: orderId,

      idempotency_key: idempotencyKey,

      test_outcome: cardDeclines ? 'decline' : 'success',

    })



    const confirmed = await api.confirmPaymentIntent({

      payment_intent_id: intent.data.provider_intent_id,

      client_secret: intent.data.client_secret,

    })



    // Any completed attempt retires its key; a thrown network failure keeps

    // it so a retry replays the same intent instead of creating a second one.

    cardIntentKeyRef.current = ''



    return confirmed

  }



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



  const handlePlaceOrder = async (e: React.FormEvent) => {

    e.preventDefault()

    setPlaceError('')



    // A declined card leaves a real order behind; pressing Enter in the card

    // form must retry that payment, never create a second order.

    if (pendingCardOrder) {

      setPlaceError('Finish the payment for the order you already placed first.')

      return

    }



    if (isStaffAccount) {

      setPlaceError('Staff accounts cannot place customer orders.')

      return

    }



    if (paymentMethod === 'card') {

      const cardProblem = validateCard()

      if (cardProblem) {

        setPlaceError(cardProblem)

        return

      }

    }



    if (hasAgeRestricted && !ageConfirmed) {

      setPlaceError('Confirm that you are 18 or older to order age-restricted items.')

      return

    }



    let payload: Parameters<typeof api.placeOrder>[0] = {

      items: items.map(i => ({ product_id: i.product.id, quantity: i.quantity })),

      fulfilment_method: fulfilment,

      payment_method: paymentMethod,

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

        const resolved = coords ?? resolveAddressCoordinates(deliveryAddress.trim())

        if (!resolved) {

          setPlaceError('Choose a Kokstad suggestion or use your current location.')

          return

        }

        payload.delivery_address = deliveryAddress.trim()

        payload.delivery_latitude = resolved.latitude

        payload.delivery_longitude = resolved.longitude

      }

    }



    try {

      const result = await placeOrderMutation.mutateAsync(payload)

      await saveNewAddress(payload)



      if (paymentMethod === 'card') {

        setPaymentStage('processing')

        try {

          const confirmed = await runCardPayment(result.data.id)

          if (confirmed.data.status !== 'succeeded') {

            setPendingCardOrder({ order: result.data, dispatch: result.dispatch })

            setPaymentStage('failed')

            setPlaceError(confirmed.data.last_error ?? 'The card payment did not go through. Try again.')

            return

          }

        } catch (payErr) {

          setPendingCardOrder({ order: result.data, dispatch: result.dispatch })

          setPaymentStage('failed')

          setPlaceError(payErr instanceof Error ? payErr.message : 'The card payment did not go through. Try again.')

          return

        }

        setPaymentStage('idle')

      }



      clearPlacedItems()

      checkoutKeyRef.current = ''

      setPlacedOrder({

        ...receiptFor(result.data, paymentMethod === 'card' ? 'paid' : undefined),

        paymentMethod,

      })

      setDispatch(result.dispatch)

    } catch (err: any) {

      if (err instanceof ApiError && err.status === 401) {

        setAuthModalOpen(true)

        return

      }

      const msg = err.message || 'Failed to place order.'

      if (/insufficient stock/i.test(msg)) {

        setPlaceError('Some items just sold out — we’ve updated your cart. Please review and try again.')

        // Re-sync from the server so the local cart reflects real availability

        // (the message promises the cart was updated).

        try { await syncToServer() } catch {}

        queryClient.invalidateQueries({ queryKey: ['products'] })

      } else {

        setPlaceError(msg)

      }

    }

  }



  /**

   * The order already exists after a declined card charge, so retrying must

   * only re-attempt payment on that order - never place a second order.

   */

  const retryCardPayment = async () => {

    if (!pendingCardOrder) return

    setPlaceError('')

    setPaymentStage('processing')

    try {

      const confirmed = await runCardPayment(pendingCardOrder.order.id)

      if (confirmed.data.status !== 'succeeded') {

        setPaymentStage('failed')

        setPlaceError(confirmed.data.last_error ?? 'The card payment did not go through. Try again.')

        return

      }

      clearPlacedItems()

      checkoutKeyRef.current = ''

      setPlacedOrder({

        ...receiptFor(pendingCardOrder.order, 'paid'),

        paymentMethod: 'card',

      })

      setDispatch(pendingCardOrder.dispatch)

      setPendingCardOrder(null)

      setPaymentStage('idle')

    } catch (payErr) {

      setPaymentStage('failed')

      setPlaceError(payErr instanceof Error ? payErr.message : 'The card payment did not go through. Try again.')

    }

  }



  const subtotal = total

  // Server-owned pricing (GET /api/pricing) so the summary matches the total

  // OrderIntake charges; constants are only a pre-fetch fallback.

  const FREE_DELIVERY_THRESHOLD = (pricing?.free_delivery_threshold_cents ?? 35000) / 100

  const STANDARD_DELIVERY_FEE = (pricing?.delivery_fee_cents ?? 0) / 100

  const deliveryFee: number = fulfilment === 'pickup' || subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : STANDARD_DELIVERY_FEE

  const deliveryProgress = Math.min(1, subtotal / FREE_DELIVERY_THRESHOLD)

  const discount = promo ? promo.discountCents / 100 : 0

  const orderTotal = Math.max(0, subtotal + deliveryFee - discount)



  // A quote only holds for the subtotal it was computed against; editing the

  // cart drops it instead of showing a discount the order will not get.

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



  if (placedOrder) {

    return <OrderConfirmation order={placedOrder} dispatch={dispatch} />

  }



  return (

    <>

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

                <motion.div

                  initial="hidden"

                  animate="visible"

                  variants={{

                    hidden: {},

                    visible: { transition: { staggerChildren: 0.06, delayChildren: 0.08 } },

                  }}

                  className="space-y-1 bg-white rounded-card border border-gray-100/80 shadow-[0_2px_12px_rgba(0,0,0,0.04)] p-2 sm:p-3"

                >

                  <AnimatePresence initial={false}>

                    {items.map((item, idx) => {

                      const price = Number(item.product.effective_price ?? item.product.sale_price ?? item.product.price)

                      return (

                        <motion.div

                          key={item.product.id}

                          layout

                          variants={{

                            hidden: shouldReduce ? { opacity: 0 } : { opacity: 0, y: 12, filter: 'blur(4px)' },

                            visible: { opacity: 1, y: 0, filter: 'blur(0px)', transition: { duration: 0.35, ease: ease.apple } },

                          }}

                          initial="hidden"

                          animate="visible"

                          exit={{ opacity: 0, x: 20, height: 0, marginBottom: 0, filter: 'blur(4px)', transition: { duration: 0.25, ease: ease.apple } }}

                          transition={{ delay: idx * 0.03 }}

                          className="flex items-start gap-3 py-4 px-2 sm:px-3 rounded-button hover:bg-gray-50/80 transition-colors border border-transparent hover:border-gray-100 sm:items-center sm:gap-4"

                        >

                          <div className="relative w-16 h-16 sm:w-20 sm:h-20 bg-gray-50 rounded-button flex-shrink-0 flex items-center justify-center overflow-hidden border border-gray-100/50">

                            {item.product.image ? (

                              <SafeImage src={item.product.image} alt={item.product.name} fill sizes="64px" className="object-cover" />

                            ) : (

                              <ShoppingBag size={20} className="text-gray-300" />

                            )}

                          </div>



                          <div className="flex-1 min-w-0 pt-0.5">

                            <p className="text-[13px] font-semibold tracking-tight line-clamp-2 sm:truncate text-gray-900">{item.product.name}</p>

                            {item.product.unit && <p className="text-[11px] text-gray-500 mt-0.5 tracking-wide">{item.product.unit}</p>}

                            <p className="text-[13px] font-bold text-primary mt-1 sm:mt-0.5 tabular-nums">

                              {formatZar(price)}

                            </p>

                          </div>



                          <div className="flex flex-col items-end gap-2 sm:flex-row sm:items-center sm:gap-4">

                            <p className="order-1 text-right text-sm sm:w-20 text-[14px] font-bold tabular-nums tracking-tight sm:order-2">

                              <span className="tabular-nums">

                                {'R '}<AnimatedNumber value={price * item.quantity} precision={2} format={formatAmount} />

                              </span>

                            </p>



                            <div className="order-2 flex items-center gap-1.5 sm:order-1 bg-white rounded-full border border-gray-200 p-0.5 shadow-sm">

                              <motion.button

                                whileTap={{ scale: 0.9 }}

                                transition={{ type: 'spring', ...spring.press }}

                                onClick={() => handleDecrement(item)}

                                aria-label={`Decrease quantity of ${item.product.name}`}

                                className="w-9 h-9 flex items-center justify-center rounded-full bg-gray-50 text-gray-600 hover:bg-gray-100 transition-colors touch-manipulation"

                              >

                                <Minus size={13} strokeWidth={2.2} />

                              </motion.button>

                              <span className="w-7 text-center text-[13px] font-semibold tabular-nums">

                                <AnimatedNumber value={item.quantity} precision={0} stiffness={260} damping={26} />

                              </span>

                              <motion.button

                                whileTap={{ scale: 0.9 }}

                                transition={{ type: 'spring', ...spring.press }}

                                onClick={() => addItem(item.product, 1)}

                                aria-label={`Increase quantity of ${item.product.name}`}

                                className="w-9 h-9 flex items-center justify-center rounded-full bg-gray-900 text-white hover:bg-black transition-colors shadow-sm touch-manipulation"

                              >

                                <Plus size={13} strokeWidth={2.2} />

                              </motion.button>

                            </div>



                            <motion.button

                              whileHover={{ scale: 1.1 }}

                              whileTap={{ scale: 0.9 }}

                              transition={{ type: 'spring', ...spring.snap }}

                              onClick={() => handleRemove(item)}

                              aria-label={`Remove ${item.product.name} from cart`}

                              className="order-3 p-1.5 text-gray-300 hover:text-red-500 transition-colors"

                            >

                              <Trash2 size={15} strokeWidth={1.75} />

                            </motion.button>

                          </div>

                        </motion.div>

                      )

                    })}

                  </AnimatePresence>

                </motion.div>

              </div>



              <div className="lg:col-span-1">

                <motion.div

                  initial={shouldReduce ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.97, filter: 'blur(6px)' }}

                  animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}

                  transition={{ type: 'spring', ...spring.apple, delay: 0.18 }}

                  className="bg-white rounded-card border border-gray-100 shadow-[0_2px_12px_rgba(0,0,0,0.04)] p-5 sm:p-6 sticky top-24"

                >

                  <h2 className="font-display text-[15px] font-semibold tracking-tight mb-4">Order Summary</h2>



                  <div className="space-y-2.5 text-[13px]">

                    <div className="flex justify-between text-gray-500">

                      <span>Subtotal</span>

                      <span className="tabular-nums font-medium text-gray-900">

                        {'R '}<AnimatedNumber value={subtotal} precision={2} format={formatAmount} />

                      </span>

                    </div>

                    <div className="flex justify-between text-gray-500">

                      <span>{fulfilment === 'pickup' ? 'Pickup' : 'Delivery Fee'}</span>

                      <span className={deliveryFee === 0 ? 'text-green-600 font-semibold' : 'font-medium text-gray-900'}>

                        {deliveryFee === 0 ? 'Free' : formatZar(deliveryFee)}

                      </span>

                    </div>

                    {fulfilment === 'delivery' && (

                      <div className="pt-1 pb-0.5 space-y-1.5">

                        <div className="h-1.5 w-full rounded-full bg-gray-100 overflow-hidden">

                          <div

                            className={`h-full rounded-full transition-all duration-300 ${

                              deliveryProgress >= 1 ? 'bg-green-500' : 'bg-primary'

                            }`}

                            style={{ width: `${Math.round(deliveryProgress * 100)}%` }}

                          />

                        </div>

                        <p className="text-[11px] text-gray-500">

                          {deliveryProgress >= 1

                            ? '🎉 Free delivery unlocked!'

                            : `Add ${formatZar(Math.max(0, FREE_DELIVERY_THRESHOLD - subtotal))} more for free delivery`}

                        </p>

                      </div>

                    )}

                    <div className="pt-1 space-y-1.5">

                      {promo ? (

                        <div className="flex items-center justify-between text-[12px] text-green-700">

                          <span className="font-medium">Code {promo.code}</span>

                          <span className="flex items-center gap-2">

                            <span className="tabular-nums font-semibold">−{formatZar(discount)}</span>

                            <button type="button" onClick={() => setPromo(null)} aria-label="Remove promotion code" className="text-gray-400 hover:text-gray-600">×</button>

                          </span>

                        </div>

                      ) : (

                        <div className="flex gap-2">

                          <input

                            value={promoInput}

                            onChange={(e) => setPromoInput(e.target.value)}

                            placeholder="Promo code"

                            aria-label="Promo code"

                            className="flex-1 min-w-0 rounded-lg border border-gray-200 px-3 py-1.5 text-[12px] uppercase placeholder:normal-case focus:outline-none focus:border-gray-400"

                          />

                          <button

                            type="button"

                            onClick={applyPromotion}

                            disabled={promoLoading || !promoInput.trim()}

                            className="rounded-lg bg-gray-900 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-white disabled:opacity-40"

                          >

                            {promoLoading ? '…' : 'Apply'}

                          </button>

                        </div>

                      )}

                      {promoError ? <p className="text-[11px] text-red-600">{promoError}</p> : null}

                    </div>

                    <div className="border-t border-gray-100 pt-3 mt-3 flex justify-between font-bold text-[15px] tracking-tight">

                      <span>Total</span>

                      <span className="tabular-nums">

                        {'R '}<AnimatedNumber value={orderTotal} precision={2} format={formatAmount} />

                      </span>

                    </div>

                  </div>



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

                        {(['delivery', 'pickup'] as const).map(method => (

                          <motion.button

                            key={method}

                            type="button"

                            whileTap={{ scale: 0.96 }}

                            aria-pressed={fulfilment === method}

                            onClick={() => { setFulfilment(method); setPlaceError('') }}

                            className={`flex items-center justify-center gap-1.5 py-2 rounded-full text-[12px] font-semibold tracking-wide transition-all ${

                              fulfilment === method ? 'bg-white text-gray-900 shadow-[0_1px_4px_rgba(0,0,0,0.08)]' : 'text-gray-500 hover:text-gray-700'

                            }`}

                          >

                            {method === 'delivery' ? <MapPin size={13} strokeWidth={2} /> : <StoreIcon size={13} strokeWidth={2} />}

                            {method === 'delivery' ? 'Deliver' : 'Pickup'}

                          </motion.button>

                        ))}

                      </div>



                      {coords?.usedFallback && fulfilment === 'delivery' && selectedAddressId === 'new' && <LocationFallbackNotice />}



                      {fulfilment === 'delivery' ? (

                        savedAddresses.length > 0 || addressesLoading ? (

                          <div>

                            <label htmlFor="saved-address" className="block text-[11px] font-semibold tracking-wide text-gray-600 mb-1.5 uppercase">

                              Deliver to

                            </label>

                            {addressesLoading ? (

                              <div className="h-10 rounded-button bg-gray-100 animate-pulse" aria-hidden="true" />

                            ) : (

                              <Select

                                id="saved-address"

                                value={String(selectedAddressId)}

                                onChange={v => setSelectedAddressId(v === 'new' ? 'new' : Number(v))}

                                options={[

                                  ...savedAddresses.map(a => ({

                                    value: String(a.id),

                                    label: `${a.label} — ${a.address}`,

                                  })),

                                  { value: 'new', label: 'Enter a new address…' },

                                ]}

                              />

                            )}

                          </div>

                        ) : null

                      ) : (

                        <div>

                          <label htmlFor="pickup-store" className="block text-[11px] font-semibold tracking-wide text-gray-600 mb-1.5 uppercase">

                            Collect from

                          </label>

                          <Select

                            id="pickup-store"

                            value={selectedStoreId === '' ? '' : String(selectedStoreId)}

                            onChange={v => setSelectedStoreId(v === '' ? '' : Number(v))}

                            options={stores.map(s => ({

                              value: String(s.id),

                              label: `${s.name} — ${s.address}`,

                            }))}

                            placeholder={storesLoading ? 'Loading stores…' : stores.length === 0 ? 'No store can serve this basket' : 'Select a store'}

                          />

                          <p className="text-[11px] text-gray-400 mt-2 leading-relaxed">We&apos;ll pack your order ready for you to collect. No delivery fee.</p>

                        </div>

                      )}



                      {fulfilment === 'delivery' && selectedAddressId === 'new' && (

                        <>

                          <div>

                            <label htmlFor="delivery-address" className="block text-[11px] font-semibold tracking-wide text-gray-600 mb-1.5 uppercase">

                              Delivery Address

                            </label>

                            <div className="relative">

                              <MapPin size={14} className="absolute left-3.5 top-3.5 text-gray-400" strokeWidth={1.75} />

                              <textarea

                                id="delivery-address"

                                rows={2}

                                value={deliveryAddress}

                                onFocus={() => setShowSuggestions(true)}

                                onBlur={() => setTimeout(() => setShowSuggestions(false), 180)}

                                onChange={e => {

                                  setDeliveryAddress(e.target.value)

                                  setCoords(null)

                                  setShowSuggestions(true)

                                }}

                                className="w-full pl-10 pr-3.5 py-2.5 border border-gray-200 rounded-button text-[13px] focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none resize-none leading-relaxed"

                                placeholder="Start typing a street in Kokstad"

                              />

                              <button

                                type="button"

                                onClick={() => void applyDeviceLocation()}

                                className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:text-primary-dark"

                              >

                                <MapPin size={13} />

                                Use my current location

                              </button>

                              {showSuggestions && addressSuggestions.length > 0 && (

                                <div

                                  role="listbox"

                                  aria-label="Suggested delivery addresses"

                                  className="absolute left-0 right-0 top-full mt-1 z-30 bg-white border border-gray-200 rounded-xl shadow-lg max-h-52 overflow-y-auto divide-y divide-gray-50"

                                >

                                  {addressSuggestions.map((s: AddressSuggestion) => (

                                    <button

                                      key={s.id}

                                      type="button"

                                      onMouseDown={ev => {

                                        ev.preventDefault()

                                        setDeliveryAddress(s.address)

                                        setCoords({ latitude: s.latitude, longitude: s.longitude, usedFallback: false })

                                        setShowSuggestions(false)

                                      }}

                                      className="w-full text-left px-3 py-2 hover:bg-gray-50 transition-colors flex items-start gap-2"

                                    >

                                      <MapPin size={13} className="text-primary mt-0.5 shrink-0" />

                                      <div className="min-w-0 flex-1">

                                        <p className="text-[12px] font-medium text-gray-900 truncate">{s.address}</p>

                                        <p className="text-[10px] text-gray-400">Spargs {s.storeArea} delivery zone</p>

                                      </div>

                                    </button>

                                  ))}

                                  <p className="px-3 py-2 text-[10px] text-gray-500">

                                    Map data <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer" className="underline">© OpenStreetMap contributors</a>, ODbL 1.0

                                  </p>

                                </div>

                              )}

                            </div>

                          </div>



                          {coords && (

                            <div className="text-[11px] text-gray-500 space-y-2">

                              <label className="flex items-center gap-2 cursor-pointer">

                                <Checkbox

                                  size="sm"

                                  checked={saveAddress}

                                  onChange={e => setSaveAddress(e.target.checked)}

                                />

                                Save this address for next time

                              </label>

                              {saveAddress && (

                                <input

                                  type="text"

                                  value={addressLabel}

                                  onChange={e => setAddressLabel(e.target.value)}

                                  maxLength={50}

                                  aria-label="Address label"

                                  placeholder="Label (e.g. Home, Work)"

                                  className="w-full px-3.5 py-2 border border-gray-200 rounded-button text-[12px] focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"

                                />

                              )}

                            </div>

                          )}

                        </>

                      )}



                      <fieldset className="pt-1">

                        <legend className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-gray-600">Payment</legend>

                        <div className="grid grid-cols-2 gap-1 rounded-full bg-gray-100 p-1" role="group" aria-label="Payment method">

                          {([

                            { value: 'cash_on_delivery', label: fulfilment === 'pickup' ? 'Pay on collection' : 'Cash on delivery' },

                            { value: 'card', label: 'Card' },

                          ] as const).map(option => (

                            <motion.button

                              key={option.value}

                              type="button"

                              whileTap={{ scale: 0.96 }}

                              aria-pressed={paymentMethod === option.value}

                              onClick={() => { setPaymentMethod(option.value); setPlaceError('') }}

                              className={`flex items-center justify-center gap-1.5 rounded-full py-2 text-[12px] font-semibold tracking-wide transition-all ${

                                paymentMethod === option.value ? 'bg-white text-gray-900 shadow-[0_1px_4px_rgba(0,0,0,0.08)]' : 'text-gray-500 hover:text-gray-700'

                              }`}

                            >

                              {option.value === 'card' && <CreditCard size={13} strokeWidth={2} />}

                              {option.label}

                            </motion.button>

                          ))}

                        </div>



                        {paymentMethod === 'card' && (

                          <div className="mt-2 space-y-2">

                            <div>

                              <label htmlFor="card-number" className="sr-only">Card number</label>

                              <input

                                id="card-number"

                                inputMode="numeric"

                                autoComplete="cc-number"

                                placeholder="Card number"

                                value={card.number}

                                onChange={e => setCard(current => ({ ...current, number: e.target.value }))}

                                className="w-full rounded-button border border-gray-200 px-3.5 py-2.5 text-[13px] outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"

                              />

                            </div>

                            <div className="grid grid-cols-2 gap-2">

                              <div>

                                <label htmlFor="card-expiry" className="sr-only">Expiry (MM/YY)</label>

                                <input

                                  id="card-expiry"

                                  inputMode="numeric"

                                  autoComplete="cc-exp"

                                  placeholder="MM/YY"

                                  value={card.expiry}

                                  onChange={e => setCard(current => ({ ...current, expiry: e.target.value }))}

                                  className="w-full rounded-button border border-gray-200 px-3.5 py-2.5 text-[13px] outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"

                                />

                              </div>

                              <div>

                                <label htmlFor="card-cvc" className="sr-only">Security code</label>

                                <input

                                  id="card-cvc"

                                  inputMode="numeric"

                                  autoComplete="cc-csc"

                                  placeholder="CVC"

                                  value={card.cvc}

                                  onChange={e => setCard(current => ({ ...current, cvc: e.target.value }))}

                                  className="w-full rounded-button border border-gray-200 px-3.5 py-2.5 text-[13px] outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"

                                />

                              </div>

                            </div>

                            <div>

                              <label htmlFor="card-name" className="sr-only">Name on card</label>

                              <input

                                id="card-name"

                                autoComplete="cc-name"

                                placeholder="Name on card"

                                value={card.name}

                                onChange={e => setCard(current => ({ ...current, name: e.target.value }))}

                                className="w-full rounded-button border border-gray-200 px-3.5 py-2.5 text-[13px] outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"

                              />

                            </div>

                            {process.env.NODE_ENV !== 'production' && (

                              <p className="text-[11px] leading-relaxed text-gray-500">

                                Dev gateway. Use <span className="font-mono">4000 0000 0000 0002</span> to test a decline.

                                Card details stay in your browser.

                              </p>

                            )}

                          </div>

                        )}

                      </fieldset>



                      {pendingCardOrder && (

                        <p className="rounded-sm border border-amber-100 bg-amber-50 px-3 py-2 text-[11px] font-medium text-amber-700">

                          Order #{pendingCardOrder.order.order_number} is placed, but payment is still pending.

                        </p>

                      )}



                      {hasAgeRestricted && (

                        <label className="flex items-start gap-2 rounded-sm border border-amber-100 bg-amber-50 px-3 py-2 text-[11px] font-medium text-amber-800">

                          <Checkbox

                            size="sm"

                            className="mt-0.5"

                            checked={ageConfirmed}

                            onChange={(e) => setAgeConfirmed(e.target.checked)}

                          />

                          <span>This order contains age-restricted items. I confirm I am 18 or older.</span>

                        </label>

                      )}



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

                            onClick={() => void retryCardPayment()}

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

                            disabled={placeOrderMutation.isPending || paymentStage === 'processing' || (hasAgeRestricted && !ageConfirmed)}

                            whileHover={{ scale: 1.02 }}

                            whileTap={{ scale: 0.97 }}

                            transition={{ type: 'spring', ...spring.press }}

                            className="flex-1 bg-gray-900 text-white py-2.5 rounded-full text-[13px] font-semibold hover:bg-black shadow-[0_2px_8px_rgba(0,0,0,0.15)] transition-colors disabled:opacity-60 flex items-center justify-center gap-2"

                          >

                            {placeOrderMutation.isPending || paymentStage === 'processing' ? <Loader2 size={14} className="animate-spin" /> : null}

                            {placeOrderMutation.isPending || paymentStage === 'processing'

                              ? 'Placing...'

                              : paymentMethod === 'card'

                                ? 'Pay & Place Order'

                                : 'Place Order'}

                          </motion.button>

                        )}

                      </div>

                    </motion.form>

                  )}

                </motion.div>

              </div>

            </div>

          )}

        </motion.div>

      </div>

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

    </>

  )

}

