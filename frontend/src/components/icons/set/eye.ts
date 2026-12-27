import { EyeIcon } from "@/icons/spargs/front/icons/eye";
import { adapt } from "../adapt";

export const Eye = /*#__PURE__*/ adapt(EyeIcon);
export const EyeOff = /*#__PURE__*/ adapt(EyeIcon, { state: "hide" });
