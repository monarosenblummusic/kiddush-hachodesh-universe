/**
 * `scattering` on the GPU (ARCHITECTURE 5.6, 5.8): the arithmetic of world/scattering.ts in GLSL, after Hillaire (2020).
 * Two small lookup tables are built once: how much sunlight reaches each height from each direction (transmittance,
 * Bruneton's parametrisation), and the light scattered more than once (Hillaire's Ψ_ms). The ground sky and the shell
 * seen from space then march each pixel's ray through the air, reading both tables.
 *
 * Every length is in kilometres of the source's Earth (ground 6,360 km, air to 6,460 km); callers give the eye's
 * height above the ground and its direction, so the app's own Earth radius does not matter.
 */
import {
  BackSide,
  BufferAttribute,
  BufferGeometry,
  CustomBlending,
  FrontSide,
  HalfFloatType,
  LinearFilter,
  Matrix3,
  Mesh,
  OneFactor,
  OneMinusSrcAlphaFactor,
  OrthographicCamera,
  RGBAFormat,
  Scene,
  ShaderMaterial,
  Vector3,
  WebGLRenderTarget,
  type Texture,
  type WebGLRenderer,
} from "three";
import { EARTH_AIR } from "../../world/scattering.ts";

const f = (x: number) => (Number.isInteger(x) ? `${x}.0` : String(x));
const v3 = (a: readonly number[]) => `vec3(${a.map(f).join(", ")})`;
const A = EARTH_AIR;

export const T_LUT = { w: 256, h: 64 } as const;
export const MS_LUT = 32;

/** The air's constants and the functions every pass shares. */
export const AIR_COMMON = /* glsl */ `
  #define AIR_PI 3.14159265358979
  const float R_BOTTOM = ${f(A.bottomKm)};
  const float R_TOP = ${f(A.topKm)};
  const vec3 RAYLEIGH = ${v3(A.rayleighPerKm)};
  const float RAYLEIGH_H = ${f(A.rayleighScaleKm)};
  const float MIE_S = ${f(A.mieScatteringPerKm)};
  const float MIE_E = ${f(A.mieExtinctionPerKm)};
  const float MIE_H = ${f(A.mieScaleKm)};
  const float MIE_G = ${f(A.mieG)};
  const vec3 OZONE = ${v3(A.ozonePerKm)};
  const float OZ_FROM = ${f(A.ozone.from)};
  const float OZ_PEAK = ${f(A.ozone.peak)};
  const float OZ_TO = ${f(A.ozone.to)};

  struct AirMedium { vec3 rayleigh; float mie; vec3 scattering; vec3 extinction; };
  AirMedium airMedium(float h) {
    float dr = exp(-h / RAYLEIGH_H);
    float dm = exp(-h / MIE_H);
    float oz = h <= OZ_FROM || h >= OZ_TO ? 0.0 : (h < OZ_PEAK ? (h - OZ_FROM) / (OZ_PEAK - OZ_FROM) : (OZ_TO - h) / (OZ_TO - OZ_PEAK));
    AirMedium m;
    m.rayleigh = RAYLEIGH * dr;
    m.mie = MIE_S * dm;
    m.scattering = m.rayleigh + vec3(m.mie);
    m.extinction = m.rayleigh + vec3(MIE_E * dm) + OZONE * oz;
    return m;
  }
  // Distance along a ray from radius r, cosine-of-zenith mu, to a sphere of radius R: the far (or near) hit, or -1.
  float airSphere(float r, float mu, float R, bool far) {
    float d = r * r * (mu * mu - 1.0) + R * R;
    if (d < 0.0) return -1.0;
    float t = far ? -r * mu + sqrt(d) : -r * mu - sqrt(d);
    return t >= 0.0 ? t : -1.0;
  }
  bool airHitsGround(float r, float mu) { return mu < 0.0 && r * r * (mu * mu - 1.0) + R_BOTTOM * R_BOTTOM >= 0.0; }
  vec2 airTUv(float r, float mu) {
    float H = sqrt(R_TOP * R_TOP - R_BOTTOM * R_BOTTOM);
    float rho = sqrt(max(0.0, r * r - R_BOTTOM * R_BOTTOM));
    float d = max(0.0, -r * mu + sqrt(max(0.0, r * r * (mu * mu - 1.0) + R_TOP * R_TOP)));
    float dMin = R_TOP - r;
    float dMax = rho + H;
    return vec2(clamp((d - dMin) / (dMax - dMin), 0.0, 1.0), clamp(rho / H, 0.0, 1.0));
  }
  float airRayleighPhase(float c) { return 3.0 / (16.0 * AIR_PI) * (1.0 + c * c); }
  float airMiePhase(float c) {
    float g = MIE_G;
    float k = 3.0 / (8.0 * AIR_PI) * (1.0 - g * g) / (2.0 + g * g);
    return k * (1.0 + c * c) / pow(1.0 + g * g - 2.0 * g * c, 1.5);
  }
`;

/** Reading the tables. */
const AIR_SAMPLE = /* glsl */ `
  uniform sampler2D uTransLut;
  uniform sampler2D uMsLut;
  vec3 airSun(float r, float mu) {
    if (airHitsGround(r, mu)) return vec3(0.0);
    return texture2D(uTransLut, airTUv(r, mu)).rgb;
  }
  vec3 airMs(float r, float muS) {
    return texture2D(uMsLut, vec2((muS + 1.0) * 0.5, (r - R_BOTTOM) / (R_TOP - R_BOTTOM))).rgb;
  }
  // March a ray from radius r0 along rd (unit; up is +z at the start) for len km, with the Sun along sun.
  // Returns the light per lux of sunlight; trans gets what passes straight through.
  vec3 airMarch(float r0, vec3 rd, vec3 sun, float len, int steps, out vec3 trans) {
    float c = dot(rd, sun);
    float pr = airRayleighPhase(c);
    float pm = airMiePhase(c);
    vec3 L = vec3(0.0);
    vec3 T = vec3(1.0);
    float t0 = 0.0;
    for (int i = 0; i < 64; i++) {
      if (i >= steps) break;
      float x = float(i + 1) / float(steps);
      float t1 = len * x * x;
      float dt = t1 - t0;
      float t = 0.5 * (t0 + t1);
      t0 = t1;
      vec3 p = vec3(0.0, 0.0, r0) + rd * t;
      float pr2 = length(p);
      float h = pr2 - R_BOTTOM;
      AirMedium m = airMedium(h);
      float sunMu = dot(p, sun) / pr2;
      vec3 S = airSun(pr2, sunMu) * (m.rayleigh * pr + vec3(m.mie * pm)) + airMs(pr2, sunMu) * m.scattering;
      vec3 e = max(m.extinction, vec3(1e-9));
      vec3 stepT = exp(-e * dt);
      L += T * S * (1.0 - stepT) / e;
      T *= stepT;
    }
    trans = T;
    return L;
  }
`;

const QUAD_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

function fullScreenTriangle(): BufferGeometry {
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  return g;
}

const TRANS_FRAG = /* glsl */ `
  ${AIR_COMMON}
  varying vec2 vUv;
  void main() {
    float H = sqrt(R_TOP * R_TOP - R_BOTTOM * R_BOTTOM);
    float rho = H * vUv.y;
    float r = sqrt(rho * rho + R_BOTTOM * R_BOTTOM);
    float dMin = R_TOP - r;
    float dMax = rho + H;
    float d = dMin + vUv.x * (dMax - dMin);
    float mu = d == 0.0 ? 1.0 : clamp((H * H - rho * rho - d * d) / (2.0 * r * d), -1.0, 1.0);
    float len = max(0.0, airSphere(r, mu, R_TOP, true));
    vec3 depth = vec3(0.0);
    const int N = 64;
    float dt = len / float(N);
    for (int i = 0; i < N; i++) {
      float t = (float(i) + 0.5) * dt;
      float h = sqrt(r * r + t * t + 2.0 * r * t * mu) - R_BOTTOM;
      depth += airMedium(h).extinction * dt;
    }
    gl_FragColor = vec4(exp(-depth), 1.0);
  }
`;

const MS_FRAG = /* glsl */ `
  ${AIR_COMMON}
  uniform sampler2D uTransLut;
  varying vec2 vUv;
  vec3 sunT(float r, float mu) { return airHitsGround(r, mu) ? vec3(0.0) : texture2D(uTransLut, airTUv(r, mu)).rgb; }
  void main() {
    float muS = vUv.x * 2.0 - 1.0;
    float r = R_BOTTOM + (R_TOP - R_BOTTOM) * clamp(vUv.y, 0.0, 1.0) + 0.01;
    vec3 sun = vec3(sqrt(max(0.0, 1.0 - muS * muS)), 0.0, muS);
    vec3 L2 = vec3(0.0);
    vec3 fms = vec3(0.0);
    const int SQ = 8;
    const int STEPS = 20;
    for (int a = 0; a < SQ; a++) for (int b = 0; b < SQ; b++) {
      float phi = 2.0 * AIR_PI * (float(a) + 0.5) / float(SQ);
      float cosT = 1.0 - 2.0 * (float(b) + 0.5) / float(SQ);
      float sinT = sqrt(1.0 - cosT * cosT);
      vec3 dir = vec3(sinT * cos(phi), sinT * sin(phi), cosT);
      float len = airHitsGround(r, cosT) ? airSphere(r, cosT, R_BOTTOM, false) : airSphere(r, cosT, R_TOP, true);
      len = max(len, 0.0);
      float dt = len / float(STEPS);
      vec3 T = vec3(1.0);
      for (int i = 0; i < STEPS; i++) {
        float t = (float(i) + 0.5) * dt;
        vec3 p = vec3(0.0, 0.0, r) + dir * t;
        float pr = length(p);
        AirMedium m = airMedium(pr - R_BOTTOM);
        vec3 ts = sunT(pr, dot(p, sun) / pr);
        vec3 e = max(m.extinction, vec3(1e-9));
        vec3 stepT = exp(-e * dt);
        vec3 integ = (1.0 - stepT) / e;
        L2 += T * m.scattering * (1.0 / (4.0 * AIR_PI)) * ts * integ;
        fms += T * m.scattering * integ;
        T *= stepT;
      }
    }
    float n = float(SQ * SQ);
    gl_FragColor = vec4(L2 / n / (1.0 - fms / n), 1.0);
  }
`;

/** The two tables, built once on the GPU. */
export class AirLuts {
  readonly trans = new WebGLRenderTarget(T_LUT.w, T_LUT.h, { type: HalfFloatType, format: RGBAFormat, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false });
  readonly ms = new WebGLRenderTarget(MS_LUT, MS_LUT, { type: HalfFloatType, format: RGBAFormat, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false });
  private built = false;

  build(gl: WebGLRenderer): void {
    if (this.built) return;
    this.built = true;
    const scene = new Scene();
    const cam = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const quad = new Mesh(fullScreenTriangle(), new ShaderMaterial({ vertexShader: QUAD_VERT, fragmentShader: TRANS_FRAG, depthTest: false, depthWrite: false }));
    quad.frustumCulled = false;
    scene.add(quad);
    const before = gl.getRenderTarget();
    gl.setRenderTarget(this.trans);
    gl.render(scene, cam);
    (quad.material as ShaderMaterial).dispose();
    quad.material = new ShaderMaterial({ vertexShader: QUAD_VERT, fragmentShader: MS_FRAG, uniforms: { uTransLut: { value: this.trans.texture } }, depthTest: false, depthWrite: false });
    gl.setRenderTarget(this.ms);
    gl.render(scene, cam);
    gl.setRenderTarget(before);
    (quad.material as ShaderMaterial).dispose();
    quad.geometry.dispose();
  }

  dispose(): void {
    this.trans.dispose();
    this.ms.dispose();
  }
}

/** The sky from the ground: a full-screen pass, each pixel's ray marched through the air (mid: coarse, high: fine). */
export function groundSkyMaterial(luts: { trans: Texture; ms: Texture }, steps: number): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: {
      uTransLut: { value: luts.trans },
      uMsLut: { value: luts.ms },
      uClipToEnu: { value: new Matrix3() },
      uSun: { value: new Vector3(0, 0, 1) },
      uHeightKm: { value: 0.002 },
      uScale: { value: 1 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vClip;
      void main() { vClip = position.xy; gl_Position = vec4(position.xy, 1.0, 1.0); }
    `,
    fragmentShader: /* glsl */ `
      ${AIR_COMMON}
      ${AIR_SAMPLE}
      uniform mat3 uClipToEnu;
      uniform vec3 uSun;
      uniform float uHeightKm;
      uniform float uScale;
      varying vec2 vClip;
      void main() {
        vec3 rd = normalize(uClipToEnu * vec3(vClip, 1.0));
        float r = R_BOTTOM + max(uHeightKm, 0.001);
        float mu = rd.z;
        float len = airHitsGround(r, mu) ? airSphere(r, mu, R_BOTTOM, false) : airSphere(r, mu, R_TOP, true);
        vec3 trans;
        vec3 L = airMarch(r, rd, normalize(uSun), max(len, 0.0), ${steps}, trans);
        gl_FragColor = vec4(L * uScale, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    depthTest: false,
    depthWrite: false,
  });
}

export function groundSkyMesh(material: ShaderMaterial): Mesh {
  const m = new Mesh(fullScreenTriangle(), material);
  m.frustumCulled = false;
  return m;
}

/**
 * The shell of air seen from space, a sphere round the Earth: each pixel's ray through it is marched, so the limb
 * glows blue by day and red along the terminator. Drawn over what is behind it, which it dims by its transmittance.
 */
export function shellMaterial(luts: { trans: Texture; ms: Texture }, steps: number): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: {
      uTransLut: { value: luts.trans },
      uMsLut: { value: luts.ms },
      uEye: { value: new Vector3() },
      uSun: { value: new Vector3(1, 0, 0) },
      uGroundUnits: { value: 1 },
      uKmPerUnit: { value: 1 },
      uScale: { value: 1 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vObj;
      void main() { vObj = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    fragmentShader: /* glsl */ `
      ${AIR_COMMON}
      ${AIR_SAMPLE}
      uniform vec3 uEye;       // the eye, in the shell's own units and axes
      uniform vec3 uSun;       // toward the Sun, same axes
      uniform float uGroundUnits;
      uniform float uKmPerUnit;
      uniform float uScale;
      varying vec3 vObj;
      void main() {
        vec3 rd = normalize(vObj - uEye);
        // The eye as the source's Earth sees it: its height above the ground, in km.
        float h = (length(uEye) - uGroundUnits) * uKmPerUnit;
        float rEye = R_BOTTOM + h;
        vec3 up = normalize(uEye);
        float mu = dot(rd, up);
        float r0 = rEye;
        float skip = 0.0;
        if (rEye > R_TOP) {
          float tIn = airSphere(rEye, mu, R_TOP, false);
          if (tIn < 0.0) discard;
          skip = tIn;
          vec3 p = up * rEye + rd * tIn;
          r0 = length(p);
          up = p / r0;
          mu = dot(rd, up);
        }
        // Axes whose +z is up at the start of the march.
        vec3 side = abs(up.z) < 0.9 ? vec3(0.0, 0.0, 1.0) : vec3(1.0, 0.0, 0.0);
        vec3 ax = normalize(cross(side, up));
        vec3 ay = cross(up, ax);
        mat3 toLocal = transpose(mat3(ax, ay, up));
        vec3 rdL = toLocal * rd;
        vec3 sunL = toLocal * normalize(uSun);
        float len = airHitsGround(r0, mu) ? airSphere(r0, mu, R_BOTTOM, false) : airSphere(r0, mu, R_TOP, true);
        if (len <= 0.0) discard;
        vec3 trans;
        vec3 L = airMarch(r0, rdL, sunL, len, ${steps}, trans);
        float a = 1.0 - dot(trans, vec3(0.2126, 0.7152, 0.0722));
        gl_FragColor = vec4(L * uScale, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    side: FrontSide,
    transparent: true,
    depthWrite: false,
    blending: CustomBlending,
    blendSrc: OneFactor,
    blendDst: OneMinusSrcAlphaFactor,
  });
}

/** Inside the air the shell is seen from within: its far side, drawn over everything. */
export function setShellInside(m: ShaderMaterial, inside: boolean): void {
  const side = inside ? BackSide : FrontSide;
  if (m.side !== side) {
    m.side = side;
    m.depthTest = !inside;
    m.needsUpdate = true;
  }
}
