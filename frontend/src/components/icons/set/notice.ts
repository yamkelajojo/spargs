import { NoticeIcon } from "@/icons/spargs/front/icons/notice";
import { adapt } from "../adapt";

export const AlertCircle = /*#__PURE__*/ adapt(NoticeIcon, { state: "warning" });
export const CheckCircle = /*#__PURE__*/ adapt(NoticeIcon, { state: "success" });
export const CheckCircle2 = /*#__PURE__*/ adapt(NoticeIcon, { state: "success" });
export const XCircle = /*#__PURE__*/ adapt(NoticeIcon, { state: "error" });
export const Info = /*#__PURE__*/ adapt(NoticeIcon);
