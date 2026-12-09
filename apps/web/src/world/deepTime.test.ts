/**
 * Deep time (ARCHITECTURE 3.2): a second number, zero by default, with its own writer gate, forced to zero while the
 * Calculator holds the clock; it moves only the stars (and their precession), never the clock.
 */
import { afterEach, describe, expect, it } from "vitest";
import { lockClock, unlockClock } from "./clock.ts";
import { DEEP_MAX_YEARS, deepTag, deepYears, writeDeepYears } from "./deepTime.ts";
import { world } from "./world.ts";

afterEach(() => {
  unlockClock("calculator");
  writeDeepYears(0, "panel");
});

describe("deep time", () => {
  it("is zero by default and holds what a writer sets, within ±200,000 years (the precession's reach)", () => {
    expect(deepYears()).toBe(0);
    expect(writeDeepYears(100_000, "panel")).toBe(true);
    expect(deepYears()).toBe(100_000);
    writeDeepYears(5e6, "url");
    expect(deepYears()).toBe(DEEP_MAX_YEARS);
    expect(DEEP_MAX_YEARS).toBe(200_000);
    writeDeepYears(-5e6, "journey");
    expect(deepYears()).toBe(-DEEP_MAX_YEARS);
    writeDeepYears(Number.NaN, "url");
    expect(deepYears()).toBe(-DEEP_MAX_YEARS);
  });
  it("never moves the clock", () => {
    const jd = world.clock.jd;
    writeDeepYears(50_000, "panel");
    expect(world.clock.jd).toBe(jd);
  });
  it("is forced to zero while the Calculator holds the clock, refuses every other writer, and stays zero after", () => {
    writeDeepYears(30_000, "panel");
    lockClock("calculator", 2451545);
    expect(deepYears()).toBe(0);
    for (const w of ["panel", "url", "lesson", "journey", "observer", "loop"] as const) expect(writeDeepYears(1000, w)).toBe(false);
    expect(deepYears()).toBe(0);
    unlockClock("calculator");
    expect(deepYears()).toBe(0);
  });
  it("is tagged Model to ±100,000 years and Illustration beyond; none at zero", () => {
    expect(deepTag(0)).toBeNull();
    expect(deepTag(100_000)).toBe("model");
    expect(deepTag(-100_000)).toBe("model");
    expect(deepTag(100_001)).toBe("illustration");
  });
});

describe("the sky turned by precession over deep time (SPEC-SKY 7)", () => {
  it("is the identity at zero and moves a star to its declination on the equator of the deep date", async () => {
    const { deepTurn } = await import("./deepTime.ts");
    const { declinationOfDateDeg, matApply } = await import("@khu/sky");
    const I = deepTurn(2026, 2026);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) expect(I[i]![j]!).toBeCloseTo(i === j ? 1 : 0, 12);
    // Vega in the J2000 ecliptic (RA 18h36m56s, Dec +38°47′).
    const ra = (279.2347 * Math.PI) / 180, dec = (38.7837 * Math.PI) / 180, e = (23.4392911 * Math.PI) / 180;
    const q = [Math.cos(dec) * Math.cos(ra), Math.cos(dec) * Math.sin(ra), Math.sin(dec)];
    const vega: [number, number, number] = [q[0]!, q[1]! * Math.cos(e) + q[2]! * Math.sin(e), -q[1]! * Math.sin(e) + q[2]! * Math.cos(e)];
    const u = matApply(deepTurn(2026, 14000), vega);
    // Seen against today's equator, the turned Vega stands where the real Vega stands against the equator of 14000.
    expect(declinationOfDateDeg(u, 2026)).toBeCloseTo(declinationOfDateDeg(vega, 14000), 9);
    expect(declinationOfDateDeg(vega, 14000)).toBeGreaterThan(80); // Vega near the pole in about 12,000 years
  });
});

describe("the honesty tag under deep time", () => {
  it("adds deep time's tag, and lists no planet or moon (they are hidden while deep time is not zero)", async () => {
    const { honestyItems, honestyTag } = await import("./hud.ts");
    const { orbitAt, observerPose } = await import("./observer.ts");
    const { observerWorld: W } = await import("./world.ts");
    const jd = 2461395.4;
    const pose = observerPose(orbitAt("Earth", { distanceMeters: 3e7, azimuth: 0, elevation: 0 }), W, jd, 0);
    const base = { eye: pose.position, look: pose.aim, up: null, fovDeg: 45, width: 1280, height: 800, jd, factors: { planetFactor: 1, sunFactor: 1, earthMoonWeight: 1 }, standingOnEarth: false, anchorDistanceM: 3e7, starsShown: true, starTiles: true };
    expect(honestyItems(base, "real").some((i) => i.id === "Earth")).toBe(true);
    const deep = honestyItems({ ...base, deepYears: 50_000 }, "real");
    expect(deep.some((i) => i.id === "Earth" || i.id === "Moon")).toBe(false);
    expect(deep.find((i) => i.id === "deepTime")).toEqual({ id: "deepTime", tag: "model", why: "deepTime" });
    expect(honestyTag(honestyItems({ ...base, deepYears: 150_000 }, "real")).tag).toBe("illustration");
  });
});

describe("deep time in the link (ARCHITECTURE 6.5, `dy`)", () => {
  it("is published with the link while not zero, and read back from a link", async () => {
    const { worldViewAt } = await import("../state/publisher.ts");
    const { parseView, serializeView, DEFAULT_VIEW } = await import("../url.ts");
    expect(worldViewAt(0, 1).link?.dy).toBeUndefined();
    expect(worldViewAt(0, 1).deepYears).toBe(0);
    writeDeepYears(-12_000, "panel");
    const v = worldViewAt(0, 1);
    expect(v.link?.dy).toBe(-12_000);
    expect(v.deepYears).toBe(-12_000);
    const search = serializeView({ ...DEFAULT_VIEW, ...v.link! });
    expect(new URLSearchParams(search).get("dy")).toBe("-12000");
    expect(parseView(search, DEFAULT_VIEW).dy).toBe(-12_000);
  });
});
