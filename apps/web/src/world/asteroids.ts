/**
 * The asteroid belt, the Jupiter Trojans, the Hildas and the Kuiper belt (U5, docs/U5-PLAN.md section 1), as the app
 * draws and tags them. Pure apart from the loaded file (data/asteroids.ts) and the cached ephemeris.
 *
 * - How many per tier (U5-A1, owner's decision 16 December 2026): 5,000, 20,000, 50,000; a prefix of the file, which
 *   holds each class in proportion.
 * - Off by default (U5-A4): drawn only when the learner turns them on in Explore, or a lesson step shows `asteroids`.
 * - The epoch rule (new in U5): two-body orbits from elements at one epoch drift from the truth as the years pass.
 *   Within EPOCH_WINDOW_YEARS of the elements' epoch the places are Real data (approximate); beyond it the belt and
 *   the Kuiper belt are an Illustration, and the Trojans and Hildas (whose two-body clouds smear within a century or
 *   two, as their periods differ from Jupiter's by about 1%) are not drawn.
 */
import { add, dot, normalize, vec3, type Vec3 } from "@khu/frames";
import { EPOCH_BASE, SMALL_CLASSES, smallBodyPlaces, type SmallBodyFile, type SmallClass } from "@khu/ephemeris";
import type { Tier } from "../render/tier.ts";
import { asteroidFile } from "../data/asteroids.ts";
import { drawnPositionsAt } from "./world.ts";
import type { Position } from "@khu/frames";

export const ASTEROIDS_PER_TIER: Record<Tier, number> = { low: 5_000, mid: 20_000, high: 50_000 };
export const EPOCH_WINDOW_YEARS = 50;
const YEAR = 365.25;

/** The file's epoch: every row of the 2026 download shares JD 2461200.5; the median is used if they differ. */
export function fileEpoch(f: SmallBodyFile): number {
  const s = Array.from(f.epoch.subarray(0, Math.min(f.count, 2001))).sort((a, b) => a - b);
  return EPOCH_BASE + s[Math.floor(s.length / 2)]!;
}

export type BeltTag = "approximate" | "illustration";
/** The tag of the drawn small bodies at `jd`, and which classes are drawn. */
export function beltState(f: SmallBodyFile, jd: number): { tag: BeltTag; classes: readonly SmallClass[] } {
  const near = Math.abs(jd - fileEpoch(f)) <= EPOCH_WINDOW_YEARS * YEAR;
  return near ? { tag: "approximate", classes: SMALL_CLASSES } : { tag: "illustration", classes: ["belt", "kuiper"] };
}

/** Places (heliocentric AU, J2000 ecliptic) of the first `n` rows, cached for one `jd`. */
export class BeltPlaces {
  private jd = Number.NaN;
  private n = 0;
  readonly helio: Float64Array;
  constructor(readonly file: SmallBodyFile) {
    this.helio = new Float64Array(file.count * 3);
  }
  at(jd: number, n: number): Float64Array {
    if (jd !== this.jd || n > this.n) {
      smallBodyPlaces(this.file, jd, n, this.helio);
      this.jd = jd;
      this.n = n;
    }
    return this.helio;
  }
}

/**
 * The places the frame loop and the belt panel draw from (U5 audit S8): worked out in a Web Worker, so the main
 * thread only reads the newest result. While the clock runs the picture may be a frame or two behind the clock;
 * once it stops, the next result is for the clock's date and `onReady` asks for a new frame. Without a Worker
 * (tests), worked out at once.
 */
export class BeltPlacesLive {
  private latest: { jd: number; n: number; helio: Float64Array } | null = null;
  private spare: Float64Array | null = null;
  private asked: { jd: number; n: number } | null = null;
  private readonly worker: Worker | null;
  onReady: (() => void) | null = null;
  constructor(readonly file: SmallBodyFile) {
    this.worker = typeof Worker === "undefined" ? null : new Worker(new URL("./beltWorker.ts", import.meta.url), { type: "module" });
    if (!this.worker) return;
    this.worker.postMessage({ kind: "file", file });
    this.worker.onmessage = (e: MessageEvent<{ jd: number; n: number; buf: Float64Array }>) => {
      const { jd, n, buf } = e.data;
      if (this.latest) this.spare = this.latest.helio;
      this.latest = { jd, n, helio: buf };
      this.asked = null;
      this.onReady?.();
    };
  }
  /** The newest places, without asking for more (the belt panel reads what the picture was drawn from). */
  peek(): { jd: number; n: number; helio: Float64Array } | null {
    return this.latest;
  }
  /** The newest places of at least `n` rows (heliocentric AU), and the date they are for. */
  at(jd: number, n: number): { jd: number; helio: Float64Array } {
    if (!this.worker || !this.latest || this.latest.n < n) {
      // The first time, or more rows than before: at once, so something is drawn.
      const helio = this.latest && this.latest.helio.length >= this.file.count * 3 ? this.latest.helio : new Float64Array(this.file.count * 3);
      smallBodyPlaces(this.file, jd, n, helio);
      this.latest = { jd, n, helio };
      return this.latest;
    }
    if (this.latest.jd !== jd && !this.asked) {
      this.asked = { jd, n };
      const buf = this.spare ?? new Float64Array(this.file.count * 3);
      this.spare = null;
      this.worker.postMessage({ kind: "at", jd, n, buf }, [buf.buffer]);
    }
    return this.latest;
  }
}

let live: BeltPlacesLive | null = null;
/** The one live set of places for the frame loop and the panel. */
export function liveBeltPlaces(f: SmallBodyFile): BeltPlacesLive {
  if (!live || live.file !== f) live = new BeltPlacesLive(f);
  return live;
}

let shared: BeltPlaces | null = null;
/** One cache of places worked out at once, for a tap and Fly to (rare; the frame loop uses liveBeltPlaces). */
export function sharedBeltPlaces(f: SmallBodyFile): BeltPlaces {
  if (!shared || shared.file !== f) shared = new BeltPlaces(f);
  return shared;
}

/** Absolute magnitude to a point's size and brightness: brighter (larger) bodies a little bigger. Illustration. */
export const pointSize = (h: number): number => Math.max(1.8, Math.min(4, 4 - (h - 6) * 0.25));

/** The colour of each class (a drawing decision, keyed in the belt panel). */
export const CLASS_COLOUR: Record<SmallClass, string> = { belt: "#b9a98f", hilda: "#d9b36b", trojan: "#8fc1e6", kuiper: "#a08fe0" };

/**
 * The nearest drawn small body to the eye, metres, among the first `n` rows of the classes drawn. `sunEye`: the Sun's
 * place relative to the eye, AU (SOLAR axes).
 */
export function nearestTo(places: Float64Array, f: SmallBodyFile, n: number, classes: readonly SmallClass[], sunEye: Vec3): { index: number; distanceAu: number } | null {
  const on = new Set(classes.map((c) => SMALL_CLASSES.indexOf(c)));
  let best = -1;
  let bd = Infinity;
  for (let k = 0; k < Math.min(n, f.count); k++) {
    if (!on.has(f.cls[k]!)) continue;
    const x = sunEye.x + places[3 * k]!;
    const y = sunEye.y + places[3 * k + 1]!;
    const z = sunEye.z + places[3 * k + 2]!;
    const d = x * x + y * y + z * z;
    if (d < bd) {
      bd = d;
      best = k;
    }
  }
  return best < 0 ? null : { index: best, distanceAu: Math.sqrt(bd) };
}

/** A named asteroid within `radiusRad` of the tap's ray, nearest the ray; `sunEye` as above. */
export function pickNamed(ray: Vec3, named: readonly { index: number }[], places: Float64Array, sunEye: Vec3, radiusRad: number): number | null {
  let best: number | null = null;
  let bestCos = Math.cos(radiusRad);
  for (const { index: k } of named) {
    const rel = add(sunEye, vec3(places[3 * k]!, places[3 * k + 1]!, places[3 * k + 2]!));
    const c = dot(normalize(rel), ray);
    if (c > bestCos) {
      bestCos = c;
      best = k;
    }
  }
  return best;
}

/** The orbit's period, years, from its semi-major axis (Kepler's third law, the Sun's mass alone). */
export const periodYears = (aAu: number): number => Math.pow(aAu, 1.5);

/** The eye-to-asteroid vector, AU, for a row. */
export const relOf = (places: Float64Array, k: number, sunEye: Vec3): Vec3 => add(sunEye, vec3(places[3 * k]!, places[3 * k + 1]!, places[3 * k + 2]!));

/**
 * The belt's mass, kg: Pitjeva and Pitjev 2018 (Astronomy Letters 44, 554), from the planets' and spacecraft's motions.
 * Ceres's, kg: Park et al. 2016 (Nature 537, 515), from Dawn's tracking. The Moon's from NSSDC (planetFacts.data.ts).
 */
export const BELT_MASS_KG = 2.39e21;
export const CERES_MASS_KG = 9.38e20;

/** The resonances with Jupiter marked on the gap chart: p laps of the asteroid for q of Jupiter's. */
export const GAPS: readonly (readonly [number, number])[] = [[3, 1], [5, 2], [7, 3], [2, 1]];

/** Where a row of the asteroid file is at `jd`, in SOLAR (the drawn Sun's place plus its heliocentric place). */
export function asteroidPlace(k: number, jd: number): Position | null {
  const f = asteroidFile();
  if (!f || k >= f.count) return null;
  const p = sharedBeltPlaces(f).at(jd, f.count);
  const sun = drawnPositionsAt(jd).bodies.get("Sun")!;
  return { frame: sun.frame, x: sun.x + p[3 * k]!, y: sun.y + p[3 * k + 1]!, z: sun.z + p[3 * k + 2]! };
}

/** The asteroids labelled when the belt is drawn: well-known ones of each class, by their name in the file. */
export const LABELLED_ASTEROIDS = ["Pallas", "Hygiea", "Juno", "Psyche", "Hektor", "Patroclus", "Hilda", "Eris", "Makemake", "Haumea", "Quaoar", "Gonggong", "Orcus", "Sedna"] as const;
