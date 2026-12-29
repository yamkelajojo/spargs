import { describe, it, expect } from "vitest";

import { readFileSync, readdirSync } from "node:fs";

import { join, dirname } from "node:path";

import { fileURLToPath } from "node:url";



const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..");



function readTailwind(): string {

  const p = join(ROOT, "tailwind.config.ts");

  return readFileSync(p, "utf8");

}



/**

 * Walk the source tree in-process. The original guards shelled out to `grep`,

 * which made the suite Unix-only; a Node scan keeps the same checks on every

 * developer's machine and in CI.

 */

function sourceFiles(dir = join(ROOT, "src"), acc: string[] = []): string[] {

  for (const entry of readdirSync(dir, { withFileTypes: true })) {

    if (entry.name === "__tests__" || entry.name === "node_modules") continue;

    const full = join(dir, entry.name);

    if (entry.isDirectory()) sourceFiles(full, acc);

    else if (/\.(ts|tsx)$/.test(entry.name)) acc.push(full);

  }

  return acc;

}



function findLines(pattern: RegExp, allow?: (line: string) => boolean): string[] {

  const hits: string[] = [];

  for (const file of sourceFiles()) {

    readFileSync(file, "utf8")

      .split(/\r?\n/)

      .forEach((line, index) => {

        if (!pattern.test(line)) return;

        if (allow?.(line)) return;

        hits.push(`${file.slice(ROOT.length + 1)}:${index + 1}: ${line.trim()}`);

      });

  }

  return hits;

}



/**

 * Guard: accent (danger) and primary-dark must be visually distinct.

 * Previously they were essentially the same dark red — a manager could not

 * tell a hovered primary from a resting destructive. This test pins the fix:

 * Spargs navy and orange stay distinct.

 */

describe("design tokens — accent vs primary-dark", () => {

  it("defines distinct intent colors", () => {

    const cfg = readTailwind();

    expect(cfg).toContain("#00468B"); // primary navy

    expect(cfg).toContain("#002B5C"); // midnight navy

    expect(cfg).toContain("#F37021"); // orange

    expect(cfg).toContain("#FF8538"); // highlight orange

    // Old conflated values must be gone as assignments (comments may mention them)

    expect(cfg).not.toMatch(/accent:\s*'#CC0000'/);

    // Old accent string form must be gone — now an object with dark/light

    expect(cfg).not.toMatch(/primary:\s*'#EB6522'/);

  });



  it("exposes semantic radii", () => {

    const cfg = readTailwind();

    expect(cfg).toMatch(/button:\s*["']12px["']/);

    expect(cfg).toMatch(/card:\s*["']16px["']/);

    expect(cfg).toMatch(/pill:\s*["']9999px["']/);

    // Small and extra-large complete the scale (10px chips, 20px hero)

    expect(cfg).toMatch(/sm:\s*["']10px["']/);

    expect(cfg).toMatch(/xl:\s*["']20px["']/);

  });

});



/**

 * Guard: arbitrary rounded-[14px] is the outlier that never appeared in

 * the token file. 12px (button) and 16px (card) are the canonical sizes.

 * New code must use rounded-button / rounded-card / rounded-pill, not

 * rounded-[14px]. This test will initially fail until the 6 outliers are

 * migrated.

 */

describe("design tokens — no arbitrary 14px radius", () => {

  it("has no rounded-[14px] in src", () => {

    const out = findLines(/rounded-\[14px\]/).join("\n");

    // If this fails, migrate the listed files to rounded-button (12px) or rounded-card (16px)

    expect(out, `found rounded-[14px] outliers (migrate to rounded-button/card):\n${out}`).toBe("");

  });

});



/**

 * Guard: no arbitrary rounded-[*px] except the device-frame allowlist.

 * After the 14px fix, 16px (card), 12px (button), 10px (sm chip), 20px (xl hero)

 * were still used as literals throughout the app — defeating the token

 * scale. New code must use rounded-sm / rounded-button / rounded-card /

 * rounded-xl / rounded-pill. The only exceptions are the phone mock in

 * DownloadTheApp (44px outer, 36px inner) which is not a design token.

 */

describe("design tokens — no arbitrary radius literals", () => {

  it("has no stray rounded-[*px] in src (except 44px/36px device frames)", () => {

    const out = findLines(

      /rounded-\[[0-9]+px\]/,

      (line) => line.includes("44px") || line.includes("36px"),

    ).join("\n");

    expect(out, `found arbitrary rounded-[*px] (use rounded-sm/button/card/xl/pill):\n${out}`).toBe("");

  });

});



/**

 * Guard: dead dependencies that are installed but never imported.

 * solid-glass and lenis were added but never used in the bundle — they

 * increase install time and risk side-effectful CSS. This test fails while

 * they remain in package.json.

 */

describe("dead dependencies", () => {

  it("does not ship unused deps", () => {

    const pkg = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8"));

    const deps = { ...(pkg.dependencies ?? {}), ...(pkg.devDependencies ?? {}) };

    const dead = ["solid-glass", "lenis"].filter((d) => d in deps);

    expect(dead, `remove unused deps from package.json: ${dead.join(", ")}`).toEqual([]);

  });



  it("does not import dead deps in src", () => {

    const out = findLines(/from ['"](?:solid-glass|lenis)['"]/).join("\n");

    expect(out, `found imports of dead deps:\n${out}`).toBe("");

  });

});

