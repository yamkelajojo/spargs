import { View, Text, TextInput } from 'react-native';
import { TactilePressable } from '../../../components/shared/TactilePressable';
import { FadeSlideIn } from '../../../components/shared/FadeSlideIn';
import { useTheme } from '../../../theme';
import { semanticRadius } from '../../../theme/spacing';
import { fontWeight } from '../../../theme/typography';
import { formatZar } from '../../../lib/currency';
import { copy } from '../../../lib/strings';

interface PromoSectionProps {
  promo: { code: string; discountCents: number; subtotalCents: number } | null;
  promoInput: string;
  promoLoading: boolean;
  promoError: string | null;
  onPromoChange: (val: string) => void;
  onApplyPromo: () => void;
  onRemovePromo: () => void;
}

export function PromoSection({
  promo,
  promoInput,
  promoLoading,
  promoError,
  onPromoChange,
  onApplyPromo,
  onRemovePromo,
}: PromoSectionProps) {
  const theme = useTheme();

  return (
    <FadeSlideIn delay={260} distance={10}>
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
    </FadeSlideIn>
  );
}
