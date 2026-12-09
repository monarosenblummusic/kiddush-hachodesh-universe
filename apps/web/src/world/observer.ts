/**
 * The Observer (ARCHITECTURE 4.4): a place, a direction and a time. The place is an anchor plus an offset in
 * metres; a controller (Orbit, Stand, Flight) moves it. Plain TypeScript: no three, no React.
 * Every function here is pure apart from asking `ObserverWorld` for positions and frames.
 */
import { homeFrameAmongStars, type NearStar } from "./nearStars.ts";
import type { StarRef } from "./starSky.ts";
import {
  add,
  cross,
  dot,
  length,
  normalize,
  quatFromAxisAngle,
  quatFromBasis,
  quatMultiply,
  quatNormalize,
  quatRotate,
  scale,
  vec3,
  type FrameId,
  type FrameTree,
  type Position,
  type Quaternion,
  type Vec3,
} from "@khu/frames";
import { MAX_DISTANCE_M, STAR_MAX_DISTANCE_M, ZOOM_FACTOR, cameraOffset, clampDistance, clampFarDistance, clampStarDistance, flyDuration, zoom, type Orbit } from "./camera.ts";
import { BODY_RADIUS_KM, groundKind, isBodyId, type BodyId } from "@khu/ephemeris";
import type { SiteFollow } from "./frames.ts";
import { DEFAULT_DISTANCE, minDistance } from "./bodies.ts";
import { FOCI, type FocusId, type View, type ViewV2 } from "../url.ts";

export type ObjectId = string;

export type Anchor =
  | { kind: "body"; id: ObjectId; axes: "inertial" | "orbit" }
  /** `follow: "sunrise"`: the place moves along the sunrise line at `latDeg`, and `lonDeg` is where it started (JOURNEYS 4.1). */
  | { kind: "site"; body: ObjectId; latDeg: number; lonDeg: number; follow?: SiteFollow }
  | { kind: "point"; position: Position }
  | { kind: "path"; id: string };

/** `ride`: Ride along (JOURNEYS 2.2): the loop keeps the eye behind the body, looking where it goes; a drag ends it. */
export type OrbitController = { kind: "orbit"; ride?: true } & Orbit;
export type StandController = { kind: "stand"; lookAzDeg: number; lookAltDeg: number };
/** Fly (ARCHITECTURE 4.4): the throttle, −1 to 1, plus the observer's own orientation. The anchor is a free point. */
export type FlyController = { kind: "fly"; throttle: number };
export type FlightController = { kind: "flight"; from: Pose; fromDistanceM: number; to: Observer; startMs: number; durationS: number };
export type Controller = OrbitController | StandController | FlyController | FlightController;

export type Observer = {
  readonly anchor: Anchor;
  /** Metres from the anchor, in the anchor's axes (J2000 ecliptic for a body or point; east, north, up for a site). */
  readonly offsetM: Vec3;
  /** Camera axes (x right, y up, −z forward) to J2000 ecliptic axes. */
  readonly orientation: Quaternion;
  readonly fovDeg: number;
  readonly lightTime: "now" | "seen";
  readonly controller: Controller;
};

/**
 * Where the eye is and where it looks. `aim` is the look direction exactly as the renderer receives it (not
 * normalized), so the Orbit view is bit-identical to the old rig's; `forward` is the same direction, normalized.
 */
export type Pose = { position: Position; aim: Vec3; forward: Vec3; up: Vec3; orientation: Quaternion };

/** What the Observer needs from the world. */
export type ObserverWorld = {
  readonly tree: FrameTree;
  bodyAt(id: ObjectId, jd: number): Position;
  /** The frame to stand in at a place (attached on demand). */
  site(body: ObjectId, latDeg: number, lonDeg: number, follow?: SiteFollow): FrameId;
  /** U3: the frame of a star (attached on demand), and the nearest stars for the home-frame rule. */
  starFrame?(s: Pick<StarRef, "source" | "id" | "pos" | "vel">): FrameId;
  nearStars?(): readonly NearStar[];
};

export const FOV_DEG = 45;
export const EYE_HEIGHT_M = 1.7;
export const DEFAULT_LOOK = { lookAzDeg: 270, lookAltDeg: 10 } as const;
const MAX_EL = (89 * Math.PI) / 180;
export const MAX_ALT_DEG = 89.9;
/** A Stand's orientation from where it looks (east-north-up axes until posed). */
export const standOrientation = (lookAzDeg: number, lookAltDeg: number) => orientationOf(enuLook(lookAzDeg, lookAltDeg), NORTH);
const MIN_FOV_DEG = 0.5;
const MAX_FOV_DEG = 90;
const DEG = Math.PI / 180;
const NORTH: Vec3 = vec3(0, 0, 1);

/** Camera axes to ecliptic, looking along `forward` with `up` as near the top of the view as it can be. */
export function orientationOf(forward: Vec3, up: Vec3): Quaternion {
  const f = normalize(forward);
  let r = normalize(cross(f, up));
  if (length(r) === 0) r = normalize(cross(f, vec3(1, 0, 0)));
  const u = cross(r, f);
  return quatFromBasis(r, u, scale(f, -1));
}

/* ---------- making observers ---------- */

export function orbitAt(id: ObjectId, orbit: Orbit, fovDeg = FOV_DEG): Observer {
  const offsetM = cameraOffset(orbit);
  return {
    anchor: { kind: "body", id, axes: "inertial" },
    offsetM,
    orientation: orientationOf(length(offsetM) > 0 ? scale(offsetM, -1) : vec3(0, 1, 0), NORTH),
    fovDeg,
    lightTime: "now",
    controller: { kind: "orbit", distanceMeters: orbit.distanceMeters, azimuth: orbit.azimuth, elevation: orbit.elevation },
  };
}

export function standAt(
  body: ObjectId,
  latDeg: number,
  lonDeg: number,
  look: { lookAzDeg: number; lookAltDeg: number } = DEFAULT_LOOK,
  fovDeg = FOV_DEG,
  follow?: SiteFollow,
): Observer {
  return {
    anchor: follow ? { kind: "site", body, latDeg, lonDeg, follow } : { kind: "site", body, latDeg, lonDeg },
    offsetM: vec3(0, 0, EYE_HEIGHT_M),
    orientation: orientationOf(enuLook(look.lookAzDeg, look.lookAltDeg), NORTH), // in east-north-up axes until posed
    fovDeg,
    lightTime: "now",
    controller: { kind: "stand", lookAzDeg: look.lookAzDeg, lookAltDeg: look.lookAltDeg },
  };
}

/**
 * Orbit about a free point, looking the way the angles say: at zero distance where "Fly here" ends; at a distance
 * beside a star, as a link writes it (`pd`, U4).
 */
export function atPoint(position: Position, azimuth: number, elevation: number, fovDeg = FOV_DEG, distanceMeters = 0): Observer {
  return {
    anchor: { kind: "point", position },
    offsetM: distanceMeters > 0 ? cameraOffset({ distanceMeters, azimuth, elevation }) : vec3(0, 0, 0),
    orientation: orientationOf(scale(cameraOffset({ distanceMeters: 1, azimuth, elevation }), -1), NORTH),
    fovDeg,
    lightTime: "now",
    controller: { kind: "orbit", distanceMeters, azimuth, elevation },
  };
}

/**
 * U4: an Orbit handed from a body to the body's place as a free point in LOCAL, at the same angles, `distanceMeters`
 * out (past the stars' farthest). At the same distance the eye does not move: only the anchor changes.
 */
export function farOrbit(o: Observer, distanceMeters: number, w: ObserverWorld, jd: number): Observer {
  const c = o.controller.kind === "orbit" ? o.controller : { azimuth: -1.2, elevation: 0.35 };
  const id = o.anchor.kind === "body" ? o.anchor.id : o.anchor.kind === "site" ? o.anchor.body : "Sun";
  const position = o.anchor.kind === "point" ? o.anchor.position : w.tree.toFrame(w.bodyAt(id, jd), "LOCAL", jd);
  return { ...atPoint(position, c.azimuth, c.elevation, o.fovDeg, clampFarDistance(distanceMeters)), lightTime: o.lightTime };
}

/** Fly at rest at a free point, with the orientation as a link writes it: [x, y, z, w], camera axes to ecliptic. */
export function flyAt(position: Position, q: readonly [number, number, number, number], fovDeg = FOV_DEG): Observer {
  return {
    anchor: { kind: "point", position },
    offsetM: vec3(0, 0, 0),
    orientation: { x: q[0], y: q[1], z: q[2], w: q[3] },
    fovDeg,
    lightTime: "now",
    controller: { kind: "fly", throttle: 0 },
  };
}

/** ARCHITECTURE 6.5 rule 1: a version 1 view becomes Orbit at `focus`, `dist`, azimuth −1.2, elevation 0.35, 45°. */
export function observerFromV1(view: View, hasDist: boolean): Observer {
  const focus = view.focus as FocusId;
  const d = clampDistance(hasDist ? view.distanceMeters : DEFAULT_DISTANCE[focus], minDistance(focus));
  return orbitAt(focus, { distanceMeters: d, azimuth: -1.2, elevation: 0.35 });
}

/**
 * ARCHITECTURE 6.5: the Observer a link opens. Without v=2 it is observerFromV1, exactly. Orbit, and Stand on any
 * world that has ground or cloud tops, and Fly with its pos and q (U2); Stand with no site, or where there is nothing
 * to stand on, and Fly without pos and q, open Orbit.
 * In the Calculator, light time is ignored (rule 5).
 */
export function observerFromView(view: View, hasDist: boolean): Observer {
  if (view.v !== 2) return observerFromV1(view, hasDist);
  let o: Observer;
  if (view.ctl === "fly" && view.pos && view.q) {
    o = flyAt(view.pos, view.q, view.fov ?? FOV_DEG);
  } else if (view.point && (view.ctl ?? "orbit") === "orbit") {
    o = atPoint(view.point, view.az ?? -1.2, view.el ?? 0.35, view.fov ?? FOV_DEG, view.pd ?? 0);
  } else if (view.ctl === "stand" && view.site && groundKind(view.body ?? view.focus) !== null) {
    const look = view.look ? { lookAzDeg: view.look.az, lookAltDeg: view.look.alt } : DEFAULT_LOOK;
    o = standAt(view.body ?? view.focus, view.site.lat, view.site.lon, look, view.fov ?? FOV_DEG);
  } else {
    const focus: BodyId = view.body ?? view.focus;
    const want = hasDist ? view.distanceMeters : DEFAULT_DISTANCE[focus];
    // A link made out among the stars (U3) reopens there.
    const d = want > MAX_DISTANCE_M ? clampStarDistance(want) : clampDistance(want, minDistance(focus));
    o = orbitAt(focus, { distanceMeters: d, azimuth: view.az ?? -1.2, elevation: view.el ?? 0.35 }, view.fov ?? FOV_DEG);
  }
  return view.lt === true && view.mode !== "calculator" ? { ...o, lightTime: "seen" } : o;
}

/** The version 2 fields that describe an observer (where a flight ends, while it flies). */
export function linkFields(o: Observer, toLink: (p: Position) => Position = (p) => p): ViewV2 {
  const t = o.controller.kind === "flight" ? o.controller.to : o;
  const c = t.controller;
  const extra: ViewV2 = {};
  if (t.fovDeg !== FOV_DEG) extra.fov = t.fovDeg;
  if (t.lightTime === "seen") extra.lt = true;
  if (c.kind === "stand" && t.anchor.kind === "site") {
    const b = t.anchor.body;
    const body = !(FOCI as readonly string[]).includes(b) && isBodyId(b) ? { body: b } : {};
    return { v: 2, ctl: "stand", ...body, site: { lat: t.anchor.latDeg, lon: t.anchor.lonDeg }, look: { az: c.lookAzDeg, alt: c.lookAltDeg }, ...extra };
  }
  if (c.kind === "fly" && t.anchor.kind === "point") {
    const { frame, x, y, z } = toLink(t.anchor.position);
    const q = t.orientation;
    return { v: 2, ctl: "fly", pos: { frame, x, y, z }, q: [q.x, q.y, q.z, q.w], ...extra };
  }
  if (c.kind === "orbit" && t.anchor.kind === "point") {
    const { frame, x, y, z } = toLink(t.anchor.position);
    const pd = c.distanceMeters > 0 ? { pd: c.distanceMeters } : {};
    return { v: 2, ctl: "orbit", point: { frame, x, y, z }, az: c.azimuth, el: c.elevation, ...pd, ...extra };
  }
  if (c.kind === "orbit") {
    const a = t.anchor;
    const body = a.kind === "body" && !(FOCI as readonly string[]).includes(a.id) ? { body: a.id as BodyId } : {};
    return { v: 2, ctl: "orbit", ...body, az: c.azimuth, el: c.elevation, ...extra };
  }
  return { v: 2, ...extra };
}

/** Look direction in east-north-up axes; azimuth from north toward east. */
function enuLook(azDeg: number, altDeg: number): Vec3 {
  const az = azDeg * DEG;
  const alt = altDeg * DEG;
  return vec3(Math.sin(az) * Math.cos(alt), Math.cos(az) * Math.cos(alt), Math.sin(alt));
}

/* ---------- the home frame ---------- */

/** Within this many radii of a body, a free point lives in the body's own frame (ARCHITECTURE 4.4). */
export const HOME_RADII = 100;

/**
 * The home frame of a free point (ARCHITECTURE 4.4): the frame of the nearest thing, never a turning site frame.
 * In U1 the only body with a frame of its own is the Earth (EARTH, ecliptic axes); everything else is SOLAR.
 */
export function homeFrame(p: Position, w: ObserverWorld, jd: number): FrameId {
  const km = length(w.tree.relative(p, { frame: "EARTH", x: 0, y: 0, z: 0 }, jd, "EARTH")) * (w.tree.get("EARTH").unitMeters / 1000);
  if (km <= HOME_RADII * BODY_RADIUS_KM.Earth) return "EARTH";
  // U3: among the stars, SOLAR within 15,000 AU of the Sun, a star's SYS within 15,000 AU of it, then LOCAL, GALAXY.
  const starFrame = w.starFrame;
  if (!starFrame || !w.nearStars) return "SOLAR";
  return homeFrameAmongStars(p, w.nearStars(), w.tree, { ensureStar: (s) => starFrame(s) }, jd, 0);
}

/** A free point re-expressed in its home frame. */
export function atHome(p: Position, w: ObserverWorld, jd: number): Position {
  const home = homeFrame(p, w, jd);
  return p.frame === home ? p : w.tree.toFrame(p, home, jd);
}

/* ---------- where it is ---------- */

/** The anchor's frame and the anchor's place in it. */
function anchorPosition(a: Anchor, w: ObserverWorld, jd: number): Position {
  switch (a.kind) {
    case "body":
      return w.bodyAt(a.id, jd);
    case "site":
      return { frame: a.follow ? w.site(a.body, a.latDeg, a.lonDeg, a.follow) : w.site(a.body, a.latDeg, a.lonDeg), x: 0, y: 0, z: 0 };
    case "point":
      return a.position;
    case "path":
      throw new Error("path anchors arrive in U2");
  }
}

/** The pose of an observer that is not in flight. */
function restingPose(o: Observer, w: ObserverWorld, jd: number): Pose {
  const p = anchorPosition(o.anchor, w, jd);
  const off = scale(o.offsetM, 1 / w.tree.get(p.frame).unitMeters);
  const position: Position = { frame: p.frame, x: p.x + off.x, y: p.y + off.y, z: p.z + off.z };
  const c = o.controller;
  if (c.kind === "stand") {
    // East-north-up to ecliptic axes, through the site frame (EARTH has ecliptic axes).
    const toEcl = (v: Vec3) => normalize(w.tree.vectorToFrame(v, p.frame, "EARTH", jd));
    const forward = toEcl(enuLook(c.lookAzDeg, c.lookAltDeg));
    const up = toEcl(NORTH);
    return { position, aim: forward, forward, up, orientation: orientationOf(forward, up) };
  }
  // Orbit: look from the eye back at the anchor, ecliptic north up (version 1 behaviour, exactly).
  if (length(o.offsetM) > 0) {
    const aim = scale(o.offsetM, -1);
    return { position, aim, forward: normalize(aim), up: NORTH, orientation: orientationOf(aim, NORTH) };
  }
  const forward = quatRotate(o.orientation, vec3(0, 0, -1));
  return { position, aim: forward, forward, up: quatRotate(o.orientation, vec3(0, 1, 0)), orientation: o.orientation };
}

const smooth = (s: number) => s * s * (3 - 2 * s);

/** Where the observer is and where it looks, at `jd` and real time `nowMs`. */
export function observerPose(o: Observer, w: ObserverWorld, jd: number, nowMs: number): Pose {
  const c = o.controller;
  if (c.kind !== "flight") return restingPose(o, w, jd);
  const s = c.durationS === 0 ? 1 : Math.min(1, Math.max(0, (nowMs - c.startMs) / (c.durationS * 1000)));
  const end = restingPose(c.to, w, jd);
  if (s >= 1) return end;
  return flightPose(c, end, smooth(s), w, jd);
}

/**
 * How high a flight rises, in metres, so that both ends fit in the view: the distance from which a chord
 * of `chordM` fills the field of view, less what the farther end already has (ARCHITECTURE 4.4).
 */
export function arcHeight(chordM: number, fromDistanceM: number, toDistanceM: number, fovDeg: number): number {
  const fit = chordM / (2 * Math.tan(((fovDeg / 2) * Math.PI) / 180));
  return Math.max(0, fit - Math.max(fromDistanceM, toDistanceM));
}

/** Which way a flight rises: back from where it looks, square to the chord (ecliptic axes). */
function liftDirection(chord: Vec3, from: Pose, to: Pose): Vec3 {
  const u = length(chord) > 0 ? normalize(chord) : vec3(0, 0, 0);
  for (const v of [scale(add(from.forward, to.forward), -1), NORTH, vec3(1, 0, 0), vec3(0, 1, 0)]) {
    const p = add(v, scale(u, -dot(v, u)));
    if (length(p) > 1e-6 * length(v)) return normalize(p);
  }
  return NORTH;
}

/**
 * A point along a flight, `k` from 0 to 1: along the chord from the start pose to the end pose, raised by
 * `arcHeight × sin(πk)` (rise, travel, descend). In the first half the eye is held relative to the start, in
 * the second half relative to the end, so precision is best where things are close (ARCHITECTURE 4.4).
 */
function flightPose(c: FlightController, to: Pose, k: number, w: ObserverWorld, jd: number): Pose {
  const from = c.from;
  const earthUnitM = w.tree.get("EARTH").unitMeters;
  const chord = w.tree.relative(from.position, to.position, jd, "EARTH");
  const h = arcHeight(length(chord) * earthUnitM, c.fromDistanceM, length(c.to.offsetM), c.to.fovDeg) * Math.sin(Math.PI * k);
  const liftEarth = scale(liftDirection(chord, from, to), h / earthUnitM);
  const [base, other, kk] = k < 0.5 ? [from.position, to.position, k] : [to.position, from.position, 1 - k];
  const d = w.tree.relative(base, other, jd, base.frame);
  const lift = w.tree.vectorToFrame(liftEarth, "EARTH", base.frame, jd);
  const position: Position = { frame: base.frame, x: base.x + d.x * kk + lift.x, y: base.y + d.y * kk + lift.y, z: base.z + d.z * kk + lift.z };
  const forward = normalize(add(scale(from.forward, 1 - k), scale(to.forward, k)));
  const up = normalize(add(scale(from.up, 1 - k), scale(to.up, k)));
  const f = length(forward) > 0 ? forward : to.forward;
  return { position, aim: f, forward: f, up, orientation: orientationOf(f, up) };
}

/**
 * How far the eye is from what it looks at, in metres: the anchor distance, or during a flight the same
 * log-interpolation the old rig used. Drives enlargement (ARCHITECTURE 4.5), a drawing decision only.
 */
export function viewDistance(o: Observer, nowMs: number): number {
  const c = o.controller;
  if (c.kind !== "flight") return length(o.offsetM);
  const s = c.durationS === 0 ? 1 : Math.min(1, Math.max(0, (nowMs - c.startMs) / (c.durationS * 1000)));
  const to = Math.max(length(c.to.offsetM), 1);
  return Math.exp(Math.log(c.fromDistanceM) + (Math.log(to) - Math.log(c.fromDistanceM)) * smooth(s));
}

/** A finished flight becomes its target. Anything else is returned as it is. */
export function settle(o: Observer, nowMs: number): Observer {
  const c = o.controller;
  if (c.kind === "flight" && nowMs >= c.startMs + c.durationS * 1000) return c.to;
  return o;
}

/* ---------- moving it ---------- */

export type Input = { kind: "drag"; dx: number; dy: number } | { kind: "zoom"; steps: number };

function withOrbit(o: Observer, orbit: Orbit, ride?: true): Observer {
  const offsetM = cameraOffset(orbit);
  return {
    ...o,
    offsetM,
    // At zero distance (a point you flew to) the angles turn the view itself.
    orientation: orientationOf(scale(length(offsetM) > 0 ? offsetM : cameraOffset({ ...orbit, distanceMeters: 1 }), -1), NORTH),
    controller: { kind: "orbit", distanceMeters: orbit.distanceMeters, azimuth: orbit.azimuth, elevation: orbit.elevation, ...(ride ? { ride } : {}) },
  };
}

/** Ride along: the loop turns the orbit each frame to keep the eye behind the body (JOURNEYS 2.2). */
export function rideTo(o: Observer, angles: { azimuth: number; elevation: number }): Observer {
  const c = o.controller;
  if (c.kind !== "orbit" || !c.ride) return o;
  return withOrbit(o, { ...c, ...angles }, true);
}

const anchorMin = (a: Anchor) => (a.kind === "body" && a.id in DEFAULT_DISTANCE ? minDistance(a.id as BodyId) : undefined);

/** Turn camera axes by yaw (about its up), pitch (about its right) and roll (about its forward), radians. */
export function turnCamera(q: Quaternion, yawRad: number, pitchRad: number, rollRad: number): Quaternion {
  let r = q;
  if (yawRad !== 0) r = quatMultiply(r, quatFromAxisAngle(vec3(0, 1, 0), yawRad));
  if (pitchRad !== 0) r = quatMultiply(r, quatFromAxisAngle(vec3(1, 0, 0), pitchRad));
  if (rollRad !== 0) r = quatMultiply(r, quatFromAxisAngle(vec3(0, 0, -1), rollRad));
  return quatNormalize(r);
}

/** One input applied by the observer's controller (ARCHITECTURE 4.4). The same arithmetic as controls.ts. */
export function stepObserver(o: Observer, input: Input, w: ObserverWorld, jd?: number): Observer {
  const c = o.controller;
  if (c.kind === "orbit") {
    if (input.kind === "drag") {
      return withOrbit(o, { ...c, azimuth: c.azimuth - input.dx * 0.005, elevation: Math.max(-MAX_EL, Math.min(MAX_EL, c.elevation + input.dy * 0.005)) });
    }
    // Out among the stars (past 670 AU, U3) a scroll moves on from where you are, down to 670 AU at most.
    const want = c.distanceMeters * ZOOM_FACTOR ** input.steps;
    // U4: about a free point it goes on out to the edge of the observable universe; about a body it stops at the
    // stars' farthest, and a scroll out from there hands the anchor to the body's place as a free point (the eye stays).
    if (c.distanceMeters > MAX_DISTANCE_M && o.anchor.kind === "point") return withOrbit(o, { ...c, distanceMeters: clampFarDistance(want) }, c.ride);
    if (c.distanceMeters >= STAR_MAX_DISTANCE_M && want > STAR_MAX_DISTANCE_M && jd !== undefined) return farOrbit(o, want, w, jd);
    const d = c.distanceMeters > MAX_DISTANCE_M ? clampStarDistance(want) : zoom(c.distanceMeters, input.steps, anchorMin(o.anchor));
    return withOrbit(o, { ...c, distanceMeters: d }, c.ride);
  }
  if (c.kind === "stand") {
    if (input.kind === "drag") {
      const k = 0.1 * (o.fovDeg / FOV_DEG); // degrees per pixel, finer through the telescope
      const lookAzDeg = (((c.lookAzDeg - input.dx * k) % 360) + 360) % 360;
      const lookAltDeg = Math.max(-MAX_ALT_DEG, Math.min(MAX_ALT_DEG, c.lookAltDeg + input.dy * k));
      return { ...o, controller: { kind: "stand", lookAzDeg, lookAltDeg }, orientation: orientationOf(enuLook(lookAzDeg, lookAltDeg), NORTH) };
    }
    return { ...o, fovDeg: Math.max(MIN_FOV_DEG, Math.min(MAX_FOV_DEG, o.fovDeg * 1.15 ** input.steps)) };
  }
  if (c.kind === "fly") {
    // A drag turns the view, finer through a narrow field; a zoom changes the field of view, as in Stand.
    if (input.kind === "drag") {
      const k = (0.1 * DEG * o.fovDeg) / FOV_DEG;
      return { ...o, orientation: turnCamera(o.orientation, -input.dx * k, -input.dy * k, 0) };
    }
    return { ...o, fovDeg: Math.max(MIN_FOV_DEG, Math.min(MAX_FOV_DEG, o.fovDeg * 1.15 ** input.steps)) };
  }
  // In flight: a drag turns the view the flight will end in; a zoom waits for the end (as the old rig did).
  if (input.kind === "zoom") return o;
  return { ...o, controller: { ...c, to: stepObserver(c.to, input, w, jd) } };
}

/** The observer's distance from its anchor, in metres. */
const anchorDistance = (o: Observer) => length(o.offsetM);

/** A flight from the observer's current pose to `target` (ARCHITECTURE 4.4; flag M3). */
export function startFlight(current: Observer, target: Observer, w: ObserverWorld, jd: number, nowMs: number, reduceMotion: boolean): Observer {
  const from = observerPose(current, w, jd, nowMs);
  const to = restingPose(target, w, jd);
  const sepM = length(w.tree.relative(from.position, to.position, jd, "EARTH")) * 1000;
  // From the live view distance: a flight started in mid-air continues from where it is (M3).
  const fromDist = Math.max(viewDistance(current, nowMs), 1);
  const toDist = Math.max(anchorDistance(target), 1);
  const durationS = flyDuration(Math.min(toDist, fromDist), Math.max(toDist, fromDist, sepM), reduceMotion);
  if (durationS === 0) return target;
  return { ...target, controller: { kind: "flight", from, fromDistanceM: fromDist, to: target, startMs: nowMs, durationS } };
}

/** Fly to a body, keeping the present viewing angles, to the body's default distance (FocusBar, "Fly to"). */
export function flyToBody(current: Observer, id: BodyId, w: ObserverWorld, jd: number, nowMs: number, reduceMotion: boolean): Observer {
  const base = current.controller.kind === "flight" ? current.controller.to : current;
  const angles = base.controller.kind === "orbit" ? base.controller : { azimuth: -1.2, elevation: 0.35 };
  const target = orbitAt(id, { distanceMeters: clampDistance(DEFAULT_DISTANCE[id], minDistance(id)), azimuth: angles.azimuth, elevation: angles.elevation }, base.fovDeg);
  return startFlight(current, target, w, jd, nowMs, reduceMotion);
}

/** Names that are used by tests and the HUD. */
export const observerAnchorId = (o: Observer): ObjectId | null => {
  const a = (o.controller.kind === "flight" ? o.controller.to : o).anchor;
  return a.kind === "body" ? a.id : a.kind === "site" ? a.body : null;
};
