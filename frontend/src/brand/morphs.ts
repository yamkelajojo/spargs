// GENERATED from brand/. Do not edit. Run `npm run brand:sync`.
import { commandsToSvgPath, S_PATH, S_SHAPE, type PathCommand } from "./geometry";
import { interpolatePath } from "d3-interpolate-path";

export type BrandState =
  | "idle"      // Default: S + bars, full color
  | "nxiba"     // Clothing department: S morphs toward hanger motif
  | "sella"     // Liquor department: S morphs toward bottle motif
  | "fuel"      // Fuel station: S morphs toward drop motif
  | "express"   // 24-hour: simplified minim for small sizes
  | "loading"   // Draw-on animation, bars pulse
  | "success"   // Checkmark morph + settle pop
  | "error";    // Desaturated, static

export type BarsBehavior = "visible" | "fade-20" | "hidden" | "sunrise-pulse" | "fade-out";

export interface MorphConfig {
  id: BrandState;
  label: string;
  department: string;
  description: string;
  commands: readonly PathCommand[];
  path: string;
  barsBehavior: BarsBehavior;
  barsTargetOpacity: number;
  duration: number;
  ease: string;
}

/**
 * NXIBA HANGER MOTIF (14 anchor commands — non-self-intersecting closed contour)
 * Optical zone: x 20..260, y 6..138 (centered x=140).
 * Anchor mapping to Master S_SHAPE:
 *   A0  (164, 24) -> maps to S top-right tip (249, 12)
 *   A1  (136,  6) -> maps to S upper arch crest (168, 0)
 *   A2  (112, 28) -> maps to S upper-left outer bend (55, 22)
 *   A3  (128, 40) -> maps to S left outer shoulder (28, 64)
 *   A4  (141, 22) -> inner hook crown
 *   A5  (146, 38) -> inner hook drop
 *   A6  (130, 56) -> neck transition to left shoulder
 *   A7  ( 28,112) -> left sloping shoulder -> maps to S lower-left curve
 *   A8  ( 32,134) -> left base corner -> maps to S bottom-left foot (0, 138)
 *   A9  (140,134) -> horizontal garment crossbar midpoint -> maps to S bottom belly (80, 150)
 *   A10 (248,134) -> right base corner -> maps to S lower-right sweep (197, 126)
 *   A11 (252,112) -> right outer shoulder corner -> maps to S right flank (229, 81)
 *   A12 (150, 56) -> right sloping shoulder back to neck -> maps to S inner spine
 *   A13 (164, 24) -> closes cleanly to hook upper-right tip
 */
export const NXIBA_COMMANDS: readonly PathCommand[] = [
  { type: "M", x: 164, y: 24 },
  { type: "C", x1: 162, y1: 11, x2: 150, y2: 5, x: 136, y: 6 },
  { type: "C", x1: 120, y1: 7, x2: 110, y2: 17, x: 112, y: 31 },
  { type: "C", x1: 113, y1: 40, x2: 122, y2: 44, x: 128, y: 39 },
  { type: "C", x1: 127, y1: 29, x2: 132, y2: 22, x: 141, y: 22 },
  { type: "C", x1: 148, y1: 22, x2: 150, y2: 30, x: 145, y: 39 },
  { type: "C", x1: 141, y1: 46, x2: 135, y2: 52, x: 128, y: 57 },
  { type: "C", x1: 96, y1: 74, x2: 60, y2: 94, x: 28, y: 112 },
  { type: "C", x1: 18, y1: 118, x2: 20, y2: 134, x: 34, y: 134 },
  { type: "C", x1: 74, y1: 134, x2: 108, y2: 134, x: 140, y: 134 },
  { type: "C", x1: 172, y1: 134, x2: 206, y2: 134, x: 246, y: 134 },
  { type: "C", x1: 260, y1: 134, x2: 262, y2: 118, x: 252, y: 112 },
  { type: "C", x1: 220, y1: 94, x2: 184, y2: 74, x: 152, y: 57 },
  { type: "C", x1: 160, y1: 48, x2: 166, y2: 36, x: 164, y: 24 },
  { type: "Z" },
];

/**
 * SELLA BOTTLE MOTIF (16 commands — tall liquor bottle silhouette)
 * Optical zone: x 100..180, y 6..142 (centered x=140).
 * Anchor mapping to Master S_SHAPE:
 *   A0  (130,  6) -> cap top-left -> maps to S upper-left arch return
 *   A1  (150,  6) -> cap top-right -> maps to S top-right tip
 *   A2  (150, 16) -> cap lip right
 *   A3  (146, 26) -> neck right
 *   A4  (146, 52) -> neck base right
 *   A5  (172, 72) -> right shoulder swell -> maps to S right flank
 *   A6  (180,128) -> body right flank
 *   A7  (168,141) -> base right corner -> maps to S lower-right sweep
 *   A8  (112,141) -> base left corner -> maps to S bottom-left foot
 *   A9  (100,128) -> body left flank
 *   A10 (108, 72) -> left shoulder swell -> maps to S left curve
 *   A11 (134, 52) -> neck base left
 *   A12 (134, 26) -> neck left
 *   A13 (130, 16) -> cap lip left
 *   A14 (130,  6) -> closes cleanly to cap top-left
 */
export const SELLA_COMMANDS: readonly PathCommand[] = [
  { type: "M", x: 130, y: 6 },
  { type: "C", x1: 136, y1: 6, x2: 144, y2: 6, x: 150, y: 6 },
  { type: "C", x1: 152, y1: 10, x2: 152, y2: 14, x: 150, y: 16 },
  { type: "C", x1: 148, y1: 18, x2: 146, y2: 20, x: 146, y: 26 },
  { type: "C", x1: 146, y1: 36, x2: 146, y2: 44, x: 146, y: 52 },
  { type: "C", x1: 146, y1: 60, x2: 168, y2: 62, x: 172, y: 72 },
  { type: "C", x1: 180, y1: 82, x2: 180, y2: 100, x: 180, y: 128 },
  { type: "C", x1: 180, y1: 136, x2: 176, y2: 140, x: 168, y: 141 },
  { type: "C", x1: 152, y1: 142, x2: 128, y2: 142, x: 112, y: 141 },
  { type: "C", x1: 104, y1: 140, x2: 100, y2: 136, x: 100, y: 128 },
  { type: "C", x1: 100, y1: 100, x2: 100, y2: 82, x: 108, y: 72 },
  { type: "C", x1: 112, y1: 62, x2: 134, y2: 60, x: 134, y: 52 },
  { type: "C", x1: 134, y1: 44, x2: 134, y2: 36, x: 134, y: 26 },
  { type: "C", x1: 134, y1: 20, x2: 132, y2: 18, x: 130, y: 16 },
  { type: "C", x1: 128, y1: 14, x2: 128, y2: 10, x: 130, y: 6 },
  { type: "Z" },
];

/**
 * FUEL DROP MOTIF (14 anchor commands — dynamic forward-leaning droplet)
 * Optical zone: x 82..198, y 6..144 (centered x=140).
 * Anchor mapping to Master S_SHAPE:
 *   A0  (152, 16) -> maps to S top-right tip (249, 12)
 *   A1  (140,  6) -> droplet apex -> maps to S upper arch crest
 *   A2  (124, 28) -> upper-left concave neck
 *   A3  (102, 60) -> mid-left sweep
 *   A4  ( 84, 92) -> left shoulder swell -> maps to S left curve
 *   A5  ( 88,120) -> lower-left belly
 *   A6  (112,140) -> lower-left keel
 *   A7  (140,144) -> bottom center keel -> maps to S bottom sweep
 *   A8  (168,140) -> lower-right keel
 *   A9  (192,120) -> lower-right belly
 *   A10 (196, 92) -> right shoulder swell -> maps to S right flank
 *   A11 (178, 60) -> mid-right concave rise
 *   A12 (158, 28) -> upper-right neck
 *   A13 (152, 16) -> closes cleanly to apex shoulder
 */
export const FUEL_COMMANDS: readonly PathCommand[] = [
  { type: "M", x: 152, y: 16 },
  { type: "C", x1: 147, y1: 9, x2: 143, y2: 6, x: 140, y: 6 },
  { type: "C", x1: 136, y1: 6, x2: 130, y2: 16, x: 122, y: 30 },
  { type: "C", x1: 112, y1: 46, x2: 100, y2: 64, x: 90, y: 80 },
  { type: "C", x1: 82, y1: 94, x2: 80, y2: 108, x: 86, y: 120 },
  { type: "C", x1: 93, y1: 132, x2: 106, y2: 140, x: 122, y: 143 },
  { type: "C", x1: 132, y1: 145, x2: 148, y2: 145, x: 158, y: 143 },
  { type: "C", x1: 174, y1: 140, x2: 187, y2: 132, x: 194, y: 120 },
  { type: "C", x1: 200, y1: 108, x2: 198, y2: 94, x: 190, y: 80 },
  { type: "C", x1: 180, y1: 64, x2: 168, y2: 46, x: 158, y: 30 },
  { type: "C", x1: 155, y1: 24, x2: 154, y2: 20, x: 152, y: 16 },
  { type: "Z" },
];

/**
 * 24-HOUR EXPRESS MINIM S (14 anchor commands — high-contrast small-size emblem)
 * Tighter compact proportions (x 52..228, y 10..140) with thicker stroke weight
 * so the Spargs mark stays crisp at 18px–24px mobile UI badges.
 *   A0 (218, 20) -> maps directly to Master S top-right (249, 12), shapeIndex: 0
 */
export const EXPRESS_COMMANDS: readonly PathCommand[] = [
  { type: "M", x: 218, y: 20 },
  { type: "C", x1: 198, y1: 12, x2: 176, y2: 10, x: 148, y: 10 },
  { type: "C", x1: 108, y1: 10, x2: 74, y2: 24, x: 64, y: 48 },
  { type: "C", x1: 56, y1: 68, x2: 70, y2: 84, x: 104, y: 92 },
  { type: "C", x1: 134, y1: 99, x2: 152, y2: 104, x: 150, y: 112 },
  { type: "C", x1: 148, y1: 120, x2: 126, y2: 124, x: 96, y: 122 },
  { type: "C", x1: 78, y1: 121, x2: 64, y2: 116, x: 54, y: 110 },
  { type: "L", x: 48, y: 130 },
  { type: "C", x1: 66, y1: 138, x2: 92, y2: 142, x: 124, y: 142 },
  { type: "C", x1: 170, y1: 142, x2: 206, y2: 128, x: 214, y: 102 },
  { type: "C", x1: 222, y1: 78, x2: 204, y2: 64, x: 166, y: 55 },
  { type: "C", x1: 138, y1: 48, x2: 124, y2: 43, x: 126, y: 36 },
  { type: "C", x1: 128, y1: 29, x2: 148, y2: 26, x: 172, y: 28 },
  { type: "C", x1: 190, y1: 29, x2: 204, y2: 34, x: 214, y: 40 },
  { type: "L", x: 226, y: 22 },
  { type: "Z" },
];

/**
 * SUCCESS CHECKMARK RIBBON (14 anchor commands — geometric confirmation tick)
 * Optical zone: x 52..234, y 18..134.
 * Anchor mapping to Master S_SHAPE:
 *   A0  (218, 20) -> upper-right bevel tip -> maps to S top-right (249, 12)
 *   A1  (186, 50) -> upper-right arm midpoint (invisible optical anchor)
 *   A2  (150, 82) -> inner right sweep
 *   A3  (116,108) -> inner checkmark vertex
 *   A4  ( 92, 86) -> inner short arm midpoint
 *   A5  ( 68, 66) -> left wing tip top
 *   A6  ( 52, 80) -> left wing rounded edge -> maps to S left flank
 *   A7  ( 80,108) -> outer short arm midpoint
 *   A8  (108,132) -> bottom checkmark vertex -> maps to S bottom sweep
 *   A9  (126,132) -> bottom bevel turn
 *   A10 (164, 98) -> outer long arm lower midpoint
 *   A11 (200, 64) -> outer long arm upper midpoint
 *   A12 (232, 34) -> outer right tip -> maps to S top-right serif return
 */
export const SUCCESS_COMMANDS: readonly PathCommand[] = [
  { type: "M", x: 218, y: 20 },
  { type: "C", x1: 206, y1: 31, x2: 196, y2: 40, x: 184, y: 52 },
  { type: "C", x1: 166, y1: 68, x2: 148, y2: 84, x: 132, y: 98 },
  { type: "C", x1: 124, y1: 105, x2: 118, y2: 108, x: 113, y: 104 },
  { type: "C", x1: 102, y1: 95, x2: 92, y2: 86, x: 82, y: 76 },
  { type: "C", x1: 74, y1: 69, x2: 68, y2: 65, x: 63, y: 68 },
  { type: "C", x1: 56, y1: 72, x2: 52, y2: 78, x: 56, y: 84 },
  { type: "C", x1: 70, y1: 98, x2: 86, y2: 114, x: 104, y: 130 },
  { type: "C", x1: 112, y1: 137, x2: 122, y2: 137, x: 130, y: 130 },
  { type: "C", x1: 152, y1: 110, x2: 174, y2: 90, x: 194, y: 70 },
  { type: "C", x1: 210, y1: 55, x2: 222, y2: 44, x: 232, y: 34 },
  { type: "C", x1: 236, y1: 29, x2: 226, y2: 14, x: 218, y: 20 },
  { type: "Z" },
];

export const MORPH_TARGETS: Record<BrandState, MorphConfig> = {
  idle: {
    id: "idle",
    label: "Idle / Supermarket",
    department: "Spargs Supermarket",
    description: "Master Spargs S + motion lines in full heritage navy & sunrise orange.",
    commands: S_SHAPE,
    path: S_PATH,
    duration: 0.72,
    ease: "power3.inOut",
    barsBehavior: "visible",
    barsTargetOpacity: 1,
  },
  nxiba: {
    id: "nxiba",
    label: "Nxiba Clothing",
    department: "Nxiba Apparel",
    description: "S morphs smoothly into the sculpted Nxiba garment hanger; bars soften to 20%.",
    commands: NXIBA_COMMANDS,
    path: commandsToSvgPath(NXIBA_COMMANDS),
    duration: 0.8,
    ease: "power3.inOut",
    barsBehavior: "fade-20",
    barsTargetOpacity: 0.2,
  },
  sella: {
    id: "sella",
    label: "Sella Liquor",
    department: "Sella Bottle Store",
    description: "S flows into a sculpted bottle silhouette for the Sella liquor department; motion lines clear.",
    commands: SELLA_COMMANDS,
    path: commandsToSvgPath(SELLA_COMMANDS),
    duration: 0.75,
    ease: "power3.inOut",
    barsBehavior: "hidden",
    barsTargetOpacity: 0,
  },
  fuel: {
    id: "fuel",
    label: "Spargs Fuel",
    department: "Spargs Forecourt",
    description: "S consolidates into an aerodynamic fuel droplet in deep tinted navy.",
    commands: FUEL_COMMANDS,
    path: commandsToSvgPath(FUEL_COMMANDS),
    duration: 0.8,
    ease: "power2.inOut",
    barsBehavior: "fade-20",
    barsTargetOpacity: 0.2,
  },
  express: {
    id: "express",
    label: "24h Express",
    department: "Spargs 24-Hour Express",
    description: "High-legibility geometric Minim S with zero animation delay for compact sizes.",
    commands: EXPRESS_COMMANDS,
    path: commandsToSvgPath(EXPRESS_COMMANDS),
    duration: 0,
    ease: "none",
    barsBehavior: "hidden",
    barsTargetOpacity: 0,
  },
  loading: {
    id: "loading",
    label: "Loading / Draw-On",
    department: "System Sync",
    description: "Phase 1 stroke-dasharray draw-on followed by staggered 6-bar sunrise pulse.",
    commands: S_SHAPE,
    path: S_PATH,
    duration: 1.15,
    ease: "power2.inOut",
    barsBehavior: "sunrise-pulse",
    barsTargetOpacity: 1,
  },
  success: {
    id: "success",
    label: "Success / Confirmed",
    department: "Order Confirmed",
    description: "Bars clear out as S morphs into a crisp confirmation checkmark with settle pop.",
    commands: SUCCESS_COMMANDS,
    path: commandsToSvgPath(SUCCESS_COMMANDS),
    duration: 0.6,
    ease: "back.out(1.25)",
    barsBehavior: "fade-out",
    barsTargetOpacity: 0,
  },
  error: {
    id: "error",
    label: "Error / Offline",
    department: "Graceful Fallback",
    description: "Desaturated static Master S — zero motion, calm visual anchor when offline.",
    commands: S_SHAPE,
    path: S_PATH,
    duration: 0,
    ease: "none",
    barsBehavior: "hidden",
    barsTargetOpacity: 0,
  },
};

export const BRAND_STATE_LIST: readonly BrandState[] = [
  "idle",
  "nxiba",
  "sella",
  "fuel",
  "express",
  "loading",
  "success",
  "error",
];

/**
 * Calibration record from the upstream brand study behind these morphs. Each
 * target was tested at shapeIndex 0, 1 and 2 against the master S to remove
 * mid-morph rotation; these are the winners and the reason. Do not "tidy" a
 * shapeIndex without re-running that comparison.
 */
export interface MorphCalibration {
  shapeIndex: 0 | 1 | 2;
  map: "position" | "complexity" | "size";
  type: "rotational" | "linear";
  notes: string;
}

export const MORPH_CALIBRATION: Record<BrandState, MorphCalibration> = {
  idle: {
    shapeIndex: 0,
    map: "position",
    type: "rotational",
    notes: "Master S anchor 0 sits at the top-right tip (249,12); rotational return prevents waist pinch.",
  },
  nxiba: {
    shapeIndex: 0,
    map: "position",
    type: "rotational",
    notes: "Hanger hook upper-right (164,24) aligns with S top-right (249,12); index 1 twists the collar 45°.",
  },
  sella: {
    shapeIndex: 0,
    map: "position",
    type: "rotational",
    notes: "Bottle cap top-right aligns with the S top-right tip; rotational return keeps the neck from pinching.",
  },
  fuel: {
    shapeIndex: 1,
    map: "position",
    type: "rotational",
    notes: "Index 1 aligns the droplet apex with the S upper arch crest for vertical consolidation without spin.",
  },
  express: {
    shapeIndex: 0,
    map: "position",
    type: "linear",
    notes: "Direct 1:1 minim topology snap; linear mapping preserves the italic S spine cleanly.",
  },
  loading: {
    shapeIndex: 0,
    map: "position",
    type: "rotational",
    notes: "Stroke-dasharray draw-on on the exact master S path + staggered motion-line pulse.",
  },
  success: {
    shapeIndex: 0,
    map: "position",
    type: "rotational",
    notes: "Checkmark upper-right tip (218,20) maps to S tip (249,12); zero kink at the vertex.",
  },
  error: {
    shapeIndex: 0,
    map: "position",
    type: "linear",
    notes: "Static desaturated master S; zero motion, instant snap to slate gray.",
  },
};


const cache = new Map<string, (t: number) => string>();

export function getMorphInterpolator(from: BrandState, to: BrandState): (t: number) => string {
  const key = `${from}->${to}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const fn =
    from === to
      ? () => MORPH_TARGETS[from].path
      : (interpolatePath(MORPH_TARGETS[from].path, MORPH_TARGETS[to].path) as (t: number) => string);
  cache.set(key, fn);
  return fn;
}

const EASE_CURVES: Record<string, [number, number, number, number]> = {
  "none": [0, 0, 1, 1],
  "power2.inOut": [0.4, 0, 0.2, 1],
  "power2.out": [0, 0, 0.2, 1],
  "power2.in": [0.4, 0, 1, 1],
  "power3.inOut": [0.65, 0, 0.35, 1],
  "sine.inOut": [0.37, 0, 0.63, 1],
  "back.out(1.25)": [0.34, 1.56, 0.64, 1],
  "elastic.out(1, 0.55)": [0.16, 1, 0.3, 1],
};

export function resolveEase(ease: string): [number, number, number, number] {
  return EASE_CURVES[ease] ?? [0.16, 1, 0.3, 1];
}
