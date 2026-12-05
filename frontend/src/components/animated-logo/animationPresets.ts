/**
 * Kinetic logo animation presets.
 *
 * Ported from the ForCanna `3dlike-animations` motion library, trimmed to what
 * the production logo needs: the version identifiers, per-version timing, and
 * brand-derived accent palettes. The studio-only metadata (timeline tracks,
 * code snippets) was dropped on purpose — it is a design tool artifact, not
 * runtime data.
 *
 * Palettes are derived from the Canna Collective brand tokens:
 *   ink #17211D · forest #254B3B · moss #6F7A68 · bronze #8A5B22 · canvas #F6F2E9
 * The library's chrome/silver palettes are intentionally not used: the animated
 * lockup must read as the same brand as the static mark it replaced.
 */

export type AnimationVersionId =
  | 'botanical-bloom'
  | 'geometric-construction'
  | 'hero-spotlight-dock'
  | 'liquid-elastic'
  | 'dimensional-prism'
  | 'kinetic-shatter'
  | 'orbital-pulse'
  | 'chromatic-ignition';

export type LockupLayout =
  | 'in-place-lockup'
  | 'hero-dock-lockup'
  | 'dual-showcase'
  | 'logo-hero';

export type SurfaceMode = 'checkerboard' | 'studio-dark' | 'daylight';

export type LogoSurfaceTone = 'light' | 'dark';

export interface AccentPalette {
  id: string;
  name: string;
  /** Primary text fill on studio-dark surfaces. */
  textPrimary: string;
  /** Metallic highlight stop of the flower gradient. */
  flowerLight: string;
  /** Metallic mid stop of the flower gradient. */
  flowerMid: string;
  /** Metallic shadow stop of the flower gradient. */
  flowerShadow: string;
  primary: string;
  secondary: string;
  tertiary: string;
  glow: string;
}

export interface AnimationVersionSpec {
  id: AnimationVersionId;
  name: string;
  shortName: string;
  badge: string;
  /** Wall-clock duration of one choreography pass, in milliseconds. */
  durationMs: number;
  easingLabel: string;
  accentColor: string;
  secondaryColor: string;
}

/**
 * Brand palettes for the animated lockup.
 *
 * `canna-parchment` renders a dark forest flower on the warm paper ground
 * (light surfaces). `canna-midnight` renders a warm-silver flower on dark
 * forest/ink surfaces. Both keep the bronze accent for guides and glow.
 */
export const BRAND_PALETTES = {
  /** Dark foreground for light (paper) surfaces. */
  parchment: {
    id: 'canna-parchment',
    name: 'Canna Parchment // Forest & Bronze',
    textPrimary: '#17211D',
    flowerLight: '#6F7A68',
    flowerMid: '#254B3B',
    flowerShadow: '#142C22',
    primary: '#254B3B',
    secondary: '#8A5B22',
    tertiary: '#8A5B22',
    glow: 'rgba(37, 75, 59, 0.26)',
  } satisfies AccentPalette,

  /** Light foreground for dark (forest/ink) surfaces. */
  midnight: {
    id: 'canna-midnight',
    name: 'Canna Midnight // Warm Silver',
    textPrimary: '#F6F2E9',
    flowerLight: '#F7F3EA',
    flowerMid: '#DCD5C6',
    flowerShadow: '#A8A296',
    primary: '#E5EAE1',
    secondary: '#C98F3F',
    tertiary: '#6F7A68',
    glow: 'rgba(246, 242, 233, 0.3)',
  } satisfies AccentPalette,
} as const;

export const ACCENT_PALETTES: AccentPalette[] = [
  BRAND_PALETTES.parchment,
  BRAND_PALETTES.midnight,
];

/** Map the static `Logo` tone onto a palette + surface mode. */
export function resolvePaletteForTone(tone: LogoSurfaceTone): {
  palette: AccentPalette;
  surfaceMode: SurfaceMode;
} {
  return tone === 'dark'
    ? { palette: BRAND_PALETTES.parchment, surfaceMode: 'daylight' }
    : { palette: BRAND_PALETTES.midnight, surfaceMode: 'studio-dark' };
}

export const ANIMATION_VERSIONS: AnimationVersionSpec[] = [
  {
    id: 'botanical-bloom',
    name: '8-Petal Botanical Bloom',
    shortName: '01 // 8-Petal Bloom',
    badge: 'RADIAL PETAL UNFURL',
    durationMs: 2800,
    easingLabel: 'spring(stiffness: 240, damping: 15)',
    accentColor: '#254B3B',
    secondaryColor: '#8A5B22',
  },
  {
    id: 'geometric-construction',
    name: 'Continuous Ribbon & CAD Trace',
    shortName: '02 // Ribbon Vector Trace',
    badge: 'SVG STROKE + CAD RINGS',
    durationMs: 2900,
    easingLabel: 'cubic-bezier(0.22, 1, 0.36, 1)',
    accentColor: '#8A5B22',
    secondaryColor: '#254B3B',
  },
  {
    id: 'hero-spotlight-dock',
    name: "Hero Macro Zoom → 'O' Dock",
    shortName: "03 // Macro Zoom to 'O'",
    badge: 'HERO LOGO SPOTLIGHT',
    durationMs: 3100,
    easingLabel: 'cubic-bezier(0.16, 1, 0.3, 1)',
    accentColor: '#254B3B',
    secondaryColor: '#8A5B22',
  },
  {
    id: 'liquid-elastic',
    name: 'Liquid Mercury Coalescence',
    shortName: '04 // Liquid Mercury',
    badge: 'LIQUID MORPH + SPRING',
    durationMs: 2700,
    easingLabel: 'spring(stiffness: 290, damping: 14)',
    accentColor: '#6F7A68',
    secondaryColor: '#8A5B22',
  },
  {
    id: 'dimensional-prism',
    name: '3D Origami Petal Extrusion',
    shortName: '05 // 3D Petal Extrude',
    badge: '3D PERSPECTIVE + SHEEN',
    durationMs: 3000,
    easingLabel: 'cubic-bezier(0.16, 1, 0.3, 1)',
    accentColor: '#254B3B',
    secondaryColor: '#8A5B22',
  },
  {
    id: 'kinetic-shatter',
    name: 'Magnetic 8-Lobe Shard Snap',
    shortName: '06 // Magnetic Petal Snap',
    badge: 'MAGNETIC SNAP + FLASH',
    durationMs: 2600,
    easingLabel: 'cubic-bezier(0.85, 0, 0.15, 1)',
    accentColor: '#8A5B22',
    secondaryColor: '#254B3B',
  },
  {
    id: 'orbital-pulse',
    name: 'Living Planetary Rosette Loop',
    shortName: '07 // Living Gear Loop',
    badge: 'INFINITE LIVING EMBLEM',
    durationMs: 3600,
    easingLabel: 'sinusoidal-harmonic(2π)',
    accentColor: '#6F7A68',
    secondaryColor: '#8A5B22',
  },
  {
    id: 'chromatic-ignition',
    name: 'Laser Scan & Chromatic Lock',
    shortName: '08 // Laser Scan & RGB',
    badge: 'LASER SCAN + RGB SPLIT',
    durationMs: 2700,
    easingLabel: 'cubic-bezier(0.19, 1, 0.22, 1)',
    accentColor: '#8A5B22',
    secondaryColor: '#254B3B',
  },
];

export const DEFAULT_ANIMATION_VERSION: AnimationVersionId = 'botanical-bloom';

export function getAnimationVersion(id: AnimationVersionId): AnimationVersionSpec {
  return (
    ANIMATION_VERSIONS.find((version) => version.id === id) ??
    ANIMATION_VERSIONS[0]
  );
}
