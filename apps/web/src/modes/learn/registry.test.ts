/** Every name a lesson may use has its code: each overlay a drawing, each action a handler (ARCHITECTURE 6.3). */
import { describe, expect, it } from "vitest";
import { ACTION_IDS, GOAL_IDS, OVERLAY_IDS, PANEL_OVERLAYS, SKY_OVERLAYS } from "./registry.ts";
import { PANELS } from "../../overlays/panels.tsx";
import { OverlayLayer } from "../../render/layers/OverlayLayer.ts";
import { ACTIONS } from "./runtime.ts";
import { goalTarget } from "./cues.ts";
import { OVERLAY_TAGS } from "../../world/hud.ts";

describe("the registry", () => {
  it("overlay ids are unique and every one has a drawing", () => {
    expect(new Set(OVERLAY_IDS).size).toBe(OVERLAY_IDS.length);
    expect(Object.keys(PANELS).sort()).toEqual([...PANEL_OVERLAYS].sort());
    expect(Object.keys(new OverlayLayer().items).sort()).toEqual([...SKY_OVERLAYS].sort());
  });

  it("every action has a handler, every goal a target", () => {
    expect(Object.keys(ACTIONS).sort()).toEqual([...ACTION_IDS].sort());
    for (const g of GOAL_IDS) expect(Number.isFinite(goalTarget(g, 2461900))).toBe(true);
  });

  it("an overlay that is not real data says so in the honesty tag", () => {
    expect(OVERLAY_TAGS["molad-marker"]?.tag).toBe("model");
    expect(OVERLAY_TAGS["orbit-oval"]?.tag).toBe("illustration");
    for (const id of Object.keys(OVERLAY_TAGS)) expect(OVERLAY_IDS as readonly string[]).toContain(id);
  });
});

describe("inFront", () => {
  it("cuts a line where it passes behind the eye, so it is drawn (not lost) when one end is behind", async () => {
    const { inFront } = await import("../../render/layers/OverlayLayer.ts");
    const { vec3 } = await import("@khu/frames");
    const f = vec3(0, 0, 1);
    expect(inFront(vec3(0, 0, 10), vec3(5, 0, 20), f)).toEqual([vec3(0, 0, 10), vec3(5, 0, 20)]);
    const [a, b] = inFront(vec3(0, 0, 10), vec3(10, 0, -10), f, 1)!;
    expect(a).toEqual(vec3(0, 0, 10));
    expect(b.z).toBeCloseTo(1, 12);
    expect(b.x).toBeCloseTo(4.5, 12);
    expect(inFront(vec3(0, 0, -1), vec3(1, 0, -2), f)).toBeNull();
  });
});
