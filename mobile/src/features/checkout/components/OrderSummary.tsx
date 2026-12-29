import { View, Text, TextInput } from 'react-native';
import { TactilePressable } from '../../../components/shared/TactilePressable';
import { FadeSlideIn } from '../../../components/shared/FadeSlideIn';
import { useTheme } from '../../../theme';
import { brand } from '../../../theme/colors';
import { semanticSpacing, semanticRadius } from '../../../theme/spacing';
import { fontWeight } from '../../../theme/typography';
import { formatZar } from '../../../lib/currency';
import { copy } from '../../../lib/strings';

interface OrderSummaryProps {
  isPickup: boolean;
  pricingLoading: boolean;
  itemCount: number;
  subtotal: number;
  deliveryFeeCents: number;
  deliveryProgress: number;
  deliveryPricing: { feeCents: number; thresholdCents: number };
  total: number;
  promo: { code: string; discountCents: number; subtotalCents: number } | null;
  promoInput: string;
  promoLoading: boolean;
  promoError: string | null;
  onPromoChange: (val: string) => void;
  onApplyPromo: () => void;
  onRemovePromo: () => void;
}

export function OrderSummary({
  isPickup,
  pricingLoading,
  itemCount,
  subtotal,
  deliveryFeeCents,
  deliveryProgress,
  deliveryPricing,
  total,
  promo,
  promoInput,
  promoLoading,
  promoError,
  onPromoChange,
  onApplyPromo,
  onRemovePromo,
}: OrderSummaryProps) {
  const theme = useTheme();

  return (
    <FadeSlideIn delay={260} distance={10}>
      <View
        style={{
          backgroundColor: theme.colors.surface.primary,
          borderRadius: semanticRadius.card,
          padding: 14,
          gap: 10,
          borderWidth: 1,
          borderColor: theme.colors.border.subtle,
        }}
      >
        <Text style={{ fontWeight: '700', color: theme.colors.text.primary, fontSize: 13, letterSpacing: -0.2 }}>
          {copy.checkout.summary}
        </Text>

        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={{ color: theme.colors.text.secondary, fontSize: 13 }}>
            {itemCount} items
          </Text>
          <Text style={{ fontWeight: fontWeight.semibold, color: theme.colors.text.primary, fontSize: 13 }}>
            {pricingLoading ? '…' : formatZar(subtotal)}
          </Text>
        </View>

        {isPickup ? (
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={{ color: theme.colors.text.secondary, fontSize: 13 }}>Pickup</Text>
            <Text style={{ fontWeight: fontWeight.semibold, color: theme.colors.text.primary, fontSize: 13 }}>Free</Text>
          </View>
        ) : (
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={{ color: theme.colors.text.secondary, fontSize: 13 }}>{copy.checkout.estimatedDelivery}</Text>
            <Text style={{ fontWeight: fontWeight.semibold, color: theme.colors.text.primary, fontSize: 13 }}>
              {pricingLoading ? '…' : deliveryFeeCents === 0 ? 'Free' : formatZar(deliveryFeeCents)}
            </Text>
          </View>
        )}

        {!isPickup && !pricingLoading && subtotal > 0 && (
          <View style={{ gap: 4, paddingTop: 2 }}>
            <View
              style={{
                height: 4,
                borderRadius: 2,
                backgroundColor: theme.colors.border.subtle,
                overflow: 'hidden',
              }}
            >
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
            <Text style={{ color: theme.colors.status.success.primary, fontSize: 12, fontWeight: '600' }}>
              {`Code ${promo.code}`}
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Text style={{ color: theme.colors.status.success.primary, fontSize: 12, fontWeight: '600' }}>
                {`-${formatZar(promo.discountCents)}`}
              </Text>
              <TactilePressable onPress={onRemovePromo} haptic="selection" accessibilityLabel="Remove promotion code">
                <Text style={{ color: theme.colors.text.tertiary, fontSize: 15 }}>×</Text>
              </TactilePressable>
            </View>
          </View>
        ) : (
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <TextInput
              value={promoInput}
              onChangeText={onPromoChange}
              placeholder="Promo code"
              autoCapitalize="characters"
              autoCorrect={false}
              style={{
                flex: 1,
                borderWidth: 1,
                borderColor: theme.colors.border.subtle,
                borderRadius: 8,
                paddingHorizontal: 10,
                paddingVertical: 8,
                fontSize: 12,
                color: theme.colors.text.primary,
                backgroundColor: theme.colors.background.primary,
              }}
            />
            <TactilePressable
              onPress={onApplyPromo}
              haptic="commit"
              disabled={promoLoading || promoInput.trim().length === 0}
              style={{
                backgroundColor: theme.colors.text.primary,
                borderRadius: 8,
                paddingHorizontal: 14,
                justifyContent: 'center',
                opacity: promoLoading || promoInput.trim().length === 0 ? 0.5 : 1,
              }}
            >
              <Text
                style={{ color: theme.colors.text.inverse, fontSize: 11, fontWeight: '700', textTransform: 'uppercase' }}
              >
                {promoLoading ? '…' : 'Apply'}
              </Text>
            </TactilePressable>
          </View>
        )}
        {promoError ? <Text style={{ color: theme.colors.status.error.primary, fontSize: 11 }}>{promoError}</Text> : null}

        <View style={{ height: 1, backgroundColor: theme.colors.border.subtle, marginVertical: 2 }} />

        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={{ fontWeight: fontWeight.bold, color: theme.colors.text.primary, fontSize: 15 }}>
            {copy.checkout.total}
          </Text>
          <Text style={{ fontWeight: fontWeight.bold, color: theme.colors.text.primary, fontSize: 15 }}>
            {pricingLoading ? '…' : formatZar(total)}
          </Text>
        </View>
      </View>
    </FadeSlideIn>
  );
}
