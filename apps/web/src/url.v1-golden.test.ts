/**
 * ARCHITECTURE 6.5 and 12.3 rule 7: every version 1 link opens the same view.
 * `url.v1-golden.json` was recorded from the old rig before any camera code changed
 * (run with KHU_RECORD_GOLDEN=1 to record; never re-record to make a test pass).
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { V1_LINKS, oldRigAnswer, type V1Answer } from "./testing/v1links.ts";

const FILE = new URL("./url.v1-golden.json", import.meta.url);

if (process.env.KHU_RECORD_GOLDEN === "1") {
  if (existsSync(FILE)) throw new Error("url.v1-golden.json exists; it is recorded once, from the old rig");
  writeFileSync(FILE, JSON.stringify({ recordedFrom: "old rig (world.ts cameraPosition, Sky.tsx lookAt)", answers: V1_LINKS.map(oldRigAnswer) }, null, 1) + "\n");
}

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

  it("the old rig still gives exactly the recorded answers (bit-identical)", () => {
    for (const a of golden.answers) expect(oldRigAnswer(a.link)).toStrictEqual(a);
  });
});
