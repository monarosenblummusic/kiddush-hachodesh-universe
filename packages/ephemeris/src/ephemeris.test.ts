import { describe, expect, it } from "vitest";
import { dot, length, normalize, quatRotate, sub, vec3, type Vec3 } from "@khu/frames";
import { civilFromJd, jdFromCivil } from "@khu/time";
import {
  BODIES,
  JERUSALEM,
  bodyPosition,
  earthOrientation,
  eclipticOfDate,
  equinox,
  horizontal,
  moonGeocentric,
  moonset,
  nextNewMoon,
  observerPosition,
  realFrameTree,
  sunset,
  type Site,
} from "./index.ts";

const MINUTE = 1 / 1440;
const DEG = Math.PI / 180;
const jd = (iso: string) => {
  const d = new Date(iso);
  return jdFromCivil({
    year: d.getUTCFullYear(),
    month: d.getUTCMonth() + 1,
    day: d.getUTCDate(),
    hour: d.getUTCHours(),
    minute: d.getUTCMinutes(),
    second: d.getUTCSeconds(),
  });
};
const angle = (a: Vec3, b: Vec3) => Math.acos(Math.min(1, dot(normalize(a), normalize(b)))) / DEG;

describe("known events (ARCHITECTURE 12)", () => {
  it("March equinox 2027 is on the 20th at 20:25 UT", () => {
    const t = equinox(2027, "march");
    const c = civilFromJd(t);
    expect([c.year, c.month, c.day]).toEqual([2027, 3, 20]);
    expect(Math.abs(t - jd("2027-03-20T20:25:00Z"))).toBeLessThan(1 * MINUTE);
  });

  it("finds the other seasons of 2027 in order", () => {
    const s = (["march", "june", "september", "december"] as const).map((w) => equinox(2027, w));
    for (let i = 1; i < 4; i++) expect(s[i]! - s[i - 1]!).toBeGreaterThan(88);
  });

  it.each([
    ["1999-12-31T00:00:00Z", "2000-01-06T18:14:00Z"],
    ["2017-08-15T00:00:00Z", "2017-08-21T18:30:00Z"],
    ["2024-04-01T00:00:00Z", "2024-04-08T18:21:00Z"],
  ])("the first new moon after %s is %s", (from, expected) => {
    expect(Math.abs(nextNewMoon(jd(from)) - jd(expected))).toBeLessThan(2 * MINUTE);
  });

  it("8 April 2024: the Sun is covered as seen from Dallas during totality", () => {
    const dallas: Site = { lat: 32.78, lon: -96.8, elevationM: 140 };
    const t = jd("2024-04-08T18:42:00Z");
    const sun = horizontal("Sun", t, dallas);
    const moon = horizontal("Moon", t, dallas);
    const sep = Math.hypot((sun.az - moon.az) * Math.cos(sun.alt * DEG), sun.alt - moon.alt);
    expect(sep).toBeLessThan(0.05); // the Sun's radius is 0.27°
    // Two hours earlier the Moon is well clear of the Sun.
    const t2 = t - 2 / 24;
    const s2 = horizontal("Sun", t2, dallas);
    const m2 = horizontal("Moon", t2, dallas);
    expect(Math.hypot((s2.az - m2.az) * Math.cos(s2.alt * DEG), s2.alt - m2.alt)).toBeGreaterThan(0.6);
  });
});

describe("positions", () => {
  const t0 = jd("2026-12-08T00:00:00Z");

  it("puts the Sun near the barycentre and every planet at a sensible distance", () => {
    expect(length(bodyPosition("Sun", t0))).toBeLessThan(0.02);
    const expected: Record<string, [number, number]> = {
      Mercury: [0.3, 0.47],
      Venus: [0.71, 0.73],
      Earth: [0.98, 1.02],
      Mars: [1.37, 1.67],
      Jupiter: [4.9, 5.5],
      Saturn: [9.0, 10.1],
      Uranus: [18.2, 20.2],
      Neptune: [29.7, 30.4],
    };
    for (const [body, [lo, hi]] of Object.entries(expected)) {
      const r = length(sub(bodyPosition(body as (typeof BODIES)[number], t0), bodyPosition("Sun", t0)));
      expect(r, body).toBeGreaterThan(lo);
      expect(r, body).toBeLessThan(hi);
    }
  });

  it("uses the J2000 ecliptic: the Earth stays in the plane", () => {
    for (let k = 0; k < 12; k++) {
      const p = bodyPosition("Earth", t0 + k * 30);
      expect(Math.abs(p.z)).toBeLessThan(0.0003);
    }
  });

  it("the Moon's geocentric distance and latitude stay in range for a month", () => {
    for (let h = 0; h < 30 * 24; h += 7) {
      const m = moonGeocentric(t0 + h / 24);
      const r = length(m);
      expect(r).toBeGreaterThan(356000);
      expect(r).toBeLessThan(407000);
      expect(Math.abs(Math.asin(m.z / r)) / DEG).toBeLessThan(5.35);
    }
  });

  it("agrees with the barycentric Moon minus the barycentric Earth", () => {
    const m = moonGeocentric(t0);
    const d = sub(bodyPosition("Moon", t0), bodyPosition("Earth", t0));
    expect(length(sub(m, vec3(d.x * 149597870.7, d.y * 149597870.7, d.z * 149597870.7)))).toBeLessThan(1);
  });
});

describe("the Earth's orientation", () => {
  const t0 = jd("2026-12-08T09:00:00Z");

  it("tilts the rotation axis by the obliquity", () => {
    const axis = quatRotate(earthOrientation(t0), vec3(0, 0, 1));
    expect(angle(axis, vec3(0, 0, 1))).toBeCloseTo(23.44, 1);
  });

  it("carries the site from Earth-fixed coordinates to the observer's position", () => {
    const φ = JERUSALEM.lat * DEG;
    const λ = JERUSALEM.lon * DEG;
    // WGS-84
    const a = 6378.137;
    const e2 = 0.00669437999014;
    const N = a / Math.sqrt(1 - e2 * Math.sin(φ) ** 2);
    const h = JERUSALEM.elevationM / 1000;
    const fixed = vec3((N + h) * Math.cos(φ) * Math.cos(λ), (N + h) * Math.cos(φ) * Math.sin(λ), (N * (1 - e2) + h) * Math.sin(φ));
    const rotated = quatRotate(earthOrientation(t0), fixed);
    expect(length(sub(rotated, observerPosition(t0, JERUSALEM)))).toBeLessThan(1);
  });
});

describe("the sky of date", () => {
  it("the apparent Sun is at longitude 0 at the March equinox", () => {
    const { lon, lat } = eclipticOfDate("Sun", equinox(2027, "march"));
    expect(Math.min(lon, 360 - lon)).toBeLessThan(0.001);
    expect(Math.abs(lat)).toBeLessThan(0.001);
  });

  it("the Sun sets in Jerusalem on 8 December 2026 at about 14:35 UT, just below the horizon", () => {
    const t = sunset(jd("2026-12-08T00:00:00Z"), JERUSALEM);
    expect(t).not.toBeNull();
    expect(Math.abs(t! - jd("2026-12-08T14:35:00Z"))).toBeLessThan(5 * MINUTE);
    const alt = horizontal("Sun", t!, JERUSALEM).alt;
    expect(alt).toBeLessThan(0);
    expect(alt).toBeGreaterThan(-1.2);
  });

  it("finds the next moonset within a day and a bit", () => {
    const from = jd("2026-12-08T00:00:00Z");
    const t = moonset(from, JERUSALEM);
    expect(t).not.toBeNull();
    expect(t! - from).toBeGreaterThan(0);
    expect(t! - from).toBeLessThan(1.1);
  });
});

describe("the real frame tree", () => {
  const tree = realFrameTree(JERUSALEM);

  it("has the frames of ARCHITECTURE 4.1", () => {
    expect(tree.path("TOPO")).toEqual(["TOPO", "EARTH", "SOLAR", "GALAXY", "COSMOS"]);
  });

  it("places the Earth at its barycentric position", () => {
    const t = jd("2026-12-08T00:00:00Z");
    const p = tree.toFrame({ frame: "EARTH", x: 0, y: 0, z: 0 }, "SOLAR", t);
    expect(length(sub(p, bodyPosition("Earth", t)))).toBeLessThan(1e-12);
  });

  it("puts the Sun about 8.2 kiloparsecs from the galactic centre", () => {
    const p = tree.toFrame({ frame: "SOLAR", x: 0, y: 0, z: 0 }, "GALAXY", 2451545);
    expect(length(p)).toBeCloseTo(8200, -1);
  });

  it("the Moon seen from the ground through the frames matches horizontal()", () => {
    for (const iso of ["2026-12-08T03:00:00Z", "2026-12-20T18:00:00Z", "2027-03-01T22:00:00Z"]) {
      const t = jd(iso);
      for (const body of ["Moon", "Sun", "Jupiter"] as const) {
        const target =
          body === "Moon"
            ? { frame: "EARTH", ...moonGeocentric(t) }
            : { frame: "SOLAR", ...bodyPosition(body, t) };
        const v = tree.relative({ frame: "TOPO", x: 0, y: 0, z: 0 }, target, t, "TOPO");
        const alt = Math.asin(v.z / length(v)) / DEG;
        const az = ((Math.atan2(v.x, v.y) / DEG) + 360) % 360;
        const ref = horizontal(body, t, JERUSALEM, false);
        // Geometric J2000 positions vs. apparent of-date: aberration ≤ 20″, light time.
        expect(Math.abs(alt - ref.alt), `${body} ${iso} alt`).toBeLessThan(0.02);
        const daz = Math.abs(((az - ref.az + 540) % 360) - 180) * Math.cos(alt * DEG);
        expect(daz, `${body} ${iso} az`).toBeLessThan(0.02);
      }
    }
  });
});
