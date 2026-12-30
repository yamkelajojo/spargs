import { useEffect, useState, useRef, useMemo } from 'react';
import { View, Text, ScrollView, KeyboardAvoidingView, Platform, TextInput } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Store, Lock } from '../../components/shared/AppIcons';
import { SpargsLogo } from '../../components/brand/SpargsLogo';
import { SpargsLoadingIndicator } from '../../components/brand/SpargsLoadingIndicator';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTheme } from '../../theme';
import { fontWeight } from '../../theme/typography';
import { semanticSpacing, semanticRadius } from '../../theme/spacing';
import { useCart } from '../cart/store';
import { cartRules } from '../cart/model';
import { useAllProducts } from '../catalog/hooks';
import { useSession } from '../../stores/session';
import { useDeliveryStore } from '../../stores/deliveryStore';
import {
  placeOrder,
  validateFulfillment,
  validatePromotion,
  fetchStores,
  fetchAddresses,
  fetchPricing,
  syncCart,
  createCheckoutPaymentIntent,
  confirmCheckoutPayment,
} from '../../lib/apiClient';
import { ApiError } from '../../lib/api';
import type { ApiPlaceOrderResponse, ApiStore, ApiUserAddress } from '../../lib/types';
import { getDeliveryCoords } from '../../lib/deliveryCoords';
import {
  searchAddressSuggestions,
  resolveAddressCoordinates,
  reverseResolveAddress,
  type AddressSuggestion,
} from '../../lib/addressSuggestions';
import { formatZar } from '../../lib/currency';
import { copy } from '../../lib/strings';
import { isOnlinePaymentMethod, refundedPaymentMessage } from '../../lib/payment';
import { queryClient, queryKeys } from '../../lib/queryKeys';
import { useToast } from '../../components/shared/GlassToast';
import {
  MIN_ORDER_CENTS,
  EST_DELIVERY_FEE_CENTS,
  FREE_DELIVERY_THRESHOLD_CENTS,
  VALIDATION_DEBOUNCE_MS,
} from '../../lib/constants';
import type { RootStackParamList } from '../../navigation/types';
import { canSubmit } from './model';
import { trackCheckout } from '../../services/trackingService';
import { useTopSafeArea } from '../../components/shared/ScreenHeader';
import { FadeSlideIn } from '../../components/shared/FadeSlideIn';
import { EmptyState } from '../../components/shared/EmptyState';
import { TactilePressable } from '../../components/shared/TactilePressable';
import { haptic } from '../../lib/haptics';
import { FulfillmentSelector } from './components/FulfillmentSelector';
import { AddressPicker } from './components/AddressPicker';
import { OrderSummary } from './components/OrderSummary';
import { PaymentMethodToggle } from './components/PaymentMethodToggle';
import { AgeConfirmation } from './components/AgeConfirmation';
import { PromoSection } from './components/PromoSection';
import { SubmitBar } from './components/SubmitBar';

type PaymentMethod = 'cash_on_delivery' | 'card' | 'ozow' | 'payfast';

interface FulfillmentStoreInfo {
  id: number;
  name: string;
  address: string;
}

export function CheckoutScreen() {
  const theme = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const allItems = useCart((s) => s.items);
  const removeCartItem = useCart((s) => s.remove);
  const clearCart = useCart((s) => s.clear);
  const { data: catalogue = [], isLoading: catalogueLoading } = useAllProducts({});
  const isNxiba = (id: string) => catalogue.find((p) => p.id === Number(id))?.department === 'nxiba';
  // One basket for everything: groceries and clothing share a single list and
  // a single order (clothes can be delivered too — see RetailOrderService).
  const items = allItems;
  const status = useSession((s) => s.status);
  const toast = useToast();
  const topInset = useTopSafeArea(semanticSpacing.sm);
  const insets = useSafeAreaInsets();
  const sheetTopInset = Platform.OS === 'ios' ? semanticSpacing.sm : topInset;

  const [address, setAddress] = useState('');
  const [selectedSuggestionCoords, setSelectedSuggestionCoords] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [locating, setLocating] = useState(false);
  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash_on_delivery');
  const [pendingPaymentOrder, setPendingPaymentOrder] = useState<{
    response: ApiPlaceOrderResponse;
    paymentMethod: PaymentMethod;
  } | null>(null);
  const paymentKeyRef = useRef<string | null>(null);
  const submittingRef = useRef(false);
  const [usedFallbackLocation, setUsedFallbackLocation] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fulfillmentStore, setFulfillmentStore] = useState<FulfillmentStoreInfo | null>(null);
  const [fulfillmentError, setFulfillmentError] = useState<string | null>(null);
  const [validatingFulfillment, setValidatingFulfillment] = useState(false);
  const [promoInput, setPromoInput] = useState('');
  const [promo, setPromo] = useState<{
    code: string;
    discountCents: number;
    subtotalCents: number;
  } | null>(null);
  const [ageConfirmed, setAgeConfirmed] = useState(false);
  const [promoError, setPromoError] = useState<string | null>(null);
  const [promoLoading, setPromoLoading] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const checkoutKeyRef = useRef<string | null>(null);
  const idempotencyKey = () =>
    checkoutKeyRef.current ??
    (checkoutKeyRef.current = `${Date.now()}-${Math.random().toString(36).slice(2)}-${items.length}`);

  const [fulfilment, setFulfilment] = useState<'delivery' | 'pickup'>('delivery');
  const [deliveryPricing, setDeliveryPricing] = useState({
    feeCents: EST_DELIVERY_FEE_CENTS,
    thresholdCents: FREE_DELIVERY_THRESHOLD_CENTS,
  });
  const [stores, setStores] = useState<ApiStore[]>([]);
  const [selectedStoreId, setSelectedStoreId] = useState<number | null>(null);
  const [savedAddresses, setSavedAddresses] = useState<ApiUserAddress[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<number | 'new'>('new');

  useEffect(() => {
    let cancelled = false;
    void fetchStores()
      .then((all) => {
        if (cancelled) return;
        const active = all.filter((x) => x.is_active);
        setStores(active);
        setSelectedStoreId((current) => current ?? active[0]?.id ?? null);
      })
      .catch(() => {
        if (!cancelled) setStores([]);
      });
    void fetchPricing()
      .then((pricing) => {
        if (cancelled) return;
        setDeliveryPricing({
          feeCents: pricing.delivery_fee_cents,
          thresholdCents: pricing.free_delivery_threshold_cents,
        });
      })
      .catch(() => {
        // Keep the build-time constants: a pricing hiccup must not block checkout.
      });
    void fetchAddresses()
      .then((list) => {
        if (cancelled) return;
        setSavedAddresses(list);
        const preferred = list.find((a) => a.is_default) ?? list[0];
        if (preferred) setSelectedAddressId((current) => (current === 'new' ? preferred.id : current));
      })
      .catch(() => {
        if (!cancelled) setSavedAddresses([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Store list for the whole basket: a store qualifies when it offers every
  // department the cart contains and can actually serve each line. Lines
  // without per-store stock data (catalogue still loading) don't constrain
  // the list — the server is the final word either way.
  const nxibaOnly = items.length > 0 && items.every((i) => isNxiba(i.productId));
  const requiredServices = useMemo(() => {
    const services = new Set<string>([nxibaOnly ? 'nxiba' : 'grocery']);
    for (const item of items) {
      const department = catalogue.find((p) => p.id === Number(item.productId))?.department;
      if (department && department !== 'sella') services.add(department);
    }
    return Array.from(services);
  }, [items, catalogue, nxibaOnly]);

  const eligibleStores = useMemo(
    () =>
      stores.filter((store) => {
        const offered = store.services?.length ? store.services : ['grocery'];
        if (!requiredServices.every((service) => offered.includes(service))) return false;
        return items.every((item) => {
          const productStores = catalogue.find((p) => p.id === Number(item.productId))?.stores;
          return (
            !productStores?.length ||
            productStores.some((s) => s.id === store.id && s.isAvailable)
          );
        });
      }),
    [stores, items, catalogue, requiredServices],
  );
  useEffect(() => {
    if (!eligibleStores.some((s) => s.id === selectedStoreId)) {
      setSelectedStoreId(eligibleStores[0]?.id ?? null);
    }
  }, [fulfilment, selectedStoreId, eligibleStores]);

  const isPickup = fulfilment === 'pickup';

  const pricingStoreId = isPickup ? selectedStoreId : fulfillmentStore?.id ?? null;
  const { data: products = [], isLoading: pricingLoading } = useAllProducts({ storeId: pricingStoreId ?? undefined });
  const priceOf = (id: string) => products.find((p) => p.id === Number(id))?.effectivePriceCents ?? 0;
  const subtotal = cartRules.subtotalCents(items, priceOf);
  const hasAgeRestricted = items.some(
    (i) => products.find((p) => p.id === Number(i.productId))?.ageRestricted === true,
  );
  const agePayload = hasAgeRestricted ? { age_confirmed: ageConfirmed } : {};
  const deliveryFeeCents = subtotal >= deliveryPricing.thresholdCents ? 0 : deliveryPricing.feeCents;
  const deliveryProgress = subtotal > 0 ? Math.min(subtotal / deliveryPricing.thresholdCents, 1) : 0;
  const discountCents = promo?.discountCents ?? 0;
  const total = Math.max(0, subtotal + (isPickup ? 0 : deliveryFeeCents) - discountCents);

  useEffect(() => {
    if (promo && promo.subtotalCents !== subtotal) setPromo(null);
  }, [promo, subtotal]);

  const applyPromotion = async () => {
    const code = promoInput.trim();
    if (!code) return;
    setPromoLoading(true);
    setPromoError(null);
    try {
      const quote = await validatePromotion({ code, subtotal_cents: subtotal });
      setPromo({ code: quote.code, discountCents: quote.discount_cents, subtotalCents: subtotal });
      setPromoInput('');
      haptic.success();
    } catch (e) {
      setPromo(null);
      const reason = e instanceof ApiError ? (e.payload as { error?: string } | null)?.error : null;
      setPromoError(reason ?? (e instanceof Error ? e.message : 'Could not apply that code.'));
      haptic.warning();
    } finally {
      setPromoLoading(false);
    }
  };

  const addressSuggestions: AddressSuggestion[] = showSuggestions ? searchAddressSuggestions(address, 5) : [];
  const selectedStore = eligibleStores.find((x) => x.id === selectedStoreId) ?? null;
  const usingSavedAddress = !isPickup && selectedAddressId !== 'new' && savedAddresses.some((a) => a.id === selectedAddressId);
  const activeSavedAddress = usingSavedAddress ? savedAddresses.find((a) => a.id === selectedAddressId) ?? null : null;
  const effectiveAddressForValidation = activeSavedAddress?.address ?? address;
  const pinForNewAddress = isPickup || usingSavedAddress
    ? null
    : selectedSuggestionCoords ?? resolveAddressCoordinates(address);
  const canSubmitBase = isPickup
    ? canSubmit({
        itemCount: items.length,
        subtotalCents: subtotal,
        address: '',
        pickup: true,
        authenticated: status === 'authenticated',
        storeSelected: true,
        submitting,
        validatingFulfillment: false,
        fulfillmentValid: selectedStoreId != null,
      })
    : canSubmit({
        itemCount: items.length,
        subtotalCents: subtotal,
        address: effectiveAddressForValidation,
        authenticated: status === 'authenticated',
        storeSelected: fulfillmentStore != null,
        submitting,
        validatingFulfillment,
        fulfillmentValid: fulfillmentStore != null && fulfillmentError == null,
      });
  const canSubmitOrder = pendingPaymentOrder != null
    ? status === 'authenticated' && !submitting
    : !catalogueLoading && canSubmitBase && (!hasAgeRestricted || ageConfirmed);

  useEffect(() => {
    if (items.length === 0 || fulfilment === 'pickup') {
      setFulfillmentError(null);
      setValidatingFulfillment(false);
      return;
    }
    if (debounceRef.current) clearTimeout(debounceRef.current);
    let cancelled = false;
    debounceRef.current = setTimeout(() => {
      const validate = async () => {
        setValidatingFulfillment(true);
        setFulfillmentError(null);
        try {
          let coords: { latitude: number; longitude: number } | undefined;
          if (usingSavedAddress) {
            const saved = savedAddresses.find((a) => a.id === selectedAddressId);
            if (saved) coords = { latitude: Number(saved.latitude), longitude: Number(saved.longitude) };
          } else if (selectedSuggestionCoords) {
            coords = selectedSuggestionCoords;
          }
          if (!coords) {
            const resolved = resolveAddressCoordinates(address);
            if (!resolved) {
              setFulfillmentStore(null);
              setFulfillmentError('Choose a Kokstad suggestion or use your current location.');
              return;
            }
            coords = resolved;
          }
          if (cancelled) return;
          const result = await validateFulfillment({
            items: items.map((i) => ({ product_id: Number(i.productId), quantity: i.quantity })),
            latitude: coords.latitude,
            longitude: coords.longitude,
          });
          if (!cancelled) {
            if (result.success && result.store) {
              setFulfillmentStore({
                id: result.store.id,
                name: result.store.name,
                address: result.store.address ?? '',
              });
            } else {
              setFulfillmentStore(null);
              setFulfillmentError(result.reason || 'Cannot fulfill order from any store');
            }
          }
        } catch (error) {
          if (!cancelled) {
            const payload = error instanceof ApiError ? error.payload : null;
            const reason =
              payload &&
              typeof payload === 'object' &&
              'reason' in payload &&
              typeof payload.reason === 'string'
                ? payload.reason.trim()
                : '';
            setFulfillmentStore(null);
            setFulfillmentError(reason || 'Could not validate fulfillment. Please try again.');
          }
        } finally {
          if (!cancelled) setValidatingFulfillment(false);
        }
      };
      void validate();
    }, VALIDATION_DEBOUNCE_MS);
    return () => {
      cancelled = true;
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [items, address, selectedSuggestionCoords, fulfilment, usingSavedAddress, savedAddresses, selectedAddressId]);

  const submit = async () => {
    if (submittingRef.current) return;
    if (!canSubmitOrder) {
      haptic.warning();
      setError('Please complete all fields and ensure fulfillment is valid before placing your order.');
      return;
    }
    if (status !== 'authenticated') {
      setError('Please sign in to place an order.');
      return;
    }
    if (!pendingPaymentOrder && !isPickup && (fulfillmentError || !fulfillmentStore)) {
      setError('Cannot place order: fulfillment validation failed. Please check your address.');
      return;
    }
    if (!pendingPaymentOrder && isPickup && selectedStoreId == null) {
      setError('Please choose a store to collect from.');
      return;
    }
    if (!pendingPaymentOrder && !isPickup && !usingSavedAddress && !pinForNewAddress) {
      setError('Choose a Kokstad suggestion or use your current location.');
      return;
    }
    submittingRef.current = true;
    setSubmitting(true);
    setError(null);
    try {
      // Snapshot the selected method so it cannot change underneath the request.
      const selectedPaymentMethod = paymentMethod;
      let res: ApiPlaceOrderResponse | null = null;
      if (pendingPaymentOrder) {
        // A payment retry belongs to the existing order.
        res = pendingPaymentOrder.response;
      } else if (isPickup) {
        res = await placeOrder({
          items: items.map((i) => ({ product_id: Number(i.productId), quantity: i.quantity })),
          fulfilment_method: 'pickup',
          store_id: selectedStoreId!,
          delivery_notes: notes.trim() || undefined,
          payment_method: selectedPaymentMethod,
          promotion_code: promo?.code,
          idempotency_key: idempotencyKey(),
          ...agePayload,
        });
      } else {
        const saved = savedAddresses.find((a) => a.id === selectedAddressId);
        if (saved) {
          res = await placeOrder({
            items: items.map((i) => ({ product_id: Number(i.productId), quantity: i.quantity })),
            fulfilment_method: 'delivery',
            delivery_address: saved.address,
            delivery_latitude: Number(saved.latitude),
            delivery_longitude: Number(saved.longitude),
            delivery_notes: notes.trim() || undefined,
            payment_method: selectedPaymentMethod,
            promotion_code: promo?.code,
            idempotency_key: idempotencyKey(),
            ...agePayload,
          });
        } else {
          res = await placeOrder({
            items: items.map((i) => ({ product_id: Number(i.productId), quantity: i.quantity })),
            fulfilment_method: 'delivery',
            delivery_address: address.trim(),
            delivery_latitude: pinForNewAddress!.latitude,
            delivery_longitude: pinForNewAddress!.longitude,
            delivery_notes: notes.trim() || undefined,
            payment_method: selectedPaymentMethod,
            promotion_code: promo?.code,
            idempotency_key: idempotencyKey(),
            ...agePayload,
          });
        }
      }
      // Every later retry, refund, and receipt uses the order's stored method.
      const storedPaymentMethod: PaymentMethod = pendingPaymentOrder
        ? isOnlinePaymentMethod(res.data.payment_method)
          ? res.data.payment_method
          : pendingPaymentOrder.paymentMethod
        : isOnlinePaymentMethod(res.data.payment_method)
          ? res.data.payment_method
          : selectedPaymentMethod;

      if (storedPaymentMethod !== 'cash_on_delivery') {
        setPendingPaymentOrder({ response: res, paymentMethod: storedPaymentMethod });
        paymentKeyRef.current ??= `mobile-pay-${res.data.id}-${Date.now()}`;
        const intent = await createCheckoutPaymentIntent(res.data.id, paymentKeyRef.current);
        const confirmation = await confirmCheckoutPayment(intent.data.provider_intent_id, intent.data.client_secret);
        if (confirmation.data.status !== 'succeeded') {
          if (confirmation.data.status === 'refunded') {
            paymentKeyRef.current = null;
            checkoutKeyRef.current = null;
            setPendingPaymentOrder(null);
            setError(`${refundedPaymentMessage(storedPaymentMethod)} Your cart is ready to try again.`);
            void queryClient.invalidateQueries({ queryKey: queryKeys.orders });
            return;
          }
          paymentKeyRef.current = null;
          setError(confirmation.data.last_error ?? 'Payment could not be completed. Please retry.');
          return;
        }
        if (confirmation.dispatch) res.dispatch = { ...res.dispatch, ...confirmation.dispatch };
      }
      setPendingPaymentOrder(null);
      paymentKeyRef.current = null;
      checkoutKeyRef.current = null;
      const shouldClear = res.dispatch?.status !== 'cancelled';
      if (shouldClear) {
        if (items.length === allItems.length) clearCart();
        else items.forEach((item) => removeCartItem(item.productId, item.storeProductId));
        void syncCart([]).catch(() => {});
      } else {
        toast.show('This order was cancelled. Your cart is kept so you can try again.');
      }
      void queryClient.invalidateQueries({ queryKey: queryKeys.orders });
      haptic.success();
      trackCheckout(subtotal);
      navigation.replace('OrderPlaced', { orderId: res.data.id, dispatch: res.dispatch });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not place the order.');
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  const useCurrentLocation = async () => {
    setLocating(true);
    setError(null);
    try {
      const fix = await getDeliveryCoords();
      const resolved = reverseResolveAddress(fix.latitude, fix.longitude);
      setAddress(resolved.address);
      setSelectedSuggestionCoords({ latitude: resolved.latitude, longitude: resolved.longitude });
      setUsedFallbackLocation(fix.usedFallback);
      setShowSuggestions(false);
    } catch {
      setError('Could not get your location. Choose a Kokstad suggestion instead.');
    } finally {
      setLocating(false);
    }
  };

  if (items.length === 0) {
    return (
      <View style={{ flex: 1, backgroundColor: theme.colors.background.primary, paddingTop: sheetTopInset }}>
        <FadeSlideIn delay={60} distance={12}>
          <Text style={{ paddingHorizontal: semanticSpacing.screenPadding, fontSize: 28, fontWeight: '800', letterSpacing: -0.5, color: theme.colors.text.primary }}>
            {copy.checkout.title}
          </Text>
        </FadeSlideIn>
        <EmptyState icon={Store} title="Nothing to check out" caption="Your cart is empty." />
      </View>
    );
  }

  const validationState = validatingFulfillment
    ? 'validating'
    : fulfillmentError != null
      ? 'error'
      : fulfillmentStore != null && fulfillmentError == null
        ? 'success'
        : 'idle';

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: theme.colors.background.primary }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ paddingBottom: 160 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <FadeSlideIn delay={60} distance={12}>
          <View style={{ paddingTop: sheetTopInset, paddingHorizontal: semanticSpacing.screenPadding, paddingBottom: 12 }}>
            <Text style={{ fontSize: 28, fontWeight: '800', letterSpacing: -0.5, color: theme.colors.text.primary }}>
              {copy.checkout.title}
            </Text>
          </View>
        </FadeSlideIn>

        <FulfillmentSelector
          fulfilment={fulfilment}
          onFulfilmentChange={setFulfilment}
          selectedStoreId={selectedStoreId}
          onStoreSelect={setSelectedStoreId}
          stores={stores}
          eligibleStores={eligibleStores}
          isPickup={isPickup}
          validationState={validationState}
          fulfillmentStore={fulfillmentStore}
          fulfillmentError={fulfillmentError}
        />

        <AddressPicker
          isPickup={isPickup}
          usingSavedAddress={usingSavedAddress}
          selectedAddressId={selectedAddressId}
          savedAddresses={savedAddresses}
          address={address}
          locating={locating}
          onAddressChange={(value) => { setAddress(value); setSelectedSuggestionCoords(null) }}
          onAddressFocus={() => setShowSuggestions(true)}
          onSelectSavedAddress={setSelectedAddressId}
          onSelectNewAddress={() => { setSelectedAddressId('new'); setSelectedSuggestionCoords(null) }}
          onUseCurrentLocation={useCurrentLocation}
          onSelectSuggestion={(suggestion) => {
            haptic.selection();
            setAddress(suggestion.address);
            setSelectedSuggestionCoords({ latitude: suggestion.latitude, longitude: suggestion.longitude });
            setUsedFallbackLocation(false);
            setShowSuggestions(false);
          }}
          addressSuggestions={addressSuggestions}
        />

        <FadeSlideIn delay={200} distance={8}>
          <View style={{ gap: 8 }}>
            <Text
              style={{
                fontWeight: '600',
                color: theme.colors.text.primary,
                fontSize: 11,
                letterSpacing: 0.5,
                textTransform: 'uppercase',
              }}
            >
              {copy.checkout.deliveryNotes}
            </Text>
            <TextInput
              value={notes}
              onChangeText={setNotes}
              placeholder={copy.checkout.deliveryNotesPlaceholder}
              placeholderTextColor={theme.colors.text.tertiary}
              multiline
              style={{
                backgroundColor: theme.colors.surface.primary,
                borderRadius: 12,
                paddingHorizontal: 14,
                paddingVertical: 12,
                color: theme.colors.text.primary,
                fontSize: 13,
                minHeight: 56,
                borderWidth: 1,
                borderColor: theme.colors.border.subtle,
                textAlignVertical: 'top',
              }}
            />
            {usedFallbackLocation ? (
              <Text style={{ color: theme.colors.text.tertiary, fontSize: 10, lineHeight: 13 }}>
                {copy.checkout.locationFallback}
              </Text>
            ) : null}
          </View>
        </FadeSlideIn>

        <PaymentMethodToggle
          paymentMethod={pendingPaymentOrder?.paymentMethod ?? paymentMethod}
          methodsLocked={submitting || pendingPaymentOrder != null}
          onPaymentMethodChange={(method) => {
            if (submitting || pendingPaymentOrder != null) return;
            setPaymentMethod(method);
          }}
        />

        <AgeConfirmation
          hasAgeRestricted={hasAgeRestricted}
          ageConfirmed={ageConfirmed}
          onAgeConfirmChange={() => setAgeConfirmed((v) => !v)}
        />

        <OrderSummary
          isPickup={isPickup}
          pricingLoading={pricingLoading}
          itemCount={items.length}
          subtotal={subtotal}
          deliveryFeeCents={deliveryFeeCents}
          deliveryProgress={deliveryProgress}
          deliveryPricing={deliveryPricing}
          total={total}
          promo={promo}
          promoInput={promoInput}
          promoLoading={promoLoading}
          promoError={promoError}
          onPromoChange={setPromoInput}
          onApplyPromo={applyPromotion}
          onRemovePromo={() => setPromo(null)}
        />

        {status !== 'authenticated' && (
          <FadeSlideIn delay={280} distance={8}>
            <View
              style={{
                backgroundColor: theme.colors.surface.primary,
                borderRadius: semanticRadius.card,
                padding: 14,
                gap: 10,
                alignItems: 'center',
                borderWidth: 1,
                borderColor: theme.colors.border.subtle,
              }}
            >
              <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: theme.colors.surface.elevated, alignItems: 'center', justifyContent: 'center' }}>
                <Lock size={16} color={theme.colors.text.secondary} />
              </View>
              <Text style={{ color: theme.colors.text.secondary, fontSize: 12, textAlign: 'center', lineHeight: 16 }}>
                {copy.checkout.signInPrompt}
              </Text>
              <TactilePressable
                onPress={() => navigation.navigate('Auth', { intent: 'checkout' } as any)}
                haptic="commit"
                style={{ backgroundColor: theme.colors.text.primary, borderRadius: 999, alignSelf: 'stretch', paddingVertical: 12, alignItems: 'center' }}
              >
                <Text style={{ color: theme.colors.text.inverse, fontWeight: '700', fontSize: 12, letterSpacing: 0.3, textTransform: 'uppercase' }}>
                  {copy.checkout.signInToContinue}
                </Text>
              </TactilePressable>
            </View>
          </FadeSlideIn>
        )}

        {error != null && (
          <FadeSlideIn delay={0} distance={6}>
            <View
              style={{
                backgroundColor: '#FEF2F2',
                borderRadius: 10,
                padding: 12,
                borderWidth: 1,
                borderColor: '#FECACA',
                flexDirection: 'row',
                alignItems: 'center',
                gap: 10,
              }}
            >
              <SpargsLogo variant="monogram-mark" size={24} state="error" decorative />
              <Text style={{ color: '#DC2626', fontSize: 12, lineHeight: 16, flex: 1 }}>
                {error}
              </Text>
            </View>
          </FadeSlideIn>
        )}

        <SubmitBar
          canSubmitOrder={canSubmitOrder}
          submitting={submitting}
          pendingCardOrder={pendingPaymentOrder != null}
          pricingLoading={pricingLoading}
          subtotal={subtotal}
          total={total}
          onSubmit={submit}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
