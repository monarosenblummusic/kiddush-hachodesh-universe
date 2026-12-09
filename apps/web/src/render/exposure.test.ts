/**
 * Eye adaptation, computed (ARCHITECTURE 5.5): adaptation() and exposure() as pure functions, and the three scenes
 * whose outcome is known.
 */
import { describe, expect, it } from "vitest";
import { length, normalize, vec3, type Position } from "@khu/frames";
import { magnitudeToLux, sunMagnitude } from "@khu/sky";
import {
  ADAPT_MAX_DT_S, DARK_LIMIT_MAG, L_DARK, SETTLED_MAG, adaptation, discness, exposedOverThreshold, exposure, luminanceForLimit, settled, starLimit, stepAdaptation, viewSolidAngle,
  type EyeScene, type Source,
} from "./exposure.ts";
import { eyeScene } from "./eye.ts";
import { observerPose, standAt } from "../world/observer.ts";
import { observerWorld as W, positionsAt, tree } from "../world/world.ts";
import { telescopeGain } from "../world/instruments.ts";
import { starLimitMag } from "../world/sky.ts";

const SIRIUS = -1.46; // the brightest star: a limit below this shows no stars
const VIEW = viewSolidAngle(45, 16 / 9);
const src = (o: Partial<Source>): Source => ({ id: "x", lux: 1, sizePx: 0.2, share: 0, inView: 1, ...o });
const scene = (sources: Source[], extra: Partial<EyeScene> = {}): EyeScene => ({ sources, viewSr: VIEW, skyLuminance: 0, ground: null, ...extra });

describe("exposure: the pure functions (ARCHITECTURE 5.5)", () => {
  it("a dark-adapted eye at 45° sees to magnitude 6.5, and exposure is capped there", () => {
    const L = adaptation(scene([])).luminance;
    expect(L).toBe(L_DARK);
    expect(starLimit(L)).toBeCloseTo(DARK_LIMIT_MAG, 9);
    expect(exposure(L_DARK / 100)).toBe(exposure(L_DARK));
    expect(exposedOverThreshold(6.5, L)).toBeCloseTo(1, 9);
  });

  it("every factor of 100 in surrounding brightness costs five magnitudes", () => {
    expect(starLimit(L_DARK * 100) - starLimit(L_DARK)).toBeCloseTo(-5, 9);
    expect(starLimit(luminanceForLimit(1.2))).toBeCloseTo(1.2, 9);
  });

  it("the telescope adds 5·log10(N) magnitudes", () => {
    expect(starLimit(L_DARK, telescopeGain(4.5))).toBeCloseTo(11.5, 9);
  });

  it("more light in view never raises exposure", () => {
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let n = 0; n < 300; n++) {
      const base = Array.from({ length: 1 + Math.floor(rnd() * 5) }, (_, i) => src({ id: `b${i}`, lux: 10 ** (rnd() * 12 - 8), sizePx: rnd() * 40, share: rnd() * 0.3, inView: rnd() }));
      const extra = src({ id: "new", lux: 10 ** (rnd() * 12 - 8), sizePx: rnd() * 40, share: rnd() * 0.3, inView: rnd() });
      const sky = rnd() < 0.5 ? 0 : 10 ** (rnd() * 6 - 4);
      const before = exposure(adaptation(scene(base, { skyLuminance: sky })).luminance);
      const after = exposure(adaptation(scene([...base, extra], { skyLuminance: sky })).luminance);
      expect(after).toBeLessThanOrEqual(before);
      const brighter = exposure(adaptation(scene(base.map((s) => ({ ...s, lux: s.lux * 3 })), { skyLuminance: sky })).luminance);
      expect(brighter).toBeLessThanOrEqual(before);
    }
  });

  it("exposure is continuous as a body enters the view and as a point grows into a disc", () => {
    // Split each path into 200 steps: no step may carry more than 2% of the whole change (a jump would carry it all).
    const at = (s: Partial<Source>) => adaptation(scene([src({ lux: 1e3, ...s })])).luminance;
    const px = (k: number) => 0.3 + (k * 2) / 200;
    const sh = (k: number) => (Math.PI * (px(k) / 2) ** 2) / 1e6;
    const enter = Math.abs(at({ inView: 1 }) - at({ inView: 0 }));
    const grow = Math.abs(at({ sizePx: px(200), share: sh(200) }) - at({ sizePx: px(0), share: sh(0) }));
    for (let i = 0; i < 200; i++) {
      expect(Math.abs(at({ inView: (i + 1) / 200 }) - at({ inView: i / 200 }))).toBeLessThanOrEqual(0.02 * enter);
      expect(Math.abs(at({ sizePx: px(i + 1), share: sh(i + 1) }) - at({ sizePx: px(i), share: sh(i) }))).toBeLessThanOrEqual(0.02 * grow + 1e-15);
    }
    expect(discness(0.5)).toBe(0);
    expect(discness(2)).toBe(1);
  });

  it("the eye moves in real seconds: quickly brighter, more slowly darker, settled within 3 seconds", () => {
    const run = (from: number, to: number) => {
      let L = from;
      let t = 0;
      while (!settled(L, to) && t < 10) {
        L = stepAdaptation(L, to, 1 / 60);
        t += 1 / 60;
      }
      return t;
    };
    const up = run(L_DARK, 1e5);
    const down = run(1e5, L_DARK);
    expect(up).toBeLessThan(down);
    expect(down).toBeLessThanOrEqual(3);
    expect(stepAdaptation(1, 1, 0.016)).toBe(1);
    expect(SETTLED_MAG).toBeLessThanOrEqual(0.01);
  });

  it("at 2 frames a second the eye still settles within 3 real seconds (a slow device is not a slow eye)", () => {
    const dt = Math.min(0.5, ADAPT_MAX_DT_S);
    let L = 1e5;
    let t = 0;
    while (!settled(L, L_DARK) && t < 10) {
      L = stepAdaptation(L, L_DARK, dt);
      t += 0.5;
    }
    expect(t).toBeLessThanOrEqual(3);
    // A long pause (a hidden tab) still steps no further than ADAPT_MAX_DT_S, and never past the target.
    expect(ADAPT_MAX_DT_S).toBeGreaterThanOrEqual(0.5);
    expect(stepAdaptation(1e5, L_DARK, ADAPT_MAX_DT_S)).toBeGreaterThanOrEqual(L_DARK);
  });

  it("Shade your eyes leaves out the single brightest source", () => {
    const s = scene([src({ id: "Sun", lux: 1e5, sizePx: 20, share: 1e-4 }), src({ id: "Earth", lux: 10, sizePx: 30, share: 3e-4 })]);
    expect(adaptation(s).by.id).toBe("Sun");
    expect(adaptation(s, true).by.id).toBe("Earth");
    expect(adaptation(s, true).luminance).toBeLessThan(adaptation(s).luminance);
  });
});

describe("exposure: the three scenes (ARCHITECTURE 5.5)", () => {
  it("Jerusalem, moonless night, dark sky: stars to magnitude 6.5", () => {
    const jd = 2461384.3333333335; // 9 December 2026, 20:00 UT, a day after new moon; the Moon is far below the horizon
    for (const look of [{ lookAzDeg: 90, lookAltDeg: 30 }, { lookAzDeg: 270, lookAltDeg: 10 }, { lookAzDeg: 0, lookAltDeg: 60 }]) {
      const o = standAt("Earth", 31.778, 35.235, look);
      const pose = observerPose(o, W, jd, 0);
      const s = eyeScene({ eye: pose.position, jd, look: pose.aim, fovDeg: 45, aspect: 16 / 9, heightPx: 800, standingOn: "Earth", enuToEcliptic: tree.get(pose.position.frame).rotationToParent(jd) });
      expect(s.sunAltDeg!).toBeLessThan(-18);
      expect(starLimit(adaptation(s).luminance)).toBeGreaterThan(6.45);
    }
  });

  it("on the Earth the sky alone gives Phase 3's twilight limit", () => {
    for (const alt of [5, 0, -4, -8, -12, -18, -30]) expect(starLimit(luminanceForLimit(starLimitMag(alt)))).toBeCloseTo(starLimitMag(alt), 9);
  });

  const moonDay = () => {
    const jd = 2461384.3333333335;
    for (let lon = -180; lon < 180; lon += 15) {
      const o = standAt("Moon", 0, lon, { lookAzDeg: 0, lookAltDeg: 0 });
      const pose = observerPose(o, W, jd, 0);
      const enu = tree.get(pose.position.frame).rotationToParent(jd);
      const s = eyeScene({ eye: pose.position, jd, look: pose.aim, fovDeg: 45, aspect: 16 / 9, heightPx: 800, standingOn: "Moon", enuToEcliptic: enu });
      if (s.sunAltDeg! > 25 && s.sunAltDeg! < 60) return { jd, lon, s };
    }
    throw new Error("no daylit longitude");
  };

  it("standing on the Moon by day, ground in view: no stars", () => {
    const { s } = moonDay();
    expect(s.ground!.share).toBeCloseTo(0.5, 2);
    expect(adaptation(s).by.kind).toBe("ground");
    expect(starLimit(adaptation(s).luminance)).toBeLessThan(SIRIUS);
  });

  it("…and with Shade your eyes and the ground out of view: stars", () => {
    const { jd, lon } = moonDay();
    // Looking up, away from the Sun (the Sun stands to the east or west at the equator).
    for (const az of [0, 180]) {
      const o = standAt("Moon", 0, lon, { lookAzDeg: az, lookAltDeg: 40 });
      const pose = observerPose(o, W, jd, 0);
      const s = eyeScene({ eye: pose.position, jd, look: pose.aim, fovDeg: 45, aspect: 16 / 9, heightPx: 800, standingOn: "Moon", enuToEcliptic: tree.get(pose.position.frame).rotationToParent(jd) });
      expect(s.ground!.share).toBe(0);
      expect(starLimit(adaptation(s, true).luminance)).toBeGreaterThan(3);
    }
  });

  it("100 AU from the Sun, Sun in view: one dazzling point, and stars beside it", () => {
    const jd = 2461384.3333333335;
    const sun = positionsAt(jd).bodies.get("Sun")!;
    const sunSolar = tree.toFrame(sun, "SOLAR", jd);
    const eye: Position = { frame: "SOLAR", x: sunSolar.x + 100, y: sunSolar.y, z: sunSolar.z + 0.3 };
    const toSun = tree.relative(eye, sun, jd, "EARTH");
    const s = eyeScene({ eye, jd, look: normalize(toSun), fovDeg: 45, aspect: 16 / 9, heightPx: 800, standingOn: null, enuToEcliptic: null });
    const sunSrc = s.sources.find((x) => x.id === "Sun")!;
    expect(sunSrc.sizePx).toBeLessThan(0.5); // a point
    expect(sunSrc.lux).toBeCloseTo(magnitudeToLux(sunMagnitude(length(toSun) / 149597870.7)), 6);
    const a = adaptation(s);
    expect(a.by.id).toBe("Sun");
    const limit = starLimit(a.luminance);
    expect(limit).toBeGreaterThan(3); // stars beside it
    expect(exposedOverThreshold(sunMagnitude(100), a.luminance)).toBeGreaterThan(1e6); // dazzling
  });

  it("at 1 AU, the Sun in view hides every star", () => {
    const jd = 2461384.3333333335;
    const sun = positionsAt(jd).bodies.get("Sun")!;
    const p = tree.toFrame(sun, "SOLAR", jd);
    const eye: Position = { frame: "SOLAR", x: p.x, y: p.y + 1, z: p.z };
    const s = eyeScene({ eye, jd, look: normalize(tree.relative(eye, sun, jd, "EARTH")), fovDeg: 45, aspect: 16 / 9, heightPx: 800, standingOn: null, enuToEcliptic: null });
    expect(starLimit(adaptation(s).luminance)).toBeLessThan(SIRIUS);
    expect(starLimit(adaptation({ ...s, sources: s.sources.filter((x) => x.id !== "Sun") }).luminance)).toBeGreaterThan(5);
    void vec3;
  });
});

describe("U2-AUDIT S2: the eye and an eclipse", () => {
  /** From 10,000 km off the Moon, on the side away from the Earth and Sun line, looking at it. */
  function atMoon(jd: number) {
    const moon = positionsAt(jd).bodies.get("Moon")!;
    const toSun = normalize(tree.relative(moon, positionsAt(jd).bodies.get("Sun")!, jd, "EARTH"));
    const side = normalize(vec3(-toSun.y, toSun.x, 0.3));
    const k = 1000 / tree.get(moon.frame).unitMeters;
    const eye: Position = { frame: moon.frame, x: moon.x + side.x * 1e4 * k, y: moon.y + side.y * 1e4 * k, z: moon.z + side.z * 1e4 * k };
    return eyeScene({ eye, jd, look: normalize(vec3(-side.x, -side.y, -side.z)), fovDeg: 45, aspect: 16 / 9, heightPx: 800, standingOn: null, enuToEcliptic: null });
  }
  it("the Moon in the Earth's umbra (ECL-01) gives the eye almost none of its sunlit light", () => {
    const TOTALITY = 2460748.7916;
    const dark = atMoon(TOTALITY).sources.find((x) => x.id === "Moon");
    const lit = atMoon(TOTALITY + 0.25).sources.find((x) => x.id === "Moon")!;
    expect(dark === undefined || dark.lux < lit.lux * 0.01).toBe(true);
    expect(adaptation(atMoon(TOTALITY)).by.id).not.toBe("Moon");
  });
});
