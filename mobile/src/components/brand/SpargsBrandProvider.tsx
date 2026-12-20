import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useReducedMotion } from '../shared/useReducedMotion';

export interface MobileGate {
  prefersReducedMotion: boolean;
  isLowEndDevice: boolean;
  allowLogoMotion: boolean;
  allowShimmer: boolean;
}

export interface MobileBrandValue {
  gate: MobileGate;
}

/**
 * Safe default returned outside the provider. Keeps standalone/SSR-style
 * renders and unit tests that mount a logo in isolation working without a
 * wrapper, while disabling motion so we never animate on an unconfigured tree.
 */
const DEFAULT_VALUE: MobileBrandValue = {
  gate: {
    prefersReducedMotion: false,
    isLowEndDevice: false,
    allowLogoMotion: false,
    allowShimmer: false,
  },
};

const Ctx = createContext<MobileBrandValue>(DEFAULT_VALUE);

/**
 * Owns only the motion capability gate. Brand state is explicit at each call
 * site (`<SpargsLogo state={...} />`), so a screen cannot leak a mood into
 * another part of the app.
 */
export function SpargsBrandProvider({ children }: { children: ReactNode }) {
  const prefersReducedMotion = useReducedMotion();

  // Native has no reliable hardwareConcurrency/deviceMemory signal; revisit
  // with expo-device in a later phase. Keeping it false preserves motion.
  const isLowEndDevice = false;
  const gate = useMemo<MobileGate>(
    () => ({
      prefersReducedMotion,
      isLowEndDevice,
      allowLogoMotion: !prefersReducedMotion && !isLowEndDevice,
      allowShimmer: !prefersReducedMotion && !isLowEndDevice,
    }),
    [prefersReducedMotion],
  );

  const value = useMemo<MobileBrandValue>(() => ({ gate }), [gate]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSpargsBrand(): MobileBrandValue {
  return useContext(Ctx);
}
