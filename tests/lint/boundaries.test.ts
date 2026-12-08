/**
 * ARCHITECTURE section 2: import rules, enforced by lint.
 * Each case lints a virtual file at a real path in the repo and checks
 * whether the boundary rule fires.
 */
import { fileURLToPath } from "node:url";
import { ESLint } from "eslint";
import { describe, expect, it } from "vitest";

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
const bad = async (file: string, code: string) =>
  expect((await boundaryErrors(file, code)).length).toBeGreaterThan(0);

describe("no package under packages/ draws", () => {
  for (const pkg of ["time", "frames", "ephemeris", "calendar", "physics", "lessons"]) {
    const file = `packages/${pkg}/src/x.ts`;
    it(`${pkg} may not import three, react or R3F`, async () => {
      await bad(file, `import * as THREE from "three";\nexport const a = THREE;`);
      await bad(file, `import { useState } from "react";\nexport const a = useState;`);
      await bad(file, `import { Canvas } from "@react-three/fiber";\nexport const a = Canvas;`);
      await bad(file, `import { Html } from "@react-three/drei";\nexport const a = Html;`);
    });
    it(`${pkg} may not touch the DOM`, async () => {
      await bad(file, `export const w = window.innerWidth;`);
      await bad(file, `export const d = document.title;`);
    });
    it(`${pkg} may not import apps/web`, async () => {
      await bad(file, `import { a } from "@khu/web";\nexport const b = a;`);
      await bad(file, `import { a } from "../../../apps/web/src/main.tsx";\nexport const b = a;`);
    });
  }
});

describe("packages import only what the arrows allow", () => {
  it("time imports no other package", async () => {
    await bad("packages/time/src/x.ts", `import { vec3 } from "@khu/frames";\nexport const a = vec3;`);
    await ok("packages/time/src/x.ts", `import { b } from "./b.ts";\nexport const a = b;`);
  });

  it("frames may import time only", async () => {
    await ok("packages/frames/src/x.ts", `import { jdFromCivil } from "@khu/time";\nexport const a = jdFromCivil;`);
    await bad("packages/frames/src/x.ts", `import { bodyPosition } from "@khu/ephemeris";\nexport const a = bodyPosition;`);
    await bad("packages/frames/src/x.ts", `import { a } from "@khu/calendar";\nexport const b = a;`);
  });

  it("ephemeris may import time, frames and astronomy-engine", async () => {
    await ok(
      "packages/ephemeris/src/x.ts",
      `import { vec3 } from "@khu/frames";\nimport { jdFromCivil } from "@khu/time";\nimport * as A from "astronomy-engine";\nexport const a = [vec3, jdFromCivil, A];`,
    );
    await bad("packages/ephemeris/src/x.ts", `import { a } from "@khu/calendar";\nexport const b = a;`);
    await bad("packages/ephemeris/src/x.ts", `import { a } from "@khu/lessons";\nexport const b = a;`);
  });

  it("calendar depends on nothing but packages/time types", async () => {
    await ok("packages/calendar/src/x.ts", `import type { CivilDate } from "@khu/time";\nexport type A = CivilDate;`);
    await ok("packages/calendar/src/x.ts", `import { b } from "./b.ts";\nexport const a = b;`);
    await bad("packages/calendar/src/x.ts", `import { jdFromCivil } from "@khu/time";\nexport const a = jdFromCivil;`);
    await bad("packages/calendar/src/x.ts", `import * as A from "astronomy-engine";\nexport const a = A;`);
    await bad("packages/calendar/src/x.ts", `import { vec3 } from "@khu/frames";\nexport const a = vec3;`);
    await bad("packages/calendar/src/x.ts", `import { z } from "zod";\nexport const a = z;`);
  });

  it("calendar uses integers only: no float literals or trigonometry", async () => {
    await bad("packages/calendar/src/x.ts", `export const a = 0.5;`);
    await bad("packages/calendar/src/x.ts", `export const a = 1e-3;`);
    await bad("packages/calendar/src/x.ts", `export const a = Math.sin(1);`);
    await ok("packages/calendar/src/x.ts", `export const a = Math.floor(7 / 2) + 25920;`);
  });

  it("physics and lessons may import time but not each other or the engines", async () => {
    await ok("packages/physics/src/x.ts", `import { jdFromCivil } from "@khu/time";\nexport const a = jdFromCivil;`);
    await bad("packages/physics/src/x.ts", `import { a } from "@khu/lessons";\nexport const b = a;`);
    await bad("packages/physics/src/x.ts", `import { a } from "@khu/calendar";\nexport const b = a;`);
    await ok("packages/lessons/src/x.ts", `import { jdFromCivil } from "@khu/time";\nexport const a = jdFromCivil;`);
    await bad("packages/lessons/src/x.ts", `import { a } from "@khu/physics";\nexport const b = a;`);
    await bad("packages/lessons/src/x.ts", `import { a } from "@khu/ephemeris";\nexport const b = a;`);
  });

  it("only ephemeris calls astronomy-engine; the app goes through the wrapper", async () => {
    await bad("apps/web/src/x.ts", `import * as A from "astronomy-engine";\nexport const a = A;`);
    await bad("packages/frames/src/x.ts", `import * as A from "astronomy-engine";\nexport const a = A;`);
  });
});

describe("@hebcal/core is GPL: test files only", () => {
  it("is refused in source files", async () => {
    await bad("packages/calendar/src/x.ts", `import { HDate } from "@hebcal/core";\nexport const a = HDate;`);
    await bad("apps/web/src/x.ts", `import { HDate } from "@hebcal/core";\nexport const a = HDate;`);
    await bad("packages/time/src/x.ts", `export const load = () => import("@hebcal/core");`);
  });

  it("is allowed in *.test.ts", async () => {
    await ok("packages/calendar/src/x.test.ts", `import { HDate } from "@hebcal/core";\nexport const a = HDate;`);
  });
});

describe("apps/web may draw", () => {
  it("imports three, react and every package", async () => {
    await ok(
      "apps/web/src/x.tsx",
      `import * as THREE from "three";\nimport { useState } from "react";\nimport { vec3 } from "@khu/frames";\nimport { bodyPosition } from "@khu/ephemeris";\nexport const a = [THREE, useState, vec3, bodyPosition];`,
    );
  });
});

/* ---------- Audit finding M1 (Phase 1): holes in the boundaries ---------- */

describe("M1: relative paths cannot sidestep the arrows", () => {
  it("frames may not reach ephemeris by a relative path", async () => {
    await bad("packages/frames/src/x.ts", `import { bodyPosition } from "../../ephemeris/src/index.ts";\nexport const a = bodyPosition;`);
  });
  it("time may not reach frames by a relative path", async () => {
    await bad("packages/time/src/x.ts", `import { vec3 } from "../../frames/src/index.ts";\nexport const a = vec3;`);
  });
  it("calendar may not reach frames or astronomy-engine by a relative path", async () => {
    await bad("packages/calendar/src/x.ts", `import { vec3 } from "../../frames/src/index.ts";\nexport const a = vec3;`);
    await bad("packages/calendar/src/x.ts", `import * as A from "../../../node_modules/astronomy-engine/esm/astronomy.js";\nexport const a = A;`);
    await bad("packages/calendar/src/x.ts", `import { jdFromCivil } from "../../time/src/index.ts";\nexport const a = jdFromCivil;`);
    await ok("packages/calendar/src/x.ts", `import type { CivilDate } from "../../time/src/index.ts";\nexport type A = CivilDate;`);
  });
  it("an allowed arrow may still be taken by a relative path, and a package may import itself", async () => {
    await ok("packages/frames/src/x.ts", `import { jdFromCivil } from "../../time/src/index.ts";\nexport const a = jdFromCivil;`);
    await ok("packages/frames/src/x.ts", `import { b } from "./sub/b.ts";\nexport const a = b;`);
    await ok("packages/ephemeris/src/x.ts", `import * as A from "../../../node_modules/astronomy-engine/esm/astronomy.js";\nexport const a = A;`);
  });
  it("only ephemeris reaches astronomy-engine, even through node_modules", async () => {
    await bad("packages/frames/src/x.ts", `import * as A from "../../../node_modules/astronomy-engine/esm/astronomy.js";\nexport const a = A;`);
    await bad("apps/web/src/x.ts", `import * as A from "../../../node_modules/astronomy-engine/esm/astronomy.js";\nexport const a = A;`);
  });
  it("package source may not import files outside the workspace packages", async () => {
    await bad("packages/time/src/x.ts", `import v from "../../../docs/reference/rambam-vectors.json";\nexport const a = v;`);
    await bad("packages/time/src/x.ts", `import { a } from "../../../tests/lint/helper.ts";\nexport const b = a;`);
  });
});

describe("M1: dynamic imports, require and re-exports are checked like imports", () => {
  const f = "packages/frames/src/x.ts";
  it.each([
    [`export const a = () => import("three");`],
    [`export const a = () => import("react");`],
    [`export const a = () => import("astronomy-engine");`],
    [`export const a = () => import("@khu/ephemeris");`],
    ["export const a = () => import(`three`);"],
    [`const name = "three";\nexport const a = () => import(name);`],
    [`export const a = require("three");`],
    [`export * from "three";`],
    [`export { bodyPosition } from "@khu/ephemeris";`],
    [`export type V = import("three").Vector3;`],
    [`import THREE = require("three");\nexport const a = THREE;`],
  ])("refuses %s in packages/frames", async (code) => {
    await bad(f, code);
  });

  it("refuses dynamic astronomy-engine and Hebcal in apps/web", async () => {
    await bad("apps/web/src/x.ts", `export const a = () => import("astronomy-engine");`);
    await bad("apps/web/src/x.ts", `export const a = () => import("@hebcal/core/dist/esm/index.js");`);
  });
});

describe("M1: every source file type is covered", () => {
  for (const ext of ["tsx", "mts", "cts", "js", "jsx", "mjs", "cjs"]) {
    it(`packages/*/src/x.${ext} may not import three or touch the DOM`, async () => {
      await bad(`packages/frames/src/x.${ext}`, `import * as THREE from "three";\nexport const a = THREE;`);
      await bad(`packages/frames/src/x.${ext}`, `export const t = document.title;`);
    });
  }
});

describe("M1: a new package gets the rules too", () => {
  const f = "packages/widgets/src/x.ts";
  it("may not draw, touch the DOM or import Hebcal", async () => {
    await bad(f, `import * as THREE from "three";\nexport const a = THREE;`);
    await bad(f, `export const w = window.innerWidth;`);
    await bad(f, `import { HDate } from "@hebcal/core";\nexport const a = HDate;`);
  });
  it("has no arrows until ARCHITECTURE 2 gives it some", async () => {
    await bad(f, `import { jdFromCivil } from "@khu/time";\nexport const a = jdFromCivil;`);
    await ok(f, `import { b } from "./b.ts";\nexport const a = b;`);
  });
});

describe("M1: Hebcal subpaths and relatives", () => {
  it("are refused in source files", async () => {
    await bad("packages/time/src/x.ts", `import { HDate } from "@hebcal/core/dist/esm/hdate.js";\nexport const a = HDate;`);
    await bad("packages/time/src/x.ts", `import * as H from "../../../node_modules/@hebcal/core/dist/index.js";\nexport const a = H;`);
    await bad("apps/web/src/x.ts", `import { HDate } from "@hebcal/core/dist/esm/hdate.js";\nexport const a = HDate;`);
    await bad("tests/x.ts", `import { HDate } from "@hebcal/core";\nexport const a = HDate;`);
  });
  it("are allowed in test files", async () => {
    await ok("packages/calendar/src/x.test.ts", `import { HDate } from "@hebcal/core/dist/esm/hdate.js";\nexport const a = HDate;`);
  });
});

describe("M1: DOM APIs beyond the obvious names", () => {
  const f = "packages/physics/src/x.ts";
  it.each([
    [`export const d = globalThis.document;`],
    [`export const d = globalThis["document"];`],
    [`export const s = self;`],
    [`export const r = fetch("https://example.com");`],
    [`export const w = new Worker("w.js");`],
    [`export const h = history.length;`],
    [`export const c = HTMLCanvasElement;`],
    [`export const o = new OffscreenCanvas(1, 1);`],
    [`export const m = matchMedia("(min-width: 1px)");`],
    [`addEventListener("message", () => {});`],
  ])("refuses %s", async (code) => {
    await bad(f, code);
  });
  it("does not mistake a local variable for a DOM global", async () => {
    await ok(f, `const self = { a: 1 };\nexport const a = self.a;`);
  });
});

describe("M1: calendar integers only, closed", () => {
  const f = "packages/calendar/src/x.ts";
  it.each([
    [`export const a = 7 / 2;`],
    [`let x = 7;\nx /= 2;\nexport const a = x;`],
    [`export const a = Math.PI;`],
    [`export const a = Math.round(7);`],
    [`export const a = Math["floor"](7);`],
    [`export const a = parseFloat("0.5");`],
    [`export const a = Number.parseFloat("0.5");`],
    [`export const a = Number("0.5");`],
    [`export const a = Number.EPSILON;`],
    [`export const a = 2 ** -1;`],
    [`const n = 3;\nexport const a = 2 ** n;`],
    [`export const a = new Float64Array(2);`],
    [`export const a = (7).toFixed(2);`],
  ])("refuses %s", async (code) => {
    await bad(f, code);
  });
  it.each([
    [`export const a = Math.floor(7 / 2);`],
    [`export const a = Math.trunc(-7 / 2);`],
    [`export const a = 2 ** 10;`],
    [`export const a = Math.abs(Math.max(-3, 2)) % 7;`],
    [`export const a = parseInt("12", 10);`],
  ])("allows %s", async (code) => {
    await ok(f, code);
  });
});

describe("M1: test files keep the arrows", () => {
  it("a frames test may not import ephemeris, astronomy-engine or three", async () => {
    await bad("packages/frames/src/x.test.ts", `import { bodyPosition } from "@khu/ephemeris";\nexport const a = bodyPosition;`);
    await bad("packages/frames/src/x.test.ts", `import * as A from "astronomy-engine";\nexport const a = A;`);
    await bad("packages/frames/src/x.test.ts", `export const a = () => import("three");`);
    await bad("packages/frames/src/x.test.ts", `import { b } from "../../ephemeris/src/index.ts";\nexport const a = b;`);
  });
  it("a calendar test may use test tooling, Hebcal and the reference data, nothing else", async () => {
    const f = "packages/calendar/src/x.test.ts";
    await ok(f, `import { describe } from "vitest";\nimport { readFileSync } from "node:fs";\nimport { HDate } from "@hebcal/core";\nexport const a = [describe, readFileSync, HDate];`);
    await ok(f, `import v from "../../../docs/reference/rambam-vectors.json";\nexport const a = v;`);
    await bad(f, `import { z } from "zod";\nexport const a = z;`);
    await bad(f, `import { vec3 } from "@khu/frames";\nexport const a = vec3;`);
  });
  it("package source may not use Node built-ins; tests may", async () => {
    await bad("packages/time/src/x.ts", `import { readFileSync } from "node:fs";\nexport const a = readFileSync;`);
    await ok("packages/time/src/x.test.ts", `import { readFileSync } from "node:fs";\nexport const a = readFileSync;`);
  });
});

describe("the clock gate (ARCHITECTURE 3.1)", () => {
  async function gateErrors(file: string, code: string): Promise<string[]> {
    const [result] = await eslint.lintText(code, { filePath: `${root}/${file}` });
    return (result?.messages ?? []).filter((m) => m.ruleId === "khu/clock-gate").map((m) => m.message);
  }
  const head = `import { world } from "./world.ts";\n`;

  it("forbids assigning world.clock outside clock.ts", async () => {
    for (const file of ["apps/web/src/ui/ClockPanel.tsx", "apps/web/src/render/Sky.tsx", "apps/web/src/main.tsx", "apps/web/src/world/x.test.ts"]) {
      expect(await gateErrors(file, `${head}world.clock = { ...world.clock, jd: 1 };`)).toHaveLength(1);
      expect(await gateErrors(file, `${head}world.clock.jd = 1;`)).toHaveLength(1);
      expect(await gateErrors(file, `${head}world.clock.jd += 1;`)).toHaveLength(1);
      expect(await gateErrors(file, `${head}world.clock.jd++;`)).toHaveLength(1);
      expect(await gateErrors(file, `${head}world["clock"] = { jd: 1, rate: 1, playing: false };`)).toHaveLength(1);
    }
  });

  it("reading the clock is fine anywhere", async () => {
    expect(await gateErrors("apps/web/src/ui/ClockPanel.tsx", `${head}export const jd = world.clock.jd;`)).toEqual([]);
  });

  it("clock.ts, the gate itself, may assign it", async () => {
    expect(await gateErrors("apps/web/src/world/clock.ts", `const world = { clock: { jd: 0 } };\nworld.clock = { jd: 1 };`)).toEqual([]);
  });
});

