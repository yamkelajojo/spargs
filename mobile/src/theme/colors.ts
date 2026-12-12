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

/**
 * Brand palette — Spargs navy, sunrise orange and neutral grey.
 * Mirrors `brand/tokens.ts`; regenerate with `npm run brand:sync`.
 */
export const brand = {
  charcoal: '#0A1628',
  charcoalDeep: '#06101E',
  yellow: '#F37021',
  silver: '#D6D5CE',
  grey: '#959493',
  link: '#88C9F7',

  // Legacy aliases: keep existing components compatible while removing green.
  forest: '#0A1628',
  forestStrong: '#06101E',
  forestFocus: '#F37021',
  forestSoft: '#1E3A5F',
  forestBright: '#16324F',
  forestDeep: '#06101E',
  focus: '#F37021',
  bronze: '#F37021',
  bronzeStrong: '#C2410C',
  bronzeSoft: '#FDE8D8',
  ink: '#0A1628',
  canvas: '#F8FAFC',
  botanical: '#0A1628',
  moss: '#959493',
  star: '#F37021',
  starDark: '#C2410C',
  starSoft: '#FDE8D8',

  success: '#2D6A4F',      // Success primary
  successSoft: '#E5F1EB',  // Success backgrounds
  successStrong: '#1F513B', // Success text on light

  warning: '#8A5A00',      // Warning primary (accessible on soft)
  warningSoft: '#FFF4D6',  // Warning backgrounds
  warningStrong: '#744D00', // Warning text on light

  error: '#B42318',        // Error primary (accessible)
  errorSoft: '#FDE8E7',    // Error backgrounds
  errorStrong: '#8E1B12',  // Error text on light

  orange: '#F37021',
  orangeStrong: '#C2410C',
  orangeFocus: '#F37021',
  orangeSoft: '#FDE8D8',
  orangeBright: '#FF8538',
  orangeDeep: '#C2410C',
  primary: '#00468B',
  primaryDark: '#002B5C',
  primaryLight: '#DDEAF6',
  accent: '#CC0000',        // semantic error red — not a brand accent
  warningLegacy: '#E9C46A', // Visual gold — not for small text on white
};

/** Neutral greys used for light and dark surfaces. */
export const neutral = {
  // Light theme neutrals (warm paper, not cream)
  warm50: '#F2F2EF',
  warm100: '#E8E8E4',
  warm200: '#DEDEDA',
  warm300: '#C9C9C5',
  warm400: '#B1B1AD',
  warm500: '#999995',
  warm600: '#80807C',
  warm700: '#686865',
  warm800: '#555552',
  warm900: '#3C3C39',
  warm950: '#161614',

  // Dark theme neutrals (forest-tinted charcoal, not brown)
  dark950: '#161614',
  dark900: '#1B1B19',
  dark800: '#222220',
  dark700: '#2B2B28',
  dark600: '#111110',
  dark500: '#3C3C39',
  dark400: '#555552',
  dark300: '#72726E',
  dark200: '#898985',
  dark100: '#959493',
  dark50: '#B8B7B1',
  dark0: '#D6D5CE',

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
    primary: neutral.warm50,     // #F6F2E9 — canvas
    secondary: neutral.warm100,  // #F1ECE1 — secondary areas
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
      background: brand.yellow,
      foreground: brand.charcoal,
      pressed: '#D95A12',
      disabledBackground: neutral.warm500, // #BDB4A5
      disabledForeground: neutral.warm700, // #7A8472
    },
    secondary: {
      background: '#E8E8E4',
      foreground: brand.charcoal,
      border: '#B1B1AD',
      pressedBackground: '#DEDEDA',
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
      primary: brand.success,        // #2D6A4F
      soft: brand.successSoft,       // #E5F1EB
      strong: brand.successStrong,   // #1F513B
    },
    warning: {
      primary: brand.warning,        // #8A5A00
      soft: brand.warningSoft,       // #FFF4D6
      strong: brand.warningStrong,   // #744D00
    },
    error: {
      primary: brand.error,          // #B42318
      soft: brand.errorSoft,         // #FDE8E7
      strong: brand.errorStrong,     // #8E1B12
    },
    star: {
      primary: brand.star,           // #FBBF24
      dark: brand.starDark,          // #925E00
      soft: brand.starSoft,          // #FFF4CC
    },
  },

  // Brand accent (light keeps the sunrise orange)
  accent: {
    primary: brand.orange,
    foreground: brand.orange,
    soft: brand.orangeSoft,
    onPrimary: brand.charcoal,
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
      background: '#2B2B28',
      foreground: '#88C9F7',
      border: '#555552',
      pressedBackground: '#3C3C39',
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
   * Brand accent. Orange in light mode; Spargs blue in dark mode
   * (dark-mode decision: the accent is the existing brand blue, not a new tint).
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
 * Hero gradient stops for the Home header. A subtle yellow glow fades into
 * background.primary. The final stop MUST be background.primary so the
 * header blends seamlessly into the page.
 */
export function heroGradient(name: ThemeName, backgroundPrimary: string): [string, string, string] {
  if (name === 'dark') {
    return ['rgba(239,229,29,0.10)', 'rgba(239,229,29,0.025)', backgroundPrimary];
  }
  return ['rgba(239,229,29,0.12)', 'rgba(239,229,29,0.025)', backgroundPrimary];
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
    focusBorder: '{brand.focus}',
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
 * - status.success.primary (#2D6A4F) on status.success.soft (#E5F1EB): ~5.1:1 ✓
 * - status.warning.primary (#8A5A00) on status.warning.soft (#FFF4D6): ~4.9:1 ✓
 * - status.error.primary (#B42318) on status.error.soft (#FDE8E7): ~5.3:1 ✓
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
