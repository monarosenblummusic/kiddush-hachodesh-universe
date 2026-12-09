/**
 * ARCHITECTURE 3 and 6.2 step 9–10, flag M4 (12.4): one publisher with one rule. The interface store is
 * written at most 10 times a second, plus once when motion stops; with nothing changing, never.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { PUBLISH_INTERVAL_MS, Publisher, worldViewAt } from "./publisher.ts";
import { useWorldView, type WorldView } from "./stores.ts";
import { world } from "../world/world.ts";
import { writeClock } from "../world/clock.ts";
import { orbitAt } from "../world/observer.ts";
import { rotate, zoomBy } from "../render/controls.ts";

const view = (over: Partial<WorldView> = {}): WorldView => ({
  jd: 2461383.5,
  rate: 1 / 24,
  playing: false,
  focus: "Earth",
  distanceMeters: 1.6e9,
  quality: "real",
  enlargement: 1,
  link: null,
  ...over,
});

describe("Publisher", () => {
  it("writes nothing while nothing changes", () => {
    const writes: WorldView[] = [];
    const p = new Publisher((v) => writes.push(v), view());
    for (let k = 0; k < 600; k++) p.frame(k * 16, view(), false);
    expect(writes).toHaveLength(0);
    expect(p.pending).toBe(false);
  });

  it("writes at most once per 100 ms while things change", () => {
    const writes: number[] = [];
    const p = new Publisher(() => writes.push(0), view());
    for (let k = 0; k < 100; k++) p.frame(k, view({ distanceMeters: 1e9 + k }), true);
    expect(PUBLISH_INTERVAL_MS).toBe(100);
    expect(writes.length).toBe(1);
  });

  it("holds a change back as pending, and writes it once when motion stops", () => {
    const writes: WorldView[] = [];
    const p = new Publisher((v) => writes.push(v), view());
    p.frame(0, view({ distanceMeters: 1 }), true);
    p.frame(16, view({ distanceMeters: 2 }), true);
    expect(writes).toHaveLength(1);
    expect(p.pending).toBe(true);
    p.frame(32, view({ distanceMeters: 2 }), false);
    expect(writes).toHaveLength(2);
    expect(writes[1]!.distanceMeters).toBe(2);
    expect(p.pending).toBe(false);
    p.frame(48, view({ distanceMeters: 2 }), false);
    expect(writes).toHaveLength(2);
  });

  it("a held-back change is written at the next slot even if motion never reports stopping", () => {
    const writes: WorldView[] = [];
    const p = new Publisher((v) => writes.push(v), view());
    p.frame(0, view({ jd: 1 }), true);
    p.frame(50, view({ jd: 2 }), true);
    p.frame(100, view({ jd: 2 }), true);
    expect(writes.map((w) => w.jd)).toEqual([1, 2]);
  });
});

describe("M4: paused and dragging (ARCHITECTURE 12.4)", () => {
  beforeEach(() => {
    writeClock({ jd: 2461383.5, playing: false }, "panel");
    world.observer = orbitAt("Earth", { distanceMeters: 1.6e9, azimuth: -1.2, elevation: 0.35 });
  });

  it(`600 frames at 16 ms give at most 97 store writes`, () => {
    let writes = 0;
    const stop = useWorldView.subscribe(() => writes++);
    const p = new Publisher((v) => useWorldView.getState().publish(v), worldViewAt(0, 1));
    for (let k = 0; k < 600; k++) {
      // One finger drags and a second pinches: the view and the distance change every frame.
      rotate(3, -1);
      zoomBy(k % 2 === 0 ? 0.05 : -0.04);
      p.frame(k * 16, worldViewAt(k * 16, 1), true);
    }
    p.frame(600 * 16, worldViewAt(600 * 16, 1), false); // the finger lifts
    stop();
    expect(writes).toBeGreaterThan(0);
    expect(writes).toBeLessThanOrEqual(97);
    // The last write is the final state.
    expect(useWorldView.getState().distanceMeters).toBe(worldViewAt(600 * 16, 1).distanceMeters);
  });

  it(`with nothing changing, no store writes`, () => {
    let writes = 0;
    const stop = useWorldView.subscribe(() => writes++);
    const p = new Publisher((v) => useWorldView.getState().publish(v), worldViewAt(0, 1));
    for (let k = 0; k < 600; k++) p.frame(k * 16, worldViewAt(k * 16, 1), false);
    stop();
    expect(writes).toBe(0);
  });
});

describe("S3: after Fly here no body is the focus (audit U1-AUDIT)", () => {
  it("the Fly to bar shows nothing pressed, and the link names the point", async () => {
    const { atPoint } = await import("../world/observer.ts");
    world.observer = atPoint({ frame: "SOLAR", x: 1.1, y: 0.2, z: 0 }, 0.5, 0.1);
    const v = worldViewAt(0, 1);
    expect(v.focus).toBeNull();
    expect(v.link?.point).toEqual({ frame: "SOLAR", x: 1.1, y: 0.2, z: 0 });
    world.observer = orbitAt("Earth", { distanceMeters: 1.6e9, azimuth: -1.2, elevation: 0.35 });
    expect(worldViewAt(0, 1).focus).toBe("Earth");
  });
});

describe("U3 re-audit B3: resting beside a star (a Gaia id is a bigint)", () => {
  const beside = (id: bigint | number, d = 1.7e13): WorldView =>
    view({ hud: { where: { key: "hud.where.fromStar", star: { source: 2, id, key: "07", pos: [1, 2, 3], vel: [0, 0, 0], absMag: 10, bv: 1 }, distanceM: d } } } as unknown as Partial<WorldView>);
  it("comparing two views beside a star does not throw, and tells the same place from another", () => {
    const p = new Publisher(() => {}, beside(3864972938605115520n));
    expect(() => {
      for (let k = 0; k < 10; k++) p.frame(1000 + k * 16, beside(3864972938605115520n), false);
    }).not.toThrow();
    const writes: WorldView[] = [];
    const q = new Publisher((v) => writes.push(v), beside(3864972938605115520n));
    q.frame(1000, beside(3864972938605115521n), false);
    q.frame(2000, beside(3864972938605115521n), false);
    expect(writes).toHaveLength(1);
  });
});
