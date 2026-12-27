import { MailIcon } from "@/icons/spargs/front/icons/mail";
import { adapt } from "../adapt";

export const Mail = /*#__PURE__*/ adapt(MailIcon);
export const MailCheck = /*#__PURE__*/ adapt(MailIcon, { state: "verified" });
export const MailOpen = /*#__PURE__*/ adapt(MailIcon, { state: "open" });
