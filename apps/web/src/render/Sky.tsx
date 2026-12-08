/**
 * The frame loop of ARCHITECTURE 6.2: advance the clock, read positions,
 * move the camera, compute camera-relative transforms per layer, draw the
 * layers far to near with the depth buffer cleared between them, place labels.
 */
import { useEffect, useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { PerspectiveCamera } from "three";
import { scale } from "@khu/frames";
import { cameraOffset, depthRange, earthMoonWeight, enlargement, sunEnlargement } from "../world/camera.ts";
import { advance, dataQuality } from "../world/clock.ts";
import { cameraDistanceTo, cameraPosition, world } from "../world/world.ts";
import { useSettings, useWorldView } from "../state/stores.ts";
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
  const state = useMemo(() => ({ lastLabelMs: 0, lastPublishMs: 0 }), []);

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
    const camera = cameraPosition(jd, now);
    const rig = world.rig;
    const settings = useSettings.getState();

    // Orientation: look from the camera back at the focus, ecliptic north up.
    const forward = toThree(scale(cameraOffset(rig), -1)).normalize();
    aim.position.set(0, 0, 0);
    aim.up.set(0, 1, 0);
    aim.lookAt(forward);

    const width = gl.domElement.clientWidth || 1;
    const height = gl.domElement.clientHeight || 1;
    const pixelsPerRadian = height / 2 / Math.tan(((FOV / 2) * Math.PI) / 180);
    const weight = earthMoonWeight(cameraDistanceTo("Earth", camera, jd));
    const planetFactor = enlargement(rig.distanceMeters, settings.trueScale);

    const solarItems = layers.solar.update({
      jd,
      camera,
      earthMoonWeight: weight,
      planetFactor,
      sunFactor: sunEnlargement(planetFactor),
      pixelsPerRadian,
    });
    const earthItems = layers.earth.update({ jd, camera, weight, pixelsPerRadian });

    for (const [layer, items] of [
      [layers.solar, solarItems],
      [layers.earth, earthItems],
    ] as const) {
      const cam = layer.camera;
      const { near, far } = depthRange(items);
      cam.quaternion.copy(aim.quaternion);
      cam.position.set(0, 0, 0);
      cam.fov = FOV;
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
        focus: rig.flight ? rig.flight.to : rig.focus,
        distanceMeters: rig.distanceMeters,
        quality: dataQuality(jd),
        enlargement: weight < 1 ? planetFactor : 1,
      });
    }
    if (world.clock.playing || rig.flight || layers.solar.busy) invalidate();
  }, 1);

  return null;
}

