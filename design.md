---
name: Spargs Digital Retail Platform
description: Current codebase reference for the Spargs brand system, web storefront, mobile app, and retail operations platform.
colors:
  spargs-blue: "#00468B"
  spargs-midnight: "#002B5C"
  sunrise-orange: "#F37021"
  orange-highlight: "#FF8538"
  white: "#FFFFFF"
  paper: "#F8FAFC"
  powder: "#EDF4FB"
  pale-blue: "#DDEAF6"
  mist: "#A8C5DF"
  dark-surface: "#0A1628"
  ink: "#000000"
  muted-text: "#64748B"
  disabled: "#94A3B8"
  success: "#0D9488"
  warning: "#B45309"
  error: "#DC2626"
typography:
  body:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 300
    lineHeight: 1.6
  display:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: "clamp(2.5rem, 5vw, 4.5rem)"
    lineHeight: 1.05
    letterSpacing: "-0.03em"
rounded:
  web-sm: "10px"
  button: "12px"
  card: "16px"
  web-xl: "20px"
  mobile-xs: "6px"
  mobile-sm: "8px"
  mobile-md: "12px"
  mobile-lg: "16px"
  mobile-xl: "20px"
  mobile-xxl: "24px"
  pill: "9999px"
spacing:
  xxs: "4px"
  xs: "8px"
  sm: "12px"
  md: "16px"
  lg: "20px"
  xl: "24px"
  xxl: "32px"
  xxxl: "40px"
  huge: "48px"
  massive: "64px"
  extreme: "80px"
---

# Spargs Digital Retail Platform — Current Design Reference

## Overview

This file is an information reference describing the brand, design tokens, interfaces and product decisions currently represented in the Spargs repository. It records both implemented UI and product behavior documented in repository specifications. Where a feature is described in a specification but is not present in the current screen tree, it is identified as documented or planned rather than represented as implemented.

The root README describes Spargs as a family-owned, independent SPAR retailer across the Eastern Cape and KwaZulu-Natal. The repository contains a Laravel API, a Next.js web storefront, an Expo mobile application, a shared brand module and engineering documentation. The README calls the repository a phase-0 scaffold; the current tree also contains portions of later multi-service work, including Fuel and Nxiba web routes and corresponding backend/model work.

The product specification, [2026-12-05-spargs-multiservice-design.md](./docs/superpowers/specs/2026-12-05-spargs-multiservice-design.md), is marked “Draft for approval.” It documents a Kokstad-first retail platform with Supermarket/Grocery, Nxiba clothing and Fuel services, alongside store, rider, dispatch, account and administrative functions. The codebase includes shopper, rider and operations surfaces; the completeness of each feature varies.

The intended product audiences named or implied by the repository are:

- Shoppers ordering store products, specials and convenience items.
- Customers using the Nxiba clothing catalogue and collection flow.
- Fuel customers checking station information, fuel grades and prices.
- Delivery riders using order, route and location screens.
- Store staff, dispatchers and administrators managing stores, products, stock, orders, riders, staff, promotions and operations.

The repository’s customer-facing brand language includes examples in `brand/tokens.ts`: “Fetching your groceries…”, “Checking fresh Kokstad aisles and daily specials”, “Your cart is safe”, “No orders yet with Spargs”, and “Thank you for shopping with the Spargs family.” These examples establish a conversational, local retail tone in the source; they are not a separate approved brand-voice document.

### Product structure recorded in the repository

The multi-service specification describes the following service boundaries:

| Service | Product meaning in the specification | Basket and fulfilment model recorded |
|---|---|---|
| Supermarket / Grocery | Core grocery catalogue | Main basket; delivery and pickup |
| Nxiba | Clothing department with size and colour variants | Separate basket; click-and-collect at the store that stocks the item |
| Fuel | Forecourt information, fuel grades/prices and station details | No fuel basket or online fuel payment |
| Homeware | Optional department for larger stores in the specification | Pickup in v1; not one of the four core Kokstad services |

The specification describes per-store services, hours, prices, stock, delivery coverage and fulfilment. Kokstad is recorded as the intended active launch hub. Other named group stores are described as inactive until their service matrix and operational details are confirmed.

The specification also records a simulated payment gateway, cash on delivery where configured, no live card charges in v1, no fuel prepayment, no loyalty wallet, and placeholder product data that is not intended for public production use. These are product-document statements; a route or form in the codebase does not by itself establish that its flow is complete.

### Repository sources represented here

- `brand/tokens.ts`, `brand/geometry.ts`, `brand/morphs.ts`, `brand/departments.ts`: shared Spargs color tokens, logo geometry, animated states and service mapping.
- `brand/assets/spargs-primary-stacked.svg`, `brand/assets/spargs-monogram.svg`: committed SVG logo artwork.
- `frontend/src/app/globals.css`, `frontend/src/app/brand.css`, `frontend/tailwind.config.ts`: web typography, generated CSS colors, Tailwind aliases, radius values and interaction styles.
- `frontend/src/components/`, `frontend/src/app/`: web components and route surfaces.
- `mobile/src/theme/`, `mobile/src/navigation/`, `mobile/src/features/`, `mobile/src/components/`: native theme, navigation and screen components.
- `docs/superpowers/specs/2026-12-05-spargs-multiservice-design.md`: draft product specification and recorded decisions.
- `docs/superpowers/plans/2026-12-05-spargs-phase-0-1-scaffold-brand.md`: scaffold and brand foundation implementation plan.
- `README.md`: repository identity, stack and setup description.

### Attached screenshot

The screenshot attached to the original request shows Google Stitch’s “Start with your design” import dialog. It contains a charcoal interface, design-file text area, upload slots for a design file/code/images/fonts/logos/Figma, an additional-instructions field and a Continue action. It is a screenshot of Stitch, not of a Spargs web or mobile screen. Its visual styling is therefore not part of the Spargs implementation described here.

### Logo and marks

The primary Spargs mark is a custom navy S over six sunrise-orange horizontal bars. The bar geometry expands toward the middle and contracts toward the ends. `brand/geometry.ts` defines the master SVG space as 280 × 150 units and exports the S contour and six bar geometries.

The committed vectors are:

- `brand/assets/spargs-primary-stacked.svg`: stacked lockup, with the navy S, six orange bars, a serif “Spargs” wordmark and a short orange underline.
- `brand/assets/spargs-monogram.svg`: the navy S and six orange bars without a wordmark.

`brand/tokens.ts` defines these logo variants: `primary-stacked`, `horizontal-lockup`, `horizontal-compact`, `monogram-mark`, `monogram-solid-s`, `wordmark-only`, `glass-badge-square`, `glass-badge-circle` and `sub-brand-lockup`. Theme names in the same file are `full-color`, `dark-surface`, `glass-light`, `glass-dark`, `mono-white`, `mono-navy`, `mono-black` and `ghost-watermark`.

The same file defines clear-space fractions relative to mark width: primary stacked `0.16`, horizontal lockup `0.12`, monogram `0.18`, and app icon `0.14`. The SVG primary lockup’s wordmark uses a Georgia/Times serif stack. In contrast, the web runtime component draws “Spargs” as SVG text in Inter; the mobile runtime component renders the wordmark using a serif family. These are distinct current implementations.

The logo state definitions in `brand/morphs.ts` are:

| State | Defined appearance or behavior |
|---|---|
| `idle` | Master S and six horizon bars in navy and orange |
| `nxiba` | S morph target shaped as a clothing hanger; bars fade to 20% |
| `fuel` | S morph target shaped as a droplet; bars fade to 20% |
| `loading` | Master S draw-on and sunrise-bar pulse |
| `success` | Checkmark-shaped morph target and bars fading out |
| `error` | Static master S with bars hidden |

`brand/departments.ts` maps grocery/supermarket to `idle`, Nxiba/clothing/apparel to `nxiba`, and Fuel/forecourt to `fuel`. Unrecognized department names resolve to `idle`.

The current web and mobile logo components both render the SVG paths from the shared brand module. Their default variants differ: web defaults to `horizontal-lockup`; native defaults to `monogram-mark`. Their text rendering and sizing logic also differ from the committed SVG lockups.

**Creative North Star:** No named creative metaphor is recorded in the repository’s product specification or brand tokens. The six-bar horizon/S mark is the clearest existing graphic motif.

**Key characteristics visible in the source:** navy/orange brand mark; Inter interface type; local retail and store terminology; service-derived logo states; and a shared brand module intended for web and native consumers.

## Colors

The canonical Spargs color values are declared in `brand/tokens.ts`. Generated web CSS is in `frontend/src/app/brand.css`; equivalent generated brand modules are present under `frontend/src/brand/` and `mobile/src/brand/`. RGB values below are conversions from the source HEX values. HSL values are rounded conversions for reference; the codebase stores HEX, not HSL.

### Brand palette

| Token | HEX | RGB | HSL (computed) | References in the current code |
|---|---|---:|---:|---|
| Primary blue | `#00468B` | `0, 70, 139` | `210°, 100%, 27%` | Primary brand and the fill for the S mark; web primary color and links |
| Midnight | `#002B5C` | `0, 43, 92` | `212°, 100%, 18%` | Darker brand color; mobile app status-bar background and web theme color |
| Sunrise orange | `#F37021` | `243, 112, 33` | `23°, 90%, 54%` | Six logo bars, active mobile tab, mobile add controls, accent and status/loading UI |
| Orange highlight | `#FF8538` | `255, 133, 56` | `23°, 100%, 61%` | Brighter orange accent in the shared logo theme tokens |

### Neutrals and surfaces

| Token | HEX | RGB | HSL (computed) | References in the current code |
|---|---|---:|---:|---|
| White | `#FFFFFF` | `255, 255, 255` | `0°, 0%, 100%` | White web surfaces, logo mono themes and inverse text |
| Paper | `#F8FAFC` | `248, 250, 252` | `210°, 40%, 98%` | Web canvas and web manifest background |
| Powder | `#EDF4FB` | `237, 244, 251` | `210°, 64%, 96%` | Generated shared brand surface color |
| Pale blue | `#DDEAF6` | `221, 234, 246` | `209°, 58%, 92%` | Generated border and light-blue brand color |
| Mist | `#A8C5DF` | `168, 197, 223` | `208°, 46%, 77%` | Generated shared brand token |
| Dark surface | `#0A1628` | `10, 22, 40` | `216°, 60%, 10%` | Shared brand token; mobile component dark/charcoal alias |
| Ink | `#000000` | `0, 0, 0` | `0°, 0%, 0%` | Shared brand token |
| Muted text | `#64748B` | `100, 116, 139` | `215°, 16%, 47%` | Web global muted-text CSS property |
| Disabled | `#94A3B8` | `148, 163, 184` | `215°, 20%, 65%` | Shared brand token |

### Semantic colors

| Token | HEX | Current source definition |
|---|---|---|
| Success | `#0D9488` | Root brand token and generated web token |
| Warning | `#B45309` | Root brand token and generated web token |
| Error | `#DC2626` | Root brand token and generated web token |

The mobile theme has a separate semantic palette whose values differ from these root tokens. Its success primary is `#2D6A4F`, warning primary is `#8A5A00`, error primary is `#B42318`, and light/dark status variants use additional values. The native UI also contains direct uses of `brand.orange` and `brand.charcoal`.

### Web color assignments

`frontend/src/app/brand.css` defines generated CSS properties including `--color-primary: #00468B`, `--color-primary-dark: #002B5C`, `--color-accent: #F37021`, `--color-accent-highlight: #FF8538`, `--color-surface: #F8FAFC`, `--color-powder: #EDF4FB`, `--color-pale-blue: #DDEAF6`, `--color-mist: #A8C5DF`, `--color-ink: #0A1628`, and the root success/warning/error colors.

`frontend/tailwind.config.ts` also contains aliases and variant values: `primary.light` `#DDEAF6`, `accent.dark` `#C4510F`, `accent.light` `#FFE3D2`, `forest.bright` `#1E5FA8`, `botanical` `#DDEAF6`, `moss` `#A8C5DF`, and `myyellow` `#FF8538`. These names and values coexist with the generated root tokens.

The web root body uses `bg-surface text-foreground`; the public header uses a translucent surface and border; product cards use white backgrounds, gray borders and shadows, with navy purchase controls. Some web components also use standard Tailwind gray values rather than the generated Spargs neutrals.

### Mobile color themes and differences

`mobile/app.json` sets `userInterfaceStyle` to `dark`, its Android status-bar background to `#002B5C`, and its adaptive icon background to `#002B5C`. The app’s `ThemeProvider` defaults to the dark palette. The current mobile theme values in `mobile/src/theme/colors.ts` include:

| Mobile token group | Values visible in source |
|---|---|
| Brand aliases | `charcoal #0A1628`, `charcoalDeep #06101E`, `yellow #F37021`, `silver #D6D5CE`, `grey #959493`, `link #88C9F7` |
| Legacy green/forest aliases | `forest #0A1628`, `forestStrong #06101E`, `forestFocus #F37021`, `forestSoft #1E3A5F`, `forestBright #16324F`, `forestDeep #06101E` |
| Warm light neutral ramp | `#F2F2EF`, `#E8E8E4`, `#DEDEDA`, `#C9C9C5`, `#B1B1AD`, `#999995`, `#80807C`, `#686865`, `#555552`, `#3C3C39`, `#161614` |
| Dark neutral ramp | `#161614`, `#1B1B19`, `#222220`, `#2B2B28`, `#111110`, `#3C3C39`, `#555552`, `#72726E`, `#898985`, `#959493`, `#B8B7B1`, `#D6D5CE` |

The mobile dark palette’s actual primary background value is `#161614` (`neutral.dark950`), its secondary background is `#1B1B19`, its primary surface is `#222220`, elevated surface is `#2B2B28`, and sunken surface is `#111110`. Comments in the same file describe several different hex values, so the object values and comments are not fully synchronized.

The mobile hero-gradient function uses yellow RGBA stops (`rgba(239,229,29,0.10)` and `rgba(239,229,29,0.025)` in dark mode; `.12` and `.025` in light mode), despite the shared brand palette being navy/orange.

The root palette, generated web palette, mobile semantic palette and mobile legacy aliases are not identical. The repository contains this token divergence as part of its current state.

### Contrast values

Computed WCAG contrast values for several canonical pairings are:

| Foreground / background | Contrast |
|---|---:|
| Primary blue `#00468B` / white `#FFFFFF` | 9.34:1 |
| Primary blue `#00468B` / paper `#F8FAFC` | 8.92:1 |
| Dark surface `#0A1628` / sunrise orange `#F37021` | 6.17:1 |
| White `#FFFFFF` / sunrise orange `#F37021` | 2.94:1 |

These are calculated pair values, not evidence that every component combination in the current applications has been checked.

### Translucent surface recipes

`brand/tokens.ts` defines three glass recipes:

| Recipe | Background | Backdrop and border | Shadow |
|---|---|---|---|
| `glass.light` | `rgba(255,255,255,0.68)` | `blur(20px) saturate(180%)`; `1px solid rgba(255,255,255,0.85)` | `0 20px 40px -15px rgba(0,43,92,0.18)` |
| `glass.dark` | `rgba(0,43,92,0.62)` | `blur(24px) saturate(190%)`; `1px solid rgba(255,255,255,0.16)` | `0 0 24px rgba(243,112,33,0.18)` |
| `glass.acrylicOrange` | `rgba(243,112,33,0.2)` | `1px solid rgba(255,133,56,0.8)` | Not defined |

## Typography

### Font families

The web app self-hosts Inter from local WOFF2 assets using `next/font/local` in `frontend/src/app/fonts/inter/inter.ts`. The registered weights are 100, 200, 300, 400, 500, 600, 700 and 800. The CSS variable is `--font-inter`. The Tailwind `sans`, `display`, `accent` and `serif` families all resolve to Inter/system sans in the current web configuration.

The mobile app loads Inter regular (400), medium (500), semibold (600) and bold (700) through Expo font loading in `mobile/App.tsx`. `mobile/src/theme/typography.ts` names the corresponding family aliases and defines `monospace` as the system mono family for technical content.

The UI type family is Inter across web and native according to the product specification and code. The committed stacked SVG wordmark uses Georgia/Times serif. The web runtime logo component spells its wordmark in Inter, while the mobile runtime uses a serif `Text` style.

### Web type scale

`frontend/src/app/globals.css` defines:

| Element | Font size | Line height | Tracking |
|---|---|---|---|
| Body | Browser default size, normally 16px | `1.6` | Browser/style defaults plus Inter feature settings |
| H1 | `clamp(2.5rem, 5vw, 4.5rem)` | `1.05` | `-0.03em` |
| H2 | `clamp(1.75rem, 3.5vw, 2.5rem)` | `1.1` | `-0.025em` |
| H3–H6 | No dedicated font-size value in this global rule | Default | `-0.02em` |
| Paragraph | Inherited body style | Inherited body style | Maximum line width `75ch`; `text-wrap: pretty` |

The global body style uses font weight 300, antialiasing, optimized text rendering, common ligatures and OpenType features `ss01`, `ss02` and `cv01`. The web type weight tokens in `globals.css` map thin to 100, extralight to 100, light to 200, normal to 300, medium to 400, semibold to 500, bold to 600, extrabold to 700 and black to 800.

The CSS variables and components also use practical sizes such as 11–13px metadata, 14px labels, 16px body, and 20px product prices. Product card titles are commonly 13–14px on web and are clamped to two lines.

### Admin typography colour

The storefront's light type ramp (body weight 300, every weight class one step lighter) is tuned for airy marketing pages. Staff screens are dense UI read all day, so the admin layouts (`frontend/src/app/(admin)/layout.tsx` and `frontend/src/app/(dashboard)/layout.tsx`) apply `.admin-app` from `frontend/src/app/globals.css`. Inside `.admin-app`, body text is weight 400 and the Tailwind weight tokens render at their standard values (`normal` 400, `medium` 500, `semibold` 600, `bold` 700, `extrabold` 800).

Admin text uses one navy-tinted ink scale derived from the Spargs blue family. Each step keeps the lightness of the stock Tailwind grey it replaces and shifts only the hue toward Spargs navy, so the tint is felt rather than seen. Headings and body text share the same primary ink; hierarchy comes from size and weight, not a darker colour.

| Role | HEX | Replaces | Admin usage |
|---|---|---|---|
| Primary ink / headings | `#0A1628` | `#111827` (`gray-900`) | Headings, primary body text, `foreground` / `ink` |
| Secondary ink | `#334155` | `#374151` (`gray-700`) | Secondary labels, strong body copy |
| Muted ink | `#64748B` | `#6B7280` (`gray-500`) | Captions, metadata, helper text |
| Faint ink | `#94A3B8` | `#9CA3AF` (`gray-400`) | Placeholders, disabled text |
| Faintest ink | `#CBD5E1` | `#D1D5DB` (`gray-300`) | Low-emphasis decorative text |

The retint targets text utilities only; backgrounds and borders keep their neutral greys. The admin canvas stays at paper `#F8FAFC`, while white panels are softened one step to `#FCFDFE` via `--admin-panel` so large pure-white areas do not glare. These rules are scoped to `.admin-app` and do not affect the customer storefront.

### Native type scale

`mobile/src/theme/typography.ts` defines the following React Native logical-pixel sizes and line heights:

| Token | Size / line height | Weight | Tracking |
|---|---:|---:|---:|
| Display | 34 / 42 | 700 | `-0.4px` |
| H1 | 28 / 36 | 700 | `-0.4px` |
| H2 | 24 / 32 | 700 | `-0.4px` |
| H3 | 20 / 28 | 700 | `-0.4px` |
| Title | 17 / 24 | 600 | `-0.4px` |
| Body large | 17 / 26 | 400 | `0` |
| Body | 16 / 24 | 400 | `0` |
| Body small | 14 / 22 | 400 | `0` |
| Label / label strong | 14 / 20 | 500 / 600 | `0.5px` |
| Caption | 12 / 16 | 500 | `0` |
| Micro | 11 / 14 | 500 | `0` |
| Price | 20 / 28 | 700 | `-0.4px` |
| Large price | 28 / 36 | 700 | `-0.4px` |

The native typography module also defines tracking values `-0.8px`, `1.1px` and `1.5px`, and a dynamic-type scale bounded from 0.85 to 1.5.

## Layout

### Spacing and breakpoints

The native spacing scale is based on a 4-point grid. `mobile/src/theme/spacing.ts` defines `xxs 4`, `xs 8`, `sm 12`, `md 16`, `lg 20`, `xl 24`, `xxl 32`, `xxxl 40`, `huge 48`, `massive 64` and `extreme 80` logical pixels. Its semantic values include 16px screen padding, 16px standard card padding, 20px comfortable card padding, 24px section gap, 16px group gap, 12px element gap and 8px tight gap.

The same mobile module defines semantic heights of 56px for a navigation bar and tab bar, and 72px for a sticky bar. The implemented customer tab bar uses a 46px base height plus the safe-area bottom inset.

Web classes use the Tailwind spacing scale and a `max-w-7xl` public content width. The public header is 64px high, with 16px horizontal padding. The repository does not declare custom responsive breakpoints in its Tailwind configuration; standard Tailwind breakpoint names are used by components.

### Web navigation and route surfaces

`frontend/src/components/Header.tsx` implements a sticky top header with a 64px row, compact Spargs horizontal logo, desktop navigation at `lg` and above, cart count, account/auth actions, and a mobile menu button below `lg`. The mobile menu occupies the area below the header, has a backdrop, supports Escape, and uses a dialog role. The public route layout includes the header, page transition wrapper, footer and cart toast.

The current Next.js route tree contains these public surfaces:

| Route | Current route role |
|---|---|
| `/` | Public home |
| `/products`, `/products/[slug]` | Product catalogue and product details |
| `/specials`, `/specials/[slug]` | Specials list and detail |
| `/cart` | Cart and order confirmation |
| `/nxiba`, `/nxiba/[slug]` | Nxiba catalogue and clothing product detail |
| `/fuel` | Fuel service page |
| `/stores`, `/stores/[slug]` | Store list and store detail |
| `/services` | Services page |
| `/contact`, `/careers` | Public information and contact surfaces |

The current authentication routes include login, registration, rider registration, forgot password, reset password and email verification.

Account route surfaces include account landing, profile/address book, favorites, order list, order detail, tracking and dispatch. Admin route surfaces include dashboard, banners, careers, categories, community, health, inventory, messages, orders, products, riders, specials, staff, stores and users. Operations routes include the operations landing surface, analytics and audit logs. The rider web route tree includes a rider dashboard.

### Native navigation and screen surfaces

`mobile/src/navigation/CustomerTabs.tsx` defines five customer tabs: Home, Browse, Favorites, Cart and Account. The tab pages are held in a pager; a sliding indicator follows tab selection/swipe progress; the cart tab can show a quantity badge.

`mobile/src/navigation/RootNavigator.tsx` defines onboarding/auth states, a customer branch and a rider branch. Customer stack screens include tabs, product detail, search, sale detail, auth, store picker, checkout, order placed, order detail and route explorer. Rider screens include rider home, order detail, navigation, profile, history and route explorer; the rider location gate is mounted for the rider branch.

Native feature components currently present include:

- Onboarding splash and onboarding slides.
- Home screen with banners, recommendations, specials, categories, trending/popular/new-arrival product sections and loading/empty states.
- Browse screen with search, category pills, infinite product grid, loading/error/empty states and product summary modal.
- Product detail and sale detail.
- Cart and checkout, order placed and order detail.
- Favorites, account/profile and address section.
- Store picker and search.
- Rider home, order detail, navigation/map, location gate, profile and history.
- Route explorer and shared map components.

The product specification describes additional mobile service entry points for Grocery, Nxiba and Fuel. The current customer tab list remains Home/Browse/Favorites/Cart/Account; Nxiba is available through the department switcher and Fuel through the home screen.

### Administrative and operational layout

Web admin route files use a separate admin layout and have a dashboard/section navigation component. Operations surfaces include analytics, audit logs, event feeds, metric cards, dispatch panels and map controls. The current codebase contains the related admin pages and components; their maturity and data coverage vary by route.

## Elevation & Depth

The repository contains several distinct elevation vocabularies rather than one normalized cross-platform scale.

### Shared brand recipes

The light/dark glass recipes are listed in the Colors section. They are defined centrally in `brand/tokens.ts` and consumed by the logo/theme system.

### Native elevation values

`mobile/src/theme/spacing.ts` defines five native levels. All non-zero levels use shadow color `#17211D`; the comments describe that as inherited “warm ink.”

| Level | Offset | Opacity | Radius | Android elevation |
|---|---:|---:|---:|---:|
| 0 | `0, 0` | `0` | `0` | `0` |
| 1 | `0, 1` | `0.05` | `3` | `2` |
| 2 | `0, 4` | `0.08` | `8` | `4` |
| 3 | `0, 8` | `0.12` | `16` | `8` |
| 4 | `0, 12` | `0.15` | `24` | `12` |

The same module describes level 1 as cards/grouped content, level 2 as raised navigation/floating elements, level 3 as dialogs/sheets and level 4 as toasts/dropdowns/popovers.

### Web shadows and overlays

The web product card uses a resting shadow of `0 2px 8px rgba(0,0,0,0.04)` and a faint outline; its hover style uses `0 8px 24px rgba(0,0,0,0.08)` and a stronger outline. The header uses a translucent surface and backdrop blur. Carousel controls use a white translucent background, `blur(12px)` and low-opacity shadow. Leaflet map popups use a 12px radius, `0 8px 24px rgba(0,0,0,0.12)` and `blur(16px)`.

### Gradients and animation

The mobile home uses the yellow-tinted three-stop gradient returned by `heroGradient()` in `mobile/src/theme/colors.ts`; the last stop is the theme’s primary background. Product cards use a neutral image background; product-card and navigation interactions include motion.

The web app uses `motion/react`; the mobile app uses Reanimated. The native motion module defines named spring profiles, including gentle, standard, snappy, bouncy, Apple, press and entrance springs. It defines durations of 80ms, 150ms, 240ms, 380ms, 620ms and 280ms under named tokens. The logo morph definitions range from zero duration for error to 0.6–0.8 seconds for success/service changes and 1.15 seconds for loading.

The web logo provider/gate includes reduced-motion and low-end signals. The native brand provider checks reduced motion; its current source sets `isLowEndDevice` to `false` and notes that the Expo setup has no reliable hardware-capability signal in this implementation.

## Shapes

### Radius values

`frontend/tailwind.config.ts` defines small 10px, button 12px, card 16px, extra-large 20px and pill `9999px` radii.

`mobile/src/theme/spacing.ts` defines radii of 6px, 8px, 12px, 16px, 20px, 24px, 999px and 9999px, with semantic aliases for input, button, card, sheet, modal, chip, badge, avatar, image frame and small control.

### Logo geometry

The S path is composed from SVG move, curve, line and close commands in `brand/geometry.ts`. The six horizon bars are rounded paths, each 6 units high, with widths ranging from 126 to 246 units in a 280 × 150 coordinate system. Nxiba hanger, Fuel droplet and success checkmark target paths are defined in `brand/morphs.ts`.

### Component surfaces

Web product cards have rounded image and content frames, clipped overflow and a white card surface. Native product cards use a 16px card radius, a 20px image-frame radius and a circular 94px image backing in the current `ProductCard` component. Mobile category chips, badges and selected controls use pill-style radii through semantic radius tokens.

## Components

### Buttons and purchase controls

Web uses primary navy buttons with white labels in the header login action and product-card add control. The product-card add button is a square 40–44px control with a rounded-button radius. Its cart stepper is a white outlined row containing decrement, quantity and navy increment controls. The web menu toggle has an 11 × 11px visible animated glyph inside a 44 × 44px button target.

Native product cards use an orange pill-shaped “Add +” control with dark charcoal text. The quantity stepper replaces it after adding. The mobile tab bar uses orange for the selected tab indicator and label/icon. The mobile Browse retry control uses orange fill and the current theme’s primary text color.

The actual control style therefore differs between web and native surfaces: web examples use navy/white purchase buttons, while native purchase buttons use orange/charcoal.

### Inputs and forms

The mobile Browse search field is a 44px-high rounded capsule with search icon, placeholder and clear control. It uses the active theme surface and border tokens. Web global styles set input, button, textarea and select font to inherit. For viewports under 768px, web form controls are assigned a 16px font size to prevent automatic zoom in iOS Safari.

Web includes a password-field component with a visibility toggle, auth forms and search/selection controls. Native auth, checkout, account/address and browse screens contain their own form inputs. Current input radii, colors and heights are not fully centralized in a cross-platform component token table.

### Cards and product tiles

The web `ProductCard` component uses a white card, 16px card radius, a subtle gray border/shadow, product image region, special badge, favorite control, product unit/name, price and a cart add/stepper control. Its image region is square when compact and 4:3 otherwise. Product title is clamped to two lines. Price numerals use tabular figures.

The native `ProductCard` is a two-column catalogue tile with a 270px-high card, a 132px image panel, a 94px circular image backing and an 86px product image. It includes a sale/special badge, product title, price/unit, favorite control and add/stepper action. Product images use contain sizing and a -12-degree rotation in the current implementation.

The mobile home also uses horizontal product carousels, a two-column new-arrival grid, collection pills and product-card skeletons. Browse uses category pills and an infinite product grid.

### Navigation controls

The web header is sticky and includes the compact horizontal Spargs logo, desktop links, cart, account/login/logout and a responsive menu. The mobile web menu is an overlay dialog with a backdrop and animated list entries.

The native customer bottom bar contains five icon/label pairs: Home, Browse, Saved, Cart and Account. It has a moving orange indicator, a cart badge and safe-area bottom padding. Haptics are connected to tab changes.

### Data tables and operations elements

The repository contains admin navigation, page headers, search inputs, status badges, confirmation dialogs, modals, empty/error states, operations metrics, charts, dispatch panels, event feeds and map controls. Admin route sections include products, categories, inventory, orders, riders, staff, stores, users, specials, banners, careers, community, messages and health. Operations routes include analytics and audit logs.

### Modals, drawers, notifications and feedback

Web components include a cart drawer, cart toast, auth-required modal, admin modal/confirmation dialog, empty/error states, loader, skeletons and order timeline/tracking map. Native components include product summary modal, glass toast, empty state, error boundary, skeleton cards, banner carousel and screen headers.

The web global focus rule uses a 2px primary outline with a 2px offset on `:focus-visible`. The mobile token files define hit-target values of 44, 48 and 56 logical units. Logo components distinguish decorative and labelled instances; loader components and async-state copy are defined in the web/mobile brand component trees.

### Core flows recorded in code and product documents

The route and component tree exposes these current shopper flows: onboarding and store selection; browse/search/category filtering; product detail; favorites; cart; checkout; order placed; order detail/tracking; account/profile/address management; and authentication. The rider tree exposes location permission, rider home, order detail, navigation, profile and history.

The product specification records these service-level flows:

1. **Store selection:** a selected store is persisted per account/device and determines catalogue, stock, price, hours, services and fulfilment options. Kokstad is the intended launch store.
2. **Grocery order:** Grocery products share the main basket. Checkout selects eligible delivery or pickup, validates a saved/selected/pinned address for delivery, calculates fees and totals, then confirms the order.
4. **Nxiba collection:** Nxiba uses a separate catalogue and basket. Product variants include size/colour; the stocking store is the collection location. The specified v1 fulfilment is click-and-collect.
5. **Fuel information:** Fuel provides station/grade/price information and directions. Fuel is not an order line or rider dispatch item.
6. **Payment:** the documented v1 card gateway is simulated, with cash on delivery available where configured. The product spec describes confirmation, retry and refund states without live card charges.
7. **Rider work:** riders receive store-scoped order assignments, use route/navigation surfaces, send location updates and progress order states.

These entries describe the flow recorded in repository documents and components. The spec’s presence does not establish that every step is currently implemented end to end.

## Current Implementation Notes

### Implemented surfaces and documented product direction

The web route tree currently contains public `/nxiba`, `/nxiba/[slug]` and `/fuel` surfaces. The native root navigation currently contains no dedicated Nxiba or Fuel screen routes; service-aware native screens appear as product direction in the multi-service specification.

The shared brand code defines the service-specific logo morphs and tone map. The web and native repositories both contain generated copies of brand tokens. The separate mobile theme code still contains legacy warm/green/olive palette names and values, while the app manifest identifies a dark interface.

The product specification’s recorded cart boundaries, payment simulation, store activation rules and placeholder-data handling describe product behavior. A particular page/component may be a partial implementation of those decisions.

### Placeholder and source data

The repository documentation describes the grocery catalogue as a deployment input. The product specification records that the available Checkers Sixty60-derived product imagery is development placeholder data, not Spargs photography. `GATES.md` records that an authorized catalogue dataset is needed before a clean deploy can seed production.

### Product data and unresolved specification items

The multi-service specification lists the service matrix for stores beyond Kokstad, real catalogue/Nxiba/fuel data, store coordinates/hours, support contact details and domain details as items awaiting owner confirmation. The same document records remaining implementation decisions for API contracts, variant taxonomy, store service storage and payment gateway details.

### Screenshot and evidence boundaries

The Google Stitch screenshot represents a design-tool intake dialog only. The repository’s visual evidence comes from brand files, CSS/theme definitions, SVG assets, screen components, route files and the draft product specification. The source values and implementation differences in this file are observations from those repository materials; they are not a proposed redesign or a list of future tasks.

