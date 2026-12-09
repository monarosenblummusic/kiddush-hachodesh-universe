/**
 * CI runs the mid and high tier picture tests in their own job (Fable's U3 audit follow-up, U4): every spec that
 * forces a tier is in that job's list, the list names only specs that exist, and the two halves are both run.
 */
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PICTURE_SPECS } from "../../apps/web/e2e/pictureSpecs.ts";

const E2E = new URL("../../apps/web/e2e/", import.meta.url);
const specs = readdirSync(E2E).filter((f) => f.endsWith(".spec.ts"));
const ci = readFileSync(new URL("../../.github/workflows/ci.yml", import.meta.url), "utf8");

describe("the picture tests' own CI job", () => {
  it("lists every spec that forces the mid or high tier, and nothing else", () => {
    const forcing = specs.filter((f) => /khu\.tier/.test(readFileSync(new URL(f, E2E), "utf8")));
    expect([...PICTURE_SPECS].sort()).toEqual(forcing.sort());
  });
  it("the workflow runs both halves, each after the unit tests", () => {
    expect(ci).toMatch(/\n {2}e2e:\n[\s\S]*?E2E_PART: main/);
    expect(ci).toMatch(/\n {2}e2e-pictures:\n[\s\S]*?E2E_PART: pictures/);
    expect(ci.match(/needs: check/g)).toHaveLength(2);
  });
});
