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
  { type: "M", x: 249, y: 12 },
  { type: "C", x1: 226, y1: 4, x2: 199, y2: 0, x: 168, y: 0 },
  { type: "C", x1: 123, y1: 0, x2: 82, y2: 7, x: 55, y: 22 },
  { type: "C", x1: 34, y1: 34, x2: 25, y2: 49, x: 28, y: 64 },
  { type: "C", x1: 31, y1: 79, x2: 49, y2: 87, x: 84, y: 96 },
  { type: "C", x1: 114, y1: 103, x2: 128, y2: 108, x: 126, y: 117 },
  { type: "C", x1: 124, y1: 128, x2: 103, y2: 134, x: 72, y: 134 },
  { type: "C", x1: 42, y1: 134, x2: 18, y2: 127, x: 2, y: 115 },
  { type: "L", x: 0, y: 138 },
  { type: "C", x1: 19, y1: 146, x2: 47, y2: 150, x: 80, y: 150 },
  { type: "C", x1: 126, y1: 150, x2: 168, y2: 142, x: 197, y: 126 },
  { type: "C", x1: 222, y1: 112, x2: 234, y2: 96, x: 229, y: 81 },
  { type: "C", x1: 224, y1: 66, x2: 201, y2: 57, x: 167, y: 48 },
  { type: "C", x1: 139, y1: 40, x2: 126, y2: 34, x: 128, y: 26 },
  { type: "C", x1: 130, y1: 18, x2: 150, y2: 14, x: 176, y: 14 },
  { type: "C", x1: 205, y1: 14, x2: 231, y2: 22, x: 249, y: 34 },
  { type: "L", x: 274, y: 14 },
  { type: "Z" },
];

export interface HorizonBar {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Widths swell toward the optical centre, contained by a 280 × 150 oval. */
export const HORIZON_BARS: readonly HorizonBar[] = [
  { x: 77, y: 7, width: 126, height: 6 },
  { x: 39, y: 30, width: 202, height: 6 },
  { x: 23, y: 53, width: 234, height: 6 },
  { x: 17, y: 76, width: 246, height: 6 },
  { x: 31, y: 99, width: 218, height: 6 },
  { x: 70, y: 122, width: 140, height: 6 },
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

export function roundedBarCommands(bar: HorizonBar): PathCommand[] {
  const radius = bar.height / 2;
  const right = bar.x + bar.width;
  const bottom = bar.y + bar.height;
  return [
    { type: "M", x: bar.x + radius, y: bar.y },
    { type: "L", x: right - radius, y: bar.y },
    { type: "C", x1: right - radius / 2, y1: bar.y, x2: right, y2: bar.y + radius / 2, x: right, y: bar.y + radius },
    { type: "C", x1: right, y1: bar.y + radius * 1.5, x2: right - radius / 2, y2: bottom, x: right - radius, y: bottom },
    { type: "L", x: bar.x + radius, y: bottom },
    { type: "C", x1: bar.x + radius / 2, y1: bottom, x2: bar.x, y2: bar.y + radius * 1.5, x: bar.x, y: bar.y + radius },
    { type: "C", x1: bar.x, y1: bar.y + radius / 2, x2: bar.x + radius / 2, y2: bar.y, x: bar.x + radius, y: bar.y },
    { type: "Z" },
  ];
}

export const S_PATH = commandsToSvgPath(S_SHAPE);
export const BAR_PATHS = HORIZON_BARS.map((bar) => commandsToSvgPath(roundedBarCommands(bar)));
