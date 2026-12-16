/**
 * ARCHITECTURE 2, Rambam section (amendment of 16 December 2026): `"rambam-model": ["calendar"]`.
 * packages/rambam-model imports packages/calendar and nothing else; calendar imports nothing from it; the web
 * app may import it. No other row changes.
 */
import { fileURLToPath } from "node:url";
import { ESLint } from "eslint";
import { describe, expect, it } from "vitest";
import { ARROWS } from "../../tools/eslint-plugin-khu.js";

const root = fileURLToPath(new URL("../..", import.meta.url));
const eslint = new ESLint({ cwd: root });

async function boundaryErrors(filePath: string, code: string): Promise<string[]> {
  const [result] = await eslint.lintText(code, { filePath: `${root}/${filePath}` });
  return (result?.messages ?? [])
    .filter((m) => m.severity === 2)
    .filter((m) => /restricted|syntax|^khu\//i.test(m.ruleId ?? "") || m.ruleId === null)
    .map((m) => `${m.ruleId}: ${m.message}`);
}
const ok = async (file: string, code: string) => expect(await boundaryErrors(file, code)).toEqual([]);
const bad = async (file: string, code: string) => expect((await boundaryErrors(file, code)).length).toBeGreaterThan(0);
const use = (name: string, from: string) => `import { ${name} } from "${from}";\nexport const a = ${name};`;

describe("the Rambam section's row", () => {
  it("is rambam-model → calendar, and only that", () => {
    expect((ARROWS as Record<string, string[]>)["rambam-model"]).toEqual(["calendar"]);
  });
});

describe("rambam-model may import calendar only", () => {
  const f = "packages/rambam-model/src/x.ts";
  it("calendar is an arrow, by name and by path, values and types", async () => {
    await ok(f, use("visibilityForN", "@khu/calendar"));
    await ok(f, `import type { VisibilityResult } from "@khu/calendar";\nexport type V = VisibilityResult;`);
    await ok(f, `import { SUN_EQ } from "../../calendar/src/index.ts";\nexport const a = SUN_EQ;`);
    await ok(f, use("b", "./b.ts"));
  });
  it("nothing else in the workspace is", async () => {
    for (const p of ["time", "frames", "ephemeris", "sky", "catalog", "physics", "lessons"]) await bad(f, use("x", `@khu/${p}`));
    await bad(f, `import { jdFromCivil } from "../../time/src/index.ts";\nexport const a = jdFromCivil;`);
    await bad(f, use("x", "@khu/web"));
  });
  it("it draws nothing, touches no DOM and calls no astronomy-engine", async () => {
    await bad(f, `import * as THREE from "three";\nexport const a = THREE;`);
    await bad(f, `import { useState } from "react";\nexport const a = useState;`);
    await bad(f, `import { Canvas } from "@react-three/fiber";\nexport const a = Canvas;`);
    await bad(f, `export const w = window.innerWidth;`);
    await bad(f, `export const d = document.title;`);
    await bad(f, `import * as A from "astronomy-engine";\nexport const a = A;`);
  });
  it("Hebcal stays in test files", async () => {
    await bad(f, use("HDate", "@hebcal/core"));
  });
});

describe("the arrow points one way", () => {
  it("calendar may not import rambam-model", async () => {
    await bad("packages/calendar/src/x.ts", use("sunModel", "@khu/rambam-model"));
    await bad("packages/calendar/src/x.ts", `import { sunModel } from "../../rambam-model/src/index.ts";\nexport const a = sunModel;`);
  });
  it("no other package may import rambam-model", async () => {
    for (const p of ["time", "frames", "ephemeris", "sky", "catalog", "physics", "lessons"]) await bad(`packages/${p}/src/x.ts`, use("sunModel", "@khu/rambam-model"));
  });
  it("the web app may", async () => {
    await ok("apps/web/src/modes/rambam/x.ts", use("sunModel", "@khu/rambam-model"));
  });
});
