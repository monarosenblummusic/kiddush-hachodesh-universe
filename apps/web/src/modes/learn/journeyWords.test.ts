/**
 * U2-AUDIT S6 (JOURNEYS 8.4 "Do not type a number into a Journey file"): every number in a Journey's words, in both
 * languages, is the value of one of that step's checks as shown (rounded to the digits written), or is listed below
 * as a date, a count or a quantity that is not a measurement, with the reason.
 */
import { describe, expect, it } from "vitest";
import { JOURNEYS } from "@khu/content/journeys";
import { parseLesson } from "@khu/lessons";

/** Numbers in the words that are not measurements: `journey/step:number` → why. */
const DATE = "a date the step's time cue sets";
const AU_IN_MINUTES = "8 minutes 19 seconds is 499.005 s (J1-AU), checked in the same step";
const NOT_MEASURED: Record<string, string> = {
  "j1-beam/sunset:4": DATE,
  "j1-beam/sunset:2021": DATE,
  "j1-beam/sunset:8": AU_IN_MINUTES,
  "j1-beam/sunset:19": AU_IN_MINUTES,
  "j1-beam/arrive:8": AU_IN_MINUTES,
  "j1-beam/arrive:19": AU_IN_MINUTES,
  "j1-beam/race:8": "a guess offered to the learner, not a claim",
  "j1-beam/race:4": "a guess offered (4 hours, 4 days), and 4 h 9 min is 248.86 min (J1-Neptune), checked in the step",
  "j1-beam/race:9": "4 h 9 min is 248.86 min (J1-Neptune), checked in the step",
  "j1-beam/voyager:8": DATE,
  "j1-beam/voyager:2026": DATE,
  "j1-beam/voyager:1": "the name Voyager 1, and 'one day'",
  "j1-beam/home:20": "the Calculator's moment, 20 minutes after sunset (ARCHITECTURE 3.1)",
  "j2-molad-moon/rosh:1": DATE,
  "j2-molad-moon/rosh:5787": DATE,
  "j2-molad-moon/rosh:20": "the Calculator's moment, 20 minutes after sunset (ARCHITECTURE 3.1)",
  "j2-molad-moon/eclipses:14": DATE,
  "j2-molad-moon/eclipses:2025": DATE,
  "j2-molad-moon/eclipses:8": DATE,
  "j2-molad-moon/eclipses:2024": DATE,
  "j2-molad-moon/seen:2": DATE,
  "j2-molad-moon/seen:4938": DATE,
  "j3-grand-tour/widths:5787": DATE,
  "j3-grand-tour/home:29": "29½ days, the month in round words (the molad's 29 d 12 h 793 p is checked in Lesson 2)",
  // Journeys 4 and 5 joined this list in U3 (owner decision U3-A5); the same reasons as in starJourneys.test.ts.
  "j4-sun-as-star/noon:1": DATE,
  "j4-sun-as-star/noon:5787": DATE,
  "j4-sun-as-star/out:100": "a distance of the flight, the argument of J4-sun-100, checked in the step",
  "j4-sun-as-star/out:1,000": "a distance of the flight, the argument of J4-sun-1000, checked in the step",
  "j4-sun-as-star/out:10,000": "a distance of the flight, the argument of J4-sun-10000, checked in the step",
  "j4-sun-as-star/sirius:-1.44": "Sirius's magnitude from home (HYG v4.1), the argument of J4-as-sirius, checked in the step",
  "j4-sun-as-star/time:1": DATE,
  "j4-sun-as-star/time:5787": DATE,
  "j4-sun-as-star/fade:6.5": "the naked-eye limit (SPEC-SKY), the argument of J4-limit, checked in the step",
  "j5-orion/gone:100": "the step's distance, the argument of J5-side-100, checked in the step",
  "j5-orion/gone:500": "the step's distance, the argument of J5-side-500, checked in the step",
  "j5-orion/dipper:100": "the step's distance, the argument of J5-dipper-100, checked in the step",
  "j5-orion/deep:100,000": "the deep-time dial's setting, the step's own time cue",
};

const NUMBER = /−?\d+(?:,\d{3})*(?:\.\d+)?/g;
const asNumber = (s: string) => Number(s.replace(/,/g, "").replace("−", "-"));
const decimals = (s: string) => (s.split(".")[1] ?? "").length;

describe("the numbers in the Journeys' words are their checks' numbers", () => {
  for (const f of JOURNEYS) {
    const lesson = parseLesson(f.lesson);
    for (const lang of ["en", "he"] as const) {
      it(`${lesson.id} (${lang})`, () => {
        const text = f[lang] as Record<string, string>;
        const stray: string[] = [];
        for (const step of lesson.steps) {
          const values = (step.check ?? []).flatMap((c) => [c.near, typeof c.equals === "number" ? c.equals : undefined]).filter((v): v is number => typeof v === "number");
          const words = (step.check ?? []).map((c) => c.equals).filter((v): v is string => typeof v === "string");
          const keys = Object.keys(text).filter((k) => k.startsWith(`${step.id}.`));
          for (const k of keys) {
            for (const tok of text[k]!.match(NUMBER) ?? []) {
              const n = asNumber(tok);
              const d = decimals(tok);
              const shown = values.some((v) => Math.abs(Number(Math.abs(v).toFixed(d)) - Math.abs(n)) < 1e-9) || words.some((w) => w.includes(tok));
              if (!shown && !(`${lesson.id}/${step.id}:${tok.replace("−", "-")}` in NOT_MEASURED)) stray.push(`${lesson.id}/${step.id}:${tok.replace("−", "-")}`);
            }
          }
        }
        expect(stray).toEqual([]);
      });
    }
  }
});
