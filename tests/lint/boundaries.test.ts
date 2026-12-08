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
    .filter((m) => /restricted|syntax/i.test(m.ruleId ?? "") || m.ruleId === null)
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
