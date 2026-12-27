import { useId, type SVGProps } from "react";
import { FRONT_STROKE, frontOptical, type Glyph, type GlyphElement, type Motion, type OpticalSize, type Treatment } from "./types";

export interface FrontIconProps<S extends string = string> extends Omit<SVGProps<SVGSVGElement>, "width" | "height" | "viewBox" | "ref"> {
  /** Rendered size. A number in px also chooses the drawing: 16, 20, 24 or 48. */
  size?: number | string;
  /** One of the icon's own states. Defaults to its first. */
  state?: S;
  /** line follows the text colour. accent adds orange. duotone adds pale blue. solid is for filled panels. */
  treatment?: Treatment;
  motion?: Motion;
  /** Accessible name. Leave it out when visible text already says the same thing. */
  title?: string;
  /** Forces a drawing regardless of size. */
  optical?: OpticalSize;
}

export interface FrontIcon<S extends string = string> {
  (props: FrontIconProps<S>): React.JSX.Element;
  glyph: Glyph<S>;
  displayName?: string;
}

const visible = (e: GlyphElement, state: string, treatment: Treatment) => (!e.s || e.s.includes(state)) && (e.r !== "tint" || treatment === "duotone");

function Shape({ e, flat, base }: { e: GlyphElement; flat: boolean; base: number }) {
  const accent = flat ? "currentColor" : "var(--rider-accent, #F37021)";
  const fill =
    e.r === "ink" || e.r === "track" ? "currentColor"
    : e.r === "accent" ? accent
    : e.r === "soft" ? (flat ? "currentColor" : "var(--rider-accent-soft, #FF8538)")
    : e.r === "tint" ? "var(--rider-tint, #DDEAF6)"
    : undefined;
  return (
    <path
      className={e.p}
      d={e.d}
      fill={fill}
      fillOpacity={e.r === "track" ? 0.24 : undefined}
      stroke={fill ? "none" : e.r === "accentLine" ? accent : undefined}
      strokeWidth={e.w !== undefined && e.w !== base ? e.w : undefined}
      pathLength={e.pl}
      style={e.o ? { transformOrigin: `${e.o[0]}px ${e.o[1]}px` } : undefined}
    />
  );
}

/** Turns glyph data into a component. No client code: works in server components. */
export function createIcon<S extends string>(glyph: Glyph<S>): FrontIcon<S> {
  const first = Object.keys(glyph.states)[0] as S;
  function Icon({ size = 20, state = first, treatment = "line", motion, title, optical = frontOptical(Number.parseFloat(String(size)) || 20), className, ...rest }: FrontIconProps<S>) {
    const id = useId();
    // The pale layer needs room, so duotone starts at the 24 drawing.
    const master: OpticalSize = treatment === "duotone" && optical < 24 ? 24 : optical;
    const base = FRONT_STROKE[master];
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width={size}
        height={size}
        viewBox={`0 0 ${master} ${master}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={base}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={`spargs-rider spargs-front${className ? ` ${className}` : ""}`}
        data-icon={glyph.name}
        data-treatment={treatment}
        data-state={state}
        data-tone={glyph.states[state]?.tone}
        data-motion={motion}
        {...(title ? { role: "img", "aria-labelledby": id } : { "aria-hidden": true, focusable: false })}
        {...rest}
      >
        {title ? <title id={id}>{title}</title> : null}
        <g className="a-all">
          {glyph.masters[master].filter((e) => visible(e, state, treatment)).map((e, i) => (
            <Shape key={`${state}-${i}`} e={e} flat={treatment === "line"} base={base} />
          ))}
        </g>
      </svg>
    );
  }
  Icon.glyph = glyph;
  Icon.displayName = glyph.name;
  return Icon;
}
