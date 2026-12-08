/** ARCHITECTURE 4.1: the real spine gains LOCAL, a child of SOLAR in parsecs, and nothing else changes. */
import { describe, expect, it } from "vitest";
import { AU_M, PC_M } from "@khu/frames";
import { JERUSALEM, realFrameTree } from "./index.ts";

describe("the real spine (ARCHITECTURE 4.1)", () => {
  const tree = realFrameTree(JERUSALEM);
  it("has LOCAL under SOLAR, in parsecs, at the Solar System barycentre", () => {
    expect(tree.path("LOCAL")).toEqual(["LOCAL", "SOLAR", "GALAXY", "COSMOS"]);
    expect(tree.get("LOCAL").unitMeters).toBe(PC_M);
    const o = tree.toFrame({ frame: "LOCAL", x: 0, y: 0, z: 0 }, "SOLAR", 2461383.5);
    expect([o.x, o.y, o.z]).toEqual([0, 0, 0]);
    const x = tree.toFrame({ frame: "LOCAL", x: 1, y: 0, z: 0 }, "SOLAR", 2461383.5);
    expect(x.x).toBe(PC_M / AU_M);
  });
  it("keeps every path of version 1", () => {
    expect(tree.path("TOPO")).toEqual(["TOPO", "EARTH", "SOLAR", "GALAXY", "COSMOS"]);
    expect(tree.path("EARTH")).toEqual(["EARTH", "SOLAR", "GALAXY", "COSMOS"]);
  });
  it("is the spine: LOCAL cannot be detached", () => {
    expect(() => tree.detach("LOCAL")).toThrow();
  });
});
