import { describe, expect, it } from "vitest";
import { JOURNEYS } from "@khu/content/journeys";
import { BEAM_CUE, BEAM_PACES, beamAt, beamDepartJd, beamMarks } from "./beam.ts";
import { resolveTime } from "./cues.ts";
import { sunset, JERUSALEM } from "@khu/ephemeris";
import { jdOfIso } from "./checks.ts";

const j1 = JOURNEYS.find((j) => j.lesson.id === "j1-beam")!.lesson;

describe("Journey 1's beam (U2-AUDIT O1, flag P4b-A1)", () => {
  it("leaves the Sun 8.32 minutes before sunset on 4 October 2021, and the ride's time cue is that moment, running", () => {
    const ride = j1.steps.find((s) => s.id === "ride")!;
    expect(ride.time).toMatchObject({ ...BEAM_CUE, rate: BEAM_PACES.real, playing: true });
    expect(resolveTime(ride.time!, 0).jd).toBeCloseTo(beamDepartJd(), 9);
    expect((sunset(jdOfIso("2021-10-04"), JERUSALEM)! - beamDepartJd()) * 1440).toBeCloseTo(8.32, 6);
  });
  it("crosses Mercury's road at 3.07 minutes, Venus's at 6.06 and lands at 8.32, as the Journey's checks say", () => {
    expect(beamMarks().map((m) => m.minutes.toFixed(2))).toEqual(["3.07", "6.06", "8.32"]);
  });
  it("moves at the speed of light, and stops at the Earth", () => {
    const d = beamDepartJd();
    expect(beamAt(d).km).toBe(0);
    // A Julian Date carries about 40 microseconds: about 10 km of light.
    expect(Math.abs(beamAt(d + 1 / 1440).km - 299_792.458 * 60)).toBeLessThan(20);
    expect(beamAt(d + 4 / 1440).landed).toBe(false);
    const end = beamAt(d + 20 / 1440);
    expect(end.landed).toBe(true);
    expect(end.km / 1.495978707e8).toBeCloseTo(beamMarks()[2]!.minutes * 60 * 299_792.458 / 1.495978707e8, 9);
    expect(beamAt(d - 1).minutes).toBe(0);
  });
  it("lets the learner choose real time or sixty times faster", () => {
    expect(BEAM_PACES.real * 86400).toBe(1);
    expect(BEAM_PACES.fast * 86400).toBe(60);
  });
  it("shows the beam and the stopwatch through beats 2 to 4, and hides them for the race", () => {
    const ids = j1.steps.map((s) => s.id);
    expect(j1.steps[ids.indexOf("ride")]!.show).toEqual(expect.arrayContaining(["light-beam", "beam-stopwatch"]));
    expect(j1.steps[ids.indexOf("race")]!.hide).toEqual(expect.arrayContaining(["light-beam", "beam-stopwatch"]));
  });
});
