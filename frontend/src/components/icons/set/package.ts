import { PackageIcon } from "@/icons/spargs/front/icons/package";
import { adapt } from "../adapt";

export const Package = /*#__PURE__*/ adapt(PackageIcon);
export const PackageCheck = /*#__PURE__*/ adapt(PackageIcon, { state: "ready" });
export const PackageX = /*#__PURE__*/ adapt(PackageIcon, { state: "missing" });
