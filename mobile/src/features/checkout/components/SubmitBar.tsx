import { View, Text } from 'react-native';
import { TactilePressable } from '../../../components/shared/TactilePressable';
import { SpargsLoadingIndicator } from '../../../components/brand/SpargsLoadingIndicator';
import { useTheme } from '../../../theme';
import { semanticSpacing } from '../../../theme/spacing';
import { fontWeight } from '../../../theme/typography';
import { formatZar } from '../../../lib/currency';
import { copy } from '../../../lib/strings';
import { MIN_ORDER_CENTS } from '../../../lib/constants';
import type { RootStackParamList } from '../../../navigation/types';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

interface SubmitBarProps {
  canSubmitOrder: boolean;
  submitting: boolean;
  pendingCardOrder: boolean | null;
  pricingLoading: boolean;
  subtotal: number;
  total: number;
  onSubmit: () => void;
}

export function SubmitBar({
  canSubmitOrder,
  submitting,
  pendingCardOrder,
  pricingLoading,
  subtotal,
  total,
  onSubmit,
}: SubmitBarProps) {
  const theme = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const label = submitting
    ? copy.checkout.placingOrder
    : pendingCardOrder
      ? 'Retry online payment'
      : pricingLoading
        ? copy.checkout.placeOrder
        : `${copy.checkout.placeOrder} · ${formatZar(total)}`;

  return (
    <View
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        padding: semanticSpacing.screenPadding,
        paddingBottom: Math.max(0, semanticSpacing.screenPadding),
        borderTopWidth: 1,
        borderTopColor: theme.colors.border.subtle,
        backgroundColor: theme.colors.background.primary,
        gap: 8,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -4 },
        shadowOpacity: 0.06,
        shadowRadius: 12,
        elevation: 8,
      }}
    >
      <TactilePressable
        onPress={onSubmit}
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
          {submitting && <SpargsLoadingIndicator size={16} decorative />}
          <Text
            style={{
              color: canSubmitOrder ? theme.colors.text.inverse : theme.colors.text.secondary,
              fontWeight: '700',
              fontSize: 12,
              letterSpacing: 0.3,
              textTransform: 'uppercase',
            }}
          >
            {label}
          </Text>
        </View>
      </TactilePressable>
      {subtotal < MIN_ORDER_CENTS && (
        <Text style={{ textAlign: 'center', color: '#DC2626', fontSize: 10, lineHeight: 12 }}>
          {copy.cart.minOrder?.replace('{minCents}', formatZar(MIN_ORDER_CENTS)) ?? `Minimum order: ${formatZar(MIN_ORDER_CENTS)}`}
        </Text>
      )}
    </View>
  );
}
