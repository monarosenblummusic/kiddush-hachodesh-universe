// @ts-check
/**
 * CI guard for ARCHITECTURE 12.3, migration rules 1 and 2.
 *   node tools/guard.js [base]      (base defaults to origin/main)
 * Compares the working tree with the merge base of HEAD and `base`, so tests added on main later never
 * count against a branch. Exits 1 and lists every violation if a test was deleted or loosened, or a
 * frozen path changed.
 */
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { REPLACED, REPLACED_U2, REPLACED_U3, REPLACED_U4, REPLACED_U4_LADDER, REPLACED_U4_JOURNEYS, REPLACED_U4_OPENING, REPLACED_P4, REPLACED_U5_JOURNEYS, REPLACED_U6_JOURNEYS, REPLACED_R1, REPLACED_R3, REPLACED_R3_MOON, REPLACED_R4, REPLACED_R5, REPLACED_V3, compareSuites, frozenViolations, isTestFile } from "./guard-lib.js";

const git = (/** @type {string[]} */ ...args) => execFileSync("git", args, { encoding: "utf8", maxBuffer: 1 << 28 });

const ref = process.argv[2] ?? "origin/main";
const mergeBase = git("merge-base", "HEAD", ref).trim();

const mainPaths = git("ls-tree", "-r", "--name-only", mergeBase).split("\n").filter(isTestFile);
const mainFiles = mainPaths.map((path) => ({ path, source: git("show", `${mergeBase}:${path}`) }));

const branchPaths = git("ls-files", "--cached", "--others", "--exclude-standard").split("\n").filter(Boolean);
const branchFiles = branchPaths.filter(isTestFile).flatMap((path) => {
  try {
    return [{ path, source: readFileSync(path, "utf8") }];
  } catch {
    return []; // deleted in the working tree
  }
});

const changed = [
  ...git("diff", "--name-only", mergeBase).split("\n"),
  ...git("ls-files", "--others", "--exclude-standard").split("\n"),
].filter(Boolean);

const violations = [...frozenViolations(changed), ...compareSuites(mainFiles, branchFiles, [...REPLACED, ...REPLACED_U2, ...REPLACED_U3, ...REPLACED_U4, ...REPLACED_U4_LADDER, ...REPLACED_U4_JOURNEYS, ...REPLACED_U4_OPENING, ...REPLACED_P4, ...REPLACED_U5_JOURNEYS, ...REPLACED_U6_JOURNEYS, ...REPLACED_R1, ...REPLACED_R3, ...REPLACED_R3_MOON, ...REPLACED_R4, ...REPLACED_R5, ...REPLACED_V3])];
console.log(`guard: compared ${mainFiles.length} test files at ${mergeBase.slice(0, 7)} (${ref}) with ${branchFiles.length} on this branch`);
if (violations.length > 0) {
  for (const v of violations) console.error(`  ✗ ${v}`);
  console.error(`guard: ${violations.length} violation(s) of ARCHITECTURE 12.3 rules 1–2`);
  process.exit(1);
}
console.log("guard: no test deleted or loosened; frozen paths unchanged");
