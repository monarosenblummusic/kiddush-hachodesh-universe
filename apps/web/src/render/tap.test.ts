/**
 * ARCHITECTURE 4.9 step 1: the ray through a tapped pixel. The pure version in world/pick.ts must agree with
 * three.js unprojecting through a camera aimed by setAim, which is what the screen shows.
 */
import { describe, expect, it } from "vitest";
import { PerspectiveCamera, Vector3 } from "three";
import { normalize, vec3, type Vec3 } from "@khu/frames";
import { screenRay } from "../world/pick.ts";
import { setAim } from "./aim.ts";
import { fromThree } from "./toThree.ts";

function threeRay(look: Vec3, up: Vec3 | null, fov: number, w: number, h: number, x: number, y: number): Vec3 {
  const cam = new PerspectiveCamera(fov, w / h, 0.1, 10);
  setAim(cam, look, up);
  cam.updateMatrixWorld();
  const p = new Vector3((2 * x) / w - 1, 1 - (2 * y) / h, 0.5).unproject(cam);
  return normalize(fromThree(p));
}

describe("the ray through a tap", () => {
  const cases: [string, Vec3, Vec3 | null][] = [
    ["looking along the ecliptic, north up", vec3(1, 0.3, 0.1), null],
    ["looking almost down", vec3(0.05, 0.02, -1), null],
    ["standing, with a tilted up", vec3(0.2, -1, 0.4), normalize(vec3(0.1, 0.3, 1))],
  ];
  for (const [name, look, up] of cases)
    it(name, () => {
      for (const [x, y] of [[400, 300], [0, 0], [799, 599], [123, 456]] as const) {
        const a = screenRay(look, up, 45, 800, 600, x, y);
        const b = threeRay(look, up, 45, 800, 600, x, y);
        expect(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)).toBeLessThan(1e-9);
      }
    });
  it("the centre of the screen is the look direction", () => {
    const r = screenRay(vec3(0, 3, 4), null, 30, 1000, 500, 500, 250);
    expect(r.y).toBeCloseTo(0.6, 12);
    expect(r.z).toBeCloseTo(0.8, 12);
  });
});
