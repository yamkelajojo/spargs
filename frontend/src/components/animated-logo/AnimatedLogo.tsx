'use client';

import * as React from 'react';
import { animate, useReducedMotion } from 'motion/react';
import { KineticLogoStage } from './KineticLogoStage';
import {
  DEFAULT_ANIMATION_VERSION,
  getAnimationVersion,
  resolvePaletteForTone,
  type AnimationVersionId,
  type LogoSurfaceTone,
} from './animationPresets';

export interface AnimatedLogoProps {
  /**
   * Kept for API parity with the static `Logo`. The kinetic lockup is always a
   * two-line "CANNA / C✿LLECTIVE" mark, so both variants render the same mark.
   */
  variant?: 'stacked' | 'lockup';
  /** Reference size in px, matching the static `Logo` footprint. */
  size?: number;
  /** `dark` = dark mark on a light surface; `light` = light mark on a dark surface. */
  tone?: LogoSurfaceTone;
  className?: string;
  /** Choreography to play. Defaults to the brand's botanical bloom. */
  animationVersion?: AnimationVersionId;
  /** Loop the choreography forever (useful for `orbital-pulse`). */
  loop?: boolean;
  /** Accessible name for the mark. */
  title?: string;
}

/**
 * The living Canna Collective lockup.
 *
 * A thin Framer Motion shell around the ported `KineticLogoStage`. Progress is
 * driven with `animate()` (never a raw requestAnimationFrame loop) so it
 * inherits the app's motion tooling and honours `prefers-reduced-motion`:
 * reduced-motion visitors get the fully settled lockup with zero animation.
 */
export function AnimatedLogo({
  variant = 'lockup',
  size = 28,
  tone = 'dark',
  className,
  animationVersion = DEFAULT_ANIMATION_VERSION,
  loop = false,
  title = 'Canna Collective',
}: AnimatedLogoProps) {
  const prefersReducedMotion = useReducedMotion();
  const version = getAnimationVersion(animationVersion);
  const { palette, surfaceMode } = resolvePaletteForTone(tone);

  // Start settled: SSR (and the very first client paint) show the finished
  // lockup, never an empty frame. The intro then replays from 0 on the client
  // only when motion is allowed.
  const [progress, setProgress] = React.useState(1);

  React.useEffect(() => {
    if (prefersReducedMotion) {
      setProgress(1);
      return;
    }

    setProgress(0);
    const controls = animate(0, 1, {
      duration: version.durationMs / 1000,
      // The library maps linear wall-clock time into per-layer easing windows,
      // so the outer driver must stay linear.
      ease: 'linear',
      repeat: loop ? Infinity : 0,
      repeatType: 'loop',
      onUpdate: (value) => setProgress(value),
    });

    return () => controls.stop();
  }, [prefersReducedMotion, version.durationMs, loop, animationVersion]);

  // Two lines of type at half the static wordmark size keep the overall
  // footprint close to the one-line mark that used to sit here.
  const wordmarkFontSizePx = Math.max(9, Math.round(size * 0.5));
  const logoScaleMultiplier = wordmarkFontSizePx / 64;

  return (
    <div
      className={className}
      role="img"
      aria-label={title}
      data-logo-variant={variant}
      style={{
        position: 'relative',
        display: 'inline-flex',
        width: Math.round(size * 4.4),
        height: size,
        // The lockup may overdraw its box by a couple of pixels; let it, so the
        // logo's layout footprint stays exactly the size call sites expect.
        overflow: 'visible',
      }}
    >
      <div aria-hidden="true" style={{ display: 'block', width: '100%', height: '100%' }}>
        <KineticLogoStage
          versionId={animationVersion}
          progress={progress}
          palette={palette}
          layout="in-place-lockup"
          surfaceMode={surfaceMode}
          topLineText="CANNA"
          bottomPrefixText="C"
          bottomSuffixText="LLECTIVE"
          showGuidesOverlay={false}
          wireframeOnly={false}
          exploded3DView={false}
          layerFilter="all"
          compactMode={false}
          logoScaleMultiplier={logoScaleMultiplier}
        />
      </div>
    </div>
  );
}
