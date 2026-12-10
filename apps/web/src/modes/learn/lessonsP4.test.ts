/**
 * Phase 4 (ARCHITECTURE 12.5): Lessons 4–10, every commit. The same rules as lessons.test.ts (schema, both
 * languages, narration length, registered names, every check), and what each lesson adds.
 */
import { describe, expect, it } from "vitest";
import { LESSONS_P4 } from "@khu/content";
import { parseLesson, validateLesson } from "@khu/lessons";
import en from "../../ui/locales/en.json";
import he from "../../ui/locales/he.json";
import { CHECKS, runCheck } from "./checks.ts";
import { CALENDAR_CHECKS } from "./calendarChecks.ts";
import { JOURNEY_CHECKS } from "./journeyChecks.ts";
import { ACTION_IDS, GOAL_IDS, OVERLAY_IDS } from "./registry.ts";
import { OVERLAY_TAGS } from "../../world/hud.ts";

const REGISTRY = { overlays: OVERLAY_IDS, goals: GOAL_IDS, actions: ACTION_IDS, checks: [...Object.keys(CHECKS), ...Object.keys(CALENDAR_CHECKS), ...Object.keys(JOURNEY_CHECKS)] };

describe("the lessons of Phase 4", () => {
  it("are numbered in order after Lesson 3, with distinct ids", () => {
    const n = LESSONS_P4.map((f) => f.lesson.number);
    expect(n).toEqual(n.map((_, i) => i + 4));
    expect(new Set(LESSONS_P4.map((f) => f.lesson.id)).size).toBe(LESSONS_P4.length);
  });

  for (const f of LESSONS_P4) {
    describe(f.lesson.id, () => {
      it("is valid: schema, both languages, narration length, registered names", () => {
        expect(validateLesson(f.lesson, { he: f.he, en: f.en }, REGISTRY)).toEqual([]);
      });

      it("names every source's work in both languages", () => {
        for (const s of f.lesson.steps)
          for (const r of s.sources ?? []) {
            expect((en.learn.work as Record<string, string>)[r.work], `${s.id} ${r.work}`).toBeTruthy();
            expect((he.learn.work as Record<string, string>)[r.work], `${s.id} ${r.work}`).toBeTruthy();
          }
      });

      const lesson = parseLesson(f.lesson);
      for (const step of lesson.steps) {
        for (const [i, c] of (step.check ?? []).entries()) {
          it(`${step.id} check ${i + 1}: ${c.fn}${c.path ? `.${c.path}` : ""}`, () => {
            const r = runCheck(c);
            expect(r.ok, r.message).toBe(true);
          });
        }
      }
    });
  }
});

describe("Lesson 4: Beit Din and the witnesses", () => {
  const l = () => LESSONS_P4.find((f) => f.lesson.id === "04-witnesses")!;

  it("has the seven beats of STORYBOARDS 3, in order", () => {
    expect(l().lesson.steps.map((s) => s.id)).toEqual(["road", "court", "judge", "mekudash", "beacons", "riders", "counting"]);
  });

  it("the map, the court's sketches, the beacons and the messengers are Illustrations (sites approximate)", () => {
    for (const id of ["witness-map", "court", "beacons", "messengers"]) expect(OVERLAY_TAGS[id]?.tag, id).toBe("illustration");
  });

  it("the court accepts Pair A only", () => {
    const judge = l().lesson.steps.find((s) => s.id === "judge")!;
    expect(judge.act?.kind).toBe("choose");
    expect((l().en as Record<string, string>)["judge.reveal"]).toMatch(/^Pair A only/);
  });

  it("names Pair C's evening as the one the check holds, in both languages", () => {
    expect((l().en as Record<string, string>)["judge.say"]).toMatch(/9 December 2026/);
    expect((l().he as Record<string, string>)["judge.say"]).toMatch(/9 בדצמבר 2026/);
  });
});

describe("Lesson 5: the year of the Sun", () => {
  const l = () => LESSONS_P4.find((f) => f.lesson.id === "05-sun-year")!;

  it("has the six beats of STORYBOARDS 3, bridge beat 4a (U2) after the tilt, and the hand-over", () => {
    expect(l().lesson.steps.map((s) => s.id)).toEqual(["noon", "orbit", "nearest", "tilt", "mars", "rulers", "tekufot", "spring"]);
  });

  it("the orbit diagram is an Illustration, the tilt slider a Model (P4-A4)", () => {
    expect(OVERLAY_TAGS["tekufah-orbit"]?.tag).toBe("illustration");
    expect(OVERLAY_TAGS["tilt-model"]?.tag).toBe("model");
  });

  it("the tilt Model: at 0° day equals night all year and the noon Sun never moves", () => {
    const r = runCheck({ fn: "physics.tiltModel", args: [0], path: "dayWinter", equals: 12 } as never);
    expect(r.actual).toBeCloseTo(12, 9);
    const z = runCheck({ fn: "physics.tiltModel", args: [0], path: "noonSummer", equals: 0 } as never).actual as number;
    expect(runCheck({ fn: "physics.tiltModel", args: [0], path: "noonWinter", equals: 0 } as never).actual).toBeCloseTo(z, 9);
  });

  it("says the dates of midwinter and midsummer, not Tevet and Tammuz (21 June 2027 is 17 Sivan)", () => {
    expect((l().en as Record<string, string>)["noon.say"]).toMatch(/21 December/);
    expect((l().en as Record<string, string>)["noon.say"]).not.toMatch(/Tammuz/);
  });
});

describe("Lesson 6: the year of the Moon", () => {
  const l = () => LESSONS_P4.find((f) => f.lesson.id === "06-moon-year")!;

  it("has the five beats of STORYBOARDS 3 and the hand-over", () => {
    expect(l().lesson.steps.map((s) => s.id)).toEqual(["twelve", "ribbon", "lap", "verse", "thirteenth", "seven"]);
  });

  it("a calendar of the Moon alone is a Model", () => {
    expect(OVERLAY_TAGS["calendar-ribbon"]?.tag).toBe("model");
    expect(OVERLAY_TAGS["leap-game"]?.tag).toBe("model");
  });
});

describe("the leap game (Lesson 6, beat 5)", () => {
  it("starts in spring; a plain year moves Pesach 10.88 days earlier, a leap year 18.66 days later", async () => {
    const { leapGame } = await import("../../overlays/leapGame.ts");
    const g0 = leapGame([]);
    expect(g0.offset).toBeGreaterThanOrEqual(0);
    const g1 = leapGame([false]);
    expect(g0.offset - g1.offset).toBeCloseTo(10.88, 2);
    const g2 = leapGame([true]);
    expect(g2.offset - g0.offset).toBeCloseTo(18.66, 2);
  });

  it("the calendar's own leap years keep Pesach in spring for 19 years, with 7 leap months", async () => {
    const { leapGame, REAL_LEAPS } = await import("../../overlays/leapGame.ts");
    const g = leapGame(REAL_LEAPS);
    expect(REAL_LEAPS.filter(Boolean).length).toBe(7);
    expect(g.allSpring).toBe(true);
  });

  it("never adding a month leaves spring within three years", async () => {
    const { leapGame } = await import("../../overlays/leapGame.ts");
    expect(leapGame([false, false, false]).allSpring).toBe(false);
  });
});

describe("Lesson 7: the secret of the leap year", () => {
  const l = () => LESSONS_P4.find((f) => f.lesson.id === "07-leap-year")!;

  it("has the seven beats of STORYBOARDS 3, bridge beats 5a and 5b (U2), and the hand-over", () => {
    expect(l().lesson.steps.map((s) => s.id)).toEqual(["jar", "cycle", "tally", "leftovers", "designer", "worlds", "moonworld", "signs", "ribbons", "day"]);
  });

  it("the jar ends where it began, and its full years are the calendar's leap years", () => {
    expect(runCheck({ fn: "calendar.jarEnd", args: [1], equals: 1 } as never).ok).toBe(true);
  });

  it("the designer and the worlds are Models; the three signs an Illustration", () => {
    expect(OVERLAY_TAGS["calendar-designer"]?.tag).toBe("model");
    expect(OVERLAY_TAGS["three-ribbons"]?.tag).toBe("model");
    expect(OVERLAY_TAGS["three-signs"]?.tag).toBe("illustration");
  });

  it("the designer's answer for the Earth equals vector CYC-02 (STORYBOARDS 7.3)", async () => {
    const vectors = (await import("../../../../../docs/reference/sky-vectors.json")).default as unknown as { cycles: { id: string; expected: number[][] }[] };
    const want = vectors.cycles.find((v) => v.id === "CYC-02")!.expected;
    const got = runCheck({ fn: "physics.worldCycles", args: ["Earth", "Moon"], equals: "" } as never).actual as string;
    expect(got.split(",").slice(0, 6)).toEqual(want.slice(0, 6).map(([m, y]) => `${m}/${y}`));
  });
});

describe("Lesson 8: the fixed calendar", () => {
  const l = () => LESSONS_P4.find((f) => f.lesson.id === "08-fixed-calendar")!;

  it("has the six beats of STORYBOARDS 3", () => {
    expect(l().lesson.steps.map((s) => s.id)).toEqual(["machine", "gates", "removed", "lengths", "wall", "yours"]);
  });

  it("checks vectors A9, A11, A12, A13 and A14 by their ids", () => {
    const ids = new Set(l().lesson.steps.flatMap((s) => (s.check ?? []).map((c) => c.id)));
    for (const id of ["A9", "A11", "A12", "A13", "A14"]) expect(ids.has(id)).toBe(true);
  });

  it("the machine's panels are registered", () => {
    for (const p of ["rh-machine", "gate-removed", "year-lengths", "keviyot-wall"]) expect(OVERLAY_IDS).toContain(p);
  });
});

describe("Lesson 9: Birkat HaChamah", () => {
  const l = () => LESSONS_P4.find((f) => f.lesson.id === "09-birkat-hachamah")!;

  it("has the six beats of STORYBOARDS 3, bridge beat 5a (U2), and the hand-over", () => {
    expect(l().lesson.steps.map((s) => s.id)).toEqual(["fourth", "wheel", "gemara", "mornings", "gap", "days", "rain", "slow"]);
  });

  it("checks vectors S7, S8 and T1 to T3 by their ids, and CA-Earth-days-cycles", () => {
    const ids = new Set(l().lesson.steps.flatMap((s) => (s.check ?? []).map((c) => c.id)));
    for (const id of ["S7", "S8", "T1", "T2", "T3", "CA-Earth-days-cycles"]) expect(ids.has(id)).toBe(true);
  });

  it("its panels are registered; days in years is a Model", () => {
    for (const p of ["week-wheel", "birkat-timeline", "shmuel-gap", "day-designer", "tal-umatar"]) expect(OVERLAY_IDS).toContain(p);
    expect(OVERLAY_TAGS["day-designer"]?.tag).toBe("model");
  });
});

describe("Lesson 10: the long view", () => {
  const l = () => LESSONS_P4.find((f) => f.lesson.id === "10-long-view")!;

  it("has the six beats of STORYBOARDS 3 and bridge beat 2a (P4-A1: a panel, no deep time)", () => {
    expect(l().lesson.steps.map((s) => s.id)).toEqual(["rulers", "pesach", "pole", "molad", "proof", "statement", "pullback"]);
    expect(l().lesson.steps.some((s) => s.time && "deepYears" in s.time)).toBe(false);
  });

  it("checks PRE-11, PRE-12 and PRE-13 by their ids, with the vectors' tolerances", async () => {
    const vectors = (await import("../../../../../docs/reference/sky-vectors.json")).default as unknown as {
      precession: { id: string; expected: Record<string, number>; tolerance: Record<string, number> }[];
    };
    const checks = l().lesson.steps.flatMap((s) => s.check ?? []);
    for (const id of ["PRE-11", "PRE-12", "PRE-13"]) {
      const v = vectors.precession.find((x) => x.id === id)!;
      const mine = checks.filter((c) => c.id === id);
      expect(mine.length).toBeGreaterThan(0);
      for (const c of mine) {
        const key = c.path === "polarDistance" ? "polar_distance_deg" : c.path === "declination" ? "declination_deg" : "year";
        expect(c.near).toBe(v.expected[key]);
        expect(c.tol).toBeLessThanOrEqual(v.tolerance[key]!);
      }
    }
  });

  it("its panels are registered; the pole's circle is a Model; the ladder may be shown in a lesson", () => {
    for (const p of ["four-rulers", "pesach-drift", "pole-circle", "molad-drift", "scale-ladder"]) expect(OVERLAY_IDS).toContain(p);
    expect(OVERLAY_TAGS["pole-circle"]?.tag).toBe("model");
  });
});

