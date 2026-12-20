import { createContext, useCallback, useContext, useRef, useState, useEffect } from 'react';
import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import Animated, { useSharedValue, useAnimatedStyle, withTiming, withDelay } from 'react-native-reanimated';
import { BlurView } from 'expo-blur';
import { brand } from '../../theme/colors';
import { useTheme } from '../../theme';
import { useReducedMotion } from './useReducedMotion';
import { haptic } from '../../lib/haptics';
import { textStyle } from '../../theme/typography';
import { semanticRadius } from '../../theme/spacing';
import { TactilePressable } from './TactilePressable';

type ToastTone = 'default' | 'success' | 'warning';

interface ToastAction {
  label: string;
  onPress: () => void;
}

interface ToastOptions {
  tone?: ToastTone;
  action?: ToastAction;
  /** Milliseconds on screen. Defaults to 4000 with an action, 2600 without. */
  duration?: number;
}

interface ToastContextValue {
  show: (message: string, options?: ToastOptions) => void;
}

const ToastContext = createContext<ToastContextValue>({ show: () => {} });

export function useToast(): ToastContextValue {
  return useContext(ToastContext);
}

interface ToastState {
  id: number;
  message: string;
  tone: ToastTone;
  action?: ToastAction;
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const theme = useTheme();
  const [toast, setToast] = useState<ToastState | null>(null);
  const idRef = useRef(0);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const show = useCallback((message: string, options?: ToastOptions) => {
    const id = ++idRef.current;
    const tone = options?.tone ?? 'default';
    if (tone === 'success') void haptic.success();
    if (tone === 'warning') void haptic.warning();
    setToast({ id, message, tone, action: options?.action });
    if (hideTimer.current) clearTimeout(hideTimer.current);
    const duration = options?.duration ?? (options?.action ? 4000 : 2600);
    hideTimer.current = setTimeout(() => setToast((current) => (current?.id === id ? null : current)), duration);
  }, []);

  const dismiss = useCallback(() => {
    if (hideTimer.current) clearTimeout(hideTimer.current);
    setToast(null);
  }, []);

  useEffect(() => {
    return () => {
      if (hideTimer.current) clearTimeout(hideTimer.current);
    };
  }, []);

  const toneColor =
    toast?.tone === 'success'
      ? brand.success
      : toast?.tone === 'warning'
        ? brand.warning
        : theme.colors.accent.foreground;

  return (
    <ToastContext.Provider value={{ show }}>
      {children}
      {toast ? <ToastCard key={toast.id} toast={toast} color={toneColor} dismiss={dismiss} /> : null}
    </ToastContext.Provider>
  );
}

function ToastCard({ toast, color, dismiss }: { toast: ToastState; color: string; dismiss: () => void }) {
  const reduceMotion = useReducedMotion();
  const opacity = useSharedValue(reduceMotion ? 1 : 0);
  const translateY = useSharedValue(reduceMotion ? 0 : 16);

  useEffect(() => {
    opacity.value = withTiming(1, { duration: 250 });
    translateY.value = withTiming(0, { duration: 250 });
    if (!reduceMotion) {
      opacity.value = withDelay(2250, withTiming(0, { duration: 250 }));
    }
  }, [opacity, translateY, reduceMotion, toast.id]);

  const style = useAnimatedStyle(() => ({ opacity: opacity.value, transform: [{ translateY: translateY.value }] }));

  return (
    <View pointerEvents={toast.action ? 'box-none' : 'none'} style={{ position: 'absolute', left: 16, right: 16, top: 60, alignItems: 'center' }}>
      <Animated.View style={style}>
        <BlurView intensity={70} tint="systemMaterialDark" style={{ borderRadius: semanticRadius.card, overflow: 'hidden' }}>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 10,
              paddingHorizontal: 18,
              paddingVertical: 14,
              borderWidth: 1,
              borderColor: 'rgba(120,120,128,0.24)',
              borderRadius: semanticRadius.card,
            }}
          >
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: color }} />
            <Text style={{ color: '#fff', ...textStyle.bodySmall, fontWeight: '600', flexShrink: 1 }}>{toast.message}</Text>
            {toast.action ? (
              <TactilePressable
                haptic="selection"
                accessibilityRole="button"
                accessibilityLabel={toast.action.label}
                onPress={() => {
                  toast.action?.onPress();
                  dismiss();
                }}
                style={{ marginLeft: 4, paddingHorizontal: 10, paddingVertical: 6, borderRadius: semanticRadius.buttonPill, backgroundColor: 'rgba(255,255,255,0.14)' }}
              >
                <Text style={{ color: '#fff', ...textStyle.bodySmall, fontWeight: '700', letterSpacing: 0.4, textTransform: 'uppercase' }}>{toast.action.label}</Text>
              </TactilePressable>
            ) : null}
          </View>
        </BlurView>
      </Animated.View>
    </View>
  );
}