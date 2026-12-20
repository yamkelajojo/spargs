import { useState } from 'react';
import { Text, View } from 'react-native';
import { Image } from 'expo-image';
import { brand } from '../../theme/colors';
import { mediaSource } from '../../lib/media';
import { categoryImages } from '../../lib/categoryImages';
import type { ApiCategory } from '../../lib/types';
import { Store } from './AppIcons';
import { TactilePressable } from './TactilePressable';

const CARD_WIDTH = 140;
const CARD_PADDING = 8;

/**
 * Home category tile. Mirrors the web `CategoryGrid` card: a Spargs navy
 * card with padding, a rounded 3:4 image frame and the name + "Explore →"
 * stacked underneath.
 */
export function CategoryCard({ category, onPress }: { category: ApiCategory; onPress: () => void }) {
  const [failed, setFailed] = useState(false);
  const bundled = categoryImages[category.slug] ?? null;
  const remote = category.image
    ? mediaSource(category.image.replace(/^\/images\/products\//, '/products/'))
    : null;
  const source = failed ? bundled : remote ?? bundled;
  return (
    <TactilePressable
      onPress={onPress}
      haptic="selection"
      accessibilityRole="button"
      accessibilityLabel={`Explore ${category.name}`}
      style={{
        width: CARD_WIDTH,
        borderRadius: 16,
        backgroundColor: brand.primaryDark,
        padding: CARD_PADDING,
        borderWidth: 1,
        borderColor: 'rgba(0,70,139,0.15)',
      }}
    >
      <View
        style={{
          aspectRatio: 3 / 4,
          borderRadius: 12,
          overflow: 'hidden',
          backgroundColor: 'rgba(255,255,255,0.04)',
          borderWidth: 1,
          borderColor: 'rgba(255,255,255,0.05)',
        }}
      >
        {source && !failed ? (
          <Image
            source={source}
            contentFit="cover"
            style={{ width: '100%', height: '100%' }}
            onError={() => setFailed(true)}
          />
        ) : (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
            <Store size={38} color="rgba(255,255,255,0.5)" />
          </View>
        )}
      </View>
      <View style={{ paddingHorizontal: 4, paddingTop: 10, paddingBottom: 4 }}>
        <Text numberOfLines={1} style={{ color: '#FFFFFF', fontSize: 14, fontWeight: '600', letterSpacing: -0.2 }}>
          {category.name}
        </Text>
        <Text style={{ color: 'rgba(255,255,255,0.45)', fontSize: 11, marginTop: 2, fontWeight: '500' }}>
          Explore →
        </Text>
      </View>
    </TactilePressable>
  );
}
