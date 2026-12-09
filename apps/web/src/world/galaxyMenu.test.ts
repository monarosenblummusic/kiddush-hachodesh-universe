/**
 * U4 step 6: a tapped galaxy offers Fly to and Card (JOURNEYS 4); Fly to stops 100 kpc short of it, on the side you
 * come from; the honesty list names the galaxy catalogues, and away from home the redshift places as a Model.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { decodeGalaxies } from "@khu/catalog";
import { PC_M, length, sub } from "@khu/frames";
import { menuFor, flyToGalaxy, GALAXY_STOP_M } from "./menu.ts";
import { observerPose, orbitAt } from "./observer.ts";
import { observerWorld } from "./world.ts";
import { honestyItems } from "./hud.ts";

const b = readFileSync(new URL("../../public/data/galaxies/galaxies.bin", import.meta.url));
const file = decodeGalaxies(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer);
const ids = (JSON.parse(readFileSync(new URL("../../public/data/galaxies/ids.json", import.meta.url), "utf8")) as { ids: string[] }).ids;
const jd = 2461395.4;

describe("the tap menu on a galaxy", () => {
  it("offers Fly to and Card", () => {
    expect(menuFor({ kind: "galaxy", index: 0 }, "explore", "orbit").map((a) => a.id)).toEqual(["flyTo", "card"]);
  });
  it("Fly to Andromeda ends 100 kpc from it, between it and the Sun", () => {
    const i = ids.indexOf("Andromeda");
    const end = flyToGalaxy(i, orbitAt("Earth", { distanceMeters: 3e7, azimuth: 0, elevation: 0 }), observerWorld, jd, 0, true, file);
    const eye = observerWorld.tree.toFrame(observerPose(end, observerWorld, jd, 1e12).position, "LOCAL", jd);
    const g = { x: file.pos[i * 3]! * 1e6, y: file.pos[i * 3 + 1]! * 1e6, z: file.pos[i * 3 + 2]! * 1e6 };
    expect(GALAXY_STOP_M / PC_M).toBe(1e5);
    expect(length(sub(eye, g))).toBeCloseTo(1e5, -2);
    // Nearer the Sun than Andromeda is: the stop is on the near side.
    expect(length(eye)).toBeLessThan(length(g) - 9e4);
  });
  it("with no galaxy file yet, Fly to stays put", () => {
    const here = orbitAt("Earth", { distanceMeters: 3e7, azimuth: 0, elevation: 0 });
    expect(flyToGalaxy(0, here, observerWorld, jd, 0, true, null)).toBe(here);
  });
});

describe("the honesty list with galaxies drawn", () => {
  const s = { eye: { frame: "TOPO", x: 0, y: 0, z: 0 }, look: { x: 1, y: 0, z: 0 }, up: null, fovDeg: 60, width: 800, height: 600, jd, factors: { planetFactor: 1, sunFactor: 1, earthMoonWeight: 0 }, standingOnEarth: false, anchorDistanceM: 0 };
  it("from home: the catalogues, Real data", () => {
    const items = honestyItems({ ...s, galaxies: "real" } as never, "real");
    expect(items).toContainEqual({ id: "galaxies", tag: "real", why: "galaxyCatalogues" });
    expect(items.some((i) => i.why === "redshiftPlaces")).toBe(false);
  });
  it("away from home: the redshift places are a Model", () => {
    const items = honestyItems({ ...s, galaxies: "placesModel" } as never, "real");
    expect(items).toContainEqual({ id: "galaxies", tag: "model", why: "redshiftPlaces" });
  });
});
