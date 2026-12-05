# Spargs brand module

`brand/` is the canonical source for Spargs colors, logo geometry, and state morphs.
The web and mobile app copies, plus the web CSS variables, are generated outputs.

Run `npm run brand:sync` after editing canonical brand files. Run `npm run brand:check`
to find generated files that have drifted. Never edit files under `frontend/src/brand/`,
`mobile/src/brand/`, or `frontend/src/app/brand.css` by hand.

The mark supports eight themes and nine display variants. Its seven states are `idle`,
`nxiba`, `fuel`, `express`, `loading`, `success`, and `error`. The shared tone map
supplies loading, error, empty, and success copy for each retail context. Motion-aware
components use a single gate for reduced motion and device capability; when motion is
disabled, the mark remains visible and status copy remains available to assistive tech.

The mark geometry is an SVG path plus six horizon bars. Interpolation uses
`d3-interpolate-path`, and the morph table carries each state's duration, easing,
and horizon-bar behavior. Product routes must not infer a transaction from a logo
state; in particular, the Fuel state describes price information and Express pump
collection only.
