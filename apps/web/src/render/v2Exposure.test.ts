/** V2-DESIGN step 2: the exposure fixes (D7 the hidden Sun, D8 the worlds' base, D9 the floor's rectangle). */
import { describe, expect, it } from "vitest";
import { discInRect, discInView, type ViewBasis } from "./discView.ts";
import { sunSeen } from "./eye.ts";
import { LIT_SHARE_FULL, highlightFloor, highlightFloorBy, worldsBase, worldsTarget, type LitDisc } from "./exposure.ts";

const D = Math.PI / 180;
const basis: ViewBasis = { fwd: { x: 0, y: 0, z: 1 }, right: { x: 1, y: 0, z: 0 }, up: { x: 0, y: 1, z: 0 } };
const dirAt = (xDeg: number, yDeg: number) => {
  const x = Math.tan(xDeg * D);
  const y = Math.tan(yDeg * D);
  return { x, y, z: 1 };
};

describe("D9 discInRect", () => {
  it("is 1 for a disc at the centre", () => {
    expect(discInRect({ x: 0, y: 0, z: 1 }, 1 * D, basis, 60, 16 / 9)).toBe(1);
  });
  it("is 0 for a disc 15° above the top edge that the cone still counts", () => {
    // 16:9, 60° vertical: the top edge is at 30°, the corner cone reaches about 49°.
    const rel = dirAt(0, 45);
    expect(discInView(rel, 0.5 * D, basis.fwd, 60, 16 / 9)).toBe(1);
    expect(discInRect(rel, 0.5 * D, basis, 60, 16 / 9)).toBe(0);
  });
  it("is 0 behind the eye", () => {
    expect(discInRect({ x: 0, y: 0, z: -1 }, 2 * D, basis, 60, 1.5)).toBe(0);
  });
  it("moves by under 2 % per 0.01° step across the edge", () => {
    let prev = discInRect(dirAt(0, 26), 1 * D, basis, 60, 1.5);
    for (let a = 26.01; a <= 34; a += 0.01) {
      const w = discInRect(dirAt(0, a), 1 * D, basis, 60, 1.5);
      expect(Math.abs(w - prev)).toBeLessThan(0.02);
      prev = w;
    }
    expect(prev).toBe(0);
  });
});

describe("D7 sunSeen", () => {
  const sun = { x: 0, y: 0, z: 1 };
  const R = 0.27 * D;
  it("is 1 with no world in the way", () => {
    expect(sunSeen(sun, R, 1.5e8, [])).toBe(1);
  });
  it("is 0 behind a larger nearer disc", () => {
    expect(sunSeen(sun, R, 1.5e8, [{ dir: sun, angR: 2 * D, dist: 1e5 }])).toBe(0);
  });
  it("is 1 behind a farther one", () => {
    expect(sunSeen(sun, R, 1.5e8, [{ dir: sun, angR: 2 * D, dist: 7e8 }])).toBe(1);
  });
  it("falls steadily as the disc slides on", () => {
    let prev = 1;
    for (let s = 1.2; s >= 0; s -= 0.02) {
      const dir = { x: Math.sin(s * D), y: 0, z: Math.cos(s * D) };
      const seen = sunSeen(sun, R, 1.5e8, [{ dir, angR: 0.5 * D, dist: 4e5 }]);
      expect(seen).toBeLessThanOrEqual(prev + 1e-12);
      expect(prev - seen).toBeLessThan(0.12);
      prev = seen;
    }
    expect(prev).toBe(0);
  });
});

describe("D8 highlightFloorBy and worldsBase", () => {
  const disc = (id: string, sunWhite: number, litInView?: number): LitDisc => ({ id, sizePx: 400, inView: 1, sunWhite, litShare: 0.5, ...(litInView === undefined ? {} : { litInView }) });
  it("returns highlightFloor's value and the disc that sets it", () => {
    const discs = [disc("Moon", 1000, 0.3), disc("Earth", 5000, 0.4), disc("Mars", 200, 0.5)];
    const { floor, by } = highlightFloorBy(discs);
    expect(floor).toBe(highlightFloor(discs));
    expect(by?.id).toBe("Earth");
  });
  it("gives null and 0 with no disc", () => {
    expect(highlightFloorBy([])).toEqual({ floor: 0, by: null });
  });
  it("keeps the eye's value when the winner's sunlit part is in view", () => {
    expect(worldsBase(3000, 0.01, disc("Earth", 5000, LIT_SHARE_FULL))).toBe(3000);
    expect(worldsBase(3000, 0.01, disc("Earth", 5000))).toBe(3000);
    expect(worldsBase(3000, 0.01, null)).toBe(3000);
  });
  it("leaves the disc out when none of its sunlit part is in view", () => {
    expect(worldsBase(3000, 0.01, disc("Earth", 5000, 0))).toBeCloseTo(0.01, 10);
  });
  it("blends geometrically and steadily in between", () => {
    expect(worldsBase(100, 1, disc("Earth", 5000, LIT_SHARE_FULL / 2))).toBeCloseTo(10, 8);
    let prev = worldsBase(100, 1, disc("Earth", 5000, 0));
    for (let s = 0.0002; s <= LIT_SHARE_FULL; s += 0.0002) {
      const b = worldsBase(100, 1, disc("Earth", 5000, s));
      expect(b).toBeGreaterThanOrEqual(prev);
      expect(b / prev).toBeLessThan(1.1);
      prev = b;
    }
  });
});

describe("D7: the eye does not count a Sun hidden behind a world", () => {
  /** 25,000 km from the Earth's centre, `offDeg` off the line away from the Sun, looking at the Sun. */
  async function behindEarth(offDeg: number) {
    const { eyeScene } = await import("./eye.ts");
    const { observerWorld, positionsAt, tree } = await import("../world/world.ts");
    const { normalize, vec3 } = await import("@khu/frames");
    void observerWorld;
    const jd = 2461390.5;
    const bodies = positionsAt(jd).bodies;
    const earth = bodies.get("Earth")!;
    const sun = bodies.get("Sun")!;
    const toSun = normalize(tree.relative(earth, sun, jd, "EARTH"));
    const side = normalize(vec3(-toSun.y, toSun.x, 0));
    const a = (offDeg * Math.PI) / 180;
    const out = normalize(vec3(-toSun.x * Math.cos(a) + side.x * Math.sin(a), -toSun.y * Math.cos(a) + side.y * Math.sin(a), -toSun.z * Math.cos(a) + side.z * Math.sin(a)));
    const k = 1000 / tree.get(earth.frame).unitMeters;
    const eye = { frame: earth.frame, x: earth.x + out.x * 2.5e4 * k, y: earth.y + out.y * 2.5e4 * k, z: earth.z + out.z * 2.5e4 * k };
    const look = normalize(tree.relative(eye, sun, jd, "EARTH"));
    return eyeScene({ eye, jd, look, fovDeg: 60, aspect: 16 / 9, heightPx: 800, standingOn: null, enuToEcliptic: null });
  }
  it("behind the Earth's disc the Sun gives no light and does not set the eye", async () => {
    const { adaptation } = await import("./exposure.ts");
    const s = await behindEarth(0);
    const sun = s.sources.find((x) => x.id === "Sun");
    expect(sun === undefined || sun.lux === 0).toBe(true);
    expect(adaptation(s).by.id).not.toBe("Sun");
  });
  it("clear of the limb the Sun still sets the eye", async () => {
    const { adaptation } = await import("./exposure.ts");
    // The Earth is 14.8° in radius from 25,000 km; the eye 20° off the line puts the Sun about 5° clear of it.
    const s = await behindEarth(20);
    expect(adaptation(s).by.id).toBe("Sun");
  });
});

describe("worldsTarget: no step as the floor's disc leaves the light", () => {
  const moon: LitDisc = { id: "Moon", sizePx: 600, inView: 1, sunWhite: 43000, litShare: 0.01, shineWhite: 4.8, gain: 0.33 };
  it("is the eye's value and the floor at full lit share, and the dark ends at none", () => {
    expect(worldsTarget([{ ...moon, litInView: LIT_SHARE_FULL }], { ...moon, litInView: LIT_SHARE_FULL }, 6000, 0.001)).toBe(Math.max(6000, highlightFloor([{ ...moon, litInView: LIT_SHARE_FULL }])));
    const d0 = { ...moon, litInView: 0 };
    expect(worldsTarget([d0], d0, 6000, 0.001)).toBeCloseTo(highlightFloor([d0]), 9);
  });
  it("one grid cell of lit share (1/804) moves it by under 2 times", () => {
    const d1 = { ...moon, litInView: 1 / 804 };
    const d0 = { ...moon, litInView: 0 };
    expect(worldsTarget([d1], d1, 6000, 0.001) / worldsTarget([d0], d0, 6000, 0.001)).toBeLessThan(2);
  });
});
