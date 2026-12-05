/**
 * Canna Collective emblem geometry.
 *
 * An eight-lobed botanical rosette with an eight-point star cut out of the
 * centre. The path is generated from circle intersections rather than drawn by
 * hand so every lobe is identical at any size — the same geometry drives the
 * logo, the favicon, the app icons and the loading spinner.
 *
 * Local origin is (0, 0); the outer silhouette spans roughly ±31 units, which
 * is why the viewBox is -32 -32 64 64.
 */
export const CANNA_EMBLEM_VIEWBOX = '-32 -32 64 64';

export const CANNA_EMBLEM_PATH =
  'M -9.34 -22.55 A 9.4 9.4 0 1 1 9.34 -22.55 A 9.4 9.4 0 1 1 22.55 -9.34 A 9.4 9.4 0 1 1 22.55 9.34 A 9.4 9.4 0 1 1 9.34 22.55 A 9.4 9.4 0 1 1 -9.34 22.55 A 9.4 9.4 0 1 1 -22.55 9.34 A 9.4 9.4 0 1 1 -22.55 -9.34 A 9.4 9.4 0 1 1 -9.34 -22.55 Z ' +
  'M -3.9 -9.42 L -1.56 -14.11 Q 0 -18.6 1.56 -14.11 L 3.9 -9.42 L 8.88 -11.08 Q 13.15 -13.15 11.08 -8.88 L 9.42 -3.9 L 14.11 -1.56 Q 18.6 0 14.11 1.56 L 9.42 3.9 L 11.08 8.88 Q 13.15 13.15 8.88 11.08 L 3.9 9.42 L 1.56 14.11 Q 0 18.6 -1.56 14.11 L -3.9 9.42 L -8.88 11.08 Q -13.15 13.15 -11.08 8.88 L -9.42 3.9 L -14.11 1.56 Q -18.6 0 -14.11 -1.56 L -9.42 -3.9 L -11.08 -8.88 Q -13.15 -13.15 -8.88 -11.08 L -3.9 -9.42 Z';

/** Radius of the bronze seed at the heart of the star cut-out. */
export const CANNA_EMBLEM_SEED_RADIUS = 3.2;
