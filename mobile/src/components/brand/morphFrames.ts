import { getMorphInterpolator, type BrandState } from '../../brand/morphs';

const cache = new Map<string, string[]>();

/**
 * Pre-computes the SVG `d` path for every frame of a brand-state morph.
 * Reanimated drives the frame index; the heavy path interpolation happens once
 * here instead of on every animation frame.
 */
export function buildMorphFrames(from: BrandState, to: BrandState, frameCount = 18): string[] {
  const key = `${from}->${to}:${frameCount}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const interpolate = getMorphInterpolator(from, to);
  const frames = Array.from({ length: frameCount + 1 }, (_, i) => interpolate(i / frameCount));
  cache.set(key, frames);
  return frames;
}
