// Clamp value between min and max
export function clamp(val: number, min = 0, max = 1): number {
  return Math.max(min, Math.min(max, val));
}

// Normalize a global progress [0..1] into a sub-window [start..end] -> [0..1]
export function windowProgress(p: number, start: number, end: number): number {
  if (end <= start) return p >= end ? 1 : 0;
  return clamp((p - start) / (end - start), 0, 1);
}

// Smooth cubic ease out
export function easeOutCubic(t: number): number {
  const x = clamp(t);
  return 1 - Math.pow(1 - x, 3);
}

// Smooth quintic ease out (precision studio deceleration)
export function easeOutQuint(t: number): number {
  const x = clamp(t);
  return 1 - Math.pow(1 - x, 5);
}

// Exponential ease in-out (ballistic magnetic snap)
export function easeInOutExpo(t: number): number {
  const x = clamp(t);
  if (x === 0) return 0;
  if (x === 1) return 1;
  return x < 0.5
    ? Math.pow(2, 20 * x - 10) / 2
    : (2 - Math.pow(2, -20 * x + 10)) / 2;
}

// Authentic under-damped spring physics curve (overshoots 1.0 and settles)
export function easeOutElasticSpring(t: number, damping = 0.28, frequency = 2.4): number {
  const x = clamp(t);
  if (x === 0 || x === 1) return x;
  return (
    1 -
    Math.exp(-x / damping) *
      Math.cos(frequency * Math.PI * x)
  );
}

// Back overshoot ease out
export function easeOutBack(t: number, overshoot = 1.85): number {
  const x = clamp(t);
  const c1 = overshoot;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

// Linear interpolation
export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}
