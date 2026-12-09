/**
 * The ground view's honesty (ARCHITECTURE 4.5, 5.6, 6.6): standing in Jerusalem the sky is the gradient
 * (Illustration) and the Moon is drawn 3× (Illustration); stars are Real data. And refraction in ecliptic axes.
 */
import { describe, expect, it } from "vitest";
import { JERUSALEM, crescent, topoRotation } from "@khu/ephemeris";
import { normalize, quatConjugate, quatRotate, vec3 } from "@khu/frames";
import { jdFromCivil } from "@khu/time";
import { honestyItems, honestyTag } from "./hud.ts";
import { observerPose, standAt } from "./observer.ts";
import { observerWorld as W, positionsAt, tree } from "./world.ts";
import { liftEcliptic, liftEnu } from "./sky.ts";
import type { Shown } from "./pick.ts";

const prologue = crescent(jdFromCivil({ year: 2028, month: 4, day: 25, hour: 6 }), JERUSALEM);
const jd = prologue.sunset + 10 / 1440;

function standingFrame(over: Partial<Shown> = {}): Shown {
  const o = standAt("Earth", JERUSALEM.lat, JERUSALEM.lon, { lookAzDeg: prologue.moonAzDeg, lookAltDeg: prologue.moonAltDeg });
  const pose = observerPose(o, W, jd, 0);
  return {
    eye: pose.position,
    look: pose.forward,
    up: pose.up,
    fovDeg: 45,
    width: 1000,
    height: 800,
    jd,
    factors: { planetFactor: 1, sunFactor: 1, earthMoonWeight: 1 },
    standingOnEarth: true,
    anchorDistanceM: 0,
    moonGround: 3,
    skyGradient: true,
    starsShown: true,
    ...over,
  };
}

describe("the ground view's honesty tag (ARCHITECTURE 6.6)", () => {
  it("the gradient sky and the Moon ×3 make it an Illustration, and the list says why", () => {
    const items = honestyItems(standingFrame(), "real");
    expect(items).toContainEqual({ id: "Moon", tag: "illustration", why: "moonGround" });
    expect(items).toContainEqual({ id: "sky", tag: "illustration", why: "gradient" });
    expect(items).toContainEqual({ id: "stars", tag: "real", why: "catalogue" });
    expect(honestyTag(items).tag).toBe("illustration");
  });

  it("in the telescope the Moon is true size and Real data; the sky is still the gradient", () => {
    const items = honestyItems(standingFrame({ moonGround: 1, fovDeg: 5 }), "real");
    expect(items).toContainEqual({ id: "Moon", tag: "real", why: "ephemeris" });
    expect(items.find((i) => i.id === "sky")?.tag).toBe("illustration");
  });

  it("in space there is no sky item and no stars item when none are shown", () => {
    const items = honestyItems(standingFrame({ standingOnEarth: false, skyGradient: false, starsShown: false, moonGround: 1 }), "real");
    expect(items.find((i) => i.id === "sky")).toBeUndefined();
    expect(items.find((i) => i.id === "stars")).toBeUndefined();
  });
});

describe("the Earth's air by scattering (ARCHITECTURE 5.6; STATUS step 12)", () => {
  it("on the tiers that draw it, the ground sky is a Model, and the gradient item is gone", () => {
    const items = honestyItems(standingFrame({ skyGradient: false, skyScattering: true, moonGround: 1, fovDeg: 5 }), "real");
    expect(items).toContainEqual({ id: "sky", tag: "model", why: "scattering" });
    expect(items.find((i) => i.why === "gradient")).toBeUndefined();
    expect(honestyTag(items).tag).toBe("model");
  });
  it("from space the Earth's air is a Model item while its shell is drawn", () => {
    const items = honestyItems(standingFrame({ standingOnEarth: false, skyGradient: false, starsShown: false, moonGround: 1, earthAir: true }), "real");
    expect(items).toContainEqual({ id: "Earth", tag: "model", why: "scattering" });
    const none = honestyItems(standingFrame({ standingOnEarth: false, skyGradient: false, starsShown: false, moonGround: 1 }), "real");
    expect(none.find((i) => i.why === "scattering")).toBeUndefined();
  });
});

describe("refraction for vectors in ecliptic axes", () => {
  it("is the east-north-up lift, carried there and back", () => {
    const q = topoRotation(jd, JERUSALEM);
    const moonRel = tree.relative({ frame: "TOPO", x: 0, y: 0, z: 0 }, positionsAt(jd).bodies.get("Moon")!, jd, "EARTH");
    const viaEnu = quatRotate(q, liftEnu(quatRotate(quatConjugate(q), moonRel)));
    const got = liftEcliptic(moonRel, q);
    expect(got.x).toBeCloseTo(viaEnu.x, 6);
    expect(got.y).toBeCloseTo(viaEnu.y, 6);
    expect(got.z).toBeCloseTo(viaEnu.z, 6);
    // It lifts: the Moon ends higher above the horizon.
    const up = quatRotate(q, vec3(0, 0, 1));
    const h = (v: typeof got) => normalize(v).x * up.x + normalize(v).y * up.y + normalize(v).z * up.z;
    expect(h(got)).toBeGreaterThan(h(moonRel));
  });
});
