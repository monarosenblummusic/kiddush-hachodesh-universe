/**
 * ARCHITECTURE 4.9: picking, at every scale and in empty space. `pick` is pure and table-driven.
 */
import { describe, expect, it } from "vitest";
import { length, normalize, vec3, type Vec3 } from "@khu/frames";
import { JERUSALEM, earthOrientation, observerPosition } from "@khu/ephemeris";
import { FINGER_PX, MOUSE_PX, earthSurface, pick, type Candidate, type PickOptions } from "./pick.ts";

const PPR = 1000; // pixels per radian
const px = (n: number) => n / PPR; // an angle of n pixels
const at = (angle: number): Vec3 => vec3(Math.sin(angle), 0, -Math.cos(angle)); // in the x–z plane, from straight ahead (−z)
const RAY = at(0);
const base: PickOptions = { radiusPx: FINGER_PX, pixelsPerRadian: PPR, anchorDistanceM: 1e9, planeHeightM: null };
const c = (id: string, offsetPx: number, radiusPx: number, distance: number, labelled = true): Candidate => ({
  id,
  direction: at(px(offsetPx)),
  angularRadius: px(radiusPx),
  distance,
  labelled,
});

describe("pick (ARCHITECTURE 4.9)", () => {
  it("the pick radius is 22 CSS pixels for a finger and 8 for a mouse", () => {
    expect(FINGER_PX).toBe(22);
    expect(MOUSE_PX).toBe(8);
  });

  const table: { name: string; candidates: Candidate[]; opts?: Partial<PickOptions>; want: string | null }[] = [
    { name: "the disc under the finger wins", candidates: [c("Mars", 2, 30, 1e11), c("Phobos", 18, 1, 1e11 + 1e7)], want: "Mars" },
    { name: "when two discs overlap under the finger, the nearer wins", candidates: [c("Jupiter", 0, 40, 6e11), c("Io", 5, 8, 5.99e11)], want: "Io" },
    { name: "the nearer disc wins even when it is listed last", candidates: [c("Io", 5, 8, 5.99e11), c("Jupiter", 0, 40, 6e11)], want: "Io" },
    { name: "a faint star exactly under the finger beats a bright one 10 pixels away", candidates: [c("HIP:1", 10, 0, 1e17), c("HIP:2", 0, 0, 5e18, false)], want: "HIP:2" },
    { name: "otherwise the nearest on screen wins", candidates: [c("Saturn", 15, 2, 1e12), c("Uranus", 9, 1, 3e12)], want: "Uranus" },
    { name: "at equal distance on screen, a labelled object beats an unlabelled one", candidates: [c("x", 12, 0, 1e12, false), c("Venus", -12, 0, 1e12, true)], want: "Venus" },
    { name: "15 pixels away is within a finger's reach", candidates: [c("Mercury", 15, 1, 1e11)], want: "Mercury" },
    { name: "15 pixels away is beyond a mouse's reach", candidates: [c("Mercury", 15, 1, 1e11)], opts: { radiusPx: MOUSE_PX }, want: null },
    { name: "something behind the eye is never picked", candidates: [{ id: "Sun", direction: vec3(0, 0, 1), angularRadius: 0.01, distance: 1e11, labelled: true }], want: null },
  ];
  for (const t of table) {
    it(t.name, () => {
      const r = pick(RAY, t.candidates, { ...base, ...t.opts });
      if (t.want === null) expect(r.kind).toBe("point");
      else expect(r).toMatchObject({ kind: "body", id: t.want });
    });
  }

  describe("an empty tap gives a point (4.9 step 6)", () => {
    const down45 = normalize(vec3(1, 0, -1)); // 45° below the reference plane
    it("on the reference plane, when it is in front, steep enough and near enough", () => {
      const r = pick(down45, [], { ...base, planeHeightM: 1e9 });
      expect(r.kind).toBe("point");
      if (r.kind !== "point") return;
      expect(r.distanceM).toBeCloseTo(1e9 * Math.SQRT2, -1);
      expect(r.direction).toEqual(down45);
    });
    it("an edge-on plane (under 10°) falls back to the anchor's distance", () => {
      const shallow = normalize(vec3(1, 0, -Math.tan((9 * Math.PI) / 180)));
      const r = pick(shallow, [], { ...base, planeHeightM: 1e6 });
      expect(r).toMatchObject({ kind: "point", distanceM: 1e9 });
    });
    it("a plane behind the eye falls back to the anchor's distance", () => {
      expect(pick(normalize(vec3(1, 0, 1)), [], { ...base, planeHeightM: 1e9 })).toMatchObject({ kind: "point", distanceM: 1e9 });
    });
    it("a plane more than ten times the anchor's distance away falls back to it", () => {
      expect(pick(down45, [], { ...base, planeHeightM: 1e11 })).toMatchObject({ kind: "point", distanceM: 1e9 });
    });
    it("with no reference plane, the point is as far away as the anchor", () => {
      expect(pick(down45, [], base)).toMatchObject({ kind: "point", distanceM: 1e9 });
    });
  });
});

describe("where on the Earth a ray lands (4.9 step 5)", () => {
  const jd = 2461383.5;
  it("the point under Jerusalem is Jerusalem, to 0.01°", () => {
    const site = observerPosition(jd, { ...JERUSALEM, elevationM: 0 }); // km from the Earth's centre, ecliptic
    // The eye is out past Jerusalem: the Earth's centre is 3 site-radii from the eye, Jerusalem 2, straight ahead.
    const centre = vec3(-site.x * 3000, -site.y * 3000, -site.z * 3000); // metres from the eye
    const ray = normalize(vec3(-site.x, -site.y, -site.z));
    const s = earthSurface(ray, centre, length(site) * 1000, earthOrientation(jd));
    expect(s).not.toBeNull();
    expect(s!.latDeg).toBeCloseTo(JERUSALEM.lat, 2);
    expect(s!.lonDeg).toBeCloseTo(JERUSALEM.lon, 2);
  });
  it("a ray that misses the globe lands nowhere", () => {
    expect(earthSurface(vec3(0, 0, -1), vec3(1e8, 0, -1e8), 6.4e6, earthOrientation(jd))).toBeNull();
  });
});
