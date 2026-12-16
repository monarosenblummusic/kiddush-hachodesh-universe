/** U6 step 2: the Next event buttons go through the clock gate; the Calculator's lock refuses them (ARCHITECTURE 3.1). */
import { afterEach, describe, expect, it } from "vitest";
import { JERUSALEM, sunset } from "@khu/ephemeris";
import { lockClock, unlockClock, writeClock } from "./clock.ts";
import { EVENT_KINDS, SAME_EVENT_DAYS, nextEvent } from "./playCalendar.ts";
import { goToNext } from "./nextEvent.ts";
import { world } from "./world.ts";

afterEach(() => unlockClock("calculator"));

describe("goToNext", () => {
  it("runs the clock to each kind of event and stops play", () => {
    for (const kind of EVENT_KINDS) {
      writeClock({ jd: 2461406.5, playing: true }, "panel");
      const want = nextEvent(kind, 2461406.5)!;
      const got = goToNext(kind);
      expect(got?.jd).toBe(want.jd);
      expect(world.clock.jd).toBe(want.jd);
      expect(world.clock.playing).toBe(false);
    }
  });

  it("pressed twice, goes on to the event after", () => {
    writeClock({ jd: 2461406.5, playing: false }, "panel");
    const a = goToNext("sunset")!;
    const b = goToNext("sunset")!;
    expect(b.jd - a.jd).toBeGreaterThan(0.99);
    expect(b.jd - a.jd).toBeLessThan(1.01);
    expect(b.jd).toBe(sunset(a.jd + SAME_EVENT_DAYS, JERUSALEM)!);
  });

  it("is refused under the Calculator's lock, and 1,000 presses leave the pinned jd bit-identical", () => {
    const pinned = 2451545.0 + 0.123456789;
    lockClock("calculator", pinned);
    let s = 777;
    for (let k = 0; k < 1000; k++) {
      s = (s * 1664525 + 1013904223) >>> 0;
      const kind = EVENT_KINDS[s % EVENT_KINDS.length]!;
      expect(goToNext(kind, (["panel", "lesson", "journey", "url"] as const)[k % 4])).toBe(null);
    }
    expect(Object.is(world.clock.jd, pinned)).toBe(true);
    expect(world.clock.playing).toBe(false);
  });
});
