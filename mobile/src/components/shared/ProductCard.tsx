import { View, Text, Pressable, Modal } from 'react-native';
import { Image } from 'expo-image';
import { mediaSource } from '../../lib/media';
import type { StyleProp, ViewStyle } from 'react-native';
import { useEffect, useRef, useState } from 'react';
import type { PressableInstance } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { ProductVO, StoreAvailabilityVO } from '../../lib/product';
import { formatZar } from '../../lib/currency';
import { savingsPercent } from '../../lib/pricing';
import { useTheme } from '../../theme';
import { brand } from '../../theme/colors';
import { fontWeight, textStyle, letterSpacing } from '../../theme/typography';
import { semanticSpacing, semanticRadius } from '../../theme/spacing';
import { TactilePressable } from './TactilePressable';
import { Stepper } from './Stepper';
import { useCart } from '../../features/cart/store';
import { useDeliveryStore } from '../../stores/deliveryStore';
import type { RootStackParamList } from '../../navigation/types';
import { SaveHeart } from './SaveHeart';
import { haptic } from '../../lib/haptics';
import Animated, { useSharedValue, useAnimatedStyle, withSpring, withTiming, Easing } from 'react-native-reanimated';
import { useReducedMotion } from './useReducedMotion';

export interface BadgeRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface ProductCardProps {
  product: ProductVO;
  storeProductId?: number | string | null;
  style?: StyleProp<ViewStyle>;
  /** Opens a quick summary popup; when absent the price row is not pressable. */
  onRequestSummary?: (product: ProductVO, rect: BadgeRect | null) => void;
  /** Tracking source for product view attribution. */
  source?: 'direct' | 'feed' | 'home' | 'search' | 'recommendation' | 'saved';
}

/**
 * Card title without the trailing size/volume the unit caption already shows.
 * "Carling Black Label - 440ml can" + unit "440ml can" reads as
 * "Carling Black Label" over "R 27.99 / 440ml can"; keeping the size in both
 * places wrapped titles onto two lines and pushed them under the add row.
 * A leading multiplier survives as "-pack": "6 x 440ml can" -> "6-pack".
 */
export function productDisplayName(name: string, unit?: string | null): string {
  const title = (name ?? '').trim();
  const u = (unit ?? '').trim();
  if (!title || !u) return title;

  const size = u.match(/^\d+(?:[.,]\d+)?\s*[a-z]*/i)?.[0]?.trim() ?? '';
  const candidates = size && size.toLowerCase() !== u.toLowerCase() ? [u, size] : [u];

  const lower = title.toLowerCase();
  for (const candidate of candidates) {
    const idx = lower.lastIndexOf(candidate.toLowerCase());
    if (idx <= 0) continue;
    // A bare word unit ("ml", "pack") must be a standalone token, not the tail
    // of a number ("48ml" matching "ml").
    if (/^[a-z]+$/i.test(candidate) && !/[\s\-–—·]/.test(title[idx - 1])) continue;

    let short = title.slice(0, idx).replace(/[\s\-–—·,]+$/, '');
    const multi = short.match(/^(.*?)[\s\-–—·]*(\d+)\s*[x×]$/i);
    if (multi && multi[1].trim()) {
      short = `${multi[1].replace(/[\s\-–—·]+$/, '')} ${multi[2]}-pack`;
    }
    if (short.trim()) return short.trim();
  }
  return title;
}

/**
 * 2-col grid product card: angled image on a backdrop circle, % off ribbon,
 * price, and an inline add/stepper. The single most valuable commerce pattern.
 */
export function ProductCard({ product, storeProductId = null, style, onRequestSummary, source = 'direct' }: ProductCardProps) {
  const theme = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const quantity = useCart((s) => {
    const pid = String(product.id);
    const normalizedStoreId = storeProductId != null ? String(storeProductId) : null;
    if (normalizedStoreId != null) {
      return s.items.find((i) => i.productId === pid && String(i.storeProductId ?? '') === normalizedStoreId)?.quantity
        ?? s.items.find((i) => i.productId === pid)?.quantity ?? 0;
    }
    return s.items.find((i) => i.productId === pid)?.quantity ?? 0;
  });
  const add = useCart((s) => s.add);
  const decrement = useCart((s) => s.decrement);
  const badgeRef = useRef<PressableInstance>(null);
  const reduceMotion = useReducedMotion();

  const inCart = quantity > 0;
  const prevInCart = useRef(inCart);
  const actionOpacity = useSharedValue(1);
  const actionScale = useSharedValue(1);
  const actionTranslateX = useSharedValue(0);

  useEffect(() => {
    if (prevInCart.current === inCart) return;
    prevInCart.current = inCart;
    if (reduceMotion) return;

    actionOpacity.value = 0;
    actionScale.value = 0.85;
    actionTranslateX.value = inCart ? 6 : -6;

    actionOpacity.value = withTiming(1, { duration: 160, easing: Easing.out(Easing.quad) });
    actionScale.value = withSpring(1, { damping: 16, stiffness: 320, mass: 0.45 });
    actionTranslateX.value = withSpring(0, { damping: 18, stiffness: 300, mass: 0.45 });
  }, [inCart, reduceMotion]);

  const actionTransitionStyle = useAnimatedStyle(() => ({
    opacity: actionOpacity.value,
    transform: [
      { scale: actionScale.value },
      { translateX: actionTranslateX.value },
    ],
  }));

  const resolveImage = (imgs: unknown): { uri: string } | null => {
    if (!imgs) return null;
    if (Array.isArray(imgs)) return mediaSource(imgs[0] ? String(imgs[0]) : null);
    if (typeof imgs === 'string') return mediaSource(imgs);
    return null;
  };
  const [imageSource, setImageSource] = useState<{ uri: string } | null>(resolveImage(product.images));
  useEffect(() => {
    setImageSource(resolveImage(product.images));
  }, [product.images]);

  const onSale = product.salePriceCents != null && product.salePriceCents < product.basePriceCents;
  const onSpecial = product.collectionPriceCents != null && product.collectionPriceCents < product.basePriceCents;
  const isOnSaleOrSpecial = onSale || onSpecial;
  const effectiveSalePrice = onSale ? product.salePriceCents : (onSpecial ? product.collectionPriceCents : null);
  const pctOff = isOnSaleOrSpecial ? savingsPercent(product.basePriceCents, effectiveSalePrice!) : 0;
  const imageTint = theme.name === 'dark' ? 'rgba(23,33,29,0.4)' : 'rgba(255,255,255,0.9)';

  // One card per Nxiba style: the title is already size-less and the grey
  // caption lists every size, so a garment with four sizes cannot be blindly
  // added — it opens the product page where the size is chosen.
  const title = product.displayName ?? productDisplayName(product.name, product.unit);
  const caption = product.displayUnit ?? product.unit;
  const chooseSize = product.chooseSize === true;
  const openDetail = () => navigation.navigate('ProductDetail', { slug: product.slug, source });

  return (
    <TactilePressable
      variant="card"
      haptic="selection"
      onPress={openDetail}
      accessibilityRole="button"
      accessibilityLabel={title}
      style={[{ borderRadius: semanticRadius.card, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2, width: '100%' }, style]}
    >
      <View style={{ width: '100%', backgroundColor: theme.colors.surface.primary, borderRadius: semanticRadius.card, padding: semanticSpacing.cardPadding, gap: semanticSpacing.elementGap, height: 270, borderWidth: 1, borderColor: theme.colors.border.subtle, flexDirection: 'column' }}>
        <View
          style={{
            width: '100%',
            height: 132,
            borderRadius: semanticRadius.imageFrame,
            backgroundColor: imageTint,
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
          }}
        >
          <SaveHeart productId={product.id} product={product} />
          <View
            style={{
              width: 94,
              height: 94,
              borderRadius: 47,
              backgroundColor: theme.name === 'dark' ? 'rgba(255,255,255,0.06)' : 'rgba(23,33,29,0.04)',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {imageSource ? (
              <Image
                source={imageSource}
                style={{ width: 86, height: 86, transform: [{ rotate: '-12deg' }] }}
                contentFit="contain"
                transition={220}
                cachePolicy="memory-disk"
                onError={() => setImageSource(null)}
              />
            ) : (
              <Text style={{ color: theme.colors.text.tertiary, fontSize: 40 }}>🛒</Text>
            )}
          </View>
          {isOnSaleOrSpecial && (
            <View
              style={{
                position: 'absolute',
                top: semanticSpacing.tightGap,
                left: semanticSpacing.tightGap,
                backgroundColor: brand.charcoal,
                borderRadius: semanticRadius.badge,
                paddingHorizontal: 9,
                paddingVertical: 3,
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.2,
                shadowRadius: 4,
              }}
            >
              <Text style={{ color: '#FFFFFF', fontSize: 10, fontWeight: fontWeight.bold, letterSpacing: 0.3 }}>{pctOff}% OFF</Text>
            </View>
          )}
        </View>

        <View style={{ gap: 2, flex: 1, justifyContent: 'flex-start' }}>
          <View style={{ height: 40, justifyContent: 'flex-start' }}>
            <Text numberOfLines={2} style={{ ...textStyle.title, lineHeight: 19, color: theme.colors.text.primary }}>
              {title}
            </Text>
          </View>
          {onRequestSummary && !chooseSize ? (
            <Pressable
              ref={badgeRef}
              onPress={() => {
                haptic.tap();
                const fallback = () => onRequestSummary(product, null);
                const ref = badgeRef.current as unknown as { measureInWindow?: (cb: (x: number, y: number, w: number, h: number) => void) => void } | null;
                if (typeof ref?.measureInWindow === 'function') {
                  try {
                    let measured = false;
                    ref.measureInWindow((x, y, w, h) => {
                      measured = true;
                      if (Number.isFinite(x) && Number.isFinite(y) && w > 0 && h > 0) {
                        onRequestSummary(product, { x, y, width: w, height: h });
                      } else {
                        fallback();
                      }
                    });
                    if (!measured) fallback();
                    return;
                  } catch {
                    // fall through to fallback
                  }
                }
                fallback();
              }}
              accessibilityRole="button"
              accessibilityLabel={`About ${title}`}
              testID={`summary-trigger-${product.id}`}
              hitSlop={4}
              style={{ alignSelf: 'flex-start' }}
            >
              <Text numberOfLines={1} style={{ ...textStyle.caption, color: theme.colors.text.secondary }}>
                {formatZar(product.effectivePriceCents)} / {caption}
              </Text>
            </Pressable>
          ) : (
            <Text numberOfLines={1} style={{ ...textStyle.caption, color: theme.colors.text.secondary }}>
              {formatZar(product.effectivePriceCents)} / {caption}
            </Text>
          )}
        </View>

        <View style={{ height: 30, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 'auto' }}>
          <Animated.View style={[{ flexDirection: 'row', alignItems: 'center' }, actionTransitionStyle]}>
            {chooseSize ? (
              <TactilePressable
                variant="compact"
                onPress={openDetail}
                haptic="tap"
                accessibilityRole="button"
                accessibilityLabel={`Choose a size for ${title}`}
                style={{
                  backgroundColor: theme.colors.accent.soft,
                  borderColor: theme.colors.accent.primary,
                  borderWidth: 1,
                  borderRadius: semanticRadius.buttonPill,
                  height: 30,
                  paddingHorizontal: 12,
                  minWidth: 68,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Text style={{ color: theme.colors.accent.primary, fontWeight: fontWeight.bold, textTransform: 'uppercase', fontSize: 11, letterSpacing: 0.3 }}>
                  Sizes
                </Text>
              </TactilePressable>
            ) : quantity === 0 ? (
              <TactilePressable
                variant="compact"
                onPress={() => add(String(product.id), 1, storeProductId)}
                haptic="tap"
                accessibilityRole="button"
                accessibilityLabel={`Add ${product.name} to cart`}
                style={{
                  backgroundColor: theme.colors.accent.primary,
                  borderRadius: semanticRadius.buttonPill,
                  height: 30,
                  paddingHorizontal: 12,
                  minWidth: 68,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Text style={{ color: theme.colors.accent.onPrimary, fontWeight: fontWeight.bold, textTransform: 'uppercase', fontSize: 11, letterSpacing: 0.3 }}>
                  Add +
                </Text>
              </TactilePressable>
            ) : (
              <Stepper
                quantity={quantity}
                onIncrement={() => add(String(product.id), 1, storeProductId)}
                onDecrement={() => decrement(String(product.id), storeProductId)}
              />
            )}
          </Animated.View>
        </View>
      </View>
    </TactilePressable>
  );
}
