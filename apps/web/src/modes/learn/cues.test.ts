/** Turning a step's cues into a clock and an Observer (ARCHITECTURE 4.4: a cue builds a target and starts a Flight). */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PC_AU, PC_LY } from "@khu/sky";
import { parseConstellations } from "../../world/constellationLines.ts";
import { ALPHA_CEN, ORION, namedStar, starAt, useStarCatalogue } from "../../world/starCatalogue.ts";
import { hebrewToEday, molad } from "@khu/calendar";
import { JERUSALEM, horizontal, nextNewMoon, sunset } from "@khu/ephemeris";
import { jdFromChalakim } from "@khu/time";
import { parseLesson } from "@khu/lessons";
import { contextAt, goalMet, goalTarget, resolveTime, targetObserver } from "./cues.ts";
import { jdOfIso, siderealReturn } from "./checks.ts";
import { pinTarget } from "../calculator/pin.ts";

const L = parseLesson({
  id: "09-test",
  number: 9,
  titleKey: "t",
  minutes: 1,
  steps: [
    { id: "a", say: "a", next: "tap", time: { civil: "2028-04-25", at: "sunset", offsetMin: 20, rate: 0, playing: false }, show: ["thread", "ecliptic"], observer: { ctl: "stand", site: "jerusalem" } },
    { id: "b", say: "b", next: "tap", time: { rate: 1, playing: true }, hide: ["thread"] },
    { id: "c", say: "c", next: "tap", observer: { ctl: "orbit", focus: "Earth", distanceMeters: 1e9 }, show: ["stations"] },
    { id: "d", say: "d", next: "tap", time: { hebrew: { y: 5787, m: 7, d: 1 }, at: "molad" } },
  ],
});

describe("contextAt", () => {
  it("folds the cues of every step up to this one, so a link into the middle sets the same scene", () => {
    const c = contextAt(L, 2);
    expect(c.overlays).toEqual(["ecliptic", "stations"]);
    expect(c.time).toEqual({ civil: "2028-04-25", at: "sunset", offsetMin: 20, rate: 1, playing: true });
    expect(c.observer).toEqual({ ctl: "orbit", focus: "Earth", distanceMeters: 1e9 });
  });

  it("a later date replaces the earlier one with everything that came with it", () => {
    expect(contextAt(L, 3).time).toEqual({ hebrew: { y: 5787, m: 7, d: 1 }, at: "molad" });
  });

  it("the first step is its own context", () => {
    const c = contextAt(L, 0);
    expect(c.overlays).toEqual(["thread", "ecliptic"]);
    expect(c.observer).toEqual({ ctl: "stand", site: "jerusalem" });
  });
});

describe("resolveTime", () => {
  it("sunset plus minutes on a civil date", () => {
    const r = resolveTime({ civil: "2028-04-25", at: "sunset", offsetMin: 20, rate: 0, playing: false }, 0);
    expect(r.jd).toBeCloseTo(sunset(jdOfIso("2028-04-25"), JERUSALEM)! + 20 / 1440, 9);
    expect(r).toMatchObject({ rate: 0, playing: false });
  });

  it("a Hebrew date at sunset plus 20 minutes is the Calculator's pin for that date", () => {
    const r = resolveTime({ hebrew: { y: 4938, m: 2, d: 2 }, at: "sunset", offsetMin: 20 }, 0);
    const pin = pinTarget(hebrewToEday(4938, 2, 2));
    expect(pin.kind).toBe("pinned");
    expect(r.jd).toBeCloseTo((pin as { jd: number }).jd, 9);
  });

  it("the molad of a Hebrew month, on the timeline of ARCHITECTURE 3", () => {
    expect(resolveTime({ hebrew: { y: 5787, m: 7, d: 1 }, at: "molad" }, 0).jd).toBe(jdFromChalakim(molad(5787, 0)));
    expect(resolveTime({ hebrew: { y: 5787, m: 8, d: 1 }, at: "molad" }, 0).jd).toBe(jdFromChalakim(molad(5787, 1)));
  });

  it("the next new Moon; no date keeps the present time; only rate and play change nothing else", () => {
    expect(resolveTime({ civil: "2028-05-20", at: "newMoon" }, 0).jd).toBe(nextNewMoon(jdOfIso("2028-05-20")));
    expect(resolveTime({ rate: 2, playing: true }, 2461000)).toEqual({ rate: 2, playing: true });
    expect(resolveTime({ at: "sunset" }, 2461000.5).jd).toBe(sunset(2461000.5, JERUSALEM));
  });
});

describe("targetObserver", () => {
  it("standing in Jerusalem facing a body looks where the body is", () => {
    const jd = sunset(jdOfIso("2028-04-25"), JERUSALEM)!;
    const o = targetObserver({ ctl: "stand", site: "jerusalem", look: { body: "Moon" }, fov: 30 }, jd);
    const h = horizontal("Moon", jd, JERUSALEM);
    expect(o.anchor).toEqual({ kind: "site", body: "Earth", latDeg: JERUSALEM.lat, lonDeg: JERUSALEM.lon });
    expect(o.controller).toEqual({ kind: "stand", lookAzDeg: h.az, lookAltDeg: h.alt });
    expect(o.fovDeg).toBe(30);
  });

  it("an orbit cue orbits its focus at its distance and angles", () => {
    const o = targetObserver({ ctl: "orbit", focus: "Sun", distanceMeters: 6e12, az: 0.6, el: 0.9 }, 0);
    expect(o.anchor).toMatchObject({ kind: "body", id: "Sun" });
    expect(o.controller).toEqual({ kind: "orbit", distanceMeters: 6e12, azimuth: 0.6, elevation: 0.9 });
  });
});

describe("goals", () => {
  it("the star flag's return and the next new Moon, met when the clock is stopped within half a day", () => {
    const ref = nextNewMoon(jdOfIso("2028-05-20"));
    expect(goalTarget("sidereal-return", ref)).toBe(siderealReturn(ref));
    expect(goalTarget("new-moon", ref)).toBe(nextNewMoon(ref + 1));
    const t = goalTarget("new-moon", ref);
    expect(goalMet("new-moon", ref, t + 0.4, false)).toBe(true);
    expect(goalMet("new-moon", ref, t + 0.4, true)).toBe(false); // still running
    expect(goalMet("new-moon", ref, t - 0.6, false)).toBe(false);
  });
});

describe("targetObserver: a place among the stars (U3, Journeys 4 and 5)", () => {
  useStarCatalogue(parseConstellations(JSON.parse(readFileSync(new URL("../../../public/data/constellations.json", import.meta.url), "utf8"))));
  const jd = jdOfIso("2026-09-12");
  const years = (jd - 2451545) / 365.25;
  const forward = (o: ReturnType<typeof targetObserver>) => {
    const q = o.orientation;
    // Camera −z through the quaternion.
    const [x, y, z, w] = [q.x, q.y, q.z, q.w];
    return { x: -(2 * (x * z + w * y)), y: -(2 * (y * z - w * x)), z: -(1 - 2 * (x * x + y * y)) };
  };
  const unit = (v: { x: number; y: number; z: number }) => {
    const n = Math.hypot(v.x, v.y, v.z);
    return { x: v.x / n, y: v.y / n, z: v.z / n };
  };
  it("stands 4.31 light-years toward Alpha Centauri, a free point in LOCAL, and faces the Sun", () => {
    const o = targetObserver({ ctl: "space", toward: ALPHA_CEN, ly: 4.31, look: { star: "Sun" } }, jd);
    expect(o.anchor.kind).toBe("point");
    if (o.anchor.kind !== "point") return;
    const p = o.anchor.position;
    expect(p.frame).toBe("LOCAL");
    expect(Math.hypot(p.x, p.y, p.z) * PC_LY).toBeCloseTo(4.31, 6);
    const a = starAt(namedStar(ALPHA_CEN), years);
    const u = unit(a);
    expect(unit(p).x).toBeCloseTo(u.x, 9);
    const f = forward(o);
    const back = unit({ x: -p.x, y: -p.y, z: -p.z });
    expect(f.x * back.x + f.y * back.y + f.z * back.z).toBeGreaterThan(1 - 1e-9);
  });
  it("adds AU to light-years; across Orion is at right angles to the belt and faces Alnilam", () => {
    const o = targetObserver({ ctl: "space", toward: ALPHA_CEN, au: 1000, look: { star: "Sun" } }, jd);
    if (o.anchor.kind === "point") expect(Math.hypot(o.anchor.position.x, o.anchor.position.y, o.anchor.position.z) * PC_AU).toBeCloseTo(1000, 6);
    const s = targetObserver({ ctl: "space", toward: "orion-side", ly: 500, look: { star: ORION.Alnilam } }, jd);
    if (s.anchor.kind !== "point") throw new Error("a point");
    const p = s.anchor.position;
    const belt = unit(namedStar(ORION.Alnilam).p);
    expect(Math.abs(unit(p).x * belt.x + unit(p).y * belt.y + unit(p).z * belt.z)).toBeLessThan(0.02);
    const al = starAt(namedStar(ORION.Alnilam), years);
    const want = unit({ x: al.x - p.x, y: al.y - p.y, z: al.z - p.z });
    const f = forward(s);
    expect(f.x * want.x + f.y * want.y + f.z * want.z).toBeGreaterThan(1 - 1e-9);
  });
});
