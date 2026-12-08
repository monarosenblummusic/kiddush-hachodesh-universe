/**
 * ARCHITECTURE 6.5 and 12.3 rule 7: every version 1 link opens the same view.
 * `url.v1-golden.json` was recorded from the old rig before any camera code changed
 * (commit 7c1411d). The old rig is removed (rule 7); the Observer is checked against the file in url.v2.test.ts.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { V1_LINKS, type V1Answer } from "./testing/v1links.ts";

const FILE = new URL("./url.v1-golden.json", import.meta.url);

const golden = JSON.parse(readFileSync(FILE, "utf8")) as { answers: V1Answer[] };

describe("version 1 links: the golden file (ARCHITECTURE 6.5)", () => {
  it("holds every link of the table, in order", () => {
    expect(golden.answers.map((a) => a.link)).toEqual([...V1_LINKS]);
  });

  it("covers each of the ten bodies, both modes, both languages, with and without dist and hd, and malformed links", () => {
    const links = golden.answers.map((a) => a.link);
    for (const b of ["Sun", "Mercury", "Venus", "Earth", "Moon", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune"]) {
      expect(links.some((l) => l.includes(`focus=${b}&`) && l.includes("dist="))).toBe(true);
      expect(links.some((l) => l.includes(`focus=${b}&`) && !l.includes("dist="))).toBe(true);
    }
    expect(links.some((l) => l.includes("mode=calculator") && l.includes("hd="))).toBe(true);
    expect(links.some((l) => l.includes("lang=he"))).toBe(true);
    expect(links.some((l) => l.includes("jd=banana"))).toBe(true);
  });
});
