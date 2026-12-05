import { createContext, useCallback, useContext, useMemo, useReducer, type ReactNode } from 'react';
import type { BrandState } from '../../brand/morphs';
import { useReducedMotion } from '../shared/useReducedMotion';

export interface MobileGate {
  prefersReducedMotion: boolean;
  isLowEndDevice: boolean;
  allowLogoMotion: boolean;
  allowShimmer: boolean;
}

export interface MobileBrandValue {
  state: BrandState;
  previousState: BrandState;
  setState: (next: BrandState) => void;
  gate: MobileGate;
}

interface BrandStatePair {
  state: BrandState;
  previousState: BrandState;
}

/**
 * Safe default returned outside the provider. Keeps standalone/SSR-style
 * renders and unit tests that mount a logo in isolation working without a
 * wrapper, while disabling motion so we never animate on an unconfigured tree.
 */
const DEFAULT_VALUE: MobileBrandValue = {
  state: 'idle',
  previousState: 'idle',
  setState: () => {},
  gate: {
    prefersReducedMotion: false,
    isLowEndDevice: false,
    allowLogoMotion: false,
    allowShimmer: false,
  },
};

const Ctx = createContext<MobileBrandValue>(DEFAULT_VALUE);

export function SpargsBrandProvider({
  children,
  initialState = 'idle',
}: {
  children: ReactNode;
  initialState?: BrandState;
}) {
  const prefersReducedMotion = useReducedMotion();
  const [pair, dispatchState] = useReducer(
    (current: BrandStatePair, next: BrandState): BrandStatePair =>
      current.state === next ? current : { state: next, previousState: current.state },
    { state: initialState, previousState: initialState },
  );
  const { state, previousState } = pair;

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

  const setState = useCallback((next: BrandState) => dispatchState(next), []);
  const value = useMemo<MobileBrandValue>(
    () => ({ state, previousState, setState, gate }),
    [state, previousState, setState, gate],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSpargsBrand(): MobileBrandValue {
  return useContext(Ctx);
}
