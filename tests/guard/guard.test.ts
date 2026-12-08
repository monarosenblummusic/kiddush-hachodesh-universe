/**
 * ARCHITECTURE 12.3, migration rules 1 and 2: the CI guard.
 * Rule 1: no test is deleted or loosened. Every test title on `main` must still exist,
 * and no `expect` line inside an existing test may change or disappear.
 * Rule 2: the calendar is frozen.
 */
import { describe, expect, it } from "vitest";
import { FROZEN, compareSuites, extractTests, frozenViolations } from "../../tools/guard-lib.js";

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
