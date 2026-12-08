/**
 * ARCHITECTURE 3.1: the clock gate. Only `writeClock`, `lockClock` and `unlockClock` change `world.clock`.
 * While the Calculator holds the lock, time is locked and place is free.
 */
import { afterEach, describe, expect, it } from "vitest";
import { RATES, advance, clampJd, clockLock, lockClock, setRate, unlockClock, writeClock, type Writer } from "./clock.ts";
import { observerWorld, world } from "./world.ts";
import { flyToBody, orbitAt, standAt, stepObserver } from "./observer.ts";
import { parseView, DEFAULT_VIEW, FOCI } from "../url.ts";

afterEach(() => unlockClock("calculator"));

describe("writeClock", () => {
  it("every writer may write while nobody holds the lock", () => {
    for (const by of ["loop", "panel", "url", "lesson", "journey", "observer", "calculator"] as Writer[]) {
      expect(writeClock({ jd: 2461000.5, playing: false }, by)).toBe(true);
      expect(world.clock.jd).toBe(2461000.5);
      expect(writeClock({ jd: 2461001.5 }, by)).toBe(true);
      expect(world.clock.jd).toBe(2461001.5);
    }
  });

  it("a patch changes only what it names", () => {
    writeClock({ jd: 2461000.5, rate: 1, playing: false }, "panel");
    writeClock({ playing: true }, "panel");
    expect(world.clock).toEqual({ jd: 2461000.5, rate: 1, playing: true });
  });
});

describe("lockClock (the Calculator)", () => {
  it("sets jd, stops play, and refuses every other writer, who changes nothing", () => {
    writeClock({ jd: 2461000.5, rate: 7, playing: true }, "panel");
    lockClock("calculator", 2460000.25);
    expect(clockLock()).toBe("calculator");
    expect(world.clock).toEqual({ jd: 2460000.25, rate: 7, playing: false });
    for (const by of ["loop", "panel", "url", "lesson", "journey", "observer"] as Writer[]) {
      expect(writeClock({ jd: 1, playing: true, rate: 2 }, by)).toBe(false);
      expect(world.clock).toEqual({ jd: 2460000.25, rate: 7, playing: false });
    }
  });

  it("the Calculator itself may move the pin while it holds the lock", () => {
    lockClock("calculator", 2460000.25);
    lockClock("calculator", 2460001.25);
    expect(world.clock.jd).toBe(2460001.25);
  });

  it("unlockClock lets the others write again", () => {
    lockClock("calculator", 2460000.25);
    unlockClock("calculator");
    expect(clockLock()).toBe(null);
    expect(writeClock({ jd: 2461000.5 }, "panel")).toBe(true);
    expect(world.clock.jd).toBe(2461000.5);
  });

  it("1,000 mixed actions leave jd bit-identical to the pinned value (ARCHITECTURE 3.1)", () => {
    let s = 12345;
    const r = () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 2 ** 32;
    };
    const pinned = 2451545.0 + 0.123456789;
    lockClock("calculator", pinned);
    world.observer = orbitAt("Earth", { distanceMeters: 1.6e9, azimuth: -1.2, elevation: 0.35 });
    const actions: (() => void)[] = [
      () => writeClock(advance({ ...world.clock, playing: true }, r()), "loop"),
      () => writeClock(advance(world.clock, 0.1), "loop"),
      () => writeClock({ playing: true }, "panel"),
      () => writeClock(setRate(world.clock, RATES[Math.floor(r() * RATES.length)]!.daysPerSecond), "panel"),
      () => writeClock({ jd: clampJd(2400000 + r() * 200000) }, "panel"),
      () => writeClock({ jd: parseView(`?jd=${2440000 + r() * 40000}`, DEFAULT_VIEW).jd }, "url"),
      () => writeClock({ jd: 2460000 + r(), playing: true }, "lesson"),
      () => writeClock({ jd: 2460000 + r(), rate: 36525 }, "journey"),
      () => writeClock({ jd: r() }, "observer"),
      () => (world.observer = flyToBody(world.observer, FOCI[Math.floor(r() * FOCI.length)]!, observerWorld, world.clock.jd, r() * 1e4, r() < 0.5)),
      () => (world.observer = { ...world.observer, lightTime: world.observer.lightTime === "now" ? "seen" : "now" }),
      () => (world.observer = stepObserver(world.observer, { kind: "drag", dx: r() * 100 - 50, dy: r() * 100 - 50 }, observerWorld)),
      () => (world.observer = r() < 0.5 ? standAt("Earth", 31.7781, 35.2354) : orbitAt("Moon", { distanceMeters: 1e8, azimuth: r(), elevation: 0 })),
    ];
    for (let k = 0; k < 1000; k++) actions[Math.floor(r() * actions.length)]!();
    expect(Object.is(world.clock.jd, pinned)).toBe(true);
    expect(world.clock.playing).toBe(false);
  });
});

describe("S5: the lock holds by construction (audit U1-AUDIT S5)", () => {
  it("bindClock runs once: a second call is refused and the lock stays", async () => {
    const { bindClock } = await import("./clock.ts");
    lockClock("calculator", 2461000.5);
    expect(() => bindClock(world)).toThrow();
    expect(() => bindClock({ clock: world.clock })).toThrow();
    expect(clockLock()).toBe("calculator");
    expect(writeClock({ jd: 1 }, "panel")).toBe(false);
    expect(world.clock.jd).toBe(2461000.5);
  });

  it("the clock object cannot be changed in place: not through an alias, not with Object.assign", () => {
    lockClock("calculator", 2461000.5);
    expect(Object.isFrozen(world.clock)).toBe(true);
    const c = world.clock as { jd: number; playing: boolean };
    expect(() => {
      c.jd = 1;
    }).toThrow(TypeError);
    expect(() => Object.assign(world.clock, { jd: 2, playing: true })).toThrow(TypeError);
    expect(world.clock.jd).toBe(2461000.5);
    expect(world.clock.playing).toBe(false);
    unlockClock("calculator");
    writeClock({ jd: 2461001.5 }, "panel");
    expect(Object.isFrozen(world.clock)).toBe(true);
  });
});
