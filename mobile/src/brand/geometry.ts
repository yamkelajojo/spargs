// GENERATED from brand/. Do not edit. Run `npm run brand:sync`.
export type PathCommand =
  | { type: "M"; x: number; y: number }
  | { type: "L"; x: number; y: number }
  | { type: "C"; x1: number; y1: number; x2: number; y2: number; x: number; y: number }
  | { type: "Z" };

export const MARK_WIDTH = 280;
export const MARK_HEIGHT = 150;

/** Master Spargs S contour. SVG and 3D builds consume this same command list. */
export const S_SHAPE: readonly PathCommand[] = [
  { type: "M", x: 241.94, y: 19.44 },
  { type: "C", x1: 219.19, y1: 13.31, x2: 193.81, y2: 11.56, x: 169.31, y: 12.44 },
  { type: "C", x1: 128.19, y1: 13.31, x2: 95.81, y2: 21.19, x: 80.94, y: 34.31 },
  { type: "C", x1: 70.44, y1: 43.94, x2: 72.19, y2: 55.31, x: 80.94, y: 64.06 },
  { type: "C", x1: 89.69, y1: 72.81, x2: 108.06, y2: 78.06, x: 131.69, y: 85.06 },
  { type: "C", x1: 152.69, y1: 91.19, x2: 165.81, y2: 95.56, x: 164.94, y: 103.44 },
  { type: "C", x1: 164.06, y1: 114.81, x2: 141.31, y2: 124.44, x: 116.81, y: 126.19 },
  { type: "C", x1: 91.44, y1: 127.94, x2: 72.19, y2: 120.06, x: 59.94, y: 106.94 },
  { type: "L", x: 31.06, y: 129.69 },
  { type: "C", x1: 53.81, y1: 135.81, x2: 80.06, y2: 138.44, x: 108.06, y: 137.56 },
  { type: "C", x1: 145.69, y1: 136.69, x2: 178.94, y2: 130.56, x: 200.81, y: 119.19 },
  { type: "C", x1: 214.81, y1: 112.19, x2: 221.81, y2: 102.56, x: 220.06, y: 92.06 },
  { type: "C", x1: 218.31, y1: 79.81, x2: 200.81, y2: 71.94, x: 177.19, y: 64.06 },
  { type: "C", x1: 144.81, y1: 53.56, x2: 127.31, y2: 46.56, x: 127.31, y: 36.06 },
  { type: "C", x1: 127.31, y1: 25.56, x2: 144.81, y2: 18.56, x: 170.19, y: 17.69 },
  { type: "C", x1: 192.06, y1: 16.81, x2: 209.56, y2: 22.94, x: 220.06, y: 36.06 },
  { type: "Z" },
];

/** Decorative motion lines around the mark; each entry is one closed shape. */
export const MARK_LINES: readonly (readonly PathCommand[])[] = [
  [
    { type: "M", x: 41.56, y: 19.44 },
    { type: "L", x: 61.69, y: 13.31 },
    { type: "L", x: 131.69, y: 13.31 },
    { type: "L", x: 119.44, y: 20.31 },
    { type: "L", x: 38.94, y: 20.31 },
    { type: "Z" },
  ],
  [
    { type: "M", x: 21.44, y: 41.31 },
    { type: "L", x: 77.44, y: 41.31 },
    { type: "L", x: 73.94, y: 47.44 },
    { type: "L", x: 17.06, y: 47.44 },
    { type: "Z" },
  ],
  [
    { type: "M", x: 10.06, y: 69.31 },
    { type: "L", x: 86.19, y: 69.31 },
    { type: "L", x: 86.19, y: 75.44 },
    { type: "L", x: 9.19, y: 75.44 },
    { type: "Z" },
  ],
  [
    { type: "M", x: 16.19, y: 97.31 },
    { type: "L", x: 157.06, y: 97.31 },
    { type: "L", x: 161.44, y: 103.44 },
    { type: "L", x: 19.69, y: 103.44 },
    { type: "Z" },
  ],
  [
    { type: "M", x: 213.06, y: 41.31 },
    { type: "L", x: 258.56, y: 41.31 },
    { type: "L", x: 262.94, y: 47.44 },
    { type: "L", x: 216.56, y: 47.44 },
    { type: "Z" },
  ],
  [
    { type: "M", x: 209.56, y: 69.31 },
    { type: "L", x: 270.81, y: 69.31 },
    { type: "L", x: 270.81, y: 75.44 },
    { type: "L", x: 211.31, y: 75.44 },
    { type: "Z" },
  ],
  [
    { type: "M", x: 218.31, y: 97.31 },
    { type: "L", x: 264.69, y: 97.31 },
    { type: "L", x: 261.19, y: 103.44 },
    { type: "L", x: 213.94, y: 103.44 },
    { type: "Z" },
  ],
  [
    { type: "M", x: 202.56, y: 126.19 },
    { type: "L", x: 220.06, y: 122.69 },
    { type: "L", x: 244.56, y: 122.69 },
    { type: "L", x: 232.31, y: 129.69 },
    { type: "L", x: 198.19, y: 129.69 },
    { type: "Z" },
  ],
];

export function commandsToSvgPath(commands: readonly PathCommand[]): string {
  return commands
    .map((command) => {
      if (command.type === "M" || command.type === "L") return `${command.type}${command.x} ${command.y}`;
      if (command.type === "C") {
        return `C${command.x1} ${command.y1} ${command.x2} ${command.y2} ${command.x} ${command.y}`;
      }
      return "Z";
    })
    .join(" ");
}

export const S_PATH = commandsToSvgPath(S_SHAPE);
/** Motion lines as SVG paths; the old horizon-bar consumers pulse these in order. */
export const BAR_PATHS = MARK_LINES.map((line) => commandsToSvgPath(line));

/**
 * Approximate polyline length of a command list, for stroke draw-on effects
 * (strokeDasharray/strokeDashoffset). Cubic segments are sampled; the result is
 * rounded and stable across platforms.
 */
export function estimatePathLength(commands: readonly PathCommand[], samples = 8): number {
  let length = 0;
  let current: { x: number; y: number } | null = null;
  let start: { x: number; y: number } | null = null;
  const dist = (a: { x: number; y: number }, b: { x: number; y: number }) =>
    Math.hypot(a.x - b.x, a.y - b.y);

  for (const command of commands) {
    if (command.type === "M") {
      current = { x: command.x, y: command.y };
      start = current;
    } else if (command.type === "L") {
      if (current) length += dist(current, command);
      current = { x: command.x, y: command.y };
    } else if (command.type === "C") {
      if (!current) continue;
      const p0 = current;
      const p1 = { x: command.x1, y: command.y1 };
      const p2 = { x: command.x2, y: command.y2 };
      const p3 = { x: command.x, y: command.y };
      let previous = p0;
      for (let i = 1; i <= samples; i++) {
        const t = i / samples;
        const mt = 1 - t;
        const point = {
          x: mt * mt * mt * p0.x + 3 * mt * mt * t * p1.x + 3 * mt * t * t * p2.x + t * t * t * p3.x,
          y: mt * mt * mt * p0.y + 3 * mt * mt * t * p1.y + 3 * mt * t * t * p2.y + t * t * t * p3.y,
        };
        length += dist(previous, point);
        previous = point;
      }
      current = p3;
    } else if (command.type === "Z") {
      if (current && start) length += dist(current, start);
      current = start;
    }
  }
  return Math.round(length);
}

/** Master S contour length, used by stroke draw-on animations. */
export const S_PATH_LENGTH = estimatePathLength(S_SHAPE);
