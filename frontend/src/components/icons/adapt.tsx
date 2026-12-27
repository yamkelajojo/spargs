import type { ComponentType, SVGProps } from "react";
import type { FrontIcon, FrontIconProps } from "@/icons/spargs/front/create";
import { frontOptical, type Motion, type Treatment } from "@/icons/spargs/front/types";

export interface AdaptedIconProps extends Omit<SVGProps<SVGSVGElement>, "ref" | "strokeWidth"> {
  size?: number | string;
  /** Kept so existing calls compile. "fill" selects the filled state. */
  weight?: "thin" | "light" | "regular" | "bold" | "fill" | "duotone";
  /** Accepted and ignored. */
  strokeWidth?: number | string;
  mirrored?: boolean;
  alt?: string;
  title?: string;
  state?: string;
  treatment?: Treatment;
  motion?: Motion;
}

export type IconComponent = ComponentType<AdaptedIconProps>;

const SIZE_CLASS = /(?:^|\s)(?:size|[wh])-(?:\[(\d+(?:\.\d+)?)px\]|(\d+(?:\.\d+)?))(?=\s|$)/;

function pixels(size: number | string | undefined, className: string | undefined) {
  const own = Number.parseFloat(String(size ?? ""));
  if (own && !/em|%/.test(String(size))) return own;
  const m = className?.match(SIZE_CLASS);
  return m ? (m[1] ? Number(m[1]) : Number(m[2]) * 4) : 16;
}

export function shared({ size, className, mirrored, alt, title, style, color, ...rest }: AdaptedIconProps) {
  const { weight, strokeWidth, state, treatment, ...svg } = rest;
  void weight; void strokeWidth; void state; void treatment;
  return {
    ...svg,
    className,
    color,
    size: size ?? "1em",
    optical: frontOptical(pixels(size, className)),
    title: title ?? alt,
    style: mirrored ? { ...style, transform: "scaleX(-1)" } : style,
  };
}

export function adapt<S extends string>(Icon: FrontIcon<S>, preset: { state?: NoInfer<S>; filled?: NoInfer<S> } = {}): IconComponent {
  return function SpargsAppIcon(props) {
    const state = (props.state as S | undefined) ?? (props.weight === "fill" ? preset.filled : undefined) ?? preset.state;
    const treatment = props.treatment ?? (props.weight === "duotone" ? "duotone" : "line");
    return <Icon {...(shared(props) as FrontIconProps<S>)} state={state} treatment={treatment} />;
  };
}
