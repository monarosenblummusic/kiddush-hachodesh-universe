/**
 * Layer 2, Earth–Moon (ARCHITECTURE 4.3). Frame EARTH, units of kilometres,
 * always true scale (4.5). Phases come from real geometry: the Sun lights both.
 */
import {
  AdditiveBlending,
  AmbientLight,
  NormalBlending,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  DirectionalLight,
  Line,
  LineBasicMaterial,
  LineLoop,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  Points,
  PointsMaterial,
  SRGBColorSpace,
  type ShaderMaterial,
  Scene,
  SphereGeometry,
  Vector3,
} from "three";
import { length, normalize, type Position, type Vec3 } from "@khu/frames";
import { BODY_RADIUS_KM, JERUSALEM, moonGeocentric } from "@khu/ephemeris";
import type { LayerItem } from "../../world/camera.ts";
import { drawnPositionsAt, tree } from "../../world/world.ts";
import { quatToThree, toThree } from "../toThree.ts";
import { setEclipse, withEclipse, type EclipseUniforms } from "../materials/eclipse.ts";
import { eclipseState } from "../shade.ts";
import type { LabelPoint } from "../labels.ts";
import { setShellInside, shellMaterial, type AirLuts } from "../materials/atmosphere.ts";
import { EARTH_SHELL_KM, RIM_MIN_PX, moonDisplay, spaceDisplayScale } from "../../world/air.ts";

/** Points along the lit edge (R3). */
const LIMB_POINTS = 49;
const MOON_ORBIT_SAMPLES = 240;
const SIDEREAL_MONTH = 27.321661;

/** A schematic globe: a latitude–longitude grid, with Jerusalem marked. Real imagery waits for its licence check. */
function gridTexture(): CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const w = 1024;
  const h = 512;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d");
  if (!g) return null;
  g.fillStyle = "#1d4e89";
  g.fillRect(0, 0, w, h);
  for (let lon = -180; lon <= 180; lon += 15) {
    const x = ((lon + 180) / 360) * w;
    g.strokeStyle = lon === 0 ? "rgba(255,255,255,0.7)" : "rgba(255,255,255,0.22)";
    g.lineWidth = lon === 0 ? 2 : 1;
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x, h);
    g.stroke();
  }
  for (let lat = -75; lat <= 75; lat += 15) {
    const y = ((90 - lat) / 180) * h;
    g.strokeStyle = lat === 0 ? "rgba(255,255,255,0.7)" : "rgba(255,255,255,0.22)";
    g.lineWidth = lat === 0 ? 2 : 1;
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(w, y);
    g.stroke();
  }
  g.fillStyle = "#ffcc33";
  g.beginPath();
  g.arc(((JERUSALEM.lon + 180) / 360) * w, ((90 - JERUSALEM.lat) / 180) * h, 4, 0, Math.PI * 2);
  g.fill();
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** `standingOnEarth`: the observer stands on the Earth, so layer 2 does not draw the globe under it (ARCHITECTURE 4.3). */
export type EarthMoonCtx = {
  jd: number;
  camera: Position;
  weight: number;
  pixelsPerRadian: number;
  standingOnEarth?: boolean;
  /** Standing on the Moon (U2): the Moon is the ground, so this layer does not draw it. */
  standingOnMoon?: boolean;
  /** Where the air is drawn by `scattering`: how it dims and reddens a body in this direction (ARCHITECTURE 5.6). */
  airTint?: ((rel: Vec3) => readonly [number, number, number]) | undefined;
  /** With airTint: the ground view's drawing scale, display value per cd/m² (U2-SCATTERING-AUDIT B1). */
  airScale?: number;
  /** From the ground the Moon is drawn this many times larger (ARCHITECTURE 4.5); 1 by default. */
  moonFactor?: number;
  /** From the ground: refraction lifts the Moon as horizontal() does (ARCHITECTURE 5.6). Takes and gives EARTH-axis vectors. */
  lift?: (v: Vec3) => Vec3;
};

export class EarthMoonLayer {
  readonly scene = new Scene();
  readonly camera = new PerspectiveCamera(45, 1, 1, 1e5);
  private readonly earth: Mesh;
  private readonly moon: Mesh;
  private readonly sun = new DirectionalLight(0xffffff, 2.4);
  private readonly earthEclipse: EclipseUniforms;
  private readonly moonEclipse: EclipseUniforms;
  private readonly orbit: LineLoop;
  private readonly jerusalem: Points;
  /** Markers for the Earth and Moon when they are smaller than 3 pixels (ARCHITECTURE 4.5). */
  private readonly markers: Points;
  private readonly markerPos = new Float32Array(6);
  private readonly markerCol = new Float32Array([0.29, 0.53, 0.83, 0, 0.78, 0.78, 0.78, 0]);
  /** From the ground: a soft point of light on the Moon, so the young crescent can be found (Illustration, with the ×3 tag). */
  private readonly glow: Points;
  /**
   * From the ground: the young crescent's lit edge as a line one pixel wide, when the sliver itself is thinner than a
   * pixel and would break into loose dots without anti-aliasing, as on the mid tier (U2-SCATTERING-AUDIT R3).
   */
  private readonly limb: Line;
  /** Whether the lit edge is drawn this frame (tests read it). */
  limbShown = false;
  /** A little light on the night sides in space; none from the ground, where the dark side must not outshine the sky (PHASE3-AUDIT S4). */
  private readonly ambient = new AmbientLight(0xffffff, 0.05);
  private orbitJd = Number.NaN;
  private orbitRefreshMs = 0;
  labels: LabelPoint[] = [];
  /** The Earth's air seen from space (ARCHITECTURE 5.6), on the tiers that draw `scattering`. */
  private shell: Mesh | null = null;
  /** The sunlight's intensity in the ground view. */
  private readonly groundSun = 9;
  /** Whether the air's shell is drawn this frame (the honesty tag reads it). */
  shellShown = false;

  /** Draw the Earth's air from space by scattering, from tables already built on the GPU. */
  enableAir(luts: AirLuts, steps: number): void {
    if (this.shell) return;
    this.shell = new Mesh(new SphereGeometry(BODY_RADIUS_KM.Earth + EARTH_SHELL_KM, 128, 64), shellMaterial({ trans: luts.trans.texture, ms: luts.ms.texture }, steps));
    this.shell.name = "Earth.air";
    this.shell.renderOrder = 1;
    this.earth.add(this.shell);
  }

  constructor() {
    const map = gridTexture();
    this.earth = new Mesh(
      new SphereGeometry(BODY_RADIUS_KM.Earth, 96, 48),
      new MeshStandardMaterial({ color: map ? 0xffffff : 0x2b5fa8, map, roughness: 0.9, metalness: 0 }),
    );
    this.earth.name = "Earth";
    this.moon = new Mesh(new SphereGeometry(BODY_RADIUS_KM.Moon, 64, 32), new MeshStandardMaterial({ color: 0xbdbdbd, roughness: 1, metalness: 0 }));
    this.moon.name = "Moon";
    // Eclipse shadows (ARCHITECTURE 5.7): the Moon's on the Earth, the Earth's on the Moon; earthshine is planetshine.
    this.earthEclipse = withEclipse(this.earth.material as MeshStandardMaterial);
    this.moonEclipse = withEclipse(this.moon.material as MeshStandardMaterial);
    const og = new BufferGeometry();
    og.setAttribute("position", new BufferAttribute(new Float32Array(MOON_ORBIT_SAMPLES * 3), 3));
    this.orbit = new LineLoop(og, new LineBasicMaterial({ color: 0x8899aa, transparent: true, opacity: 0.4, depthWrite: false }));
    this.orbit.frustumCulled = false;
    const jg = new BufferGeometry();
    jg.setAttribute("position", new BufferAttribute(new Float32Array(3), 3));
    this.jerusalem = new Points(jg, new PointsMaterial({ color: 0xffcc33, size: 7, sizeAttenuation: false, transparent: true }));
    this.jerusalem.frustumCulled = false;
    const mg = new BufferGeometry();
    mg.setAttribute("position", new BufferAttribute(this.markerPos, 3));
    mg.setAttribute("color", new BufferAttribute(this.markerCol, 4));
    this.markers = new Points(mg, new PointsMaterial({ size: 6, sizeAttenuation: false, vertexColors: true, transparent: true, depthTest: false, depthWrite: false }));
    this.markers.frustumCulled = false;
    this.markers.renderOrder = 10;
    const gg = new BufferGeometry();
    gg.setAttribute("position", new BufferAttribute(new Float32Array(3), 3));
    this.glow = new Points(
      gg,
      new PointsMaterial({ color: 0xfff4d6, size: 5, sizeAttenuation: false, transparent: true, opacity: 0.85, depthTest: false, depthWrite: false, blending: AdditiveBlending }),
    );
    this.glow.frustumCulled = false;
    this.glow.renderOrder = 11;
    const lg = new BufferGeometry();
    lg.setAttribute("position", new BufferAttribute(new Float32Array(LIMB_POINTS * 3), 3));
    this.limb = new Line(lg, new LineBasicMaterial({ color: 0xffffff, transparent: true, depthTest: false, depthWrite: false, blending: AdditiveBlending }));
    this.limb.frustumCulled = false;
    this.limb.renderOrder = 11;
    this.limb.visible = false;
    this.scene.add(this.limb);
    this.scene.add(this.glow);
    this.scene.add(this.earth, this.moon, this.orbit, this.jerusalem, this.markers, this.sun, this.sun.target, this.ambient);
  }

  private refreshOrbit(jd: number): void {
    const now = performance.now();
    if (Number.isFinite(this.orbitJd) && (Math.abs(jd - this.orbitJd) < 0.5 || now - this.orbitRefreshMs < 250)) return;
    const attr = this.orbit.geometry.getAttribute("position") as BufferAttribute;
    const arr = attr.array as Float32Array;
    const v = new Vector3();
    for (let i = 0; i < MOON_ORBIT_SAMPLES; i++) {
      toThree(moonGeocentric(jd + SIDEREAL_MONTH * (i / MOON_ORBIT_SAMPLES - 0.5)), v);
      arr.set([v.x, v.y, v.z], i * 3);
    }
    attr.needsUpdate = true;
    this.orbitJd = jd;
    this.orbitRefreshMs = now;
  }

  update(ctx: EarthMoonCtx): LayerItem[] {
    const { jd, camera, weight } = ctx;
    this.labels = [];
    const visible = weight > 0.001;
    this.scene.visible = visible;
    if (!visible) return [];
    const pos = drawnPositionsAt(jd);
    this.refreshOrbit(jd);

    const earthRel = tree.relative(camera, pos.bodies.get("Earth")!, jd, "EARTH");
    const moonTrue = tree.relative(camera, pos.bodies.get("Moon")!, jd, "EARTH");
    const moonRel = ctx.lift ? ctx.lift(moonTrue) : moonTrue;
    const moonFactor = ctx.moonFactor ?? 1;
    const jerRel = tree.relative(camera, pos.jerusalem, jd, "EARTH");
    const e = toThree(new Float32Array([earthRel.x, earthRel.y, earthRel.z]));
    const m = toThree(new Float32Array([moonRel.x, moonRel.y, moonRel.z]));

    const onEarth = ctx.standingOnEarth === true;
    this.earth.visible = !onEarth;
    this.jerusalem.visible = !onEarth;
    this.orbit.visible = !onEarth && ctx.standingOnMoon !== true; // the real sky has no orbit lines
    // From the ground the Moon's light adds to the sky's: its night side hides nothing but a little earthshine.
    const moonMat = this.moon.material as MeshStandardMaterial;
    moonMat.color.set(0xbdbdbd);
    /** The lit surface facing the Sun, as drawn from the ground (the colour the lit edge takes). */
    let lit: readonly [number, number, number] = [0.74, 0.74, 0.74];
    if (ctx.airTint) {
      const t = ctx.airTint(moonRel);
      // On the sky's scale: the lit surface's luminance (world/air.ts) times the drawing scale. The sunlight from the
      // ground has intensity 9 and Lambert divides by π, so this colour draws the surface facing the Sun at that value.
      if (ctx.airScale !== undefined) {
        const m = moonDisplay(ctx.airScale, t);
        const k = Math.PI / this.groundSun;
        moonMat.color.setRGB(k * m[0], k * m[1], k * m[2]);
        lit = m;
      } else {
        moonMat.color.setRGB(t[0], t[1], t[2]);
        lit = [(t[0] * this.groundSun) / Math.PI, (t[1] * this.groundSun) / Math.PI, (t[2] * this.groundSun) / Math.PI];
      }
    }
    const blending = onEarth ? AdditiveBlending : NormalBlending;
    if (moonMat.blending !== blending) {
      moonMat.blending = blending;
      moonMat.needsUpdate = true;
    }
    this.earth.position.copy(e);
    quatToThree(pos.earthQ, this.earth.quaternion);
    this.moon.position.copy(m);
    this.moon.scale.setScalar(moonFactor);
    this.moon.visible = ctx.standingOnMoon !== true;
    this.glow.visible = onEarth && moonFactor > 1;
    // A young crescent is lit almost edge-on; from the ground the sunlight is turned up so its sliver shows (Illustration).
    this.sun.intensity = onEarth ? this.groundSun : 2.4;
    this.ambient.intensity = onEarth ? 0 : 0.05;
    this.moon.lookAt(e); // the near side faces the Earth
    this.orbit.position.copy(e);

    // Jerusalem, lifted a hair above the surface so the globe hides it from behind.
    const lifted = jerRel;
    const jg = this.jerusalem.geometry.getAttribute("position") as BufferAttribute;
    const jv = toThree(new Float32Array([
      earthRel.x + (lifted.x - earthRel.x) * 1.003,
      earthRel.y + (lifted.y - earthRel.y) * 1.003,
      earthRel.z + (lifted.z - earthRel.z) * 1.003,
    ]));
    (jg.array as Float32Array).set([jv.x, jv.y, jv.z]);
    jg.needsUpdate = true;

    // Sunlight direction, from the Earth toward the Sun.
    const toSun = normalize(tree.relative(pos.bodies.get("Earth")!, pos.bodies.get("Sun")!, jd, "EARTH"));
    toThree(toSun, this.sun.position);
    this.sun.target.position.set(0, 0, 0);

    // The finding aid sits on the lit limb, the side toward the Sun as seen, so it reads as the crescent and not
    // as the middle of a full disc (PHASE3-AUDIT S4).
    const view = m.clone().normalize();
    const across = this.sun.position.clone().normalize();
    across.addScaledVector(view, -across.dot(view));
    if (across.lengthSq() > 1e-12) across.normalize();
    const limb = m.clone().addScaledVector(across, BODY_RADIUS_KM.Moon * moonFactor * 0.85);
    const gpos = this.glow.geometry.getAttribute("position") as BufferAttribute;
    (gpos.array as Float32Array).set([limb.x, limb.y, limb.z]);
    gpos.needsUpdate = true;

    // The lit edge (R3): half a circle round the side toward the Sun, half a pixel inside the disc, while the sliver
    // at its widest (2 k R for a lit fraction k) is under 1.5 pixels.
    const rKm = BODY_RADIUS_KM.Moon * moonFactor;
    const rPx = (rKm / Math.max(length(moonRel), 1e-9)) * ctx.pixelsPerRadian;
    const litFraction = (1 - this.sun.position.clone().normalize().dot(view)) / 2;
    this.limbShown = onEarth && this.moon.visible && across.lengthSq() > 0.5 && rPx >= 3 && litFraction < 0.5 && 2 * litFraction * rPx < 1.5;
    this.limb.visible = this.limbShown;
    if (this.limbShown) {
      const side = new Vector3().crossVectors(view, across).normalize();
      const r = rKm * (1 - 0.5 / rPx);
      const lpos = this.limb.geometry.getAttribute("position") as BufferAttribute;
      const arr = lpos.array as Float32Array;
      for (let i = 0; i < LIMB_POINTS; i++) {
        const a = Math.PI * (i / (LIMB_POINTS - 1) - 0.5);
        arr[i * 3] = m.x + r * (Math.cos(a) * across.x + Math.sin(a) * side.x);
        arr[i * 3 + 1] = m.y + r * (Math.cos(a) * across.y + Math.sin(a) * side.y);
        arr[i * 3 + 2] = m.z + r * (Math.cos(a) * across.z + Math.sin(a) * side.z);
      }
      lpos.needsUpdate = true;
      const mat = this.limb.material as LineBasicMaterial;
      mat.color.setRGB(lit[0], lit[1], lit[2]);
      mat.opacity = weight;
    }

    const earthShade = eclipseState("Earth", jd, this.earth.position, 1, this.sun.intensity);
    if (earthShade) setEclipse(this.earthEclipse, earthShade);
    const moonShade = eclipseState("Moon", jd, this.moon.position, moonFactor, this.sun.intensity);
    if (moonShade) setEclipse(this.moonEclipse, moonShade);

    for (const mesh of [this.earth, this.moon]) {
      const mat = mesh.material as MeshStandardMaterial;
      mat.transparent = weight < 1;
      mat.opacity = weight;
    }
    (this.orbit.material as LineBasicMaterial).opacity = 0.4 * weight;
    (this.jerusalem.material as PointsMaterial).opacity = weight;

    const px = (r: number, d: number) => (r / Math.max(d, 1e-9)) * ctx.pixelsPerRadian;
    this.shellShown = false;
    if (this.shell) {
      const show = !onEarth && px(BODY_RADIUS_KM.Earth, length(earthRel)) >= RIM_MIN_PX;
      this.shell.visible = show;
      if (show) {
        this.earth.updateMatrixWorld();
        const mat = this.shell.material as ShaderMaterial;
        const u = mat.uniforms;
        const eye = this.earth.worldToLocal(new Vector3(0, 0, 0));
        u.uEye!.value.copy(eye);
        u.uSun!.value.copy(this.sun.position).normalize().applyQuaternion(this.earth.quaternion.clone().invert());
        u.uGroundUnits!.value = BODY_RADIUS_KM.Earth;
        u.uKmPerUnit!.value = 1;
        u.uScale!.value = spaceDisplayScale * weight;
        setShellInside(mat, eye.length() < BODY_RADIUS_KM.Earth + EARTH_SHELL_KM);
        this.shellShown = true;
      }
    }
    this.markerPos.set([e.x, e.y, e.z, m.x, m.y, m.z]);
    this.markerCol[3] = px(BODY_RADIUS_KM.Earth, length(earthRel)) < 3 ? weight : 0;
    this.markerCol[7] = px(BODY_RADIUS_KM.Moon * moonFactor, length(moonRel)) < 3 ? weight : 0;
    this.markers.geometry.getAttribute("position").needsUpdate = true;
    this.markers.geometry.getAttribute("color").needsUpdate = true;

    const facing = new Vector3().subVectors(jv, e).dot(new Vector3().copy(jv).negate()) > 0;
    if (weight > 0.5) {
      this.labels.push({ id: "Earth", position: e.clone(), alpha: weight });
      this.labels.push({ id: "Moon", position: m.clone(), alpha: weight });
      if (facing && length(earthRel) < 1e5) this.labels.push({ id: "Jerusalem", position: jv.clone(), alpha: weight });
    }

    if (onEarth) this.markerCol[3] = 0;
    return [
      ...(onEarth ? [] : [{ distance: length(earthRel), radius: BODY_RADIUS_KM.Earth + (this.shellShown ? EARTH_SHELL_KM : 0), object: this.earth, rel: earthRel }]),
      { distance: length(moonRel), radius: BODY_RADIUS_KM.Moon * moonFactor, object: this.moon, rel: moonRel },
      { distance: length(earthRel), radius: 4.1e5, rel: earthRel }, // keep the whole orbit line in range
    ];
  }
}
