/**
 * The body table of ARCHITECTURE 7.3 (version 2) and U2 item 2: the moons of SPEC-SKY section 10 with their
 * accuracy flags, dwarf planets, small bodies and Voyager 1's path; `position()`, `bodyFrameId()`, `frameFor()`
 * and `bodyTag()`.
 *
 * The outside values below were read from JPL Horizons (vectors from the Solar System barycentre, J2000 ecliptic,
 * AU) on 8 December 2026 at instants that are not rows of the stored tables.
 */
import { describe, expect, it } from "vitest";
import { FrameTree, length, sub, vec3, AU_M, quatIdentity, type Vec3 } from "@khu/frames";
import { moonPositionKm, MOONS, angleBetween, lightTimeDays } from "@khu/sky";
import skyVectors from "../../../docs/reference/sky-vectors.json";
import {
  BODY_IDS,
  BODY_TABLE,
  KM_PER_AU,
  bodyFrameId,
  bodyPosition,
  bodyTag,
  frameFor,
  position,
  realFrameTree,
  JERUSALEM,
  type BodyId,
} from "./index.ts";

const MOONS_OF_SPEC = Object.keys(MOONS);

describe("BODY_TABLE", () => {
  it("holds the Sun, the eight planets, the Moon, the 26 other moons of SPEC-SKY 10, Pluto, Ceres, Vesta, Halley and Voyager 1", () => {
    for (const id of ["Sun", "Mercury", "Venus", "Earth", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune", ...MOONS_OF_SPEC, "Pluto", "Ceres", "Vesta", "Halley", "Voyager1"]) {
      expect(BODY_IDS, id).toContain(id);
    }
    expect(BODY_IDS.length).toBe(1 + 8 + 27 + 1 + 3 + 1);
  });

  it("every row has a kind, a parent, a radius and a source", () => {
    for (const id of BODY_IDS) {
      const row = BODY_TABLE[id];
      expect(row.radiusKm, id).toBeGreaterThan(0);
      expect(row.source.length, id).toBeGreaterThan(10);
      if (row.parent !== null) expect(BODY_IDS).toContain(row.parent);
    }
    expect(BODY_TABLE.Sun.kind).toBe("star");
    expect(BODY_TABLE.Mars.kind).toBe("planet");
    expect(BODY_TABLE.Pluto.kind).toBe("dwarf");
    expect(BODY_TABLE.Ceres.kind).toBe("dwarf");
    expect(BODY_TABLE.Halley.kind).toBe("small");
    expect(BODY_TABLE.Voyager1.kind).toBe("spacecraft");
    expect(BODY_TABLE.Titan.kind).toBe("moon");
    expect(BODY_TABLE.Titan.parent).toBe("Saturn");
    expect(BODY_TABLE.Moon.parent).toBe("Earth");
    expect(BODY_TABLE.Charon.parent).toBe("Pluto");
  });

  it("moon radii are JPL's mean radii and albedos the NSSDC fact sheets' (read 8 December 2026)", () => {
    expect(BODY_TABLE.Titan.radiusKm).toBe(2574.76);
    expect(BODY_TABLE.Phobos.radiusKm).toBe(11.08);
    expect(BODY_TABLE.Charon.radiusKm).toBe(606.0);
    expect(BODY_TABLE.Europa.albedo).toBe(0.68);
    expect(BODY_TABLE.Enceladus.albedo).toBe(1.0);
    expect(BODY_TABLE.Phobos.albedo).toBe(0.07);
    expect(BODY_TABLE.Charon.albedo).toBe(0.42);
    // Iapetus has two faces, 0.05 and 0.5: no single albedo, so its brightness cannot be better than Illustration.
    expect(BODY_TABLE.Iapetus.albedo).toBeNull();
    for (const m of MOONS_OF_SPEC) if (m !== "Iapetus") expect(BODY_TABLE[m as BodyId].albedo, m).toBeGreaterThan(0);
  });

  it("the ten bodies of version 1 keep their radii", () => {
    expect(BODY_TABLE.Earth.radiusKm).toBe(6371.0);
    expect(BODY_TABLE.Sun.radiusKm).toBe(695700);
    expect(BODY_TABLE.Moon.radiusKm).toBe(1737.4);
  });
});

describe("position() and its frame", () => {
  const jd = 2461382.5; // 8 December 2026, 00:00

  it("planets are in SOLAR, as bodyPosition() gives them", () => {
    const p = position("Mars", jd);
    expect(p.frame).toBe("SOLAR");
    expect([p.x, p.y, p.z]).toEqual(Object.values(bodyPosition("Mars", jd)));
  });

  it("the Moon is in EARTH (km); other moons in their planet's BODY frame", () => {
    expect(position("Moon", jd).frame).toBe("EARTH");
    expect(position("Titan", jd).frame).toBe("BODY:Saturn");
    expect(position("Charon", jd).frame).toBe("BODY:Pluto");
    expect(bodyFrameId("Earth")).toBe("EARTH");
    expect(bodyFrameId("Saturn")).toBe("BODY:Saturn");
  });

  it("fitted moons come from sky.moonPositionKm (SPEC-SKY 10.5)", () => {
    const p = position("Titan", jd);
    const q = moonPositionKm("Titan", jd);
    expect([p.x, p.y, p.z]).toEqual([...q]);
  });

  it("Jupiter's four large moons come from astronomy-engine inside its range, and agree with Horizons (MOON-01 … 04)", () => {
    const moons = (skyVectors as unknown as { moons: { input: { moon: string; jd_tdb: number }; check: { published: number[] } }[] }).moons;
    for (const name of ["Io", "Europa", "Ganymede", "Callisto"]) {
      const v = moons.find((m) => m.input.moon === name);
      if (!v) continue;
      // The vectors are at an instant in TDB; the clock is UT. ΔT was 69.2 s in 2026 and is taken the same in 2030 (Io moves 0.16° in it).
      const p = position(name as BodyId, v.input.jd_tdb - 69.2 / 86400);
      const fit = moonPositionKm(name as "Io", v.input.jd_tdb);
      expect([p.x, p.y, p.z]).not.toEqual([...fit]);
      const got: [number, number, number] = [p.x, p.y, p.z];
      // The library places each within 0.05° of Horizons, seen from Jupiter.
      expect(angleBetween(got, v.check.published as unknown as [number, number, number]) * (180 / Math.PI), name).toBeLessThan(0.05);
    }
  });

  it("outside 1600–2200 Jupiter's large moons fall back to the fit", () => {
    const old = 2268923.5; // 1500
    const p = position("Io", old);
    expect([p.x, p.y, p.z]).toEqual([...moonPositionKm("Io", old)]);
  });

  it("frameFor() builds the BODY frame of a planet: origin at the planet, kilometres, J2000 axes", () => {
    const tree: FrameTree = realFrameTree(JERUSALEM);
    tree.attach(frameFor("Saturn"));
    const sat = tree.relative({ frame: "SOLAR", x: 0, y: 0, z: 0 }, { frame: "BODY:Saturn", x: 0, y: 0, z: 0 }, jd, "SOLAR");
    const want = bodyPosition("Saturn", jd);
    expect(length(sub(sat, want)) * AU_M).toBeLessThan(1);
    expect(frameFor("Saturn").unitMeters).toBe(1000);
    expect(frameFor("Saturn").rotationToParent(jd)).toEqual(quatIdentity());
    // A moon's BODY frame hangs under its planet's.
    expect(frameFor("Titan").parent).toBe("BODY:Saturn");
    expect(() => frameFor("Earth")).toThrow(); // EARTH is in the spine
  });

  it("Pluto comes from astronomy-engine; Charon circles it", () => {
    const p = position("Pluto", jd);
    expect(p.frame).toBe("SOLAR");
    expect(length(vec3(p.x, p.y, p.z))).toBeGreaterThan(30);
    const c = position("Charon", jd);
    expect(length(vec3(c.x, c.y, c.z))).toBeCloseTo(19596, -2);
  });
});

describe("small bodies: two-body orbits from JPL elements (Real data, approximate)", () => {
  const helio = (id: BodyId, jd: number): Vec3 => {
    const p = position(id, jd);
    return vec3(p.x, p.y, p.z);
  };
  const close = (got: Vec3, want: [number, number, number], tolAu: number, what: string) =>
    expect(length(sub(got, vec3(...want))), what).toBeLessThan(tolAu);

  // Measured on 8 December 2026 against Horizons: the bounds below are what two-body orbits give, the reason for
  // "approximate". Near the epoch the error is a few thousand km; decades away, planets' pulls add up.
  it("Ceres near its epoch is within 0.0005 AU of Horizons; 27 years away, within 0.1 AU", () => {
    close(helio("Ceres", 2461382.5), [-0.435789541403701, 2.577795286861552, 0.1619681709674838], 0.0005, "2026-12-08");
    close(helio("Ceres", 2451545.0), [-2.386464885077255, 0.7926900413975719, 0.4632118700964069], 0.1, "2000-01-01");
  });
  it("Vesta likewise", () => {
    close(helio("Vesta", 2461382.5), [2.084570604649396, 1.360824960238729, -0.2943924399593547], 0.0005, "2026-12-08");
    close(helio("Vesta", 2451545.0), [-1.36071761676876, -1.675932655357719, 0.2151081098783272], 0.1, "2000-01-01");
  });
  it("Halley at its 1986 perihelion, from 1968 elements, within 0.05 AU", () => {
    close(helio("Halley", 2446470.5), [0.3395683599704247, -0.4391987165740117, 0.1677549958071109], 0.05, "1986-02-09");
  });
});

describe("Voyager 1: a table from JPL Horizons", () => {
  const at = (jd: number): Vec3 => {
    const p = position("Voyager1", jd);
    expect(p.frame).toBe("SOLAR");
    return vec3(p.x, p.y, p.z);
  };
  const km = (a: Vec3, b: [number, number, number]) => length(sub(a, vec3(...b))) * KM_PER_AU;

  it("between rows the Hermite curve holds to Horizons: 100 km at Jupiter, 10 km in cruise", () => {
    expect(km(at(2443938.0625), [-3.216726906979019, 4.193899070175486, 0.05467763624251509])).toBeLessThan(100); // 1979-03-05 13:30, Jupiter
    expect(km(at(2447936.7), [-15.74202217866066, -30.05726893061582, 21.85719020545497])).toBeLessThan(10); // 1990-02-14, the Pale Blue Dot
    expect(km(at(2456164.5), [-26.00447012342982, -96.22483882081724, 69.65802472317696])).toBeLessThan(10); // 2012-08-25, the heliopause
  });

  it("LT-04: on 8 December 2026 it is seen 173.3765 AU from the Earth, 24.03 light-hours", () => {
    // LT-04's distance is Horizons' range: from the Earth now to Voyager when its light left, a day earlier.
    const jd = 2461382.5;
    const e = bodyPosition("Earth", jd);
    const { seen } = lightTimeDays((t) => {
      const p = position("Voyager1", t);
      return [p.x, p.y, p.z];
    }, [e.x, e.y, e.z], jd);
    expect(Math.abs(length(sub(vec3(...seen), e)) - 173.376539577151)).toBeLessThan(0.0005);
  });

  it("has no place before launch or after the table ends", () => {
    expect(() => position("Voyager1", 2443000)).toThrow();
    expect(() => position("Voyager1", 2470000)).toThrow();
  });
});

describe("bodyTag(): the honesty tag of a body (ARCHITECTURE 6.6)", () => {
  const y = (year: number) => 2451545 + (year - 2000) * 365.25;
  it("Sun, Moon, planets and Pluto: Real data in 1600–2200, approximate elsewhere", () => {
    expect(bodyTag("Mars", y(2026))).toEqual({ tag: "real", note: null });
    expect(bodyTag("Moon", y(1500)).tag).toBe("real-approx");
    expect(bodyTag("Pluto", y(2026)).tag).toBe("real");
  });
  it("fitted moons: Model in 1970–2050, with the note for the five poor ones; Illustration outside", () => {
    expect(bodyTag("Titan", y(2026))).toEqual({ tag: "model", note: null });
    expect(bodyTag("Mimas", y(2026))).toEqual({ tag: "model", note: "place-approximate" });
    expect(bodyTag("Titan", y(2100)).tag).toBe("illustration");
  });
  it("Jupiter's large moons from the library are Real data inside its range", () => {
    expect(bodyTag("Io", y(2026)).tag).toBe("real");
    expect(bodyTag("Io", y(2100)).tag).toBe("real");
  });
  it("small bodies are Real data, approximate; Voyager 1 Real data", () => {
    expect(bodyTag("Ceres", y(2026)).tag).toBe("real-approx");
    expect(bodyTag("Voyager1", y(2026)).tag).toBe("real");
  });
});
