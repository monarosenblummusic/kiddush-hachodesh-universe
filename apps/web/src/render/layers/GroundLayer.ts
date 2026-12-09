/**
 * Layer 1, Ground (ARCHITECTURE 4.3), for standing on the Earth: the sky of that place drawn first as a
 * background (the `gradient` atmosphere, 5.6), and the ground with its horizon drawn last, nearest of all,
 * so it hides whatever is below the horizon. Axes are the site's east, north, up; the meshes are turned
 * into the ecliptic by the site frame's rotation. The landscape is a flat plain: an Illustration.
 * On another world (U2) the ground is a cap of a plain sphere of the world's mean radius, in the world's colour,
 * so a small moon's horizon dips as it should; its sky is airless (black) until scattering arrives (U2 item 9).
 */
import {
  BackSide,
  Color,
  Matrix3,
  Matrix4,
  Quaternion as ThreeQuaternion,
  type ShaderMaterial,
  DoubleSide,
  BufferAttribute,
  BufferGeometry,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  Scene,
  Vector3,
} from "three";
import type { Quaternion, Vec3 } from "@khu/frames";
import { EYE_HEIGHT_M } from "../../world/observer.ts";
import { GRADIENT, liftAltitude } from "../../world/sky.ts";
import { SCATTERING, SUN_LUX_1AU, horizonTint } from "../../world/scattering.ts";
import { MOON_CD_M2, groundDisplayScale, skyGlowDirs } from "../../world/air.ts";
import { groundSkyMaterial, groundSkyMesh, type AirLuts } from "../materials/atmosphere.ts";
import { quatToThree } from "../toThree.ts";
import type { LabelPoint } from "../labels.ts";

const DEG = Math.PI / 180;
const DOME_LON = 72;
const DOME_LAT = 36;
const GROUND_RADIUS_M = 40_000;

/** East-north-up to three.js axes, treated as ecliptic-like coordinates (render/toThree.ts). */
const enuThree = (e: number, n: number, u: number, out = new Vector3()) => out.set(e, u, -n);

export type GroundCtx = {
  /** Site east-north-up axes to ecliptic axes. */
  enuToEcliptic: Quaternion;
  /** The Sun's direction in east-north-up axes, airless (unit). */
  sunEnu: Vec3;
  /** The Moon's direction in east-north-up axes (unit), so the sky behind a Moon that shows stays below white. */
  moonEnu?: Vec3;
  /** Another world: its mean radius, its colour, and that its sky is drawn without air. Absent: the Earth. */
  world?: { id: string; radiusM: number; color: number | string };
};

/** Ground vertices: a cap of a sphere of `radiusM` under the eye, out to `GROUND_RADIUS_M` or the sphere's widest. */
function groundGeometry(radiusM: number | null): BufferGeometry {
  const gp: number[] = [0, -EYE_HEIGHT_M, 0];
  const gi: number[] = [];
  const SEG = 96;
  const RINGS = radiusM === null ? 1 : 24;
  const θmax = radiusM === null ? 0 : Math.min(GROUND_RADIUS_M / radiusM, Math.PI / 2);
  for (let k = 1; k <= RINGS; k++) {
    const θ = (θmax * k) / RINGS;
    const ρ = radiusM === null ? GROUND_RADIUS_M : radiusM * Math.sin(θ);
    const drop = radiusM === null ? 0 : radiusM * (1 - Math.cos(θ));
    for (let i = 0; i <= SEG; i++) {
      const a = (2 * Math.PI * i) / SEG;
      const v = enuThree(ρ * Math.sin(a), ρ * Math.cos(a), -EYE_HEIGHT_M - drop);
      gp.push(v.x, v.y, v.z);
    }
  }
  const row = (k: number, i: number) => 1 + (k - 1) * (SEG + 1) + i;
  for (let i = 0; i < SEG; i++) gi.push(0, row(1, i + 1), row(1, i));
  for (let k = 1; k < RINGS; k++)
    for (let i = 0; i < SEG; i++) gi.push(row(k, i), row(k, i + 1), row(k + 1, i), row(k, i + 1), row(k + 1, i + 1), row(k + 1, i));
  const gg = new BufferGeometry();
  gg.setAttribute("position", new BufferAttribute(new Float32Array(gp), 3));
  gg.setIndex(gi);
  return gg;
}

export const COMPASS = ["N", "E", "S", "W"] as const;

export class GroundLayer {
  /** The sky, drawn first. */
  readonly skyScene = new Scene();
  /** The ground, drawn last. */
  readonly groundScene = new Scene();
  readonly skyCamera = new PerspectiveCamera(45, 1, 0.01, 10);
  readonly groundCamera = new PerspectiveCamera(45, 1, 0.5, 1e5);
  private readonly dome: Mesh;
  private readonly ground: Mesh;
  private readonly dirs: { alt: number; v: Vector3 }[] = [];
  private lastSun = "";
  labels: LabelPoint[] = [];
  /** The Sun's apparent altitude, degrees, as last drawn. */
  sunAltDeg = 0;
  /** `scattering` (ARCHITECTURE 5.6) on the tiers that draw it; null: the `gradient` dome. */
  private air: Mesh | null = null;
  /** Whether the sky drawn now is `scattering` (the honesty tag reads it). */
  airShown = false;
  /** The ground view's one drawing scale, display value per cd/m², shared by the sky, the Moon and the Sun (U2-SCATTERING-AUDIT B1). */
  displayScale = 0;
  private airKey = "";
  private readonly domeQ = new ThreeQuaternion();

  constructor() {
    // The dome: rings of altitude from −10° to the zenith, coloured per vertex from the gradient.
    const pos: number[] = [];
    const idx: number[] = [];
    for (let j = 0; j <= DOME_LAT; j++) {
      const alt = -10 + (100 * j) / DOME_LAT;
      for (let i = 0; i <= DOME_LON; i++) {
        const az = (360 * i) / DOME_LON;
        const c = Math.cos(alt * DEG);
        const v = enuThree(c * Math.sin(az * DEG), c * Math.cos(az * DEG), Math.sin(alt * DEG)).multiplyScalar(5);
        pos.push(v.x, v.y, v.z);
        this.dirs.push({ alt, v: v.clone().normalize() });
      }
    }
    for (let j = 0; j < DOME_LAT; j++)
      for (let i = 0; i < DOME_LON; i++) {
        const a = j * (DOME_LON + 1) + i;
        const b = a + DOME_LON + 1;
        idx.push(a, b, a + 1, b, b + 1, a + 1);
      }
    const dg = new BufferGeometry();
    dg.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
    dg.setAttribute("color", new BufferAttribute(new Float32Array((pos.length / 3) * 3), 3));
    dg.setIndex(idx);
    this.dome = new Mesh(dg, new MeshBasicMaterial({ vertexColors: true, side: BackSide, depthTest: false, depthWrite: false }));
    this.dome.frustumCulled = false;
    this.skyScene.add(this.dome);

    // The ground: a disc under the eye, to well past where a flat horizon meets the sky.
    this.ground = new Mesh(groundGeometry(null), new MeshBasicMaterial({ color: 0x2a2418, side: DoubleSide }));
    this.ground.frustumCulled = false;
    this.groundScene.add(this.ground);
  }

  private worldKey = "Earth";

  /** Draw the Earth's sky by scattering (mid and high tiers), from tables already built on the GPU. */
  enableAir(luts: AirLuts, steps: number): void {
    if (this.air) return;
    this.air = groundSkyMesh(groundSkyMaterial({ trans: luts.trans.texture, ms: luts.ms.texture }, steps));
    this.air.renderOrder = 1;
    this.skyScene.add(this.air);
  }

  /** Each pixel's ray, from clip space to the site's east-north-up axes, for the camera about to draw the sky. */
  setView(camQ: ThreeQuaternion, fovDeg: number, aspect: number): void {
    if (!this.air || !this.air.visible) return;
    const ty = Math.tan((fovDeg * DEG) / 2);
    const d = new Matrix3().set(ty * aspect, 0, 0, 0, ty, 0, 0, 0, -1);
    const r = new Matrix3().setFromMatrix4(new Matrix4().makeRotationFromQuaternion(this.domeQ.clone().invert().multiply(camQ)));
    // three's axes in the dome's frame to east, north, up: enuThree(e, n, u) = (e, u, −n).
    const p = new Matrix3().set(1, 0, 0, 0, 0, -1, 0, 1, 0);
    (this.air.material as ShaderMaterial).uniforms.uClipToEnu!.value.copy(p.multiply(r).multiply(d));
  }

  update(ctx: GroundCtx): void {
    const q = quatToThree(ctx.enuToEcliptic);
    this.dome.quaternion.copy(q);
    this.ground.quaternion.copy(q);
    const s = ctx.sunEnu;
    const key0 = ctx.world ? ctx.world.id : "Earth";
    if (key0 !== this.worldKey) {
      this.worldKey = key0;
      this.lastSun = "";
      this.ground.geometry.dispose();
      this.ground.geometry = groundGeometry(ctx.world ? ctx.world.radiusM : null);
    }
    this.dome.visible = !ctx.world && !this.air;
    if (this.air) this.air.visible = !ctx.world;
    this.airShown = this.air !== null && !ctx.world;
    this.domeQ.copy(q);
    if (ctx.world) {
      // No air: the Sun is where it is, and the ground is lit as soon as the Sun is up.
      const alt = Math.asin(Math.max(-1, Math.min(1, s.z))) / DEG;
      this.sunAltDeg = alt;
      const day = Math.min(1, Math.max(0.03, (alt + 0.5) / 4));
      const c = new Color(ctx.world.color).multiplyScalar(day * 0.6);
      (this.ground.material as MeshBasicMaterial).color.copy(c);
      this.labels = COMPASS.map((id, i) => {
        const a = i * 90 * DEG;
        return { id: `compass.${id}`, position: enuThree(Math.sin(a), Math.cos(a), 0.004).applyQuaternion(q), alpha: 0.85 };
      });
      return;
    }
    const airless = Math.asin(Math.max(-1, Math.min(1, s.z))) / DEG;
    const sunAlt = liftAltitude(airless);
    this.sunAltDeg = sunAlt;
    const sun = enuThree(s.x, s.y, s.z).normalize();
    if (this.air) {
      const u = (this.air.material as ShaderMaterial).uniforms;
      u.uSun!.value.set(s.x, s.y, s.z);
      u.uHeightKm!.value = EYE_HEIGHT_M / 1000;
      const m = ctx.moonEnu && ctx.moonEnu.z > 0 ? ctx.moonEnu : null;
      const k = `${s.x.toFixed(3)},${s.y.toFixed(3)},${s.z.toFixed(3)}` + (m ? `;${m.x.toFixed(2)},${m.y.toFixed(2)},${m.z.toFixed(2)}` : "");
      if (k !== this.airKey) {
        this.airKey = k;
        // The sky is drawn as the eye, partly adapted to it, sees it; its brightest part near the horizon is held to a
        // few times white, and the sky behind a Moon that shows below white, so the Moon and the Sun on the same
        // scale show against it (world/air.ts).
        const z = SCATTERING.skyLuminance({ x: 0, y: 0, z: 1 }, s, EYE_HEIGHT_M);
        const zl = 0.2126 * z[0] + 0.7152 * z[1] + 0.0722 * z[2];
        const glow = Math.max(...skyGlowDirs(s).flatMap((d) => SCATTERING.skyLuminance(d, s, EYE_HEIGHT_M)));
        const atMoon = m
          ? { moonCdM2: MOON_CD_M2 * Math.max(...horizonTint((Math.asin(Math.min(1, m.z)) * 180) / Math.PI)), skyCdM2: Math.max(...SCATTERING.skyLuminance(m, s, EYE_HEIGHT_M)) }
          : undefined;
        this.displayScale = groundDisplayScale(airless, zl, glow, atMoon);
        u.uScale!.value = SUN_LUX_1AU * this.displayScale;
      }
    }
    const key = `${sun.x.toFixed(4)},${sun.y.toFixed(4)},${sun.z.toFixed(4)}`;
    if (key !== this.lastSun) {
      this.lastSun = key;
      const col = this.dome.geometry.getAttribute("color") as BufferAttribute;
      const arr = col.array as Float32Array;
      this.dirs.forEach(({ alt, v }, i) => {
        const fromSun = Math.acos(Math.max(-1, Math.min(1, v.dot(sun)))) / DEG;
        arr.set(GRADIENT.colour(Math.max(0, alt), fromSun, sunAlt), i * 3);
      });
      col.needsUpdate = true;
      // The ground takes a share of the daylight: lit by day, a dark silhouette at night.
      const day = Math.min(1, Math.max(0, (sunAlt + 8) / 16));
      (this.ground.material as MeshBasicMaterial).color.setRGB(0.012 + 0.15 * day, 0.01 + 0.13 * day, 0.008 + 0.09 * day);
    }
    this.labels = COMPASS.map((id, i) => {
      const a = i * 90 * DEG;
      return { id: `compass.${id}`, position: enuThree(Math.sin(a), Math.cos(a), 0.004).applyQuaternion(q), alpha: 0.85 };
    });
  }
}
