/**
 * The frame loop of ARCHITECTURE 6.2: advance the clock, read positions,
 * move the camera, compute camera-relative transforms per layer, draw the
 * layers far to near with the depth buffer cleared between them, place labels.
 */
import { useEffect, useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { PerspectiveCamera } from "three";
import { scale, type Position, type Vec3 } from "@khu/frames";
import { cameraOffset, depthRange, earthMoonWeight, enlargement, sunEnlargement } from "../world/camera.ts";
import { advance, dataQuality } from "../world/clock.ts";
import { cameraDistanceTo, cameraPosition, frameManager, observerWorld, world } from "../world/world.ts";
import { observerAnchorId, observerPose, settle, viewDistance } from "../world/observer.ts";
import { useSettings, useWorldView } from "../state/stores.ts";
import type { FocusId } from "../url.ts";
import { attachControls } from "./controls.ts";
import { EarthMoonLayer } from "./layers/EarthMoonLayer.ts";
import { SolarLayer } from "./layers/SolarLayer.ts";
import { placeLabels } from "./labels.ts";
import { toThree } from "./toThree.ts";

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
    let up: Vec3 | null = null; // null: ecliptic north, set exactly as the old rig set it
    let fov = FOV;
    let distanceMeters: number;
    let standingOnEarth = false;
    if (useObserver) {
      world.observer = settle(world.observer, now);
      const o = world.observer;
      const pose = observerPose(o, observerWorld, jd, now);
      camera = pose.position;
      look = pose.aim;
      if (!(pose.up.x === 0 && pose.up.y === 0 && pose.up.z === 1)) up = pose.up;
      fov = o.fovDeg;
      distanceMeters = viewDistance(o, now);
      standingOnEarth = o.controller.kind === "stand" && o.anchor.kind === "site" && o.anchor.body === "Earth";
      if (now - state.lastSweepMs > 1000) {
        state.lastSweepMs = now;
        frameManager.sweep(now);
      }
    } else {
      camera = cameraPosition(jd, now);
      look = scale(cameraOffset(rig), -1);
      distanceMeters = rig.distanceMeters;
    }

    // Orientation: look from the camera along `look` (back at the focus, for Orbit), ecliptic north up.
    const forward = toThree(look).normalize();
    aim.position.set(0, 0, 0);
    if (up) toThree(up, aim.up);
    else aim.up.set(0, 1, 0);
    aim.lookAt(forward);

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

    for (const [layer, items] of [
      [layers.solar, solarItems],
      [layers.earth, earthItems],
    ] as const) {
      const cam = layer.camera;
      const { near, far } = depthRange(items);
      cam.quaternion.copy(aim.quaternion);
      cam.position.set(0, 0, 0);
      cam.fov = fov;
      cam.aspect = width / height;
      cam.near = near;
      cam.far = far;
      cam.updateProjectionMatrix();
      cam.updateMatrixWorld();
    }

    gl.autoClear = false;
    gl.setClearColor(0x000000, 1);
    gl.clear(true, true, true);
    gl.render(layers.solar.scene, layers.solar.camera);
    if (layers.earth.scene.visible) {
      gl.clearDepth();
      gl.render(layers.earth.scene, layers.earth.camera);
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

