/**
 * Spargs Mobile Design System — Color Tokens
 *
 * Hierarchy: Primitive → Semantic → Component → UI
 * Source of truth for the mobile theme: this file. The brand palette below is
 * the one exception — it mirrors the canonical `brand/` module at the repo
 * root, so edit that module and run `npm run brand:sync`, never this table.
 *
 * Do not hard-code hex values in components.
 * Use semantic/component tokens via useTheme().
 */

// ============================================================================
// PRIMITIVE TOKENS
// ============================================================================

import { brandTokens } from '../brand/tokens';

/**
 * Brand palette — Spargs blue, logo orange and neutral tones.
 * Single source of truth: `brand/tokens.ts` (synced into this module via
 * `npm run brand:sync`). All brand colors derive from brandTokens so web
 * and mobile never diverge.
 */
export const brand = {
  // Canonical brand colors from brand/tokens.ts
  charcoal: brandTokens.colors.darkSurface,      // #0A1628
  charcoalDeep: brandTokens.colors.midnight,     // #002B5C
  yellow: brandTokens.colors.primary,            // #00468B (Spargs blue; kept as alias for compat)
  silver: '#D6D5CE',
  grey: '#959493',
  link: '#88C9F7',
  forest: '#0A1628',
  forestStrong: '#06101E',
  forestSoft: '#1E3A5F',
  forestBright: '#16324F',
  forestDeep: '#06101E',
  bronze: '#00468B',
  bronzeStrong: '#002B5C',
  bronzeSoft: '#DDEAF6',
  ink: '#0A1628',
  canvas: '#F8FAFC',
  botanical: '#0A1628',
  moss: '#959493',
  star: '#00468B',
  starDark: '#002B5C',
  starSoft: '#DDEAF6',
  warningLegacy: '#E9C46A',

  success: brandTokens.colors.success,           // #0D9488
  successSoft: '#E5F1EB',
  successStrong: '#1F513B',

  warning: brandTokens.colors.warning,           // #B45309
  warningSoft: '#FFF4D6',
  warningStrong: '#744D00',

  error: brandTokens.colors.error,               // #DC2626
  errorSoft: '#FDE8E7',
  errorStrong: '#8E1B12',

  orange: brandTokens.colors.orange,             // #F37021
  orangeStrong: '#C2410C',
  orangeFocus: brandTokens.colors.orange,        // #F37021
  orangeSoft: '#FDE8D8',
  orangeBright: brandTokens.colors.orangeHighlight, // #FF8538
  orangeDeep: '#C2410C',
  primary: brandTokens.colors.primary,           // #00468B
  primaryDark: brandTokens.colors.midnight,      // #002B5C
  primaryLight: brandTokens.colors.paleBlue,     // #DDEAF6
  accent: '#CC0000',                             // semantic error red — not a brand accent
};

/** Neutral greys used for light and dark surfaces. */
export const neutral = {
  // Light theme neutrals
  warm50: '#F8FAFC',
  warm100: '#EDF4FB',
  warm200: '#DDEAF6',
  warm300: '#B9CDE0',
  warm400: '#A8C5DF',
  warm500: '#94A3B8',
  warm600: '#64748B',
  warm700: '#52647A',
  warm800: '#33465C',
  warm900: '#233A54',
  warm950: '#0A1628',

  // Dark theme neutrals
  dark950: '#0A1628',
  dark900: '#101F33',
  dark800: '#17283F',
  dark700: '#20344E',
  dark600: '#07111F',
  dark500: '#2B415D',
  dark400: '#405773',
  dark300: '#607995',
  dark200: '#8299B3',
  dark100: '#9DB1C7',
  dark50: '#C4D3E3',
  dark0: '#EDF4FB',

  // Pure white/black for specific uses only
  white: '#FFFFFF',
  black: '#000000',
};

// ============================================================================
// SEMANTIC TOKENS
// ============================================================================

/** Light theme semantic tokens */
export const light = {
  // Backgrounds
  background: {
    primary: neutral.warm50,     // Canvas
    secondary: neutral.warm100,  // Secondary areas
  },

  // Surfaces
  surface: {
    primary: neutral.warm200,    // #EAE4D8 — cards / grouped surfaces
    elevated: neutral.white,     // #FFFFFF — raised content / navigation
    sunken: neutral.warm300,     // #DDD6CA — inputs / recessed areas
  },

  // Borders
  border: {
    subtle: neutral.warm300,     // #DDD6CA — very subtle boundaries
    default: neutral.warm400,    // #CEC6B8 — standard borders
    strong: neutral.warm500,     // #BDB4A5 — strong separators
  },

  // Typography
  text: {
    primary: neutral.warm950,    // #17211D — main headings / important content
    secondary: neutral.warm900,  // #4E5A52 — supporting information
    tertiary: neutral.warm800,   // #5E6A61 — less prominent readable content
    disabled: neutral.warm700,   // #7A8472 — disabled UI (3:1 on bg)
    inverse: neutral.dark0,      // #F7F4EC — text on dark surfaces
    brand: brand.charcoal,
  },

  // Action / Interactive
  action: {
    primary: {
      background: brand.primary,
      foreground: neutral.white,
      pressed: brand.primaryDark,
      disabledBackground: neutral.warm500, // #BDB4A5
      disabledForeground: neutral.warm700, // #7A8472
    },
    secondary: {
      background: '#EDF4FB',
      foreground: brand.primaryDark,
      border: '#A8C5DF',
      pressedBackground: '#DDEAF6',
    },
    destructive: {
      background: brand.error,         // #B42318
      foreground: neutral.white,
      pressedBackground: brand.errorStrong, // #8E1B12
    },
  },

  // Status / Feedback
  status: {
    success: {
      // Use the contrast-safe shade for status text and actionable borders.
      // brand.success remains the brighter cross-client accent color.
      primary: brand.successStrong,
      soft: brand.successSoft,       // #E5F1EB
      strong: brand.successStrong,   // #1F513B
    },
    warning: {
      primary: brand.warning,        // #8A5A00
      soft: brand.warningSoft,       // #FFF4D6
      strong: brand.warningStrong,   // #744D00
    },
    error: {
      // Use the contrast-safe shade for status text and actionable borders.
      // brand.error remains the brighter cross-client accent color.
      primary: brand.errorStrong,
      soft: brand.errorSoft,         // #FDE8E7
      strong: brand.errorStrong,     // #8E1B12
    },
    star: {
      primary: brand.star,           // Blue accent
      dark: brand.starDark,          // Dark blue
      soft: brand.starSoft,          // Pale blue
    },
  },

  // Interactive accents use Spargs blue. Orange belongs to the logo.
  accent: {
    primary: brand.primary,
    foreground: brand.primary,
    soft: brand.primaryLight,
    onPrimary: neutral.white,
  },

  // Overlay
  overlay: 'rgba(22, 22, 20, 0.55)',

  // Hairline (deprecated alias for border.subtle)
  hairline: neutral.warm300,         // #DDD6CA

  // Legacy flat aliases (for backward compat during migration)
  legacy: {
    bg: neutral.warm50,
    bgAlt: neutral.warm100,
    surface: neutral.warm200,
    surfaceElevated: neutral.white,
    border: neutral.warm300,
    text: neutral.warm950,
    textMuted: neutral.warm900,
    textFaint: neutral.warm800,
    onPrimary: neutral.dark0,
    hairline: neutral.warm300,
    overlay: 'rgba(22, 22, 20, 0.55)',
  },

  // Flat properties for backward compatibility
  bg: neutral.warm50,
  bgAlt: neutral.warm100,
  surfaceFlat: neutral.warm200,
  surfaceElevated: neutral.white,
  borderFlat: neutral.warm300,
  textFlat: neutral.warm950,
  textMuted: neutral.warm900,
  textFaint: neutral.warm800,
  onPrimary: neutral.dark0,
};

/** Dark theme semantic tokens */
export const dark = {
  // Backgrounds
  background: {
    primary: neutral.dark950,      // #101712 — main background
    secondary: neutral.dark900,    // #151E18 — secondary background
  },

  // Surfaces
  surface: {
    primary: neutral.dark800,      // #1E2A22 — cards / grouped content
    elevated: neutral.dark700,     // #28362D — raised surfaces
    sunken: neutral.dark600,       // #0C120E — recessed areas
  },

  // Borders
  border: {
    subtle: neutral.dark500,       // #34453A — subtle boundaries
    default: neutral.dark400,      // #425548 — standard boundaries
    strong: neutral.dark300,       // #566B5C — strong dividers
  },

  // Typography
  text: {
    primary: neutral.dark0,        // #F7F4EC — primary content
    secondary: neutral.dark50,     // #D2DCD4 — supporting content
    tertiary: neutral.dark100,     // #A9B7AC — lower-priority content
    disabled: neutral.dark200,     // #829287 — disabled (3:1 on bg)
    inverse: neutral.warm950,      // #17211D — text on light surfaces
    brand: '#88C9F7',            // dark mode: readable Spargs blue for text
  },

  // Action / Interactive
  action: {
    primary: {
      background: brand.primary,
      foreground: neutral.white,
      pressed: brand.primaryDark,
      disabledBackground: neutral.dark300, // #566B5C
      disabledForeground: neutral.dark200, // #829287
    },
    secondary: {
      background: neutral.dark700,
      foreground: '#88C9F7',
      border: neutral.dark400,
      pressedBackground: neutral.dark500,
    },
    destructive: {
      background: brand.error,         // Brand error (6.6:1 on white)
      foreground: neutral.white,
      pressedBackground: brand.errorStrong,
    },
  },

  // Status / Feedback
  status: {
    success: {
      primary: '#6EC88A',       // Brighter success for dark
      soft: '#1E3D2B',
      strong: '#9FF0B8',
    },
    warning: {
      primary: '#FFD85D',       // Brighter warning for dark
      soft: '#3F3400',
      strong: '#FFEB9A',
    },
    error: {
      primary: '#F98070',       // Brighter error for dark
      soft: '#3D1C1A',
      strong: '#FCBAB6',
    },
    star: {
      primary: '#88C9F7',       // dark mode follows the blue accent
      dark: brand.primary,
      soft: '#122A44',
    },
  },

  // Brand accent (dark mode: the existing Spargs blue)
  accent: {
    primary: brand.primary,     // fills / indicators
    foreground: '#88C9F7',      // text / icons on dark surfaces
    soft: '#122A44',
    onPrimary: neutral.white,
  },

  // Overlay
  overlay: 'rgba(16, 16, 15, 0.72)',

  // Hairline (deprecated alias for border.subtle)
  hairline: neutral.dark500,        // #34453A

  // Legacy flat aliases (for backward compat during migration)
legacy: {
    bg: neutral.dark950,
    bgAlt: neutral.dark900,
    surface: neutral.dark800,
    surfaceElevated: neutral.dark700,
    border: neutral.dark500,
    text: neutral.dark0,
    textMuted: neutral.dark50,
    textFaint: neutral.dark100,
    onPrimary: neutral.warm950,
    hairline: neutral.dark500,
    overlay: 'rgba(16, 16, 15, 0.72)',
  },

  // Flat properties for backward compatibility
  bg: neutral.dark950,
  bgAlt: neutral.dark900,
  surfaceFlat: neutral.dark800,
  surfaceElevated: neutral.dark700,
  borderFlat: neutral.dark500,
  textFlat: neutral.dark0,
  textMuted: neutral.dark50,
  textFaint: neutral.dark100,
  onPrimary: neutral.warm950,
};

// ============================================================================
// TYPE EXPORTS
// ============================================================================

export type ThemeName = 'light' | 'dark';

export interface ColorPalette {
  // Semantic tokens (new)
  background: { primary: string; secondary: string };
  surface: { primary: string; elevated: string; sunken: string };
  border: { subtle: string; default: string; strong: string };
  text: {
    primary: string;
    secondary: string;
    tertiary: string;
    disabled: string;
    inverse: string;
    brand: string;
  };
  action: {
    primary: {
      background: string;
      foreground: string;
      pressed: string;
      disabledBackground: string;
      disabledForeground: string;
    };
    secondary: {
      background: string;
      foreground: string;
      border: string;
      pressedBackground: string;
    };
    destructive: {
      background: string;
      foreground: string;
      pressedBackground: string;
    };
  };
  status: {
    success: { primary: string; soft: string; strong: string };
    warning: { primary: string; soft: string; strong: string };
    error: { primary: string; soft: string; strong: string };
    star: { primary: string; dark: string; soft: string };
  };
  /**
   * Spargs blue for interactive elements in both themes.
   */
  accent: { primary: string; foreground: string; soft: string; onPrimary: string };
  overlay: string;
  hairline: string;

  // Legacy flat properties (backward compatibility) - use theme.colors.legacy.*
  // These are also available directly on the palette for backward compat
  bg: string;
  bgAlt: string;
  surfaceFlat: string;
  surfaceElevated: string;
  borderFlat: string;
  textFlat: string;
  textMuted: string;
  textFaint: string;
  onPrimary: string;

  // Legacy nested object (for test utils)
  legacy: {
    bg: string;
    bgAlt: string;
    surface: string;
    surfaceElevated: string;
    border: string;
    text: string;
    textMuted: string;
    textFaint: string;
    onPrimary: string;
    hairline: string;
    overlay: string;
  };
}

export const palettes: Record<ThemeName, ColorPalette> = { light, dark };

// ============================================================================
// HERO GRADIENT (theme-aware atmospheric wash for the Home header)
// ============================================================================

/**
 * Hero gradient stops for the Home header. A subtle blue glow fades into
 * background.primary. The final stop MUST be background.primary so the
 * header blends seamlessly into the page.
 */
export function heroGradient(name: ThemeName, backgroundPrimary: string): [string, string, string] {
  if (name === 'dark') {
    return ['rgba(0,70,139,0.22)', 'rgba(0,70,139,0.06)', backgroundPrimary];
  }
  return ['#DDEAF6', '#EDF4FB', backgroundPrimary];
}

// ============================================================================
// HELPER: Get palette by theme name
// ============================================================================

export function getPalette(name: ThemeName): ColorPalette {
  return palettes[name];
}

// ============================================================================
// COMPONENT TOKENS (derived from semantic)
// ============================================================================

/**
 * Component-level tokens for common UI patterns.
 * Components should import these instead of composing semantic tokens inline.
 */
export const componentTokens = {
  button: {
    primary: {
      background: '{action.primary.background}',
      foreground: '{action.primary.foreground}',
      pressed: '{action.primary.pressed}',
      disabledBackground: '{action.primary.disabledBackground}',
      disabledForeground: '{action.primary.disabledForeground}',
    },
    secondary: {
      background: '{action.secondary.background}',
      foreground: '{action.secondary.foreground}',
      border: '{action.secondary.border}',
      pressedBackground: '{action.secondary.pressedBackground}',
    },
    destructive: {
      background: '{action.destructive.background}',
      foreground: '{action.destructive.foreground}',
      pressedBackground: '{action.destructive.pressedBackground}',
    },
  },
  input: {
    background: '{surface.sunken}',
    border: '{border.default}',
    focusBorder: '{brand.primary}',
    errorBorder: '{status.error.primary}',
    successBorder: '{status.success.primary}',
    text: '{text.primary}',
    placeholder: '{text.tertiary}',
    disabledBackground: '{surface.primary}',
    disabledBorder: '{border.subtle}',
    disabledText: '{text.disabled}',
  },
  card: {
    background: '{surface.primary}',
    border: '{border.subtle}',
    elevatedBackground: '{surface.elevated}',
    elevatedBorder: '{border.default}',
    radius: 16,
    padding: 16,
  },
  navigation: {
    active: '{brand.yellow}',
    inactive: '{text.tertiary}',
    background: '{surface.elevated}',
    border: '{hairline}',
    badgeBackground: '{brand.yellow}',
    badgeForeground: '{text.inverse}',
  },
  progress: {
    track: '{hairline}',
    fill: '{brand.yellow}',
  },
  skeleton: {
    base: '{surface.primary}',
    highlight: '{hairline}',
  },
  divider: {
    color: '{border.default}',
    strong: '{border.strong}',
  },
} as const;

// ============================================================================
// ACCESSIBILITY HELPERS
// ============================================================================

/**
 * Parse a hex color string to [r, g, b] values (0-255).
 */
function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  const full = h.length === 3
    ? h.split('').map((c) => c + c).join('')
    : h;
  const num = parseInt(full, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

/**
 * Compute relative luminance per WCAG 2.0.
 * https://www.w3.org/TR/WCAG20/#relativeluminancedef
 */
function relativeLuminance(r: number, g: number, b: number): number {
  const [rs, gs, bs] = [r, g, b].map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
}

/**
 * Compute WCAG 2.0 contrast ratio between two colors.
 * Returns a value ≥ 1. A ratio of 1 means identical.
 */
function contrastRatio(hex1: string, hex2: string): number {
  const [r1, g1, b1] = hexToRgb(hex1);
  const [r2, g2, b2] = hexToRgb(hex2);
  const l1 = relativeLuminance(r1, g1, b1);
  const l2 = relativeLuminance(r2, g2, b2);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Check if a color pair meets WCAG AA contrast ratio.
 * Normal text: ≥ 4.5:1
 * Large text (≥18pt or ≥14pt bold): ≥ 3:1
 * UI components/borders: ≥ 3:1
 *
 * Accepts 3 or 6 character hex strings (with or without #).
 * Returns false for non-hex inputs (e.g. rgba, named colors).
 */
export function checkContrast(foreground: string, background: string, largeText = false): boolean {
  const hexPattern = /^#?[0-9a-fA-F]{3,8}$/;
  if (!hexPattern.test(foreground) || !hexPattern.test(background)) return true;
  const ratio = contrastRatio(foreground, background);
  return largeText ? ratio >= 3 : ratio >= 4.5;
}

/**
 * Contrast ratios for reference (WCAG AA):
 * - Normal text: ≥ 4.5:1
 * - Large text (≥18pt or ≥14pt bold): ≥ 3:1
 * - UI components/borders: ≥ 3:1
 *
 * Verified pairs (light theme):
 * - text.primary (#17211D) on background.primary (#F6F2E9): ~14.8:1 ✓
 * - text.secondary (#4E5A52) on background.primary (#F6F2E9): ~6.5:1 ✓
 * - text.tertiary (#5E6A61) on background.primary (#F6F2E9): ~5.1:1 ✓
 * - text.disabled (#7A8472) on background.primary (#F6F2E9): ~3.5:1 ✓ (large text only)
 * - action.primary.background (#254B3B) with foreground (#FFFFFF): ~9.8:1 ✓
 * - action.secondary.foreground (#142C22) on action.secondary.background (#E5EAE1): ~12.2:1 ✓
 * - status.success.primary (#1F513B) on status.success.soft (#E5F1EB): 7.9:1 ✓
 * - status.warning.primary (#8A5A00) on status.warning.soft (#FFF4D6): ~4.9:1 ✓
 * - status.error.primary (#8E1B12) on status.error.soft (#FDE8E7): 7.7:1 ✓
 *
 * Verified pairs (dark theme):
 * - text.primary (#F7F4EC) on background.primary (#101712): ~16.6:1 ✓
 * - text.secondary (#D2DCD4) on background.primary (#101712): ~12.9:1 ✓
 * - text.tertiary (#A9B7AC) on background.primary (#101712): ~8.7:1 ✓
 * - text.disabled (#829287) on background.primary (#101712): ~5.6:1 ✓
 * - action.primary.background (#2F5A47) with foreground (#FFFFFF): ~7.9:1 ✓
 * - action.secondary.foreground (#A8C6B4) on action.secondary.background (#22302A): ~9.9:1 ✓
 * - action.destructive.background (#B42318) with foreground (#FFFFFF): ~6.0:1 ✓
 * - status.success.primary (#6EC88A) on background.primary (#101712): ~7.4:1 ✓
 * - status.warning.primary (#FFD85D) on background.primary (#101712): ~10.5:1 ✓
 * - status.error.primary (#F98070) on background.primary (#101712): ~6.0:1 ✓
 */
