import { useId, type ReactNode, type SVGProps } from "react";
import { DISC, DISC_BITTEN, DOT, MASTERS, PORT, SCENES, type Master, type OpticalSize, type Vehicle } from "./geometry";

export type RiderTreatment = "line" | "accent" | "duotone";
export type RiderMotion = "hover" | "arrive" | "moving" | "loading";
export type RiderStatus = "available" | "delivering" | "pending" | "offline" | "suspended";

type Paint = RiderTreatment | "solid";
type SvgProps = Omit<SVGProps<SVGSVGElement>, "width" | "height" | "viewBox">;

interface CommonProps extends SvgProps {
  vehicle: Vehicle;
  /** Accessible name. Leave it out when visible text already says the same thing. */
  title?: string;
  motion?: RiderMotion;
  status?: RiderStatus;
}

/** Picks the master drawn for the rendered size. A 24 is never scaled down to 16. */
export const opticalSize = (px: number): OpticalSize => (px <= 18 ? 16 : px <= 22 ? 20 : px <= 36 ? 24 : 48);

/** Shape carries the state as well as colour, so it survives colour blindness and greyscale. */
const STATUS: Record<RiderStatus, { color: string; mark: "disc" | "half" | "ring" | "barred" }> = {
  available: { color: "var(--color-success, #0D9488)", mark: "disc" },
  delivering: { color: "var(--color-accent, #F37021)", mark: "disc" },
  pending: { color: "var(--color-warning, #B45309)", mark: "half" },
  offline: { color: "var(--color-disabled, #94A3B8)", mark: "ring" },
  suspended: { color: "var(--color-error, #DC2626)", mark: "barred" },
};

function useAccessibleName(title?: string) {
  const id = useId();
  return title
    ? { props: { role: "img", "aria-labelledby": id } as const, node: <title id={id}>{title}</title> }
    : { props: { "aria-hidden": true, focusable: false } as const, node: null };
}

function StatusMark({ status, x, y, r }: { status: RiderStatus; x: number; y: number; r: number }) {
  const { color, mark } = STATUS[status];
  const inner = r * 0.78;
  return (
    <g className="sp-status" fill={color} stroke="none">
      {(mark === "disc" || mark === "barred") && <circle cx={x} cy={y} r={r} />}
      {mark === "barred" && <rect x={x - r * 0.58} y={y - r * 0.2} width={r * 1.16} height={r * 0.4} fill="#fff" />}
      {(mark === "ring" || mark === "half") && (
        <circle cx={x} cy={y} r={inner} fill="none" stroke={color} strokeWidth={(r - inner) * 2} />
      )}
      {mark === "half" && <path d={`M${x} ${y - inner}a${inner} ${inner} 0 0 0 0 ${inner * 2}Z`} />}
    </g>
  );
}

/** Layers, back to front: tint, bars, load, wheels, frame, body (the S), detail, head. */
function Art({ m, paint, slipstream = true }: { m: Master; paint: Paint; slipstream?: boolean }) {
  const accent = "var(--rider-accent, currentColor)";
  const bars = slipstream ? m.bars : m.bars.slice(-1);
  return (
    <>
      {paint === "duotone" && m.tint && (
        <g className="sp-tint" fill="var(--rider-tint, #DDEAF6)" stroke="none">
          <path d={m.tint} />
          {m.wheels.map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} />)}
        </g>
      )}
      <g className="sp-bars" fill={accent} stroke="none">
        {bars.map((d) => <path key={d} d={d} />)}
      </g>
      <g className="sp-load" fill={accent} stroke="none">
        {m.load.map((d, i) => (
          <path key={d} d={d} fill={paint === "duotone" && i === 0 ? "var(--rider-accent-soft, currentColor)" : undefined} />
        ))}
      </g>
      <g className="sp-wheels">
        {m.wheels.map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} pathLength={12} />)}
      </g>
      {m.frame && <path className="sp-frame" d={m.frame} />}
      <path className="sp-body" d={m.body} strokeWidth={m.bodyStroke} />
      {(m.hub || m.detail) && (
        <g className="sp-detail" fill="currentColor" stroke="none">
          {m.hub && m.wheels.map(([x, y]) => <circle key={x} cx={x} cy={y} r={m.hub} />)}
          {m.detail && <path d={m.detail} />}
        </g>
      )}
      <path className="sp-head" fill="currentColor" stroke="none" d={m.head} />
    </>
  );
}

function Frame({ box, weight, paint, motion, status, title, className, children, ...rest }: SvgProps & {
  box: string; weight: number; paint: Paint; motion?: RiderMotion; status?: RiderStatus; title?: string; children: ReactNode; width: number; height: number;
}) {
  const name = useAccessibleName(title);
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={box}
      fill="none"
      stroke="currentColor"
      strokeWidth={weight}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className ? `spargs-rider ${className}` : "spargs-rider"}
      data-treatment={paint}
      data-motion={motion ?? (status === "delivering" ? "moving" : undefined)}
      data-state={status}
      {...name.props}
      {...rest}
    >
      {name.node}
      {children}
    </svg>
  );
}

export interface RiderIconProps extends CommonProps {
  size?: number;
  treatment?: RiderTreatment;
  /** Forces a master regardless of size. For documentation and print, not product UI. */
  optical?: OpticalSize;
}

/** The glyph. Ink follows the text colour; `treatment` decides what the load does. */
export function RiderIcon({ vehicle, size = 20, treatment = "line", optical = opticalSize(size), status, ...rest }: RiderIconProps) {
  const master: OpticalSize = treatment === "duotone" && optical < 24 ? 24 : optical;
  const m = MASTERS[vehicle][master];
  const port = master === 16 ? null : PORT[master];
  return (
    <Frame box={`0 0 ${master} ${master}`} width={size} height={size} weight={m.stroke} paint={treatment} status={status} {...rest}>
      <Art m={m} paint={treatment} />
      {status && port && <StatusMark status={status} {...port} />}
    </Frame>
  );
}

export interface RiderBadgeProps extends CommonProps {
  size?: number;
  tone?: "soft" | "solid";
}

/** The avatar. Bars run in from the rim; the disc is notched when a status is set. */
export function RiderBadge({ vehicle, size = 48, tone = "soft", status, style, ...rest }: RiderBadgeProps) {
  const m = MASTERS[vehicle].badge;
  const solid = tone === "solid";
  return (
    <Frame box="0 0 48 48" width={size} height={size} weight={m.stroke} paint={solid ? "solid" : "accent"} status={status}
      style={{ color: solid ? "#fff" : undefined, ...style }} {...rest}>
      <path className="sp-disc" fill="var(--rider-disc, #DDEAF6)" stroke="none" d={status ? DISC_BITTEN : DISC} />
      <Art m={m} paint={solid ? "solid" : "accent"} />
      {status && <StatusMark status={status} x={DOT.x} y={DOT.y} r={DOT.r} />}
    </Frame>
  );
}

export interface RiderSceneProps extends Omit<CommonProps, "status"> {
  width?: number;
}

/** Empty states. Six bars in the logo's own 280 × 150 space: orange behind, pale ahead. */
export function RiderScene({ vehicle, width = 280, ...rest }: RiderSceneProps) {
  const m = MASTERS[vehicle][48];
  const { art, behind, ahead } = SCENES[vehicle];
  return (
    <Frame box="0 0 280 150" width={width} height={(width * 150) / 280} weight={m.stroke} paint="duotone" {...rest}>
      <path className="sp-ahead" fill="var(--rider-tint, #DDEAF6)" stroke="none" d={ahead} />
      <path className="sp-behind" fill="var(--rider-accent, #F37021)" stroke="none" d={behind} />
      <svg x={art.x} y={art.y} width={art.size} height={art.size} viewBox="0 0 48 48">
        <Art m={m} paint="duotone" slipstream={false} />
      </svg>
    </Frame>
  );
}

export const RiderMoto = (props: Omit<RiderIconProps, "vehicle">) => <RiderIcon vehicle="moto" {...props} />;
export const RiderCar = (props: Omit<RiderIconProps, "vehicle">) => <RiderIcon vehicle="car" {...props} />;
