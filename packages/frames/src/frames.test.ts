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
  length,
  quatConjugate,
  quatFromAxisAngle,
  quatFromBasis,
  quatIdentity,
  quatMultiply,
  quatRotate,
  sub,
  scale,
  toLayer,
  vec3,
} from "./index.ts";

const close = (a: Vec3, b: Vec3, tol: number) => {
  expect(Math.abs(a.x - b.x)).toBeLessThanOrEqual(tol);
  expect(Math.abs(a.y - b.y)).toBeLessThanOrEqual(tol);
  expect(Math.abs(a.z - b.z)).toBeLessThanOrEqual(tol);
};

describe("quaternions", () => {
  it("rotates x by 90° about z onto y", () => {
    const q = quatFromAxisAngle(vec3(0, 0, 1), Math.PI / 2);
    close(quatRotate(q, vec3(1, 0, 0)), vec3(0, 1, 0), 1e-15);
  });

  it("composes like successive rotations", () => {
    const a = quatFromAxisAngle(vec3(1, 2, 3), 0.7);
    const b = quatFromAxisAngle(vec3(-2, 0.5, 1), -1.9);
    const v = vec3(0.3, -4, 2.5);
    close(quatRotate(quatMultiply(a, b), v), quatRotate(a, quatRotate(b, v)), 1e-14);
  });

  it("undoes itself with its conjugate", () => {
    const q = quatFromAxisAngle(vec3(1, 1, 0), 2.1);
    const v = vec3(7, 8, 9);
    close(quatRotate(quatConjugate(q), quatRotate(q, v)), v, 1e-14);
  });

  it("is built from the images of the basis vectors", () => {
    const q = quatFromAxisAngle(vec3(0.2, -0.4, 0.9), 2.8);
    const r = quatFromBasis(
      quatRotate(q, vec3(1, 0, 0)),
      quatRotate(q, vec3(0, 1, 0)),
      quatRotate(q, vec3(0, 0, 1)),
    );
    const v = vec3(-3, 1, 4);
    close(quatRotate(r, v), quatRotate(q, v), 1e-13);
  });
});

/* A test tree shaped like ARCHITECTURE 4.1, with large, moving origins. */
const EPS = 23.4392911 * (Math.PI / 180);
const site = { latRad: 31.778 * (Math.PI / 180), lonRad: 35.2354 * (Math.PI / 180) };
const EARTH_R_KM = 6371;

function earthSpin(jd: number): Quaternion {
  const spin = quatFromAxisAngle(vec3(0, 0, 1), 2 * Math.PI * 1.00273781191135448 * (jd - 2451545) + 4.894961);
  const tilt = quatFromAxisAngle(vec3(1, 0, 0), -EPS);
  return quatMultiply(tilt, spin); // Earth-fixed → ecliptic
}

function topoBasis(): Quaternion {
  const { latRad: φ, lonRad: λ } = site;
  const east = vec3(-Math.sin(λ), Math.cos(λ), 0);
  const north = vec3(-Math.sin(φ) * Math.cos(λ), -Math.sin(φ) * Math.sin(λ), Math.cos(φ));
  const up = vec3(Math.cos(φ) * Math.cos(λ), Math.cos(φ) * Math.sin(λ), Math.sin(φ));
  return quatFromBasis(east, north, up); // ENU → Earth-fixed
}

function siteEarthFixedKm(): Vec3 {
  const { latRad: φ, lonRad: λ } = site;
  return scale(vec3(Math.cos(φ) * Math.cos(λ), Math.cos(φ) * Math.sin(λ), Math.sin(φ)), EARTH_R_KM + 0.75);
}

const frames: Frame[] = [
  { id: "COSMOS", parent: null, unitMeters: MPC_M, originInParent: () => vec3(0, 0, 0), rotationToParent: quatIdentity },
  { id: "GALAXY", parent: "COSMOS", unitMeters: PC_M, originInParent: () => vec3(0, 0, 0), rotationToParent: quatIdentity },
  {
    id: "SOLAR",
    parent: "GALAXY",
    unitMeters: AU_M,
    originInParent: (jd) => vec3(-8178.3 + (jd - 2451545) * 2.3e-7, 1234.5, 20.8),
    rotationToParent: quatIdentity,
  },
  {
    id: "EARTH",
    parent: "SOLAR",
    unitMeters: 1000,
    originInParent: (jd) => {
      const a = (2 * Math.PI * (jd - 2451545)) / 365.25636;
      return vec3(Math.cos(a) * 1.0000123, Math.sin(a) * 1.0000123, 1.3e-7);
    },
    rotationToParent: quatIdentity,
  },
  {
    id: "TOPO",
    parent: "EARTH",
    unitMeters: 1,
    originInParent: (jd) => quatRotate(earthSpin(jd), siteEarthFixedKm()),
    rotationToParent: (jd) => quatMultiply(earthSpin(jd), topoBasis()),
  },
];

const tree = new FrameTree(frames);
const JD = 2461383.1234567; // 8 Dec 2026, early morning UT

describe("the frame tree", () => {
  it("knows each frame's path to the root and common ancestors", () => {
    expect(tree.path("TOPO")).toEqual(["TOPO", "EARTH", "SOLAR", "GALAXY", "COSMOS"]);
    expect(tree.commonAncestor("TOPO", "SOLAR")).toBe("SOLAR");
    expect(tree.commonAncestor("TOPO", "TOPO")).toBe("TOPO");
    expect(tree.commonAncestor("EARTH", "GALAXY")).toBe("GALAXY");
  });

  it("rejects unknown parents, duplicate ids and two roots", () => {
    const root: Frame = { id: "A", parent: null, unitMeters: 1, originInParent: () => vec3(0, 0, 0), rotationToParent: quatIdentity };
    expect(() => new FrameTree([{ ...root, id: "B", parent: "Z" }, root])).toThrow();
    expect(() => new FrameTree([root, root])).toThrow();
    expect(() => new FrameTree([root, { ...root, id: "B" }])).toThrow();
    expect(() => tree.path("NOPE")).toThrow();
  });

  it("round-trips a point between any two frames", () => {
    const p: Position = { frame: "TOPO", x: 12.5, y: -3.25, z: 1.7 };
    for (const target of ["EARTH", "SOLAR"]) {
      const back = tree.toFrame(tree.toFrame(p, target, JD), "TOPO", JD);
      // Exact up to the float64 spacing of the intermediate frame (≈ 3e-5 m at 1 AU).
      close(back, p, 1e-3);
      expect(back.frame).toBe("TOPO");
    }
    const q: Position = { frame: "EARTH", x: 384400, y: -1000, z: 20000 };
    close(tree.toFrame(tree.toFrame(q, "SOLAR", JD), "EARTH", JD), q, 1e-4);
  });

  it("converts vectors between units and orientations", () => {
    const v = tree.vectorToFrame(vec3(1, 0, 0), "SOLAR", "EARTH", JD);
    expect(v.x).toBe(AU_M / 1000);
    const up = tree.vectorToFrame(vec3(0, 0, 1), "TOPO", "EARTH", JD);
    expect(length(up)).toBeCloseTo(0.001, 15); // 1 m = 0.001 km
  });

  it("follows moving origins", () => {
    const p: Position = { frame: "EARTH", x: 0, y: 0, z: 0 };
    const a = tree.toFrame(p, "SOLAR", JD);
    const b = tree.toFrame(p, "SOLAR", JD + 91.3);
    expect(length(sub(a, b))).toBeGreaterThan(1);
  });
});

describe("precision at the scale of the Moon seen from the ground", () => {
  const moon: Position = { frame: "EARTH", x: -251234.567891, y: 301987.123456, z: -20345.678912 };
  const camera: Position = { frame: "TOPO", x: 0.4, y: -0.2, z: 1.7 };

  // Independent reference, computed entirely in kilometres around the Earth.
  function expectedInTopo(jd: number): Vec3 {
    const origin = quatRotate(earthSpin(jd), siteEarthFixedKm());
    const rot = quatMultiply(earthSpin(jd), topoBasis());
    const d = quatRotate(quatConjugate(rot), scale(sub(moon, origin), 1000));
    return sub(d, camera);
  }

  it("relative() is good to a metre even with the tree rooted in megaparsecs", () => {
    for (const jd of [JD, JD + 0.37, JD + 1234.5]) {
      close(tree.relative(camera, moon, jd, "TOPO"), expectedInTopo(jd), 1);
    }
  });

  it("naive subtraction at the root would not be (this test has teeth)", () => {
    const a = tree.toFrame(camera, "COSMOS", JD);
    const b = tree.toFrame(moon, "COSMOS", JD);
    const naive = tree.vectorToFrame(sub(b, a), "COSMOS", "TOPO", JD);
    const err = length(sub(naive, expectedInTopo(JD)));
    expect(err).toBeGreaterThan(1000);
  });

  it("toLayer() hands the GPU a float32 vector relative to the camera", () => {
    const out = toLayer(tree, moon, camera, "EARTH", JD);
    expect(out).toBeInstanceOf(Float32Array);
    expect(out).toHaveLength(3);
    const ref = tree.relative(camera, moon, JD, "EARTH");
    const [x = 0, y = 0, z = 0] = out;
    expect(Math.abs(x - ref.x) / length(ref)).toBeLessThan(1e-7);
    expect(Math.abs(y - ref.y) / length(ref)).toBeLessThan(1e-7);
    expect(Math.abs(z - ref.z) / length(ref)).toBeLessThan(1e-7);
    expect([...toLayer(tree, camera, camera, "SOLAR", JD)]).toEqual([0, 0, 0]);
  });
});
