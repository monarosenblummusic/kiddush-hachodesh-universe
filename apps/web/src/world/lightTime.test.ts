/**
 * Light-time (ARCHITECTURE 3.3, JOURNEYS 4.4, U2 item 5): "as it is now" or "as you would see it". Each body is
 * drawn where it was when the light now reaching you left it; its echo marks where it is now. The switch changes
 * what is drawn, never the clock, and never a number the Calculator shows.
 */
import { afterEach, describe, expect, it } from "vitest";
import { length, sub, vec3, type Position } from "@khu/frames";
import { solarPosition } from "@khu/ephemeris";
import journeys from "../../../../docs/reference/journeys-numbers.json";
import skyVectors from "../../../../docs/reference/sky-vectors.json";
import { drawn, drawnPositionsAt, observerWorld, positionsAt, tree, world } from "./world.ts";
import { echoText, seenFrom, setLightTime } from "./lightTime.ts";
import { observerFromView, observerPose, orbitAt, standAt } from "./observer.ts";
import { parseView, type View } from "../url.ts";

const num = (id: string) => (journeys.numbers as { id: string; value: number | number[] }[]).find((n) => n.id === id)!.value as number;
const vec = (id: string) => {
  const all = JSON.stringify(skyVectors);
  const m = new RegExp(`\\{"id": ?"${id}"[^]*?"expected": ?([-\\d.e]+)`).exec(all);
  return Number(m![1]);
};
const J1 = 2459491.5; // 4 October 2021, 0h UT (Journey 1)
const EARTH_CENTRE: Position = { frame: "EARTH", x: 0, y: 0, z: 0 };
const MIN = 1 / 1440;

afterEach(() => {
  drawn.seenFrom = null;
});

describe("seenFrom: where each body was when its light left it", () => {
  it("the Moon is seen 1.2616 seconds late from the Earth (J1-Moon, LT-05)", () => {
    const s = seenFrom(EARTH_CENTRE, J1);
    expect(Math.abs(s.tauDays.get("Moon")! * 86400 - num("J1-Moon"))).toBeLessThan(0.01);
  });

  it("Jupiter 35.697 minutes, Neptune 241.008, the Sun 8.320 from the Earth (LT-02, LT-01, LT-03)", () => {
    const s = seenFrom(EARTH_CENTRE, J1);
    expect(Math.abs(s.tauDays.get("Jupiter")! / MIN - vec("LT-02"))).toBeLessThan(0.01);
    expect(Math.abs(s.tauDays.get("Neptune")! / MIN - vec("LT-01"))).toBeLessThan(0.01);
    expect(Math.abs(s.tauDays.get("Sun")! / MIN - vec("LT-03"))).toBeLessThan(0.01);
  });

  it("standing on Mars on 12 September 2026, the Earth is seen 14.9 minutes late (J3-mars-lighttime)", () => {
    const jd = 2461295.5;
    const o = standAt("Mars", 0, 0);
    const s = seenFrom(observerPose(o, observerWorld, jd, 0).position, jd);
    expect(Math.abs(s.tauDays.get("Earth")! / MIN - num("J3-mars-lighttime"))).toBeLessThan(0.1);
  });

  it("a body is drawn where it was τ ago: its seen place is its place at jd − τ", () => {
    const s = seenFrom(EARTH_CENTRE, J1);
    const tau = s.tauDays.get("Jupiter")!;
    const at = solarPosition("Jupiter", J1 - tau);
    const p = tree.toFrame(s.bodies.get("Jupiter")!, "SOLAR", J1);
    expect(length(sub(vec3(p.x, p.y, p.z), at))).toBeLessThan(1e-12);
    // and it is not where Jupiter is now: about 35.7 minutes of its motion away
    const now = tree.toFrame(positionsAt(J1).bodies.get("Jupiter")!, "SOLAR", J1);
    expect(length(sub(vec3(now.x, now.y, now.z), at))).toBeGreaterThan(1e-5);
  });

  it("the drawn positions are the true ones while the switch is on 'as it is now'", () => {
    expect(drawnPositionsAt(J1)).toBe(positionsAt(J1));
    drawn.seenFrom = EARTH_CENTRE;
    expect(drawnPositionsAt(J1).bodies.get("Jupiter")).toEqual(seenFrom(EARTH_CENTRE, J1).bodies.get("Jupiter"));
  });
});

describe("the switch (ARCHITECTURE 3.3)", () => {
  it("never changes the clock", () => {
    const jd = world.clock.jd;
    world.observer = setLightTime(world.observer, "seen");
    expect(world.observer.lightTime).toBe("seen");
    world.observer = setLightTime(world.observer, "now");
    expect(world.clock.jd).toBe(jd);
  });

  it("a link with lt=1 opens 'as you would see it', and the Calculator ignores it", () => {
    const D: View = { mode: "explore", jd: J1, focus: "Earth", distanceMeters: 1.6e9, lang: "en" };
    expect(observerFromView(parseView("?v=2&focus=Mars&lt=1", D), false).lightTime).toBe("seen");
    expect(observerFromView(parseView("?v=2&focus=Mars&lt=1&mode=calculator", D), false).lightTime).toBe("now");
  });

  it("switching keeps everything else about the observer", () => {
    const o = orbitAt("Saturn", { distanceMeters: 2e9, azimuth: 0.2, elevation: 0.1 });
    expect({ ...setLightTime(o, "seen"), lightTime: "now" }).toEqual(o);
  });
});

describe("the echo's label (JOURNEYS 4.4)", () => {
  it("gives the gap between seen and now as a time", () => {
    expect(echoText("Mars", 14.9 * 60, "en", (k, o) => (o ? `${k}|${JSON.stringify(o)}` : k))).toBe('echo.label|{"name":"body.Mars","gap":"14.9 min"}');
  });
});

describe("the echo's label under a body's own name", () => {
  it("gives only the gap", () => {
    expect(echoText("Moon", 1.2616, "en", (k, o) => (o ? `${k}|${JSON.stringify(o)}` : k), false)).toBe('echo.under|{"gap":"1.26 sec"}');
  });
});
