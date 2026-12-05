import { Text, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import { brand } from '../../theme/colors';
import { fontWeight, letterSpacing } from '../../theme/typography';
import { CannaEmblem } from './CannaEmblem';

interface LogoProps {
  variant: 'stacked' | 'lockup';
  size?: number;
  tone?: 'light' | 'dark';
  style?: StyleProp<ViewStyle>;
}

function Wordmark({ tone, size }: { tone: 'light' | 'dark'; size: number }) {
  const color = tone === 'dark' ? brand.silver : brand.charcoal;
  return (
    <View style={{ alignItems: 'flex-start' }}>
      <Text
        style={{
          fontSize: size,
          fontFamily: 'Inter_700Bold',
          fontWeight: fontWeight.bold,
          letterSpacing: letterSpacing.wide,
          color,
          lineHeight: size * 1.1,
        }}
      >
        CANNA
      </Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: -size * 0.05 }}>
        <Text style={{ fontSize: size * 0.78, lineHeight: size, fontFamily: 'Inter_700Bold', fontWeight: fontWeight.bold, letterSpacing: letterSpacing.wide, color }}>C</Text>
        <CannaEmblem size={size * 0.66} tone={tone === 'dark' ? 'light' : 'dark'} accessibilityLabel="Canna Collective flower mark" />
        <Text style={{ fontSize: size * 0.78, lineHeight: size, fontFamily: 'Inter_700Bold', fontWeight: fontWeight.bold, letterSpacing: letterSpacing.wide, color }}>LLECTIVE</Text>
      </View>
    </View>
  );
}

export function Logo({ variant, size = 28, tone = 'dark', style }: LogoProps) {
  return (
    <View style={[{ alignItems: variant === 'stacked' ? 'center' : 'flex-start' }, style]}>
      <Wordmark tone={tone} size={size * (variant === 'stacked' ? 1 : 0.9)} />
    </View>
  );
}
