/**
 * U4 step 6: the galaxies from anywhere (ARCHITECTURE 9, 12.5 U4 item 2): their directions and brightness from the eye,
 * picking one, its card, and the empty stripe left empty and labelled.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { decodeGalaxies } from "@khu/catalog";
import { eclToGalactic, galacticToEcl } from "@khu/sky";
import { galaxySky, pickGalaxy, galaxyCard, notMappedPlaces, galaxiesShown, milkyWayAllowed, featureScale, MLY_PER_MPC, GALAXIES_FROM_PC } from "./galaxySky.ts";

const b = readFileSync(new URL("../../public/data/galaxies/galaxies.bin", import.meta.url));
const file = decodeGalaxies(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer);
const ids = (JSON.parse(readFileSync(new URL("../../public/data/galaxies/ids.json", import.meta.url), "utf8")) as { ids: string[] }).ids;
const at = (id: string) => ids.indexOf(id);
const home: [number, number, number] = [0, 0, 0];

describe("the galaxies seen from the eye", () => {
  it("from home each galaxy lies in its catalogue direction, and its brightness is its catalogue Ks", () => {
    const s = galaxySky(file, home);
    const i = at("PGC 41361");
    const p = [file.pos[i * 3]!, file.pos[i * 3 + 1]!, file.pos[i * 3 + 2]!];
    const d = Math.hypot(p[0]!, p[1]!, p[2]!);
    expect(s.dir[i * 3]).toBeCloseTo(p[0]! / d, 6);
    expect(s.kEye[i]).toBeCloseTo(file.kmag[i]!, 4);
  });
  it("from ten times nearer a galaxy is five magnitudes brighter", () => {
    const i = at("PGC 41361");
    const p: [number, number, number] = [file.pos[i * 3]! * 0.9, file.pos[i * 3 + 1]! * 0.9, file.pos[i * 3 + 2]! * 0.9];
    const s = galaxySky(file, p);
    expect(s.kEye[i]).toBeCloseTo(file.kmag[i]! - 5, 3);
  });
  it("a galaxy with no Ks is given one from a typical galaxy at its distance", () => {
    const s = galaxySky(file, home);
    let n = 0;
    for (let i = 0; i < file.count && n < 5; i++) if (Number.isNaN(file.kmag[i])) {
      expect(Number.isFinite(s.kEye[i])).toBe(true);
      n++;
    }
    expect(n).toBe(5);
  });
});

describe("picking and the card", () => {
  it("a tap on Andromeda's direction from home picks Andromeda; its card says 2.55 million light-years, from the Local Group table", () => {
    const s = galaxySky(file, home);
    const i = at("Andromeda");
    const ray: [number, number, number] = [s.dir[i * 3]!, s.dir[i * 3 + 1]!, s.dir[i * 3 + 2]!];
    expect(pickGalaxy(s, ray, 0.002)).toBe(i);
    const c = galaxyCard(file, i, home);
    expect(c.fromSunMly).toBeCloseTo(0.783 * MLY_PER_MPC, 3);
    expect(c.fromEyeMly).toBeCloseTo(c.fromSunMly, 9);
    expect(c.from).toBe("localGroup");
    expect(c.tag).toBe("real");
  });
  it("a galaxy placed by its redshift is a Model on its card; one measured by Cosmicflows-4 is Real data", () => {
    const r = file.source(at("PGC 41361"));
    expect(r).toBe("cf4");
    expect(galaxyCard(file, at("PGC 41361"), home).tag).toBe("real");
    let z = -1;
    for (let i = 0; i < file.count; i++) if (file.source(i) === "redshift") { z = i; break; }
    expect(galaxyCard(file, z, home).tag).toBe("model");
  });
  it("an empty tap picks nothing", () => {
    const s = galaxySky(file, home);
    // Straight at the galactic centre, through the stripe: no catalogued galaxy within 0.1°.
    const ray = galacticToEcl(0.5, 0.3);
    expect(pickGalaxy(s, [ray[0], ray[1], ray[2]], 0.0017)).toBeNull();
  });
});

describe("the empty stripe and when galaxies are drawn", () => {
  it("'Not mapped here' sits on the galactic equator as seen from home, on both sides of the sky", () => {
    const pl = notMappedPlaces();
    expect(pl.length).toBe(2);
    for (const p of pl) expect(Math.abs(eclToGalactic(p).b)).toBeLessThan(1e-9);
    expect(Math.abs(eclToGalactic(pl[0]!).l - eclToGalactic(pl[1]!).l)).toBeCloseTo(180, 6);
  });
  it(`galaxies are drawn past ${GALAXIES_FROM_PC} pc from the Sun, or nearer when a Journey asks for them`, () => {
    expect(galaxiesShown(GALAXIES_FROM_PC + 1, [])).toBe(true);
    expect(galaxiesShown(10, [])).toBe(false);
    expect(galaxiesShown(0, ["galaxies"])).toBe(true);
  });
});

describe("where the Milky Way's glow is drawn (U4-A4, Fable's view, audit S1)", () => {
  const at = (mode: "explore" | "learn" | "calculator", pastSun: boolean, standing: boolean, overlays: string[] = []) => milkyWayAllowed({ mode, pastSun, standing, overlays });
  it("in Explore wherever the stars are drawn: standing, in Orbit or Fly, near the Earth or far out", () => {
    expect(at("explore", false, true)).toBe(true);
    expect(at("explore", false, false)).toBe(true);
    expect(at("explore", true, false)).toBe(true);
  });
  it("never in the Calculator; in the lessons only past the Sun's reach or when a Journey asks; off when a Journey turns it off", () => {
    expect(at("calculator", false, true)).toBe(false);
    expect(at("calculator", true, false)).toBe(false);
    expect(at("learn", false, true)).toBe(false);
    expect(at("learn", false, false)).toBe(false);
    expect(at("learn", false, true, ["milky-way"])).toBe(true);
    expect(at("learn", true, false)).toBe(true);
    expect(at("learn", true, false, ["milky-way-off"])).toBe(false);
    expect(at("explore", true, false, ["milky-way-off"])).toBe(false);
  });
});

describe("the featured galaxies' size for the screen (U4 audit B2)", () => {
  it("full on a desktop, half on a phone, never under half", () => {
    expect(featureScale(1280, 800)).toBe(1);
    expect(featureScale(390, 844)).toBe(0.5);
    expect(featureScale(600, 1000)).toBe(0.75);
    expect(featureScale(200, 300)).toBe(0.5);
  });
});
