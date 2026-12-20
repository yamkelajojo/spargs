import { useEffect, useState, useRef, useMemo } from 'react';
import { View, Text, TextInput, ScrollView, KeyboardAvoidingView, Platform, Linking } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Store, Lock, CheckCircle2, AlertCircle, MapPin, ShoppingBag, Check } from '../../components/shared/AppIcons';
import { SpargsLogo } from '../../components/brand/SpargsLogo';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTheme } from '../../theme';
import { brand } from '../../theme/colors';
import { textStyle, fontWeight } from '../../theme/typography';
import { semanticSpacing, semanticRadius } from '../../theme/spacing';
import { useCart } from '../cart/store';
import { cartRules } from '../cart/model';
import { useAllProducts } from '../catalog/hooks';
import { useSession } from '../../stores/session';
import { placeOrder, validateFulfillment, validatePromotion, fetchStores, fetchAddresses, fetchPricing, syncCart, createCheckoutPaymentIntent, confirmCheckoutPayment } from '../../lib/apiClient';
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
import { TactilePressable } from '../../components/shared/TactilePressable';
import { SpargsLoadingIndicator } from '../../components/brand/SpargsLoadingIndicator';
import { EmptyState } from '../../components/shared/EmptyState';
import { FadeSlideIn } from '../../components/shared/FadeSlideIn';
import { CrashCascadeIn } from '../../components/shared/CrashCascadeIn';
import { haptic } from '../../lib/haptics';
import { copy, formatString } from '../../lib/strings';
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

type PaymentMethod = 'cash_on_delivery' | 'card';

interface FulfillmentStoreInfo {
  id: number;
  name: string;
  slug: string;
  latitude: number;
  longitude: number;
  delivery_radius_km: number;
}

export function CheckoutScreen() {
  const theme = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const allItems = useCart((s) => s.items);
  const removeCartItem = useCart((s) => s.remove);
  const { data: catalogue = [], isLoading: catalogueLoading } = useAllProducts({});
  const [selectedGroup, setSelectedGroup] = useState<'main' | 'nxiba'>('main');
  const isNxiba = (id: string) => catalogue.find(p => p.id === Number(id))?.department === 'nxiba';
  const hasNxiba = allItems.some(i => isNxiba(i.productId));
  const hasMain = allItems.some(i => !isNxiba(i.productId));
  const group = hasNxiba && !hasMain ? 'nxiba' : !hasNxiba ? 'main' : selectedGroup;
  const items = useMemo(() => allItems.filter(i =>
    (catalogue.find(p => p.id === Number(i.productId))?.department === 'nxiba') === (group === 'nxiba')
  ), [allItems, catalogue, group]);
  const clearCart = useCart((s) => s.clear);
  const status = useSession((s) => s.status);
  const toast = useToast();
  const topInset = useTopSafeArea(semanticSpacing.sm);
  const insets = useSafeAreaInsets();
  // Checkout opens as a modal. On iOS that is a page sheet which already starts
  // below the status bar, so adding the full safe-area inset would leave a big
  // empty band at the top; Android modals are full-screen and do need it.
  const sheetTopInset = Platform.OS === 'ios' ? semanticSpacing.sm : topInset;

  const [address, setAddress] = useState('');
  const [selectedSuggestionCoords, setSelectedSuggestionCoords] = useState<{ latitude: number; longitude: number } | null>(null);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [locating, setLocating] = useState(false);
  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash_on_delivery');
  const [pendingCardOrder, setPendingCardOrder] = useState<ApiPlaceOrderResponse | null>(null);
  const paymentKeyRef = useRef<string | null>(null);
  const [usedFallbackLocation, setUsedFallbackLocation] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fulfillmentStore, setFulfillmentStore] = useState<FulfillmentStoreInfo | null>(null);
  const [fulfillmentError, setFulfillmentError] = useState<string | null>(null);
  const [validatingFulfillment, setValidatingFulfillment] = useState(false);
  const [promoInput, setPromoInput] = useState('');
  const [promo, setPromo] = useState<{ code: string; discountCents: number; subtotalCents: number } | null>(null);
  const [ageConfirmed, setAgeConfirmed] = useState(false);
  const [promoError, setPromoError] = useState<string | null>(null);
  const [promoLoading, setPromoLoading] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // One key per checkout attempt: a timeout retry or double tap must replay
  // the order the API already created instead of placing a duplicate.
  const checkoutKeyRef = useRef<string | null>(null);
  const idempotencyKey = () =>
    checkoutKeyRef.current ??
    (checkoutKeyRef.current = `${Date.now()}-${Math.random().toString(36).slice(2)}-${items.length}`);

  const [fulfilment, setFulfilment] = useState<'delivery' | 'pickup'>('delivery');
  // Server-owned delivery pricing; the constants stand in until it arrives.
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
        // The backend is the only source of fulfilment stores: a bundled
        // fallback catalog would hand out IDs the API cannot resolve.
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

  useEffect(() => {
    if (group === 'nxiba') setFulfilment('pickup');
    else setFulfilment('delivery');
  }, [group]);

  const eligibleStores = group === 'nxiba' ? stores.filter(store =>
    store.services?.includes('nxiba') && items.every(item =>
      catalogue.find(p => p.id === Number(item.productId))?.stores.some(s =>
        s.id === store.id && s.isAvailable && s.stockQuantity >= item.quantity
      )
    )
  ) : stores;
  useEffect(() => {
    if (group === 'nxiba' && !eligibleStores.some(s => s.id === selectedStoreId)) {
      setSelectedStoreId(eligibleStores[0]?.id ?? null);
    }
  }, [group, fulfilment, selectedStoreId, eligibleStores]);

  const isPickup = fulfilment === 'pickup' || group === 'nxiba';

  // Price the cart in the context of the store that will actually fulfil it:
  // store-owned specials only apply at their own store, so pricing without a
  // store could advertise a deal the placed order will not get.
  const pricingStoreId = isPickup ? selectedStoreId : fulfillmentStore?.id ?? null;
  const { data: products = [], isLoading: pricingLoading } = useAllProducts({ storeId: pricingStoreId ?? undefined });
  const priceOf = (id: string) => products.find((p) => p.id === Number(id))?.effectivePriceCents ?? 0;
  const subtotal = cartRules.subtotalCents(items, priceOf);
  // Sella alcohol is 18+: checkout must confirm age, and the API re-checks.
  const hasAgeRestricted = items.some(
    (i) => products.find((p) => p.id === Number(i.productId))?.ageRestricted === true,
  );
  const agePayload = hasAgeRestricted ? { age_confirmed: ageConfirmed } : {};
  const deliveryFeeCents = subtotal >= deliveryPricing.thresholdCents ? 0 : deliveryPricing.feeCents;
  const deliveryProgress = subtotal > 0 ? Math.min(subtotal / deliveryPricing.thresholdCents, 1) : 0;
  const discountCents = promo?.discountCents ?? 0;
  const total = Math.max(0, subtotal + (isPickup ? 0 : deliveryFeeCents) - discountCents);

  // A quote is only valid for the subtotal it was computed against; editing the
  // cart invalidates it rather than showing a discount the order will not get.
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
  const canSubmitOrder = pendingCardOrder != null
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
                slug: result.store.slug,
                latitude: result.store.latitude,
                longitude: result.store.longitude,
                delivery_radius_km: result.store.delivery_radius_km,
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
  }, [items, address, selectedSuggestionCoords, fulfilment, usingSavedAddress, savedAddresses, selectedAddressId ]);

  const submit = async () => {
    if (!canSubmitOrder) {
      haptic.warning();
      setError('Please complete all fields and ensure fulfillment is valid before placing your order.');
      return;
    }
    if (status !== 'authenticated') {
      setError('Please sign in to place an order.');
      return;
    }
    if (!pendingCardOrder && !isPickup && (fulfillmentError || !fulfillmentStore)) {
      setError('Cannot place order: fulfillment validation failed. Please check your address.');
      return;
    }
    if (!pendingCardOrder && isPickup && selectedStoreId == null) {
      setError('Please choose a store to collect from.');
      return;
    }
    if (!pendingCardOrder && !isPickup && !usingSavedAddress && !pinForNewAddress) {
      setError('Choose a Kokstad suggestion or use your current location.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      let res = pendingCardOrder;
      if (res) {
        // A payment retry belongs to the existing order.
      } else if (isPickup) {
        res = await placeOrder({
          items: items.map((i) => ({ product_id: Number(i.productId), quantity: i.quantity })),
          fulfilment_method: 'pickup',
          ...(group === 'nxiba' ? { service: 'nxiba' as const } : {}),
          store_id: selectedStoreId!,
          delivery_notes: notes.trim() || undefined,
          payment_method: paymentMethod,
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
            payment_method: paymentMethod,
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
            payment_method: paymentMethod,
            promotion_code: promo?.code,
            idempotency_key: idempotencyKey(),
            ...agePayload,
          });
        }
      }
      if (paymentMethod === 'card') {
        setPendingCardOrder(res);
        paymentKeyRef.current ??= `mobile-pay-${res.data.id}-${Date.now()}`;
        const intent = await createCheckoutPaymentIntent(res.data.id, paymentKeyRef.current);
        const confirmation = await confirmCheckoutPayment(intent.data.provider_intent_id, intent.data.client_secret);
        if (confirmation.data.status !== 'succeeded') {
          paymentKeyRef.current = null;
          setError(confirmation.data.last_error ?? 'Card payment could not be completed. Please retry.');
          return;
        }
      }
      setPendingCardOrder(null);
      paymentKeyRef.current = null;
      checkoutKeyRef.current = null;
      const shouldClear = res.dispatch?.status !== 'retrying' && res.dispatch?.status !== 'cancelled';
      if (shouldClear) {
        if (items.length === allItems.length) clearCart();
        else items.forEach(item => removeCartItem(item.productId, item.storeProductId));
        // Also clear the server-side cart so items don't reappear on next login/sync.
        // The server sums quantities on cart sync, so without this the same items
        // would be restored (and doubled) every time the user logs in.
        void syncCart([]).catch(() => {});
      } else {
        toast.show('No riders available right now — your cart is kept so you can retry.');
      }
      void queryClient.invalidateQueries({ queryKey: queryKeys.orders });
      haptic.success();
      trackCheckout(subtotal);
      navigation.replace('OrderPlaced', { orderId: res.data.id, dispatch: res.dispatch });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not place the order.');
    } finally {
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

  const row = (label: string, value: string, strong = false) => (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
      <Text style={{ color: theme.colors.text.secondary, fontSize: 13 }}>{label}</Text>
      <Text style={{ fontWeight: strong ? fontWeight.bold : fontWeight.semibold, color: theme.colors.text.primary, fontSize: strong ? 15 : 13, letterSpacing: strong ? -0.2 : 0 }}>{value}</Text>
    </View>
  );

  if (items.length === 0) {
    return (
      <View style={{ flex: 1, backgroundColor: theme.colors.background.primary, paddingTop: sheetTopInset }}>
        <FadeSlideIn delay={60} distance={12}>
          <Text style={{ paddingHorizontal: semanticSpacing.screenPadding, fontSize: 28, fontWeight: '800', letterSpacing: -0.5, color: theme.colors.text.primary }}>{copy.checkout.title}</Text>
        </FadeSlideIn>
        <EmptyState icon={Store} title="Nothing to check out" caption="Your cart is empty." />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: theme.colors.background.primary }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ paddingBottom: 160 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <FadeSlideIn delay={60} distance={12}>
          <View style={{ paddingTop: sheetTopInset, paddingHorizontal: semanticSpacing.screenPadding, paddingBottom: 12 }}>
            <Text style={{ fontSize: 28, fontWeight: '800', letterSpacing: -0.5, color: theme.colors.text.primary }}>{copy.checkout.title}</Text>
          </View>
        </FadeSlideIn>

        <View style={{ paddingHorizontal: semanticSpacing.screenPadding, gap: 14 }}>
          {hasMain && hasNxiba && (
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {(['main', 'nxiba'] as const).map(g => (
                <TactilePressable key={g} disabled={pendingCardOrder != null} onPress={() => setSelectedGroup(g)}
                  accessibilityRole="radio" accessibilityState={{ checked: group === g }} haptic="selection"
                  style={{ padding: 10, borderRadius: 12, backgroundColor: group === g ? theme.colors.surface.elevated : theme.colors.surface.primary }}>
                  <Text style={{ color: theme.colors.text.primary }}>{g === 'main' ? 'Spargs basket' : 'Nxiba basket'}</Text>
                </TactilePressable>
              ))}
            </View>
          )}
          {group === 'nxiba' && <Text style={{ color: theme.colors.text.secondary }}>Nxiba orders are collected from a store with all your selected items.</Text>}
          <FadeSlideIn delay={100} distance={10}>
            <View style={{ flexDirection: 'row', backgroundColor: theme.colors.surface.elevated, borderRadius: 999, padding: 3, gap: 3, borderWidth: 1, borderColor: theme.colors.border.subtle }}>
              {(group === 'nxiba' ? [
                { key: 'pickup', label: 'Pickup', icon: ShoppingBag },
              ] as const : [
                { key: 'delivery', label: 'Deliver', icon: MapPin },
                { key: 'pickup', label: 'Pickup', icon: ShoppingBag },
              ] as const).map((opt) => {
                const active = fulfilment === opt.key;
                const Icon = opt.icon;
                return (
                  <TactilePressable
                    key={opt.key}
                    onPress={() => {
                      haptic.selection();
                      setFulfilment(opt.key);
                    }}
                    style={{
                      flex: 1,
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 6,
                      paddingVertical: 10,
                      borderRadius: 999,
                      backgroundColor: active ? theme.colors.surface.primary : 'transparent',
                      borderWidth: 1,
                      borderColor: active ? theme.colors.border.subtle : 'transparent',
                      shadowColor: active ? '#000' : 'transparent',
                      shadowOffset: { width: 0, height: 1 },
                      shadowOpacity: active ? 0.06 : 0,
                      shadowRadius: 3,
                    }}
                  >
                    <Icon size={14} color={active ? theme.colors.accent.foreground : theme.colors.text.secondary} strokeWidth={active ? 2.2 : 1.8} />
                    <Text style={{ fontWeight: active ? fontWeight.bold : fontWeight.semibold, fontSize: 12, letterSpacing: 0.2, color: active ? theme.colors.text.primary : theme.colors.text.secondary }}>{opt.label}</Text>
                  </TactilePressable>
                );
              })}
            </View>
          </FadeSlideIn>

          {isPickup && (
            <FadeSlideIn delay={140} distance={10}>
              <View style={{ backgroundColor: theme.colors.surface.primary, borderRadius: semanticRadius.card, padding: 14, gap: 10, borderWidth: 1, borderColor: theme.colors.border.subtle, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.04, shadowRadius: 8, elevation: 1 }}>
                <Text style={{ fontWeight: fontWeight.bold, color: theme.colors.text.primary, letterSpacing: -0.2, fontSize: 13 }}>Collect from</Text>
                {eligibleStores.length === 0 ? (
                  <Text style={{ color: theme.colors.text.secondary, fontSize: 12, lineHeight: 16 }}>No stores are available for this collection right now.</Text>
                ) : (
                  eligibleStores.map((storeOpt, idx) => {
                    const active = storeOpt.id === selectedStoreId;
                    return (
                      <CrashCascadeIn key={storeOpt.id} index={idx}>
                        <TactilePressable
                          onPress={() => {
                            haptic.selection();
                            setSelectedStoreId(storeOpt.id);
                          }}
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            gap: 10,
                            padding: 12,
                            borderRadius: 12,
                            borderWidth: 1,
                            borderColor: active ? theme.colors.accent.primary : theme.colors.border.subtle,
                            backgroundColor: active ? theme.colors.accent.soft : theme.colors.surface.primary,
                          }}
                        >
                          {active ? <CheckCircle2 size={16} color={theme.colors.accent.foreground} strokeWidth={2.2} /> : <Store size={16} color={theme.colors.text.secondary} />}
                          <View style={{ flex: 1 }}>
                            <Text style={{ fontWeight: fontWeight.semibold, color: theme.colors.text.primary, fontSize: 13, letterSpacing: -0.1 }}>{storeOpt.name}</Text>
                            <Text style={{ color: theme.colors.text.secondary, fontSize: 11, marginTop: 2 }}>{storeOpt.address}</Text>
                          </View>
                        </TactilePressable>
                      </CrashCascadeIn>
                    );
                  })
                )}
                <Text style={{ color: theme.colors.text.tertiary, fontSize: 10, lineHeight: 13 }}>We&apos;ll pack your order ready for collection — no delivery fee.</Text>
              </View>
            </FadeSlideIn>
          )}

          {validatingFulfillment && (
            <FadeSlideIn delay={160} distance={8}>
              <View style={{ backgroundColor: theme.colors.surface.primary, borderRadius: semanticRadius.card, padding: 14, gap: 6, borderWidth: 1, borderColor: theme.colors.border.subtle }}>
                <Text style={{ fontWeight: fontWeight.bold, color: theme.colors.text.primary, fontSize: 13 }}>Finding best store...</Text>
                <Text style={{ color: theme.colors.text.secondary, fontSize: 12 }}>Checking which store can fulfill your order</Text>
              </View>
            </FadeSlideIn>
          )}

          {fulfillmentError && (
            <FadeSlideIn delay={160} distance={8}>
              <View style={{ backgroundColor: '#FEF2F2', borderRadius: semanticRadius.card, padding: 14, gap: 8, borderWidth: 1, borderColor: '#FECACA' }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <AlertCircle size={16} color="#DC2626" />
                  <Text style={{ color: '#DC2626', fontWeight: '600', fontSize: 12 }}>Cannot fulfill order</Text>
                </View>
                <Text style={{ color: '#991B1B', fontSize: 12, lineHeight: 16 }}>{fulfillmentError}</Text>
              </View>
            </FadeSlideIn>
          )}

          {fulfillmentStore && !fulfillmentError && (
            <FadeSlideIn delay={160} distance={8}>
              <View style={{ backgroundColor: theme.colors.surface.primary, borderRadius: semanticRadius.card, padding: 14, gap: 8, borderWidth: 1, borderColor: theme.colors.border.subtle, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.03, shadowRadius: 4 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: theme.colors.accent.soft, alignItems: 'center', justifyContent: 'center' }}>
                    <MapPin size={12} color={theme.colors.accent.foreground} strokeWidth={2.2} />
                  </View>
                  <Text style={{ color: theme.colors.text.secondary, fontSize: 12, flex: 1, lineHeight: 16 }}>
                    Fulfilled from <Text style={{ fontWeight: '700', color: theme.colors.text.primary }}>{fulfillmentStore.name}</Text>
                  </Text>
                </View>
              </View>
            </FadeSlideIn>
          )}

          {!isPickup && savedAddresses.length > 0 && (
            <FadeSlideIn delay={180} distance={10}>
              <View style={{ backgroundColor: theme.colors.surface.primary, borderRadius: semanticRadius.card, padding: 14, gap: 10, borderWidth: 1, borderColor: theme.colors.border.subtle }}>
                <Text style={{ fontWeight: fontWeight.bold, color: theme.colors.text.primary, fontSize: 13, letterSpacing: -0.2 }}>Deliver to</Text>
                {savedAddresses.map((savedOpt, idx) => {
                  const active = selectedAddressId === savedOpt.id;
                  return (
                    <CrashCascadeIn key={savedOpt.id} index={idx}>
                      <TactilePressable
                        onPress={() => {
                          haptic.selection();
                          setSelectedAddressId(savedOpt.id);
                        }}
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          gap: 10,
                          padding: 12,
                          borderRadius: 12,
                          borderWidth: 1,
                          borderColor: active ? theme.colors.accent.primary : theme.colors.border.subtle,
                          backgroundColor: active ? theme.colors.accent.soft : 'transparent',
                        }}
                      >
                        {active ? <CheckCircle2 size={16} color={theme.colors.accent.foreground} /> : <MapPin size={16} color={theme.colors.text.secondary} />}
                        <View style={{ flex: 1 }}>
                          <Text style={{ fontWeight: '600', color: theme.colors.text.primary, fontSize: 12 }}>{savedOpt.label}{savedOpt.is_default ? ' · Default' : ''}</Text>
                          <Text numberOfLines={1} style={{ color: theme.colors.text.secondary, fontSize: 11, marginTop: 2 }}>{savedOpt.address}</Text>
                        </View>
                      </TactilePressable>
                    </CrashCascadeIn>
                  );
                })}
                <TactilePressable
                  onPress={() => {
                    haptic.selection();
                    setSelectedAddressId('new');
                  }}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 10,
                    padding: 12,
                    borderRadius: 12,
                    borderWidth: 1,
                    borderColor: selectedAddressId === 'new' ? theme.colors.accent.primary : theme.colors.border.subtle,
                  }}
                >
                  <MapPin size={16} color={selectedAddressId === 'new' ? theme.colors.accent.foreground : theme.colors.text.secondary} />
                  <Text style={{ fontWeight: '600', color: theme.colors.text.primary, fontSize: 12 }}>Enter a new address</Text>
                </TactilePressable>
              </View>
            </FadeSlideIn>
          )}

          <FadeSlideIn delay={200} distance={8} style={{ display: isPickup || usingSavedAddress ? 'none' : 'flex' } as any}>
            <View style={{ gap: 8 }}>
              <Text style={{ fontWeight: '600', color: theme.colors.text.primary, fontSize: 11, letterSpacing: 0.5, textTransform: 'uppercase' }}>{copy.checkout.deliveryAddress}</Text>
              <TextInput
                value={address}
                onChangeText={(val) => {
                  setAddress(val);
                  setSelectedSuggestionCoords(null);
                  setShowSuggestions(true);
                }}
                onFocus={() => setShowSuggestions(true)}
                placeholder={copy.checkout.deliveryAddressPlaceholder}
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
              <TactilePressable
                onPress={() => void useCurrentLocation()}
                disabled={locating}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 6,
                  alignSelf: 'flex-start',
                  paddingVertical: 6,
                  opacity: locating ? 0.6 : 1,
                }}
              >
                <MapPin size={14} color={theme.colors.accent.foreground} />
                <Text style={{ color: theme.colors.accent.foreground, fontWeight: '600', fontSize: 11 }}>
                  {locating ? 'Locating…' : 'Use my current location'}
                </Text>
              </TactilePressable>
              {showSuggestions && addressSuggestions.length > 0 && (
                <View
                  style={{
                    backgroundColor: theme.colors.surface.primary,
                    borderRadius: 12,
                    borderWidth: 1,
                    borderColor: theme.colors.border.subtle,
                    overflow: 'hidden',
                  }}
                >
                  <Text
                    style={{
                      paddingHorizontal: 12,
                      paddingTop: 8,
                      paddingBottom: 4,
                      fontSize: 10,
                      fontWeight: '700',
                      color: theme.colors.text.tertiary,
                      letterSpacing: 0.4,
                      textTransform: 'uppercase',
                    }}
                  >
                    Suggested Delivery Addresses
                  </Text>
                  {addressSuggestions.map((suggestion) => (
                    <TactilePressable
                      key={suggestion.id}
                      onPress={() => {
                        haptic.selection();
                        setAddress(suggestion.address);
                        setSelectedSuggestionCoords({
                          latitude: suggestion.latitude,
                          longitude: suggestion.longitude,
                        });
                        setUsedFallbackLocation(false);
                        setShowSuggestions(false);
                      }}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 8,
                        paddingHorizontal: 12,
                        paddingVertical: 10,
                        borderTopWidth: 1,
                        borderTopColor: theme.colors.border.subtle,
                      }}
                    >
                      <MapPin size={14} color={theme.colors.accent.foreground} />
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 12, fontWeight: '600', color: theme.colors.text.primary }}>
                          {suggestion.label}
                        </Text>
                        <Text style={{ fontSize: 11, color: theme.colors.text.secondary }} numberOfLines={1}>
                          {suggestion.address}
                        </Text>
                      </View>
                    </TactilePressable>
                  ))}
                  <Text
                    style={{
                      paddingHorizontal: 12,
                      paddingVertical: 8,
                      fontSize: 10,
                      color: theme.colors.text.tertiary,
                    }}
                  >
                    Map data <Text accessibilityRole="link" onPress={() => Linking.openURL('https://www.openstreetmap.org/copyright')} style={{ textDecorationLine: 'underline' }}>© OpenStreetMap contributors</Text>, ODbL 1.0
                  </Text>
                </View>
              )}
            </View>
          </FadeSlideIn>

          <FadeSlideIn delay={220} distance={8}>
            <View style={{ gap: 8 }}>
              <Text style={{ fontWeight: '600', color: theme.colors.text.primary, fontSize: 11, letterSpacing: 0.5, textTransform: 'uppercase' }}>{copy.checkout.deliveryNotes}</Text>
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
              {usedFallbackLocation ? <Text style={{ color: theme.colors.text.tertiary, fontSize: 10, lineHeight: 13 }}>{copy.checkout.locationFallback}</Text> : null}
            </View>
          </FadeSlideIn>

          <FadeSlideIn delay={240} distance={8}>
            <View style={{ gap: 8 }}>
              <Text style={{ fontWeight: '600', color: theme.colors.text.primary, fontSize: 11, letterSpacing: 0.5, textTransform: 'uppercase' }}>{copy.checkout.paymentMethod}</Text>
              {(['cash_on_delivery', 'card'] as const).map((method) => (
                <TactilePressable key={method} haptic="selection" accessibilityRole="radio"
                  accessibilityState={{ checked: paymentMethod === method, disabled: pendingCardOrder != null }}
                  disabled={pendingCardOrder != null} onPress={() => setPaymentMethod(method)}
                  style={{ backgroundColor: theme.colors.surface.primary, borderRadius: 12, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderColor: paymentMethod === method ? theme.colors.accent.primary : theme.colors.border.subtle }}>
                  {paymentMethod === method ? <CheckCircle2 size={18} color={theme.colors.accent.foreground} strokeWidth={2.2} /> : null}
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={{ fontWeight: '600', color: theme.colors.text.primary, fontSize: 13 }}>{method === 'card' ? 'Card (simulated)' : copy.checkout.cashOnDelivery}</Text>
                    <Text style={{ color: theme.colors.text.secondary, fontSize: 11 }}>{method === 'card' ? 'Test payment only. No card details or charges.' : copy.checkout.cashOnDeliveryNote}</Text>
                  </View>
                </TactilePressable>
              ))}
            </View>
          </FadeSlideIn>

          {hasAgeRestricted && (
            <FadeSlideIn delay={250} distance={8}>
              <TactilePressable
                haptic="selection"
                accessibilityRole="checkbox"
                accessibilityState={{ checked: ageConfirmed }}
                accessibilityLabel="Confirm you are 18 or older"
                onPress={() => setAgeConfirmed((v) => !v)}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 10,
                  backgroundColor: theme.colors.surface.primary,
                  borderRadius: 12,
                  padding: 14,
                  borderWidth: 1,
                  borderColor: ageConfirmed ? theme.colors.accent.primary : theme.colors.border.subtle,
                }}
              >
                <View style={{ width: 20, height: 20, borderRadius: 6, borderWidth: 1.5, borderColor: ageConfirmed ? theme.colors.accent.primary : theme.colors.border.default, backgroundColor: ageConfirmed ? theme.colors.accent.primary : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
                  {ageConfirmed ? <Check size={13} color={theme.colors.accent.onPrimary} /> : null}
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={{ color: theme.colors.text.primary, fontSize: 13, fontWeight: '600' }}>I am 18 or older</Text>
                  <Text style={{ color: theme.colors.text.secondary, fontSize: 11, lineHeight: 15 }}>Sella items are age-restricted. Your ID may be checked on delivery.</Text>
                </View>
              </TactilePressable>
            </FadeSlideIn>
          )}

          <FadeSlideIn delay={260} distance={10}>
            <View style={{ backgroundColor: theme.colors.surface.primary, borderRadius: semanticRadius.card, padding: 14, gap: 10, borderWidth: 1, borderColor: theme.colors.border.subtle }}>
              <Text style={{ fontWeight: '700', color: theme.colors.text.primary, fontSize: 13, letterSpacing: -0.2 }}>{copy.checkout.summary}</Text>
              {row(`${cartRules.totalQuantity(items)} items`, pricingLoading ? '…' : formatZar(subtotal))}
              {isPickup
                ? row('Pickup', 'Free')
                : row(
                    copy.checkout.estimatedDelivery,
                    pricingLoading ? '…' : deliveryFeeCents === 0 ? 'Free' : formatZar(deliveryFeeCents),
                  )}
              {!isPickup && !pricingLoading && subtotal > 0 && (
                <View style={{ gap: 4, paddingTop: 2 }}>
                  <View style={{ height: 4, borderRadius: 2, backgroundColor: theme.colors.border.subtle, overflow: 'hidden' }}>
                    <View
                      style={{
                        width: `${deliveryProgress * 100}%`,
                        height: '100%',
                        backgroundColor: deliveryProgress >= 1 ? brand.success : theme.colors.accent.primary,
                        borderRadius: 2,
                      }}
                    />
                  </View>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <Text style={{ color: theme.colors.text.tertiary, fontSize: 11 }}>
                      {deliveryProgress >= 1
                        ? '🎉 Free delivery unlocked!'
                        : `Add ${formatZar(Math.max(0, deliveryPricing.thresholdCents - subtotal))} for free delivery`}
                    </Text>
                    <Text style={{ color: theme.colors.text.tertiary, fontSize: 11 }}>
                      {formatZar(subtotal)} / {formatZar(deliveryPricing.thresholdCents)}
                    </Text>
                  </View>
                </View>
              )}
              <View style={{ height: 1, backgroundColor: theme.colors.border.subtle, marginVertical: 2 }} />
              {promo ? (
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Text style={{ color: brand.success, fontSize: 12, fontWeight: '600' }}>{`Code ${promo.code}`}</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <Text style={{ color: brand.success, fontSize: 12, fontWeight: '600' }}>{`-${formatZar(promo.discountCents)}`}</Text>
                    <TactilePressable onPress={() => setPromo(null)} haptic="selection" accessibilityLabel="Remove promotion code">
                      <Text style={{ color: theme.colors.text.tertiary, fontSize: 15 }}>×</Text>
                    </TactilePressable>
                  </View>
                </View>
              ) : (
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <TextInput
                    value={promoInput}
                    onChangeText={setPromoInput}
                    placeholder="Promo code"
                    autoCapitalize="characters"
                    autoCorrect={false}
                    style={{ flex: 1, borderWidth: 1, borderColor: theme.colors.border.subtle, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 8, fontSize: 12, color: theme.colors.text.primary, backgroundColor: theme.colors.background.primary }}
                  />
                  <TactilePressable
                    onPress={applyPromotion}
                    haptic="commit"
                    disabled={promoLoading || promoInput.trim().length === 0}
                    style={{ backgroundColor: theme.colors.text.primary, borderRadius: 8, paddingHorizontal: 14, justifyContent: 'center', opacity: promoLoading || promoInput.trim().length === 0 ? 0.5 : 1 }}
                  >
                    <Text style={{ color: theme.colors.text.inverse, fontSize: 11, fontWeight: '700', textTransform: 'uppercase' }}>{promoLoading ? '…' : 'Apply'}</Text>
                  </TactilePressable>
                </View>
              )}
              {promoError ? <Text style={{ color: brand.error, fontSize: 11 }}>{promoError}</Text> : null}
              <View style={{ height: 1, backgroundColor: theme.colors.border.subtle, marginVertical: 2 }} />
              {row(copy.checkout.total, pricingLoading ? '…' : formatZar(total), true)}
            </View>
          </FadeSlideIn>

          {status !== 'authenticated' && (
            <FadeSlideIn delay={280} distance={8}>
              <View style={{ backgroundColor: theme.colors.surface.primary, borderRadius: semanticRadius.card, padding: 14, gap: 10, alignItems: 'center', borderWidth: 1, borderColor: theme.colors.border.subtle }}>
                <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: theme.colors.surface.elevated, alignItems: 'center', justifyContent: 'center' }}>
                  <Lock size={16} color={theme.colors.text.secondary} />
                </View>
                <Text style={{ color: theme.colors.text.secondary, fontSize: 12, textAlign: 'center', lineHeight: 16 }}>{copy.checkout.signInPrompt}</Text>
                <TactilePressable onPress={() => navigation.navigate('Auth', { intent: 'checkout' } as any)} haptic="commit" style={{ backgroundColor: theme.colors.text.primary, borderRadius: 999, alignSelf: 'stretch', paddingVertical: 12, alignItems: 'center' }}>
                  <Text style={{ color: theme.colors.text.inverse, fontWeight: '700', fontSize: 12, letterSpacing: 0.3, textTransform: 'uppercase' }}>{copy.checkout.signInToContinue}</Text>
                </TactilePressable>
              </View>
            </FadeSlideIn>
          )}

          {error != null && (
            <FadeSlideIn delay={0} distance={6}>
              <View style={{ backgroundColor: '#FEF2F2', borderRadius: 10, padding: 12, borderWidth: 1, borderColor: '#FECACA', flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <SpargsLogo variant="monogram-mark" size={24} state="error" decorative />
                <Text style={{ color: '#DC2626', fontSize: 12, lineHeight: 16, flex: 1 }}>{error}</Text>
              </View>
            </FadeSlideIn>
          )}
        </View>
      </ScrollView>

      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: semanticSpacing.screenPadding, paddingBottom: Math.max(insets.bottom, semanticSpacing.screenPadding), borderTopWidth: 1, borderTopColor: theme.colors.border.subtle, backgroundColor: theme.colors.background.primary, gap: 8, shadowColor: '#000', shadowOffset: { width: 0, height: -4 }, shadowOpacity: 0.06, shadowRadius: 12, elevation: 8 }}>
        <TactilePressable
          onPress={submit}
          haptic="commit"
          disabled={!canSubmitOrder}
          style={{
            backgroundColor: canSubmitOrder ? theme.colors.text.primary : theme.colors.surface.elevated,
            borderRadius: 999,
            paddingVertical: 14,
            opacity: canSubmitOrder ? 1 : 0.6,
            shadowColor: canSubmitOrder ? '#000' : 'transparent',
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.15,
            shadowRadius: 8,
            elevation: canSubmitOrder ? 3 : 0,
            alignItems: 'center',
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            {submitting && (
              <SpargsLoadingIndicator size={16} decorative />
            )}
            <Text style={{ color: canSubmitOrder ? theme.colors.text.inverse : theme.colors.text.secondary, fontWeight: '700', fontSize: 12, letterSpacing: 0.3, textTransform: 'uppercase' }}>
              {submitting ? copy.checkout.placingOrder : pendingCardOrder ? 'Retry card payment' : pricingLoading ? copy.checkout.placeOrder : `${copy.checkout.placeOrder} · ${formatZar(total)}`}
            </Text>
          </View>
        </TactilePressable>
        {!pricingLoading && subtotal < MIN_ORDER_CENTS && (
          <Text style={{ textAlign: 'center', color: '#DC2626', fontSize: 10, lineHeight: 12 }}>{formatString(copy.cart.minOrder, { minCents: formatZar(MIN_ORDER_CENTS) })}</Text>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}
