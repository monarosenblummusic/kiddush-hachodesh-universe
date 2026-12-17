import { readFileSync } from "node:fs";
/**
 * ARCHITECTURE 12.3, migration rules 1 and 2: the CI guard.
 * Rule 1: no test is deleted or loosened. Every test title on `main` must still exist,
 * and no `expect` line inside an existing test may change or disappear.
 * Rule 2: the calendar is frozen.
 */
import { describe, expect, it } from "vitest";
import { FROZEN, REPLACED, REPLACED_U4_OPENING, compareSuites, extractTests, frozenViolations } from "../../tools/guard-lib.js";

type File = { path: string; source: string };

const BASE: File[] = [
  {
    path: "packages/x/src/a.test.ts",
    source: `import { describe, expect, it } from "vitest";
const near = (a: number, b: number) => expect(Math.abs(a - b)).toBeLessThan(1e-9);
describe("adding", () => {
  it("adds two numbers", () => {
    expect(1 + 1).toBe(2);
    expect(
      2 + 2,
    ).toBe(4);
    near(0.1 + 0.2, 0.3);
  });
  for (const n of [1, 2]) {
    it(\`keeps \${n}\`, () => {
      expect(n).toBe(n);
    });
  }
});
`,
  },
  {
    path: "apps/web/e2e/app.spec.ts",
    source: `import { expect, test } from "@playwright/test";
test("opens", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("h1")).toHaveText("Hi");
});
`,
  },
];

const withSource = (files: File[], path: string, f: (s: string) => string): File[] =>
  files.map((x) => (x.path === path ? { ...x, source: f(x.source) } : x));

describe("rule 1: no test is deleted or loosened", () => {
  it("reads test titles with their describe chain, and the expect lines inside each test", () => {
    const tests = extractTests(BASE[0]!.path, BASE[0]!.source).tests;
    expect(tests.map((t) => t.title)).toEqual(["adding › adds two numbers", "adding › keeps ${n}"]);
    expect(tests[0]!.expects).toEqual(["expect(1 + 1).toBe(2);", "expect( 2 + 2, ).toBe(4);"]);
    expect(extractTests(BASE[1]!.path, BASE[1]!.source).tests[0]!.expects).toEqual([`await expect(page.locator("h1")).toHaveText("Hi");`]);
  });

  it("passes an unchanged suite", () => {
    expect(compareSuites(BASE, BASE)).toEqual([]);
  });

  it("passes new tests and new expect lines", () => {
    const more = withSource(BASE, BASE[0]!.path, (s) =>
      s.replace("expect(1 + 1).toBe(2);", "expect(1 + 1).toBe(2);\n    expect(3).toBe(3);") + `\nit("new", () => { expect(0).toBe(0); });\n`,
    );
    expect(compareSuites(BASE, more)).toEqual([]);
  });

  it("passes a test file that moved with its code", () => {
    const moved = BASE.map((f) => (f.path === BASE[0]!.path ? { ...f, path: "packages/x/src/sub/a.test.ts" } : f));
    expect(compareSuites(BASE, moved)).toEqual([]);
  });

  it("fails when a test is deleted", () => {
    const gone = withSource(BASE, BASE[1]!.path, (s) => s.replace('test("opens"', 'test("opens the page"'));
    expect(compareSuites(BASE, gone).join("\n")).toContain("opens");
  });

  it("fails when a whole test file is deleted", () => {
    expect(compareSuites(BASE, [BASE[0]!]).length).toBeGreaterThan(0);
  });

  it("fails when an expect line changes or disappears", () => {
    const changed = withSource(BASE, BASE[0]!.path, (s) => s.replace("toBe(2)", "toBeGreaterThan(0)"));
    expect(compareSuites(BASE, changed).join("\n")).toContain("expect(1 + 1).toBe(2);");
    const dropped = withSource(BASE, BASE[0]!.path, (s) => s.replace("expect(1 + 1).toBe(2);", ""));
    expect(compareSuites(BASE, dropped).length).toBeGreaterThan(0);
  });

  it("fails when a test is skipped or a new skip is added inside it", () => {
    const skipped = withSource(BASE, BASE[1]!.path, (s) => s.replace('test("opens"', 'test.skip("opens"'));
    expect(compareSuites(BASE, skipped).length).toBeGreaterThan(0);
    const inner = withSource(BASE, BASE[1]!.path, (s) => s.replace('await page.goto("/");', 'test.skip(true, "later");\n  await page.goto("/");'));
    expect(compareSuites(BASE, inner).length).toBeGreaterThan(0);
  });

  it("fails when an expect outside any test (a helper) changes", () => {
    const helper = withSource(BASE, BASE[0]!.path, (s) => s.replace("toBeLessThan(1e-9)", "toBeLessThan(1)"));
    expect(compareSuites(BASE, helper).length).toBeGreaterThan(0);
  });

  it("counts repeated titles, so one of two copies cannot vanish", () => {
    const twice = withSource(BASE, BASE[1]!.path, (s) => s + s.replace(/^import.*\n/, ""));
    expect(compareSuites(twice, BASE).length).toBeGreaterThan(0);
  });
});

describe("rule 2: the calendar is frozen", () => {
  it("names the frozen paths of ARCHITECTURE 12.3", () => {
    expect(FROZEN).toEqual(["packages/calendar/", "docs/SPEC-RAMBAM.md", "docs/reference/rambam_ref.py", "docs/reference/rambam-vectors.json"]);
  });

  it("fails for any change under a frozen path, and only there", () => {
    expect(frozenViolations(["apps/web/src/url.ts", "docs/SPEC-SKY.md"])).toEqual([]);
    expect(frozenViolations(["packages/calendar/src/fixed.ts"])).toHaveLength(1);
    expect(frozenViolations(["docs/reference/rambam-vectors.json", "docs/SPEC-RAMBAM.md", "docs/reference/rambam_ref.py"])).toHaveLength(3);
    expect(frozenViolations(["packages/calendarx/a.ts"])).toEqual([]);
  });
});

describe("S4: the ways round the guard are closed (audit U1-AUDIT S4)", () => {
  it("fails when describe.skip is put round an existing test", () => {
    const skipped = withSource(BASE, BASE[0]!.path, (s) => s.replace('describe("adding"', 'describe.skip("adding"'));
    expect(compareSuites(BASE, skipped).join("\n")).toContain("adds two numbers");
  });

  it("fails when a Playwright test.describe.skip or test.fixme is put round an existing test", () => {
    const wrapped = withSource(BASE, BASE[1]!.path, (s) => s.replace('test("opens"', 'test.describe.skip("page", () => { test("opens"') + "});\n");
    const main = withSource(BASE, BASE[1]!.path, (s) => s.replace('test("opens"', 'test.describe("page", () => { test("opens"') + "});\n");
    expect(compareSuites(main, wrapped).join("\n")).toContain("page › opens");
    const fixme = withSource(BASE, BASE[1]!.path, (s) => s.replace('test("opens"', 'test.fixme("opens"'));
    expect(compareSuites(BASE, fixme).join("\n")).toContain("opens");
  });

  it("reads Playwright's test.describe titles into the chain", () => {
    const src = `test.describe("menu", () => { test("opens", async () => { await expect(1).toBe(1); }); });`;
    expect(extractTests("e2e/x.spec.ts", src).tests.map((t) => t.title)).toEqual(["menu › opens"]);
  });

  it("refuses .only anywhere on the branch: it, test, describe and test.describe", () => {
    for (const only of ['it.only("adds two numbers"', 'describe.only("adding"']) {
      const s = withSource(BASE, BASE[0]!.path, (x) => x.replace(only.replace(".only", ""), only));
      expect(compareSuites(BASE, s).join("\n"), only).toContain(".only");
    }
    const t = withSource(BASE, BASE[1]!.path, (x) => x.replace('test("opens"', 'test.only("opens"'));
    expect(compareSuites(BASE, t).join("\n")).toContain(".only");
    const d = withSource(BASE, BASE[1]!.path, (x) => x + 'test.describe.only("more", () => { test("new", async () => {}); });\n');
    expect(compareSuites(BASE, d).join("\n")).toContain(".only");
  });

  it("tracks tests made with it.each and describe.each by title", () => {
    const src = `import { describe, expect, it } from "vitest";
describe.each([1, 2])("table %i", (n) => {
  it.each([3, 4])("row %i", (m) => {
    expect(n + m).toBeGreaterThan(0);
  });
});
`;
    const files = [{ path: "a/each.test.ts", source: src }];
    expect(extractTests(files[0]!.path, src).tests.map((t) => t.title)).toEqual(["table %i › row %i"]);
    expect(extractTests(files[0]!.path, src).tests[0]!.expects).toEqual(["expect(n + m).toBeGreaterThan(0);"]);
    const gone = [{ ...files[0]!, source: src.replace('"row %i"', '"line %i"') }];
    expect(compareSuites(files, gone).join("\n")).toContain("row %i");
    const skipped = [{ ...files[0]!, source: src.replace("it.each", "it.skip.each") }];
    expect(compareSuites(files, skipped).join("\n")).toContain("row %i");
  });

  it("Playwright refuses test.only in CI (forbidOnly)", async () => {
    const { readFileSync } = await import("node:fs");
    const config = readFileSync(new URL("../../apps/web/playwright.config.ts", import.meta.url), "utf8");
    expect(config).toMatch(/forbidOnly:\s*!!process\.env\.CI/);
  });
});

describe("a recorded replacement (owner decision A9, 8 December 2026)", () => {
  const E2E: File[] = [
    {
      path: "apps/web/e2e/app.spec.ts",
      source: `import { expect, test } from "@playwright/test";
test("labels", async ({ page }) => {
  await expect(page.getByTestId("old-tag")).toHaveText("Real data");
});
`,
    },
  ];
  const R = [{ file: "app.spec.ts", test: "labels", from: `await expect(page.getByTestId("old-tag")).toHaveText("Real data");`, to: `await expect(page.getByTestId("new-tag")).toHaveText(/^\\W*Real data$/);`, why: "A9" }];
  const moved = withSource(E2E, E2E[0]!.path, (s) => s.replace(`page.getByTestId("old-tag")).toHaveText("Real data")`, `page.getByTestId("new-tag")).toHaveText(/^\\W*Real data$/)`));

  it("accepts an expect line moved to its recorded replacement, and nothing else", () => {
    expect(compareSuites(E2E, moved, R)).toEqual([]);
    // Without the record, the same move is a violation.
    expect(compareSuites(E2E, moved, []).length).toBe(1);
    // A different new line is not the recorded one.
    const other = withSource(E2E, E2E[0]!.path, (s) => s.replace(`toHaveText("Real data")`, `toBeVisible()`).replace("old-tag", "new-tag"));
    expect(compareSuites(E2E, other, R).length).toBe(1);
    // Dropping the line, with the record present, is still a violation.
    const dropped = withSource(E2E, E2E[0]!.path, (s) => s.replace(/ {2}await expect.*\n/, ""));
    expect(compareSuites(E2E, dropped, R).length).toBe(1);
  });

  it("the recorded replacements are the two lines of the old quality tag, each giving its reason", () => {
    expect(REPLACED.map((r) => r.from)).toEqual([
      `await expect(page.getByTestId("quality-tag")).toHaveText("Real data");`,
      `await expect(page.getByTestId("quality-tag")).toHaveText("Real data, approximate");`,
    ]);
    for (const r of REPLACED) expect(r.why).toMatch(/A9/);
    // Read with U4-A9 undone: that later owner decision replaced these two lines again (REPLACED_U4_OPENING).
    const spec = REPLACED_U4_OPENING.reduce((t, u) => t.replace(u.to, u.from), readFileSync(new URL("../../apps/web/e2e/app.spec.ts", import.meta.url), "utf8"));
    for (const r of REPLACED) expect(spec).toContain(r.to);
  });
});

describe("U2's recorded replacements (owner decision U2-A9)", () => {
  it("are the four lines U1 pinned on what it had not built, each now in its file, each giving its reason", async () => {
    const { REPLACED_U2 } = await import("../../tools/guard-lib.js");
    expect(REPLACED_U2.map((r) => r.file)).toEqual(["menu.test.ts", "menu.test.ts", "tapmenu.spec.ts", "tapmenu.spec.ts"]);
    for (const r of REPLACED_U2) {
      expect(r.why).toMatch(/U2-A9|U2-A16/);
      const path = r.file === "menu.test.ts" ? "../../apps/web/src/world/menu.test.ts" : "../../apps/web/e2e/tapmenu.spec.ts";
      const src = readFileSync(new URL(path, import.meta.url), "utf8");
      expect(src).toContain(r.to);
      expect(src).not.toContain(r.from);
    }
  });
});

describe("U3's recorded replacements (owner decision U3-A5)", () => {
  it("are the one Journey-list line U2 pinned on what it had not built, now in its file, giving its reason", async () => {
    const { REPLACED_U3, REPLACED_U4_JOURNEYS, REPLACED_U5_JOURNEYS, REPLACED_U6_JOURNEYS } = await import("../../tools/guard-lib.js");
    expect(REPLACED_U3.map((r) => r.file)).toEqual(["journeys.test.ts"]);
    for (const r of REPLACED_U3) {
      expect(r.why).toMatch(/U3-A5/);
      // The file as U3 left it: U4-A6 and U5-A7 (owner) replaced the same line again, each checked in its own describe below.
      const src = [...REPLACED_U6_JOURNEYS, ...REPLACED_U5_JOURNEYS, ...REPLACED_U4_JOURNEYS].reduce((t, u) => t.replace(u.to, u.from), readFileSync(new URL("../../apps/web/src/modes/learn/journeys.test.ts", import.meta.url), "utf8"));
      expect(src).toContain(r.to);
      expect(src).not.toContain(r.from);
    }
  });

  it("are honoured by compareSuites", async () => {
    const { REPLACED_U3 } = await import("../../tools/guard-lib.js");
    const r = REPLACED_U3[0]!;
    const src = (line: string) => `describe("the Journeys of U2", () => {\n  it("are Journeys 1–3, in order, each a lesson of kind journey", () => {\n    ${line}\n  });\n});\n`;
    const main = [{ path: "apps/web/src/modes/learn/journeys.test.ts", source: src(r.from) }];
    const branch = [{ path: "apps/web/src/modes/learn/journeys.test.ts", source: src(r.to) }];
    expect(compareSuites(main, branch, REPLACED_U3)).toEqual([]);
    expect(compareSuites(main, branch, [])).toHaveLength(1);
  });
});

describe("U4's recorded replacements (U4-A1, Fable's race note)", () => {
  it("are the Journey 5 tier test's three reads, now one polled predicate in its file, giving its reason", async () => {
    const { REPLACED_U4 } = await import("../../tools/guard-lib.js");
    expect(REPLACED_U4).toHaveLength(3);
    const src = readFileSync(new URL("../../apps/web/e2e/starTiers.spec.ts", import.meta.url), "utf8");
    for (const r of REPLACED_U4) {
      expect(r.file).toBe("starTiers.spec.ts");
      expect(r.why).toMatch(/U4-A1/);
      expect(src).not.toContain(r.from);
    }
    expect(src).toContain("return (c.lines ?? 0) >= lines && (c.ghosts ?? 0) >= lines && c.marks === 7;");
  });

  it("are honoured by compareSuites, and only for that test", async () => {
    const { REPLACED_U4 } = await import("../../tools/guard-lib.js");
    const path = "apps/web/e2e/starTiers.spec.ts";
    const now = readFileSync(new URL("../../apps/web/e2e/starTiers.spec.ts", import.meta.url), "utf8");
    const at = now.indexOf("        // Poll lines, ghosts and rings together");
    const stop = now.indexOf(".toBe(true);", at) + ".toBe(true);".length;
    const before = now.slice(0, at) + REPLACED_U4.map((r) => `        ${r.from.startsWith("expect(c.") ? (r.from.includes("ghosts") ? "const c = await counts(page);\n        " : "") : ""}${r.from}`).join("\n") + now.slice(stop);
    expect(compareSuites([{ path, source: before }], [{ path, source: now }], REPLACED_U4)).toEqual([]);
    expect(compareSuites([{ path, source: before }], [{ path, source: now }], [])).toHaveLength(3);
  });
});

describe("U4's ladder replacements (U4-A5, owner's decision)", () => {
  it("are three lines, each now in its file in its new form, giving the owner's decision as the reason", async () => {
    const { REPLACED_U4_LADDER } = await import("../../tools/guard-lib.js");
    expect(REPLACED_U4_LADDER.map((r) => r.file)).toEqual(["ladderStars.test.ts", "ladder.test.ts", "thread.spec.ts"]);
    const where = { "ladderStars.test.ts": "apps/web/src/world/", "ladder.test.ts": "apps/web/src/world/", "thread.spec.ts": "apps/web/e2e/" } as Record<string, string>;
    for (const r of REPLACED_U4_LADDER) {
      const src = readFileSync(new URL(`../../${where[r.file]}${r.file}`, import.meta.url), "utf8");
      expect(src).toContain(r.to);
      expect(src).not.toContain(r.from);
      expect(r.why).toMatch(/U4-A5/);
    }
  });
  it("are honoured by compareSuites, and only for their tests", async () => {
    const { REPLACED_U4_LADDER } = await import("../../tools/guard-lib.js");
    const path = "apps/web/src/world/ladderStars.test.ts";
    const now = readFileSync(new URL("../../apps/web/src/world/ladderStars.test.ts", import.meta.url), "utf8");
    const before = now.replace(`expect(BUILT).toBe("U4");`, `expect(BUILT).toBe("U3");`);
    expect(compareSuites([{ path, source: before }], [{ path, source: now }], REPLACED_U4_LADDER)).toEqual([]);
    expect(compareSuites([{ path, source: before }], [{ path, source: now }], [])).toHaveLength(1);
  });
});

describe("U4's Journey list replacements (U4-A6, owner's decision)", () => {
  it("are two lines, each now in its file in its new form, giving the owner's decision as the reason", async () => {
    const { REPLACED_U4_JOURNEYS, REPLACED_U5_JOURNEYS, REPLACED_U6_JOURNEYS } = await import("../../tools/guard-lib.js");
    expect(REPLACED_U4_JOURNEYS.map((r) => r.file)).toEqual(["journeys.test.ts", "starJourneys.test.ts"]);
    for (const r of REPLACED_U4_JOURNEYS) {
      // The file as U4 left it: U5-A7 (owner) replaced the same line again, checked in its own describe below.
      const src = [...REPLACED_U6_JOURNEYS, ...REPLACED_U5_JOURNEYS].reduce((t, u) => t.replace(u.to, u.from), readFileSync(new URL(`../../apps/web/src/modes/learn/${r.file}`, import.meta.url), "utf8"));
      expect(src).toContain(r.to);
      expect(src).not.toContain(r.from);
      expect(r.why).toMatch(/U4-A6/);
    }
  });
  it("are honoured by compareSuites, and only for their tests", async () => {
    const { REPLACED_U4_JOURNEYS, REPLACED_U5_JOURNEYS, REPLACED_U6_JOURNEYS } = await import("../../tools/guard-lib.js");
    for (const r of REPLACED_U4_JOURNEYS) {
      const path = `apps/web/src/modes/learn/${r.file}`;
      const now = [...REPLACED_U6_JOURNEYS, ...REPLACED_U5_JOURNEYS].reduce((t, u) => t.replace(u.to, u.from), readFileSync(new URL(`../../${path}`, import.meta.url), "utf8"));
      const before = now.replace(r.to, r.from);
      expect(compareSuites([{ path, source: before }], [{ path, source: now }], REPLACED_U4_JOURNEYS)).toEqual([]);
      expect(compareSuites([{ path, source: before }], [{ path, source: now }], [])).toHaveLength(1);
    }
  });
});

describe("U5's Journey list replacements (U5-A7, owner's decision)", () => {
  it("are four lines in three files, each now in its file in its new form, giving the owner's decision as the reason", async () => {
    const { REPLACED_U5_JOURNEYS, REPLACED_U6_JOURNEYS } = await import("../../tools/guard-lib.js");
    expect(REPLACED_U5_JOURNEYS.map((r) => r.file)).toEqual(["journeys.test.ts", "starJourneys.test.ts", "galaxyJourneys.test.ts", "galaxyJourneys.test.ts"]);
    for (const r of REPLACED_U5_JOURNEYS) {
      // The file as U5 left it: U6-A7 (owner) replaced the same lines again, checked in its own describe below.
      const src = REPLACED_U6_JOURNEYS.reduce((t, u) => t.replace(u.to, u.from), readFileSync(new URL(`../../apps/web/src/modes/learn/${r.file}`, import.meta.url), "utf8"));
      expect(src).toContain(r.to);
      expect(src).not.toContain(r.from);
      expect(r.why).toMatch(/U5-A7/);
    }
  });
  it("are honoured by compareSuites, and only for their tests", async () => {
    const { REPLACED_U5_JOURNEYS, REPLACED_U6_JOURNEYS } = await import("../../tools/guard-lib.js");
    for (const r of REPLACED_U5_JOURNEYS) {
      const path = `apps/web/src/modes/learn/${r.file}`;
      const now = REPLACED_U6_JOURNEYS.reduce((t, u) => t.replace(u.to, u.from), readFileSync(new URL(`../../${path}`, import.meta.url), "utf8"));
      const before = now.replace(r.to, r.from);
      expect(compareSuites([{ path, source: before }], [{ path, source: now }], REPLACED_U5_JOURNEYS)).toEqual([]);
      expect(compareSuites([{ path, source: before }], [{ path, source: now }], [])).toHaveLength(1);
    }
  });
});

describe("U6's Journey list replacements (U6-A7, owner's decision)", () => {
  it("are four lines in four files, each now in its file in its new form, giving the owner's decision as the reason", async () => {
    const { REPLACED_U6_JOURNEYS } = await import("../../tools/guard-lib.js");
    expect(REPLACED_U6_JOURNEYS.map((r) => r.file)).toEqual(["journeys.test.ts", "starJourneys.test.ts", "galaxyJourneys.test.ts", "smallWorldJourneys.test.ts"]);
    for (const r of REPLACED_U6_JOURNEYS) {
      const src = readFileSync(new URL(`../../apps/web/src/modes/learn/${r.file}`, import.meta.url), "utf8");
      expect(src).toContain(r.to);
      expect(src).not.toContain(r.from);
      expect(r.why).toMatch(/U6-A7/);
    }
  });
  it("are honoured by compareSuites, and only for their tests", async () => {
    const { REPLACED_U6_JOURNEYS } = await import("../../tools/guard-lib.js");
    for (const r of REPLACED_U6_JOURNEYS) {
      const path = `apps/web/src/modes/learn/${r.file}`;
      const now = readFileSync(new URL(`../../${path}`, import.meta.url), "utf8");
      const before = now.replace(r.to, r.from);
      expect(compareSuites([{ path, source: before }], [{ path, source: now }], REPLACED_U6_JOURNEYS)).toEqual([]);
      expect(compareSuites([{ path, source: before }], [{ path, source: now }], [])).toHaveLength(1);
    }
  });
});

describe("U4's opening-view replacements (U4-A9, owner's decision)", () => {
  it("are the two lines of 'labels data far from today as approximate', each now in its new form, giving the decision", () => {
    expect(REPLACED_U4_OPENING.map((r) => r.file)).toEqual(["app.spec.ts", "app.spec.ts"]);
    const spec = readFileSync(new URL("../../apps/web/e2e/app.spec.ts", import.meta.url), "utf8");
    for (const r of REPLACED_U4_OPENING) {
      expect(spec).toContain(r.to);
      expect(spec).not.toContain(r.from);
      expect(r.why).toMatch(/U4-A9/);
    }
  });
  it("are honoured by compareSuites, and only for their test", () => {
    const path = "apps/web/e2e/app.spec.ts";
    const now = readFileSync(new URL(`../../${path}`, import.meta.url), "utf8");
    const before = REPLACED_U4_OPENING.reduce((t, u) => t.replace(u.to, u.from), now);
    expect(compareSuites([{ path, source: before }], [{ path, source: now }], REPLACED_U4_OPENING)).toEqual([]);
    expect(compareSuites([{ path, source: before }], [{ path, source: now }], []).length).toBeGreaterThan(0);
  });
});

describe("Phase 4's lesson list replacements (P4-A2, owner's decision)", () => {
  it("are the two lines of the lesson-list test, each now in its new form, giving the owner's decision", async () => {
    const { REPLACED_P4 } = await import("../../tools/guard-lib.js");
    expect(REPLACED_P4.map((r) => r.file)).toEqual(["lessons.test.ts", "lessons.test.ts"]);
    const src = readFileSync(new URL("../../apps/web/src/modes/learn/lessons.test.ts", import.meta.url), "utf8");
    for (const r of REPLACED_P4) {
      expect(src).toContain(r.to);
      expect(src).not.toContain(r.from);
      expect(r.why).toMatch(/P4-A2/);
    }
  });
  it("are honoured by compareSuites, and only for their test", async () => {
    const { REPLACED_P4 } = await import("../../tools/guard-lib.js");
    const path = "apps/web/src/modes/learn/lessons.test.ts";
    const now = readFileSync(new URL(`../../${path}`, import.meta.url), "utf8");
    const before = REPLACED_P4.reduce((t, r) => t.replace(r.to, r.from), now);
    expect(compareSuites([{ path, source: before }], [{ path, source: now }], REPLACED_P4)).toEqual([]);
    expect(compareSuites([{ path, source: before }], [{ path, source: now }], [])).toHaveLength(2);
  });
});


describe("R1's recorded replacement (the Rambam section's ARROWS row, ARCHITECTURE 2 as amended)", () => {
  it("is the one line of the U1 table test, now in its file with the new row, giving the amendment as the reason", async () => {
    const { REPLACED_R1 } = await import("../../tools/guard-lib.js");
    expect(REPLACED_R1).toHaveLength(1);
    const r = REPLACED_R1[0]!;
    expect(r.file).toBe("arrows-u1.test.ts");
    expect(r.why).toMatch(/R0 amendment/);
    expect(r.to).toBe(r.from.replace(` });`, ` "rambam-model": ["calendar"], });`));
    const src = readFileSync(new URL("../lint/arrows-u1.test.ts", import.meta.url), "utf8").replace(/\s+/g, " ");
    expect(src).toContain(r.to);
    expect(src).not.toContain(r.from);
  });

  it("is honoured by compareSuites, and only with the record", async () => {
    const { REPLACED_R1 } = await import("../../tools/guard-lib.js");
    const path = "tests/lint/arrows-u1.test.ts";
    const now = readFileSync(new URL("../lint/arrows-u1.test.ts", import.meta.url), "utf8");
    const before = now.replace(`      "rambam-model": ["calendar"],\n`, "");
    expect(before).not.toBe(now);
    expect(compareSuites([{ path, source: before }], [{ path, source: now }], REPLACED_R1)).toEqual([]);
    expect(compareSuites([{ path, source: before }], [{ path, source: now }], [])).toHaveLength(1);
  });
});

describe("R3: the Sun's eccentricity from the Rambam's table (owner, 16 December 2026)", () => {
  it("replaces exactly seven pinned figures, each the same claim at the new size", async () => {
    const { REPLACED_R3 } = await import("../../tools/guard-lib.js");
    expect(REPLACED_R3).toHaveLength(7);
    for (const r of REPLACED_R3) {
      expect(r.why).toContain("13:4");
      expect(r.from).not.toBe(r.to);
    }
  });
});

describe("R3: Unit E, the Moon, is built", () => {
  it("replaces exactly the two lines that held Unit E as coming, each by the next unbuilt unit", async () => {
    const { REPLACED_R3_MOON } = await import("../../tools/guard-lib.js");
    expect(REPLACED_R3_MOON).toHaveLength(2);
    for (const r of REPLACED_R3_MOON) {
      expect(r.why).toContain("Unit E");
      expect(r.from).not.toBe(r.to);
    }
    expect(REPLACED_R3_MOON[0]!.to).toContain(`["d", "e"]`);
    expect(REPLACED_R3_MOON[1]!.to).toContain("rambam-unit-f");
    expect(REPLACED_R3_MOON[1]!.to).toContain("toBeDisabled");
  });
});

describe("R4: Unit F, the sighting, is built", () => {
  it("replaces exactly the two lines that held Unit F as coming, each by the next unbuilt unit", async () => {
    const { REPLACED_R3_MOON, REPLACED_R4 } = await import("../../tools/guard-lib.js");
    expect(REPLACED_R4).toHaveLength(2);
    for (const r of REPLACED_R4) {
      expect(r.why).toContain("Unit F");
      expect(r.from).not.toBe(r.to);
    }
    // Each replaces the line R3 left on main, not an older one.
    expect(REPLACED_R4[0]!.from).toBe(REPLACED_R3_MOON[0]!.to);
    expect(REPLACED_R4[1]!.from).toBe(REPLACED_R3_MOON[1]!.to);
    expect(REPLACED_R4[0]!.to).toContain(`["d", "e", "f"]`);
    expect(REPLACED_R4[1]!.to).toContain("rambam-unit-g");
    expect(REPLACED_R4[1]!.to).toContain("toBeDisabled");
  });
});

describe("R5: Units B and C, the fixed calendar and the tekufot, are built", () => {
  it("replaces exactly the one line that held Units B and C as coming", async () => {
    const { REPLACED_R4, REPLACED_R5 } = await import("../../tools/guard-lib.js");
    expect(REPLACED_R5).toHaveLength(1);
    for (const r of REPLACED_R5) {
      expect(r.why).toContain("Unit B");
      expect(r.why).toContain("Unit C");
      expect(r.from).not.toBe(r.to);
    }
    // It replaces the line R4 left on main, not an older one.
    expect(REPLACED_R5[0]!.from).toBe(REPLACED_R4[0]!.to);
    expect(REPLACED_R5[0]!.to).toContain(`["b", "c", "d", "e", "f"]`);
  });
});

describe("V3-1: Saturn's B ring follows the measurements", () => {
  it("replaces exactly S5's one line, keeping a bound that the B ring is drawn above the sky", async () => {
    const { REPLACED_V3 } = await import("../../tools/guard-lib.js");
    expect(REPLACED_V3).toHaveLength(1);
    const [r] = REPLACED_V3;
    expect(r!.why).toContain("V3-1");
    expect(r!.from).toContain("toBeGreaterThan(10)");
    expect(r!.to).toContain("- sky");
    const spec = readFileSync(new URL("../../apps/web/e2e/bodyLight.spec.ts", import.meta.url), "utf8");
    expect(spec).toContain(r!.to);
    expect(spec).toContain("V3-1: from their unlit side the A ring outshines the B ring");
  });
});
