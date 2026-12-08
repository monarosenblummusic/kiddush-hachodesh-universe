/**
 * The frame loop of ARCHITECTURE 6.2: advance the clock, read positions,
 * move the camera, compute camera-relative transforms per layer, draw the
 * layers far to near with the depth buffer cleared between them, place labels.
 */
import { useEffect, useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { PerspectiveCamera } from "three";
import type { Position, Vec3 } from "@khu/frames";
import { MAX_PASSES, depthBands, earthMoonWeight, enlargement, sunEnlargement } from "../world/camera.ts";
import { advance, dataQuality } from "../world/clock.ts";
import { cameraDistanceTo, cameraPosition, frameManager, observerWorld, world } from "../world/world.ts";
import { observerAnchorId, observerPose, settle, viewDistance } from "../world/observer.ts";
import { useSettings, useWorldView } from "../state/stores.ts";
import type { FocusId } from "../url.ts";
import { attachControls } from "./controls.ts";
import { EarthMoonLayer } from "./layers/EarthMoonLayer.ts";
import { SolarLayer } from "./layers/SolarLayer.ts";
import { placeLabels } from "./labels.ts";
import { rigLook, setAim } from "./aim.ts";

const FOV = 45;

export function Sky() {
  const { gl, invalidate } = useThree();
  const layers = useMemo(() => ({ solar: new SolarLayer(), earth: new EarthMoonLayer() }), []);
  const aim = useMemo(() => new PerspectiveCamera(), []);
  const state = useMemo(() => ({ lastLabelMs: 0, lastPublishMs: 0, lastSweepMs: 0 }), []);

  useEffect(() => {
    world.invalidate = invalidate;
    const detach = attachControls(gl.domElement);
    gl.domElement.tabIndex = 0;
    invalidate();
    return () => {
      detach();
      world.invalidate = () => {};
    };
  }, [gl, invalidate]);

  useFrame((_, dt) => {
    const now = performance.now();
    world.clock = advance(world.clock, dt);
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
    const earthBands = layers.earth.scene.visible ? depthBands(earthItems) : [];
    const solarBands = depthBands(solarItems, Math.max(1, MAX_PASSES - earthBands.length));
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
    if (now - state.lastPublishMs > 100 || !world.clock.playing) {
      state.lastPublishMs = now;
      useWorldView.getState().publish({
        jd,
        rate: world.clock.rate,
        playing: world.clock.playing,
        focus: useObserver ? ((observerAnchorId(world.observer) ?? "Earth") as FocusId) : rig.flight ? rig.flight.to : rig.focus,
        distanceMeters: useObserver ? viewDistance(world.observer, now) : rig.distanceMeters,
        quality: dataQuality(jd),
        enlargement: weight < 1 ? planetFactor : 1,
      });
    }
    const flying = useObserver ? world.observer.controller.kind === "flight" : rig.flight !== null;
    if (world.clock.playing || flying || layers.solar.busy) invalidate();
  }, 1);

  return null;
}

