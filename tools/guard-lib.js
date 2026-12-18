// @ts-check
/**
 * The CI guard of ARCHITECTURE 12.3, migration rules 1 and 2. Pure functions; tools/guard.js runs them
 * against git. Parsing uses the TypeScript 6.0.3 parser already installed for ESLint (no new dependency).
 *
 * Rule 1. Every test title on main must still exist (a file may move), and no `expect` statement inside an
 *         existing test may change or disappear. Expect statements outside any test (helpers such as
 *         `close()`) are held to the same rule, per file. A test may not become skipped, and may not gain
 *         a new `test.skip(...)` / `it.skip(...)` call inside it, nor be wrapped in a skipped suite
 *         (`describe.skip`, `test.describe.skip`). `.only` is refused anywhere on the branch. Tables
 *         (`it.each(rows)("title")`) are tracked by their title. Playwright's `test.describe` titles are
 *         part of the chain, as Vitest's `describe` titles are.
 * Rule 2. Nothing under the frozen paths may change.
 */
import ts from "typescript";

export const FROZEN = ["packages/calendar/", "docs/SPEC-RAMBAM.md", "docs/reference/rambam_ref.py", "docs/reference/rambam-vectors.json"];

/**
 * Expect lines that may be replaced, once, by exactly the line named: an owner's recorded decision, never a
 * convenience. Each names its file (by name), its test, the old line, the new line and the decision.
 * @type {readonly { file: string, test: string, from: string, to: string, why: string }[]}
 */
export const REPLACED = [
  {
    file: "app.spec.ts",
    test: "labels data far from today as approximate",
    from: `await expect(page.getByTestId("quality-tag")).toHaveText("Real data");`,
    to: `await expect(page.getByTestId("honesty-tag")).toHaveText(/^\\W*Real data$/);`,
    why: "Owner decision A9 (8 Dec 2026): retire the version 1 quality tag by the Phase 3 gate; the computed honesty tag says the same",
  },
  {
    file: "app.spec.ts",
    test: "labels data far from today as approximate",
    from: `await expect(page.getByTestId("quality-tag")).toHaveText("Real data, approximate");`,
    to: `await expect(page.getByTestId("honesty-tag")).toHaveText(/^\\W*Real data, approximate$/);`,
    why: "Owner decision A9 (8 Dec 2026): retire the version 1 quality tag by the Phase 3 gate; the computed honesty tag says the same",
  },
];

/** Files the guard reads as tests. */
export const isTestFile = (/** @type {string} */ p) => /\.(test|spec)\.[cm]?[jt]sx?$/.test(p);

const TEST_FNS = new Set(["it", "test"]);
const SUITE_FNS = new Set(["describe"]);
/** Modifiers that stop a test from running (Vitest's and Playwright's). */
const LOOSE = new Set(["skip", "todo", "fails", "fixme", "fail"]);
/** Modifiers that leave a test or suite as it is. */
const PLAIN = new Set(["concurrent", "sequential", "serial", "parallel", "each"]);

/** @param {string} s */
const squash = (s) => s.replace(/\s+/g, " ").trim();

/**
 * `it("x")` → { kind: "test", mods: [] }; `test.describe.skip("x")` → { kind: "suite", mods: ["skip"] };
 * `it.each(rows)("x")` → { kind: "test", mods: ["each"] }. Anything else is null.
 * @param {ts.Expression} e
 * @returns {{ kind: "test" | "suite", base: string, mods: string[] } | null}
 */
function classify(e) {
  // A table: the callee is itself a call, `it.each(rows)`.
  if (ts.isCallExpression(e)) {
    const inner = classify(e.expression);
    return inner && inner.mods.includes("each") ? inner : null;
  }
  /** @type {string[]} */
  const mods = [];
  let cur = e;
  while (ts.isPropertyAccessExpression(cur)) {
    mods.unshift(cur.name.text);
    cur = cur.expression;
  }
  if (!ts.isIdentifier(cur)) return null;
  const base = cur.text;
  const known = (/** @type {string[]} */ m) => m.every((x) => LOOSE.has(x) || PLAIN.has(x) || x === "only");
  if (SUITE_FNS.has(base) && known(mods)) return { kind: "suite", base, mods };
  if (base === "test" && mods[0] === "describe" && known(mods.slice(1))) return { kind: "suite", base, mods: mods.slice(1) };
  if (TEST_FNS.has(base) && known(mods)) return { kind: "test", base, mods };
  return null;
}

/** @param {ts.Expression | undefined} arg @param {ts.SourceFile} sf */
function titleOf(arg, sf) {
  if (!arg) return null;
  if (ts.isStringLiteral(arg) || ts.isNoSubstitutionTemplateLiteral(arg)) return arg.text;
  if (ts.isTemplateExpression(arg)) return arg.getText(sf).slice(1, -1);
  return null;
}

/** Does this expression statement start from `expect(...)` (possibly awaited)? @param {ts.Expression} e */
function rootsInExpect(e) {
  let cur = e;
  for (;;) {
    if (ts.isAwaitExpression(cur) || ts.isParenthesizedExpression(cur) || ts.isNonNullExpression(cur)) cur = cur.expression;
    else if (ts.isCallExpression(cur) || ts.isPropertyAccessExpression(cur) || ts.isElementAccessExpression(cur)) {
      if (ts.isCallExpression(cur) && ts.isIdentifier(cur.expression) && cur.expression.text === "expect") return true;
      if (ts.isCallExpression(cur) && ts.isPropertyAccessExpression(cur.expression) && ts.isIdentifier(cur.expression.expression) && cur.expression.expression.text === "expect") return true; // expect.soft(...)
      cur = cur.expression;
    } else return false;
  }
}

/**
 * @typedef {{ title: string, modifier: string | null, expects: string[], innerSkips: number }} TestEntry
 * @param {string} path
 * @param {string} source
 * @returns {{ tests: TestEntry[], fileExpects: string[], onlys: string[] }}
 */
export function extractTests(path, source) {
  const sf = ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true, path.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  /** @type {TestEntry[]} */
  const tests = [];
  /** @type {string[]} */
  const fileExpects = [];
  /** @type {string[]} */
  const onlys = [];
  const looseOf = (/** @type {string[]} */ mods) => mods.find((m) => LOOSE.has(m)) ?? null;

  /** @param {ts.Node} node @param {string[]} chain @param {TestEntry | null} current @param {string | null} inherited */
  function visit(node, chain, current, inherited) {
    if (ts.isCallExpression(node)) {
      const c = classify(node.expression);
      const title = titleOf(node.arguments[0], sf);
      if (c && title !== null) {
        const name = [...chain, title].join(" › ");
        if (c.mods.includes("only")) onlys.push(name);
        const loose = looseOf(c.mods) ?? inherited;
        if (c.kind === "suite") {
          for (const a of node.arguments.slice(1)) visit(a, [...chain, title], current, loose);
          return;
        }
        /** @type {TestEntry} */
        const entry = { title: name, modifier: loose, expects: [], innerSkips: 0 };
        tests.push(entry);
        for (const a of node.arguments.slice(1)) visit(a, chain, entry, loose);
        return;
      }
      // `test.skip()` or `test.skip(condition, "why")` inside a test: no title of its own.
      if (c && c.kind === "test" && current && looseOf(c.mods)) current.innerSkips++;
    }
    if (ts.isExpressionStatement(node) && rootsInExpect(node.expression)) {
      (current ? current.expects : fileExpects).push(squash(node.getText(sf)));
    }
    // A helper written as `const ok = (a) => expect(a)...` has no statement; its body is the expect.
    if (ts.isArrowFunction(node) && !ts.isBlock(node.body) && rootsInExpect(node.body)) {
      (current ? current.expects : fileExpects).push(squash(node.body.getText(sf)));
    }
    ts.forEachChild(node, (n) => visit(n, chain, current, inherited));
  }
  visit(sf, [], null, null);
  return { tests, fileExpects, onlys };
}

/** Multiset difference: what `need` has that `have` lacks. @param {string[]} need @param {string[]} have */
function missing(need, have) {
  const counts = new Map();
  for (const h of have) counts.set(h, (counts.get(h) ?? 0) + 1);
  const out = [];
  for (const n of need) {
    const k = counts.get(n) ?? 0;
    if (k > 0) counts.set(n, k - 1);
    else out.push(n);
  }
  return out;
}

const base = (/** @type {string} */ p) => p.slice(p.lastIndexOf("/") + 1);

/**
 * U2's recorded replacements (owner decision U2-A9, 8 December 2026: "Update them, listed in STATUS"): U1's
 * tests pinned what U1 had not built, and U2 builds it. Kept apart from the Phase 3 list, whose own test pins it.
 * @type {readonly { file: string, test: string, from: string, to: string, why: string }[]}
 */
export const REPLACED_U2 = [
  {
    file: "menu.test.ts",
    test: "menuFor (JOURNEYS 2.3) › in Stand, Look from here leads; in Orbit, Fly to leads (JOURNEYS 2.4)",
    from: `expect(show(body("Earth"), "explore", "stand")).toBe("lookFrom flyTo orbit");`,
    to: `expect(show(body("Earth"), "explore", "stand")).toBe("lookFrom flyTo orbit landHere rideAlong measure trail card months");`,
    why: "Owner decision U2-A9 (8 Dec 2026): U1 pinned what it had not built; U2 items 3 and 9 add Land here, Ride along, Measure, Trail and Card, and item 10 Months and years here (at most five show, the rest under More, JOURNEYS 2.4)",
  },
  {
    file: "menu.test.ts",
    test: "menuFor (JOURNEYS 2.3) › in Stand, Look from here leads; in Orbit, Fly to leads (JOURNEYS 2.4)",
    from: `expect(show(body("Earth"), "explore", "orbit")).toBe("flyTo orbit lookFrom");`,
    to: `expect(show(body("Earth"), "explore", "orbit")).toBe("flyTo orbit lookFrom landHere rideAlong measure trail card months");`,
    why: "Owner decision U2-A9 (8 Dec 2026): U1 pinned what it had not built; U2 items 3 and 9 add Land here, Ride along, Measure, Trail and Card, and item 10 Months and years here (at most five show, the rest under More, JOURNEYS 2.4)",
  },
  {
    file: "tapmenu.spec.ts",
    test: "the tap menu › a tap on the Earth offers Fly to, Orbit and Look from here; Esc closes it",
    from: `await expect(menu.getByRole("button")).toHaveText(["×", "Fly to", "Orbit", "Look from here"]);`,
    to: `await expect(menu.getByRole("button")).toHaveText(["×", "Fly to", "Orbit", "Look from here", "Land here", "Ride along", "More"]);`,
    why: "Owner decision U2-A9 (8 Dec 2026): U1 pinned what it had not built; U2 items 3 and 9 add Land here, Ride along, Measure, Trail and Card, and item 10 Months and years here (at most five show, the rest under More, JOURNEYS 2.4)",
  },
  {
    file: "tapmenu.spec.ts",
    test: "the tap menu › a tap on empty space offers Fly here, and goes there",
    from: `await expect(menu.locator(".actions button")).toHaveText(["Fly here"]);`,
    to: `await expect(menu.locator(".actions button")).toHaveText(["Fly here", "Measure from here"]);`,
    why: "U2-A16 (8 Dec 2026): Fable's U2 audit recommended Measure from here for a point (JOURNEYS 2.5), taken under the owner's standing instruction to take all of Fable's recommendations; U1 pinned what it had not built, as under U2-A9",
  },
];

/**
 * U3's replacements (owner decision U3-A5, 9 Dec 2026, taken on Fable's U3 audit under the owner's standing
 * instruction). U2 pinned what it had not built: the Journey list of three and the dark star rungs. The second
 * change (thread.spec.ts "the scale ladder…": acen and eye move from the disabled loop to the enabled loop) keeps
 * every expect line's text, so the guard cannot see it; it is recorded in STATUS (U3 fix pass) instead.
 */
export const REPLACED_U3 = [
  {
    file: "journeys.test.ts",
    test: "the Journeys of U2 › are Journeys 1–3, in order, each a lesson of kind journey",
    from: `expect(JOURNEYS.map((f) => f.lesson.id)).toEqual(["j1-beam", "j2-molad-moon", "j3-grand-tour"]);`,
    to: `expect(JOURNEYS.map((f) => f.lesson.id)).toEqual(["j1-beam", "j2-molad-moon", "j3-grand-tour", "j4-sun-as-star", "j5-orion"]);`,
    why: "Owner decision U3-A5 (9 Dec 2026): U3 adds Journeys 4 and 5 (JOURNEYS 6) to the one Journey list; Fable's U3 audit recommended joining the lists",
  },
];

/**
 * U4's replacements (U4-A1, 9 Dec 2026: Fable's race note at the U3 GO, taken under the owner's standing
 * instruction to follow Fable's recommendations). The Journey 5 tier test polled the lines, then read the ghosts
 * and rings once; a landing flight can change them between the two reads. The three checks now sit in one
 * polled predicate, with the same bounds.
 */
const J5_TIER_TEST = "the star Journeys on the ${tier} tier › Journey 5, ${step}: the figure is drawn, its ghost and rings too, in its own blue";
const J5_TIER_TO =
  "await expect .poll( async () => { const c = await counts(page); return (c.lines ?? 0) >= lines && (c.ghosts ?? 0) >= lines && c.marks === 7; }, { timeout: 90_000 }, ) .toBe(true);";
const J5_TIER_WHY = "U4-A1 (9 Dec 2026): Fable's race note at the U3 GO; the three checks are polled together, bounds unchanged";
export const REPLACED_U4 = [
  "await expect.poll(async () => (await counts(page)).lines ?? 0, { timeout: 90_000 }).toBeGreaterThanOrEqual(lines);",
  "expect(c.ghosts).toBeGreaterThanOrEqual(lines);",
  "expect(c.marks).toBe(7);",
].map((from) => ({ file: "starTiers.spec.ts", test: J5_TIER_TEST, from, to: J5_TIER_TO, why: J5_TIER_WHY }));

/**
 * U4-A5, owner's decision (9 Dec 2026 18:29 UTC): U4 lights the ladder's last rungs, as ARCHITECTURE 12.5 plans (the
 * Galaxy's centre, the nearest large galaxy, the galaxy map's reach, the observable universe). Three lines pinned the
 * phase before it: the phase the build is at, the list of rungs, and the Galaxy's rung dark in the browser. Same
 * pattern as U2-A9 and U3-A5.
 */
export const REPLACED_U4_LADDER = [
  {
    file: "ladderStars.test.ts",
    test: "the star rungs (U3) › U3 lights Alpha Centauri and the naked-eye stars; the Galaxy's centre stays dark",
    from: `expect(BUILT).toBe("U3");`,
    to: `expect(BUILT).toBe("U4");`,
  },
  {
    file: "ladder.test.ts",
    test: "the rungs (JOURNEYS 3.4) › U2 lights the near rungs and the light-day; Alpha Centauri, the naked-eye stars and the Galaxy stay dark",
    from: `expect(RUNGS.map((r) => r.id)).toEqual(["person", "earth", "moon-orbit", "au", "neptune", "lightday", "acen", "eye", "centre"]);`,
    to: `expect(RUNGS.map((r) => r.id)).toEqual(["person", "earth", "moon-orbit", "au", "neptune", "lightday", "acen", "eye", "centre", "andromeda", "web", "universe"]);`,
  },
  {
    file: "thread.spec.ts",
    test: "the scale ladder: U2's rungs lit, the stars' and the Galaxy's dark; a rung flies to its scale",
    from: "await expect(page.getByTestId(`rung-${id}`)).toBeDisabled();",
    to: "await expect(page.getByTestId(`rung-${id}`)).toBeEnabled();",
  },
].map((r) => ({ ...r, why: "U4-A5 (owner, 9 Dec 2026): U4 lights the ladder's last rungs (ARCHITECTURE 12.5); same pattern as U2-A9 and U3-A5" }));

/**
 * U4-A6 (owner, 9 Dec 2026): Journeys 6 and 7 join the one Journey list, so the two lines that pin that list to
 * Journeys 1–5 now pin it to Journeys 1–7. Same pattern as U3-A5.
 */
export const REPLACED_U4_JOURNEYS = [
  {
    file: "journeys.test.ts",
    test: "the Journeys of U2 › are Journeys 1–3, in order, each a lesson of kind journey",
    from: `expect(JOURNEYS.map((f) => f.lesson.id)).toEqual(["j1-beam", "j2-molad-moon", "j3-grand-tour", "j4-sun-as-star", "j5-orion"]);`,
    to: `expect(JOURNEYS.map((f) => f.lesson.id)).toEqual(["j1-beam", "j2-molad-moon", "j3-grand-tour", "j4-sun-as-star", "j5-orion", "j6-milky-way", "j7-galaxies-hide"]);`,
  },
  {
    file: "starJourneys.test.ts",
    test: "the Journeys of U3 › are Journeys 4 and 5, in order, each a lesson of kind journey, and the player lists them after Journeys 1–3",
    from: `expect(LESSON_LIST.filter((l) => l.lesson.kind === "journey").map((l) => l.lesson.number)).toEqual([1, 2, 3, 4, 5]);`,
    to: `expect(LESSON_LIST.filter((l) => l.lesson.kind === "journey").map((l) => l.lesson.number)).toEqual([1, 2, 3, 4, 5, 6, 7]);`,
  },
].map((r) => ({ ...r, why: "U4-A6 (owner, 9 Dec 2026): Journeys 6 and 7 join the one Journey list (JOURNEYS 6); same pattern as U3-A5" }));

/**
 * U5-A7 (owner, 16 Dec 2026): Journey 8 joins the one Journey list, so the lines that pin that list to Journeys 1–7
 * now pin it to Journeys 1–8, and Journey 7's test finds Journeys 6 and 7 by place rather than as the last two.
 */
export const REPLACED_U5_JOURNEYS = [
  {
    file: "journeys.test.ts",
    test: "the Journeys of U2 › are Journeys 1–3, in order, each a lesson of kind journey",
    from: `expect(JOURNEYS.map((f) => f.lesson.id)).toEqual(["j1-beam", "j2-molad-moon", "j3-grand-tour", "j4-sun-as-star", "j5-orion", "j6-milky-way", "j7-galaxies-hide"]);`,
    to: `expect(JOURNEYS.map((f) => f.lesson.id)).toEqual(["j1-beam", "j2-molad-moon", "j3-grand-tour", "j4-sun-as-star", "j5-orion", "j6-milky-way", "j7-galaxies-hide", "j8-rocks-ice"]);`,
  },
  {
    file: "starJourneys.test.ts",
    test: "the Journeys of U3 › are Journeys 4 and 5, in order, each a lesson of kind journey, and the player lists them after Journeys 1–3",
    from: `expect(LESSON_LIST.filter((l) => l.lesson.kind === "journey").map((l) => l.lesson.number)).toEqual([1, 2, 3, 4, 5, 6, 7]);`,
    to: `expect(LESSON_LIST.filter((l) => l.lesson.kind === "journey").map((l) => l.lesson.number)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);`,
  },
  {
    file: "galaxyJourneys.test.ts",
    test: "the Journeys of U4 › are Journeys 6 and 7, in order, each a lesson of kind journey, and the player lists them after Journeys 1–5",
    from: `expect(JOURNEYS.slice(-2).map((f) => f.lesson.id)).toEqual(["j6-milky-way", "j7-galaxies-hide"]);`,
    to: `expect(JOURNEYS.slice(5, 7).map((f) => f.lesson.id)).toEqual(["j6-milky-way", "j7-galaxies-hide"]);`,
  },
  {
    file: "galaxyJourneys.test.ts",
    test: "the Journeys of U4 › are Journeys 6 and 7, in order, each a lesson of kind journey, and the player lists them after Journeys 1–5",
    from: `expect(LESSON_LIST.filter((l) => l.lesson.kind === "journey").map((l) => l.lesson.number)).toEqual([1, 2, 3, 4, 5, 6, 7]);`,
    to: `expect(LESSON_LIST.filter((l) => l.lesson.kind === "journey").map((l) => l.lesson.number)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);`,
  },
].map((r) => ({ ...r, why: "U5-A7 (owner, 16 Dec 2026): Journey 8 joins the one Journey list; same pattern as U3-A5 and U4-A6" }));

/**
 * U6-A7 (owner, 16 Dec 2026): Journey 9 joins the one Journey list, so the lines that pin that list to Journeys 1–8
 * now pin it to Journeys 1–9, and Journey 8's test finds Journey 8 by place rather than as the last.
 */
export const REPLACED_U6_JOURNEYS = [
  {
    file: "journeys.test.ts",
    test: "the Journeys of U2 › are Journeys 1–3, in order, each a lesson of kind journey",
    from: `expect(JOURNEYS.map((f) => f.lesson.id)).toEqual(["j1-beam", "j2-molad-moon", "j3-grand-tour", "j4-sun-as-star", "j5-orion", "j6-milky-way", "j7-galaxies-hide", "j8-rocks-ice"]);`,
    to: `expect(JOURNEYS.map((f) => f.lesson.id)).toEqual(["j1-beam", "j2-molad-moon", "j3-grand-tour", "j4-sun-as-star", "j5-orion", "j6-milky-way", "j7-galaxies-hide", "j8-rocks-ice", "j9-day-month-year"]);`,
  },
  {
    file: "starJourneys.test.ts",
    test: "the Journeys of U3 › are Journeys 4 and 5, in order, each a lesson of kind journey, and the player lists them after Journeys 1–3",
    from: `expect(LESSON_LIST.filter((l) => l.lesson.kind === "journey").map((l) => l.lesson.number)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);`,
    to: `expect(LESSON_LIST.filter((l) => l.lesson.kind === "journey").map((l) => l.lesson.number)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);`,
  },
  {
    file: "galaxyJourneys.test.ts",
    test: "the Journeys of U4 › are Journeys 6 and 7, in order, each a lesson of kind journey, and the player lists them after Journeys 1–5",
    from: `expect(LESSON_LIST.filter((l) => l.lesson.kind === "journey").map((l) => l.lesson.number)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);`,
    to: `expect(LESSON_LIST.filter((l) => l.lesson.kind === "journey").map((l) => l.lesson.number)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);`,
  },
  {
    file: "smallWorldJourneys.test.ts",
    test: "the Journey of U5 › joins the one Journey list after Journey 7 (owner decision U5-A7), and the player lists it",
    from: `expect(JOURNEYS.at(-1)!.lesson.id).toBe("j8-rocks-ice");`,
    to: `expect(JOURNEYS[7]!.lesson.id).toBe("j8-rocks-ice");`,
  },
].map((r) => ({ ...r, why: "U6-A7 (owner, 16 Dec 2026): Journey 9 joins the one Journey list; same pattern as U5-A7" }));

/**
 * Compare the test suite on main with the suite on the branch. Returns one message per violation.
 * @param {{ path: string, source: string }[]} mainFiles
 * @param {{ path: string, source: string }[]} branchFiles
 */
// Not an expect line, so not in any REPLACED list: e2e/ladderFar.spec.ts's frame-time bound gained one display step
// (2 × the Solar System median + 16.7 ms) on the owner's choice of 17 Dec 2026, STATUS flag V1b-9.
export function compareSuites(mainFiles, branchFiles, replaced = REPLACED) {
  const violations = [];
  const main = mainFiles.map((f) => ({ path: f.path, ...extractTests(f.path, f.source) }));
  const branch = branchFiles.map((f) => ({ path: f.path, ...extractTests(f.path, f.source) }));

  /** @type {Map<string, TestEntry[]>} */
  const byTitle = new Map();
  // .only silently skips every other test in its file (Playwright does not refuse it by itself).
  for (const f of branch) for (const t of f.onlys) violations.push(`${f.path}: .only is not allowed ("${t}")`);
  for (const f of branch) for (const t of f.tests) byTitle.set(t.title, [...(byTitle.get(t.title) ?? []), t]);

  for (const f of main) {
    for (const t of f.tests) {
      const pool = byTitle.get(t.title) ?? [];
      if (pool.length === 0) {
        violations.push(`${f.path}: test "${t.title}" no longer exists`);
        continue;
      }
      // Take the candidate that keeps the most of this test's expects.
      let bestI = 0;
      let bestMissing = Infinity;
      pool.forEach((cand, i) => {
        const m = missing(t.expects, cand.expects).length;
        if (m < bestMissing) [bestI, bestMissing] = [i, m];
      });
      const cand = pool.splice(bestI, 1)[0];
      if (!cand) continue;
      for (const e of missing(t.expects, cand.expects)) {
        const r = replaced.find((x) => x.file === base(f.path) && x.test === t.title && x.from === e);
        if (r && cand.expects.includes(r.to)) continue;
        violations.push(`${f.path}: test "${t.title}" lost or changed: ${e}`);
      }
      if (!(t.modifier && LOOSE.has(t.modifier)) && cand.modifier && LOOSE.has(cand.modifier))
        violations.push(`${f.path}: test "${t.title}" became .${cand.modifier}`);
      if (cand.innerSkips > t.innerSkips) violations.push(`${f.path}: test "${t.title}" gained a skip inside it`);
    }
    if (f.fileExpects.length > 0) {
      const same = branch.find((b) => b.path === f.path) ?? branch.find((b) => base(b.path) === base(f.path));
      const have = same ? same.fileExpects : [];
      for (const e of missing(f.fileExpects, have)) violations.push(`${f.path}: expect outside any test lost or changed: ${e}`);
    }
  }
  return violations;
}

/** @param {string[]} changedPaths */
export const frozenViolations = (changedPaths) =>
  changedPaths.filter((p) => FROZEN.some((f) => (f.endsWith("/") ? p.startsWith(f) : p === f))).map((p) => `frozen path changed: ${p}`);

/**
 * U4-A9 (owner, 9 Dec 2026, two cards): in Explore the Milky Way is drawn wherever the stars are (Fable's U4 audit,
 * S1), so the opening view shows it and the honesty tag, the weakest item, says Model at any date. The test keeps its
 * point by reading the bodies' "Real data, approximate" from the honesty list.
 */
export const REPLACED_U4_OPENING = [
  {
    from: `await expect(page.getByTestId("honesty-tag")).toHaveText(/^\\W*Real data$/);`,
    to: `await expect(page.getByTestId("honesty-tag")).toHaveText(/^\\W*Model$/);`,
  },
  {
    from: `await expect(page.getByTestId("honesty-tag")).toHaveText(/^\\W*Real data, approximate$/);`,
    to: `await expect(page.getByTestId("honesty-list")).toContainText(/Real data, approximate: Earth,[^●]* Moon/);`,
  },
].map((r) => ({ ...r, file: "app.spec.ts", test: "labels data far from today as approximate", why: "U4-A9 (owner, 9 Dec 2026): the Milky Way in the opening view makes the tag Model (Fable's U4 audit S1)" }));

/**
 * P4-A2 (owner, 10 Dec 2026, on a card): Lessons 4–10 join the one lesson list, so the test that pins that list to
 * the Prologue and Lessons 1–3 now pins it to Lessons 0–10 (its two lines: the ids and the numbers).
 */
export const REPLACED_P4 = [
  {
    from: `expect(LESSONS.map((f) => f.lesson.id)).toEqual(["00-prologue", "01-month", "02-molad", "03-seeing"]);`,
    to: `expect(LESSONS.map((f) => f.lesson.id)).toEqual(["00-prologue", "01-month", "02-molad", "03-seeing", "04-witnesses", "05-sun-year", "06-moon-year", "07-leap-year", "08-fixed-calendar", "09-birkat-hachamah", "10-long-view"]);`,
  },
  {
    from: `expect(LESSONS.map((f) => f.lesson.number)).toEqual([0, 1, 2, 3]);`,
    to: `expect(LESSONS.map((f) => f.lesson.number)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);`,
  },
].map((r) => ({
  ...r,
  file: "lessons.test.ts",
  test: "the lessons of Phase 3 › are the Prologue and Lessons 1–3, in order, with distinct ids",
  why: "P4-A2 (owner, 10 Dec 2026): Lessons 4–10 join the one lesson list (STORYBOARDS 3); same pattern as U4-A6",
}));


/**
 * R1 (ARCHITECTURE 2, amendment of 16 December 2026, approved by the owner with decisions R1–R6 of
 * RAMBAM-SECTION-PLAN): `ARROWS` gains the row `"rambam-model": ["calendar"]`. The U1 test that pins the whole
 * table now pins it with that row; every other row is as it was, and the new row has its own lint tests
 * (tests/lint/arrows-rambam.test.ts).
 */
export const REPLACED_R1 = [
  {
    file: "arrows-u1.test.ts",
    test: "the table itself › has the three new rows and leaves the others as they were",
    from: `expect(ARROWS).toEqual({ time: [], frames: ["time"], ephemeris: ["time", "frames", "sky"], calendar: ["time"], physics: ["time"], lessons: ["time"], sky: ["time", "frames"], catalog: ["time", "frames", "sky"], });`,
    to: `expect(ARROWS).toEqual({ time: [], frames: ["time"], ephemeris: ["time", "frames", "sky"], calendar: ["time"], physics: ["time"], lessons: ["time"], sky: ["time", "frames"], catalog: ["time", "frames", "sky"], "rambam-model": ["calendar"], });`,
    why: "R0 amendment to ARCHITECTURE 2 (owner, 16 Dec 2026, decisions R1–R6): the ARROWS row for packages/rambam-model; no other row changes",
  },
];

/**
 * R3 (owner, 16 Dec 2026 15:25 UTC, card "From the Rambam's own table"): the Sun's eccentricity is taken from the
 * Rambam's table 13:4 (2;04,54) instead of al-Battani's 2;04,45. Each pinned figure that followed from the old size
 * is replaced by the same claim at the new size; no tolerance changes and no claim is dropped.
 */
const WHY_R3 = "owner's decision of 16 Dec 2026: the Sun's eccentricity from the Rambam's table 13:4 (2;04,54), not al-Battani's 2;04,45";
export const REPLACED_R3 = [
  {
    file: "modelChecks.test.ts",
    test: "model.* checks › each fit holds within the spec's tolerance, as a lesson would state it",
    from: `expect(run({ fn: "model.sunEquationFit", path: "max", near: 0.54, tol: 0.01 }).ok).toBe(true);`,
    to: `expect(run({ fn: "model.sunEquationFit", path: "max", near: 0.5, tol: 0.01 }).ok).toBe(true);`,
    why: WHY_R3,
  },
  {
    file: "units.test.ts",
    test: "Unit D's checks (CLAUDE.md: every factual claim has a check CI runs) › formats a value as the beat shows it",
    from: `expect(showValue(d3.values.fit!)).toBe("0.54");`,
    to: `expect(showValue(d3.values.fit!)).toBe("0.50");`,
    why: WHY_R3,
  },
  {
    file: "units.test.ts",
    test: "Unit D's checks (CLAUDE.md: every factual claim has a check CI runs) › formats a value as the beat shows it",
    from: `expect(showValue(d3.values.greatest!)).toBe("1°59′09″");`,
    to: `expect(showValue(d3.values.greatest!)).toBe("1°59′18″");`,
    why: WHY_R3,
  },
  {
    file: "units.test.ts",
    test: "Unit D's checks (CLAUDE.md: every factual claim has a check CI runs) › the cards' fixed claims hold: 1°59′ at most, within 1′, 2;04,45, 1½″ in ten days, six times",
    from: `expect(CONSTANTS.sunEccentricity).toBeCloseTo(2 + 4 / 60 + 45 / 3600, 12);`,
    to: `expect(CONSTANTS.sunEccentricity).toBeCloseTo(2 + 4 / 60 + 54 / 3600, 12);`,
    why: WHY_R3,
  },
  {
    file: "units.test.ts",
    test: "Unit D's checks (CLAUDE.md: every factual claim has a check CI runs) › the cards' fixed claims hold: 1°59′ at most, within 1′, 2;04,45, 1½″ in ten days, six times",
    from: `expect(en.rambam.card.eccentric.sizes).toContain("2;04,45");`,
    to: `expect(en.rambam.card.eccentric.sizes).toContain("2;04,54");`,
    why: WHY_R3,
  },
  {
    file: "drawing.test.ts",
    test: "the enlarged view (SPEC 8) › arcs at the Earth are drawn to the enlarged body and marked toScale: false; their values stay the calendar's",
    from: `expect(s.geoLongitude).toBeCloseTo(43.79, 2);`,
    to: `expect(s.geoLongitude).toBeCloseTo(43.8, 2);`,
    why: WHY_R3,
  },
  {
    file: "rambam.spec.ts",
    test: "R2: tap any circle, point, angle or number for its card, with the halacha and the source chip",
    from: `await expect(page.getByTestId("source-chip")).toContainText("al-Battani");`,
    to: `await expect(page.getByTestId("source-chip")).toContainText("table of 13:4");`,
    why: WHY_R3,
  },
];

const WHY_R3_MOON = "phase R3 builds Unit E, the Moon (RAMBAM-SECTION-PLAN 8; the owner's go of 16 Dec 2026): the unit that showed as coming is now built, so the next unbuilt unit, F, takes its place";
/** R3, Unit E: the two lines that held Unit E as not yet built. */
export const REPLACED_R3_MOON = [
  {
    file: "units.test.ts",
    test: "units A–G (plan 6) › lists the seven units in order; R2 builds only Unit D",
    from: `expect(UNITS.filter((u) => u.beats.length > 0).map((u) => u.id)).toEqual(["d"]);`,
    to: `expect(UNITS.filter((u) => u.beats.length > 0).map((u) => u.id)).toEqual(["d", "e"]);`,
    why: WHY_R3_MOON,
  },
  {
    file: "rambam.spec.ts",
    test: "R2: a link opens the section at its unit, evening and beat",
    from: `await expect(page.getByTestId("rambam-unit-e")).toBeDisabled();`,
    to: `await expect(page.getByTestId("rambam-unit-f")).toBeDisabled();`,
    why: WHY_R3_MOON,
  },
];

const WHY_R4 = "phase R4 builds Unit F, the sighting (RAMBAM-SECTION-PLAN 8; the owner's go of 17 Dec 2026): the unit that showed as coming is now built, so the next unbuilt unit, G, takes its place";
export const REPLACED_R4 = [
  {
    file: "units.test.ts",
    test: "units A–G (plan 6) › lists the seven units in order; R2 builds only Unit D",
    from: `expect(UNITS.filter((u) => u.beats.length > 0).map((u) => u.id)).toEqual(["d", "e"]);`,
    to: `expect(UNITS.filter((u) => u.beats.length > 0).map((u) => u.id)).toEqual(["d", "e", "f"]);`,
    why: WHY_R4,
  },
  {
    file: "rambam.spec.ts",
    test: "R2: a link opens the section at its unit, evening and beat",
    from: `await expect(page.getByTestId("rambam-unit-f")).toBeDisabled();`,
    to: `await expect(page.getByTestId("rambam-unit-g")).toBeDisabled();`,
    why: WHY_R4,
  },
];

const WHY_R5 = "phase R5 builds Unit B, the fixed calendar, and Unit C, the tekufot (RAMBAM-SECTION-PLAN 8; the owner's \"Continue to r5\" of 17 Dec 2026): the two units that showed as coming are now built, so the built list adds b and c";

/**
 * Phase R5: Units B and C are built. The pinned list of built units gains b and c; the line that held them as
 * coming is replaced by the same claim one phase on (guard.test.ts "R5"). The rambam.spec.ts line that holds
 * Unit G as coming stays true and is not touched.
 */
export const REPLACED_R5 = [
  {
    file: "units.test.ts",
    test: "units A–G (plan 6) › lists the seven units in order; R2 builds only Unit D",
    from: `expect(UNITS.filter((u) => u.beats.length > 0).map((u) => u.id)).toEqual(["d", "e", "f"]);`,
    to: `expect(UNITS.filter((u) => u.beats.length > 0).map((u) => u.id)).toEqual(["b", "c", "d", "e", "f"]);`,
    why: WHY_R5,
  },
];

/**
 * V3-1 (owner, 17 Dec 2026, "Yes, follow the measurements"): with the rings drawn from their measured optical depth,
 * the B ring (τ ≈ 2.5) seen from its unlit side is nearly dark, as Cassini's pictures show. bodyLight's S5 pinned the
 * pre-V3 drawing choice (30 % of the light through the ring, a grey value above 10); it now holds the B ring above
 * the empty sky beside it, and a new test holds the pattern (the A ring brighter than the B ring; the B ring darkens
 * the globe behind it).
 */
export const REPLACED_V3 = [
  {
    file: "bodyLight.spec.ts",
    test: "the worlds' light on the low tier (V1b) › S5: Saturn's rings seen from their unlit side are dim but drawn",
    from: `expect(v[Math.floor(v.length / 2)]!).toBeGreaterThan(10);`,
    to: `expect(v[Math.floor(v.length / 2)]! - sky).toBeGreaterThan(3);`,
    why: "V3-1 (owner, 17 Dec 2026): Saturn's B ring follows the measurements and is nearly dark from its unlit side",
  },
];
