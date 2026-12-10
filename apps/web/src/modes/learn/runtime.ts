/**
 * The lesson player in the app (ARCHITECTURE 6.2 step 2, 7.6): it feeds the pure state machine of
 * packages/lessons, applies each step's cues through the clock's gate and a Flight, watches the step's goal,
 * and keeps /learn/<lesson>#<step> in the address bar. The only module that writes the `lesson` store.
 */
import { LESSONS, type LessonFile } from "@khu/content";
import { JOURNEYS } from "@khu/content/journeys";
import { INITIAL, indexOfStep, observerOf, parseLesson, play, wordCount, type Lesson, type PlayerEvent, type PlayerState, type Step } from "@khu/lessons";
import { edayToHebrew } from "@khu/calendar";
import { JERUSALEM, nextNewMoon, sunNoon, sunrise, sunset } from "@khu/ephemeris";
import { jdOfIso } from "./checks.ts";
import { edayFromJd } from "@khu/time";
import { LESSON_IDLE, useCalculator, useLesson, useSettings, useTap, useUi } from "../../state/stores.ts";
import { clampJd, writeClock } from "../../world/clock.ts";
import { observerWorld, world } from "../../world/world.ts";
import { startFlight } from "../../world/observer.ts";
import { writeDeepYears } from "../../world/deepTime.ts";
import { starCatalogueLoaded } from "../../world/starCatalogue.ts";
import { loadConstellations } from "../../data/constellations.ts";
import { contextAt, goalMet, goalTarget, resolveTime, targetObserver, type ClockPatch } from "./cues.ts";
import type { ActionId, GoalId } from "./registry.ts";

export type LoadedLesson = { lesson: Lesson; file: LessonFile };
/** The lessons, then the Journeys (JOURNEYS 1.3: a Journey is a lesson with kind "journey", same player). */
export const LESSON_LIST: readonly LoadedLesson[] = [...LESSONS, ...JOURNEYS].map((file) => ({ lesson: parseLesson(file.lesson), file }));
export const findLesson = (id: string) => LESSON_LIST.find((l) => l.lesson.id === id);

/** The lesson's own text for a key, in the present language (the lesson's he.json or en.json). */
export function lessonText(l: LoadedLesson, key: string): string {
  return l.file[useUi.getState().lang][key] ?? key;
}

/** How long a "leaving" or an "auto" step waits, from the narration's length: about 2.5 words a second. */
export const autoSeconds = (text: string) => Math.min(14, Math.max(5, wordCount(text) / 2.5));
/** After this long a goal step shows its hint (STORYBOARDS 2, beat 2: "after 20 seconds a faint pulse helps"). */
export const HINT_SECONDS = 20;

let timers: ReturnType<typeof setTimeout>[] = [];
let poll: ReturnType<typeof setInterval> | null = null;
function clearTimers() {
  for (const t of timers) clearTimeout(t);
  timers = [];
  if (poll) clearInterval(poll);
  poll = null;
}
const later = (ms: number, f: () => void) => timers.push(setTimeout(f, ms));

function current(): { l: LoadedLesson; step: Step } | null {
  const s = useLesson.getState();
  const l = s.id ? findLesson(s.id) : undefined;
  if (!l) return null;
  return { l, step: l.lesson.steps[s.index]! };
}

function writeAddress(l: LoadedLesson | null, step: Step | null) {
  if (typeof history === "undefined") return;
  const lang = useUi.getState().lang;
  // Journeys live at /journey/<journey> (ARCHITECTURE 6.1); lessons at /learn/<lesson>.
  const path = l ? `/${l.lesson.kind === "journey" ? "journey" : "learn"}/${l.lesson.id}` : "/learn";
  const url = `${path}${lang === "he" ? "?lang=he" : ""}${step ? `#${step.id}` : ""}`;
  if (`${location.pathname}${location.search}${location.hash}` !== url) history.replaceState(null, "", url);
}

function applyClock(patch: ClockPatch) {
  const p: ClockPatch = { ...patch };
  if (p.jd !== undefined) p.jd = clampJd(p.jd);
  if (Object.keys(p).length > 0 && writeClock(p, "lesson")) world.invalidate();
}

function applyObserver(step: Step | undefined, cue = step ? observerOf(step) : undefined) {
  if (!cue) return;
  if (cue.ctl === "space" && !starCatalogueLoaded()) {
    // A place among the stars needs the named stars: load them, then fly, if the step is still the same.
    const at = useLesson.getState().index;
    void loadConstellations().then((c) => {
      if (c && starCatalogueLoaded() && useLesson.getState().index === at) applyObserver(step, cue);
    });
    return;
  }
  const { reduceMotion } = useSettings.getState();
  const target = targetObserver(cue, world.clock.jd);
  let o = startFlight(world.observer, target, observerWorld, world.clock.jd, performance.now(), reduceMotion);
  if (o.controller.kind === "flight" && cue.durationS !== undefined && !reduceMotion) o = { ...o, controller: { ...o.controller, durationS: cue.durationS } };
  world.observer = o;
  world.invalidate();
}

/**
 * Enter a step. Arriving from the step before, only this step's own cues apply, so time the learner ran is
 * kept. Arriving any other way (a link, Back, a jump), the cues of every step up to this one apply.
 */
function enter(l: LoadedLesson, index: number, fromPrevious: boolean) {
  clearTimers();
  const step = l.lesson.steps[index]!;
  const ctx = contextAt(l.lesson, index);
  const time = fromPrevious ? step.time : ctx.time;
  const before = useLesson.getState();
  let overlays = ctx.overlays;
  if (fromPrevious) {
    overlays = before.overlays.filter((o) => !(step.hide ?? []).includes(o));
    for (const o of step.show ?? []) if (!overlays.includes(o)) overlays.push(o);
  }
  if (time) applyClock(resolveTime(time, world.clock.jd));
  // Deep time (Journeys only, 7.6): this step's own, or none when the scene is rebuilt from the steps before.
  if (time?.deepYears !== undefined) writeDeepYears(time.deepYears, "journey");
  else if (!fromPrevious) writeDeepYears(0, "journey");
  // The moment goals count from: where the clock was set last (the flags are planted there).
  const refJd = time && (time.civil || time.hebrew || time.jd !== undefined || time.at) ? world.clock.jd : fromPrevious ? before.refJd : world.clock.jd;
  useLesson.setState({ overlays, refJd, presses: 0, choice: null, met: false, hint: false });
  world.invalidate(); // the overlays changed: draw, and publish the honesty tag again
  applyObserver(fromPrevious ? step : undefined, fromPrevious ? observerOf(step) : ctx.observer);
  writeAddress(l, step);
  // "entered" once the flight has landed.
  poll = setInterval(() => {
    if (world.observer.controller.kind === "flight") return;
    if (poll) clearInterval(poll);
    poll = null;
    dispatch({ type: "entered" });
  }, 100);
}

function startWaiting(l: LoadedLesson, step: Step) {
  if (step.next === "auto") later(autoSeconds(lessonText(l, step.say)) * 1000, () => dispatch({ type: "elapsed" }));
  if (step.next === "goal") later(HINT_SECONDS * 1000, () => useLesson.setState({ hint: true }));
  if (step.act?.kind === "stop") {
    const goal = step.act.goal as GoalId;
    poll = setInterval(() => {
      const { refJd } = useLesson.getState();
      if (refJd === null) return;
      if (goalMet(goal, refJd, world.clock.jd, world.clock.playing)) return meet();
      // Gone past it: stop the clock there and show the hint (run backwards, or let the app stop it).
      if (world.clock.playing && world.clock.rate > 0 && world.clock.jd > goalTarget(goal, refJd) + 1) {
        applyClock({ playing: false });
        useLesson.setState({ hint: true });
      }
    }, 200);
  }
}

/** Feed the state machine and act on its new state. */
export function dispatch(e: PlayerEvent) {
  const s = useLesson.getState();
  const l = s.id ? findLesson(s.id) : undefined;
  if (!l) return;
  const before: PlayerState = { phase: s.phase, index: s.index };
  const after = play(l.lesson, before, e);
  if (after === before) return;
  useLesson.setState({ phase: after.phase, index: after.index });
  if (after.phase === "entering") enter(l, after.index, before.phase === "leaving" && after.index === before.index + 1);
  else if (after.phase === "waiting") startWaiting(l, l.lesson.steps[after.index]!);
  else if (after.phase === "leaving") {
    clearTimers();
    dispatch({ type: "left" });
  } else if (after.phase === "done") {
    clearTimers();
    writeAddress(l, null);
  }
}

/** Open a lesson at a step (by id, from a link), or at its start. */
export function startLesson(id: string, stepId?: string) {
  const l = findLesson(id);
  if (!l) return;
  clearTimers();
  useTap.getState().close();
  if (useUi.getState().mode !== "learn") useUi.getState().setMode("learn");
  useLesson.setState({ ...LESSON_IDLE, id, phase: INITIAL.phase, index: INITIAL.index });
  dispatch({ type: "start", index: stepId ? indexOfStep(l.lesson, stepId) : 0 });
}

/** Leave the lesson for the list. */
export function closeLesson() {
  clearTimers();
  writeDeepYears(0, "journey"); // a Journey's deep time ends with it
  useLesson.setState(LESSON_IDLE);
  world.invalidate();
  if (useUi.getState().mode === "learn") writeAddress(null, null);
}

/**
 * The step's goal is met. A choice waits for Next so its reveal can be read, and a counted press waits so its last
 * picture can be seen (PHASE3-AUDIT B1); anything else moves on.
 */
function meet() {
  const c = current();
  if (!c || useLesson.getState().phase !== "waiting") return;
  const k = c.step.act?.kind;
  if (k === "choose" || k === "press") useLesson.setState({ met: true });
  else {
    useLesson.setState({ met: true });
    dispatch({ type: "goal" });
  }
}

/** The "next" button: a tap, or for a goal step whose goal is met (a choice), the goal. */
export function next() {
  const c = current();
  if (!c) return;
  const s = useLesson.getState();
  dispatch({ type: c.step.next === "goal" && s.met ? "goal" : "tap" });
}

export function choose(optionId: string) {
  const c = current();
  if (c?.step.act?.kind !== "choose" || useLesson.getState().phase !== "waiting") return;
  useLesson.setState({ choice: optionId });
  meet();
  // The step goes on somewhere else once the guess is made (P4b-A2: Journey 3, Neptune then Pluto).
  if (c.step.afterChoice) applyObserver(undefined, c.step.afterChoice.observer);
}

/** A tap in the sky: in a "tap" act, tapping its target meets the goal. Returns true if the lesson took it. */
export function tapped(id: string): boolean {
  const c = current();
  if (c?.step.act?.kind !== "tap" || useLesson.getState().phase !== "waiting" || id !== c.step.act.target) return false;
  meet();
  return true;
}

/** The tap alternative of a "tap" or "stop" act (ARCHITECTURE 7.6: no lesson requires dragging). */
export function doItForMe() {
  const c = current();
  const a = c?.step.act;
  if (!c || !a || useLesson.getState().phase !== "waiting") return;
  if (a.kind === "tap") {
    // Turn to face it, then count it as found. A star ("star:hyg:<id>") is faced from the step's place in space.
    const star = /^star:hyg:(\d+)$/.exec(a.target)?.[1];
    const here = contextAt(c.l.lesson, useLesson.getState().index).observer;
    // Out among the stars the Sun is faced from there too, a turn in place (Fable's U3 re-audit, R5: it flew home).
    if (here?.ctl === "space" && (star || a.target === "Sun")) applyObserver(undefined, { ...here, look: { star: star ?? "Sun" }, fov: world.observer.fovDeg, durationS: 2 });
    else if (!star) applyObserver(undefined, { ctl: "stand", site: "jerusalem", look: { body: a.target }, fov: world.observer.fovDeg });
    later(useSettings.getState().reduceMotion ? 0 : 2500, meet);
  } else if (a.kind === "stop") {
    const { refJd } = useLesson.getState();
    if (refJd === null) return;
    applyClock({ jd: goalTarget(a.goal as GoalId, refJd), playing: false });
    meet();
  }
}

/** The evening after the clock's: sunset in Jerusalem plus 20 minutes. */
function nextEvening(jd: number): number {
  const s = sunset(jd + 0.1, JERUSALEM);
  return s === null ? jd + 1 : s + 20 / 1440;
}

/** STORYBOARDS Lesson 9 beat 4 (checked by calendar.birkatMorning). */
export const BIRKAT_MORNINGS = ["1981-04-08", "2009-04-08", "2037-04-08"] as const;

export const ACTIONS: Record<ActionId, () => void> = {
  "next-evening": () => applyClock({ jd: nextEvening(world.clock.jd), playing: false }),
  "next-week": () => applyClock({ jd: world.clock.jd + 29.530589 / 4, playing: false }),
  "plant-flags": () => {
    const s = useLesson.getState();
    useLesson.setState({ refJd: world.clock.jd, overlays: [...s.overlays.filter((o) => o !== "star-flag" && o !== "sun-flag"), "star-flag", "sun-flag"] });
    world.invalidate();
  },
  "next-station": () => {},
  // Phase 4: the panel reads the count of presses and draws the next part (overlays/lessonPanels.tsx).
  reveal: () => {},
  // Lesson 5: noon in Jerusalem about a month later (30 or 31 days, so twelve presses come back to the same day).
  // Lesson 6: the next true new Moon.
  "next-new-moon": () => applyClock({ jd: nextNewMoon(world.clock.jd + 1), playing: false }),
  "next-noon": () => {
    const day = Math.floor(world.clock.jd + 0.5 + JERUSALEM.lon / 360) - 0.5;
    const k = useLesson.getState().presses;
    applyClock({ jd: sunNoon(day + (k % 2 === 0 ? 30 : 31), JERUSALEM).jd, playing: false });
  },
  /** Lesson 9: the three mornings of Birkat HaChamah (1981, 2009, 2037), a quarter of an hour after sunrise in Jerusalem. */
  "birkat-morning": () => {
    const k = useLesson.getState().presses;
    const day = jdOfIso(BIRKAT_MORNINGS[(k - 1 + 3) % 3]!);
    applyClock({ jd: (sunrise(day, JERUSALEM) ?? day + 0.15) + 15 / 1440, playing: false });
  },
  "open-calculator": () => {
    // The Hebrew date whose evening the clock shows, in the Calculator (which locks the clock there).
    const civilJdn = Math.floor(world.clock.jd + 0.5 + JERUSALEM.lon / 360);
    const h = edayToHebrew(edayFromJd(civilJdn + 0.5));
    closeLesson();
    useCalculator.getState().setDate({ y: h.y, m: h.m, d: h.d });
    useUi.getState().setMode("calculator");
  },
};

export function press() {
  const c = current();
  const a = c?.step.act;
  if (a?.kind !== "press" || useLesson.getState().phase !== "waiting" || useLesson.getState().met) return;
  const presses = useLesson.getState().presses + 1;
  useLesson.setState({ presses });
  world.invalidate();
  if (a.action !== "open-calculator") ACTIONS[a.action as ActionId]();
  if (presses >= a.count) {
    if (a.action === "open-calculator") {
      ACTIONS["open-calculator"]();
      return;
    }
    meet();
  }
}

/** Keep the lesson on the step the address bar names, when the learner edits the #fragment. */
export function followHash() {
  const s = useLesson.getState();
  const l = s.id ? findLesson(s.id) : undefined;
  if (!l) return;
  const i = indexOfStep(l.lesson, decodeURIComponent(location.hash.slice(1)));
  if (i !== s.index) dispatch({ type: "goto", index: i });
}

/** /learn, /learn/<lesson>: the lesson and step a path names, or null if it is not a Learn path. */
export function learnPath(pathname: string, hash: string): { lesson: string | null; step: string | null } | null {
  const m = /^\/learn(?:\/([^/]+))?\/?$/.exec(pathname) ?? /^\/journey\/([^/]+)\/?$/.exec(pathname);
  if (!m) return null;
  return { lesson: m[1] ?? null, step: hash.length > 1 ? decodeURIComponent(hash.slice(1)) : null };
}
