import { ShieldIcon } from "@/icons/spargs/front/icons/shield";
import { adapt } from "../adapt";

export const Shield = /*#__PURE__*/ adapt(ShieldIcon);
export const ShieldAlert = /*#__PURE__*/ adapt(ShieldIcon, { state: "alert" });
export const ShieldCheck = /*#__PURE__*/ adapt(ShieldIcon, { state: "safe" });
export const ShieldX = /*#__PURE__*/ adapt(ShieldIcon, { state: "blocked" });
