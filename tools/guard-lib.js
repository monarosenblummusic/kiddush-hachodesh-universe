// @ts-check
/**
 * The CI guard of ARCHITECTURE 12.3, migration rules 1 and 2. Pure functions; tools/guard.js runs them
 * against git. Parsing uses the TypeScript 6.0.3 parser already installed for ESLint (no new dependency).
 *
 * Rule 1. Every test title on main must still exist (a file may move), and no `expect` statement inside an
 *         existing test may change or disappear. Expect statements outside any test (helpers such as
 *         `close()`) are held to the same rule, per file. A test may not become skipped, and may not gain
 *         a new `test.skip(...)` / `it.skip(...)` call inside it.
 * Rule 2. Nothing under the frozen paths may change.
 */
import ts from "typescript";

export const FROZEN = ["packages/calendar/", "docs/SPEC-RAMBAM.md", "docs/reference/rambam_ref.py", "docs/reference/rambam-vectors.json"];

/** Files the guard reads as tests. */
export const isTestFile = (/** @type {string} */ p) => /\.(test|spec)\.[cm]?[jt]sx?$/.test(p);

const TEST_FNS = new Set(["it", "test"]);
const SUITE_FNS = new Set(["describe"]);
const LOOSE = new Set(["skip", "todo", "fails"]);

/** @param {string} s */
const squash = (s) => s.replace(/\s+/g, " ").trim();

/**
 * `it("x")` → { base: "it", modifier: null }; `test.skip("x")` → { base: "test", modifier: "skip" }.
 * @param {ts.Expression} e
 * @returns {{ base: string, modifier: string | null } | null}
 */
function callee(e) {
  if (ts.isIdentifier(e)) return { base: e.text, modifier: null };
  if (ts.isPropertyAccessExpression(e) && ts.isIdentifier(e.expression)) return { base: e.expression.text, modifier: e.name.text };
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
 * @returns {{ tests: TestEntry[], fileExpects: string[] }}
 */
export function extractTests(path, source) {
  const sf = ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true, path.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  /** @type {TestEntry[]} */
  const tests = [];
  /** @type {string[]} */
  const fileExpects = [];

  /** @param {ts.Node} node @param {string[]} chain @param {TestEntry | null} current */
  function visit(node, chain, current) {
    if (ts.isCallExpression(node)) {
      const c = callee(node.expression);
      const title = titleOf(node.arguments[0], sf);
      if (c && title !== null && SUITE_FNS.has(c.base)) {
        for (const a of node.arguments.slice(1)) visit(a, [...chain, title], current);
        return;
      }
      if (c && title !== null && TEST_FNS.has(c.base) && (c.modifier === null || LOOSE.has(c.modifier) || c.modifier === "only")) {
        /** @type {TestEntry} */
        const entry = { title: [...chain, title].join(" › "), modifier: c.modifier, expects: [], innerSkips: 0 };
        tests.push(entry);
        for (const a of node.arguments.slice(1)) visit(a, chain, entry);
        return;
      }
      if (c && current && TEST_FNS.has(c.base) && c.modifier !== null && LOOSE.has(c.modifier)) current.innerSkips++;
    }
    if (ts.isExpressionStatement(node) && rootsInExpect(node.expression)) {
      (current ? current.expects : fileExpects).push(squash(node.getText(sf)));
    }
    // A helper written as `const ok = (a) => expect(a)...` has no statement; its body is the expect.
    if (ts.isArrowFunction(node) && !ts.isBlock(node.body) && rootsInExpect(node.body)) {
      (current ? current.expects : fileExpects).push(squash(node.body.getText(sf)));
    }
    ts.forEachChild(node, (n) => visit(n, chain, current));
  }
  visit(sf, [], null);
  return { tests, fileExpects };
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
 * Compare the test suite on main with the suite on the branch. Returns one message per violation.
 * @param {{ path: string, source: string }[]} mainFiles
 * @param {{ path: string, source: string }[]} branchFiles
 */
export function compareSuites(mainFiles, branchFiles) {
  const violations = [];
  const main = mainFiles.map((f) => ({ path: f.path, ...extractTests(f.path, f.source) }));
  const branch = branchFiles.map((f) => ({ path: f.path, ...extractTests(f.path, f.source) }));

  /** @type {Map<string, TestEntry[]>} */
  const byTitle = new Map();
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
      for (const e of missing(t.expects, cand.expects)) violations.push(`${f.path}: test "${t.title}" lost or changed: ${e}`);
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
