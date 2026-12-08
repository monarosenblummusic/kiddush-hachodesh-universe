import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { bvToTemperature, starColour, temperatureToXy } from "./starColour.ts";

type V = { id: string; fn: string; input: Record<string, number>; expected: unknown; tolerance: number };
const vectors = (JSON.parse(readFileSync(new URL("../../../../docs/reference/sky-vectors.json", import.meta.url), "utf8")) as { colour: V[] }).colour;

describe("star colour (SPEC-SKY 3.4), against sky-vectors.json", () => {
  it.each(vectors.filter((v) => v.fn === "bv_to_temperature").map((v) => [v.id, v] as const))("%s", (_id, v) => {
    expect(Math.abs(bvToTemperature(v.input.bv!) - (v.expected as number))).toBeLessThanOrEqual(v.tolerance);
  });
  it.each(vectors.filter((v) => v.fn === "temperature_to_xy").map((v) => [v.id, v] as const))("%s", (_id, v) => {
    const e = v.expected as { x: number; y: number };
    const got = temperatureToXy(v.input.t_kelvin!);
    expect(Math.abs(got.x - e.x)).toBeLessThanOrEqual(v.tolerance);
    expect(Math.abs(got.y - e.y)).toBeLessThanOrEqual(v.tolerance);
  });
  it.each(vectors.filter((v) => v.fn === "star_colour").map((v) => [v.id, v] as const))("%s", (_id, v) => {
    const e = v.expected as number[];
    const got = starColour(v.input.bv!);
    for (let i = 0; i < 3; i++) expect(Math.abs(got[i]! - e[i]!)).toBeLessThanOrEqual(v.tolerance);
  });
});
