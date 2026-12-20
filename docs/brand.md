# Spargs brand module

`brand/` is the canonical source for Spargs colors, logo geometry, and state morphs.
The web and mobile app copies, plus the web CSS variables, are generated outputs.

Run `npm run brand:sync` after editing canonical brand files. Run `npm run brand:check`
to find generated files that have drifted. Never edit files under `frontend/src/brand/`,
`mobile/src/brand/`, or `frontend/src/app/brand.css` by hand.

The mark supports eight themes and nine display variants. Its seven states are `idle`,
`nxiba`, `sella`, `fuel`, `loading`, `success`, and `error`. The shared tone map
supplies loading, error, empty, and success copy for each retail context. Motion-aware
components use a single gate for reduced motion and device capability; when motion is
disabled, the mark remains visible and status copy remains available to assistive tech.

The mark geometry is an SVG path plus six horizon bars. Interpolation uses
`d3-interpolate-path`, and the morph table carries each state's duration, easing,
and horizon-bar behavior. Product routes must not infer a transaction from a logo
state; in particular, the Fuel state describes price information only.

## Upstream design references

The mark and its retail states were developed from two Spargs brand studies (a
Next.js brand studio and a Vite retail prototype). We vendor only the
presentational parts as design references:

- **Adopted**: palette, themes and variants, the tone map, logo geometry and
  department morphs, glass surface recipes, logo safe zones, the morph
  calibration notes, and the department → brand state mapping.
- **Not adopted**: the Three.js/GLSL/PBR renderers, GLB export, the
  transition-history state machine, and the prototype's demo screens. Brand
  stays presentational and build-time; there is no runtime brand API.
