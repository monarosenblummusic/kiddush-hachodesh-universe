/**
 * A step's cues, turned into a clock and a target Observer (ARCHITECTURE 4.4, 7.6). A cue never moves the
 * camera itself: it builds a target, and the caller starts a Flight. Pure apart from engine calls.
 */
import { hebrewToEday, molad, monthOrder } from "@khu/calendar";
import { JERUSALEM, horizontal, horizontalFrom, nextNewMoon, sunset, type Body, type BodyId } from "@khu/ephemeris";
import { jdFromChalakim } from "@khu/time";
import { observerOf, type Lesson, type ObserverCue, type TimeCue } from "@khu/lessons";
import { atPoint, orbitAt, standAt, type Observer } from "../../world/observer.ts";
import { namedStar, spacePointPc, starAt } from "../../world/starCatalogue.ts";
import { farPlace } from "../../world/farPlaces.ts";
import { sunAtCentreAfter } from "./galaxyChecks.ts";
import { eveningSearchStartJd } from "../calculator/model.ts";
import { jdOfIso, siderealReturn } from "./checks.ts";
import type { GoalId } from "./registry.ts";

export type StepContext = { time?: TimeCue; observer?: ObserverCue; overlays: string[] };

const hasDate = (t: TimeCue) => t.civil !== undefined || t.hebrew !== undefined || t.jd !== undefined || t.at !== undefined;

/**
 * Everything the steps up to `index` have set: the latest dated time cue with later rate and play changes laid
 * over it, the latest observer cue, and the overlays shown and not since hidden. Used when a lesson is entered
 * at a step other than the next one (a link, Back, a jump), so the scene is the same however you arrive.
 */
export function contextAt(lesson: Lesson, index: number): StepContext {
  let time: TimeCue | undefined;
  let observer: ObserverCue | undefined;
  const overlays: string[] = [];
  for (const s of lesson.steps.slice(0, index + 1)) {
    if (s.time) time = hasDate(s.time) ? { ...s.time } : { ...time, ...s.time };
    observer = observerOf(s) ?? observer;
    for (const id of s.hide ?? []) {
      const i = overlays.indexOf(id);
      if (i >= 0) overlays.splice(i, 1);
    }
    for (const id of s.show ?? []) if (!overlays.includes(id)) overlays.push(id);
  }
  return { ...(time ? { time } : {}), ...(observer ? { observer } : {}), overlays };
}

export type ClockPatch = { jd?: number; rate?: number; playing?: boolean };

/** The instant a time cue names, and its rate and play state. Without a date or an instant the time is kept. */
export function resolveTime(t: TimeCue, nowJd: number): ClockPatch {
  const patch: ClockPatch = {};
  if (t.rate !== undefined) patch.rate = t.rate;
  if (t.playing !== undefined) patch.playing = t.playing;
  if (!hasDate(t)) return patch;
  let jd: number;
  if (t.at === "molad" && t.hebrew) {
    const k = monthOrder(t.hebrew.y).indexOf(t.hebrew.m as never);
    if (k < 0) throw new RangeError(`month ${t.hebrew.m} is not in year ${t.hebrew.y}`);
    jd = jdFromChalakim(molad(t.hebrew.y, k));
  } else {
    const base = t.civil !== undefined ? jdOfIso(t.civil) : t.hebrew ? eveningSearchStartJd(hebrewToEday(t.hebrew.y, t.hebrew.m, t.hebrew.d)) : (t.jd ?? nowJd);
    if (t.at === "sunset") {
      const s = sunset(base, JERUSALEM);
      if (s === null) throw new Error("no sunset");
      jd = s;
    } else if (t.at === "newMoon") jd = nextNewMoon(base);
    else jd = base;
  }
  patch.jd = jd + (t.offsetMin ?? 0) / 1440;
  return patch;
}

/** The Observer an observer cue asks for, at time jd (for "face a body"). */
export function targetObserver(c: ObserverCue, jd: number): Observer {
  // U4: a named place out in the Galaxy or beyond (world/farPlaces.ts).
  if (c.ctl === "far") return farPlace(c.place, c.fov);
  if (c.ctl === "space") {
    // A free point in LOCAL (parsecs), facing the star where it stands at jd (U3; the catalogue must be loaded).
    const years = (jd - 2451545) / 365.25;
    const p = spacePointPc(c.toward, c.ly ?? 0, c.au ?? 0, years);
    const t = starAt(namedStar(c.look.star), years);
    const d = { x: t.x - p.x, y: t.y - p.y, z: t.z - p.z };
    const n = Math.hypot(d.x, d.y, d.z);
    return atPoint({ frame: "LOCAL", x: p.x, y: p.y, z: p.z }, Math.atan2(-d.y, -d.x), Math.asin(Math.max(-1, Math.min(1, -d.z / n))), c.fov);
  }
  if (c.ctl === "orbit") return orbitAt(c.focus, { distanceMeters: c.distanceMeters, azimuth: c.az ?? -1.2, elevation: c.el ?? 0.35 }, c.fov);
  const site = c.site === "jerusalem" ? { lat: JERUSALEM.lat, lon: JERUSALEM.lon } : c.site;
  let look = { lookAzDeg: 270, lookAltDeg: 10 };
  const world = (c.body ?? "Earth") as BodyId;
  if (c.look && "body" in c.look) {
    // Faced from where the cue stands (U2-AUDIT B3): on the Earth as the sky is drawn there, elsewhere geometric.
    const h =
      world === "Earth"
        ? horizontal(c.look.body as Exclude<Body, "Earth">, jd, { ...JERUSALEM, lat: site.lat, lon: site.lon })
        : horizontalFrom(world, site.lat, site.lon, c.look.body as BodyId, jd);
    look = { lookAzDeg: h.az, lookAltDeg: h.alt };
  } else if (c.look) look = { lookAzDeg: c.look.az, lookAltDeg: c.look.alt };
  return standAt(c.body ?? "Earth", site.lat, site.lon, look, c.fov);
}

/** How close to its moment a stopped clock must be. */
export const GOAL_TOLERANCE_DAYS = 0.5;

/** The moment a "stop the clock" act aims at, counted from the step's reference time (where the flags were planted). */
export function goalTarget(id: GoalId, refJd: number): number {
  const key = `${id}@${refJd}`;
  let t = targets.get(key);
  if (t === undefined) {
    t = id === "sidereal-return" ? siderealReturn(refJd) : id === "sun-at-centre" ? sunAtCentreAfter(refJd) : nextNewMoon(refJd + 1);
    if (targets.size > 64) targets.clear();
    targets.set(key, t);
  }
  return t;
}
const targets = new Map<string, number>();

export function goalMet(id: GoalId, refJd: number, jd: number, playing: boolean): boolean {
  return !playing && Math.abs(jd - goalTarget(id, refJd)) <= GOAL_TOLERANCE_DAYS;
}
