/**
 * Layer 2, Earth–Moon (ARCHITECTURE 4.3). Frame EARTH, units of kilometres,
 * always true scale (4.5). Phases come from real geometry: the Sun lights both.
 */
import {
  AdditiveBlending,
  NormalBlending,
  BufferAttribute,
  BufferGeometry,
  DirectionalLight,
  Line,
  LineBasicMaterial,
  LineLoop,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  Points,
  PointsMaterial,
  type ShaderMaterial,
  Scene,
  SphereGeometry,
  Vector3,
} from "three";
import { length, normalize, type Position, type Vec3 } from "@khu/frames";
import { BODY_RADIUS_KM, moonGeocentric, orientation } from "@khu/ephemeris";
import type { LayerItem } from "../../world/camera.ts";
import { drawnPositionsAt, tree } from "../../world/world.ts";
import { quatToThree, toThree } from "../toThree.ts";
import { setEclipse } from "../materials/eclipse.ts";
import { withBody, type BodyUniforms } from "../materials/body.ts";
import { withRelief, type ReliefUniforms } from "../materials/relief.ts";
import { dressRelief } from "../relief.ts";
import { eclipseState, shineWhiteOf } from "../shade.ts";
import type { LabelPoint } from "../labels.ts";
import { setShellInside, shellMaterial, type AirLuts } from "../materials/atmosphere.ts";
import { EARTH_SHELL_KM, RIM_MIN_PX, moonDisplay, spaceDisplayScale } from "../../world/air.ts";
import { MAP_MIN_PX, MOON_MAP_MIN_PX, surfaceIndex, surfaceTexture, wantedSize, WATER_MAX } from "../surfaces.ts";
import type { SurfaceCtx } from "./SolarLayer.ts";
import { AU_KM } from "@khu/sky";
import type { LitDisc } from "../exposure.ts";
import { pointerMaterial } from "../materials/pointer.ts";
import { EARTH_HAZE_V1B, EARTH_MAP_SCALE, EARTH_SPEC, bodyE, lawL, lawOf, phaseAngleDeg, phaseGain, reflectanceScale, sunLuxAt } from "../../world/bodyLight.ts";

/** V1b: the Moon's reflectance in space, its geometric albedo under the lunar law (world/bodyLight.ts). */
const MOON_A = reflectanceScale("Moon");

/** The Earth's surface luminance in linear light, as its plain colour had before V1 (V1A-AUDIT N3); V1b sets it from albedo. */
export const EARTH_SURFACE_LUM = 0.075;
/** The Earth's plain colour, as before V1, drawn while its disc is too small for its map. */
export const EARTH_PLAIN = 0x1d4e89;
/**
 * Where the scattering shell is not drawn (the low tier), the blue light of the air over the sunlit Earth, added to
 * the surface's reflectance: from space the oceans are dark blue, not black. A drawing decision (Illustration).
 */
export const EARTH_HAZE: readonly [number, number, number] = [0.03, 0.05, 0.1];
/** The city lights' brightness on the night side, as a colour (a drawing decision until V1b's exposure). */
const NIGHT_LIGHTS: readonly [number, number, number] = [1.0, 0.82, 0.55];
const lumOf = (c: readonly number[]) => 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
/**
 * V1b step 7: the luminance of the night map's white, a bright city core, cd/m². Order of magnitude from the VIIRS
 * day/night band: city cores read some 100 to 1,000 nW cm⁻² sr⁻¹ (1 to 10 mW m⁻² sr⁻¹), about 1 to 3 cd/m² at the
 * luminous efficacy of street lighting within the band. Uncertain by a factor of 3 (docs/V1B-DESIGN.md F2).
 */
export const NIGHT_PEAK_CD_M2 = 3;

/** Points along the lit edge (R3). */
const LIMB_POINTS = 49;
const MOON_ORBIT_SAMPLES = 240;
const SIDEREAL_MONTH = 27.321661;

/** `standingOnEarth`: the observer stands on the Earth, so layer 2 does not draw the globe under it (ARCHITECTURE 4.3). */
export type EarthMoonCtx = {
  /** The canvas's pixel ratio, for the pointers (sized in CSS px). */
  pixelRatio?: number;
  /** V2: points of light are drawn (not in the Calculator), so the finding aid is a reticle, not a dot. */
  points?: boolean;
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
  /** V1: the surface maps; without it the Earth and Moon keep their plain colours. */
  surfaces?: SurfaceCtx;
  /** V1b: the worlds' exposure; in space the Earth and Moon are then lit by their sunlight on it (SolarCtx). */
  bodyExposure?: number;
  /** V3 (V3-DESIGN D2): the Earth's clouds, behind a switch, off by default (owner, V-A4). */
  clouds?: boolean;
};

/**
 * V3: the cloud shell's height above the ground, km. Clouds are lower (to about 12 km); 25 km keeps the shell clear of
 * the ground's depth at every distance the Earth is drawn from, and is under a pixel above the limb until the Earth
 * is some 250,000 px across.
 */
export const CLOUD_SHELL_KM = 25;

export class EarthMoonLayer {
  readonly scene = new Scene();
  readonly camera = new PerspectiveCamera(45, 1, 1, 1e5);
  private readonly earth: Mesh;
  private readonly moon: Mesh;
  private readonly sun = new DirectionalLight(0xffffff, 2.4);
  private readonly earthEclipse: BodyUniforms;
  private readonly moonEclipse: BodyUniforms;
  private readonly moonRelief: ReliefUniforms;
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
  private orbitJd = Number.NaN;
  private orbitRefreshMs = 0;
  labels: LabelPoint[] = [];
  /** The Earth's air seen from space (ARCHITECTURE 5.6), on the tiers that draw `scattering`. */
  private shell: Mesh | null = null;
  /** The sunlight's intensity in the ground view. */
  private readonly groundSun = 9;
  /** Whether the air's shell is drawn this frame (the honesty tag reads it). */
  shellShown = false;
  /** V1: the surface maps drawn this frame (the honesty tag reads them), and whether the low tier's haze is drawn. */
  surfacesShown: { id: "Earth" | "Moon"; map: string }[] = [];
  hazeShown = false;
  /** Whether the city lights are drawn this frame (their own light counts in the highlight floor). */
  private nightShown = false;
  /** V3: the clouds' shell, made the first time they are switched on; whether it is drawn this frame. */
  private clouds: Mesh | null = null;
  cloudsShown = false;
  /** V2-DESIGN D11: the bodies drawn here with a brightness from an extrapolated formula. */
  brightnessExtrapolated: string[] = [];
  /** V1b: the Earth and the Moon as discs for the highlight floor; rel and angR from the eye, km; weight its fade. */
  litDiscs: (Omit<LitDisc, "inView"> & { rel: Vec3; angR: number; weight: number; sunDir: Vec3 })[] = [];
  /** The Earth's own shader additions: the Sun's direction (layer axes), the haze, and whether night lights are on. */
  private readonly earthExtra = { khuSunDirW: { value: new Vector3(1, 0, 0) }, khuHaze: { value: new Vector3() }, khuNight: { value: 0 } };

  /** Draw the Earth's air from space by scattering, from tables already built on the GPU. */
  enableAir(luts: AirLuts, steps: number): void {
    if (this.shell) return;
    this.shell = new Mesh(new SphereGeometry(BODY_RADIUS_KM.Earth + EARTH_SHELL_KM, 128, 64), shellMaterial({ trans: luts.trans.texture, ms: luts.ms.texture }, steps));
    this.shell.name = "Earth.air";
    this.shell.renderOrder = 1;
    this.earth.add(this.shell);
  }

  constructor() {
    this.earth = new Mesh(
      new SphereGeometry(BODY_RADIUS_KM.Earth, 128, 64),
      new MeshStandardMaterial({ color: EARTH_PLAIN, roughness: 0.9, metalness: 0, emissive: 0x000000 }),
    );
    this.earth.name = "Earth";
    this.moon = new Mesh(new SphereGeometry(BODY_RADIUS_KM.Moon, 96, 48), new MeshStandardMaterial({ color: 0xbdbdbd, roughness: 1, metalness: 0 }));
    this.moon.name = "Moon";
    // Eclipse shadows (ARCHITECTURE 5.7): the Moon's on the Earth, the Earth's on the Moon; earthshine is planetshine.
    this.earthEclipse = withBody(this.earth.material as MeshStandardMaterial);
    this.moonEclipse = withBody(this.moon.material as MeshStandardMaterial);
    // V3 D3: the Moon's relief at true scale (render/relief.ts).
    this.moonRelief = withRelief(this.moon.material as MeshStandardMaterial);
    this.earthShader(this.earth.material as MeshStandardMaterial);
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
    // V2-DESIGN D5: the finding aid is a reticle, as in the Solar System layer.
    this.markers = new Points(mg, pointerMaterial(1));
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
    this.scene.add(this.earth, this.moon, this.orbit, this.jerusalem, this.markers, this.sun, this.sun.target);
  }

  /**
   * V1, the Earth's additions on top of the eclipse chunk: the haze of the air where the shell is not drawn, the city
   * lights only where the Sun is down (faded through twilight), and the Sun's glint on water (the water mask, 255 is
   * water, lowers the roughness there).
   */
  private earthShader(mat: MeshStandardMaterial): void {
    const before = mat.onBeforeCompile.bind(mat);
    const u = this.earthExtra;
    mat.onBeforeCompile = (shader, renderer) => {
      before(shader, renderer);
      Object.assign(shader.uniforms, u);
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", "#include <common>\nuniform vec3 khuSunDirW;\nuniform vec3 khuHaze;\nuniform float khuNight;")
        .replace("#include <map_fragment>", "#include <map_fragment>\n  diffuseColor.rgb += khuHaze;")
        .replace(
          "#include <roughnessmap_fragment>",
          `float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
  roughnessFactor = mix(roughness, 0.35, texture2D(roughnessMap, vRoughnessMapUv).g);
#endif`,
        )
        .replace(
          "#include <emissivemap_fragment>",
          `#include <emissivemap_fragment>
  {
    float sunUp = dot(normal, normalize((viewMatrix * vec4(khuSunDirW, 0.0)).xyz));
    totalEmissiveRadiance *= khuNight * (1.0 - smoothstep(-0.15, 0.05, sunUp));
  }`,
        );
    };
    const key = mat.customProgramCacheKey.bind(mat);
    mat.customProgramCacheKey = () => `${key()}-earth`;
    mat.needsUpdate = true;
  }

  /**
   * V3: the clouds' shell, a child of the Earth so it turns with the map. It is lit by the body shader with the
   * Earth's own sunlight and eclipse uniforms (shared objects), by Lambert's law, without the glint.
   */
  private cloudShell(): Mesh {
    if (this.clouds) return this.clouds;
    const mat = new MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0, transparent: true, depthWrite: false });
    const u = withBody(mat);
    const e = this.earthEclipse;
    Object.assign(u, { khuSun: e.khuSun, khuSunR: e.khuSunR, khuOcc: e.khuOcc, khuOccN: e.khuOccN, khuCentre: e.khuCentre, khuDrawScale: e.khuDrawScale, khuShineDir: e.khuShineDir, khuShine: e.khuShine, khuE: e.khuE, khuSunDir: e.khuSunDir, khuClamp: e.khuClamp });
    u.khuSpec.value = 0;
    u.khuLaw.value.set(0, 1);
    this.clouds = new Mesh(new SphereGeometry(BODY_RADIUS_KM.Earth + CLOUD_SHELL_KM, 128, 64), mat);
    this.clouds.name = "Earth.clouds";
    this.earth.add(this.clouds);
    return this.clouds;
  }

  /** V1: the Earth's and the Moon's maps (render/surfaces.ts), as SolarLayer.dressSurface does for the planets. */
  private dress(ctx: EarthMoonCtx, earthPx: number, moonPx: number, moonColour: { r: number; g: number; b: number }): void {
    this.surfacesShown = [];
    this.nightShown = false;
    const s = ctx.surfaces;
    const idx = s ? surfaceIndex(s.invalidate) : null;
    const get = (map: string, px: number, min = MAP_MIN_PX) => {
      const e = idx?.maps[map];
      const size = e && s ? wantedSize(px, s.tier, e.sizes, min, e.kind === "water" ? WATER_MAX : Infinity) : null;
      return e && size !== null && s ? surfaceTexture(map, size, s.frame, s.gl, s.invalidate) : null;
    };
    const set = (mat: MeshStandardMaterial, key: "map" | "emissiveMap" | "roughnessMap" | "alphaMap", tex: import("three").Texture | null) => {
      if (mat[key] !== tex) {
        mat[key] = tex;
        mat.needsUpdate = true;
      }
    };
    const lum = (c: readonly number[]) => 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
    // The Earth.
    const em = this.earth.material as MeshStandardMaterial;
    const day = idx?.maps["earth-day"];
    const dayTex = get("earth-day", earthPx);
    set(em, "map", dayTex);
    set(em, "emissiveMap", dayTex ? get("earth-night", earthPx) : null);
    set(em, "roughnessMap", dayTex ? get("earth-water", earthPx) : null);
    if (day && dayTex) {
      // V1b on the exposure: the map's white (snow) is albedo EARTH_MAP_SCALE; before, the old plain colour's luminance.
      const k = ctx.bodyExposure !== undefined && !ctx.standingOnEarth ? EARTH_MAP_SCALE : EARTH_SURFACE_LUM / Math.max(lum(day.mean), 1e-6);
      em.color.setRGB(k, k, k);
      this.surfacesShown.push({ id: "Earth", map: "earth-day" });
      if (em.emissiveMap) {
        // V1b step 7: on the worlds' exposure the lights have their real luminance (NIGHT_PEAK_CD_M2 for the map's
        // white), so they show only where little sunlit ground is in view, as in a photograph; before, a fixed colour.
        const k = ctx.bodyExposure !== undefined && !ctx.standingOnEarth ? (NIGHT_PEAK_CD_M2 * ctx.bodyExposure) / lumOf(NIGHT_LIGHTS) : 1;
        em.emissive.setRGB(NIGHT_LIGHTS[0] * k, NIGHT_LIGHTS[1] * k, NIGHT_LIGHTS[2] * k);
        this.nightShown = true;
        this.earthExtra.khuNight.value = 1;
        this.surfacesShown.push({ id: "Earth", map: "earth-night" });
      } else this.earthExtra.khuNight.value = 0;
    } else {
      // Too small for its map, the Earth keeps its plain blue: the map's mean has no air or cloud in it and reads as
      // khaki from afar (V1A-AUDIT B3; V0-AUDIT R1c).
      em.color.set(EARTH_PLAIN);
      this.earthExtra.khuNight.value = 0;
    }
    // V3 (V3-DESIGN D2): the clouds, over the map only, in the map's white; their cover is the cloud map.
    const cloudTex = ctx.clouds && day && dayTex && !ctx.standingOnEarth ? get("earth-clouds", earthPx) : null;
    this.cloudsShown = !!cloudTex;
    if (cloudTex) {
      const c = this.cloudShell();
      const cm = c.material as MeshStandardMaterial;
      // The map is sRGB, so the GPU decodes its alpha to linear: thin cloud hides less ground than its code value says, and
      // over black space the clouds show the map's encoded brightness (V3A-AUDIT N8).
      set(cm, "alphaMap", cloudTex);
      cm.color.copy(em.color);
      c.visible = true;
      this.surfacesShown.push({ id: "Earth", map: "earth-clouds" });
    } else if (this.clouds) this.clouds.visible = false;
    // The haze stands in for the air only where the scattering shell is not drawn, and only on the surface's colours.
    // Only on the map: a plain blue Earth whose map is missing gets none (V1A re-audit R3).
    this.hazeShown = !this.shellShown && !!(day && dayTex && earthPx >= MAP_MIN_PX);
    const haze = ctx.bodyExposure !== undefined ? EARTH_HAZE_V1B : EARTH_HAZE;
    this.earthExtra.khuHaze.value.set(...(this.hazeShown ? haze : ([0, 0, 0] as const)));
    // The Moon: its map at the brightness its colour was given (ground view or space), from a larger disc only.
    const mm = this.moon.material as MeshStandardMaterial;
    const moon = idx?.maps["moon"];
    const moonTex = get("moon", moonPx, MOON_MAP_MIN_PX);
    set(mm, "map", moonTex);
    // The Sun is 1 AU away within a per cent and a half; its angular radius sets how soft the shadows' edges are.
    dressRelief(this.moonRelief, "Moon", this.moon, moonPx, !!moonTex, s, 149_597_870.7);
    if (moon && moonTex) {
      const k = 1 / Math.max(lum(moon.mean), 1e-6);
      mm.color.setRGB(moonColour.r * k, moonColour.g * k, moonColour.b * k);
      this.surfacesShown.push({ id: "Moon", map: "moon" });
    }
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
    if (!visible) {
      // Nothing of the Earth or the Moon is drawn, so no surface or haze is on screen (V1A-AUDIT B1).
      this.surfacesShown = [];
      this.hazeShown = false;
      // Nor any disc for the highlight floor: a stale Earth here kept the far planets black after "Fly to" (V1B-AUDIT B1).
      this.litDiscs = [];
      this.brightnessExtrapolated = [];
      this.nightShown = false;
      return [];
    }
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
    const physical = ctx.bodyExposure !== undefined && !onEarth;
    // V1b: in space the Moon's colour is its reflectance, its albedo (world/bodyLight.ts); from the ground, the sky's scale.
    if (physical) moonMat.color.setRGB(MOON_A, MOON_A, MOON_A);
    else moonMat.color.set(0xbdbdbd);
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
    // V1b: in space, the sunlight at the Earth on the worlds' exposure (the glint's light object follows it).
    const sunAu = length(tree.relative(pos.bodies.get("Earth")!, pos.bodies.get("Sun")!, jd, "EARTH")) / AU_KM;
    this.sun.intensity = onEarth ? this.groundSun : physical ? bodyE(ctx.bodyExposure!, sunAu) : 2.4;
    // No ambient light (V1b step 3): a night side is lit only by planetshine, and by city lights on the Earth.
    // The Moon turned as it really turns (IAU), so its near side faces the Earth and its map's longitudes are right (V1).
    quatToThree(orientation("Moon", jd), this.moon.quaternion);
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

    // The body shader's sunlight (materials/body.ts): the directional light's intensity, as it lit them before V1b.
    for (const u of [this.earthEclipse, this.moonEclipse]) {
      u.khuE.value = this.sun.intensity;
      u.khuSunDir.value.copy(this.sun.position).normalize();
      u.khuClamp.value = physical ? 1 : 1e4;
    }
    this.earthEclipse.khuSpec.value = physical ? EARTH_SPEC : 1;
    this.moonEclipse.khuSpec.value = physical ? 0 : 1;
    // V1b: the discs for the highlight floor (render/exposure.ts). The ground's Moon keeps the sky's scale (D2).
    this.litDiscs = [];
    this.brightnessExtrapolated = [];
    this.moonEclipse.khuLaw.value.set(0, 1);
    if (physical) {
      const sunWhite = sunLuxAt(sunAu) / Math.PI;
      // Step 6: the earthshine on the Moon, so a dark Moon with no sunlit ground in view shows what lights it.
      const moonShine = shineWhiteOf("Moon", jd);
      const toSunV = [this.sun.position.x, this.sun.position.y, this.sun.position.z].map((c) => c / Math.max(this.sun.position.length(), 1e-30));
      const disc = (id: "Earth" | "Moon", rel: Vec3, rKm: number) => {
        const d = length(rel);
        const toEye = toThree(normalize({ x: -rel.x, y: -rel.y, z: -rel.z }), new Vector3());
        const a = phaseAngleDeg(toSunV, [toEye.x, toEye.y, toEye.z]);
        // V1b step 5: the Moon's lunar-Lambert law in space (the ground keeps Lambert, on the sky's tested scale).
        if (id === "Moon") this.moonEclipse.khuLaw.value.set(lawL(lawOf("Moon"), a), 1);
        // V2-DESIGN D6: the Moon's disc follows its catalogue phase curve; the floor takes the same gain (Q1).
        const pg = id === "Moon" ? phaseGain("Moon", a) : { gain: 1, extrapolated: false };
        const gain = pg.gain;
        // Audit S3: a gain from an extrapolated phase curve makes the Moon's brightness a Model (D11).
        if (pg.extrapolated) this.brightnessExtrapolated.push("Moon");
        if (id === "Moon") this.moonEclipse.khuE.value = this.sun.intensity * gain;
        this.litDiscs.push({ id, sizePx: 2 * (rKm / Math.max(d, 1e-9)) * ctx.pixelsPerRadian, rel, sunDir: { x: toSunV[0]!, y: -toSunV[2]!, z: toSunV[1]! }, angR: Math.asin(Math.min(1, rKm / Math.max(d, 1e-9))), sunWhite, litShare: (1 + Math.cos((a * Math.PI) / 180)) / 2, weight, ...(gain !== 1 ? { gain } : {}), ...(id === "Moon" && moonShine !== undefined ? { shineWhite: moonShine } : {}), ...(id === "Earth" && this.nightShown ? { glow: NIGHT_PEAK_CD_M2 } : {}) });
      };
      disc("Earth", earthRel, BODY_RADIUS_KM.Earth);
      if (this.moon.visible) disc("Moon", moonRel, BODY_RADIUS_KM.Moon * moonFactor);
    }
    const earthShade = eclipseState("Earth", jd, this.earth.position, 1, this.sun.intensity, physical ? ctx.bodyExposure : undefined);
    if (earthShade) setEclipse(this.earthEclipse, earthShade);
    const moonShade = eclipseState("Moon", jd, this.moon.position, moonFactor, this.sun.intensity, physical ? ctx.bodyExposure : undefined);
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
        // V1b: the shell's radiances are per lux of sunlight, so on the exposure its scale is the sunlight itself.
        u.uScale!.value = (physical ? this.sun.intensity : spaceDisplayScale) * weight;
        setShellInside(mat, eye.length() < BODY_RADIUS_KM.Earth + EARTH_SHELL_KM);
        this.shellShown = true;
      }
    }
    const nightBefore = this.nightShown;
    this.dress(ctx, onEarth ? 0 : px(BODY_RADIUS_KM.Earth, length(earthRel)), this.moon.visible ? px(BODY_RADIUS_KM.Moon * moonFactor, length(moonRel)) : 0, moonMat.color.clone());
    // The Earth's disc above took the night flag from the frame before: when the lights come or go, ask for one more
    // frame so the floor sees them (V1B-AUDIT re-check RS4).
    if (this.nightShown !== nightBefore) ctx.surfaces?.invalidate();
    // V2-DESIGN RS4: the Earth's disc carries this frame's night flag (it was pushed before `dress` set it).
    for (const d of this.litDiscs) {
      if (d.id !== "Earth") continue;
      if (this.nightShown) d.glow = NIGHT_PEAK_CD_M2;
      else delete d.glow;
    }
    this.earthExtra.khuSunDirW.value.copy(this.sun.position).normalize();
    this.markerPos.set([e.x, e.y, e.z, m.x, m.y, m.z]);
    // V2-DESIGN D5: the pointer at 0.6 of the placement's opacity; the filled dot of before without points.
    const pointer = ctx.points ? 0.6 : 1;
    (this.markers.material as ShaderMaterial).uniforms.uDot!.value = ctx.points ? 0 : 1;
    if (ctx.pixelRatio !== undefined) (this.markers.material as ShaderMaterial).uniforms.uPixelRatio!.value = ctx.pixelRatio;
    this.markerCol[3] = px(BODY_RADIUS_KM.Earth, length(earthRel)) < 3 ? pointer * weight : 0;
    this.markerCol[7] = px(BODY_RADIUS_KM.Moon * moonFactor, length(moonRel)) < 3 ? pointer * weight : 0;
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
