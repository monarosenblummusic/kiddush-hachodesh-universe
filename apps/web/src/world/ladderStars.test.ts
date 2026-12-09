/**
 * U3 item 9 (JOURNEYS 3.4): the scale ladder's star rungs. With the stars drawn from any point, Sun to Alpha
 * Centauri and the naked-eye stars' distance are lit; the Galaxy's centre waits for U4. A star rung flies out to
 * its scale about the Sun, past the 670 AU an Orbit otherwise stops at, and the scroll and the climb keep working
 * out there instead of snapping back.
 */
import { describe, expect, it } from "vitest";
import { MAX_DISTANCE_M, STAR_MAX_DISTANCE_M } from "./camera.ts";
import { orbitAt, settle, stepObserver, viewDistance } from "./observer.ts";
import { observerWorld as W } from "./world.ts";
import { BUILT, RUNGS, climb, flyToScale, ladderMarkers, litRungs, nearestRung } from "./ladder.ts";

const jd = 2461295.5;
const rung = (id: string) => RUNGS.find((r) => r.id === id)!;

describe("the star rungs (U3)", () => {
  it("U3 lights Alpha Centauri and the naked-eye stars; the Galaxy's centre stays dark", () => {
    expect(["U2", "U3"]).toContain(BUILT); // U3 once the owner decides flag U3-A5
    expect(litRungs("U3").map((r) => r.id)).toEqual(["person", "earth", "moon-orbit", "au", "neptune", "lightday", "acen", "eye"]);
  });
  it("the Alpha Centauri rung flies out to 4.09 × 10¹⁶ m about the Sun, and the bright bar reads 16.6", () => {
    const o = settle(flyToScale(orbitAt("Earth", { distanceMeters: 2e7, azimuth: 0.4, elevation: 0.2 }), rung("acen"), W, jd, 0, false), 1e12);
    expect(o.anchor).toMatchObject({ kind: "body", id: "Sun" });
    expect(o.controller.kind === "orbit" && o.controller.distanceMeters).toBeCloseTo(4.09e16, -13);
    expect(ladderMarkers(o, W, jd, 0).view).toBeCloseTo(16.6, 1);
    expect(nearestRung(ladderMarkers(o, W, jd, 0).view, "U3").id).toBe("acen");
  });
  it("the naked-eye rung reaches 1.01 × 10¹⁹ m, inside the farthest an Orbit may go", () => {
    const o = settle(flyToScale(orbitAt("Sun", { distanceMeters: 1e12, azimuth: 0, elevation: 0 }), rung("eye"), W, jd, 0, false), 1e12);
    expect(viewDistance(o, 0)).toBeCloseTo(1.01e19, -16);
    expect(STAR_MAX_DISTANCE_M).toBeGreaterThanOrEqual(1.01e19);
  });
  it("out among the stars a scroll moves by a step, not back to 670 AU; it stops at the farthest", () => {
    const o = orbitAt("Sun", { distanceMeters: 4.09e16, azimuth: 0, elevation: 0 });
    const out = stepObserver(o, { kind: "zoom", steps: 1 }, W);
    expect(out.controller.kind === "orbit" && out.controller.distanceMeters).toBeCloseTo(4.09e16 * 1.15, -13);
    const back = stepObserver(o, { kind: "zoom", steps: -1000 }, W);
    expect(back.controller.kind === "orbit" && back.controller.distanceMeters).toBe(MAX_DISTANCE_M);
    const far = stepObserver(o, { kind: "zoom", steps: 1000 }, W);
    expect(far.controller.kind === "orbit" && far.controller.distanceMeters).toBe(STAR_MAX_DISTANCE_M);
  });
  it("the climb carries on past 670 AU, up to the farthest, and back down", () => {
    const up = climb(orbitAt("Sun", { distanceMeters: MAX_DISTANCE_M, azimuth: 0, elevation: 0 }), 1, 1);
    expect(viewDistance(up, 0)).toBeCloseTo(MAX_DISTANCE_M * 10, -10);
    expect(viewDistance(climb(orbitAt("Sun", { distanceMeters: 1e19, azimuth: 0, elevation: 0 }), 1, 1), 0)).toBe(STAR_MAX_DISTANCE_M);
    expect(viewDistance(climb(orbitAt("Sun", { distanceMeters: 1e16, azimuth: 0, elevation: 0 }), -1, 1), 0)).toBeCloseTo(1e15, -9);
  });
});

describe("a link made out among the stars", () => {
  it("a version 2 link keeps its distance: 4.09 × 10¹⁶ m from the Sun reopens there; past the farthest it is refused; version 1 is read as before", async () => {
    const { DEFAULT_VIEW, parseView } = await import("../url.ts");
    expect(parseView("?v=2&focus=Sun&dist=4.09e16", DEFAULT_VIEW).distanceMeters).toBe(4.09e16);
    expect(parseView("?v=2&focus=Sun&dist=1e21", DEFAULT_VIEW).distanceMeters).toBe(DEFAULT_VIEW.distanceMeters);
    expect(parseView("?focus=Sun&dist=4.09e16", DEFAULT_VIEW).distanceMeters).toBe(DEFAULT_VIEW.distanceMeters);
  });
});

describe("the view a star-scale link opens", () => {
  it("an Orbit link 4.09 × 10¹⁶ m from the Sun opens there, not at 670 AU", async () => {
    const { DEFAULT_VIEW, parseView } = await import("../url.ts");
    const { observerFromView } = await import("./observer.ts");
    const o = observerFromView(parseView("?v=2&ctl=orbit&focus=Sun&dist=4.09e16", DEFAULT_VIEW), true);
    expect(o.controller.kind === "orbit" && o.controller.distanceMeters).toBe(4.09e16);
  });
});
