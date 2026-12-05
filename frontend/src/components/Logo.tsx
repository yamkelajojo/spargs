'use client';

import React from 'react';
import { AnimatedLogo } from './animated-logo/AnimatedLogo';
import type { AnimationVersionId } from './animated-logo/animationPresets';

export interface LogoProps {
  variant?: 'stacked' | 'lockup';
  size?: number;
  tone?: 'light' | 'dark';
  className?: string;
  /** Choreography to play. Defaults to `botanical-bloom`. */
  animationVersion?: AnimationVersionId;
  /** Loop the choreography forever. */
  loop?: boolean;
}

/**
 * The Canna Collective mark.
 *
 * Now the kinetic two-line "CANNA / C✿LLECTIVE" lockup: the eight-lobed flower
 * grows into the 'O' of COLLECTIVE and the letterforms settle around it. The
 * interface is unchanged from the previous static lockup, so every existing
 * call site gets the living mark. Reduced-motion visitors see the settled
 * lockup with no animation.
 */
export function Logo(props: LogoProps) {
  return <AnimatedLogo {...props} />;
}
