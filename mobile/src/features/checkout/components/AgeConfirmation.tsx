import { View, Text } from 'react-native';
import { Check } from '../../../components/shared/AppIcons';
import { TactilePressable } from '../../../components/shared/TactilePressable';
import { FadeSlideIn } from '../../../components/shared/FadeSlideIn';
import { useTheme } from '../../../theme';
import { semanticSpacing, semanticRadius } from '../../../theme/spacing';
import { fontWeight } from '../../../theme/typography';
import { copy } from '../../../lib/strings';

interface AgeConfirmationProps {
  hasAgeRestricted: boolean;
  ageConfirmed: boolean;
  onAgeConfirmChange: () => void;
}

export function AgeConfirmation({
  hasAgeRestricted,
  ageConfirmed,
  onAgeConfirmChange,
}: AgeConfirmationProps) {
  const theme = useTheme();

  if (!hasAgeRestricted) return null;

  return (
    <FadeSlideIn delay={250} distance={8}>
      <TactilePressable
        haptic="selection"
        accessibilityRole="checkbox"
        accessibilityState={{ checked: ageConfirmed }}
        accessibilityLabel="Confirm you are 18 or older"
        onPress={onAgeConfirmChange}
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
        <View
          style={{
            width: 20,
            height: 20,
            borderRadius: 6,
            borderWidth: 1.5,
            borderColor: ageConfirmed ? theme.colors.accent.primary : theme.colors.border.default,
            backgroundColor: ageConfirmed ? theme.colors.accent.primary : 'transparent',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {ageConfirmed ? <Check size={13} color={theme.colors.accent.onPrimary} /> : null}
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={{ color: theme.colors.text.primary, fontSize: 13, fontWeight: '600' }}>
            I am 18 or older
          </Text>
          <Text style={{ color: theme.colors.text.secondary, fontSize: 11, lineHeight: 15 }}>
            Sella items are age-restricted. Your ID may be checked on delivery.
          </Text>
        </View>
      </TactilePressable>
    </FadeSlideIn>
  );
}
