/**
 * The lesson player (ARCHITECTURE 7.6): a small state machine,
 * idle → entering → waiting (for a tap or a goal) → leaving → the next step, and done after the last.
 * Pure: the app feeds it events and acts on the state. An event that does not apply returns the same state.
 */
import type { Lesson } from "./schema.ts";

export type Phase = "idle" | "entering" | "waiting" | "leaving" | "done";
export type PlayerState = { readonly phase: Phase; readonly index: number };
export type PlayerEvent =
  /** Begin, at a step (a link may name one). */
  | { type: "start"; index?: number }
  /** The step's cues have been applied and its flight has landed. */
  | { type: "entered" }
  /** The learner tapped "next". */
  | { type: "tap" }
  /** The step's goal was met, by the learner or by its tap alternative. */
  | { type: "goal" }
  /** An auto step's time is up. */
  | { type: "elapsed" }
  /** The step's exit is finished. */
  | { type: "left" }
  | { type: "back" }
  | { type: "goto"; index: number };

export const INITIAL: PlayerState = { phase: "idle", index: 0 };

const enter = (index: number): PlayerState => ({ phase: "entering", index });

export function play(lesson: Lesson, s: PlayerState, e: PlayerEvent): PlayerState {
  const n = lesson.steps.length;
  const valid = (i: number) => Number.isInteger(i) && i >= 0 && i < n;
  switch (e.type) {
    case "start":
      return s.phase === "idle" ? enter(valid(e.index ?? 0) ? (e.index ?? 0) : 0) : s;
    case "entered":
      return s.phase === "entering" ? { phase: "waiting", index: s.index } : s;
    case "tap":
    case "goal":
    case "elapsed": {
      if (s.phase !== "waiting") return s;
      const next = lesson.steps[s.index]!.next;
      // A goal step waits for its goal; every other step may be skipped with a tap.
      const moves = e.type === "goal" ? next === "goal" : e.type === "tap" ? next !== "goal" : next === "auto";
      return moves ? { phase: "leaving", index: s.index } : s;
    }
    case "left":
      if (s.phase !== "leaving") return s;
      return s.index + 1 < n ? enter(s.index + 1) : { phase: "done", index: s.index };
    case "back":
      if (s.phase === "idle") return s;
      return s.phase === "done" ? enter(s.index) : enter(Math.max(0, s.index - 1));
    case "goto":
      return s.phase !== "idle" && valid(e.index) ? enter(e.index) : s;
  }
}

/** The index of a step by its id (the #fragment of /learn/<lesson>#<step>); the first step if there is none. */
export function indexOfStep(lesson: Lesson, stepId: string): number {
  return Math.max(0, lesson.steps.findIndex((s) => s.id === stepId));
}
