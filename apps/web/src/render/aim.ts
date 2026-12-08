/**
 * Pointing the camera, shared by the old rig and the Observer so that both give the renderer the same numbers
 * (ARCHITECTURE 12.3 rule 3). The look direction is in J2000 ecliptic axes and need not be normalized.
 */
import type { Object3D } from "three";
import { scale, type Vec3 } from "@khu/frames";
import { cameraOffset, type Orbit } from "../world/camera.ts";
import { toThree } from "./toThree.ts";

/** The old rig looks from the camera back at its focus. */
export const rigLook = (orbit: Orbit): Vec3 => scale(cameraOffset(orbit), -1);

const isNorth = (v: Vec3) => v.x === 0 && v.y === 0 && v.z === 1;

/** Point `camera` (at the origin) along `look`, with `up` toward the top of the view. Ecliptic north is set exactly as version 1 set it. */
export function setAim(camera: Object3D, look: Vec3, up: Vec3 | null): void {
  const forward = toThree(look).normalize();
  camera.position.set(0, 0, 0);
  if (up === null || isNorth(up)) camera.up.set(0, 1, 0);
  else toThree(up, camera.up);
  camera.lookAt(forward);
}
