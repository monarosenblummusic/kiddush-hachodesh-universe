import { describe, expect, it } from "vitest";
import { Vector3 } from "three";
import { quatFromAxisAngle, quatRotate, vec3 } from "@khu/frames";
import { fromThree, quatToThree, toThree } from "./toThree.ts";

describe("ecliptic ↔ three.js axes", () => {
  it("puts ecliptic north up", () => {
    expect(toThree(vec3(0, 0, 1)).toArray()).toEqual([0, 1, -0]);
    expect(toThree(new Float32Array([1, 2, 3])).toArray()).toEqual([1, 3, -2]);
  });

  it("round-trips", () => {
    expect(fromThree(toThree(vec3(1, 2, 3)))).toEqual(vec3(1, 2, 3));
  });

  it("maps rotations consistently with points", () => {
    const q = quatFromAxisAngle(vec3(0.3, -1, 2), 1.1);
    const v = vec3(4, -5, 6);
    const viaEcliptic = toThree(quatRotate(q, v));
    const viaThree = toThree(v).applyQuaternion(quatToThree(q));
    expect(viaThree.distanceTo(viaEcliptic)).toBeLessThan(1e-12);
    expect(new Vector3().copy(viaThree).length()).toBeCloseTo(Math.hypot(4, 5, 6), 12);
  });
});
