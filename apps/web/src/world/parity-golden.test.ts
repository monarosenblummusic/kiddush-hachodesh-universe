/**
 * ARCHITECTURE 12.3 rule 7: "After removal, parity is tested against the golden file." The parity suite's
 * cases (parity.test.ts: ten bodies × three distances × three dates, the default angles and seven drags and
 * zooms; six flights with a drag in mid-flight) were answered by the old rig and saved to parity-golden.json
 * before the rig was removed (run with KHU_RECORD_PARITY=1 to record; never re-record to make a test pass).
 * The Observer must give exactly those answers, bit for bit.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PerspectiveCamera } from "three";
import { BODIES } from "@khu/ephemeris";
import { clampDistance } from "./camera.ts";
import { DEFAULT_DISTANCE, minDistance, observerWorld, world } from "./world.ts";
import { flyToBody, observerPose, orbitAt, settle, stepObserver, type Input } from "./observer.ts";
import { setAim } from "../render/aim.ts";

const FILE = new URL("./parity-golden.json", import.meta.url);
const DATES = [2451545.0, 2461383.5, 2151432.6];
const INPUTS: Input[] = [
  { kind: "drag", dx: 37, dy: -12 },
  { kind: "zoom", steps: 3 },
  { kind: "drag", dx: -250, dy: 400 },
  { kind: "zoom", steps: -7.25 },
  { kind: "drag", dx: 5, dy: -1e4 },
  { kind: "zoom", steps: 1.5 },
  { kind: "drag", dx: 1e4, dy: 3 },
];
const FLIGHTS: [string, string][] = [
  ["Earth", "Moon"],
  ["Moon", "Earth"],
  ["Earth", "Sun"],
  ["Sun", "Neptune"],
  ["Mars", "Jupiter"],
  ["Venus", "Mercury"],
];

export type ParityAnswer = { position: { frame: string; x: number; y: number; z: number }; q: number[]; rig: { focus: string; d: number; az: number; el: number } | null };
export type ParityGolden = { recordedFrom: string; views: { body: string; d: number; jd: number; steps: ParityAnswer[] }[]; flights: { from: string; to: string; end: ParityAnswer }[] };

const cam = new PerspectiveCamera();
export const quat = (look: Parameters<typeof setAim>[1], up: Parameters<typeof setAim>[2]) => {
  setAim(cam, look, up);
  return [cam.quaternion.x, cam.quaternion.y, cam.quaternion.z, cam.quaternion.w];
};

/** JSON has no −0: it is written as the string "-0" and read back as −0, so the comparison stays bit-exact. */
const encode = (_: string, v: unknown) => (Object.is(v, -0) ? "-0" : v);
const decode = (_: string, v: unknown) => (v === "-0" ? -0 : v);

export const distancesOf = (body: (typeof BODIES)[number]) => [minDistance(body), DEFAULT_DISTANCE[body], 1e12].map((d) => clampDistance(d, minDistance(body)));
export { BODIES, DATES, FLIGHTS, INPUTS };

function observerView(jd: number, nowMs: number): ParityAnswer {
  world.observer = settle(world.observer, nowMs);
  const pose = observerPose(world.observer, observerWorld, jd, nowMs);
  const c = world.observer.controller;
  const a = world.observer.anchor;
  return {
    position: { ...pose.position },
    q: quat(pose.aim, pose.up),
    rig: c.kind === "orbit" && a.kind === "body" ? { focus: a.id, d: c.distanceMeters, az: c.azimuth, el: c.elevation } : null,
  };
}

/** The suite's cases, answered by the Observer. */
function observerAnswers(): ParityGolden {
  const views: ParityGolden["views"] = [];
  for (const body of BODIES)
    for (const d of distancesOf(body))
      for (const jd of DATES) {
        world.observer = orbitAt(body, { distanceMeters: d, azimuth: -1.2, elevation: 0.35 });
        const steps = [observerView(jd, 0)];
        for (const i of INPUTS) {
          world.observer = stepObserver(world.observer, i, observerWorld);
          steps.push(observerView(jd, 0));
        }
        views.push({ body, d, jd, steps });
      }
  const flights: ParityGolden["flights"] = [];
  for (const [from, to] of FLIGHTS) {
    const jd = DATES[1]!;
    const d = DEFAULT_DISTANCE[from as keyof typeof DEFAULT_DISTANCE];
    world.observer = orbitAt(from, { distanceMeters: d, azimuth: -1.2, elevation: 0.35 });
    world.observer = flyToBody(world.observer, to as never, observerWorld, jd, 1000, false);
    observerView(jd, 2000);
    world.observer = stepObserver(world.observer, { kind: "drag", dx: 40, dy: 10 }, observerWorld);
    flights.push({ from, to, end: observerView(jd, 8000) });
  }
  return { recordedFrom: "", views, flights };
}

if (process.env.KHU_RECORD_PARITY === "1") {
  if (existsSync(FILE)) throw new Error("parity-golden.json exists; it is recorded once, from the old rig");
  const { rigAnswers } = await import("./parity.test.ts");
  writeFileSync(FILE, JSON.stringify(rigAnswers(), encode, 1) + "\n");
}

const golden = JSON.parse(readFileSync(FILE, "utf8"), decode) as ParityGolden;

describe("parity against the golden file (ARCHITECTURE 12.3 rule 7)", () => {
  it("was recorded from the old rig, and holds every case of the parity suite", () => {
    expect(golden.recordedFrom).toMatch(/old rig/);
    expect(golden.views).toHaveLength(BODIES.length * 3 * DATES.length);
    for (const v of golden.views) expect(v.steps).toHaveLength(INPUTS.length + 1);
    expect(golden.flights.map((f) => `${f.from}→${f.to}`)).toEqual(FLIGHTS.map(([a, b]) => `${a}→${b}`));
  });

  it("the Observer gives exactly the recorded answers: position, orientation and orbit state, bit-identical", () => {
    const got = observerAnswers();
    expect(got.views).toStrictEqual(golden.views);
    expect(got.flights).toStrictEqual(golden.flights);
  });
});
