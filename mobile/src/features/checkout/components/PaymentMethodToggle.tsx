import { View, Text } from 'react-native';
import { CheckCircle2 } from '../../../components/shared/AppIcons';
import { TactilePressable } from '../../../components/shared/TactilePressable';
import { FadeSlideIn } from '../../../components/shared/FadeSlideIn';
import { useTheme } from '../../../theme';
import { semanticSpacing, semanticRadius } from '../../../theme/spacing';
import { fontWeight } from '../../../theme/typography';
import { copy } from '../../../lib/strings';

type PaymentMethod = 'cash_on_delivery' | 'card' | 'ozow' | 'payfast';

interface PaymentMethodToggleProps {
  paymentMethod: PaymentMethod;
  methodsLocked: boolean;
  onPaymentMethodChange: (method: PaymentMethod) => void;
}

export function PaymentMethodToggle({
  paymentMethod,
  methodsLocked,
  onPaymentMethodChange,
}: PaymentMethodToggleProps) {
  const theme = useTheme();

  return (
    <FadeSlideIn delay={240} distance={8}>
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
          {copy.checkout.paymentMethod}
        </Text>
        {(['cash_on_delivery', 'card', 'ozow', 'payfast'] as const).map((method) => (
          <TactilePressable
            key={method}
            haptic="selection"
            accessibilityRole="radio"
            accessibilityState={{
              checked: paymentMethod === method,
              disabled: methodsLocked,
            }}
            disabled={methodsLocked}
            onPress={() => {
              if (!methodsLocked) onPaymentMethodChange(method);
            }}
            style={{
              backgroundColor: theme.colors.surface.primary,
              borderRadius: 12,
              padding: 14,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 10,
              borderWidth: 1,
              borderColor:
                paymentMethod === method ? theme.colors.accent.primary : theme.colors.border.subtle,
            }}
          >
            {paymentMethod === method ? (
              <CheckCircle2 size={18} color={theme.colors.accent.foreground} strokeWidth={2.2} />
            ) : null}
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={{ fontWeight: '600', color: theme.colors.text.primary, fontSize: 13 }}>
                {method === 'card'
                  ? 'Card (simulated)'
                  : method === 'ozow'
                    ? 'Ozow (simulated)'
                    : method === 'payfast'
                      ? 'PayFast (simulated)'
                      : copy.checkout.cashOnDelivery}
              </Text>
              <Text style={{ color: theme.colors.text.secondary, fontSize: 11 }}>
                {method === 'cash_on_delivery'
                  ? copy.checkout.cashOnDeliveryNote
                  : 'Test payment only. No bank connection or real charge.'}
              </Text>
            </View>
          </TactilePressable>
        ))}
      </View>
    </FadeSlideIn>
  );
}
