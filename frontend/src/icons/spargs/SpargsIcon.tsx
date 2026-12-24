import { useId, type ReactNode, type SVGProps } from "react";
import { BOLD, STROKE, WORLD_DATA, type Element, type WorldName } from "./worlds";
import { opticalSize } from "./RiderIcon";

export type { WorldName };
export type WorldTreatment = "line" | "accent" | "duotone";
export type WorldMotion = "loop" | "hover" | "arrive";
type Paint = WorldTreatment | "solid";
type OpticalSize = 16 | 20 | 24 | 48;

interface CommonProps extends Omit<SVGProps<SVGSVGElement>, "width" | "height" | "viewBox" | "name"> {
  name: WorldName;
  /** One of the world's own states. Defaults to its first. */
  state?: string;
  motion?: WorldMotion;
  /** Accessible name. Leave it out when visible text already says the same thing. */
  title?: string;
}

const DISC = "M24 0a24 24 0 1 1 0 48 24 24 0 0 1 0-48Z";

const defaultState = (name: WorldName) => Object.keys(WORLD_DATA[name].states)[0];

function visible(list: Element[], state: string, paint: Paint, motion: boolean) {
  return list.filter(
    (e) => (!e.s || e.s.includes(state)) && !e.x?.includes(state) && (motion || !e.m) && (e.r !== "tint" || paint === "duotone") && (!e.t || e.t === (paint === "line" ? "line" : "color")),
  );
}

function Parts({ name, size, state, paint, motion = false, skip }: { name: WorldName; size: OpticalSize; state: string; paint: Paint; motion?: boolean; skip?: string }) {
  const flat = paint === "line";
  const accent = flat ? "currentColor" : "var(--rider-accent, #F37021)";
  const soft = flat ? "currentColor" : "var(--rider-accent-soft, #FF8538)";
  return (
    <>
      {visible(WORLD_DATA[name].masters[size], state, paint, motion)
        .filter((e) => !skip || !e.p?.split(" ").includes(skip))
        .map((e, i) => {
          const fill =
            e.r === "ink" || e.r === "track" ? "currentColor" : e.r === "accent" ? accent : e.r === "soft" ? soft : e.r === "tint" ? "var(--rider-tint, #DDEAF6)" : undefined;
          return (
            <path
              key={`${state}-${i}`}
              className={e.p?.split(" ").map((p) => `p-${p}`).join(" ")}
              d={e.d}
              fill={fill}
              fillOpacity={e.r === "track" ? 0.24 : undefined}
              stroke={fill ? "none" : e.r === "accentLine" ? accent : undefined}
              strokeWidth={e.w ?? (e.r === "bold" && BOLD[size] !== STROKE[size] ? BOLD[size] : undefined)}
              fillRule={e.e ? "evenodd" : undefined}
              strokeDasharray={e.dash}
              pathLength={e.pl}
              style={e.o ? { transformOrigin: `${e.o[0]}px ${e.o[1]}px` } : undefined}
            />
          );
        })}
    </>
  );
}

function Frame({ name, state, paint, motion, title, className, box, weight, children, ...rest }: CommonProps & {
  state: string; paint: Paint; box: string; weight: number; width: number; height: number; children: ReactNode;
}) {
  const id = useId();
  const tone = WORLD_DATA[name].states[state]?.tone;
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={box}
      fill="none"
      stroke="currentColor"
      strokeWidth={weight}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`spargs-rider spargs-world sx-${name}${className ? ` ${className}` : ""}`}
      data-treatment={paint}
      data-state={state}
      data-tone={tone}
      data-motion={motion}
      {...(title ? { role: "img", "aria-labelledby": id } : { "aria-hidden": true, focusable: false })}
      {...rest}
    >
      {title ? <title id={id}>{title}</title> : null}
      {children}
    </svg>
  );
}

export interface SpargsIconProps extends CommonProps {
  size?: number;
  treatment?: WorldTreatment;
  /** Forces a master regardless of size. For documentation and print, not product UI. */
  optical?: OpticalSize;
}

/** Any of the eleven worlds as a glyph. The drawing is chosen from the size you ask for. */
export function SpargsIcon({ name, size = 20, treatment = "line", optical = opticalSize(size), state = defaultState(name), motion, ...rest }: SpargsIconProps) {
  const master: OpticalSize = treatment === "duotone" && optical < 24 ? 24 : optical;
  return (
    <Frame name={name} state={state} paint={treatment} motion={motion} box={`0 0 ${master} ${master}`} width={size} height={size} weight={STROKE[master]} {...rest}>
      <g className="sx-all">
        <Parts name={name} size={master} state={state} paint={treatment} motion={!!motion} />
      </g>
    </Frame>
  );
}

export interface SpargsBadgeProps extends CommonProps {
  size?: number;
  tone?: "soft" | "solid";
}

/** Circular container: the 24 drawing at 1.4×, so the line weight matches the rider badge. */
export function SpargsBadge({ name, size = 48, tone = "soft", state = defaultState(name), motion, style, ...rest }: SpargsBadgeProps) {
  const solid = tone === "solid";
  return (
    <Frame name={name} state={state} paint={solid ? "solid" : "accent"} motion={motion} box="0 0 48 48" width={size} height={size} weight={STROKE[24]}
      style={{ color: solid ? "#fff" : undefined, ...style }} {...rest}>
      <path className="sp-disc" d={DISC} fill="var(--rider-disc, #DDEAF6)" stroke="none" />
      <svg x="7.2" y="7.2" width="33.6" height="33.6" viewBox="0 0 24 24">
        <g className="sx-all">
          <Parts name={name} size={24} state={state} paint={solid ? "solid" : "accent"} motion={!!motion} />
        </g>
      </svg>
    </Frame>
  );
}

export interface SpargsSceneProps extends CommonProps {
  width?: number;
}

const sheared = (bars: number[][]) => bars.map(([a, b, y]) => `M${a + 4.5} ${y}H${b + 4.5}L${b} ${y + 6}H${a}Z`).join("");

/** Empty states: the hero drawing between the mark's six bars, orange behind and pale ahead. */
export function SpargsScene({ name, width = 280, state = defaultState(name), motion, ...rest }: SpargsSceneProps) {
  const { bars } = WORLD_DATA[name];
  return (
    <Frame name={name} state={state} paint="duotone" motion={motion} box="0 0 280 150" width={width} height={(width * 150) / 280} weight={STROKE[48]} {...rest}>
      <path className="sp-ahead" d={sheared(bars.ahead)} fill="var(--rider-tint, #DDEAF6)" stroke="none" />
      <path className="sp-behind" d={sheared(bars.behind)} fill="var(--rider-accent, #F37021)" stroke="none" />
      <svg x="76" y="12" width="132" height="132" viewBox="0 0 48 48">
        <g className="sx-all">
          <Parts name={name} size={48} state={state} paint="duotone" motion={!!motion} skip="bars" />
        </g>
      </svg>
    </Frame>
  );
}
