/**
 * The one place where the J2000 ecliptic (z = ecliptic north) meets three.js
 * (y up): (x, y, z) → (x, z, −y). This is a rotation of −90° about x.
 */
import { Quaternion as TQ, Vector3 } from "three";
import { quatConjugate, quatFromAxisAngle, quatMultiply, vec3, type Quaternion, type Vec3 } from "@khu/frames";

export function toThree(v: Vec3 | Float32Array, out = new Vector3()): Vector3 {
  if (v instanceof Float32Array) return out.set(v[0]!, v[2]!, -v[1]!);
  return out.set(v.x, v.z, -v.y);
}

export const fromThree = (v: Vector3): Vec3 => vec3(v.x, -v.z, v.y);

const M = quatFromAxisAngle(vec3(1, 0, 0), -Math.PI / 2);
const M_INV = quatConjugate(M);

/** A rotation expressed in ecliptic axes, re-expressed for three.js axes. */
export function quatToThree(q: Quaternion, out = new TQ()): TQ {
  const r = quatMultiply(M, quatMultiply(q, M_INV));
  return out.set(r.x, r.y, r.z, r.w);
}
