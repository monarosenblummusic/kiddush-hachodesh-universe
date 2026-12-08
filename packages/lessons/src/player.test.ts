/** The player's state machine (ARCHITECTURE 7.6): idle → entering → waiting → leaving → next step. */
import { describe, expect, it } from "vitest";
import { INITIAL, indexOfStep, parseLesson, play, type PlayerState } from "./index.ts";

const L = parseLesson({
  id: "01-month",
  number: 1,
  titleKey: "title",
  minutes: 6,
  steps: [
    { id: "a", say: "a", next: "tap" },
    { id: "b", say: "b", next: "goal", act: { kind: "tap", target: "Moon", hint: "h", alt: "x" } },
    { id: "c", say: "c", next: "auto" },
  ],
});

const run = (events: Parameters<typeof play>[2][], s: PlayerState = INITIAL) => events.reduce((st, e) => play(L, st, e), s);

describe("player", () => {
  it("walks a lesson from idle to done", () => {
    let s = play(L, INITIAL, { type: "start" });
    expect(s).toEqual({ phase: "entering", index: 0 });
    s = run([{ type: "entered" }], s);
    expect(s).toEqual({ phase: "waiting", index: 0 });
    s = run([{ type: "tap" }, { type: "left" }], s);
    expect(s).toEqual({ phase: "entering", index: 1 });
    s = run([{ type: "entered" }, { type: "goal" }, { type: "left" }, { type: "entered" }, { type: "elapsed" }, { type: "left" }], s);
    expect(s).toEqual({ phase: "done", index: 2 });
  });

  it("a goal step does not move on for a tap; a tap step does not move on for a goal", () => {
    const atB = run([{ type: "start" }, { type: "entered" }, { type: "tap" }, { type: "left" }, { type: "entered" }]);
    expect(play(L, atB, { type: "tap" })).toBe(atB);
    const atA = run([{ type: "start" }, { type: "entered" }]);
    expect(play(L, atA, { type: "goal" })).toBe(atA);
  });

  it("an auto step moves on when its time is up, or at once for a tap (every step can be skipped)", () => {
    const atC = run([{ type: "start", index: 2 }, { type: "entered" }]);
    expect(play(L, atC, { type: "elapsed" }).phase).toBe("leaving");
    expect(play(L, atC, { type: "tap" }).phase).toBe("leaving");
  });

  it("events that do not apply change nothing, and return the same state", () => {
    const s = run([{ type: "start" }]);
    for (const e of [{ type: "tap" }, { type: "goal" }, { type: "left" }, { type: "elapsed" }] as const) expect(play(L, s, e)).toBe(s);
    expect(play(L, INITIAL, { type: "entered" })).toBe(INITIAL);
  });

  it("back and goto enter another step; done can go back to the last one", () => {
    const atC = run([{ type: "start", index: 2 }, { type: "entered" }]);
    expect(play(L, atC, { type: "back" })).toEqual({ phase: "entering", index: 1 });
    expect(play(L, run([{ type: "start" }]), { type: "back" })).toEqual({ phase: "entering", index: 0 });
    expect(play(L, atC, { type: "goto", index: 0 })).toEqual({ phase: "entering", index: 0 });
    expect(play(L, atC, { type: "goto", index: 9 })).toBe(atC);
    const done = run([{ type: "tap" }, { type: "left" }], atC);
    expect(done.phase).toBe("done");
    expect(play(L, done, { type: "back" })).toEqual({ phase: "entering", index: 2 });
  });

  it("start may begin at any step (a link to /learn/<lesson>#<step>)", () => {
    expect(play(L, INITIAL, { type: "start", index: indexOfStep(L, "c") })).toEqual({ phase: "entering", index: 2 });
    expect(indexOfStep(L, "nope")).toBe(0);
  });
});
