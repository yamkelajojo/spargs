import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const css = readFileSync(join(ROOT, "src", "app", "globals.css"), "utf8");

/**
 * `.page-enter` wraps every public page's <main>. A retained transform or
 * filter on an ancestor makes it the containing block for `position: fixed`
 * descendants, so fixed overlays (the checkout sign-in modal, cart undo
 * toast) center against the full page height instead of the viewport and
 * drift as the user scrolls.
 */
describe("public page transition — fixed overlay containing block", () => {
  it("does not retain a transform/filter on .page-enter after the animation", () => {
    const rule = css.match(/\.page-enter\s*\{([^}]*)\}/)?.[1] ?? "";
    expect(rule).not.toMatch(/\bboth\b|\bforwards\b/);
    expect(rule).not.toMatch(/animation-fill-mode\s*:\s*(both|forwards)/);

    const end = css.match(/@keyframes pageEnter\s*\{[\s\S]*?to\s*\{([^}]*)\}/)?.[1] ?? "";
    const values = [...end.matchAll(/(?:transform|filter)\s*:\s*([^;]+)/g)].map((m) => m[1].trim());
    expect(values.every((v) => v === "none"), `end frame must not set a containing block: ${values.join(", ")}`).toBe(true);
  });
});
