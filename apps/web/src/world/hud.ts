/**
 * The HUD's values (ARCHITECTURE 6.6, JOURNEYS 3) for what exists in U1: where you are, the thread home, and the
 * honesty tag. Pure apart from reading the cached ephemeris; published by the one publisher (state/publisher.ts).
 */
import { AU_M, PC_M, cross, dot, length, normalize, vec3, type Position, type Vec3 } from "@khu/frames";
import { SYS_RADIUS_AU, starPositionPc, type NearStar } from "./nearStars.ts";
import type { StarRef } from "./starSky.ts";
import { deepTag } from "./deepTime.ts";
import { BODY_IDS, BODY_TABLE, JERUSALEM, constellationOf, bodyTag, groundKind, isBodyId, rotationSource, sunriseLongitude, type BodyId } from "@khu/ephemeris";
import { observerAnchorId, observerPose, type Observer, type ObserverWorld } from "./observer.ts";
import { drawnPositionsAt, positionsAt, tree } from "./world.ts";
import { occultersFor } from "./shadows.ts";
import { MIN_ALPHA, solarPlacements } from "./solar.ts";
import { DEFAULT_DISTANCE } from "./bodies.ts";
import type { DataQuality } from "./clock.ts";
import type { Shown } from "./pick.ts";
import type { Mode } from "../url.ts";

const C_M_S = 299_792_458;
/** Within this of the hilltop the thread has no length and the HUD says "Home" (JOURNEYS 3.3). */
export const HOME_RADIUS_M = 1000;
/** "Above" a world while closer than this many radii to its surface (flag U1-A8). */
const ABOVE_RADII = 10;
/** "Inside a planet's system" while closer to it than this share of its distance from the Sun (about the Earth's Hill sphere; flag U1-A8). */
const SYSTEM_SHARE = 0.01;
/**
 * The body you orbit is named while you are within this many times its default viewing distance, even outside
 * its system by SYSTEM_SHARE (audit S2: the opening view, the Earth at 1.6 million km, is outside 0.01 AU).
 */
const ANCHOR_REACH = 2;
/** A site within this of Jerusalem's, in degrees (about a kilometre), is the named site. */
const SITE_DEG = 0.01;

export type Where = {
  key: "hud.where.site" | "hud.where.latLon" | "hud.where.above" | "hud.where.from" | "hud.where.fromSun" | "hud.where.fromStar" | "hud.where.toward" | "hud.where.galaxy";
  /** For "hud.where.galaxy": metres above the plane of the Milky Way (negative below). */
  heightM?: number;
  /** For "hud.where.toward": the constellation the direction from the Sun to you falls in. */
  constellation?: string;
  /** For "hud.where.fromStar": the nearest star. */
  star?: StarRef;
  world?: string;
  site?: string;
  latDeg?: number;
  lonDeg?: number;
  distanceM?: number;
};

const radiusM = (id: string) => BODY_TABLE[id as BodyId].radiusKm * 1000;
const distM = (eye: Position, id: string, jd: number) =>
  length(tree.relative(eye, positionsAt(jd).bodies.get(id as BodyId)!, jd, "EARTH")) * tree.get("EARTH").unitMeters;
/** Worlds the HUD may say you are near or inside the system of: planets, dwarf planets and moons. */
const WORLDS = BODY_IDS.filter((id) => ["planet", "dwarf", "moon"].includes(BODY_TABLE[id].kind));

/** Where the eye at `eye` is, told from `anchorId` where that makes sense (JOURNEYS 3.2). */
export function whereFrom(anchorId: string | null, eye: Position, jd: number): Where {
  // A moon's system share is its planet's.
  const host = (id: string): BodyId => (BODY_TABLE[id as BodyId].parent ?? id) as BodyId;
  const sunDist = (id: string) => distM(positionsAt(jd).bodies.get(host(id))!, "Sun", jd);
  const describe = (id: string, anchored = false): Where | null => {
    if (!isBodyId(id) || !positionsAt(jd).bodies.has(id)) return null;
    const d = distM(eye, id, jd);
    const r = radiusM(id);
    if (d - r < ABOVE_RADII * r) return { key: "hud.where.above", world: id, distanceM: Math.max(0, d - r) };
    if (id === "Sun") return null;
    const reach = Math.max(SYSTEM_SHARE * sunDist(id), anchored ? ANCHOR_REACH * (DEFAULT_DISTANCE[id as keyof typeof DEFAULT_DISTANCE] ?? 0) : 0);
    if (d < reach) return { key: "hud.where.from", world: id, distanceM: d };
    return null;
  };
  const fromAnchor = anchorId ? describe(anchorId, true) : null;
  if (fromAnchor) return fromAnchor;
  // Near nothing you were anchored to: the nearest world that you are close to or inside the system of, else the Sun.
  let best: Where | null = null;
  for (const id of WORLDS) {
    const w = describe(id);
    if (w && (!best || w.distanceM! < best.distanceM!)) best = w;
  }
  return best ?? { key: "hud.where.fromSun", distanceM: distM(eye, "Sun", jd) };
}

/** `whereAmI(observer, jd)` of ARCHITECTURE 6.6. */
export function whereAmI(o: Observer, w: ObserverWorld, jd: number, nowMs: number): Where {
  const a = (o.controller.kind === "flight" ? null : o.anchor) ?? null;
  if (a?.kind === "site") {
    if (a.body === "Earth" && Math.abs(a.latDeg - JERUSALEM.lat) < SITE_DEG && Math.abs(a.lonDeg - JERUSALEM.lon) < SITE_DEG)
      return { key: "hud.where.site", world: a.body, site: "Jerusalem" };
    // On the sunrise line the place moves with the line (U2-AUDIT S5); the link still holds where it started (U2-A8).
    const lonDeg = a.follow === "sunrise" && isBodyId(a.body) ? sunriseLongitude(a.body, a.latDeg, jd) : a.lonDeg;
    return { key: "hud.where.latLon", world: a.body, latDeg: a.latDeg, lonDeg };
  }
  const eye = observerPose(o, w, jd, nowMs).position;
  const here = whereFrom(observerAnchorId(o), eye, jd);
  // Out among the stars (past the Sun's 15,000 AU, ARCHITECTURE 4.4) the nearest star is the reference.
  if (here.key === "hud.where.fromSun" && here.distanceM! > SYS_RADIUS_AU * AU_M && w.nearStars) {
    const p = tree.toFrame(eye, "LOCAL", jd);
    let best: { s: NearStar; d: number } | null = null;
    for (const s of w.nearStars()) {
      const q = starPositionPc(s, jd);
      const d = Math.hypot(q[0] - p.x, q[1] - p.y, q[2] - p.z) * PC_M;
      if (!best || d < best.d) best = { s, d };
    }
    // Within a star's own 15,000 AU, that star; elsewhere light-years from the Sun, toward the constellation (JOURNEYS 3.2).
    if (best && best.d < SYS_RADIUS_AU * AU_M) {
      const s = best.s;
      return { key: "hud.where.fromStar", star: { source: s.source, id: s.id, key: s.key ?? "", pos: s.pos, vel: s.vel, absMag: s.absMag, bv: s.bv }, distanceM: best.d };
    }
  }
  // Out in the Galaxy (U4): the distance from the Sun and the height above the plane of the Milky Way.
  if (here.key === "hud.where.fromSun" && here.distanceM! > GALAXY_HUD_FROM_PC * PC_M) {
    const g = tree.toFrame(eye, "GALAXY", jd);
    return { key: "hud.where.galaxy", distanceM: here.distanceM!, heightM: heightAbovePlanePc([g.x, g.y, g.z]) * PC_M };
  }
  if (here.key === "hud.where.fromSun" && here.distanceM! > SYS_RADIUS_AU * AU_M) {
    const p = tree.toFrame(eye, "LOCAL", jd);
    return { key: "hud.where.toward", constellation: constellationOf(vec3(p.x, p.y, p.z)), distanceM: here.distanceM! };
  }
  return here;
}

export type ThreadHome = { distanceM: number; lightTimeS: number; atHome: boolean; asSeen: boolean; home: Position };

/**
 * The thread home: from the eye to the hilltop, the TOPO origin (ARCHITECTURE 6.3). With light-time set to
 * "as you would see it" it ends where you see the hilltop, where its light left it (JOURNEYS 3.3, "as seen").
 */
export function threadHome(eye: Position, jd: number, lightTime: "now" | "seen" = "now"): ThreadHome {
  const km = tree.get("EARTH").unitMeters;
  const hill: Position = { frame: "TOPO", x: 0, y: 0, z: 0 };
  let home = hill;
  if (lightTime === "seen") {
    // The hilltop at jd − τ, held still in SOLAR, where τ is its own light-time to the eye (two rounds are enough).
    let tau = 0;
    for (let i = 0; i < 3; i++) {
      const p = tree.toFrame(hill, "SOLAR", jd - tau / 86400);
      home = { frame: "SOLAR", x: p.x, y: p.y, z: p.z };
      tau = (length(tree.relative(eye, home, jd, "EARTH")) * km) / C_M_S;
    }
  }
  const d = length(tree.relative(eye, home, jd, "EARTH")) * km;
  return { distanceM: d, lightTimeS: d / C_M_S, atHome: d < HOME_RADIUS_M, asSeen: lightTime === "seen", home };
}

export const TAG_ORDER = ["real", "approximate", "model", "illustration"] as const;
export type Tag = (typeof TAG_ORDER)[number];
/** One thing drawn, with its tag and why it has that tag (an i18n key under hud.why). */
export type HonestyItem = { id: string; tag: Tag; why: string };
export type HonestyTag = { tag: Tag; list: { tag: Tag; why: string; ids: string[] }[] };

/** The weakest wins; the list groups the items weakest first (JOURNEYS 3.5). */
export function honestyTag(items: readonly HonestyItem[]): HonestyTag {
  const list: HonestyTag["list"] = [];
  for (const i of items) {
    const g = list.find((x) => x.tag === i.tag && x.why === i.why);
    if (g) g.ids.push(i.id);
    else list.push({ tag: i.tag, why: i.why, ids: [i.id] });
  }
  list.sort((a, b) => TAG_ORDER.indexOf(b.tag) - TAG_ORDER.indexOf(a.tag));
  return { tag: list[0]?.tag ?? "real", list };
}

/**
 * Does a disc (a direction and an angular radius) reach into the frame that `s` drew? Each of the four sides of the
 * view is a plane through the eye; the disc is out only if it lies wholly outside one of them, or wholly behind the
 * eye. A large disc off to one side, such as a world below you, counts as soon as its limb enters (U2-AUDIT B2).
 * At a corner this can count a disc that just misses; for a tag that errs towards the weaker label.
 */
function onScreen(s: Shown, dir: Vec3, angularRadius: number): boolean {
  const f = normalize(s.look);
  let right = cross(f, s.up ?? vec3(0, 0, 1));
  if (length(right) < 1e-12) right = cross(f, vec3(1, 0, 0));
  right = normalize(right);
  const u = cross(right, f);
  const reach = Math.sin(Math.min(angularRadius, Math.PI / 2));
  if (angularRadius >= Math.PI / 2) return true; // inside the sphere's horizon: it surrounds you
  if (dot(dir, f) <= -reach) return false;
  const v = Math.atan(Math.tan(((s.fovDeg / 2) * Math.PI) / 180));
  const h = Math.atan(Math.tan(v) * (s.width / s.height));
  const sides: Vec3[] = [];
  for (const [axis, half] of [[right, h], [u, v]] as const) {
    for (const sign of [1, -1]) {
      const n = vec3(f.x * Math.sin(half) - sign * axis.x * Math.cos(half), f.y * Math.sin(half) - sign * axis.y * Math.cos(half), f.z * Math.sin(half) - sign * axis.z * Math.cos(half));
      sides.push(n);
    }
  }
  return sides.every((n) => dot(dir, n) >= -reach);
}

/** Overlays that are not real data: the molad's even Moon is a Model, the exaggerated oval an Illustration. */
export const OVERLAY_TAGS: Readonly<Record<string, { tag: Tag; why: string }>> = {
  "molad-marker": { tag: "model", why: "moladMarker" },
  "orbit-oval": { tag: "illustration", why: "orbitOval" },
  // Journey 1 beats 2 to 4 (JOURNEYS 6): at the speed of light the view would be distorted, and that is not drawn.
  "light-ride": { tag: "illustration", why: "lightRide" },
  // Phase 4, Lesson 4: drawings for the story. The places are approximate (the beacon sites are debated).
  "witness-map": { tag: "illustration", why: "witnessMap" },
  court: { tag: "illustration", why: "witnessSketches" },
  beacons: { tag: "illustration", why: "beaconSites" },
  messengers: { tag: "illustration", why: "messengers" },
  // Lesson 5: a diagram not to scale, and a model of another tilt (P4-A4).
  "tekufah-orbit": { tag: "illustration", why: "orbitDiagram" },
  "tilt-model": { tag: "model", why: "tiltModel" },
  // Lesson 6: calendars that are not the real one.
  "calendar-ribbon": { tag: "model", why: "moonOnlyCalendar" },
  "leap-game": { tag: "model", why: "leapGame" },
  "calendar-designer": { tag: "model", why: "calendarDesigner" },
  "three-ribbons": { tag: "model", why: "threeRibbons" },
  "three-signs": { tag: "illustration", why: "threeSigns" },
  "day-designer": { tag: "model", why: "calendarDesigner" },
  "pole-circle": { tag: "model", why: "poleCircle" },
  // Lesson 8, beat 3: the calendar with a gate taken out never ran (PHASE4-AUDIT S5).
  "gate-removed": { tag: "model", why: "gateRemoved" },
  // Lesson 10, beat 6 (Phase 4b): real dates on the real orbit, the coil widened to lay the years side by side.
  "orbit-ribbon": { tag: "model", why: "orbitRibbon" },
};

const pixelsPerRadianOf = (s: Shown) => s.height / 2 / Math.tan(((s.fovDeg / 2) * Math.PI) / 180);

/** A body drawn at true size: its tag from the body table (ARCHITECTURE 6.6). */
function bodyItem(id: BodyId, jd: number, data: Tag): HonestyItem {
  const kind = BODY_TABLE[id].kind;
  if (kind === "spacecraft") return { id, tag: "real", why: "horizonsTable" };
  const b = bodyTag(id, jd);
  if (b.tag === "real-approx") return { id, tag: "approximate", why: kind === "small" || (kind === "dwarf" && id !== "Pluto") ? "twoBody" : "ephemeris" };
  if (b.tag === "model") return { id, tag: "model", why: b.note === "place-approximate" ? "fittedMoonPlace" : "fittedMoon" };
  if (b.tag === "illustration") return { id, tag: "illustration", why: "fittedMoonOutside" };
  return { id, tag: data, why: "ephemeris" };
}

/** What `s` showed, each with its tag (ARCHITECTURE 6.6's table, for the things U1 draws). */
/** Saturn's ring reach in Saturn radii (render/rings.ts SATURN_RINGS, A ring outer edge 136,775 km ÷ 58,232 km). */
import { RIM_MIN_PX, RIM_WORLDS, rimFade } from "./air.ts";
import { heightAbovePlanePc } from "./milkyWay.ts";

export const RING_REACH_SATURN = 136_775 / 58_232;

/** A body is drawn with the eclipse factor and planetshine from this radius in pixels (render/layers). */
export const ECLIPSE_MIN_PX = 2;

/**
 * Planetshine shows where a moon's night side faces the eye: at least a twentieth of the disc you see is unlit
 * (phase angle over 26°). `rel`: eye to moon; `sun`: moon to Sun, both in EARTH axes.
 */
function nightSideShown(id: BodyId, rel: Vec3, sun: Vec3): boolean {
  if (BODY_TABLE[id].kind !== "moon") return false;
  const toEye = normalize(vec3(-rel.x, -rel.y, -rel.z));
  const cosPhase = dot(toEye, normalize(sun));
  return (1 - cosPhase) / 2 >= 0.05;
}

/** Below this drawn radius, pixels, a body's enlargement cannot be seen, so it is not called larger than life (U4). */
export const ENLARGED_MIN_PX = 0.5;

export function honestyItems(s: Shown, quality: DataQuality): HonestyItem[] {
  const auM = tree.get("SOLAR").unitMeters;
  const data: Tag = quality === "real" ? "real" : quality === "approximate" ? "approximate" : "illustration";
  const out: HonestyItem[] = [];
  const standingOn = s.standingOn ?? (s.standingOnEarth ? "Earth" : null);
  // The Earth's drawn radius, pixels, when it is on screen (-1 if not): its air is listed only where it shows (U4 audit S2).
  let earthPx = -1;
  // The worlds that pass the on-screen test: only their surfaces count (V1A-AUDIT B1).
  const onScreenIds = new Set<string>();
  for (const p of solarPlacements(s.eye, s.jd, { ...s.factors, pixelsPerRadian: pixelsPerRadianOf(s) })) {
    if (p.id === standingOn) continue;
    // Under deep time only the Sun is drawn of the Solar System (ARCHITECTURE 3.2).
    if (s.deepYears && p.id !== "Sun") continue;
    const trueScale = (p.id === "Earth" || p.id === "Moon") && s.factors.earthMoonWeight >= 0.5;
    if (!trueScale && p.alpha <= MIN_ALPHA) continue;
    const d = length(p.rel);
    if (d === 0) continue;
    const ground = p.id === "Moon" && (s.moonGround ?? 1) > 1;
    const drawnM = (trueScale ? radiusM(p.id) : p.radius * auM) * (ground ? s.moonGround! : 1);
    if (!onScreen(s, normalize(p.rel), Math.asin(Math.min(1, drawnM / (d * auM))))) continue;
    onScreenIds.add(p.id);
    // Larger than life only where it shows: a disc under half a pixel is drawn as a point of light, whatever its
    // factor (U4: an Orbit about a point thousands of light-years out keeps the Solar System in view, far below a pixel).
    const enlarged = drawnM > radiusM(p.id) * 1.05 && (drawnM / (d * auM)) * pixelsPerRadianOf(s) >= ENLARGED_MIN_PX;
    // Under deep time with the Sun's lap drawn, the Sun is shown at its place on the lap, a Model (U4 audit S2).
    const onLap = p.id === "Sun" && !!s.deepYears && s.sunLap === true;
    out.push(ground ? { id: p.id, tag: "illustration", why: "moonGround" } : enlarged ? { id: p.id, tag: "illustration", why: "enlarged" } : onLap ? { id: "Sun", tag: "model", why: "sunLap" } : bodyItem(p.id, s.jd, data));
    // Saturn's rings: their radii are sourced, how much light they let through is not yet (ARCHITECTURE 5.7).
    const radiusPx = (drawnM / (d * auM)) * pixelsPerRadianOf(s);
    if (p.id === "Earth") earthPx = radiusPx;
    if (p.id === "Saturn" && radiusPx * RING_REACH_SATURN >= 2) out.push({ id: "rings", tag: "illustration", why: "rings" });
    // The `rim` glow of a world's air (ARCHITECTURE 5.6), drawn by eye.
    if (RIM_WORLDS[p.id] && radiusPx >= RIM_MIN_PX && rimFade((d * auM) / drawnM) > 0) out.push({ id: p.id, tag: "illustration", why: "airGlow" });
    // Eclipse shadows and planetshine are drawn on a body of 2 px or more (render/shade.ts); both are Models (6.6).
    if (radiusPx >= ECLIPSE_MIN_PX) {
      const pos = drawnPositionsAt(s.jd).bodies;
      const o = occultersFor(p.id, s.jd, (b) => pos.get(b));
      if (o && o.occulters.length > 0) out.push({ id: p.id, tag: "model", why: "eclipseShadow" });
      if (o && nightSideShown(p.id, p.rel, o.sun)) out.push({ id: p.id, tag: "model", why: "planetshine" });
    }
  }
  // The ground of another world (U2): a plain sphere, the cloud tops of a giant, or a moon turned by assumption.
  if (standingOn && standingOn !== "Earth" && isBodyId(standingOn)) {
    if (groundKind(standingOn) === "cloudTops") out.push({ id: "ground", tag: "illustration", why: "cloudTops" });
    else {
      if (rotationSource(standingOn) === "tidal") out.push({ id: "ground", tag: "model", why: "tidalTurn" });
      out.push({ id: "ground", tag: "illustration", why: "plainGround" });
    }
  }
  // Fly above the speed of light: a camera move, not a trip (ARCHITECTURE 1.2 row 14).
  if ((s.speedC ?? 0) > 1) out.push({ id: "fly", tag: "illustration", why: "fasterThanLight" });
  // Real dark adaptation takes many minutes; the app compresses it into seconds (ARCHITECTURE 5.5).
  if (s.adapting) out.push({ id: "eye", tag: "illustration", why: "adapting" });
  // The sky of the ground view is version 1's gradient (ARCHITECTURE 5.6); a star's place today is Real data (6.6).
  if (s.skyGradient) out.push({ id: "sky", tag: "illustration", why: "gradient" });
  // On the mid and high tiers the Earth's air is `scattering`, a Model (5.6): from the ground, and from space.
  if (s.skyScattering) out.push({ id: "sky", tag: "model", why: "scattering" });
  if (s.earthAir && earthPx >= RIM_MIN_PX) out.push({ id: "Earth", tag: "model", why: "scattering" });
  // V1: a world's surface map, once loaded and wide enough to show (ARCHITECTURE 6.6, the surface rows).
  // The layers report the maps they drew; a world off screen, behind the eye or hidden by deep time does not count.
  for (const m of s.surfaces ?? []) if (onScreenIds.has(m.id)) out.push({ id: m.id, tag: m.tag, why: m.why });
  if (s.earthHaze && onScreenIds.has("Earth")) out.push({ id: "Earth", tag: "illustration", why: "airHaze" });
  // U3: from the tiles of HYG and Gaia, from wherever you are; a star's place within 100,000 years is Real data.
  if (s.starsShown) out.push({ id: "stars", tag: "real", why: s.starTiles ? "starTiles" : "catalogue" });
  if (s.starDisc) out.push({ id: "stars", tag: s.starDisc, why: "starRadius" });
  // Another star's planets: orbit sizes are data, every picture of the planets is an Illustration (ARCHITECTURE 9).
  if (s.exoplanets) out.push({ id: "exoplanets", tag: "illustration", why: "exoplanets" });
  // U4: the galaxies' directions are catalogue data; away from home, the places of those found by redshift are a Model.
  if (s.galaxies) out.push({ id: "galaxies", tag: "real", why: "galaxyCatalogues" });
  if (s.galaxies === "placesModel") out.push({ id: "galaxies", tag: "model", why: "redshiftPlaces" });
  if (s.universeEdge) out.push({ id: "universeEdge", tag: "model", why: "universeEdge" });
  // U4: the Milky Way is a seeded model; nobody has seen it from outside (ARCHITECTURE 9).
  if (s.milkyWay) out.push({ id: "milkyWay", tag: "model", why: "milkyWay" });
  // Deep time: the stars' straight lines and the long-term precession, Model to ±100,000 years (ARCHITECTURE 3.2).
  const deep = deepTag(s.deepYears ?? 0);
  if (deep) out.push({ id: "deepTime", tag: deep, why: "deepTime" });
  // U5: the asteroids on two-body orbits; far from their elements' epoch, an Illustration (world/asteroids.ts).
  if (s.asteroids) out.push({ id: "asteroids", tag: s.asteroids, why: s.asteroids === "approximate" ? "twoBodyBelt" : "beltFarEpoch" });
  // U5: the comets' heads on two-body orbits (drawn only near their elements' epoch); their tails and the Perseids'
  // stream are drawn to show the idea, an Illustration (world/comets.ts).
  // V2-DESIGN D11: a brightness continued past its formula's published range is a Model (ARCHITECTURE 6.6).
  for (const id of s.brightnessExtrapolated ?? []) if (onScreenIds.has(id)) out.push({ id, tag: "model", why: "brightnessExtrapolated" });
  if (s.comets?.heads) out.push({ id: "comets", tag: "approximate", why: "twoBodyComets" });
  // Only orbit lines (every comet far from its elements' date): the lines are no longer where the orbits are (audit S6a).
  else if (s.comets?.orbits) out.push({ id: "comets", tag: "illustration", why: "staleCometOrbits" });
  if (s.comets?.tails) out.push({ id: "cometTails", tag: "illustration", why: "cometTails" });
  if (s.comets?.stream) out.push({ id: "meteorStream", tag: "illustration", why: "meteorStream" });
  // Overlays that draw something other than the real sky carry their own tag.
  for (const id of s.overlays ?? []) {
    const o = OVERLAY_TAGS[id];
    if (o) out.push({ id, tag: o.tag, why: o.why });
  }
  return out;
}

/** Past this distance from the Sun (parsecs, where LOCAL ends, ARCHITECTURE 4.4) the HUD speaks of the Galaxy. */
export const GALAXY_HUD_FROM_PC = 1000;

export type Hud = { where: Where; home: ThreadHome | null };

/** The HUD's place values for an Observer; the thread is hidden in the Calculator (JOURNEYS 2.7). */
export function hudAt(o: Observer, w: ObserverWorld, jd: number, nowMs: number, mode: Mode): Hud {
  return { where: whereAmI(o, w, jd, nowMs), home: mode === "calculator" ? null : threadHome(observerPose(o, w, jd, nowMs).position, jd) };
}
