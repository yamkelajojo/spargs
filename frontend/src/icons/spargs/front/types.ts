/** Shared by the web and native renderers. The element schema is the same one worlds.ts uses. */
export type OpticalSize = 16 | 20 | 24 | 48;
export type Role = "line" | "bold" | "ink" | "accent" | "soft" | "accentLine" | "track" | "tint";
export type Tone = "success" | "warning" | "error" | "muted";
export type Treatment = "line" | "accent" | "duotone" | "solid";
export type Motion = "loop" | "hover" | "arrive";

export interface GlyphElement {
  /** What the shape is: decides fill, stroke and colour. */
  r: Role;
  d: string;
  /** Motion hooks. */
  p?: string;
  /** States this shape appears in. Missing means all of them. */
  s?: string[];
  /** Transform origin. */
  o?: number[];
  w?: number;
  pl?: number;
}

export interface Glyph<S extends string = string> {
  name: string;
  label: string;
  states: Record<S, { label: string; tone?: Tone }>;
  masters: Record<OpticalSize, GlyphElement[]>;
}

export const FRONT_STROKE: Record<OpticalSize, number> = { 16: 1, 20: 1.25, 24: 1.5, 48: 2.5 };

/** Which drawing a size asks for. Same thresholds as the riders and the admin worlds. */
export function frontOptical(size: number): OpticalSize {
  return size <= 18 ? 16 : size <= 22 ? 20 : size <= 36 ? 24 : 48;
}
