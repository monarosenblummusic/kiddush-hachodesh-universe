/**
 * ARCHITECTURE 4.7 and 4.8: frames attached and detached at run time, and the precision tests T-F2 to T-F7.
 * T-F1 is the three precision tests of frames.test.ts, which stay unchanged.
 */
import { describe, expect, it } from "vitest";
import {
  AU_M,
  FrameTree,
  MPC_M,
  PC_M,
  type Frame,
  type Position,
  type Quaternion,
  type Vec3,
  add,
  length,
  quatConjugate,
  quatFromAxisAngle,
  quatFromBasis,
  quatIdentity,
  quatMultiply,
  quatRotate,
  scale,
  sub,
  vec3,
} from "./index.ts";

const fixed = (v: Vec3) => () => v;
const frame = (id: string, parent: string | null, unitMeters: number, origin: (jd: number) => Vec3 = fixed(vec3(0, 0, 0)), rot: (jd: number) => Quaternion = quatIdentity): Frame => ({
  id,
  parent,
  unitMeters,
  originInParent: origin,
  rotationToParent: rot,
});

/** The spine of ARCHITECTURE 4.1 with large, moving origins, plus LOCAL. */
function spine(): Frame[] {
  return [
    frame("COSMOS", null, MPC_M),
    frame("GALAXY", "COSMOS", PC_M),
    frame("SOLAR", "GALAXY", AU_M, (jd) => vec3(-8178.3 + (jd - 2451545) * 2.3e-7, 1234.5, 20.8)),
    frame("LOCAL", "SOLAR", PC_M),
    frame("EARTH", "SOLAR", 1000, (jd) => {
      const a = (2 * Math.PI * (jd - 2451545)) / 365.25636;
      return vec3(Math.cos(a), Math.sin(a), 1.3e-7);
    }),
    frame("TOPO", "EARTH", 1, (jd) => vec3(4000 * Math.cos(jd), 4000 * Math.sin(jd), 4700), (jd) => quatFromAxisAngle(vec3(0.3, 0.1, 1), jd)),
  ];
}

const JDS = [2461383.1234567, 2461383.61, 2470000.25];

describe("T-F6: attach and detach refuse what they must", () => {
  it("attach refuses a duplicate id and an unknown parent", () => {
    const t = new FrameTree(spine());
    expect(() => t.attach(frame("SOLAR", "GALAXY", AU_M))).toThrow();
    expect(() => t.attach(frame("BODY:Mars", "NOPE", 1000))).toThrow();
    t.attach(frame("BODY:Mars", "SOLAR", 1000));
    expect(() => t.attach(frame("BODY:Mars", "SOLAR", 1000))).toThrow();
  });

  it("detach refuses a spine frame, a frame with children and a held frame", () => {
    const t = new FrameTree(spine());
    for (const id of ["COSMOS", "GALAXY", "SOLAR", "LOCAL", "EARTH", "TOPO"]) expect(() => t.detach(id)).toThrow();
    t.attach(frame("BODY:Mars", "SOLAR", 1000));
    t.attach(frame("SITE:Mars:18.44,77.45", "BODY:Mars", 1));
    expect(() => t.detach("BODY:Mars")).toThrow();
    const release = t.hold("SITE:Mars:18.44,77.45");
    expect(() => t.detach("SITE:Mars:18.44,77.45")).toThrow();
    release();
    release(); // a release function may be called twice; the second call does nothing
    t.detach("SITE:Mars:18.44,77.45");
    t.detach("BODY:Mars");
    expect(t.has("BODY:Mars")).toBe(false);
    expect(() => t.detach("BODY:Mars")).toThrow();
  });

  it("a hold covers the frame's ancestors, and holds are counted", () => {
    const t = new FrameTree(spine());
    t.attach(frame("BODY:Mars", "SOLAR", 1000));
    t.attach(frame("SITE:Mars:0,0", "BODY:Mars", 1));
    const a = t.hold("SITE:Mars:0,0");
    const b = t.hold("BODY:Mars");
    a();
    t.detach("SITE:Mars:0,0");
    expect(() => t.detach("BODY:Mars")).toThrow();
    b();
    t.detach("BODY:Mars");
  });

  it("has() and version follow attach and detach", () => {
    const t = new FrameTree(spine());
    const v0 = t.version;
    expect(t.has("SOLAR")).toBe(true);
    expect(t.has("BODY:Mars")).toBe(false);
    t.attach(frame("BODY:Mars", "SOLAR", 1000));
    expect(t.has("BODY:Mars")).toBe(true);
    expect(t.version).toBe(v0 + 1);
    expect(t.path("BODY:Mars")).toEqual(["BODY:Mars", "SOLAR", "GALAXY", "COSMOS"]);
    t.detach("BODY:Mars");
    expect(t.version).toBe(v0 + 2);
    expect(() => t.hold("BODY:Mars")).toThrow();
  });
});

describe("T-F2: attaching and detaching never changes a result between frames already there", () => {
  const spinePoints: Position[] = [
    { frame: "TOPO", x: 0.4, y: -0.2, z: 1.7 },
    { frame: "EARTH", x: -251234.567891, y: 301987.123456, z: -20345.678912 },
    { frame: "SOLAR", x: 5.2, y: -1.1, z: 0.03 },
    { frame: "LOCAL", x: 1.3, y: 0.2, z: -0.7 },
    { frame: "GALAXY", x: 100, y: -3, z: 12 },
    { frame: "COSMOS", x: 0.7, y: 0.1, z: 0 },
  ];
  const ids = ["COSMOS", "GALAXY", "SOLAR", "LOCAL", "EARTH", "TOPO"];

  function snapshot(t: FrameTree): number[] {
    const out: number[] = [];
    for (const jd of JDS) {
      for (const a of spinePoints) {
        for (const b of spinePoints) {
          for (const f of ids) {
            const r = t.relative(a, b, jd, f);
            out.push(r.x, r.y, r.z);
          }
        }
        for (const f of ids) {
          const p = t.toFrame(a, f, jd);
          out.push(p.x, p.y, p.z);
        }
      }
    }
    return out;
  }
  const paths = (t: FrameTree) => ids.map((id) => t.path(id).join("/"));

  it("bit-identical before, during and after 1,000 attaches and detaches", () => {
    const t = new FrameTree(spine());
    const before = snapshot(t);
    const pathsBefore = paths(t);
    const parents = ["COSMOS", "GALAXY", "SOLAR", "LOCAL", "EARTH", "TOPO"];
    const added: string[] = [];
    for (let i = 0; i < 1000; i++) {
      // Some run-time frames hang under earlier run-time frames.
      const parent = i % 3 === 2 && added.length > 0 ? added[added.length - 1]! : parents[i % parents.length]!;
      const id = `RT:${i}`;
      t.attach(frame(id, parent, [1, 1000, AU_M, PC_M][i % 4]!, fixed(vec3(i, -i / 3, i * 1e-3)), () => quatFromAxisAngle(vec3(1, i, 2), i)));
      added.push(id);
    }
    const during = snapshot(t);
    for (let i = 0; i < before.length; i++) expect(during[i]).toBe(before[i]);
    expect(paths(t)).toEqual(pathsBefore);
    // Detach leaves first.
    for (const id of [...added].reverse()) t.detach(id);
    const after = snapshot(t);
    for (let i = 0; i < before.length; i++) expect(after[i]).toBe(before[i]);
    expect(paths(t)).toEqual(pathsBefore);
  });
});

/* ---------- T-F3: standing on Mars, Phobos overhead ---------- */

const MARS_R_KM = 3389.5;
const marsPole = quatFromAxisAngle(vec3(1, 0.2, 0), 0.44); // a tilted pole
const marsSpin = (jd: number): Quaternion => quatMultiply(marsPole, quatFromAxisAngle(vec3(0, 0, 1), 2 * Math.PI * 0.9747 * (jd - 2451545) + 0.3));
const marsInSolar = (jd: number): Vec3 => {
  const a = (2 * Math.PI * (jd - 2451545)) / 686.98;
  return vec3(1.5237 * Math.cos(a), 1.5237 * Math.sin(a), 0.03);
};
const latRad = 18.44 * (Math.PI / 180);
const lonRad = 77.45 * (Math.PI / 180);
const siteFixedKm = scale(vec3(Math.cos(latRad) * Math.cos(lonRad), Math.cos(latRad) * Math.sin(lonRad), Math.sin(latRad)), MARS_R_KM);
const enu = quatFromBasis(
  vec3(-Math.sin(lonRad), Math.cos(lonRad), 0),
  vec3(-Math.sin(latRad) * Math.cos(lonRad), -Math.sin(latRad) * Math.sin(lonRad), Math.cos(latRad)),
  vec3(Math.cos(latRad) * Math.cos(lonRad), Math.cos(latRad) * Math.sin(lonRad), Math.sin(latRad)),
);
const phobosKm = (jd: number): Vec3 => {
  const a = (2 * Math.PI * (jd - 2451545)) / 0.31891;
  return vec3(9376 * Math.cos(a), 9376 * Math.sin(a), 120);
};

describe("T-F3: a camera 1.7 m above a site on Mars, and Phobos in BODY:Mars", () => {
  it("relative() agrees to 1 m with a reference worked in kilometres round Mars, at three instants", () => {
    const t = new FrameTree(spine());
    t.attach(frame("BODY:Mars", "SOLAR", 1000, marsInSolar));
    t.attach(frame("SITE:Mars:18.44,77.45", "BODY:Mars", 1, (jd) => quatRotate(marsSpin(jd), siteFixedKm), (jd) => quatMultiply(marsSpin(jd), enu)));
    const camera: Position = { frame: "SITE:Mars:18.44,77.45", x: 0, y: 0, z: 1.7 };
    for (const jd of JDS) {
      const phobos: Position = { frame: "BODY:Mars", ...phobosKm(jd) };
      const got = t.relative(camera, phobos, jd, "SITE:Mars:18.44,77.45");
      const rot = quatMultiply(marsSpin(jd), enu);
      const expected = sub(quatRotate(quatConjugate(rot), scale(sub(phobosKm(jd), quatRotate(marsSpin(jd), siteFixedKm)), 1000)), vec3(0, 0, 1.7));
      expect(length(sub(got, expected))).toBeLessThan(1);
    }
  });
});

/* ---------- T-F4: a planet at a star 1,000 parsecs away ---------- */

describe("T-F4: a planet 1 AU from a star 1,000 parsecs away, camera 10,000 km above it", () => {
  const starPc = vec3(612.3456789, -771.2345678, 166.6666667); // |r| ≈ 1,000 pc
  const planetAu = vec3(0.6, -0.8, 0.0012);
  function tree(): FrameTree {
    const t = new FrameTree(spine());
    t.attach(frame("SYS:X", "LOCAL", AU_M, fixed(starPc)));
    t.attach(frame("BODY:Xb", "SYS:X", 1000, fixed(planetAu)));
    return t;
  }
  const camera: Position = { frame: "BODY:Xb", x: 0, y: 6000, z: 8000 }; // 10,000 km from the planet's centre
  const moon: Position = { frame: "BODY:Xb", x: 250000, y: -120000, z: 3000 };
  const star: Position = { frame: "SYS:X", x: 0, y: 0, z: 0 };

  it("relative() through SYS and BODY frames is right to 1 m", () => {
    const t = tree();
    const jd = JDS[0]!;
    // Reference worked in kilometres round the planet.
    const toMoon = scale(sub(vec3(250000, -120000, 3000), vec3(0, 6000, 8000)), 1000);
    expect(length(sub(t.relative(camera, moon, jd, "BODY:Xb"), scale(toMoon, 1 / 1000))) * 1000).toBeLessThan(1);
    const toStar = scale(sub(scale(planetAu, -AU_M / 1000), vec3(0, 6000, 8000)), 1000); // metres
    expect(length(sub(scale(t.relative(camera, star, jd, "BODY:Xb"), 1000), toStar))).toBeLessThan(1);
  });

  it("subtracting in LOCAL misses by more than 100 m (this test has teeth)", () => {
    const t = tree();
    const jd = JDS[0]!;
    const a = t.toFrame(camera, "LOCAL", jd);
    const b = t.toFrame(moon, "LOCAL", jd);
    const naiveM = scale(sub(b, a), PC_M);
    const trueM = scale(sub(vec3(250000, -120000, 3000), vec3(0, 6000, 8000)), 1000);
    expect(length(sub(naiveM, trueM))).toBeGreaterThan(100);
  });
});

/* ---------- T-F5: re-homing ---------- */

describe("T-F5: re-homing the observer from SOLAR to LOCAL to a SYS frame", () => {
  it("moves it by less than 1e-9 of its distance to the nearest object", () => {
    const t = new FrameTree(spine());
    const starPc = vec3(1.1, -0.9, 0.4); // a star 1.47 pc away
    t.attach(frame("SYS:Y", "LOCAL", AU_M, fixed(starPc)));
    const star: Position = { frame: "SYS:Y", x: 0, y: 0, z: 0 };
    const sun: Position = { frame: "SOLAR", x: 0, y: 0, z: 0 };
    const jd = JDS[1]!;
    // Leaving the Sun: 15,000 AU out, toward the star. Nearest object: the Sun.
    const dir = scale(starPc, 1 / length(starPc));
    const inSolar: Position = { frame: "SOLAR", ...scale(dir, 15000) };
    const inLocal = t.toFrame(inSolar, "LOCAL", jd);
    const d0 = length(t.relative(sun, inSolar, jd, "SOLAR"));
    expect(length(sub(t.relative(sun, inLocal, jd, "SOLAR"), t.relative(sun, inSolar, jd, "SOLAR")))).toBeLessThan(1e-9 * d0);
    // Arriving: 15,000 AU short of the star, still in LOCAL; re-homed into SYS:Y. Nearest object: the star.
    const nearStar: Position = { frame: "LOCAL", ...sub(starPc, scale(dir, 15000 * (AU_M / PC_M))) };
    const inSys = t.toFrame(nearStar, "SYS:Y", jd);
    const d1 = length(t.relative(star, nearStar, jd, "SYS:Y"));
    expect(length(sub(t.relative(star, inSys, jd, "SYS:Y"), t.relative(star, nearStar, jd, "SYS:Y")))).toBeLessThan(1e-9 * d1);
  });
});

/* ---------- T-F7: random trees against exact integers ---------- */

/** A small seeded generator, so a failure can be reproduced. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** T-F7's measurement, for a radius in AU: the worst error in metres over 10,000 random pairs, and the pair count. */
function worstTF7(limitAu: number, seed: number): { worst: number; pairs: number } {
    const rand = rng(seed);
    const UNITS = [1, 1000, AU_M, PC_M];
    const LIMIT_MM = limitAu * AU_M * 1000;
    const randMm = () => {
      // log-uniform from 1 mm to 5,000 AU, random sign
      const mag = Math.floor(Math.exp(rand() * Math.log(LIMIT_MM)));
      return BigInt(rand() < 0.5 ? -mag : mag);
    };
    const toUnits = (mm: bigint, unitM: number) => Number(mm) / 1000 / unitM;
    let worst = 0;
    let pairs = 0;
    for (let treeNo = 0; treeNo < 100; treeNo++) {
      const frames: Frame[] = [frame("R", null, UNITS[Math.floor(rand() * 4)]!)];
      const originMm = new Map<string, [bigint, bigint, bigint]>([["R", [0n, 0n, 0n]]]);
      const parentOf = new Map<string, string>();
      const unitOf = new Map<string, number>([["R", frames[0]!.unitMeters]]);
      for (let i = 0; i < 8; i++) {
        const id = `F${i}`;
        const parent = frames[Math.floor(rand() * frames.length)]!.id;
        const unit = UNITS[Math.floor(rand() * 4)]!;
        const o: [bigint, bigint, bigint] = [randMm(), randMm(), randMm()];
        const pu = unitOf.get(parent)!;
        frames.push(frame(id, parent, unit, fixed(vec3(toUnits(o[0], pu), toUnits(o[1], pu), toUnits(o[2], pu)))));
        originMm.set(id, o);
        parentOf.set(id, parent);
        unitOf.set(id, unit);
      }
      const t = new FrameTree(frames);
      // Exact absolute position, in mm, of a point given in whole mm in frame f. The frame's origin
      // is taken as the float the tree holds, converted back exactly, so only relative()'s own error is measured.
      const exactOrigin = (id: string): [bigint, bigint, bigint] => {
        const parent = parentOf.get(id);
        if (!parent) return [0n, 0n, 0n];
        const f = frames.find((x) => x.id === id)!;
        const o = f.originInParent(0);
        const up = exactOrigin(parent);
        const pu = BigInt(Math.round(unitOf.get(parent)! * 1000)); // all units are whole mm
        return [up[0] + exactTimes(o.x, pu), up[1] + exactTimes(o.y, pu), up[2] + exactTimes(o.z, pu)];
      };
      for (let k = 0; k < 100; k++) {
        const fa = frames[Math.floor(rand() * frames.length)]!.id;
        const fb = frames[Math.floor(rand() * frames.length)]!.id;
        const pa: [bigint, bigint, bigint] = [randMm(), randMm(), randMm()];
        const pb: [bigint, bigint, bigint] = [randMm(), randMm(), randMm()];
        const ua = unitOf.get(fa)!;
        const ub = unitOf.get(fb)!;
        const A: Position = { frame: fa, x: toUnits(pa[0], ua), y: toUnits(pa[1], ua), z: toUnits(pa[2], ua) };
        const B: Position = { frame: fb, x: toUnits(pb[0], ub), y: toUnits(pb[1], ub), z: toUnits(pb[2], ub) };
        const ea = exactOrigin(fa);
        const eb = exactOrigin(fb);
        const qa = [A.x, A.y, A.z].map((v) => exactTimes(v, BigInt(Math.round(ua * 1000))));
        const qb = [B.x, B.y, B.z].map((v) => exactTimes(v, BigInt(Math.round(ub * 1000))));
        const exactM = [0, 1, 2].map((i) => Number(eb[i]! + qb[i]! - ea[i]! - qa[i]!) / 1000);
        const got = scale(t.relative(A, B, 0, "R"), unitOf.get("R")!);
        const err = Math.hypot(got.x - exactM[0]!, got.y - exactM[1]!, got.z - exactM[2]!);
        worst = Math.max(worst, err);
        pairs++;
      }
    }
    return { worst, pairs };
}

describe("T-F7: relative() against exact integer arithmetic", () => {
  // The guarantee as the owner decided it on 8 December 2026 (flag U1-A1): 1 m within 5,000 AU (the test
  // below), 2 m within 15,000 AU (this one). The radius of ARCHITECTURE 4.8 stays 15,000 AU.
  it("10,000 random pairs in random trees without rotation, origins in whole millimetres within 15,000 AU, agree to 2 m", () => {
    for (const seed of [20261208, 1, 2]) {
      const { worst, pairs } = worstTF7(15_000, seed);
      expect(pairs).toBe(10000);
      expect(worst).toBeLessThan(2);
    }
  });

  it("10,000 random pairs in random trees without rotation, origins in whole millimetres within 5,000 AU, agree to 1 m", () => {
    const rand = rng(20261208);
    const UNITS = [1, 1000, AU_M, PC_M];
    // ARCHITECTURE 4.8 states the guarantee for 15,000 AU. Measured here (STATUS.md flag U1-A1): at 15,000 AU the
    // worst error over five seeds is 1.00–1.08 m, because a 64-bit number near 2.2e15 m steps by 0.25–0.5 m and the
    // bound leaves two steps of headroom. Within 5,000 AU the worst is 0.50 m. The 1 m bound is kept; the radius is
    // the conservative one until the owner decides.
    const LIMIT_MM = 5000 * AU_M * 1000;
    const randMm = () => {
      // log-uniform from 1 mm to 5,000 AU, random sign
      const mag = Math.floor(Math.exp(rand() * Math.log(LIMIT_MM)));
      return BigInt(rand() < 0.5 ? -mag : mag);
    };
    const toUnits = (mm: bigint, unitM: number) => Number(mm) / 1000 / unitM;
    let worst = 0;
    let pairs = 0;
    for (let treeNo = 0; treeNo < 100; treeNo++) {
      const frames: Frame[] = [frame("R", null, UNITS[Math.floor(rand() * 4)]!)];
      const originMm = new Map<string, [bigint, bigint, bigint]>([["R", [0n, 0n, 0n]]]);
      const parentOf = new Map<string, string>();
      const unitOf = new Map<string, number>([["R", frames[0]!.unitMeters]]);
      for (let i = 0; i < 8; i++) {
        const id = `F${i}`;
        const parent = frames[Math.floor(rand() * frames.length)]!.id;
        const unit = UNITS[Math.floor(rand() * 4)]!;
        const o: [bigint, bigint, bigint] = [randMm(), randMm(), randMm()];
        const pu = unitOf.get(parent)!;
        frames.push(frame(id, parent, unit, fixed(vec3(toUnits(o[0], pu), toUnits(o[1], pu), toUnits(o[2], pu)))));
        originMm.set(id, o);
        parentOf.set(id, parent);
        unitOf.set(id, unit);
      }
      const t = new FrameTree(frames);
      // Exact absolute position, in mm, of a point given in whole mm in frame f. The frame's origin
      // is taken as the float the tree holds, converted back exactly, so only relative()'s own error is measured.
      const exactOrigin = (id: string): [bigint, bigint, bigint] => {
        const parent = parentOf.get(id);
        if (!parent) return [0n, 0n, 0n];
        const f = frames.find((x) => x.id === id)!;
        const o = f.originInParent(0);
        const up = exactOrigin(parent);
        const pu = BigInt(Math.round(unitOf.get(parent)! * 1000)); // all units are whole mm
        return [up[0] + exactTimes(o.x, pu), up[1] + exactTimes(o.y, pu), up[2] + exactTimes(o.z, pu)];
      };
      for (let k = 0; k < 100; k++) {
        const fa = frames[Math.floor(rand() * frames.length)]!.id;
        const fb = frames[Math.floor(rand() * frames.length)]!.id;
        const pa: [bigint, bigint, bigint] = [randMm(), randMm(), randMm()];
        const pb: [bigint, bigint, bigint] = [randMm(), randMm(), randMm()];
        const ua = unitOf.get(fa)!;
        const ub = unitOf.get(fb)!;
        const A: Position = { frame: fa, x: toUnits(pa[0], ua), y: toUnits(pa[1], ua), z: toUnits(pa[2], ua) };
        const B: Position = { frame: fb, x: toUnits(pb[0], ub), y: toUnits(pb[1], ub), z: toUnits(pb[2], ub) };
        const ea = exactOrigin(fa);
        const eb = exactOrigin(fb);
        const qa = [A.x, A.y, A.z].map((v) => exactTimes(v, BigInt(Math.round(ua * 1000))));
        const qb = [B.x, B.y, B.z].map((v) => exactTimes(v, BigInt(Math.round(ub * 1000))));
        const exactM = [0, 1, 2].map((i) => Number(eb[i]! + qb[i]! - ea[i]! - qa[i]!) / 1000);
        const got = scale(t.relative(A, B, 0, "R"), unitOf.get("R")!);
        const err = Math.hypot(got.x - exactM[0]!, got.y - exactM[1]!, got.z - exactM[2]!);
        worst = Math.max(worst, err);
        pairs++;
      }
    }
    expect(pairs).toBe(10000);
    expect(worst).toBeLessThan(1);
  });
});

/** A float times a whole number, exactly, rounded to whole millimetres only at the end (the float is exact). */
function exactTimes(x: number, n: bigint): bigint {
  if (x === 0) return 0n;
  // x = m × 2^e exactly, with m a 53-bit integer.
  const buf = new DataView(new ArrayBuffer(8));
  buf.setFloat64(0, x);
  const hi = buf.getUint32(0);
  const lo = buf.getUint32(4);
  const sign = hi >>> 31 ? -1n : 1n;
  const expBits = (hi >>> 20) & 0x7ff;
  let mant = (BigInt(hi & 0xfffff) << 32n) | BigInt(lo);
  let e: number;
  if (expBits === 0) e = -1074;
  else {
    mant |= 1n << 52n;
    e = expBits - 1075;
  }
  const num = sign * mant * n;
  if (e >= 0) return num << BigInt(e);
  // Round half away from zero to whole millimetres.
  const d = 1n << BigInt(-e);
  const q = num / d;
  const r = num - q * d;
  return 2n * (r < 0n ? -r : r) >= d ? q + (num < 0n ? -1n : 1n) : q;
}

/* ---------- LOCAL ---------- */

describe("LOCAL (ARCHITECTURE 4.1)", () => {
  it("is SOLAR in parsecs: same origin, same axes", () => {
    const t = new FrameTree(spine());
    const p: Position = { frame: "LOCAL", x: 1, y: -2, z: 0.5 };
    const s = t.toFrame(p, "SOLAR", JDS[0]!);
    expect(s.x).toBeCloseTo(PC_M / AU_M, 6);
    expect(s.y).toBeCloseTo((-2 * PC_M) / AU_M, 6);
    expect(length(add(t.relative({ frame: "SOLAR", x: 0, y: 0, z: 0 }, { frame: "LOCAL", x: 0, y: 0, z: 0 }, 0, "SOLAR"), vec3(0, 0, 0)))).toBe(0);
  });
});
