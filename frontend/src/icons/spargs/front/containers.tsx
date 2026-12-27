import { useId, type CSSProperties, type SVGProps } from "react";
import type { FrontIcon, FrontIconProps } from "./create";
import type { Motion } from "./types";

export type TileTone = "powder" | "brand" | "midnight" | "orange" | "success" | "paper";

interface Surface { fill: string; ink: string; accent?: string; edge?: string; solid?: boolean }

/** Every pair clears 4.5:1 for the ink. Orange tiles take dark ink, because white on orange is only 2.94:1. */
const SURFACES: Record<TileTone, Surface> = {
  powder: { fill: "var(--color-powder, #EDF4FB)", ink: "var(--color-primary, #00468B)" },
  paper: { fill: "#FFFFFF", ink: "var(--color-primary, #00468B)", edge: "var(--color-pale-blue, #DDEAF6)" },
  success: { fill: "#E6F4F2", ink: "#0B6E66" },
  brand: { fill: "var(--color-primary, #00468B)", ink: "#FFFFFF", solid: true },
  midnight: { fill: "var(--color-primary-dark, #002B5C)", ink: "#FFFFFF", solid: true },
  orange: { fill: "var(--color-accent, #F37021)", ink: "#0A1628", accent: "#FFFFFF", solid: true },
};

type Base = Omit<SVGProps<SVGSVGElement>, "width" | "height" | "viewBox" | "ref">;

export interface IconTileProps<S extends string = string> extends Base {
  icon: FrontIcon<S>;
  size?: number;
  state?: S;
  tone?: TileTone;
  /** Corner radius as a share of the tile. "circle" for service cards, "soft" for steps and lists. */
  shape?: "soft" | "round" | "circle";
  motion?: Motion;
  title?: string;
  /** Step number, set on the corner as in "How it works". */
  step?: number;
}

const RADIUS = { soft: 12, round: 17, circle: 24 };

/**
 * The container for service cards, steps and list rows. One SVG, so the glyph
 * keeps its proportion at every size. 32px is the floor.
 */
export function IconTile<S extends string>({ icon: Icon, size = 48, state, tone = "powder", shape = "round", motion, title, step, style, className, ...rest }: IconTileProps<S>) {
  const id = useId();
  const s = SURFACES[tone];
  const glyph = 26;
  const at = (48 - glyph) / 2;
  const props = { state, motion, size: glyph, optical: 24, x: at, y: at, treatment: s.solid ? "solid" : "accent", style: s.accent ? ({ "--rider-accent": s.accent } as CSSProperties) : undefined } as FrontIconProps<S>;
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 48 48"
      className={`spargs-tile${className ? ` ${className}` : ""}`}
      style={{ color: s.ink, flex: "none", overflow: "visible", ...style }}
      {...(title ? { role: "img", "aria-labelledby": id } : { "aria-hidden": true, focusable: false })}
      {...rest}
    >
      {title ? <title id={id}>{title}</title> : null}
      <rect x={s.edge ? 0.5 : 0} y={s.edge ? 0.5 : 0} width={s.edge ? 47 : 48} height={s.edge ? 47 : 48} rx={RADIUS[shape]} fill={s.fill} stroke={s.edge} />
      <Icon {...props} />
      {step !== undefined ? (
        <g>
          <circle cx="3.5" cy="3.5" r="10.5" fill="#FFFFFF" />
          <circle cx="3.5" cy="3.5" r="9" fill={s.solid ? "var(--color-accent, #F37021)" : "var(--color-primary, #00468B)"} />
          <text x="3.5" y="7.4" textAnchor="middle" fontSize="11" fontWeight="700" fill={s.solid ? "#0A1628" : "#FFFFFF"} fontFamily="var(--font-inter, Inter, system-ui, sans-serif)">{step}</text>
        </g>
      ) : null}
    </svg>
  );
}

export interface IconSceneProps<S extends string = string> extends Base {
  icon: FrontIcon<S>;
  width?: number;
  state?: S;
  motion?: Motion;
  title?: string;
}

const BEHIND = [[77, 135, 12], [37, 94, 36], [17, 89, 60], [17, 87, 84], [37, 95, 108]];
const AHEAD = [[201, 240, 36], [207, 260, 60], [209, 260, 84], [201, 240, 108]];
const sheared = (bars: number[][]) => bars.map(([a, b, y]) => `M${a + 4.5} ${y}H${b + 4.5}L${b} ${y + 6}H${a}Z`).join("");

/** Empty states. The 48 drawing between the bars of the mark: orange behind, pale ahead. 200 to 360px wide. */
export function IconScene<S extends string>({ icon: Icon, width = 280, state, motion, title, className, ...rest }: IconSceneProps<S>) {
  const id = useId();
  const props = { state, motion, size: 116, optical: 48, x: 84, y: 20, treatment: "duotone" } as FrontIconProps<S>;
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={width}
      height={(width * 150) / 280}
      viewBox="0 0 280 150"
      className={`spargs-rider spargs-scene${className ? ` ${className}` : ""}`}
      data-treatment="duotone"
      {...(title ? { role: "img", "aria-labelledby": id } : { "aria-hidden": true, focusable: false })}
      {...rest}
    >
      {title ? <title id={id}>{title}</title> : null}
      <path d={sheared(AHEAD)} fill="var(--rider-tint, #DDEAF6)" />
      <path d={sheared(BEHIND)} fill="var(--rider-accent, #F37021)" />
      <Icon {...props} />
    </svg>
  );
}
