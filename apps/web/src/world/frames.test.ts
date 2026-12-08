/** ARCHITECTURE 4.7: the frame manager's policy. */
import { describe, expect, it } from "vitest";
import { JERUSALEM, realFrameTree } from "@khu/ephemeris";
import { FrameManager, MAX_RUNTIME_FRAMES, UNHELD_TTL_MS, siteFrameId } from "./frames.ts";

describe("the frame manager (ARCHITECTURE 4.7)", () => {
  it("names sites stably, and Jerusalem is TOPO", () => {
    expect(siteFrameId("Earth", JERUSALEM.lat, JERUSALEM.lon)).toBe("TOPO");
    expect(siteFrameId("Earth", 51.4779, -0.0015)).toBe("SITE:Earth:51.4779,-0.0015");
    expect(siteFrameId("Earth", 10, 20)).toBe("SITE:Earth:10,20");
    expect(siteFrameId("Mars", 18.44, 77.45)).toBe("SITE:Mars:18.44,77.45");
  });

  it("attaches a site frame on demand under EARTH and holds it", () => {
    const tree = realFrameTree(JERUSALEM);
    const m = new FrameManager(tree);
    const { id, release } = m.site("Earth", 10, 20, 0);
    expect(id).toBe("SITE:Earth:10,20");
    expect(tree.path(id)[1]).toBe("EARTH");
    expect(tree.isHeld(id)).toBe(true);
    release();
    expect(tree.isHeld(id)).toBe(false);
  });

  it("asking for the same site twice gives the same frame", () => {
    const tree = realFrameTree(JERUSALEM);
    const m = new FrameManager(tree);
    const a = m.site("Earth", 10, 20, 0);
    const b = m.site("Earth", 10, 20, 0);
    expect(a.id).toBe(b.id);
    a.release();
    expect(tree.isHeld(a.id)).toBe(true);
    b.release();
  });

  it("Jerusalem needs no new frame", () => {
    const tree = realFrameTree(JERUSALEM);
    const v = tree.version;
    const r = new FrameManager(tree).site("Earth", JERUSALEM.lat, JERUSALEM.lon, 0);
    expect(r.id).toBe("TOPO");
    expect(tree.version).toBe(v);
  });

  it("detaches an unheld run-time frame after 10 seconds, not before", () => {
    expect(UNHELD_TTL_MS).toBe(10_000);
    const tree = realFrameTree(JERUSALEM);
    const m = new FrameManager(tree);
    m.site("Earth", 10, 20, 0).release();
    m.sweep(5_000);
    expect(tree.has("SITE:Earth:10,20")).toBe(true);
    m.sweep(10_001);
    expect(tree.has("SITE:Earth:10,20")).toBe(false);
  });

  it("never detaches a held frame", () => {
    const tree = realFrameTree(JERUSALEM);
    const m = new FrameManager(tree);
    m.site("Earth", 10, 20, 0);
    m.sweep(1e9);
    expect(tree.has("SITE:Earth:10,20")).toBe(true);
  });

  it("keeps at most 64 run-time frames", () => {
    expect(MAX_RUNTIME_FRAMES).toBe(64);
    const tree = realFrameTree(JERUSALEM);
    const m = new FrameManager(tree);
    for (let i = 0; i < 64; i++) m.site("Earth", i, 0, 0);
    expect(() => m.site("Earth", 70, 0, 0)).toThrow();
    // An unheld one can be swept to make room.
    const tree2 = realFrameTree(JERUSALEM);
    const m2 = new FrameManager(tree2);
    for (let i = 0; i < 64; i++) m2.site("Earth", i, 0, 0).release();
    expect(m2.site("Earth", 70, 0, 20_000).id).toBe("SITE:Earth:70,0");
  });
});
