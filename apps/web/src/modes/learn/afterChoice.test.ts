import { describe, expect, it } from "vitest";
import { JOURNEYS } from "@khu/content/journeys";
import { parseLesson } from "@khu/lessons";
import { contextAt, resolveTime, targetObserver } from "./cues.ts";
import { JOURNEY_CHECKS } from "./journeyChecks.ts";

// Phase 4b (P4b-A2, U2-AUDIT O1): Journey 3 goes on to Pluto inside beat 8, and counts Jupiter's laps in beat 5.
describe("a step that goes on somewhere once a choice is made", () => {
  const j3 = parseLesson(JOURNEYS.find((f) => f.lesson.id === "j3-grand-tour")!.lesson);

  it("Journey 3 keeps its 9 beats and reaches Pluto inside the Neptune beat", () => {
    expect(j3.steps).toHaveLength(9);
    const i = j3.steps.findIndex((s) => s.id === "neptune");
    expect(j3.steps[i]!.afterChoice?.observer).toMatchObject({ ctl: "stand", body: "Pluto", look: { body: "Charon" } });
  });

  for (const f of JOURNEYS) {
    const l = parseLesson(f.lesson);
    for (const [i, step] of l.steps.entries()) {
      const cue = step.afterChoice?.observer;
      if (!cue || cue.ctl !== "stand" || !cue.look || !("body" in cue.look)) continue;
      it(`${l.id} ${step.id}: the body faced after the choice is up, and stays where it is for a day (U2-AUDIT B3)`, () => {
        const jd = resolveTime(contextAt(l, i).time!, 0).jd!;
        const a = targetObserver(cue, jd).controller;
        const b = targetObserver(cue, jd + 1).controller;
        expect(a.kind).toBe("stand");
        if (a.kind !== "stand" || b.kind !== "stand") return;
        expect(a.lookAltDeg).toBeGreaterThan(30);
        // Charon never moves in Pluto's sky: a day later it is within a degree of where it was.
        expect(Math.abs(b.lookAltDeg - a.lookAltDeg)).toBeLessThan(1);
      });
    }
  }

  it("the lap counter: one lap of Ganymede holds four of Io and two of Europa", () => {
    const g = (JOURNEY_CHECKS["sky.jupiterLaps"]!(0) as unknown as { ganymedeD: number }).ganymedeD;
    expect(g).toBeCloseTo(7.1546, 3);
    for (const d of [g * 1.001, g * 1.01, 7.2]) expect(JOURNEY_CHECKS["sky.jupiterLaps"]!(d)).toMatchObject({ io: 4, europa: 2, ganymede: 1 });
    expect(JOURNEY_CHECKS["sky.jupiterLaps"]!(g * 0.99)).toMatchObject({ ganymede: 0 });
  });
});
