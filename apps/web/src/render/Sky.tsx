/**
 * The frame loop of ARCHITECTURE 6.2: advance the clock, read positions,
 * move the camera, compute camera-relative transforms per layer, draw the
 * layers far to near with the depth buffer cleared between them, place labels.
 */
import { useEffect, useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { ACESFilmicToneMapping, AgXToneMapping, PerspectiveCamera, Vector3, type Scene } from "three";
import { add, dot, length, normalize, quatConjugate, quatRotate, scale, sub, vec3, type Position, type Quaternion, type Vec3 } from "@khu/frames";
import { beamAt } from "../modes/learn/beam.ts";
import { BODY_TABLE, isBodyId, type BodyId } from "@khu/ephemeris";
import { fromThree, toThree } from "./toThree.ts";
import { MAX_PASSES, alongSight, coverSpan, depthBands, earthMoonWeight, enlargement, sunEnlargement } from "../world/camera.ts";
import { advance, writeClock } from "../world/clock.ts";
import { cameraDistanceTo, drawn, drawnPositionsAt, frameManager, observerWorld, tree, world } from "../world/world.ts";
import i18n from "i18next";
import { echoText, seenFrom } from "../world/lightTime.ts"; // also installs "as you would see it" (world.ts's seenHook)
import { observerAnchorId, observerPose, rideTo, settle, viewDistance, type Observer } from "../world/observer.ts";
import { observerFrames } from "../world/frames.ts";
import { speedInC, stepFly } from "../world/fly.ts";
import { flyActive, flyInputFor } from "../world/flyInput.ts";
import { SMALL_BODY_FAR_AU, SMALL_BODY_NEAR_AU, orbitSpan } from "../world/solar.ts";
import { Publisher, worldViewAt } from "../state/publisher.ts";
import { useEye, useInstruments, useSettings, useTap, useTier, useWorldView, type EyeSetBy } from "../state/stores.ts";
import { FINGER_PX, MOUSE_PX, shown, tapTarget } from "../world/pick.ts";
import { attachControls } from "./controls.ts";
import { EarthMoonLayer } from "./layers/EarthMoonLayer.ts";
import { SolarLayer, bodyColor, type SurfaceCtx } from "./layers/SolarLayer.ts";
import { SURFACE_WHY, surfaceIndex, surfaceTag, surfacesSettled } from "./surfaces.ts";
import { reliefSettled } from "./relief.ts";
import { SYS_RADIUS_AU } from "../world/nearStars.ts";
import { GalaxyLayer } from "./layers/GalaxyLayer.ts";
import { CosmicLayer } from "./layers/CosmicLayer.ts";
import { galaxyFile, loadGalaxies, localGroupNames } from "../data/galaxies.ts";
import { featureScale, galaxiesShown, milkyWayAllowed } from "../world/galaxySky.ts";
import { StarsLayer } from "./layers/StarsLayer.ts";
import { starField } from "../data/starField.ts";
import { deepTurn, deepYears } from "../world/deepTime.ts";
import { GroundLayer } from "./layers/GroundLayer.ts";
import { OverlayLayer } from "./layers/OverlayLayer.ts";
import { useLesson, usePlay, useUi } from "../state/stores.ts";
import { SCENE_TABLE } from "../world/playScenes.ts";
import { findLesson, tapped } from "../modes/learn/runtime.ts";
import { liftEcliptic, moonGroundFactor, starLimitMag } from "../world/sky.ts";
import { discInRect, litInView } from "./discView.ts";
import { ADAPT_MAX_DT_S, LIT_SHARE_FULL, L_DARK, adaptation, exposure, highlightFloorBy, settled, worldsTarget, starLimit, stepAdaptation, type EyeScene, type LitDisc } from "./exposure.ts";
import { eyeScene } from "./eye.ts";
import { Hdr, TONE_CURVE, canHalfFloat } from "./hdr.ts";
import { TIERS, chooseTier, isSoftwareRenderer, type Tier } from "./tier.ts";
import { asteroidFile, loadAsteroids } from "../data/asteroids.ts";
import { liveBeltPlaces } from "../world/asteroids.ts";
import { AirLuts } from "./materials/atmosphere.ts";
import { AIR_STEPS, earthAir } from "../world/air.ts";
import { horizonTint } from "../world/scattering.ts";
import { placeLabels, placeThreadMarker } from "./labels.ts";

/** 1,000 AU in parsecs: beyond it, the Solar System's labels that sit on the Sun's are not drawn. */
const CROWD_FROM_PC = 1000 / 206264.806;
import { threadHome } from "../world/hud.ts";
import { EDGE_PX, threadDrawn, threadLine, threadMarker, threadShown } from "../world/thread.ts";
import { TRAIL_POINTS, coneLines, trailSpanDays, rideAngles, rulerPosition, telescopeGain, trail } from "../world/instruments.ts";
import { MAX_TRAILS } from "./layers/OverlayLayer.ts";
import { setAim } from "./aim.ts";
import { framed } from "../world/framing.ts";

/** The band of the canvas the lesson panel leaves clear, when the panel lies across most of its width (a phone). */
function clearBand(canvas: HTMLCanvasElement): { top: number; bottom: number } | null {
  const panel = document.querySelector("[data-testid=learn]");
  if (!panel) return null;
  const c = canvas.getBoundingClientRect();
  const p = panel.getBoundingClientRect();
  if (p.width < 0.6 * c.width || p.bottom <= c.top + 0.2 * c.height) return null;
  const bottomBar = document.querySelector(".bottom")?.getBoundingClientRect();
  const bottom = bottomBar && bottomBar.top > p.bottom ? bottomBar.top : c.bottom;
  return { top: p.bottom - c.top, bottom: bottom - c.top };
}

/** How long after an input or interface poke the view counts as moving. */
const MOTION_MS = 150;

/** The part of the screen the bars, the HUD and the scale ladder leave free, in CSS pixels (for the Thread's arrow). */
function freeSky() {
  const root = document.documentElement;
  const px = (name: string, fallback: number) => parseFloat(root.style.getPropertyValue(name)) || fallback;
  const ladder = EDGE_PX;
  const rtl = root.dir === "rtl";
  return { top: px("--topbar-h", 50) + 48, bottom: px("--bottom-h", 120) + 16, left: rtl ? ladder : 24, right: rtl ? 24 : ladder };
}

const jd0 = () => world.clock.jd;
const NO_INSTRUMENTS = { trails: [], ruler: null, cones: [], beam: null };
const trailCache = new Map<string, Vec3[]>();

/** The instruments to draw (ARCHITECTURE 6.3), camera-relative km. Trails are recomputed at most once an hour of clock. */
function instrumentsAt(camera: Position, jd: number, o: Observer, lessonOverlays: readonly string[] = []): { trails: Vec3[][]; ruler: [Vec3, Vec3] | null; cones: [Vec3, Vec3][]; beam: [Vec3, Vec3] | null } {
  // In Explore, the learner's own instruments; in a lesson or Journey, only what the step shows (Phase 4b).
  const explore = useUi.getState().mode === "explore";
  const ins: Pick<ReturnType<typeof useInstruments.getState>, "trails" | "ruler" | "cones"> = explore ? useInstruments.getState() : { trails: [], ruler: null, cones: lessonOverlays.includes("shadow-cones") };
  const rel = (p: Position) => tree.relative(camera, p, jd, "EARTH");
  const pos = drawnPositionsAt(jd);
  const anchorId = observerAnchorId(o);
  const anchor: BodyId = anchorId && isBodyId(anchorId) ? anchorId : "Earth";
  const auKm = tree.get("SOLAR").unitMeters / tree.get("EARTH").unitMeters;
  const trails = ins.trails.filter(isBodyId).filter((id) => id !== anchor).slice(0, MAX_TRAILS).map((id) => {
    const key = `${id}|${anchor}|${Math.round(jd * 24)}`;
    let t = trailCache.get(key);
    if (!t) {
      if (trailCache.size > 64) trailCache.clear();
      t = trail(id, anchor, jd, trailSpanDays(id, anchor), TRAIL_POINTS);
      trailCache.set(key, t);
    }
    // Drawn about the anchor where it is now: the path as seen from the anchor.
    const base = rel(pos.bodies.get(anchor)!);
    const mid = t[(t.length - 1) / 2]!;
    const now = rel(pos.bodies.get(id)!);
    // Pinned so the trail passes through the body as drawn (light-time and all).
    const shift = sub(now, add(base, scale(mid, auKm)));
    return t.map((p) => add(add(base, scale(p, auKm)), shift));
  });
  let ruler: [Vec3, Vec3] | null = null;
  if (ins.ruler?.b) {
    const a = rulerPosition(ins.ruler.a, jd);
    const b = rulerPosition(ins.ruler.b, jd);
    if (a && b) ruler = [rel(a), rel(b)];
  }
  const cones: [Vec3, Vec3][] = [];
  if (ins.cones) {
    const sun = rel(pos.bodies.get("Sun")!);
    for (const id of ["Earth", "Moon"] as const) {
      const c = coneLines(sun, rel(pos.bodies.get(id)!), BODY_TABLE.Sun.radiusKm, BODY_TABLE[id].radiusKm);
      cones.push(...c.umbra, ...c.penumbra);
    }
  }
  let beam: [Vec3, Vec3] | null = null;
  if (lessonOverlays.includes("light-beam")) {
    // Journey 1: from the Sun toward the Earth, as far as the light has got by the clock (modes/learn/beam.ts).
    const sun = rel(pos.bodies.get("Sun")!);
    const earth = rel(pos.bodies.get("Earth")!);
    const toEarth = sub(earth, sun);
    const km = beamAt(jd).km;
    beam = [sun, add(sun, scale(normalize(toEarth), Math.min(km, length(toEarth))))];
  }
  return { trails, ruler, cones, beam };
}

/** The eye's state, held by the frame loop (ARCHITECTURE 6.1: world state is plain objects, not React). */
const surfaceFrame = { n: 0 };

/** The surface maps on screen as honesty items (ARCHITECTURE 6.6), from the index's classes. */
function surfaceItems(shown: readonly { id: string; map: string }[], haze: boolean): { surfaces?: { id: string; tag: "real" | "model" | "illustration"; why: string }[]; earthHaze?: boolean } {
  const idx = surfaceIndex();
  const all = idx ? shown.flatMap((s) => (idx.maps[s.map] ? [{ id: s.id, tag: surfaceTag(idx.maps[s.map]!.tag), why: SURFACE_WHY[s.map] ?? "surfaceArtist" }] : [])) : [];
  // One item per world and reason: the Earth's day and night maps share both (V1A-AUDIT S1).
  const out = all.filter((m, i) => all.findIndex((n) => n.id === m.id && n.why === m.why) === i);
  return { ...(out.length ? { surfaces: out } : {}), ...(haze ? { earthHaze: true } : {}) };
}

/** `luminance`: what the eye adapts to; `starLuminance`: the same eye with Phase 3's sky, which sets which stars show (P4b-A4). */
const eye = { luminance: 0, starLuminance: 0, adapting: false, limitMag: 6.5, by: { kind: "dark" } as EyeSetBy, bodyLuminance: 0, bodyAdapting: false };

/** What the HUD shows of the eye; the store changes only when something it shows changes. */
function publishEye() {
  const e = useEye.getState();
  const by = eye.by;
  if (e.limitMag !== eye.limitMag || e.adapting !== eye.adapting || e.by.kind !== by.kind || e.by.id !== by.id || e.by.day !== by.day) e.set({ limitMag: eye.limitMag, adapting: eye.adapting, by });
}

/** The GPU's name as WebGL reports it ("" where it will not say). */
function rendererName(ctx: WebGLRenderingContext | WebGL2RenderingContext): string {
  const info = ctx.getExtension("WEBGL_debug_renderer_info");
  return String(ctx.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : ctx.RENDERER) ?? "");
}

export function Sky() {
  const { gl, invalidate } = useThree();
  const setDpr = useThree((st) => st.setDpr);
  // The picture tier (ARCHITECTURE 5.4, 11): chosen once the renderer exists; the user's choice wins where it can.
  const hdr = useMemo(() => {
    const nav = typeof navigator === "undefined" ? undefined : (navigator as Navigator & { deviceMemory?: number });
    const tier = chooseTier({
      choice: useTier.getState().choice,
      halfFloat: canHalfFloat(gl),
      touch: typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches,
      ...(nav?.deviceMemory !== undefined ? { memoryGb: nav.deviceMemory } : {}),
      software: isSoftwareRenderer(rendererName(gl.getContext())),
    });
    useTier.getState().setInUse(tier);
    gl.domElement.dataset.tier = tier;
    // V2-DESIGN D10: the low tier's materials apply the same curve as the mid and high tiers' last pass.
    gl.toneMapping = TONE_CURVE === "agx" ? AgXToneMapping : ACESFilmicToneMapping;
    return tier === "low" ? null : new Hdr(gl, tier);
  }, [gl]);
  useEffect(() => {
    const tier = (gl.domElement.dataset.tier ?? "high") as Tier;
    if (typeof window !== "undefined") setDpr(Math.min(window.devicePixelRatio || 1, TIERS[tier].pixelRatioCap));
    return () => hdr?.dispose();
  }, [gl, hdr, setDpr]);
  const layers = useMemo(
    () => ({ solar: new SolarLayer(), earth: new EarthMoonLayer(), stars: new StarsLayer(() => world.invalidate()), galaxy: new GalaxyLayer(), cosmic: new CosmicLayer(), ground: new GroundLayer(), overlays: new OverlayLayer() }),
    [],
  );
  // The Earth's air (ARCHITECTURE 5.6): `scattering` on the mid and high tiers, from tables built once on the GPU.
  const air = useMemo(() => {
    const tier = (gl.domElement.dataset.tier ?? "low") as Tier;
    if (earthAir(tier) !== "scattering" || tier === "low") return null;
    const luts = new AirLuts();
    luts.build(gl);
    layers.ground.enableAir(luts, AIR_STEPS[tier]);
    layers.earth.enableAir(luts, AIR_STEPS[tier]);
    return luts;
  }, [gl, hdr, layers]);
  useEffect(() => () => air?.dispose(), [air]);
  const aim = useMemo(() => new PerspectiveCamera(), []);
  const state = useMemo(() => ({ lastLabelMs: 0, lastSweepMs: 0, pokedMs: -Infinity }), []);
  const publisher = useMemo(() => new Publisher((v) => useWorldView.getState().publish(v), useWorldView.getState()), []);

  useEffect(() => {
    // Input and the interface call this: count it as motion for a moment, so a drag is published at most
    // 10 times a second, and once more when it ends (M4).
    world.invalidate = () => {
      state.pokedMs = performance.now();
      invalidate();
    };
    // A tap opens the menu for what is under it (JOURNEYS 2); a tap while it is open closes it.
    const onTap = (x: number, y: number, finger: boolean) => {
      const tap = useTap.getState();
      if (tap.tap) return tap.close();
      if (!shown.current) return;
      // The Thread's end is a target of its own (JOURNEYS 2.3 "The Thread"): the arrow on the edge always; the ring
      // on home only where the tap finds no body, since home lies on the Earth and the Earth is tapped more often.
      const m = threadShown.marker;
      const nearThread = m !== null && Math.hypot(m.x - x, m.y - y) <= (finger ? FINGER_PX : MOUSE_PX) + 10;
      if (nearThread && !m.inView) return tap.open({ target: { kind: "thread" }, distanceM: threadShown.distanceM, x, y });
      // The galaxies' picture for picking is remade at most every few frames while the eye moves: make it now.
      if (shown.current.galaxySky) shown.current = { ...shown.current, galaxySky: layers.cosmic.freshSky() ?? shown.current.galaxySky };
      const under = tapTarget(shown.current, x, y, finger ? FINGER_PX : MOUSE_PX);
      if (nearThread && under.target.kind === "point") return tap.open({ target: { kind: "thread" }, distanceM: threadShown.distanceM, x, y });
      const target = under;
      // In a lesson, tapping what the step asks for is the step's goal (ARCHITECTURE 7.6), not a menu.
      if (target.target.kind === "body" && useUi.getState().mode === "learn" && tapped(target.target.id)) return;
      // A star is asked for as "star:<source>:<id>" (Journeys 4 and 5); the Sun, seen from afar, as "Sun".
      if (target.target.kind === "star" && useUi.getState().mode === "learn") {
        const r = target.target.ref;
        if (tapped(r.source === "sun" ? "Sun" : `star:${r.source}:${r.id}`)) return;
      }
      tap.open({ ...target, x, y });
    };
    const detach = attachControls(gl.domElement, onTap);
    gl.domElement.tabIndex = 0;
    invalidate();
    return () => {
      detach();
      world.invalidate = () => {};
    };
  }, [gl, invalidate]);

  useFrame((_, dt) => {
    const now = performance.now();
    // The loop advances time only through the gate; while the Calculator holds the clock it is refused.
    if (world.clock.playing) writeClock(advance(world.clock, dt), "loop");
    const { jd } = world.clock;
    const settings = useSettings.getState();

    // The eye: the Observer (ARCHITECTURE 4.4).
    world.observer = settle(world.observer, now);
    // Ride along (JOURNEYS 2.2): behind the body, looking where it goes, as the clock runs.
    {
      const c = world.observer.controller;
      const id = observerAnchorId(world.observer);
      if (c.kind === "orbit" && c.ride && id && isBodyId(id)) world.observer = rideTo(world.observer, rideAngles(id, jd0()));
    }
    // Fly (ARCHITECTURE 4.4): the keys and stick move the eye; a long pause between frames counts as a tenth of a second.
    let speedMS = 0;
    if (world.observer.controller.kind === "fly") {
      const step = Math.min(dt, 0.1);
      const r = stepFly(world.observer, flyInputFor(step), step, observerWorld, jd);
      world.observer = r.observer;
      speedMS = r.speedMS;
    }
    const o = world.observer;
    const pose = observerPose(o, observerWorld, jd, now);
    const camera: Position = pose.position;
    // Light-time (ARCHITECTURE 3.3): what is drawn is as seen from this eye, outside the Calculator (whose clock is locked).
    drawn.seenFrom = o.lightTime === "seen" && useUi.getState().mode !== "calculator" ? camera : null;
    // Beside a lesson panel that lies across the view (an upright phone), the view is framed into the clear band
    // below it (Fable's U3 re-audit, R2). A drawing decision; taps are read through the same view.
    const clear = useUi.getState().mode === "learn" ? clearBand(gl.domElement) : null;
    const frame = framed(pose.aim, pose.up, o.fovDeg, gl.domElement.clientHeight || 1, clear);
    const look: Vec3 = frame.look;
    const up: Vec3 = frame.up;
    const fov = frame.fovDeg;
    const distanceMeters = viewDistance(o, now);
    // The world stood on, if any (U2: any world with ground or cloud tops); some things are the Earth's alone.
    const standingOn = o.controller.kind === "stand" && o.anchor.kind === "site" ? o.anchor.body : null;
    const standingOnEarth = standingOn === "Earth";
    // The observer holds every frame its anchor and its flight use (ARCHITECTURE 4.7; audit B1).
    frameManager.retain("observer", observerFrames(o), now);
    if (now - state.lastSweepMs > 1000) {
      state.lastSweepMs = now;
      frameManager.sweep(now);
    }

    // Orientation: look along `look` (back at the focus, for Orbit), ecliptic north up.
    setAim(aim, look, up);

    const width = gl.domElement.clientWidth || 1;
    const height = gl.domElement.clientHeight || 1;
    const pixelsPerRadian = height / 2 / Math.tan(((fov / 2) * Math.PI) / 180);
    const weight = earthMoonWeight(cameraDistanceTo("Earth", camera, jd));
    // Stand and "look from here" always use true sizes (ARCHITECTURE 4.5).
    const planetFactor = standingOn ? 1 : enlargement(distanceMeters, settings.trueScale);
    // Standing: the site's east-north-up axes, for the ground, the sky and refraction (ARCHITECTURE 4.3, 5.6).
    const enuToEcliptic: Quaternion | null = standingOn ? tree.get(camera.frame).rotationToParent(jd) : null;
    // Refraction is the Earth's air; elsewhere nothing lifts the sky (until scattering, U2 item 9).
    const lift = enuToEcliptic && standingOnEarth ? (v: Vec3) => liftEcliptic(v, enuToEcliptic) : undefined;
    const moonFactor = moonGroundFactor(standingOnEarth, fov);
    let sunAltDeg: number | null = null;
    if (enuToEcliptic) {
      const sunEnu = normalize(quatRotate(quatConjugate(enuToEcliptic), tree.relative(camera, drawnPositionsAt(jd).bodies.get("Sun")!, jd, "EARTH")));
      const world = standingOn && standingOn !== "Earth" && isBodyId(standingOn) ? { id: standingOn, radiusM: BODY_TABLE[standingOn].radiusKm * 1000, color: bodyColor(standingOn) } : undefined;
      const moonEnu = standingOnEarth ? normalize(quatRotate(quatConjugate(enuToEcliptic), tree.relative(camera, drawnPositionsAt(jd).bodies.get("Moon")!, jd, "EARTH"))) : undefined;
      layers.ground.update({ enuToEcliptic, sunEnu, ...(moonEnu ? { moonEnu } : {}), ...(world ? { world } : {}) });
      // Without air the daytime sky is black: the star limit of the ground view is the Earth's alone.
      sunAltDeg = world ? null : layers.ground.sunAltDeg;
    }
    const observerPc = tree.toFrame(camera, "LOCAL", jd);
    // The eye (ARCHITECTURE 5.5): adaptation computed from what is in view, followed in real seconds. The Calculator
    // keeps Phase 3's twilight limit exactly (its sky is locked, ARCHITECTURE 3.1). The telescope adds 5·log10(N).
    // V1b: the discs the layers drew last frame, for the highlight floor (the eye moves over a few frames anyway).
    const viewBasis = () => {
      const axis = (x: number, y: number, z: number) => fromThree(new Vector3(x, y, z).applyQuaternion(aim.quaternion));
      return { fwd: axis(0, 0, -1), right: axis(1, 0, 0), up: axis(0, 1, 0) };
    };
    const worldsFloor = (lookV: Vec3, fovDeg: number, aspect: number): { floor: number; by: LitDisc | null; discs: LitDisc[] } => {
      // The view's own axes, from the camera as aimed this frame (three's axes back to the ecliptic).
      const axis = (x: number, y: number, z: number) => fromThree(new Vector3(x, y, z).applyQuaternion(aim.quaternion));
      const basis = { fwd: axis(0, 0, -1), right: axis(1, 0, 0), up: axis(0, 1, 0) };
      const lit = (d: { rel: Vec3; angR: number; sizePx: number; sunDir: Vec3 }) => {
        const share = litInView(d.rel, d.angR, d.sizePx, d.sunDir, lookV, fovDeg, aspect, basis);
        return share === undefined ? {} : { litInView: share };
      };
      // V2-DESIGN D9: the floor's view test is the rectangle, not the cone through its corners.
      const discs = [
        ...layers.solar.litDiscs.map((d): LitDisc => ({ ...d, inView: discInRect(d.rel, d.angR, basis, fovDeg, aspect), ...lit(d) })),
        ...layers.earth.litDiscs.map((d): LitDisc => ({ ...d, inView: d.weight * discInRect(d.rel, d.angR, basis, fovDeg, aspect), ...lit(d) })),
      ];
      const out = highlightFloorBy(discs);
      // For the tests: which disc sets the floor, and what of it is lit and in view.
      const by = out.by;
      gl.domElement.dataset.floorBy = by ? `${by.id}:${by.litInView === undefined ? "-" : by.litInView.toFixed(3)}` : "";
      return { ...out, discs };
    };
    // V2-DESIGN D8 (V1b-11): the eye counts a disc's whole light even when none of its sunlit part is on screen; for
    // the worlds' exposure that disc is left out in step with what of it is lit and in view.
    let baseScene: { scene: EyeScene; shade: boolean; luminance: number } | null = null;
    // V2-DESIGN D3: the share of the Sun not hidden by a nearer world, for the low tier's glare.
    let sunSeenNow = 1;
    const targetFor = (f: { floor: number; by: LitDisc | null; discs: LitDisc[] }): number => {
      if (!baseScene) return Math.max(L_DARK, f.floor);
      const { scene, shade, luminance } = baseScene;
      const by = f.by;
      if (!by || by.litInView === undefined || by.litInView >= LIT_SHARE_FULL) return Math.max(luminance, f.floor);
      const without = scene.sources.some((s) => s.id === by.id) ? adaptation({ ...scene, sources: scene.sources.filter((s) => s.id !== by.id) }, shade).luminance : luminance;
      return worldsTarget(f.discs, by, luminance, without);
    };
    let limitMag: number;
    const uiMode = useUi.getState().mode;
    const hadDiscs = layers.solar.litDiscs.length + layers.earth.litDiscs.length > 0;
    if (uiMode === "calculator") {
      limitMag = starLimitMag(sunAltDeg) + telescopeGain(fov);
      eye.luminance = 0;
      eye.starLuminance = 0;
      // Its eye is not computed (its sky is locked); only the highlight floor sets the worlds' exposure (V1B-DESIGN D3).
      const { floor } = worldsFloor(look, fov, width / height);
      eye.bodyLuminance = stepAdaptation(eye.bodyLuminance, Math.max(L_DARK, floor), Math.min(dt, ADAPT_MAX_DT_S));
      eye.bodyAdapting = !settled(eye.bodyLuminance, Math.max(L_DARK, floor));
    } else {
      // U2-A22 (Phase 4b): under the scattering air the eye adapts to the computed sky in view.
      const airByScattering = standingOnEarth && layers.ground.airShown && enuToEcliptic !== null;
      const sceneNow = eyeScene({ eye: camera, jd, look, fovDeg: fov, aspect: width / height, heightPx: height, standingOn: standingOn && isBodyId(standingOn) ? standingOn : null, enuToEcliptic, stars: starField.near, eyePc: [observerPc.x, observerPc.y, observerPc.z], ...(airByScattering ? { air: "scattering" as const } : {}) });
      const shade = useEye.getState().shade;
      const target = adaptation(sceneNow, shade);
      // Which stars show stays on SPEC-SKY's rule (P4b-A4): the same eye, with Phase 3's sky.
      const starTarget = sceneNow.skyRule === sceneNow.skyLuminance ? target : adaptation({ ...sceneNow, skyLuminance: sceneNow.skyRule }, shade);
      const step = Math.min(dt, ADAPT_MAX_DT_S);
      eye.luminance = stepAdaptation(eye.luminance, target.luminance, step);
      eye.starLuminance = stepAdaptation(eye.starLuminance, starTarget.luminance, step);
      eye.adapting = !settled(eye.luminance, target.luminance) || !settled(eye.starLuminance, starTarget.luminance);
      eye.by = { kind: target.by.kind, ...(target.by.id ? { id: target.by.id } : {}), ...(target.by.kind === "sky" ? { day: (sceneNow.sunAltDeg ?? -90) > 0 } : {}) };
      // V1b: the worlds' own exposure, never darker than the brightest lit disc needs (ARCHITECTURE 5.5, the highlight
      // floor). The stars keep the eye above; the floor only keeps a surface from being written white (V1B-DESIGN D3).
      baseScene = { scene: sceneNow, shade, luminance: target.luminance };
      sunSeenNow = sceneNow.sunSeen;
      const bodyTarget = targetFor(worldsFloor(look, fov, width / height));
      eye.bodyLuminance = stepAdaptation(eye.bodyLuminance, bodyTarget, step);
      eye.bodyAdapting = !settled(eye.bodyLuminance, bodyTarget);
      // Rounded, so the stars are rebuilt as the eye moves but not on every tiny step.
      limitMag = Math.round(starLimit(eye.starLuminance, telescopeGain(fov)) * 20) / 20;
    }
    eye.limitMag = limitMag;
    // For tests (U2-A22): what the eye adapts to and what sets the stars, cd/m².
    gl.domElement.dataset.eyeCd = eye.luminance.toPrecision(3);
    gl.domElement.dataset.starCd = eye.starLuminance.toPrecision(3);
    gl.domElement.dataset.bodyCd = eye.bodyLuminance.toPrecision(3);
    const bodyExposure = exposure(eye.bodyLuminance);
    // The Earth's air by scattering dims and reddens what is low in the sky (ARCHITECTURE 5.6).
    const airOn = standingOnEarth && layers.ground.airShown && enuToEcliptic !== null;
    const zen = airOn ? quatRotate(enuToEcliptic!, vec3(0, 0, 1)) : null;
    const airTint = zen
      ? (rel: Vec3) => horizonTint((Math.asin(Math.max(-1, Math.min(1, dot(normalize(rel), zen)))) * 180) / Math.PI)
      : undefined;
    // U3: the star tiles of both catalogues, asked for from where the eye is (ARCHITECTURE 9.2).
    const tierNow = (gl.domElement.dataset.tier ?? "low") as Tier;
    starField.start(tierNow, () => world.invalidate());
    // Deep time (ARCHITECTURE 3.2) moves the stars along their lines and, from the ground, turns the sky by precession.
    const deep = deepYears();
    const starJd = jd + deep * 365.25;
    starField.update([observerPc.x, observerPc.y, observerPc.z], limitMag, starJd, now, tierNow);
    const nowYear = 2000 + (jd - 2451545) / 365.25;
    const turn = deep !== 0 && enuToEcliptic ? deepTurn(nowYear, nowYear + deep) : undefined;
    // The lesson's overlays (ARCHITECTURE 6.3): only in Learn mode. Journey 5's figures go with the stars.
    const lesson = useLesson.getState();
    // U6: Play the calendar's scene draws its own lines in Explore, from the moment it planted them.
    const play = usePlay.getState();
    const playOn = useUi.getState().mode === "explore" && play.open && play.scene !== null;
    const overlaysOn = useUi.getState().mode === "learn" && lesson.id ? lesson.overlays : playOn ? [...SCENE_TABLE[play.scene!].overlays] : [];
    const named = (prefix: string) => (["orion", "dipper"] as const).filter((n) => overlaysOn.includes(`${prefix}-${n}` as never));
    const figures = { lines: named("figure"), ghosts: named("ghost"), marks: named("marks"), nowJd: jd };
    const allLines = (uiMode === "explore" && useSettings.getState().lines) || overlaysOn.includes("figures");
    // U4: the Milky Way model, from where the eye is in GALAXY (ARCHITECTURE 4.3 layer 5).
    const eyeGal = tree.toFrame(camera, "GALAXY", jd);
    const pastSun = Math.hypot(observerPc.x, observerPc.y, observerPc.z) * (648000 / Math.PI) > SYS_RADIUS_AU;
    const ov = (id: string) => (overlaysOn as readonly string[]).includes(id);
    const galaxyAllowed = milkyWayAllowed({ mode: uiMode, pastSun, standing: standingOn !== null, overlays: overlaysOn as readonly string[] });
    const marks = { equator: ov("galactic-equator"), centre: ov("galactic-centre"), bubble: ov("eye-bubble") };
    layers.galaxy.setPixelRatio(gl.getPixelRatio());
    layers.stars.setPixelRatio(gl.getPixelRatio());
    layers.cosmic.setPixelRatio(gl.getPixelRatio());
    layers.galaxy.update({ eye: [eyeGal.x, eyeGal.y, eyeGal.z], limitMag, tier: tierNow, deepYears: deep, allowed: galaxyAllowed, marks });
    // U4: the galaxies, from where the eye is (ARCHITECTURE 4.3 layer 6), once out past the Sun's neighbourhood.
    const fromSunPc = Math.hypot(observerPc.x, observerPc.y, observerPc.z);
    const galaxiesOn = uiMode !== "calculator" && galaxiesShown(fromSunPc, overlaysOn as readonly string[]);
    if (galaxiesOn) void loadGalaxies(() => world.invalidate());
    layers.cosmic.update(galaxyFile(), [observerPc.x / 1e6, observerPc.y / 1e6, observerPc.z / 1e6], galaxiesOn, localGroupNames(), (gl.domElement.dataset.tier ?? "low") as Tier, (overlaysOn as readonly string[]).includes("galaxies") ? featureScale(width, height) : 0);
    layers.stars.update({ observerPc, limitMag, enuToEcliptic, jd: starJd, tint: airOn ? horizonTint : undefined, pxPerRad: height / 2 / Math.tan((fov * Math.PI) / 360), lines: allLines, figures, ...(turn ? { turn } : {}) });

    layers.overlays.update({ jd, camera, active: overlaysOn, refJd: playOn ? play.ref : lesson.refJd, forward: normalize(look), stage: lesson.presses, ...(lift ? { lift } : {}) });
    // The Thread home (ARCHITECTURE 6.3): always on outside the Calculator and in a Journey; a lesson draws its own.
    threadShown.dir = null;
    const finding = lesson.id !== null && !lesson.hint && findLesson(lesson.id)?.lesson.steps[lesson.index]?.labels === "hidden";
    if (threadDrawn(useUi.getState().mode, lesson.id, finding)) {
      const h = threadHome(camera, jd, drawn.seenFrom ? "seen" : "now");
      threadShown.distanceM = h.distanceM;
      if (!h.atHome) threadShown.dir = tree.relative(camera, h.home, jd, "EARTH");
    }
    layers.overlays.updateHome(threadShown.dir ? threadLine(threadShown.dir, look, up) : null);
    const lessonShows = overlaysOn as readonly string[];
    const instrumentsOn = useUi.getState().mode === "explore" || lessonShows.includes("light-beam") || lessonShows.includes("shadow-cones");
    layers.overlays.updateInstruments(instrumentsOn ? instrumentsAt(camera, jd, world.observer, lessonShows) : NO_INSTRUMENTS);
    gl.domElement.dataset.beam = layers.overlays.beamShown ? "1" : "0";
    gl.domElement.dataset.cones = layers.overlays.conesShown ? "1" : "0";

    // V1: the surface maps, loaded as bodies grow large enough to show them (render/surfaces.ts).
    surfaceFrame.n++;
    const surfaces: SurfaceCtx = { tier: (gl.domElement.dataset.tier ?? "low") as Tier, frame: surfaceFrame.n, invalidate: () => world.invalidate(), gl };
    // What this frame shows, so that a tap can be turned into a ray without any work per frame (ARCHITECTURE 4.9).
    const factors = { earthMoonWeight: weight, planetFactor, sunFactor: sunEnlargement(planetFactor), pixelsPerRadian, focusId: observerAnchorId(world.observer) };
    shown.current = {
      eye: camera,
      look,
      up,
      fovDeg: fov,
      width,
      height,
      jd,
      factors,
      standingOnEarth,
      standingOn,
      anchorDistanceM: distanceMeters,
      // Under deep time the Moon is hidden, so nothing is drawn larger than life.
      moonGround: deep !== 0 ? 1 : moonFactor,
      skyGradient: standingOnEarth && !layers.ground.airShown,
      skyScattering: standingOnEarth && layers.ground.airShown,
      earthAir: layers.earth.shellShown,
      starsShown: layers.stars.shown > 0,
      ...(layers.galaxy.seenCount() > 0 || layers.galaxy.homeMarked ? { milkyWay: true } : {}),
      ...(layers.galaxy.homeMarked && deep !== 0 ? { sunLap: true } : {}),
      ...(layers.cosmic.sky ? { galaxySky: layers.cosmic.sky, galaxies: layers.cosmic.redshiftPlaces ? "placesModel" : "real" } : {}),
      ...(layers.cosmic.edgeShown ? { universeEdge: true } : {}),
      starDisc: layers.stars.discTag,
      ...(layers.stars.fromTiles ? { starTiles: true } : {}),
      ...(layers.stars.fromTiles && starField.sky ? { starSky: starField.sky } : {}),
      ...(starField.hidden > 0 ? { starsNoDistance: starField.hidden } : {}),
      overlays: overlaysOn,
      ...(o.controller.kind === "fly" ? { speedC: speedInC(speedMS) } : {}),
      ...(eye.adapting ? { adapting: true } : {}),
      ...(deep !== 0 ? { deepYears: deep } : {}),
      ...(layers.stars.exoShown ? { exoplanets: true } : {}),
    };

    const solarItems = layers.solar.update({
      jd,
      camera,
      earthMoonWeight: weight,
      planetFactor,
      sunFactor: sunEnlargement(planetFactor),
      pixelsPerRadian,
      focusId: factors.focusId,
      ...(lift ? { lift } : {}),
      standing: standingOn !== null,
      standingOn,
      onlySun: deep !== 0,
      airTint,
      ...(airTint ? { airScale: layers.ground.displayScale } : {}),
      surfaces,
      bodyExposure,
      pixelRatio: gl.getPixelRatio(),
      ...(uiMode !== "calculator" ? { points: { limitMag: eye.limitMag, sunSeen: sunSeenNow } } : {}),
      ...((gl.domElement.dataset.tier ?? "low") === "low" && standingOn === null && uiMode !== "calculator" ? { glare: { starLuminance: eye.starLuminance, seen: sunSeenNow, view: { basis: viewBasis(), fovDeg: fov, aspect: width / height } } } : {}),
    });
    // For the tests: the low tier's glare round the Sun, its reach beyond the limb in px (V2-DESIGN D3).
    gl.domElement.dataset.glare = layers.solar.glareReachPx.toFixed(0);
    // For the tests: the worlds drawn as points (V2-DESIGN D4).
    gl.domElement.dataset.points = layers.solar.pointsShown.join(",");
    // U5: the asteroids, when the learner has turned them on in Explore or a step shows them (U5-A4).
    const beltOn = (useUi.getState().mode === "explore" && useInstruments.getState().belt) || lessonShows.includes("asteroids");
    if (beltOn && !asteroidFile()) void loadAsteroids(() => world.invalidate());
    layers.solar.updateBelt({ jd, on: beltOn, tier: (gl.domElement.dataset.tier ?? "low") as Tier, pixelRatio: gl.getPixelRatio(), standing: standingOn !== null, onlySun: deep !== 0 });
    // A result from the belt's worker after the clock has stopped needs a frame of its own (U5 audit S8).
    if (beltOn && asteroidFile()) liveBeltPlaces(asteroidFile()!).onReady ??= () => world.invalidate();
    if (layers.solar.beltShown) shown.current = { ...shown.current, asteroids: layers.solar.beltShown, tier: (gl.domElement.dataset.tier ?? "low") as Tier };
    // U5: the comets (Explore switch, or a step's `comets`) and the Perseids' stream (a step's `meteor-stream`).
    const cometsOn = (useUi.getState().mode === "explore" && useInstruments.getState().comets) || lessonShows.includes("comets");
    layers.solar.updateComets({ jd, on: cometsOn, stream: lessonShows.includes("meteor-stream"), pixelRatio: gl.getPixelRatio(), standing: standingOn !== null, onlySun: deep !== 0, view: { q: aim.quaternion, fovDeg: fov, aspect: width / height } });
    if (layers.solar.cometsShown) shown.current = { ...shown.current, comets: layers.solar.cometsShown };
    const earthItems = layers.earth.update({ pixelRatio: gl.getPixelRatio(), points: uiMode !== "calculator", jd, camera, weight: deep !== 0 ? 0 : weight, pixelsPerRadian, standingOnEarth, standingOnMoon: standingOn === "Moon", moonFactor, ...(lift ? { lift } : {}), airTint, ...(airTint ? { airScale: layers.ground.displayScale } : {}), surfaces, bodyExposure, clouds: useUi.getState().mode === "explore" && useInstruments.getState().clouds });
    // V2-DESIGN D11: the bodies drawn on an extrapolated brightness, from both layers (the honesty tag filters to the screen).
    const extrapolated = [...new Set([...layers.solar.brightnessExtrapolated, ...layers.earth.brightnessExtrapolated])];
    if (extrapolated.length > 0 || shown.current.brightnessExtrapolated) shown.current = { ...shown.current, brightnessExtrapolated: extrapolated };
    // The surface items come from this frame's layers, after they have dressed the worlds: a map that arrives
    // wakes one frame only, so last frame's list would leave the tag behind (V1).
    shown.current = { ...shown.current, ...surfaceItems([...layers.solar.surfacesShown, ...(weight > 0.5 ? layers.earth.surfacesShown : [])], layers.earth.hazeShown && weight > 0.5) };
    // For the picture tests (V1): whether every surface map asked for has arrived.
    gl.domElement.dataset.textures = surfacesSettled() && reliefSettled() ? "ready" : "loading";
    // V3A-AUDIT S2: whether the rings' measured profile, not the stand-in, is on their face.
    gl.domElement.dataset.ringProfile = layers.solar.ringProfileShown ? "1" : "0";

    // V1B-AUDIT S1: the floor above was read from last frame's discs. Read again from this frame's, a change the eye
    // has not caught up with asks for the next frame (ticking "True scale" moved no clock and drew nothing more), and
    // discs that were not there last frame (a load, the first frame after a jump) set the exposure at once: a white
    // first look at Jupiter while the eye climbed was the alternative.
    {
      const fresh = worldsFloor(look, fov, width / height);
      const bodyTarget = targetFor(fresh);
      if (!hadDiscs && fresh.floor > 0 && !settled(eye.bodyLuminance, bodyTarget)) {
        eye.bodyLuminance = bodyTarget;
        world.invalidate();
      }
      if (!settled(eye.bodyLuminance, bodyTarget)) eye.bodyAdapting = true;
      gl.domElement.dataset.bodyCd = eye.bodyLuminance.toPrecision(3);
    }

    // Depth bands (ARCHITECTURE 4.3): each layer splits when its contents span more than 100,000 : 1.
    // Layers far to near, each layer's bands far to near, the depth buffer cleared between passes.
    // Depth is measured along the line of sight: the near and far planes are planes.
    const forward = normalize(look);
    // The Earth–Moon layer leaves at least one pass to the Solar layer, so the total stays within the budget.
    const earthBands = layers.earth.scene.visible ? depthBands(alongSight(earthItems, forward), MAX_PASSES - 1) : [];
    const solarBudget = MAX_PASSES - earthBands.length;
    // Orbit lines have no depth item: the bands also cover the depths they span (audit S1).
    const solarBands = coverSpan(depthBands(alongSight(solarItems, forward), solarBudget), orbitSpan(camera, jd, forward), solarBudget);
    gl.autoClear = false;
    // Mid and high tiers: every pass draws into the half-float scene buffer (ARCHITECTURE 5.4).
    hdr?.begin(gl);
    gl.setClearColor(0x000000, 1);
    gl.clear(true, true, true);
    let passes = 0;
    // Far to near: the sky of the place you stand (layer 1's background), then the stars (layer 4).
    const background = (scene: Scene, cam: PerspectiveCamera) => {
      cam.quaternion.copy(aim.quaternion);
      cam.position.set(0, 0, 0);
      cam.fov = fov;
      cam.aspect = width / height;
      cam.updateProjectionMatrix();
      cam.updateMatrixWorld();
      gl.render(scene, cam);
    };
    if (standingOnEarth) {
      layers.ground.setView(aim.quaternion, fov, width / height);
      background(layers.ground.skyScene, layers.ground.skyCamera);
    }
    background(layers.cosmic.scene, layers.cosmic.camera);
    background(layers.galaxy.scene, layers.galaxy.camera);
    // For the tests: how many of the Milky Way's particles were drawn with any light, and whether home is marked.
    gl.domElement.dataset.galaxies = String(layers.cosmic.shown);
    gl.domElement.dataset.universeEdge = layers.cosmic.edgeShown ? "1" : "0";
    // For the picture tests (U4 audit B2): the Galaxy's pole in the view, to tell each pixel's galactic latitude.
    gl.domElement.dataset.galaxyPole = layers.cosmic.stripePole().map((v) => v.toFixed(6)).join(" ");
    gl.domElement.dataset.milkyWay = `${layers.galaxy.shown}${layers.galaxy.homeMarked ? " home" : ""}`;
    gl.domElement.dataset.galaxyMarks = layers.galaxy.marksShown.join(" ");
    background(layers.stars.scene, layers.stars.camera);
    // For the tests (Fable's U3 audit, B2): how many of Journey 5's lines and rings are on screen.
    const fig = layers.stars.figuresOnScreen();
    gl.domElement.dataset.figures = `lines:${fig.lines} ghosts:${fig.ghosts} marks:${fig.marks} all:${fig.all}`;
    // The same, counting only what lies clear of the lesson panel (Fable's U3 re-audit, R2).
    const ndc = (px: number) => 1 - (2 * px) / height;
    const figClear = layers.stars.figuresOnScreen(clear ? [ndc(clear.bottom), ndc(clear.top)] : undefined);
    gl.domElement.dataset.figuresClear = `lines:${figClear.lines} ghosts:${figClear.ghosts} marks:${figClear.marks} all:${figClear.all}`;
    // U5 audit B1: the asteroids and comets, in their own pass (no depth), so no band's planes cut them.
    if (layers.solar.smallScene.children.some((o) => o.visible)) {
      const cam = layers.solar.camera;
      cam.quaternion.copy(aim.quaternion);
      cam.position.set(0, 0, 0);
      cam.fov = fov;
      cam.aspect = width / height;
      cam.near = SMALL_BODY_NEAR_AU;
      cam.far = SMALL_BODY_FAR_AU;
      cam.updateProjectionMatrix();
      cam.updateMatrixWorld();
      gl.render(layers.solar.smallScene, cam);
    }
    for (const [layer, items, bands] of [
      [layers.solar, solarItems, solarBands],
      [layers.earth, earthItems, earthBands],
    ] as const) {
      const shown = items.map((it) => it.object?.visible === true);
      for (const band of bands) {
        const cam = layer.camera;
        cam.quaternion.copy(aim.quaternion);
        cam.position.set(0, 0, 0);
        cam.fov = fov;
        cam.aspect = width / height;
        cam.near = band.near;
        cam.far = band.far;
        cam.updateProjectionMatrix();
        cam.updateMatrixWorld();
        // Only this band's bodies; what has no depth item of its own (orbits, markers, lights) is in every pass.
        items.forEach((it, i) => {
          if (it.object) it.object.visible = shown[i]! && band.items.includes(i);
        });
        if (passes > 0) gl.clearDepth();
        gl.render(layer.scene, cam);
        passes++;
      }
      items.forEach((it, i) => {
        if (it.object) it.object.visible = shown[i]!;
      });
    }

    // Layer 1's ground, nearest of all, last: it hides what is below the horizon.
    if (standingOn) {
      gl.clearDepth();
      background(layers.ground.groundScene, layers.ground.groundCamera);
    }
    // The overlays last, over everything: they are annotations, not things in the world.
    if (layers.overlays.shown > 0) background(layers.overlays.scene, layers.overlays.camera);
    // Bloom and the tone curve, onto the canvas.
    hdr?.end(gl, dt);

    if (now - state.lastLabelMs > 33) {
      state.lastLabelMs = now;
      // Earth–Moon labels first so they win over the Solar layer's duplicates.
      const compass = standingOn ? layers.ground.labels : [];
      let bodies = [...layers.earth.labels, ...layers.solar.labels];
      // Light-time: the Earth–Moon layer's bodies get their echo's words too, under their names (JOURNEYS 4.4).
      if (drawn.seenFrom) {
        const seen = seenFrom(drawn.seenFrom, jd);
        for (const l of layers.earth.labels) {
          if (l.id !== "Earth" && l.id !== "Moon") continue;
          const tauS = (seen.tauDays.get(l.id) ?? 0) * 86400;
          bodies.push({ id: `echo.${l.id}`, position: l.position.clone(), alpha: 0.6, text: echoText(l.id, tauS, i18n.language, (k, o) => (o ? i18n.t(k, o) : i18n.t(k)), false) });
        }
      }
      if (enuToEcliptic) {
        // From the ground, what is below the horizon is hidden by it, and so is its name.
        const zenith = toThree(quatRotate(enuToEcliptic, vec3(0, 0, 1)));
        bodies = bodies.filter((l) => l.position.dot(zenith) >= -0.02 * l.position.length());
      }
      // Out among the stars the planets' names pile on the Sun's: drawn only where they part (Fable's U3 audit, S1).
      const farOut = Math.hypot(observerPc.x, observerPc.y, observerPc.z) > CROWD_FROM_PC;
      placeLabels([...bodies, ...compass, ...layers.cosmic.labels, ...layers.galaxy.labels], layers.solar.camera, width, height, farOut);
      threadShown.marker = threadShown.dir && shown.current ? threadMarker(shown.current, threadShown.dir, freeSky()) : null;
      placeThreadMarker(threadShown.marker);
      publishEye();
    }
    const flying = world.observer.controller.kind === "flight" || (world.observer.controller.kind === "fly" && flyActive());
    const moving = world.clock.playing || flying || now - state.pokedMs < MOTION_MS;
    publisher.frame(now, worldViewAt(now, weight < 1 ? planetFactor : 1), moving);
    if (world.clock.playing || flying || layers.solar.busy || publisher.pending || eye.adapting || eye.bodyAdapting) invalidate();
  }, 1);

  return null;
}

