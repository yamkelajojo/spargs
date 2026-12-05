import { Linking, StatusBar, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { brand } from '../../theme/colors';
import { TactilePressable } from '../../components/shared/TactilePressable';
import { FadeSlideIn } from '../../components/shared/FadeSlideIn';
import { copy } from '../../lib/strings';
import { Logo } from '../../components/shared/Logo';

interface AgeGateScreenProps {
  /** Called when the visitor confirms they are 18 or older. */
  onVerified: () => void;
  /** Where an under-18 visitor is sent. Injectable for tests. */
  onLeave?: () => void;
}

function leaveSite() {
  void Linking.openURL('https://www.google.com').catch(() => {});
}

/**
 * First-launch age confirmation.
 *
 * The gate is intentionally a fixed brand surface rather than a themed card:
 * it must read the same in light and dark mode and it is the first thing a new
 * member sees. Confirmation is stored locally so returning members skip it;
 * the server still verifies a real date of birth at registration.
 */
export function AgeGateScreen({ onVerified, onLeave }: AgeGateScreenProps) {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: brand.charcoal }}>
      <StatusBar barStyle="light-content" />
      <View
        style={{
          flex: 1,
          paddingHorizontal: 28,
          paddingVertical: 24,
          justifyContent: 'space-between',
        }}
      >
        <FadeSlideIn delay={60} distance={10}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingTop: 8 }}>
            <View
              style={{ width: 4, height: 34, borderRadius: 2, backgroundColor: brand.yellow }}
              accessibilityElementsHidden
              importantForAccessibility="no"
            />
            <Text
              style={{
                color: brand.yellow,
                fontFamily: 'Inter_700Bold',
                fontSize: 10,
                fontWeight: '700',
                letterSpacing: 2,
              }}
            >
              {copy.ageGate.eyebrow}
            </Text>
          </View>
        </FadeSlideIn>

        <FadeSlideIn delay={120} distance={14}>
          <View style={{ gap: 14 }}>
            <Logo variant="stacked" size={28} tone="dark" />
            <Text
              style={{
                color: brand.silver,
                fontSize: 22,
                lineHeight: 28,
                fontFamily: 'Inter_600SemiBold',
                fontWeight: '600',
                letterSpacing: -0.3,
              }}
            >
              {copy.ageGate.title}
            </Text>
            <Text style={{ color: 'rgba(214,213,206,0.78)', fontSize: 15, lineHeight: 23, fontFamily: 'Inter_400Regular' }}>
              {copy.ageGate.body}
            </Text>
          </View>
        </FadeSlideIn>

        <FadeSlideIn delay={180} distance={10}>
          <View style={{ gap: 12 }}>
            <TactilePressable
              onPress={onVerified}
              haptic="commit"
              accessibilityHint="Confirms you are 18 or older and opens the app"
              style={{
                backgroundColor: brand.yellow,
                borderRadius: 999,
                paddingVertical: 16,
                alignItems: 'center',
              }}
            >
              <Text
                style={{
                  color: brand.charcoalDeep,
                  fontFamily: 'Inter_700Bold',
                  fontSize: 13,
                  fontWeight: '700',
                  letterSpacing: 0.2,
                }}
              >
                {copy.ageGate.confirm}
              </Text>
            </TactilePressable>

            <TactilePressable
              onPress={onLeave ?? leaveSite}
              haptic="selection"
              style={{
                borderRadius: 999,
                paddingVertical: 14,
                alignItems: 'center',
                borderWidth: 1,
                borderColor: 'rgba(214,213,206,0.28)',
              }}
            >
            <Text style={{ color: 'rgba(214,213,206,0.82)', fontSize: 13, fontFamily: 'Inter_600SemiBold', fontWeight: '600' }}>
                {copy.ageGate.leave}
              </Text>
            </TactilePressable>

            <Text
              style={{
                color: brand.grey,
                fontSize: 11,
                lineHeight: 16,
                textAlign: 'center',
                paddingHorizontal: 8,
                fontFamily: 'Inter_400Regular',
              }}
            >
              {copy.ageGate.legal}
            </Text>
          </View>
        </FadeSlideIn>
      </View>
    </SafeAreaView>
  );
}
