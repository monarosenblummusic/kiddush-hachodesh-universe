/**
 * The 32 nearest stars placed on the CPU in float64, their `SYS` frames, and the home frame among the stars
 * (ARCHITECTURE 4.4, 4.8, 9.2; U3 item 3). T-F4 and T-F5 run again here with real stars from the built tiles.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { decodeTile, type Tile } from "@khu/catalog";
import { AU_M, PC_M, length, scale, sub, vec3, type Position } from "@khu/frames";
import { JERUSALEM, realFrameTree } from "@khu/ephemeris";
import { NEAR_COUNT, SYS_RADIUS_AU, nearestStars, starFrameId, starPositionPc, type NearStar } from "./nearStars.ts";
import { FrameManager } from "./frames.ts";
import { homeFrameAmongStars } from "./nearStars.ts";

const DATA = join(import.meta.dirname, "..", "..", "public", "data");
const index = JSON.parse(readFileSync(join(DATA, "stars", "index.json"), "utf8")) as { sources: Record<string, { dir: string; nodes: { key: string }[] }> };
function allTiles(): (Tile & { sourceName: string })[] {
  const out: (Tile & { sourceName: string })[] = [];
  for (const [name, src] of Object.entries(index.sources)) {
    for (const n of src.nodes) {
      const b = readFileSync(join(DATA, src.dir, `${n.key === "" ? "root" : n.key}.bin`));
      out.push({ ...decodeTile(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer), sourceName: name });
    }
  }
  return out;
}
const TILES = allTiles();
const J2000 = 2451545;
const jdOfYear = (y: number) => J2000 + (y - 2000) * 365.25;

describe("the nearest stars", () => {
  it("32 of them, nearest first, from both catalogues", () => {
    expect(NEAR_COUNT).toBe(32);
    const near = nearestStars(TILES, [0, 0, 0], J2000);
    expect(near.length).toBe(32);
    for (let i = 1; i < near.length; i++) expect(near[i]!.distPc).toBeGreaterThanOrEqual(near[i - 1]!.distPc);
    // Proxima Centauri is the nearest star to the Sun (HYG v4.1: 1.295 pc), then Alpha Centauri A and B.
    expect(near[0]!.distPc).toBeCloseTo(1.295, 2);
    expect(near.slice(0, 3).every((s) => s.distPc < 1.35)).toBe(true);
    // Barnard's Star (1.83 pc) is among the first five.
    expect(near.slice(0, 5).some((s) => Math.abs(s.distPc - 1.83) < 0.02)).toBe(true);
  });
  it("positions are float64 and move with the star's own motion (SPEC-SKY 3.2)", () => {
    const now = nearestStars(TILES, [0, 0, 0], J2000);
    const barnard = now.find((s) => Math.abs(s.distPc - 1.83) < 0.02)!;
    const p2000 = starPositionPc(barnard, J2000);
    const p12000 = starPositionPc(barnard, jdOfYear(12000));
    // Closest approach about 11,700 CE at about 1.15 pc (MOT-02: 3.77 light-years).
    expect(Math.hypot(...p12000)).toBeLessThan(Math.hypot(...p2000));
    // HYG v4.1 writes Barnard's proper motion in declination as 9,999.99 mas/yr (Gaia: 10,362), so the line is not MOT-02's.
    expect(Math.hypot(...p12000)).toBeLessThan(1.3);
  });
  it("measured from where the observer is, not from the Sun", () => {
    const sirius = nearestStars(TILES, [0, 0, 0], J2000).find((s) => Math.abs(s.absMag - 1.454) < 0.01)!;
    const from = nearestStars(TILES, [sirius.pos[0] + 0.01, sirius.pos[1], sirius.pos[2]], J2000);
    expect(from[0]!.id).toBe(sirius.id);
    expect(from[0]!.distPc).toBeCloseTo(0.01, 6);
  });
});

describe("SYS frames for the nearest stars", () => {
  it("a SYS frame hangs from LOCAL, measured in AU, its origin the star at that instant", () => {
    const tree = realFrameTree(JERUSALEM);
    const fm = new FrameManager(tree);
    const near = nearestStars(TILES, [0, 0, 0], J2000);
    const s = near[1]!;
    const id = fm.ensureStar(s, 0);
    expect(id).toBe(starFrameId(s));
    expect(tree.get(id).parent).toBe("LOCAL");
    expect(tree.get(id).unitMeters).toBe(AU_M);
    const atStar = tree.toFrame({ frame: id, x: 0, y: 0, z: 0 }, "LOCAL", jdOfYear(2500));
    const p = starPositionPc(s, jdOfYear(2500));
    expect(Math.hypot(atStar.x - p[0], atStar.y - p[1], atStar.z - p[2])).toBeLessThan(1e-12);
  });
  it("is swept like any run-time frame once nobody holds it", () => {
    const tree = realFrameTree(JERUSALEM);
    const fm = new FrameManager(tree);
    const s = nearestStars(TILES, [0, 0, 0], J2000)[0]!;
    const id = fm.ensureStar(s, 0);
    fm.sweep(20_000);
    expect(tree.has(id)).toBe(false);
  });
});

describe("the home frame among the stars (ARCHITECTURE 4.4)", () => {
  const tree = realFrameTree(JERUSALEM);
  const fm = new FrameManager(tree);
  const near = nearestStars(TILES, [0, 0, 0], J2000);
  const acenA = near.find((s) => s.source === "hyg" && s.id === 71456n)!; // HYG id of Rigil Kentaurus (Alpha Centauri A)
  it("SOLAR within 15,000 AU of the Sun; a star's SYS within 15,000 AU of it; LOCAL between; GALAXY past 1,000 pc", () => {
    expect(SYS_RADIUS_AU).toBe(15000);
    const at = (pc: [number, number, number]): Position => ({ frame: "LOCAL", x: pc[0], y: pc[1], z: pc[2] });
    const ac = starPositionPc(acenA, J2000);
    expect(homeFrameAmongStars(at([0.01, 0, 0]), near, tree, fm, J2000, 0)).toBe("SOLAR");
    // 0.0001 pc (21 AU) from Alpha Centauri A; Proxima and Alpha Centauri B are also within 15,000 AU, but A is nearest.
    const nearAc: [number, number, number] = [ac[0] + 0.0001, ac[1], ac[2]];
    expect(homeFrameAmongStars(at(nearAc), near, tree, fm, J2000, 0)).toBe(starFrameId(acenA));
    expect(homeFrameAmongStars(at([0.6, 0.2, 0.1]), near, tree, fm, J2000, 0)).toBe("LOCAL");
    expect(homeFrameAmongStars(at([1200, 0, 0]), [], tree, fm, J2000, 0)).toBe("GALAXY");
  });
});

/* T-F4 with a real star about 1,000 parsecs away (ARCHITECTURE 4.8). */
describe("T-F4 with a real star: a planet 1 AU from a star near 1,000 pc, camera 10,000 km above it", () => {
  // The HYG or Gaia star nearest to 1,000 pc from the Sun.
  let best: NearStar | null = null;
  for (const t of TILES) {
    for (let i = 0; i < t.count; i++) {
      const p = [t.pos[3 * i]!, t.pos[3 * i + 1]!, t.pos[3 * i + 2]!] as const;
      const d = Math.hypot(...p);
      if (!best || Math.abs(d - 1000) < Math.abs(best.distPc - 1000)) {
        best = { source: t.sourceName, id: t.id(i), pos: [p[0], p[1], p[2]], vel: [t.vel[3 * i]!, t.vel[3 * i + 1]!, t.vel[3 * i + 2]!], absMag: t.absMag[i]!, bv: t.bv[i]!, distPc: d };
      }
    }
  }
  // HYG v4.1 places no star beyond about 990 pc (parallaxes under 1 mas carry no distance), so "near 1,000" is 990.
  it("the star is within 20 pc of 1,000 pc", () => expect(Math.abs(best!.distPc - 1000)).toBeLessThan(20));
  it("relative() through its SYS frame and a BODY frame is right to 1 m; subtracting in LOCAL misses by more than 100 m", () => {
    const tree = realFrameTree(JERUSALEM);
    const fm = new FrameManager(tree);
    const sys = fm.ensureStar(best!, 0);
    const planetAu = vec3(0.6, -0.8, 0.0012);
    tree.attach({ id: "BODY:real-b", parent: sys, unitMeters: 1000, originInParent: () => planetAu, rotationToParent: () => ({ w: 1, x: 0, y: 0, z: 0 }) });
    const camera: Position = { frame: "BODY:real-b", x: 0, y: 6000, z: 8000 };
    const moon: Position = { frame: "BODY:real-b", x: 250000, y: -120000, z: 3000 };
    const star: Position = { frame: sys, x: 0, y: 0, z: 0 };
    const jd = J2000 + 1234.5;
    const toMoonKm = sub(vec3(250000, -120000, 3000), vec3(0, 6000, 8000));
    expect(length(sub(tree.relative(camera, moon, jd, "BODY:real-b"), toMoonKm)) * 1000).toBeLessThan(1);
    const toStarM = scale(sub(scale(planetAu, -AU_M / 1000), vec3(0, 6000, 8000)), 1000);
    expect(length(sub(scale(tree.relative(camera, star, jd, "BODY:real-b"), 1000), toStarM))).toBeLessThan(1);
    const naiveM = scale(sub(tree.toFrame(moon, "LOCAL", jd), tree.toFrame(camera, "LOCAL", jd)), PC_M);
    expect(length(sub(naiveM, scale(toMoonKm, 1000)))).toBeGreaterThan(100);
  });
});

/* T-F5 with Alpha Centauri. */
describe("T-F5 with a real star: re-homing from SOLAR to LOCAL to Alpha Centauri's SYS frame", () => {
  it("moves the observer by less than 1e-9 of its distance to the nearest object", () => {
    const tree = realFrameTree(JERUSALEM);
    const fm = new FrameManager(tree);
    const near = nearestStars(TILES, [0, 0, 0], J2000);
    const ac = near.find((s) => s.distPc > 1.3 && s.distPc < 1.35 && s.absMag < 5)!;
    const sys = fm.ensureStar(ac, 0);
    const jd = J2000 + 400;
    const starPc = starPositionPc(ac, jd);
    const dir = scale(vec3(...starPc), 1 / Math.hypot(...starPc));
    const sun: Position = { frame: "SOLAR", x: 0, y: 0, z: 0 };
    const star: Position = { frame: sys, x: 0, y: 0, z: 0 };
    const inSolar: Position = { frame: "SOLAR", ...scale(dir, 15000) };
    const inLocal = tree.toFrame(inSolar, "LOCAL", jd);
    const d0 = length(tree.relative(sun, inSolar, jd, "SOLAR"));
    expect(length(sub(tree.relative(sun, inLocal, jd, "SOLAR"), tree.relative(sun, inSolar, jd, "SOLAR")))).toBeLessThan(1e-9 * d0);
    const nearStar: Position = { frame: "LOCAL", ...sub(vec3(...starPc), scale(dir, 15000 * (AU_M / PC_M))) };
    const inSys = tree.toFrame(nearStar, sys, jd);
    const d1 = length(tree.relative(star, nearStar, jd, sys));
    expect(length(sub(tree.relative(star, inSys, jd, sys), tree.relative(star, nearStar, jd, sys)))).toBeLessThan(1e-9 * d1);
  });
});

describe("Fly to a star (U3 item 4)", () => {
  it("stops 200 star radii out (at least 0.05 AU), looking back at the star, not inside it", async () => {
    const { flyToStar, STAR_STOP_RADII } = await import("./menu.ts");
    const { orbitAt, observerPose } = await import("./observer.ts");
    const { observerWorld: W } = await import("./world.ts");
    const { starRadius } = await import("@khu/sky");
    const near = nearestStars(TILES, [0, 0, 0], J2000);
    const a = near.find((s) => s.source === "hyg" && s.id === 71456n)!;
    const ref = { source: a.source, id: a.id, key: "", pos: a.pos, vel: a.vel, absMag: a.absMag, bv: a.bv };
    const jd = 2461395.4;
    const end = flyToStar(ref, orbitAt("Earth", { distanceMeters: 3e7, azimuth: 0, elevation: 0 }), W, jd, 0, true);
    const pose = observerPose(end, W, jd, 1e9);
    const eyePc = W.tree.toFrame(pose.position, "LOCAL", jd);
    const star = starPositionPc(a, jd);
    const toStar = vec3(star[0] - eyePc.x, star[1] - eyePc.y, star[2] - eyePc.z);
    const wantAu = Math.max(STAR_STOP_RADII * starRadius(a.absMag, a.bv) * 695_700_000 / AU_M, 0.05);
    expect(length(toStar) * (PC_M / AU_M)).toBeCloseTo(wantAu, 3);
    // The eye looks at the star.
    const f = pose.forward;
    const u = scale(toStar, 1 / length(toStar));
    expect(f.x * u.x + f.y * u.y + f.z * u.z).toBeGreaterThan(0.9999);
  });
});

describe("the HUD among the stars", () => {
  it("names the nearest star once the eye is past 15,000 AU from the Sun, and the Sun inside that", async () => {
    const { flyToStar } = await import("./menu.ts");
    const { orbitAt } = await import("./observer.ts");
    const { observerWorld } = await import("./world.ts");
    const { whereAmI } = await import("./hud.ts");
    const jd = 2461395.4;
    const near = nearestStars(TILES, [0, 0, 0], jd);
    const a = near.find((s) => s.source === "hyg" && s.id === 71456n)!;
    expect(a.key).toBeTypeOf("string");
    const ref = { source: a.source, id: a.id, key: a.key!, pos: a.pos, vel: a.vel, absMag: a.absMag, bv: a.bv };
    // The near list as seen from Alpha Centauri.
    const W = { ...observerWorld, nearStars: () => nearestStars(TILES, starPositionPc(a, jd), jd) };
    const there = flyToStar(ref, orbitAt("Earth", { distanceMeters: 3e7, azimuth: 0, elevation: 0 }), W, jd, 0, true);
    const w = whereAmI(there, W, jd, 1e9);
    expect(w.key).toBe("hud.where.fromStar");
    expect(w.star?.id).toBe(71456n);
    expect(w.star?.key).toBe(a.key);
    expect(w.distanceM! / AU_M).toBeLessThan(2);
    // At home the Sun is still the reference.
    const home = whereAmI(orbitAt("Sun", { distanceMeters: 1000 * AU_M, azimuth: 0, elevation: 0 }), W, jd, 0);
    expect(home.key).toBe("hud.where.fromSun");
  });
});

describe("the eye beside a star (ARCHITECTURE 5.5)", () => {
  it("a nearby star in view sets the eye like the Sun does; looking away from it, the dark sky returns", async () => {
    const { flyToStar } = await import("./menu.ts");
    const { orbitAt, observerPose } = await import("./observer.ts");
    const { observerWorld } = await import("./world.ts");
    const { eyeScene } = await import("../render/eye.ts");
    const { adaptation, starLimit } = await import("../render/exposure.ts");
    const jd = 2461395.4;
    const sirius = nearestStars(TILES, [0, 0, 0], jd, 400).find((s) => s.source === "hyg" && s.id === 32263n)!;
    const ref = { source: sirius.source, id: sirius.id, key: sirius.key!, pos: sirius.pos, vel: sirius.vel, absMag: sirius.absMag, bv: sirius.bv };
    const W = { ...observerWorld, nearStars: () => nearestStars(TILES, starPositionPc(sirius, jd), jd) };
    const pose = observerPose(flyToStar(ref, orbitAt("Earth", { distanceMeters: 3e7, azimuth: 0, elevation: 0 }), W, jd, 0, true), W, jd, 1e9);
    const eyePc = W.tree.toFrame(pose.position, "LOCAL", jd);
    const view = { eye: pose.position, jd, fovDeg: 45, aspect: 16 / 9, heightPx: 800, standingOn: null, enuToEcliptic: null, stars: W.nearStars(), eyePc: [eyePc.x, eyePc.y, eyePc.z] as [number, number, number] };
    const at = adaptation(eyeScene({ ...view, look: pose.aim }));
    expect(at.by.kind).toBe("source");
    expect(at.by.id).toBe("star:hyg:32263");
    // Sirius from 1.6 AU outshines the Sun from the Earth: no star fainter than about 0 shows beside it.
    expect(starLimit(at.luminance)).toBeLessThan(0);
    const away = adaptation(eyeScene({ ...view, look: scale(pose.aim, -1) }));
    expect(starLimit(away.luminance)).toBeGreaterThan(5);
  });
});

describe("the HUD among the stars, away from any star (JOURNEYS 3.2)", () => {
  it("past 15,000 AU from the Sun and of every star: light-years from the Sun, toward the constellation you are in", async () => {
    const { observerWorld } = await import("./world.ts");
    const { whereAmI } = await import("./hud.ts");
    const { orbitAt } = await import("./observer.ts");
    const { constellationOf } = await import("@khu/ephemeris");
    const jd = 2461395.4;
    // Half way to Alpha Centauri: 2.16 light-years out, toward Centaurus.
    const a = nearestStars(TILES, [0, 0, 0], jd).find((s) => s.source === "hyg" && s.id === 71456n)!;
    const q = starPositionPc(a, jd);
    const half: [number, number, number] = [q[0] / 2, q[1] / 2, q[2] / 2];
    const W = { ...observerWorld, nearStars: () => nearestStars(TILES, half, jd) };
    const o = { ...orbitAt("Sun", { distanceMeters: 0, azimuth: 0, elevation: 0 }), anchor: { kind: "point" as const, position: { frame: "LOCAL", x: half[0], y: half[1], z: half[2] } }, offsetM: { x: 0, y: 0, z: 0 } };
    const w = whereAmI(o, W, jd, 0);
    expect(w.key).toBe("hud.where.toward");
    expect(w.constellation).toBe("Cen");
    expect(w.constellation).toBe(constellationOf({ x: q[0], y: q[1], z: q[2] }));
    expect(w.distanceM! / PC_M).toBeCloseTo(Math.hypot(...half), 6);
  });
});
