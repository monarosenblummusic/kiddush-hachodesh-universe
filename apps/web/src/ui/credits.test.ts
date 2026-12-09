/**
 * PHASE3-AUDIT S5 and ARCHITECTURE 9: an attribution page in the app, generated from the one manifest file so it
 * cannot go stale. Every source a built file names, and every library the app ships, is credited with its licence.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { creditsFrom, type Manifest } from "./credits.ts";

const manifest = JSON.parse(readFileSync(new URL("../../public/data/manifest.json", import.meta.url), "utf8")) as Manifest;
const ephemerisPkg = JSON.parse(readFileSync(new URL("../../../../packages/ephemeris/package.json", import.meta.url), "utf8")) as {
  dependencies: Record<string, string>;
};

describe("the credits page (PHASE3-AUDIT S5)", () => {
  const credits = creditsFrom(manifest);

  it("credits every source of every built file, once, with its licence and its words", () => {
    for (const f of manifest.files) {
      const c = credits.filter((x) => x.name === f.source.name && x.version === f.source.version);
      expect(c, f.path).toHaveLength(1);
      expect(c[0]!.licence).toBe(f.source.licence);
      expect(c[0]!.credit).toBe(f.source.credit);
    }
  });

  it("names the star catalogue under CC BY-SA 4.0", () => {
    const hyg = credits.find((c) => c.name === "HYG database")!;
    expect(hyg.licence).toBe("CC BY-SA 4.0");
    expect(hyg.credit).toMatch(/David Nash/);
  });

  it("keeps astronomy-engine's MIT notice, at the version the app is built with", () => {
    const ae = credits.find((c) => c.name === "astronomy-engine")!;
    expect(ae.licence).toBe("MIT");
    expect(ae.version).toBe(ephemerisPkg.dependencies["astronomy-engine"]);
  });

  it("never lists the test-only calendar cross-check, which may not ship (GPL)", () => {
    expect(credits.some((c) => /hebcal/i.test(c.name))).toBe(false);
  });

  it("credits the published models U4 draws from: the Milky Way's shape and the Sun's lap, and the edge of the observable universe", () => {
    const names = credits.map((c) => c.name);
    expect(names.some((n) => /Bland-Hawthorn/.test(n))).toBe(true);
    expect(names.some((n) => /Planck 2018/.test(n))).toBe(true);
    for (const m of manifest.models ?? []) expect(credits.filter((c) => c.name === m.name)).toHaveLength(1);
  });
});
