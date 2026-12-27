# Spargs storefront icons

The customer-facing half of the Spargs icon family. Same grid, stroke, colours and rules as the riders and the admin worlds.

## Put them in

From the root of `yamkelajojo/spargs`:

```bash
git checkout -b spargs-storefront-icons
git apply path/to/spargs-storefront-icons.patch
cd frontend && npm uninstall @phosphor-icons/react
cd ../mobile && npm uninstall phosphor-react-native
```

The patch replaces `frontend/src/components/icons` and `mobile/src/components/shared/AppIcons.tsx`. Every name those files exported still exists with the same props, so no screen has to change.

It also makes these small edits, each easy to drop:

| File | Change |
|---|---|
| `frontend/src/app/globals.css` | Imports `spargs-front.css` |
| `frontend/src/app/(public)/page.tsx` | Service cards use the accent treatment. "We pick your order" shows a picking list |
| `frontend/src/app/(public)/services/ServicesClient.tsx` | Accent treatment, 24px |
| `frontend/src/app/(public)/fuel/FuelClient.tsx` | Paraffin gets its own lamp |
| `frontend/src/components/Header.tsx` | The cart fills when it has items |
| `frontend/src/components/OrderTimeline.tsx` | Preparing, Out for Delivery and Delivered get a picking list, your rider and a doorstep |
| `mobile/src/components/shared/DepartmentPill.tsx` | Sella and Nxiba marks replace Ionicons |
| `frontend/scripts/check-icon-system.mjs` | Checks for the Spargs icons instead of Phosphor |

No git? Copy the `frontend` and `mobile` folders over yours, then add `@import "../icons/spargs/spargs-front.css";` after the other two icon imports in `globals.css`.

## Use them

```tsx
import { CartIcon, IconTile, IconScene, FuelIcon } from "@/icons/spargs/front";

<CartIcon size={20} />                                     // follows the text colour
<CartIcon size={20} state="filled" treatment="accent" />   // brings the orange
<CartIcon size={20} title="Cart" />                        // stands alone, so it needs a name

<IconTile icon={FuelIcon} size={48} />                     // service cards
<IconTile icon={FuelIcon} shape="soft" step={2} />         // numbered steps
<IconScene icon={CartIcon} width={280} />                  // empty states
```

| Prop | Values |
|---|---|
| `size` | Any number. Up to 18 uses the 16 drawing, to 22 the 20, to 36 the 24, above that the 48 |
| `state` | Each icon has its own. TypeScript lists them. The first is the default |
| `treatment` | `line`, `accent`, `duotone`, and `solid` for filled panels |
| `motion` | `hover` (put `group` on the button or row), `loop`, `arrive` |
| `title` | Names the icon for screen readers. Leave it out when text beside it says the same |

Native takes `size`, `color`, `state`, `treatment`, `accent`, `tint` and `title`. It draws the same shapes, without motion.

## The rules

1. **One solid shape leads.** An awning, a roof, a lid, a head.
2. **Orange is the live part.** Usually the parcel: a block leaning 1 across for 3 down.
3. **Speed bars mean movement.** Nothing standing still has them.
4. **States redraw.** Each state has its own shape as well as its colour.
5. **Four drawings.** Edges are fitted to whole pixels at 16, 20, 24 and 48.
6. **Small tools stay plain.** Plus, close and chevrons carry no story.

## Add or change an icon

Drawings live in `source/icons/build/draw`. Author in 24 units; the grid fits the other sizes.

```bash
cd source && npm install
npm run build                       # writes components, SVGs, sprites, native
npx playwright install && npm run verify   # clipping, lookalikes, states, three browsers
```

## Known limits

- The browser checks used Chromium, Firefox and WebKit on Linux. WebKit is the engine inside Safari, but nobody has looked at these on an iPhone or a Mac yet.
- The native code type-checks and your test suite runs, but it has not been opened on a phone.
- Orange on white is 2.94:1, so orange never carries meaning alone.
- At 16px, icons with a status seal rely on a sign about 4px wide. Put a word beside them.
- The busiest drawings (bakkie, paraffin lamp, Sella, potjie) are best from 20px.
