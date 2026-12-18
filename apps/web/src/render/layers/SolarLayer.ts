/**
 * Layer 3, Solar System (ARCHITECTURE 4.3). Frame SOLAR, units of AU, drawn
 * relative to the camera. Bodies are enlarged by default (4.5); the Earth and
 * Moon here fade in only as the Earth–Moon layer fades out.
 */
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  LineBasicMaterial,
  LineLoop,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  Points,
  PointsMaterial,
  Quaternion,
  RingGeometry,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  DoubleSide,
  Vector3,
} from "three";
import { length as vlen, normalize as vnorm, sub, toLayer, type Position, type Vec3 } from "@khu/frames";
import { BODY_TABLE, ORBITAL_PERIOD_DAYS, PLANETS, bodyPosition, orientation, rotationSource, type BodyId } from "@khu/ephemeris";
import type { LayerItem } from "../../world/camera.ts";
import { MIN_ALPHA, SOLAR_BODIES, solarPlacements } from "../../world/solar.ts";
import i18n from "i18next";
import { drawn, drawnPositionsAt, positionsAt, tree } from "../../world/world.ts";
import { echoText, seenFrom } from "../../world/lightTime.ts";
import { quatToThree, toThree } from "../toThree.ts";
import { HEIGHT_MAP, dressRelief } from "../relief.ts";
import { withRelief, type ReliefUniforms } from "../materials/relief.ts";
import { COLOUR_MAP, MAP_MIN_PX, MOON_MAP_MIN_PX, isLumaMap, lumaTarget, lumaTinted, lumaTint, mapTint, meanColour, ringProfileFiles, surfaceIndex, surfaceTexture, wantedSize, withLumaTint } from "../surfaces.ts";
import type { WebGLRenderer } from "three";
import { CometLayer, type View } from "./comets.ts";
import { setEclipse } from "../materials/eclipse.ts";
import { withBody, type BodyUniforms } from "../materials/body.ts";
import { WHITE, discness, exposedOverThreshold, type LitDisc } from "../exposure.ts";
import { EARTH_MAP_SCALE, lawK, lawL, lawOf, phaseGain, albedoColour, albedoLumaTint, albedoTint, bodyE, mapLuminance, phaseAngleDeg, reflectanceScale, sunLuxAt } from "../../world/bodyLight.ts";
import { EARTH_PLAIN } from "./EarthMoonLayer.ts";
import { eclipseState, pointSunSeen, shineWhiteOf } from "../shade.ts";

/** V1b step 6: a moon's planetshine for the floor, when it has one. */
const shineOf = (b: BodyId, jd: number): { shineWhite?: number } => {
  const w = shineWhiteOf(b, jd);
  return w === undefined ? {} : { shineWhite: w };
};
// Below this many pixels across, a body's eclipse factor is not worth computing; the honesty tag uses the same rule.
import { ECLIPSE_MIN_PX } from "../../world/hud.ts";
import { RING_OLD_B_LUM, RING_PROFILE_IN_KM, RING_PROFILE_OUT_KM, RING_REACH, RING_STRIP_B_LUM, saturnRingNormal } from "../rings.ts";
import { standInProfile, withRingFace, withRingShadow, type RingFaceUniforms, type RingProfile, type RingShadowUniforms } from "../materials/rings.ts";
import { RIM_SCALE, rimMaterial } from "../materials/rim.ts";
import { sunMaterial, type SunUniforms } from "../materials/sun.ts";
import { glareMesh } from "../materials/glare.ts";
import { bodyPoint, glareRadiusPx, glareShown, pointColour, sunPeak } from "../../world/points.ts";
import { pointerMaterial } from "../materials/pointer.ts";
import { starMaterial } from "../materials/stars.ts";
import { brightnessAt } from "../eye.ts";
import { starColour } from "../starColour.ts";
import { discInRect, type ViewBasis } from "../discView.ts";
import { sunMagnitude } from "@khu/sky";
import { RIM_MIN_PX, RIM_WORLDS, rimFade, sunDisplay } from "../../world/air.ts";
import type { LabelPoint } from "../labels.ts";
import { BeltPoints } from "./belt.ts";
import { ASTEROIDS_PER_TIER, LABELLED_ASTEROIDS, beltState, liveBeltPlaces, type BeltPlacesLive, type BeltTag } from "../../world/asteroids.ts";
import { asteroidFile, asteroidInfo } from "../../data/asteroids.ts";
import type { Tier } from "../tier.ts";

const V1_COLOR: Record<string, string> = {
  Sun: "#ffd36b",
  Mercury: "#a6a19b",
  Venus: "#e8cfa0",
  Earth: "#4a86d4",
  Moon: "#c8c8c8",
  Mars: "#d0592a",
  Jupiter: "#d8b48a",
  Saturn: "#e6d49e",
  Uranus: "#a6dde4",
  Neptune: "#5b7ff0",
};

/** The sunlight the Solar layer's bodies were lit with on 16 December (a point light of intensity 2.6, no decay). */
export const SOLAR_SUN_E = 2.6;
/** The rings' colours, scaled so at the floor's sunlight (WHITE × π) they draw as under SOLAR_SUN_E. */
export const RING_GAIN = SOLAR_SUN_E / (WHITE * Math.PI);
/** The share of sunlight a ring's face turned from the Sun shows, by light passing through it (V1B-DESIGN D5). */
export const RING_BACK = 0.3;
/**
 * V3: the profile's colour scaled so the B ring is as bright as it was drawn before V3 with the Sun and the eye 26°
 * above the rings (the old colour's luminance × the old Lambert factor sin 26° × its opacity 0.85, over the profile's
 * B ring luminance, render/rings.ts RING_STRIP_B_LUM). The colour stays the map author's (an Illustration).
 */
export const RING_PROFILE_GAIN = (RING_GAIN * RING_OLD_B_LUM * Math.sin((26 * Math.PI) / 180) * 0.85) / RING_STRIP_B_LUM;

/** Colours are drawing decisions (Illustration until U2's physical light, step 8). Bodies without one are grey. */
const U2_COLOR: Record<string, string> = {
  Io: "#e8d36a", Europa: "#d9cdb8", Ganymede: "#a99d8b", Callisto: "#7d7266", Titan: "#d9a653", Triton: "#d8c6c0",
  Pluto: "#cdb79e", Charon: "#9d9690", Ceres: "#8c8a87", Vesta: "#b5afa6", Halley: "#9c968e", Voyager1: "#e0e0e0",
};
export const bodyColor = (id: string): string => V1_COLOR[id] ?? U2_COLOR[id] ?? "#a8a39c";

const ORBIT_SAMPLES = 256;

/**
 * V3 D5 (V2-9): a moon whose drawn place lies behind its planet's drawn disc, as seen from the eye. Its point is not
 * drawn there: the points' pass has no depth test, so without this the point would show through the planet.
 */
export function behindParent(b: BodyId, rel: Vec3, placed: ReadonlyMap<string, { rel: Vec3; radius: number }>): boolean {
  const parent = BODY_TABLE[b].parent;
  if (!parent || parent === "Sun") return false;
  const p = placed.get(parent);
  if (!p) return false;
  const dp = vlen(p.rel);
  const dm = vlen(rel);
  if (!(dm > dp) || !(dp > p.radius)) return false;
  const cos = (rel.x * p.rel.x + rel.y * p.rel.y + rel.z * p.rel.z) / (dm * dp);
  return cos > Math.cos(Math.asin(p.radius / dp));
}
const MARKER_PX = 3;

export type SolarCtx = {
  jd: number;
  camera: Position;
  earthMoonWeight: number;
  planetFactor: number;
  sunFactor: number;
  pixelsPerRadian: number;
  /** From the ground: refraction lifts each body as horizontal() does (ARCHITECTURE 5.6). Ecliptic-axis vectors. */
  lift?: (v: Vec3) => Vec3;
  /** Standing on a world: the real sky has no orbit lines. */
  standing?: boolean;
  /** The body the eye is anchored to: always drawn (solar.ts). */
  focusId?: string | null;
  /** The world stood on: it is the ground (layer 1), so this layer does not draw it (ARCHITECTURE 4.3). */
  standingOn?: string | null;
  /** Deep time: only the Sun is drawn; nothing true can be said of where the planets will be (ARCHITECTURE 3.2). */
  onlySun?: boolean;
  /** Where the air is drawn by `scattering`: how it dims and reddens a body in this direction (ARCHITECTURE 5.6). */
  airTint?: ((rel: Vec3) => readonly [number, number, number]) | undefined;
  /** With airTint: the ground view's drawing scale, display value per cd/m² (U2-SCATTERING-AUDIT B1). */
  airScale?: number;
  /** V1: the surface maps (render/surfaces.ts); without it every body keeps its plain colour. */
  surfaces?: SurfaceCtx;
  /**
   * V1b: the worlds' exposure (render/exposure.ts, the eye loop in Sky.tsx). With it each body is lit by its own
   * sunlight on that exposure and coloured by its albedo; without it, by the light of 16 December.
   */
  bodyExposure?: number;
  /**
   * V2 (V2-DESIGN D3): on the low tier in space, the eye's star adaptation and the share of the Sun not hidden, for
   * the drawn glare. Absent on mid and high (bloom) and from the ground.
   */
  glare?: { starLuminance: number; seen: number; view: { basis: ViewBasis; fovDeg: number; aspect: number } };
  /**
   * V2 (V2-DESIGN D4): draw each world too small for a disc as a point on the stars' rule, against this star limit;
   * its disc fades out by the same rule. Absent (the Calculator, every unit test): discs and dots as before.
   */
  points?: { limitMag: number; sunSeen: number };
  /** The canvas's pixel ratio, for the points and pointers (sized in CSS px, as three's own points). */
  pixelRatio?: number;
};

/** Kilometres in an AU (the layer's unit), for packages/sky's brightness in km. */
const KM_PER_AU_POINTS = 149_597_870.7;
/** Where the star sky takes over the Sun (world/starSky.ts: 15,000 AU). */
const SUN_AS_STAR_AU = 15_000;

/** The Sun's disc in space: the colour the far Sun has as a star (B−V 0.656), largest channel 1 (V2-DESIGN D2). */
const SUN_DISC_COLOUR: [number, number, number] = (() => {
  const c = starColour(0.656);
  const m = Math.max(c[0], c[1], c[2]);
  return [c[0] / m, c[1] / m, c[2] / m];
})();

/** What the surface maps need from the frame loop: the tier, a frame counter, a way to ask for another frame. */
export type SurfaceCtx = { tier: Tier; frame: number; invalidate: () => void; gl: WebGLRenderer | null };

type Orbit = { line: LineLoop; jd0: number };



export class SolarLayer {
  readonly scene = new Scene();
  readonly camera = new PerspectiveCamera(45, 1, 1e-3, 1e2);
  /**
   * U5 audit B1: the asteroids and comets draw without depth, in a pass of their own whose near and far planes
   * cannot cut them (SMALL_BODY_NEAR_AU to SMALL_BODY_FAR_AU), before the bodies' bands so a planet hides them.
   */
  readonly smallScene = new Scene();
  /** V2: the Sun as drawn this frame (layer units, AU), and the low tier's glare round it (V2-DESIGN D3). */
  private sunDrawn: { rel: Vec3; rPx: number; dist: number } | null = null;
  private readonly glare = glareMesh();
  /** For the tests: the glare's reach beyond the limb, px (0 when not drawn). */
  glareReachPx = 0;
  /** V2-DESIGN D4: the worlds as points, in the small bodies' pass, each 1 AU along its direction. */
  private readonly pointPos = new Float32Array(SOLAR_BODIES.length * 3);
  private readonly pointCol = new Float32Array(SOLAR_BODIES.length * 3);
  private readonly pointSize = new Float32Array(SOLAR_BODIES.length);
  private readonly pointAlpha = new Float32Array(SOLAR_BODIES.length);
  private readonly points: Points;
  /** For the tests and the honesty tag: the worlds drawn as points this frame, and those whose brightness is extrapolated. */
  pointsShown: string[] = [];
  /** This frame's placements, so a moon's point can be hidden behind its planet's drawn disc (V3 D5). */
  private placedNow = new Map<string, { rel: Vec3; radius: number }>();
  brightnessExtrapolated: string[] = [];
  private readonly meshes = new Map<BodyId, Mesh>();
  private readonly eclipse = new Map<BodyId, BodyUniforms>();
  /**
   * Saturn's rings, one mesh from the profile's inner to outer edge (V3-DESIGN D1), a child of Saturn's mesh so it
   * shares its place, size and depth band; Saturn shadows it and it shadows Saturn.
   */
  private readonly rings: { mesh: Mesh; u: BodyUniforms; face: RingFaceUniforms }[] = [];
  private ringShadowU: RingShadowUniforms | null = null;
  private readonly ringStandIn: RingProfile = standInProfile();
  private ringProfileLoaded = false;
  /** For the tests (V3A-AUDIT S2): the measured profile, not the stand-in, is on the ring face. */
  ringProfileShown = false;
  /** The rings' turn in the layer's axes (their plane is Saturn's equator); kept as Saturn's globe turns under them. */
  private readonly ringWorldQ = new Quaternion();
  /** V1: the surface maps drawn this frame, by body (the honesty tag reads them). */
  surfacesShown: { id: BodyId; map: string }[] = [];
  /** V1b: the discs drawn this frame, for the highlight floor (render/exposure.ts); rel and angR from the eye, AU. */
  litDiscs: (Omit<LitDisc, "inView"> & { rel: Vec3; angR: number; sunDir: Vec3 })[] = [];
  /** Worlds whose map is drawn by its brightness alone, in one colour (Neptune, V-A5). */
  private readonly lumaTint = new Map<BodyId, { khuTint: { value: Color } }>();
  private readonly relief = new Map<BodyId, ReliefUniforms>();
  /** `rim` air glows (ARCHITECTURE 5.6), children of their world's mesh. */
  private readonly rims = new Map<BodyId, Mesh>();
  private readonly orbits = new Map<(typeof PLANETS)[number], Orbit>();
  /**
   * The sunlight given to every body's shader (materials/body.ts), in place of the point light of 16 December, at
   * the same intensity: V1b step 2 keeps the picture; step 4 puts it on the worlds' exposure.
   */
  private sunE = SOLAR_SUN_E;
  private readonly markers: Points;
  private readonly markerPos = new Float32Array(SOLAR_BODIES.length * 3);
  private readonly markerCol = new Float32Array(SOLAR_BODIES.length * 4);
  /** The echoes (JOURNEYS 4.4): in "as you would see it", a faint ghost where each body is now. */
  private readonly ghosts: Points;
  private readonly ghostPos = new Float32Array(SOLAR_BODIES.length * 3);
  private readonly ghostCol = new Float32Array(SOLAR_BODIES.length * 4);
  private orbitCursor = 0;
  labels: LabelPoint[] = [];
  /** U5: the asteroids, once their file has loaded; what they were last drawn as, for the honesty tag. */
  private belt: BeltPoints | null = null;
  private beltPlaces: BeltPlacesLive | null = null;
  private readonly sunRel = new Vector3();
  beltShown: BeltTag | null = null;
  private comets: CometLayer | null = null;
  cometsShown: { heads: boolean; tails: boolean; stream: boolean; orbits: boolean } | null = null;

  constructor() {
    // V1: fine enough that a disc filling the view keeps a round edge (VISUAL-AUDIT: the 48 × 24 sphere showed its facets).
    const sphere = new SphereGeometry(1, 96, 48);
    this.smallScene.add(this.glare);
    const pg = new BufferGeometry();
    pg.setAttribute("position", new BufferAttribute(this.pointPos, 3));
    pg.setAttribute("aColor", new BufferAttribute(this.pointCol, 3));
    pg.setAttribute("aSize", new BufferAttribute(this.pointSize, 1));
    pg.setAttribute("aAlpha", new BufferAttribute(this.pointAlpha, 1));
    this.points = new Points(pg, starMaterial(1));
    this.points.name = "world-points";
    this.points.frustumCulled = false;
    this.points.visible = false;
    this.smallScene.add(this.points);
    for (const b of SOLAR_BODIES) {
      const mat =
        b === "Sun"
          ? sunMaterial()
          : new MeshStandardMaterial({ color: bodyColor(b), roughness: 0.95, metalness: 0 });
      // Eclipse shadows and planetshine (ARCHITECTURE 5.7) on every lit body.
      if (mat instanceof MeshStandardMaterial) this.eclipse.set(b, withBody(mat));
      // V3 D3: relief on the Moon, Mars and Mercury (render/relief.ts).
      if (HEIGHT_MAP[b] && mat instanceof MeshStandardMaterial) this.relief.set(b, withRelief(mat));
      // Neptune and the grey moon maps: the map's brightness in one hue (render/surfaces.ts lumaTint).
      if (isLumaMap(COLOUR_MAP[b]) && mat instanceof MeshStandardMaterial) this.lumaTint.set(b, withLumaTint(mat));
      const m = new Mesh(sphere, mat);
      m.name = b;
      this.meshes.set(b, m);
      this.scene.add(m);
    }
    const saturn = this.meshes.get("Saturn")!;
    const rS = BODY_TABLE.Saturn.radiusKm;
    const pole = toThree(saturnRingNormal());
    {
      const mat = new MeshStandardMaterial({ color: "#ffffff", roughness: 1, metalness: 0, side: DoubleSide, transparent: true, depthWrite: false });
      // RingGeometry's segments run round the ring; 4 across, so the radius is read per pixel from the profile.
      const ring = new Mesh(new RingGeometry(RING_PROFILE_IN_KM / rS, RING_PROFILE_OUT_KM / rS, 256, 4), mat);
      ring.name = "Saturn.rings";
      // RingGeometry lies in its XY plane: turn its +Z onto Saturn's pole.
      this.ringWorldQ.setFromUnitVectors(new Vector3(0, 0, 1), pole);
      ring.quaternion.copy(this.ringWorldQ);
      saturn.add(ring);
      const ru = withBody(mat);
      // Kept for v1bAudit.test.ts, which reads the uniform; since V3 the ring face replaces the line that used it.
      ru.khuRing.value = RING_BACK;
      const face = withRingFace(mat, this.ringStandIn, RING_PROFILE_IN_KM / rS, RING_PROFILE_OUT_KM / rS, RING_PROFILE_GAIN);
      this.rings.push({ mesh: ring, u: ru, face });
      const sm = saturn.material;
      if (sm instanceof MeshStandardMaterial) {
        this.ringShadowU = withRingShadow(sm, this.ringStandIn);
        this.ringShadowU.khuRingN.value.copy(pole);
      }
    }
    for (const [id, colour] of Object.entries(RIM_WORLDS)) {
      const body = this.meshes.get(id as BodyId);
      if (!body) continue;
      const rim = new Mesh(sphere, rimMaterial(colour));
      rim.name = `${id}.rim`;
      rim.scale.setScalar(RIM_SCALE);
      body.add(rim);
      this.rims.set(id as BodyId, rim);
    }
    for (const p of PLANETS) {
      const g = new BufferGeometry();
      g.setAttribute("position", new BufferAttribute(new Float32Array(ORBIT_SAMPLES * 3), 3));
      const line = new LineLoop(g, new LineBasicMaterial({ color: bodyColor(p), transparent: true, opacity: 0.35, depthWrite: false }));
      line.frustumCulled = false;
      this.orbits.set(p, { line, jd0: Number.NaN });
      this.scene.add(line);
    }
    const mg = new BufferGeometry();
    mg.setAttribute("position", new BufferAttribute(this.markerPos, 3));
    mg.setAttribute("color", new BufferAttribute(this.markerCol, 4));
    // V2-DESIGN D5: the finding aid is a reticle, so the point of light inside it stays visible.
    this.markers = new Points(mg, pointerMaterial(1));
    this.markers.frustumCulled = false;
    this.markers.renderOrder = 10;
    const gg = new BufferGeometry();
    gg.setAttribute("position", new BufferAttribute(this.ghostPos, 3));
    gg.setAttribute("color", new BufferAttribute(this.ghostCol, 4));
    this.ghosts = new Points(gg, new PointsMaterial({ size: 7, sizeAttenuation: false, vertexColors: true, transparent: true, depthTest: false, depthWrite: false }));
    this.ghosts.frustumCulled = false;
    this.ghosts.renderOrder = 9;
    // No ambient light (V1b step 3): a night side is lit only by planetshine.
    this.scene.add(this.markers, this.ghosts);
  }

  /** True while some orbit line is stale; the frame loop keeps drawing until it is not. */
  busy = true;

  /**
   * Re-sample stale orbit lines within a small time budget per frame, round-robin,
   * so a fast clock stays smooth.
   */
  private refreshOrbits(jd: number): void {
    const start = performance.now();
    let stale = 0;
    for (let k = 0; k < PLANETS.length; k++) {
      const p = PLANETS[this.orbitCursor % PLANETS.length]!;
      this.orbitCursor++;
      const o = this.orbits.get(p)!;
      const period = ORBITAL_PERIOD_DAYS[p];
      if (Number.isFinite(o.jd0) && Math.abs(jd - o.jd0) < period / 50) continue;
      if (performance.now() - start > 4) {
        stale++;
        continue;
      }
      const attr = o.line.geometry.getAttribute("position") as BufferAttribute;
      const arr = attr.array as Float32Array;
      const v = new Vector3();
      for (let i = 0; i < ORBIT_SAMPLES; i++) {
        const t = jd + period * (i / ORBIT_SAMPLES - 0.5);
        toThree(sub(bodyPosition(p, t), bodyPosition("Sun", t)), v);
        arr.set([v.x, v.y, v.z], i * 3);
      }
      attr.needsUpdate = true;
      o.line.geometry.computeBoundingSphere();
      o.jd0 = jd;
    }
    this.busy = stale > 0;
  }

  /**
   * U5: the asteroids (off by default, U5-A4). Call after update(), which sets the Sun's place. Not drawn standing on a
   * world (most are far below the eye's limit) or under deep time.
   */
  updateBelt(o: { jd: number; on: boolean; tier: Tier; pixelRatio: number; standing: boolean; onlySun: boolean }): void {
    const f = asteroidFile();
    const show = o.on && !o.standing && !o.onlySun && f !== null;
    if (show && !this.belt) {
      this.belt = new BeltPoints(f);
      this.beltPlaces = liveBeltPlaces(f);
      this.smallScene.add(this.belt.points);
    }
    if (!this.belt || !this.beltPlaces || !f) return void (this.beltShown = null);
    if (!show) {
      this.belt.points.visible = false;
      this.beltShown = null;
      return;
    }
    const n = Math.min(f.count, ASTEROIDS_PER_TIER[o.tier]);
    const st = beltState(f, o.jd);
    // From the worker (U5 audit S8): the newest places, for the date they were worked out at.
    const { jd: placesJd, helio } = this.beltPlaces.at(o.jd, n);
    this.belt.update({ jd: placesJd, n, classes: st.classes, helio, sunRel: this.sunRel, pixelRatio: o.pixelRatio, alpha: 1 });
    this.beltShown = st.tag;
    // Well-known asteroids by name (their names are i18n: asteroid.<name>).
    const info = asteroidInfo();
    for (const name of LABELLED_ASTEROIDS) {
      const r = info?.named.find((x) => x.name === name);
      if (!r || r.index >= n || !st.classes.includes(r.cls)) continue;
      const k = r.index;
      const v = new Vector3(helio[3 * k]!, helio[3 * k + 2]!, -helio[3 * k + 1]!).add(this.sunRel);
      this.labels.push({ id: `ast.${name}`, position: v, alpha: 0.8 });
    }
  }

  /**
   * U5: the comets (off by default, U5-A4) and the Perseids' stream (a step's `meteor-stream`). Call after update().
   * Not drawn standing on a world or under deep time.
   */
  updateComets(o: { jd: number; on: boolean; stream: boolean; pixelRatio: number; standing: boolean; onlySun: boolean; view?: View }): void {
    const ok = !o.standing && !o.onlySun;
    if ((o.on || o.stream) && ok && !this.comets) this.comets = new CometLayer(this.smallScene);
    if (!this.comets) return void (this.cometsShown = null);
    this.comets.update({ jd: o.jd, on: o.on && ok, stream: o.stream && ok, sunRel: this.sunRel, pixelRatio: o.pixelRatio, ...(o.view ? { view: o.view } : {}) });
    this.labels.push(...this.comets.labels);
    const s = this.comets.shown;
    // Orbit lines alone count too (U5 audit S6a: in 2106 no head is drawn, but fourteen lines are).
    this.cometsShown = s.heads || s.tails || s.stream || s.orbits ? s : null;
  }

  /** The asteroids' heliocentric places last drawn, AU (for picking and the nearest-body reading). */
  beltPlacesAt(jd: number, n: number): Float64Array | null {
    return this.beltPlaces ? this.beltPlaces.at(jd, n).helio : null;
  }

  /**
   * V1: turn a body as it really turns (its map's longitudes then face the right way) and dress it in its surface map
   * once its disc is large enough to show one; until the map arrives, in the map's mean colour. The map is scaled to
   * the body's plain colour's brightness (render/surfaces.ts mapTint) until V1b puts bodies on the one exposure.
   */
  private dressSurface(b: BodyId, mesh: Mesh, px: number, ctx: SolarCtx): void {
    const mat = mesh.material as MeshStandardMaterial;
    if (rotationSource(b) !== null && px >= 1) quatToThree(orientation(b, ctx.jd), mesh.quaternion);
    else mesh.quaternion.identity();
    const plain = new Color(bodyColor(b));
    const plainLin = [plain.r, plain.g, plain.b];
    const mapId = COLOUR_MAP[b];
    const idx = ctx.surfaces && mapId ? surfaceIndex(ctx.surfaces.invalidate) : null;
    const entry = idx && mapId ? idx.maps[mapId] : undefined;
    const size = entry ? wantedSize(px, ctx.surfaces!.tier, entry.sizes, b === "Moon" ? MOON_MAP_MIN_PX : MAP_MIN_PX) : null;
    const tex = entry && size !== null ? surfaceTexture(mapId!, size, ctx.surfaces!.frame, ctx.surfaces!.gl, ctx.surfaces!.invalidate) : null;
    if (mat.map !== tex) {
      mat.map = tex;
      mat.needsUpdate = true;
    }
    const tint = this.lumaTint.get(b);
    if (ctx.bodyExposure !== undefined) {
      // V1b: the colour is the surface's reflectance, its mean the body's albedo (world/bodyLight.ts).
      const A = reflectanceScale(b);
      if (tex && entry && tint) {
        mat.color.setRGB(1, 1, 1);
        tint.khuTint.value.set(...albedoLumaTint(entry.mean, lumaTarget(mapId!, plainLin), A, entry.p99));
        this.surfacesShown.push({ id: b, map: mapId! });
      } else if (tex && entry) {
        // The Earth's map has no cloud; its white (snow) is albedo EARTH_MAP_SCALE (docs/V1B-DESIGN.md D5).
        if (b === "Earth") mat.color.setRGB(EARTH_MAP_SCALE, EARTH_MAP_SCALE, EARTH_MAP_SCALE);
        else mat.color.setRGB(...albedoTint(entry.mean, A, entry.p99));
        this.surfacesShown.push({ id: b, map: mapId! });
      } else if (b === "Earth") mat.color.set(EARTH_PLAIN);
      // Before the map arrives, its mean at the luminance the map will be drawn at, so nothing jumps when it does.
      else if (entry && tint) mat.color.setRGB(...lumaTinted(entry.mean, albedoLumaTint(entry.mean, lumaTarget(mapId!, plainLin), A, entry.p99)));
      else if (entry) mat.color.setRGB(...albedoColour(entry.mean, mapLuminance(entry.mean, A, entry.p99)));
      else mat.color.setRGB(...albedoColour(plainLin, A));
      return;
    }
    if (tex && entry && tint) {
      // Neptune: the map's brightness, in one colour (render/surfaces.ts lumaTint; V1A-AUDIT B2).
      mat.color.setRGB(1, 1, 1);
      tint.khuTint.value.set(...lumaTint(entry.mean, lumaTarget(mapId!, plainLin), plainLin));
      this.surfacesShown.push({ id: b, map: mapId! });
    } else if (tex && entry) {
      mat.color.setRGB(...mapTint(mapId!, entry.mean, plainLin));
      this.surfacesShown.push({ id: b, map: mapId! });
    } else if (entry && b !== "Earth") mat.color.copy(meanColour(mapId!, entry.mean, plainLin));
    // The Earth too small for its map keeps its plain blue: the map's mean has no air or cloud (V1A-AUDIT B3).
    else mat.color.copy(plain);
  }

  /**
   * V2-DESIGN D4: one world as a point on the stars' rule. Its magnitude is packages/sky's (as the eye's), its colour
   * the small disc's, its alpha fades as the disc grows; the far Sun is a point boosted up to 64.
   */
  private placePoint(ctx: SolarCtx, b: BodyId, i: number, trueRel: Vec3, rel: Vec3, sunTrue: Vec3, drawnPx: number, alpha: number, mesh: Mesh): void {
    const p = ctx.points!;
    const d = vlen(trueRel);
    if (!(d > 0)) return;
    // Past 15,000 AU the star sky draws the Sun as a star (world/starSky.ts SUN_AS_STAR_PC); one Sun, not two.
    if (b === "Sun" && d > SUN_AS_STAR_AU) return;
    // The Earth and the Moon: the Earth–Moon layer draws them at true size as this layer's copies fade (solar.ts).
    const em = b === "Earth" || b === "Moon";
    const discPx = em && alpha < 0.5 ? (2 * (BODY_TABLE[b].radiusKm / KM_PER_AU_POINTS) / d) * ctx.pixelsPerRadian : drawnPx;
    const k = KM_PER_AU_POINTS;
    const br = brightnessAt(b, { x: trueRel.x * k, y: trueRel.y * k, z: trueRel.z * k }, { x: sunTrue.x * k, y: sunTrue.y * k, z: sunTrue.z * k });
    if (!br) return;
    // V3 D5 (V2-9): a moon behind its planet's drawn disc shows no point.
    if (behindParent(b, trueRel, this.placedNow)) return;
    const pt0 = bodyPoint(br.lux * (b === "Sun" ? p.sunSeen : 1), p.limitMag, discPx);
    if (!(pt0.alpha * (em ? 1 : alpha) > 0.01)) return;
    // V3 D5 (V2-9): a point keeps the eclipse factor its disc would draw; computed only for a point that would show.
    const pt = b === "Sun" ? pt0 : bodyPoint(br.lux * pointSunSeen(b, ctx.jd), p.limitMag, discPx);
    const a = pt.alpha * (em ? 1 : alpha);
    if (!(a > 0.01)) return;
    const mc = (mesh.material as MeshStandardMaterial).color;
    let col = b === "Sun" ? SUN_DISC_COLOUR : pointColour([mc.r, mc.g, mc.b]);
    if (ctx.airTint) {
      const t = ctx.airTint(rel);
      col = [col[0] * t[0], col[1] * t[1], col[2] * t[2]];
    }
    const rl = vlen(rel);
    const at = toThree(new Float32Array([rel.x / rl, rel.y / rl, rel.z / rl]));
    this.pointPos.set([at.x, at.y, at.z], i * 3);
    this.pointCol.set([col[0] * pt.boost, col[1] * pt.boost, col[2] * pt.boost], i * 3);
    this.pointSize[i] = pt.sizePx;
    this.pointAlpha[i] = a;
    this.pointsShown.push(b);
    if (br.extrapolated && !this.brightnessExtrapolated.includes(b)) this.brightnessExtrapolated.push(b);
  }

  /**
   * V2-DESIGN D3, the low tier: a glare round the Sun whose reach grows with how far the Sun is over the star limit
   * (d magnitudes), so it keeps its size as the Sun recedes and grows under "Shade your eyes".
   */
  private updateGlare(ctx: SolarCtx): void {
    this.glare.visible = false;
    this.glareReachPx = 0;
    const sun = this.sunDrawn;
    if (!ctx.glare || !sun || ctx.airTint || ctx.standingOn) return;
    const dAu = Math.max(1e-9, vlen(sun.rel));
    const over = exposedOverThreshold(sunMagnitude(dAu), ctx.glare.starLuminance) * Math.max(0, ctx.glare.seen);
    if (!(over > 0)) return;
    const R = glareRadiusPx(2.5 * Math.log10(over));
    if (!glareShown(R, sun.rPx)) return;
    // Only with the glare's reach on screen: the small bodies' pass is skipped when nothing in it shows.
    const v = ctx.glare.view;
    if (discInRect(sun.rel, (sun.rPx + R) / ctx.pixelsPerRadian, v.basis, v.fovDeg, v.aspect) <= 0) return;
    // At 1 AU along the Sun's direction, inside the small bodies' pass's near and far.
    this.glare.position.copy(toThree(new Float32Array([sun.rel.x / dAu, sun.rel.y / dAu, sun.rel.z / dAu])));
    const u = this.glare.material.uniforms;
    u.uColour.value.setRGB(...SUN_DISC_COLOUR);
    u.uHalf.value = (sun.rPx + R) / ctx.pixelsPerRadian;
    u.uDiscPx.value = sun.rPx;
    u.uReachPx.value = R;
    this.glare.visible = true;
    this.glareReachPx = R;
  }

  update(ctx: SolarCtx): LayerItem[] {
    const { jd, camera } = ctx;
    const items: LayerItem[] = [];
    this.labels = [];
    this.refreshOrbits(jd);

    const sunRel = toThree(toLayer(tree, drawnPositionsAt(jd).bodies.get("Sun")!, camera, "SOLAR", jd));
    this.sunRel.copy(sunRel);
    for (const o of this.orbits.values()) {
      o.line.position.copy(sunRel);
      o.line.visible = ctx.standing !== true && ctx.onlySun !== true;
    }

    const placed = solarPlacements(camera, jd, {
      planetFactor: ctx.planetFactor,
      sunFactor: ctx.sunFactor,
      earthMoonWeight: ctx.earthMoonWeight,
      pixelsPerRadian: ctx.pixelsPerRadian,
      focusId: ctx.focusId ?? null,
    });
    for (const m of this.meshes.values()) m.visible = false;
    this.sunDrawn = null;
    this.pointAlpha.fill(0);
    this.pointsShown = [];
    this.brightnessExtrapolated = [];
    this.surfacesShown = [];
    this.litDiscs = [];
    const sunTrue = placed.find((p) => p.id === "Sun")?.rel ?? { x: 0, y: 0, z: 0 };
    const placedRel = new Map(placed.map((p) => [p.id as string, p.rel]));
    this.placedNow = new Map(placed.map((p) => [p.id as string, p]));
    this.markerCol.fill(0);
    this.ghostCol.fill(0);
    const seen = drawn.seenFrom ? seenFrom(drawn.seenFrom, jd) : null;
    const now = seen ? positionsAt(jd) : null;
    placed.forEach(({ id: b, rel: trueRel, radius, distance: dist, alpha }) => {
      const i = SOLAR_BODIES.indexOf(b);
      const rel = ctx.lift ? ctx.lift(trueRel) : trueRel;
      const mesh = this.meshes.get(b)!;
      const v = toThree(new Float32Array([rel.x, rel.y, rel.z]));
      mesh.position.copy(v);
      mesh.scale.setScalar(radius);
      if (b === ctx.standingOn) return;
      if (ctx.onlySun && b !== "Sun") return;
      mesh.visible = alpha > MIN_ALPHA;
      const mat = mesh.material as MeshStandardMaterial | (ShaderMaterial & { uniforms: SunUniforms });
      if (b === "Sun" && mat instanceof ShaderMaterial) {
        const u = mat.uniforms;
        const sizePx = 2 * (radius / Math.max(dist, 1e-30)) * ctx.pixelsPerRadian;
        this.sunDrawn = { rel: trueRel, rPx: sizePx / 2, dist };
        if (ctx.airTint) {
          // From the ground (V2-DESIGN D2): no limb, and the colour the ground view has always given it.
          u.uColour.value.set(bodyColor("Sun"));
          u.uLimb.value = 0;
          u.uPeak.value = 1;
          const t = ctx.airTint(rel);
          // On the sky's scale: the disc is far brighter than any sky, so it is never drawn darker than its halo.
          if (ctx.airScale !== undefined) u.uColour.value.setRGB(...sunDisplay(ctx.airScale, t));
          else u.uColour.value.setRGB(u.uColour.value.r * t[0], u.uColour.value.g * t[1], u.uColour.value.b * t[2]);
        } else {
          // In space: the colour the far Sun has as a star, limb-darkened, at a peak by its drawn size.
          u.uColour.value.setRGB(...SUN_DISC_COLOUR);
          u.uLimb.value = 1;
          u.uPeak.value = sunPeak(sizePx);
        }
        u.uAlpha.value = alpha * (ctx.points ? discness(sizePx) : 1);
      }
      // V2-DESIGN D4: with the points drawn, a disc counts only as far as it is a disc (0.5 to 2 px across).
      const discAlpha = alpha * (ctx.points ? discness(2 * (radius / Math.max(dist, 1e-30)) * ctx.pixelsPerRadian) : 1);
      mat.transparent = discAlpha < 1;
      mat.opacity = discAlpha;
      // Saturn's depth item reaches to its rings' outer edge, so no band plane cuts them.
      if (mesh.visible) items.push({ distance: dist, radius: b === "Saturn" ? radius * RING_REACH(BODY_TABLE.Saturn.radiusKm) : radius, object: mesh, rel });

      const px = (radius / Math.max(dist, 1e-30)) * ctx.pixelsPerRadian;
      if (b !== "Sun" && mesh.visible) this.dressSurface(b, mesh, px, ctx);
      // Shadows only matter where the disc is big enough to show them.
      const u = this.eclipse.get(b);
      // V1b: this body's sunlight on the worlds' exposure, at its own distance from the Sun.
      // A moon's orbit is drawn enlarged (up to 60 times), so its own drawn place is not where its sunlight is: it
      // takes its planet's distance from the Sun, within half a per cent of its own (V1B-AUDIT S2).
      const parent = BODY_TABLE[b].parent;
      const lightAt = parent && parent !== "Sun" ? (placedRel.get(parent) ?? trueRel) : trueRel;
      const rAu = Math.max(1e-6, vlen(sub(lightAt, sunTrue)));
      const e = ctx.bodyExposure !== undefined ? bodyE(ctx.bodyExposure, rAu) : SOLAR_SUN_E;
      this.sunE = e;
      const ru = this.relief.get(b);
      if (ru) dressRelief(ru, b, mesh, mesh.visible ? px : 0, !!(mesh.material as MeshStandardMaterial).map, ctx.surfaces, rAu * KM_PER_AU_POINTS);
      const toSun = vnorm(sub(sunTrue, trueRel));
      const toEye = vnorm({ x: -trueRel.x, y: -trueRel.y, z: -trueRel.z });
      const phase = phaseAngleDeg([toSun.x, toSun.y, toSun.z], [toEye.x, toEye.y, toEye.z]);
      // V2-DESIGN D6: the disc follows the catalogue's phase curve (the Moon-like worlds and Mars); planetshine, the
      // rim and the rings keep the ungained light.
      const pg = ctx.bodyExposure !== undefined && b !== "Sun" ? phaseGain(b, phase) : { gain: 1, extrapolated: false };
      const gain = pg.gain;
      // V2-DESIGN D11 (audit S3): a disc drawn with a gain from an extrapolated phase curve is a Model.
      if (pg.extrapolated && mesh.visible && discness(2 * (radius / Math.max(dist, 1e-30)) * ctx.pixelsPerRadian) > 0 && !this.brightnessExtrapolated.includes(b)) this.brightnessExtrapolated.push(b);
      if (u) {
        u.khuE.value = e * gain;
        u.khuSunDir.value.copy(sunRel).sub(mesh.position).normalize();
        u.khuClamp.value = ctx.bodyExposure !== undefined ? 1 : 1e4;
        u.khuSpec.value = 0;
        // V1b step 5: the body's reflectance law (world/bodyLight.ts): a flat full Moon, limb-darkened giants.
        const law = lawOf(b);
        if (ctx.bodyExposure !== undefined) u.khuLaw.value.set(lawL(law, phase), lawK(law, phase));
        else u.khuLaw.value.set(0, 1);
      }
      if (b !== "Sun" && mesh.visible && ctx.bodyExposure !== undefined) {
        const d = vlen(trueRel);
        this.litDiscs.push({ id: b, sizePx: 2 * px, rel: trueRel, sunDir: toSun, angR: Math.asin(Math.min(1, radius / Math.max(d, 1e-30))), sunWhite: sunLuxAt(rAu) / Math.PI, litShare: (1 + Math.cos((phase * Math.PI) / 180)) / 2, ...(gain !== 1 ? { gain } : {}), ...shineOf(b, jd) });
      }
      if (u && mesh.visible && px >= ECLIPSE_MIN_PX) {
        const st = eclipseState(b, jd, mesh.position, radius / BODY_TABLE[b].radiusKm, this.sunE, ctx.bodyExposure);
        if (st) setEclipse(u, st);
        else u.khuOccN.value = 0;
      } else if (u) u.khuOccN.value = 0;
      const rim = this.rims.get(b);
      if (rim) {
        const rm = rim.material as ShaderMaterial;
        rm.uniforms.uSunDir!.value.copy(sunRel).sub(mesh.position).normalize();
        const fade = rimFade(dist / radius);
        // V1b: a glow never outshines the dimmer disc it sits on (docs/V1B-DESIGN.md D5).
        const gain = ctx.bodyExposure !== undefined ? Math.min(1, (reflectanceScale(b) * this.sunE) / (Math.PI * 0.6)) : 1;
        rm.uniforms.uAlpha!.value = alpha * fade * gain;
        rim.visible = px >= RIM_MIN_PX && fade > 0;
      }
      if (b === "Saturn") {
        // Saturn's shadow on its rings (ARCHITECTURE 5.7): Saturn is the occulter, at the centre.
        const st = mesh.visible && px >= ECLIPSE_MIN_PX ? eclipseState("Saturn", jd, mesh.position, radius / BODY_TABLE.Saturn.radiusKm, this.sunE, ctx.bodyExposure) : null;
        // The profile's files, once the rings are wide enough to show their structure.
        const files = !this.ringProfileLoaded && ctx.surfaces && px * RING_REACH(BODY_TABLE.Saturn.radiusKm) >= MAP_MIN_PX ? ringProfileFiles(ctx.surfaces.invalidate) : null;
        if (files) {
          this.ringProfileLoaded = true;
          this.ringProfileShown = true;
          for (const r of this.rings) {
            r.face.khuTau.value = files.tau;
            r.face.khuRingCol.value = files.colour;
          }
          if (this.ringShadowU) this.ringShadowU.khuTau.value = files.tau;
        }
        // The rings' shadow on Saturn reads its place in true km whatever the disc's size.
        const su = this.eclipse.get("Saturn");
        if (su) {
          su.khuCentre.value.copy(mesh.position);
          su.khuDrawScale.value = radius / BODY_TABLE.Saturn.radiusKm;
        }
        for (const r of this.rings) {
          r.mesh.quaternion.copy(mesh.quaternion).invert().multiply(this.ringWorldQ);
          r.face.khuRingFade.value = alpha;
          r.u.khuE.value = this.sunE;
          r.u.khuSunDir.value.copy(sunRel).sub(mesh.position).normalize();
          if (st) setEclipse(r.u, { ...st, occulters: [{ centre: { x: 0, y: 0, z: 0 }, radiusKm: BODY_TABLE.Saturn.radiusKm }] });
          else r.u.khuOccN.value = 0;
        }
      }
      const c = new Color(bodyColor(b));
      this.markerPos.set([v.x, v.y, v.z], i * 3);
      // V2-DESIGN D5: the pointer at 0.6 of the placement's opacity; none for the Sun.
      this.markerCol.set([c.r, c.g, c.b, px < MARKER_PX && !(ctx.points && b === "Sun") ? (ctx.points ? 0.6 : 1) * alpha : 0], i * 4);
      if (ctx.points) this.placePoint(ctx, b, i, trueRel, rel, sunTrue, 2 * px, alpha, mesh);
      // The Moon is labelled only by the Earth–Moon layer; out here it would sit on the Earth's label. Other moons
      // and small bodies are labelled when drawn (solar.ts hides a moon that would touch its planet).
      if (alpha > 0.5 && b !== "Moon") this.labels.push({ id: b, position: v.clone(), alpha });
      // The echo: where the body is now, when it is drawn where it was. Shown when the gap is 3 px or more.
      if (seen && now && alpha > 0.5) {
        const gap = tree.relative(seen.bodies.get(b)!, now.bodies.get(b)!, jd, "SOLAR");
        const g = { x: trueRel.x + gap.x, y: trueRel.y + gap.y, z: trueRel.z + gap.z };
        const gl = ctx.lift ? ctx.lift(g) : g;
        const gapPx = (Math.hypot(gap.x, gap.y, gap.z) / Math.max(dist, 1e-30)) * ctx.pixelsPerRadian;
        // The label gives the gap as a time; it stands at the ghost, or under the body when the two would touch.
        let at = v;
        if (gapPx >= 3 && b !== ctx.standingOn) {
          at = toThree(new Float32Array([gl.x, gl.y, gl.z]));
          this.ghostPos.set([at.x, at.y, at.z], i * 3);
          this.ghostCol.set([c.r, c.g, c.b, 0.35], i * 4);
        }
        const tauS = (seen.tauDays.get(b) ?? 0) * 86400;
        if (b !== "Moon" && b !== ctx.standingOn) this.labels.push({ id: `echo.${b}`, position: at.clone(), alpha: 0.6, text: echoText(b, tauS, i18n.language, (k, o) => (o ? i18n.t(k, o) : i18n.t(k)), at !== v) });
      }
    });
    this.markers.geometry.getAttribute("position").needsUpdate = true;
    this.markers.geometry.getAttribute("color").needsUpdate = true;
    this.ghosts.geometry.getAttribute("position").needsUpdate = true;
    this.ghosts.geometry.getAttribute("color").needsUpdate = true;
    this.points.visible = this.pointsShown.length > 0;
    // Without points (the Calculator) the finding aid keeps its filled dot, as there is no point of light inside it.
    (this.markers.material as ShaderMaterial).uniforms.uDot!.value = ctx.points ? 0 : 1;
    if (ctx.pixelRatio !== undefined) {
      (this.points.material as ShaderMaterial).uniforms.uPixelRatio!.value = ctx.pixelRatio;
      (this.markers.material as ShaderMaterial).uniforms.uPixelRatio!.value = ctx.pixelRatio;
    }
    for (const n of ["position", "aColor", "aSize", "aAlpha"]) this.points.geometry.getAttribute(n).needsUpdate = true;
    this.updateGlare(ctx);
    return items;
  }
}
