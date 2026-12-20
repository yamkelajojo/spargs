import { Image, View, Text, StyleSheet } from 'react-native';
import type { ImageSourcePropType, ViewStyle } from 'react-native';
import { PRODUCT_PLACEHOLDER, PLACEHOLDERS } from '../../lib/placeholders';

interface PlaceholderImageProps {
  /** Bundled asset, URI object, or a string path/URL (resolved below). */
  source?: ImageSourcePropType | string | null;
  style?: ViewStyle;
  accessibilityLabel?: string;
  /** Named placeholder from the registry to use when `source` is missing. */
  fallback?: keyof typeof PLACEHOLDERS | string;
  /** Show a small "Placeholder" caption (pre-launch). Defaults to true. */
  badge?: boolean;
}

/**
 * Crash-proof image with a branded placeholder fallback. Use for service /
 * store / hero surfaces where real Spargs photography is still coming.
 */
export function PlaceholderImage({
  source,
  style,
  accessibilityLabel,
  fallback,
  badge = true,
}: PlaceholderImageProps) {
  const fallbackSource =
    fallback && fallback in PLACEHOLDERS
      ? PLACEHOLDERS[fallback as keyof typeof PLACEHOLDERS]
      : PRODUCT_PLACEHOLDER;
  const resolvedSource: ImageSourcePropType =
    typeof source === 'string'
      ? source.startsWith('http') || source.startsWith('/')
        ? { uri: source }
        : fallbackSource
      : source ?? fallbackSource;
  return (
    <View style={[styles.wrap, style]}>
      <Image
        source={resolvedSource}
        style={styles.image}
        resizeMode="cover"
        accessibilityLabel={accessibilityLabel}
        onError={() => {}}
      />
      {badge && (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>Placeholder</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { overflow: 'hidden' },
  image: { width: '100%', height: '100%' },
  badge: {
    position: 'absolute',
    left: 8,
    bottom: 8,
    backgroundColor: 'rgba(0,43,92,0.85)',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  badgeText: { color: '#FFFFFF', fontSize: 10, fontWeight: '700', letterSpacing: 0.5 },
});
