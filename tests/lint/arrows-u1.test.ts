/**
 * ARCHITECTURE 2, line 123: the new ARROWS rows of U1. `sky: [time, frames]`, `catalog: [time, frames, sky]`,
 * `ephemeris: [time, frames, sky]`. No other row changes. The packages do not exist yet; the rules wait for them.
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

describe("the table itself", () => {
  it("has the three new rows and leaves the others as they were", () => {
    expect(ARROWS).toEqual({
      time: [],
      frames: ["time"],
      ephemeris: ["time", "frames", "sky"],
      calendar: ["time"],
      physics: ["time"],
      lessons: ["time"],
      sky: ["time", "frames"],
      catalog: ["time", "frames", "sky"],
      "rambam-model": ["calendar"],
    });
  });
});

describe("sky may import time and frames only", () => {
  const f = "packages/sky/src/x.ts";
  it("time and frames are arrows", async () => {
    await ok(f, use("jdFromCivil", "@khu/time"));
    await ok(f, use("vec3", "@khu/frames"));
    await ok(f, use("b", "./b.ts"));
  });
  it("nothing else in the workspace is", async () => {
    for (const p of ["ephemeris", "catalog", "calendar", "lessons", "physics"]) await bad(f, use("x", `@khu/${p}`));
  });
  it("it calls no astronomy-engine, draws nothing and touches no DOM", async () => {
    await bad(f, `import * as A from "astronomy-engine";\nexport const a = A;`);
    await bad(f, `import * as THREE from "three";\nexport const a = THREE;`);
    await bad(f, `export const w = window.innerWidth;`);
  });
  it("a relative path cannot sidestep the arrows", async () => {
    await bad(f, `import { bodyPosition } from "../../ephemeris/src/index.ts";\nexport const a = bodyPosition;`);
    await ok(f, `import { vec3 } from "../../frames/src/index.ts";\nexport const a = vec3;`);
  });
});

describe("catalog may import time, frames and sky", () => {
  const f = "packages/catalog/src/x.ts";
  it("those three are arrows", async () => {
    await ok(f, use("jdFromCivil", "@khu/time"));
    await ok(f, use("vec3", "@khu/frames"));
    await ok(f, use("magnitude", "@khu/sky"));
    await ok(f, `import { m } from "../../sky/src/index.ts";\nexport const a = m;`);
  });
  it("ephemeris, calendar and the rest are not", async () => {
    for (const p of ["ephemeris", "calendar", "lessons", "physics"]) await bad(f, use("x", `@khu/${p}`));
    await bad(f, `import { b } from "../../ephemeris/src/index.ts";\nexport const a = b;`);
  });
  it("it decodes bytes and draws nothing", async () => {
    await bad(f, `import * as THREE from "three";\nexport const a = THREE;`);
    await bad(f, `export const d = document.title;`);
  });
});

describe("ephemeris gains sky and nothing else", () => {
  const f = "packages/ephemeris/src/x.ts";
  it("sky is an arrow", async () => {
    await ok(f, use("lightTime", "@khu/sky"));
  });
  it("catalog, calendar and lessons are not", async () => {
    for (const p of ["catalog", "calendar", "lessons"]) await bad(f, use("x", `@khu/${p}`));
  });
});

describe("the arrows point one way", () => {
  it("frames and time may not import sky or catalog", async () => {
    for (const p of ["sky", "catalog"]) {
      await bad("packages/frames/src/x.ts", use("x", `@khu/${p}`));
      await bad("packages/time/src/x.ts", use("x", `@khu/${p}`));
    }
  });
  it("sky may not import catalog, so the graph has no cycle", async () => {
    await bad("packages/sky/src/x.ts", use("x", "@khu/catalog"));
  });
});
