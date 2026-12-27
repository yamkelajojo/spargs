import { UserIcon } from "@/icons/spargs/front/icons/user";
import { adapt } from "../adapt";

export const User = /*#__PURE__*/ adapt(UserIcon, { filled: "member" });
export const UserCog = /*#__PURE__*/ adapt(UserIcon, { state: "admin" });
export const UserPlus = /*#__PURE__*/ adapt(UserIcon, { state: "add" });
