/**
 * The sky overlays (ARCHITECTURE 6.3): lines and markers drawn over everything, camera-relative, in kilometres.
 * Each is registered once by id; lessons switch them on and off. They are annotations, drawn without depth.
 *
 * - thread: the gold line from the witness's eye in Jerusalem to the Moon (STORYBOARDS 1.2, device 1).
 * - ecliptic, moon-latitude: the Sun's road on the sky, and the band 5° either side of it.
 * - star-flag: from the Earth toward the stars the Moon stood against at the reference moment.
 * - sun-flag: from the Earth toward the Sun, now.
 * - molad-marker: where a Moon moving at the molad's even pace would be (a Model).
 * - jerusalem-line, sun-star-flag (U6 scene 1): from the Earth's centre through Jerusalem; toward the star the Sun stood
 *   against at the reference moment.
 * - earth-axis, season-marks (U6 scene 3): the Earth's axis, drawn long, and its places at this year's tekufot and
 *   perihelion.
 * - rambam-stations: the Rambam's mean and true Sun and Moon, his head and latitude, and his first longitude, for
 *   the evening of 2 Iyar 4938, lit station by station (ARCHITECTURE 8 "Drawing"; tagged as his calculation).
 */
import { BufferAttribute, BufferGeometry, Line, LineBasicMaterial, LineSegments, PerspectiveCamera, Points, PointsMaterial, Scene, type Object3D } from "three";
import { add, dot, normalize, scale, sub, vec3, type Position, type Vec3 } from "@khu/frames";
import { BAHARAD, MONTH } from "@khu/calendar";
import { chalakimFromJd, jdFromChalakim } from "@khu/time";
import { positionsAt, tree } from "../../world/world.ts";
import { toThree } from "../toThree.ts";
import { moonStarLon } from "../../modes/learn/checks.ts";
import type { SKY_OVERLAYS } from "../../modes/learn/registry.ts";
import { j2000LonOf, rambamSky, type RambamMark } from "../../modes/learn/rambamSky.ts";
import { AU_KM } from "@khu/sky";
import { RIBBON_SAMPLES, ribbon, ribbonMonths, type RibbonMonth } from "../../world/calendarRibbon.ts";
import { seasonMarks } from "../../world/playScenes.ts";
import { civilFromJd } from "@khu/time";
import { bodyPosition, earthPole } from "@khu/ephemeris";

/** The Rambam's own example (SPEC-RAMBAM, vector B1): the evening that begins 2 Iyar 4938. */
export const RAMBAM_EXAMPLE = [4938, 2, 2] as const;
/** His marks' colours: the Suns warm, the Moons silver, the head violet; the mean ones dimmer than the true. */
export const RAMBAM_COLOURS: Readonly<Record<RambamMark["id"], number>> = {
  meanSun: 0x9c6b2a,
  trueSun: 0xff9d2e,
  meanMoon: 0x7d8796,
  trueMoon: 0xdfe6f2,
  head: 0xb48cff,
  moonLat: 0x7fe3ff,
};

export type SkyOverlayId = (typeof SKY_OVERLAYS)[number];

export type OverlayCtx = {
  jd: number;
  camera: Position;
  active: readonly string[];
  /** The moment the flags were planted. */
  refJd: number | null;
  /** Standing on the Earth: lift directions by refraction, as the sky is drawn (ARCHITECTURE 5.6). */
  lift?: (v: Vec3) => Vec3;
  /** The view direction (J2000 ecliptic): a line is cut where it passes behind the eye. */
  forward?: Vec3;
  /** How many stations of the Rambam's calculation are lit (rambam-stations). */
  stage?: number;
};

/** The part of the segment a→b in front of the eye (at least `near` km along `f`), or null if none is. */
export function inFront(a: Vec3, b: Vec3, f: Vec3 | undefined, near = 1e-3): [Vec3, Vec3] | null {
  if (!f) return [a, b];
  const da = dot(a, f);
  const db = dot(b, f);
  if (da < near && db < near) return null;
  const cut = (p: Vec3, q: Vec3, dp: number, dq: number) => add(p, scale(sub(q, p), (dp - near) / (dp - dq)));
  if (db < near) return [a, cut(a, b, da, db)];
  if (da < near) return [cut(b, a, db, da), b];
  return [a, b];
}

const SKY_KM = 1e9; // the radius at which directions are drawn
const FLAG_KM = 520_000; // beyond the Moon's orbit
const MOON_KM = 384_400;
const SYNODIC = 29.530589;

function line(color: number, n: number, opacity = 1): Line {
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(n * 3), 3));
  const l = new Line(g, new LineBasicMaterial({ color, depthTest: false, depthWrite: false, transparent: true, opacity }));
  l.frustumCulled = false;
  l.renderOrder = 10;
  return l;
}

/** Pairs of points, each pair one line (the shadow cones' generators). */
function segments(color: number, n: number, opacity = 1): LineSegments {
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(n * 2 * 3), 3));
  const l = new LineSegments(g, new LineBasicMaterial({ color, depthTest: false, depthWrite: false, transparent: true, opacity }));
  l.frustumCulled = false;
  l.renderOrder = 10;
  return l;
}

/**
 * Bring a drawing inside the overlay camera's far plane without changing its picture: scaling every point about
 * the eye by one factor leaves each where it projects.
 */
function withinFar(pts: readonly Vec3[]): Vec3[] {
  let far = 0;
  for (const p of pts) far = Math.max(far, Math.hypot(p.x, p.y, p.z));
  return far > SKY_KM ? pts.map((p) => scale(p, SKY_KM / far)) : [...pts];
}

export const MAX_TRAILS = 8;
export const TRAIL_N = 361;
const CONE_SEGMENTS = 48; // two bodies, 12 umbra and 12 penumbra lines each

function points(color: number, size: number, n = 1): Points {
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(n * 3), 3));
  const p = new Points(g, new PointsMaterial({ color, size, sizeAttenuation: false, depthTest: false, depthWrite: false, transparent: true }));
  p.frustumCulled = false;
  p.renderOrder = 11;
  return p;
}

function write(o: Line | Points | LineSegments, pts: readonly Vec3[]) {
  const attr = o.geometry.getAttribute("position") as BufferAttribute;
  const a = attr.array as Float32Array;
  const v = toThree(vec3(0, 0, 0));
  pts.forEach((p, i) => {
    toThree(p, v);
    a[i * 3] = v.x;
    a[i * 3 + 1] = v.y;
    a[i * 3 + 2] = v.z;
  });
  attr.needsUpdate = true;
  o.geometry.setDrawRange(0, pts.length);
}

const lonDir = (lonDeg: number, latDeg = 0): Vec3 => {
  const L = (lonDeg * Math.PI) / 180;
  const B = (latDeg * Math.PI) / 180;
  return vec3(Math.cos(B) * Math.cos(L), Math.cos(B) * Math.sin(L), Math.sin(B));
};

const CIRCLE = 181;

export class OverlayLayer {
  readonly scene = new Scene();
  readonly camera = new PerspectiveCamera(45, 1, 1e-3, 1e10);
  readonly items: Record<SkyOverlayId, Object3D[]>;
  private readonly thread = line(0xe8c66a, 2);
  private readonly ecliptic = line(0xe8c66a, CIRCLE, 0.75);
  private readonly latN = line(0xcfd8ff, CIRCLE, 0.45);
  private readonly latS = line(0xcfd8ff, CIRCLE, 0.45);
  private readonly starFlag = line(0xffffff, 2);
  private readonly starTip = points(0xffffff, 7);
  private readonly sunFlag = line(0xffc94a, 2);
  private readonly sunTip = points(0xffc94a, 7);
  private readonly molad = points(0xd8dde6, 9);
  /** U6 scene 1. */
  /** Green, apart from the gold Thread home and the Sun's yellow line. */
  private readonly jerusalemLine = line(0x6fe39a, 2);
  private readonly jerusalemTip = points(0x6fe39a, 7);
  private readonly sunStarFlag = line(0xffffff, 2, 0.9);
  private readonly sunStarTip = points(0xffffff, 7);
  /** U6 scene 3: the axis, and the tekufot (blue) and perihelion (orange) on the orbit. */
  private readonly axis = line(0x9fe0ff, 2, 0.9);
  private readonly seasonDots = points(0x7fb0ff, 9, 4);
  private readonly periDot = points(0xff9d2e, 9, 1);
  /** Lesson 10 beat 6 (Phase 4b): the calendar ribbon round the Earth's orbit, one colour per kind of month. */
  private readonly ribbonKinds = ["even", "odd", "added", "nisan"] as const;
  private readonly ribbonLines = (() => {
    const months = ribbonMonths();
    const colour: Record<RibbonMonth["kind"], number> = { even: 0x5b8fd6, odd: 0x9cc3f5, added: 0xff8a65, nisan: 0xffd36e };
    return Object.fromEntries(this.ribbonKinds.map((k) => [k, segments(colour[k], months.filter((m) => m.kind === k).length * RIBBON_SAMPLES, k === "nisan" || k === "added" ? 1 : 0.75)])) as Record<RibbonMonth["kind"], LineSegments>;
  })();
  private readonly rambamMarks = (Object.keys(RAMBAM_COLOURS) as RambamMark["id"][]).map((id) => [id, points(RAMBAM_COLOURS[id], 8)] as const);
  private readonly rambamLat = line(0x7fe3ff, 2, 0.9);
  /** A beaded arc, so it shows over the ecliptic line it runs along. */
  private readonly rambamLong1 = points(0xff9d2e, 4, 64);

  constructor() {
    this.items = {
      thread: [this.thread],
      ecliptic: [this.ecliptic],
      "moon-latitude": [this.latN, this.latS],
      "star-flag": [this.starFlag, this.starTip],
      "sun-flag": [this.sunFlag, this.sunTip],
      "molad-marker": [this.molad],
      "jerusalem-line": [this.jerusalemLine, this.jerusalemTip],
      "sun-star-flag": [this.sunStarFlag, this.sunStarTip],
      "earth-axis": [this.axis],
      "season-marks": [this.seasonDots, this.periDot],
      "rambam-stations": [...this.rambamMarks.map(([, p]) => p), this.rambamLat, this.rambamLong1],
      // Journey 5's figures are drawn by the Stars layer, with the stars (registry.ts STAR_OVERLAYS).
      figures: [],
      "figure-orion": [],
      "figure-dipper": [],
      "ghost-orion": [],
      "ghost-dipper": [],
      "marks-orion": [],
      "marks-dipper": [],
      // Journeys 6 and 7's are drawn by the Galaxy and Cosmic layers (registry.ts GALAXY_OVERLAYS).
      "milky-way": [],
      "milky-way-off": [],
      galaxies: [],
      "galactic-equator": [],
      "galactic-centre": [],
      "eye-bubble": [],
      // Phase 4b: drawn with the instruments (updateInstruments), from render/Sky.tsx.
      "light-beam": [],
      "shadow-cones": [],
      "orbit-ribbon": this.ribbonKinds.map((k) => this.ribbonLines[k]),
    };
    for (const list of Object.values(this.items)) for (const o of list) this.scene.add(o);
  }

  /** How many overlays are drawn this frame. */
  shown = 0;

  /** The Thread home (ARCHITECTURE 6.3 `thread-home`), not a lesson's: always on outside the Calculator and the lessons. */
  private readonly home = line(0xe8c66a, 2, 0.9);
  private homeAdded = false;
  /** The instruments (U2 item 9): trails, the ruler and the shadow cones, camera-relative km. */
  private readonly trailLines = Array.from({ length: MAX_TRAILS }, () => line(0x8fd3ff, TRAIL_N, 0.8));
  private readonly ruler = line(0xffffff, 2, 0.95);
  private readonly rulerEnds = points(0xffffff, 7, 2);
  private readonly cones = segments(0xff8a65, CONE_SEGMENTS, 0.55);
  /** Journey 1's beam: from the Sun to where its light has got (Phase 4b). */
  private readonly beam = line(0x9fe0ff, 2, 1);
  private readonly beamHead = points(0xe6f7ff, 12, 1);
  private instrumentsAdded = false;
  /** Whether the beam was drawn in the last update (for the tests). */
  beamShown = false;
  /** Whether the shadow cones were drawn last frame (for tests). */
  conesShown = false;
  updateInstruments(i: { trails: Vec3[][]; ruler: [Vec3, Vec3] | null; cones: [Vec3, Vec3][]; beam?: [Vec3, Vec3] | null }): void {
    if (!this.instrumentsAdded) {
      for (const o of [...this.trailLines, this.ruler, this.rulerEnds, this.cones, this.beam, this.beamHead]) this.scene.add(o);
      this.instrumentsAdded = true;
    }
    this.trailLines.forEach((l, k) => {
      const pts = i.trails[k];
      l.visible = pts !== undefined && pts.length > 1;
      if (pts && l.visible) write(l, withinFar(pts));
    });
    this.ruler.visible = this.rulerEnds.visible = i.ruler !== null;
    if (i.ruler) {
      const r = withinFar(i.ruler);
      write(this.ruler, r);
      write(this.rulerEnds, r);
    }
    this.conesShown = this.cones.visible = i.cones.length > 0;
    if (this.cones.visible) write(this.cones, withinFar(i.cones.slice(0, CONE_SEGMENTS).flat()));
    this.beamShown = this.beam.visible = this.beamHead.visible = !!i.beam;
    if (i.beam) {
      const b = withinFar(i.beam);
      write(this.beam, b);
      write(this.beamHead, [b[1]!]);
    }
    if (i.trails.length || i.ruler || i.cones.length || i.beam) this.shown++;
  }

  /** `seg`: from beside the eye to home, camera-relative km (world/thread.ts `threadLine`); null hides it. */
  updateHome(seg: { from: Vec3; to: Vec3 } | null): void {
    if (!this.homeAdded) {
      this.scene.add(this.home);
      this.homeAdded = true;
    }
    this.home.visible = seg !== null;
    if (seg) {
      write(this.home, [seg.from, seg.to]);
      this.shown++;
    }
  }

  update(ctx: OverlayCtx): void {
    const on = (id: SkyOverlayId) => ctx.active.includes(id);
    this.shown = 0;
    for (const [id, list] of Object.entries(this.items) as [SkyOverlayId, Object3D[]][]) {
      const v = on(id);
      for (const o of list) o.visible = v;
      if (v && list.length > 0) this.shown++;
    }
    if (this.shown === 0) return;
    const pos = positionsAt(ctx.jd);
    const rel = (p: Position) => tree.relative(ctx.camera, p, ctx.jd, "EARTH"); // kilometres
    const earth = rel(pos.bodies.get("Earth")!);
    const sky = (d: Vec3) => scale(normalize(ctx.lift ? ctx.lift(d) : d), SKY_KM);
    const sunDir = normalize(tree.relative(pos.bodies.get("Earth")!, pos.bodies.get("Sun")!, ctx.jd, "EARTH"));

    if (on("thread")) {
      const seg = inFront(rel(pos.jerusalem), rel(pos.bodies.get("Moon")!), ctx.forward);
      this.thread.visible = seg !== null;
      if (seg) write(this.thread, seg);
    }
    if (on("ecliptic")) write(this.ecliptic, Array.from({ length: CIRCLE }, (_, i) => sky(lonDir(i * 2))));
    if (on("moon-latitude")) {
      write(this.latN, Array.from({ length: CIRCLE }, (_, i) => sky(lonDir(i * 2, 5))));
      write(this.latS, Array.from({ length: CIRCLE }, (_, i) => sky(lonDir(i * 2, -5))));
    }
    if (on("star-flag")) {
      const d = lonDir(moonStarLon(ctx.refJd ?? ctx.jd));
      const tip = add(earth, scale(d, FLAG_KM));
      const seg = inFront(earth, tip, ctx.forward);
      this.starFlag.visible = seg !== null;
      if (seg) write(this.starFlag, seg);
      write(this.starTip, [tip]);
    }
    if (on("sun-flag")) {
      const tip = add(earth, scale(sunDir, FLAG_KM));
      const seg = inFront(earth, tip, ctx.forward);
      this.sunFlag.visible = seg !== null;
      if (seg) write(this.sunFlag, seg);
      write(this.sunTip, [tip]);
    }
    if (on("jerusalem-line")) {
      const tip = add(earth, scale(normalize(sub(rel(pos.jerusalem), earth)), FLAG_KM));
      const seg = inFront(earth, tip, ctx.forward);
      this.jerusalemLine.visible = seg !== null;
      if (seg) write(this.jerusalemLine, seg);
      write(this.jerusalemTip, [tip]);
    }
    if (on("sun-star-flag")) {
      // The Sun's direction at the reference moment, kept: the star it stood against then.
      // The EARTH frame's axes are the J2000 ecliptic, as bodyPosition's are.
      const ref = ctx.refJd ?? ctx.jd;
      const s = bodyPosition("Sun", ref);
      const e = bodyPosition("Earth", ref);
      const d = normalize(vec3(s.x - e.x, s.y - e.y, s.z - e.z));
      const tip = add(earth, scale(d, FLAG_KM));
      const seg = inFront(earth, tip, ctx.forward);
      this.sunStarFlag.visible = seg !== null;
      if (seg) write(this.sunStarFlag, seg);
      write(this.sunStarTip, [tip]);
    }
    if (on("earth-axis")) {
      // A quarter of an AU each way: a direction, drawn long enough to see from above the inner planets.
      // The pole of the clock's date (U6-AUDIT B1, S1): toward ecliptic longitude 90° now, moved by precession.
      const half = scale(earthPole(ctx.jd), 0.25 * AU_KM);
      write(this.axis, withinFar([sub(earth, half), add(earth, half)]));
    }
    if (on("season-marks")) {
      const sun = rel(pos.bodies.get("Sun")!);
      const marks = seasonMarks(civilFromJd(ctx.jd).year);
      const at = (m: (typeof marks)[number]) => add(sun, scale(vec3(m.au.x, m.au.y, m.au.z), AU_KM));
      write(this.seasonDots, withinFar(marks.filter((m) => m.kind !== "perihelion").map(at)));
      write(this.periDot, withinFar(marks.filter((m) => m.kind === "perihelion").map(at)));
    }
    if (on("molad-marker")) {
      // The molad's Moon: on the Sun's line at each molad, then turning evenly, one lap a mean month.
      const t = chalakimFromJd(ctx.jd);
      const last = jdFromChalakim(BAHARAD + Math.floor((t - BAHARAD) / MONTH) * MONTH);
      const sunLon = (Math.atan2(sunDir.y, sunDir.x) * 180) / Math.PI;
      write(this.molad, [add(earth, scale(lonDir(sunLon + (360 * (ctx.jd - last)) / SYNODIC), MOON_KM))]);
    }
    if (on("rambam-stations")) {
      // His longitudes are of date; carry them to the J2000 ecliptic the sky is drawn on (ARCHITECTURE 8).
      const r = rambamSky(...RAMBAM_EXAMPLE, ctx.stage ?? 0);
      const dir = (lon: number, lat: number) => sky(lonDir(j2000LonOf(lon, ctx.jd), lat));
      for (const [id, p] of this.rambamMarks) {
        const m = r.marks.find((x) => x.id === id);
        p.visible = m !== undefined;
        if (m) write(p, [dir(m.lonDeg, m.latDeg)]);
      }
      const lat = r.arcs.find((a) => a.id === "latitude");
      this.rambamLat.visible = lat !== undefined;
      if (lat) write(this.rambamLat, [dir(lat.fromLonDeg, lat.fromLatDeg), dir(lat.toLonDeg, lat.toLatDeg)]);
      const l1 = r.arcs.find((a) => a.id === "long1");
      this.rambamLong1.visible = l1 !== undefined;
      if (l1) write(this.rambamLong1, Array.from({ length: 64 }, (_, i) => dir(l1.fromLonDeg + ((l1.toLonDeg - l1.fromLonDeg) * i) / 63, 0)));
    }
    if (on("orbit-ribbon")) {
      // Round the Sun where it is now; each month's band where the Earth was through that month (world/calendarRibbon.ts).
      const sun = rel(pos.bodies.get("Sun")!);
      const r = ribbon();
      for (const k of this.ribbonKinds) {
        const pts: Vec3[] = [];
        r.months.forEach((m, i) => {
          if (m.kind !== k) return;
          const band = r.bands[i]!;
          for (let j = 0; j < RIBBON_SAMPLES; j++) pts.push(add(sun, scale(band[j]!, AU_KM)), add(sun, scale(band[j + 1]!, AU_KM)));
        });
        write(this.ribbonLines[k], withinFar(pts));
      }
    }
  }
}
