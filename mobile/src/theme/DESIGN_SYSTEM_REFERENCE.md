# Mobile App Design System Reference

**Source of truth:** `mobile/src/theme/`

This document is a curated reference of the mobile app's design tokens — colors, typography, spacing, radius, elevation, and component variants. The web app should use these exact values (or Tailwind equivalents) so the web experience feels "as one" with the mobile app.

---

## 1. Color Tokens

**File:** `src/theme/colors.ts`

### Primitive Palette (Brand)

| Token | Hex | Usage |
|-------|-----|-------|
| `brand.charcoal` | `#161614` | Deep background / nav |
| `brand.charcoalDeep` | `#10100F` | Darkest accent |
| `brand.yellow` / `brand.orange` / `brand.primary` | `#EFE51D` | Primary CTA / stars / focus |
| `brand.silver` / `brand.canvas` | `#D6D5CE` | Light neutrals |
| `brand.grey` / `moss` | `#959493` | Muted text |
| `brand.success` | `#2D6A4F` | Success state |
| `brand.warning` | `#8A5A00` | Warning state |
| `brand.error` | `#B42318` | Error state |
| `brand.star` / `brand.starDark` | `#FBBF24` / `#925E00` | Star ratings |

### Neutral Greys (Light Theme)

| Token | Hex | Usage |
|-------|-----|-------|
| `neutral.warm50` | `#F2F2EF` | Lightest paper |
| `neutral.warm100` | `#E8E8E4` | |
| `neutral.warm200` | `#DEDEDA` | |
| `neutral.warm300` | `#C9C9C5` | Borders / subtle |
| `neutral.warm400` | `#B1B1AD` | Standard borders |
| `neutral.warm500` | `#999995` | Muted text |
| `neutral.warm600` | `#80807C` | |
| `neutral.warm700` | `#686865` | Disabled UI |
| `neutral.warm800` | `#555552` | |
| `neutral.warm900` | `#3C3C39` | Strong text |
| `neutral.warm950` | `#161614` | Text on lightest |
| `neutral.warm950` | `#17211D` | `text.primary` on `background.primary` (~14.8:1) |

### Neutral Greys (Dark Theme)

| Token | Hex | Usage |
|-------|-----|-------|
| `neutral.dark950` | `#161614` | Main background |
| `neutral.dark900` | `#1B1B19` | |
| `neutral.dark800` | `#222220` | Cards / grouped content |
| `neutral.dark700` | `#2B2B28` | Raised surfaces |
| `neutral.dark600` | `#111110` | Recessed areas |
| `neutral.dark500` | `#3C3C39` | Subtle boundaries |
| `neutral.dark400` | `#555552` | Standard borders |
| `neutral.dark300` | `#72726E` | Strong dividers |
| `neutral.dark200` | `#898985` | |
| `neutral.dark100` | `#959493` | Muted text |
| `neutral.dark50` | `#B8B7B1` | |
| `neutral.dark0` | `#F7F4EC` | Text on dark surfaces |

### Semantic Palettes

**Light theme:**
- `background.primary` = `neutral.warm50` (`#F6F2E9`)
- `background.secondary` = `neutral.warm100` (`#F1ECE1`)
- `surface.primary` = `neutral.warm200` (`#EAE4D8`)
- `surface.elevated` = `neutral.white` (`#FFFFFF`)
- `surface.sunken` = `neutral.warm300` (`#DDD6CA`)
- `border.subtle` = `neutral.warm300`
- `border.default` = `neutral.warm400`
- `border.strong` = `neutral.warm500`
- `text.primary` = `neutral.warm950` (`#17211D`)
- `text.secondary` = `neutral.warm900` (`#4E5A52`)
- `text.tertiary` = `neutral.warm800` (`#5E6A61`)
- `text.disabled` = `neutral.warm700` (`#7A8472`)
- `action.primary.background` = `brand.yellow` (`#EFE51D`)
- `action.primary.foreground` = `brand.charcoal` (`#161614`)
- `status.success.primary` = `brand.success` (`#2D6A4F`)
- `status.warning.primary` = `brand.warning` (`#8A5A00`)
- `status.error.primary` = `brand.error` (`#B42318`)

**Dark theme:** (same structure, dark-neutral values)

---

## 2. Typography Tokens

**File:** `src/theme/typography.ts`

### Font Family

- `fontFamily.primary` = `'Inter_400Regular'` (used everywhere)
- `fontFamily.accent` = `'Inter_400Regular'` (same family, used for emphasis)
- Monospace: `'monospace'`

### Font Weights

| Token | Value |
|-------|-------|
| `fontWeight.black` | `900` |
| `fontWeight.bold` | `700` |
| `fontWeight.semibold` | `600` |
| `fontWeight.medium` | `500` |
| `fontWeight.regular` | `400` |
| `fontWeight.light` | `300` |

### Letter Spacing

| Token | Value |
|-------|-------|
| `letterSpacing.tight` | `-0.4` |
| `letterSpacing.normal` | `0` |
| `letterSpacing.wide` | `0.5` |

### Type Scale (size + lineHeight + weight)

| Key | Size | LineHeight | Weight | Family | Usage |
|-----|------|-----------|--------|--------|-------|
| `display` | 34 | 42 | bold | Inter Bold | Hero / marketing headlines |
| `h1` | 28 | 36 | bold | Inter Bold | Screen titles / major headers |
| `h2` | 24 | 32 | bold | Inter Bold | Section headers |
| `h3` | 20 | 28 | bold | Inter Bold | Subsection headers |
| `title` | 17 | 24 | semibold | Inter Semibold | Card titles / list item primaries |
| `bodyLarge` | 17 | 26 | regular | Inter Regular | Comfortable reading |
| `body` | 16 | 24 | regular | Inter Regular | Standard body text |
| `bodySmall` | 14 | 22 | regular | Inter Regular | Smaller body |
| `label` | 14 | 20 | medium | Inter Medium | Buttons, labels, form controls |
| `labelStrong` | 14 | 20 | semibold | Inter Semibold | Emphasized labels |
| `buttonPrimary` | 14 | 20 | semibold | Inter Semibold | Primary button text |
| `caption` | 12 | 16 | medium | Inter Medium | Metadata, timestamps |
| `micro` | 11 | 14 | medium | Inter Medium | Legal, fine print |
| `price` | 20 | 28 | bold | Inter Bold | Price display |
| `priceLarge` | 28 | 36 | bold | Inter Bold | Large price (product detail) |

### Semantic Text Shortcuts

| Key | Based on | Usage |
|-----|----------|-------|
| `screenTitle` | `textStyle.h1` | Screen-level title |
| `sectionTitle` | `textStyle.h3` | Section header |
| `cardTitle` | `textStyle.title` | Card title |
| `bodyPrimary` | `textStyle.body` | Main body copy |
| `buttonPrimary` | `textStyle.labelStrong` | Primary button |
| `buttonSecondary` | `textStyle.label` | Secondary button |
| `price` | `textStyle.price` | Price tag |
| `brandPrimary` | `textStyle.title` | Brand headline |

---

## 3. Spacing & Radius Tokens

**File:** `src/theme/spacing.ts`

### Spacing Scale (4pt base grid, primary rhythm: 8 / 16 / 24 / 32)

| Token | Px | Usage |
|-------|-----|-------|
| `spacing.xxs` | 4 | Micro gaps |
| `spacing.xs` | 8 | Base unit, small gaps |
| `spacing.sm` | 12 | Small component padding |
| `spacing.md` | 16 | **Standard** component padding, default gap |
| `spacing.lg` | 20 | Medium-large spacing |
| `spacing.xl` | 24 | Large spacing, section gaps |
| `spacing.xxl` | 32 | Extra large, major separation |
| `spacing.xxxl` | 40 | Huge spacing |
| `spacing.huge` | 48 | Massive spacing |
| `spacing.massive` | 64 | Heroic spacing |
| `spacing.extreme` | 80 | Extreme spacing |

### Semantic Spacing Aliases

| Token | Based on | Px | Usage |
|-------|----------|-----|-------|
| `semanticSpacing.screenPadding` | `md` | 16 | Page edge padding |
| `semanticSpacing.cardPadding` | `md` | 16 | Card internal padding |
| `semanticSpacing.cardPaddingComfortable` | `lg` | 20 | Card padding (comfortable) |
| `semanticSpacing.sectionGap` | `xl` | 24 | Section vertical gap |
| `semanticSpacing.groupGap` | `md` | 16 | Component group gap |
| `semanticSpacing.elementGap` | `sm` | 12 | Element gap within component |
| `semanticSpacing.tightGap` | `xs` | 8 | Tight element gap |
| `semanticSpacing.microGap` | `xxs` | 4 | Micro gap |
| `semanticSpacing.inlineGap` | `xs` | 8 | Inline horizontal gap (chips, pills) |
| `semanticSpacing.fieldGap` | `md` | 16 | Form field vertical gap |
| `semanticSpacing.listItemPadding` | `md` | 16 | List item vertical padding |

### Corner Radius

| Token | Px | Usage |
|-------|-----|-------|
| `radius.xs` | 6 | Small controls, badges, chips |
| `radius.sm` | 8 | Inputs, buttons, small cards |
| `radius.md` | 12 | Standard inputs, cards, modals |
| `radius.lg` | 16 | **Standard** cards, sheets |
| `radius.xl` | 20 | Large cards, feature cards |
| `radius.xxl` | 24 | Bottom sheets, major modals |
| `radius.pill` | 999 | **Fully rounded** (pills, badges, avatars) |
| `radius.full` | 9999 | Full circle (avatars) |

### Semantic Radius

| Token | Based on | Px | Usage |
|-------|----------|-----|-------|
| `semanticRadius.input` | `md` | 12 | Input fields |
| `semanticRadius.button` | `md` | 12 | Buttons (12-14 per spec) |
| `semanticRadius.buttonPill` | `pill` | 999 | Pill-shaped buttons |
| `semanticRadius.card` | `lg` | 16 | Cards |
| `semanticRadius.cardLarge` | `xl` | 20 | Large cards |
| `semanticRadius.sheet` | `xxl` | 24 | Sheets |
| `semanticRadius.modal` | `xxl` | 24 | Modals |
| `semanticRadius.chip` | `pill` | 999 | Chips |
| `semanticRadius.badge` | `pill` | 999 | Badges |
| `semanticRadius.avatar` | `full` | 9999 | Avatars |
| `semanticRadius.imageFrame` | `xl` | 20 | Image frames |

### Border Widths

| Token | Px | Usage |
|-------|-----|-------|
| `borderWidth.hairline` | 0.5 | Equivalent to StyleSheet.hairlineWidth |
| `borderWidth.thin` | 1 | Standard border |
| `borderWidth.thick` | 2 | Emphasized border |
| `borderWidth.focus` | 2 | Focus ring |

### Hit Targets (Accessibility)

| Token | Px | Guideline |
|-------|-----|-----------|
| `hitTarget.minimum` | 44 | iOS minimum |
| `hitTarget.comfortable` | 48 | Android minimum / comfortable |
| `hitTarget.large` | 56 | Large interactive areas |

### Elevation / Shadows

| Token | Shadow Color | Offset | Opacity | Radius | Elevation |
|-------|------------|--------|---------|--------|-----------|
| `elevation.level0` | transparent | 0,0 | 0 | 0 | Flat |
| `elevation.level1` | `#17211D` | 0,1 | 0.05 | 3 | Cards, grouped content |
| `elevation.level2` | `#17211D` | 0,4 | 0.08 | 8 | Navigation, floating elements |
| `elevation.level3` | `#17211D` | 0,8 | 0.12 | 16 | Dialogs, sheets |
| `elevation.level4` | `#17211D` | 0,12 | 0.15 | 24 | Toasts, dropdowns |

---

## 4. Component Tokens

**File:** `src/theme/colors.ts` (section: `componentTokens`)

### Buttons

```ts
button: {
  primary: {
    background: '{action.primary.background}',     // #EFE51D (yellow)
    foreground: '{action.primary.foreground}',    // #161614 (charcoal)
    pressed: '{action.primary.pressed}',          // #C9C014
    disabledBackground: '{action.primary.disabledBackground}',  // #BDB4A5
    disabledForeground: '{action.primary.disabledForeground}',  // #7A8472
  },
  secondary: {
    background: '#E8E8E4',
    foreground: '{brand.charcoal}',
    border: '{border.default}',          // #CEC6B8
    pressedBackground: '#DEDEDA',
  },
  destructive: {
    background: '{status.error.primary}',  // #B42318
    foreground: '{neutral.white}',
    pressedBackground: '{status.error.pressedBackground}',  // #8E1B12
  },
```

### Inputs

```ts
input: {
  background: '{surface.sunken}',          // #DDD6CA
  border: '{border.default}',             // #CEC6B8
  focusBorder: '{brand.focus}',          // #EFE51D (orangeFocus)
  errorBorder: '{status.error.primary}', // #B42318
  successBorder: '{status.success.primary}', // #2D6A4F
  text: '{text.primary}',                // #17211D
  placeholder: '{text.tertiary}',        // #5E6A61
  disabledBackground: '{surface.primary}', // #EAE4D8
  disabledBorder: '{border.subtle}',     // #DDD6CA
  disabledText: '{text.disabled}',       // #7A8472
```

### Card

```ts
card: {
  background: '{surface.primary}',        // #EAE4D8
  border: '{border.subtle}',              // #DDD6CA
  elevatedBackground: '{surface.elevated}', // #FFFFFF
  elevatedBorder: '{border.default}',     // #CEC6B8
  radius: 16,                            // radius.lg
  padding: 16,                            // spacing.md
},
```

### Navigation

```ts
navigation: {
  active: '{brand.yellow}',          // #EFE51D
  inactive: '{text.tertiary}',       // #5E6A61
  background: '{surface.elevated}',  // #FFFFFF
  border: '{hairline}',              // 0.5
  badgeBackground: '{brand.yellow}', // #EFE51D
  badgeForeground: '{text.inverse}', // #F7F4EC
},
```

### Progress

```ts
progress: {
  track: '{hairline}',     // 0.5
  fill: '{brand.yellow}',        // #EFE51D
},
```

### Skeleton

```ts
skeleton: {
  base: '{surface.primary}',    // #EAE4D8
  highlight: '{hairline}',       // 0.5
},
```

### Divider

```ts
divider: {
  color: '{border.default}',    // #CEC6B8
  strong: '{border.strong}',    // #BDB4A5
},
```

---

## 5. How to Use These Tokens in the Web App

**Preferred:** Import from the mobile app's ThemeContext (if using React Native Web / Expo Web) and use semantic tokens:

```tsx
import { useTheme } from 'mobile/theme';

const MyComponent = () => {
  const theme = useTheme();
  return (
    <View style={{ padding: theme.semanticSpacing.screenPadding }}>
      <Text style={{ color: theme.colors.text.primary, fontSize: theme.textStyle.body.size }}>
        Hello
      </Text>
    </View>
  );
};
```

**Fallback (Tailwind CSS — the web app uses Tailwind):**

Map the mobile tokens to Tailwind config values. Example `tailwind.config.ts`:

```ts
module.exports = {
  theme: {
    colors: {
      charcoal: '#161614',
      charcoalDeep: '#10100F',
      yellow: '#EFE51D',
      silver: '#D6D5CE',
      grey: '#959493',
      // ... more mapped colors
      primary: '#EFE51D',
      primaryDark: '#C9C014',
      primaryLight: '#3C3A16',
      // Neutrals (light mode)
      warm50: '#F2F2EF',
      warm100: '#E8E8E4',
      // ... full mapping
      // Dark mode
      dark950: '#161614',
      dark900: '#1B1B19',
      // ... full mapping
    },
    fontFamily: {
      // Map Inter weights if using Google Fonts / Next.js
      // Or import the Inter font and reference by family name
      sans: ['Inter', 'system-ui', 'sans-serif'],
    },
    spacing: {
      xs: '8px',
      sm: '12px',
      md: '16px',
      lg: '20px',
      xl: '24px',
      xxl: '32px',
      // ... full mapping
    },
    radius: {
      xs: '6px',
      sm: '8px',
      md: '12px',
      lg: '16px',
      xl: '20px',
      xxl: '24px',
      pill: '999px',   // fully rounded
      full: '9999px',  // circle
    },
    extend: {
      // Button variants using component tokens
      button: {
        primary: {
          backgroundColor: 'var(--color-yellow)',
          color: 'var(--color-charcoal)',
          // ... 
        },
      },
    },
  },
  // ...
};
```

---

## 6. Quick-Reference Cheat Sheet (Most-Used Tokens)

| Category | Token | Value | Tailwind Equivalent |
|----------|-------|-------|---------------------|
| Color | `primary` | `#EFE51D` | `text-primary-500` / `bg-primary-500` |
| Color | `text.primary` (light) | `#17211D` | `text-charcoal` / `text-gray-900` |
| Color | `text.primary` (dark) | `#F7F4EC` | `text-white` / `text-gray-100` |
| Spacing | `md` | 16 | `px-4` / `py-4` / `space-y-4` |
| Spacing | `lg` | 20 | `px-6` / `py-6` / `space-y-6` |
| Spacing | `xl` | 24 | `space-x-6` / `space-y-8` |
| Radius | `lg` | 16 | `rounded-lg` |
| Radius | `pill` | 999 | `rounded-full` (pills/badges) |
| Radius | `full` | 9999 | `rounded-full` (avatars) |
| Weight | `bold` | 700 | `font-bold` |
| Weight | `semibold` | 600 | `font-semibold` |
| Weight | `medium` | 500 | `font-medium` |
| Family | `Inter` | - | `font-sans` (if Inter loaded) |
| Size | `body` | 16 | `text-base` |
| Size | `caption` | 12 | `text-sm` |
| Size | `micro` | 11 | `text-xs` |

---

**Last updated:** November 2026  
**Maintained by:** Mobile team — `src/theme/` is the single source of truth.  
**Web app integration:** Copy relevant tokens to `frontend/tailwind.config.ts` or use React Native Web to share the ThemeContext directly.