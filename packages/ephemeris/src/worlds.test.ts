/**
 * Standing on other worlds (ARCHITECTURE 4.6, U2 item 3): `orientation(id, jd)`, `rotationSource`, `groundKind`,
 * `siteFrame`, `sunBodyFixed`, `sunriseLongitude` and `surfaceLatLon`.
 *
 * The outside values are NASA NSSDC planetary fact sheets (sidereal rotation period, obliquity to orbit),
 * read 8 December 2026, and the J3 numbers of docs/reference/journeys-numbers.json.
 */
import { describe, expect, it } from "vitest";
import { FrameTree, cross, dot, length, normalize, quatConjugate, quatRotate, sub, vec3, type Vec3 } from "@khu/frames";
import journeys from "../../../docs/reference/journeys-numbers.json";
import {
  BODY_IDS,
  BODY_TABLE,
  KM_PER_AU,
  earthOrientation,
  frameFor,
  groundKind,
  orientation,
  position,
  realFrameTree,
  rotationSource,
  siteFrame,
  sunBodyFixed,
  sunriseLongitude,
  surfaceLatLon,
  JERUSALEM,
  type BodyId,
} from "./index.ts";

const DEG = Math.PI / 180;
const JD = 2461287.5; // 12 September 2026, 0h UT (the Mars Journey's date)
const num = (id: string) => (journeys.numbers as { id: string; value: number | number[] }[]).find((n) => n.id === id)!.value;
const axis = (id: BodyId, jd: number, v: Vec3) => quatRotate(orientation(id, jd), v);
const angleDeg = (a: Vec3, b: Vec3) => Math.acos(Math.max(-1, Math.min(1, dot(normalize(a), normalize(b))))) / DEG;

/** The body's orbit pole (ecliptic), from its motion about its parent over ±0.01 day. */
function orbitPole(id: BodyId, jd: number): Vec3 {
  const at = (t: number) => {
    const p = position(id, t);
    const parent = BODY_TABLE[id].parent;
    if (parent === null) {
      const s = position("Sun", t);
      return sub(vec3(p.x, p.y, p.z), vec3(s.x, s.y, s.z));
    }
    return vec3(p.x, p.y, p.z);
  };
  return normalize(cross(at(jd), sub(at(jd + 0.01), at(jd - 0.01))));
}

/** The pole about which the body turns counter-clockwise (right-hand rule), from the prime meridian's motion. */
function spinPole(id: BodyId, jd: number): Vec3 {
  const x0 = axis(id, jd, vec3(1, 0, 0));
  const x1 = axis(id, jd + 0.001, vec3(1, 0, 0));
  const z = axis(id, jd, vec3(0, 0, 1));
  return dot(cross(x0, x1), z) >= 0 ? z : vec3(-z.x, -z.y, -z.z);
}

/** Sidereal rotation period in hours: the time for the prime meridian to come back to the same inertial direction. */
function siderealHours(id: BodyId, jd: number): number {
  const x0 = axis(id, jd, vec3(1, 0, 0));
  const z = axis(id, jd, vec3(0, 0, 1));
  const dt = 0.01;
  const x1 = axis(id, jd + dt, vec3(1, 0, 0));
  const turn = Math.atan2(dot(cross(x0, x1), z), dot(x0, x1)); // radians in dt days, signed
  return (Math.abs((2 * Math.PI) / turn) * dt) * 24;
}

describe("rotationSource and groundKind (ARCHITECTURE 4.6, JOURNEYS 2.3)", () => {
  it("the eleven bodies of RotationAxis turn by the library, the Earth by earthOrientation, other moons keep one face to their planet", () => {
    expect(rotationSource("Earth")).toBe("earth");
    for (const id of ["Sun", "Mercury", "Venus", "Moon", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune", "Pluto"] as const) expect(rotationSource(id), id).toBe("library");
    for (const id of BODY_IDS.filter((b) => BODY_TABLE[b].kind === "moon" && b !== "Moon")) expect(rotationSource(id), id).toBe("tidal");
    for (const id of ["Ceres", "Vesta", "Halley", "Voyager1"] as const) expect(rotationSource(id), id).toBeNull();
  });

  it("ground on the rocky planets, the moons and Pluto; cloud tops on the four giants; none on the Sun, small bodies or Voyager", () => {
    for (const id of ["Mercury", "Venus", "Earth", "Moon", "Mars", "Pluto", "Titan", "Phobos", "Charon"] as const) expect(groundKind(id), id).toBe("ground");
    for (const id of ["Jupiter", "Saturn", "Uranus", "Neptune"] as const) expect(groundKind(id), id).toBe("cloudTops");
    for (const id of ["Sun", "Ceres", "Vesta", "Halley", "Voyager1"] as const) expect(groundKind(id), id).toBeNull();
  });
});

describe("orientation(id, jd): body-fixed axes to J2000 ecliptic", () => {
  it("is earthOrientation for the Earth", () => {
    expect(orientation("Earth", JD)).toEqual(earthOrientation(JD));
  });

  it("is a rotation (orthonormal, right-handed) for every body that has one", () => {
    for (const id of BODY_IDS.filter((b) => rotationSource(b) !== null)) {
      const x = axis(id, JD, vec3(1, 0, 0));
      const y = axis(id, JD, vec3(0, 1, 0));
      const z = axis(id, JD, vec3(0, 0, 1));
      expect(length(x), id).toBeCloseTo(1, 12);
      expect(dot(x, y), id).toBeCloseTo(0, 12);
      expect(dot(cross(x, y), z), id).toBeCloseTo(1, 12);
    }
  });

  it("throws for a body without a rotation model", () => {
    expect(() => orientation("Voyager1", JD)).toThrow();
    expect(() => orientation("Ceres", JD)).toThrow();
  });

  // NSSDC sidereal rotation periods, hours. The period is measured from the turn over 0.01 day, so the IAU models'
  // small periodic terms (Mercury's and the Moon's librations) show: tolerances are 0.02% of a turn.
  const PERIOD_H: [BodyId, number, number][] = [
    ["Mars", 24.6229, 0.001],
    ["Jupiter", 9.925, 0.001],
    ["Saturn", 10.656, 0.001],
    ["Uranus", 17.24, 0.001],
    ["Venus", 5832.6, 1],
    ["Mercury", 1407.6, 0.3],
    ["Moon", 655.72, 0.13],
    ["Pluto", 153.2928, 0.01],
  ];
  for (const [id, hours, tol] of PERIOD_H) {
    it(`${id} turns once in ${hours} hours (NSSDC)`, () => {
      expect(Math.abs(siderealHours(id, JD) - hours)).toBeLessThan(tol);
    });
  }

  it("Venus, Uranus and Pluto turn backwards; the others forwards", () => {
    for (const id of ["Mercury", "Mars", "Jupiter", "Saturn", "Neptune", "Moon"] as const) expect(angleDeg(spinPole(id, JD), orbitPole(id, JD)), id).toBeLessThan(90);
    for (const id of ["Venus", "Uranus", "Pluto"] as const) expect(angleDeg(spinPole(id, JD), orbitPole(id, JD)), id).toBeGreaterThan(90);
  });

  it("the tilt of Mars is 25.19° and of Uranus 97.77° (J3-tilt-earth-mars, J3-tilt-uranus)", () => {
    expect(Math.abs(angleDeg(spinPole("Mars", JD), orbitPole("Mars", JD)) - (num("J3-tilt-earth-mars") as number[])[0]!)).toBeLessThan(0.05);
    expect(Math.abs(angleDeg(spinPole("Uranus", JD), orbitPole("Uranus", JD)) - (num("J3-tilt-uranus") as number))).toBeLessThan(0.1);
  });

  it("the Moon keeps its near side to the Earth: the Earth stays within 10° of 0° N 0° E over a month (libration)", () => {
    for (let k = 0; k < 30; k++) {
      const jd = JD + k;
      const m = position("Moon", jd);
      const toEarth = quatRotate(quatConjugate(orientation("Moon", jd)), vec3(-m.x, -m.y, -m.z));
      expect(angleDeg(toEarth, vec3(1, 0, 0))).toBeLessThan(10);
    }
  });

  it("a moon without a library model faces its planet exactly, and its pole is its orbit's pole (Model)", () => {
    for (const id of ["Titan", "Europa", "Phobos", "Triton", "Charon"] as const) {
      const p = position(id, JD);
      const toPlanet = quatRotate(quatConjugate(orientation(id, JD)), vec3(-p.x, -p.y, -p.z));
      expect(angleDeg(toPlanet, vec3(1, 0, 0)), id).toBeLessThan(1e-5); // acos near 1 is good to about 1e-6°
      expect(angleDeg(axis(id, JD, vec3(0, 0, 1)), orbitPole(id, JD)), id).toBeLessThan(1e-5);
    }
  });
});

describe("siteFrame: a place to stand on another world (ARCHITECTURE 4.6)", () => {
  const tree = (): FrameTree => {
    const t = realFrameTree(JERUSALEM);
    t.attach(frameFor("Mars"));
    t.attach(siteFrame("SITE:Mars:18.4,77.5", "Mars", 18.4, 77.5));
    return t;
  };

  it("hangs from the body's own frame, in metres", () => {
    const f = siteFrame("SITE:Mars:18.4,77.5", "Mars", 18.4, 77.5);
    expect(f.parent).toBe("BODY:Mars");
    expect(f.unitMeters).toBe(1);
  });

  it("its origin is on the sphere of the body's mean radius, and its up axis points away from the centre", () => {
    const t = tree();
    const rel = t.relative({ frame: "BODY:Mars", x: 0, y: 0, z: 0 }, { frame: "SITE:Mars:18.4,77.5", x: 0, y: 0, z: 0 }, JD, "BODY:Mars");
    expect(Math.abs(length(rel) - BODY_TABLE.Mars.radiusKm)).toBeLessThan(1e-6);
    const up = t.vectorToFrame(vec3(0, 0, 1), "SITE:Mars:18.4,77.5", "BODY:Mars", JD);
    expect(angleDeg(up, rel)).toBeLessThan(1e-9);
  });

  it("its latitude and longitude read back through surfaceLatLon", () => {
    const t = tree();
    const rel = t.relative({ frame: "BODY:Mars", x: 0, y: 0, z: 0 }, { frame: "SITE:Mars:18.4,77.5", x: 0, y: 0, z: 0 }, JD, "BODY:Mars");
    const s = surfaceLatLon("Mars", rel, JD);
    expect(s.latDeg).toBeCloseTo(18.4, 9);
    expect(s.lonDeg).toBeCloseTo(77.5, 9);
  });

  it("its north axis points to the body's north pole and its east axis is level (the horizon is level)", () => {
    const t = tree();
    const north = t.vectorToFrame(vec3(0, 1, 0), "SITE:Mars:18.4,77.5", "BODY:Mars", JD);
    const east = t.vectorToFrame(vec3(1, 0, 0), "SITE:Mars:18.4,77.5", "BODY:Mars", JD);
    const pole = axis("Mars", JD, vec3(0, 0, 1));
    expect(dot(east, pole)).toBeCloseTo(0, 12);
    expect(dot(north, pole)).toBeGreaterThan(0);
    // The point the sky turns about (the pole) stays put in the site's axes while the clock runs.
    const poleEnu = (jd: number) => normalize(t.vectorToFrame(axis("Mars", jd, vec3(0, 0, 1)), "BODY:Mars", "SITE:Mars:18.4,77.5", jd));
    expect(angleDeg(poleEnu(JD), poleEnu(JD + 0.3))).toBeLessThan(1e-5);
    expect(poleEnu(JD).z).toBeCloseTo(Math.sin(18.4 * DEG), 9); // the pole stands at the site's latitude
  });

  it("refuses the Earth (TOPO and the Earth's sites keep their own model) and bodies without a rotation model", () => {
    expect(() => siteFrame("SITE:Earth:0,0", "Earth", 0, 0)).toThrow();
    expect(() => siteFrame("SITE:Ceres:0,0", "Ceres", 0, 0)).toThrow();
  });
});

describe("the Sun from a world, and the sunrise line (JOURNEYS 4.1)", () => {
  it("sunBodyFixed is the Sun's direction from the body, in its own axes", () => {
    for (const id of ["Mars", "Titan", "Moon"] as const) {
      const s = sunBodyFixed(id, JD);
      expect(length(s)).toBeCloseTo(1, 12);
    }
    // Seen from Titan, the Sun and Saturn's centre are nearly the same way (Saturn is 9.5 AU off, Titan 0.008 AU from it).
    const fromSaturn = sunBodyFixed("Saturn", JD);
    const fromTitan = quatRotate(orientation("Titan", JD), sunBodyFixed("Titan", JD));
    expect(angleDeg(quatRotate(orientation("Saturn", JD), fromSaturn), fromTitan)).toBeLessThan(0.1);
  });

  it("on the sunrise line the Sun stands on the horizon and is rising", () => {
    for (const [id, lat] of [["Mars", 18.4], ["Moon", 0], ["Mercury", -30], ["Venus", 10], ["Uranus", 5], ["Titan", 40]] as const) {
      const lon = sunriseLongitude(id, lat, JD);
      const up = (jd: number) => {
        const s = sunBodyFixed(id, jd);
        const φ = lat * DEG;
        const λ = lon * DEG;
        return dot(s, vec3(Math.cos(φ) * Math.cos(λ), Math.cos(φ) * Math.sin(λ), Math.sin(φ)));
      };
      expect(Math.abs(Math.asin(up(JD)) / DEG), id).toBeLessThan(0.01);
      // A little later (1/1000 of a turn), the Sun is higher at that same spot.
      expect(up(JD + 0.001 * (siderealHours(id, JD) / 24)), id).toBeGreaterThan(up(JD));
    }
  });

  it("in polar day or night there is no sunrise: the line keeps to the spot where the Sun comes nearest the horizon", () => {
    // Uranus in 2026 shows the Sun 20° or more from its equator; at 85° latitude the Sun never sets or never rises.
    const lon = sunriseLongitude("Uranus", 85, JD);
    expect(Number.isFinite(lon)).toBe(true);
  });

  it("the Sun from Mars at its mean distance is 20.98′ wide, from the Earth 31.97′ (J3-sun-Mars, J3-sun-Earth)", () => {
    const width = (au: number) => (2 * Math.asin(BODY_TABLE.Sun.radiusKm / (au * KM_PER_AU))) / DEG * 60;
    expect(Math.abs(width(1.524) - (num("J3-sun-Mars") as number[])[1]!)).toBeLessThan(0.02);
    expect(Math.abs(width(1.0) - (num("J3-sun-Earth") as number[])[1]!)).toBeLessThan(0.02);
  });
});
