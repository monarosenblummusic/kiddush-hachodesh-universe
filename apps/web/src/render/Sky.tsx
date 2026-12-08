/**
 * The frame loop of ARCHITECTURE 6.2: advance the clock, read positions,
 * move the camera, compute camera-relative transforms per layer, draw the
 * layers far to near with the depth buffer cleared between them, place labels.
 */
import { useEffect, useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { PerspectiveCamera } from "three";
import { normalize, type Position, type Vec3 } from "@khu/frames";
import { MAX_PASSES, alongSight, coverSpan, depthBands, earthMoonWeight, enlargement, sunEnlargement } from "../world/camera.ts";
import { advance, writeClock } from "../world/clock.ts";
import { cameraDistanceTo, cameraPosition, frameManager, observerWorld, world } from "../world/world.ts";
import { observerPose, settle, viewDistance } from "../world/observer.ts";
import { observerFrames } from "../world/frames.ts";
import { orbitSpan } from "../world/solar.ts";
import { Publisher, worldViewAt } from "../state/publisher.ts";
import { useSettings, useTap, useWorldView } from "../state/stores.ts";
import { FINGER_PX, MOUSE_PX, shown, tapTarget } from "../world/pick.ts";
import { attachControls } from "./controls.ts";
import { EarthMoonLayer } from "./layers/EarthMoonLayer.ts";
import { SolarLayer } from "./layers/SolarLayer.ts";
import { placeLabels } from "./labels.ts";
import { rigLook, setAim } from "./aim.ts";

const FOV = 45;
/** How long after an input or interface poke the view counts as moving. */
const MOTION_MS = 150;

export function Sky() {
  const { gl, invalidate } = useThree();
  const layers = useMemo(() => ({ solar: new SolarLayer(), earth: new EarthMoonLayer() }), []);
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
    // The menu's actions move the Observer, so it opens only with the switch on "observer" (STATUS flag U1-A7).
    const onTap = (x: number, y: number, finger: boolean) => {
      const tap = useTap.getState();
      if (tap.tap) return tap.close();
      if (useSettings.getState().observer !== "observer" || !shown.current) return;
      tap.open({ ...tapTarget(shown.current, x, y, finger ? FINGER_PX : MOUSE_PX), x, y });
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
    const rig = world.rig;
    const settings = useSettings.getState();
    const useObserver = settings.observer === "observer";

    // The eye: the old rig, or the Observer (ARCHITECTURE 12.3 rule 3). Both feed the same layers.
    let camera: Position;
    let look: Vec3;
    let up: Vec3 | null = null; // null: ecliptic north
    let fov = FOV;
    let distanceMeters: number;
    let standingOnEarth = false;
    if (useObserver) {
      world.observer = settle(world.observer, now);
      const o = world.observer;
      const pose = observerPose(o, observerWorld, jd, now);
      camera = pose.position;
      look = pose.aim;
      up = pose.up;
      fov = o.fovDeg;
      distanceMeters = viewDistance(o, now);
      standingOnEarth = o.controller.kind === "stand" && o.anchor.kind === "site" && o.anchor.body === "Earth";
      // The observer holds every frame its anchor and its flight use (ARCHITECTURE 4.7; audit B1).
      frameManager.retain("observer", observerFrames(o), now);
      if (now - state.lastSweepMs > 1000) {
        state.lastSweepMs = now;
        frameManager.sweep(now);
      }
    } else {
      camera = cameraPosition(jd, now);
      look = rigLook(rig);
      distanceMeters = rig.distanceMeters;
    }

    // Orientation: look along `look` (back at the focus, for Orbit), ecliptic north up.
    setAim(aim, look, up);

    const width = gl.domElement.clientWidth || 1;
    const height = gl.domElement.clientHeight || 1;
    const pixelsPerRadian = height / 2 / Math.tan(((fov / 2) * Math.PI) / 180);
    const weight = earthMoonWeight(cameraDistanceTo("Earth", camera, jd));
    // Stand and "look from here" always use true sizes (ARCHITECTURE 4.5).
    const planetFactor = standingOnEarth ? 1 : enlargement(distanceMeters, settings.trueScale);

    // What this frame shows, so that a tap can be turned into a ray without any work per frame (ARCHITECTURE 4.9).
    const factors = { earthMoonWeight: weight, planetFactor, sunFactor: sunEnlargement(planetFactor) };
    shown.current = { eye: camera, look, up, fovDeg: fov, width, height, jd, factors, standingOnEarth, anchorDistanceM: distanceMeters };

    const solarItems = layers.solar.update({
      jd,
      camera,
      earthMoonWeight: weight,
      planetFactor,
      sunFactor: sunEnlargement(planetFactor),
      pixelsPerRadian,
    });
    const earthItems = layers.earth.update({ jd, camera, weight, pixelsPerRadian, standingOnEarth });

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
    gl.setClearColor(0x000000, 1);
    gl.clear(true, true, true);
    let passes = 0;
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

    if (now - state.lastLabelMs > 33) {
      state.lastLabelMs = now;
      // Earth–Moon labels first so they win over the Solar layer's duplicates.
      placeLabels([...layers.earth.labels, ...layers.solar.labels], layers.solar.camera, width, height);
    }
    const flying = useObserver ? world.observer.controller.kind === "flight" : rig.flight !== null;
    const moving = world.clock.playing || flying || now - state.pokedMs < MOTION_MS;
    publisher.frame(now, worldViewAt(now, useObserver, weight < 1 ? planetFactor : 1), moving);
    if (world.clock.playing || flying || layers.solar.busy || publisher.pending) invalidate();
  }, 1);

  return null;
}

