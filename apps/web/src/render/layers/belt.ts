/**
 * The asteroids as one draw call (U5, docs/U5-PLAN.md section 1): points in the Solar layer's scene, drawn before the
 * bodies with the depth test off (50,000 points from a thousand km to 50 AU cannot go into depth bands within the
 * pass budget; the known cost: a point in front of a planet is hidden by the planet).
 *
 * Precision (CLAUDE.md, ARCHITECTURE 4.2): each point's place is heliocentric, worked out in float64
 * (world/asteroids.ts) and stored in float32 relative to the Sun; the Points object is put at the Sun's place
 * relative to the camera, computed in float64 each frame, as the planets' orbit lines are. Float32 keeps about
 * 15 km at 1 AU and 400 km at 30 AU: below a pixel unless the eye is within a few thousand km of an asteroid.
 */
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, Points, ShaderMaterial, type Vector3 } from "three";
import { SMALL_CLASSES, type SmallBodyFile, type SmallClass } from "@khu/ephemeris";
import { CLASS_COLOUR, pointSize } from "../../world/asteroids.ts";

export const POINT_VERT = /* glsl */ `
  attribute float size;
  attribute vec4 colour;
  uniform float uScale;
  varying vec4 vColour;
  void main() {
    vColour = colour;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = size * uScale;
  }
`;
export const POINT_FRAG = /* glsl */ `
  varying vec4 vColour;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float r = length(c) * 2.0;
    if (r > 1.0) discard;
    gl_FragColor = vec4(vColour.rgb, vColour.a * (1.0 - r * r));
  }
`;

export class BeltPoints {
  readonly points: Points;
  private readonly pos: Float32Array;
  private readonly col: Float32Array;
  private readonly size: Float32Array;
  private readonly mat: ShaderMaterial;
  private drawnJd = Number.NaN;
  private drawnN = -1;
  private drawnClasses = "";

  constructor(readonly file: SmallBodyFile) {
    const n = file.count;
    this.pos = new Float32Array(n * 3);
    this.col = new Float32Array(n * 4);
    this.size = new Float32Array(n);
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(this.pos, 3));
    g.setAttribute("colour", new BufferAttribute(this.col, 4));
    g.setAttribute("size", new BufferAttribute(this.size, 1));
    this.mat = new ShaderMaterial({
      vertexShader: POINT_VERT,
      fragmentShader: POINT_FRAG,
      uniforms: { uScale: { value: 1 } },
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: AdditiveBlending,
    });
    this.points = new Points(g, this.mat);
    this.points.frustumCulled = false;
    this.points.renderOrder = -1;
    this.points.visible = false;
    const c = new Color();
    for (let k = 0; k < n; k++) {
      c.set(CLASS_COLOUR[SMALL_CLASSES[file.cls[k]!]!]);
      this.col.set([c.r, c.g, c.b, 1], k * 4);
      this.size[k] = pointSize(file.h[k]!);
    }
  }

  /**
   * Show the first `n` rows of the drawn classes at `jd`. `helio`: heliocentric AU (float64, 3 per row);
   * `sunRel`: the Sun relative to the camera in three.js axes; `pixelRatio`: device pixels per CSS pixel.
   */
  update(o: { jd: number; n: number; classes: readonly SmallClass[]; helio: Float64Array; sunRel: Vector3; pixelRatio: number; alpha: number }): void {
    this.points.visible = o.n > 0 && o.alpha > 0;
    if (!this.points.visible) return;
    this.points.position.copy(o.sunRel);
    this.mat.uniforms.uScale!.value = o.pixelRatio;
    const key = `${o.classes.join(",")}|${o.alpha.toFixed(2)}`;
    const g = this.points.geometry;
    if (o.jd !== this.drawnJd || o.n !== this.drawnN || key !== this.drawnClasses) {
      const on = new Set(o.classes.map((c) => SMALL_CLASSES.indexOf(c)));
      const h = o.helio;
      const p = this.pos;
      for (let k = 0; k < o.n; k++) {
        // ecliptic (x, y, z) → three (x, z, −y), as toThree.
        p[3 * k] = h[3 * k]!;
        p[3 * k + 1] = h[3 * k + 2]!;
        p[3 * k + 2] = -h[3 * k + 1]!;
        this.col[4 * k + 3] = on.has(this.file.cls[k]!) ? o.alpha : 0;
      }
      g.setDrawRange(0, o.n);
      (g.getAttribute("position") as BufferAttribute).needsUpdate = true;
      (g.getAttribute("colour") as BufferAttribute).needsUpdate = true;
      this.drawnJd = o.jd;
      this.drawnN = o.n;
      this.drawnClasses = key;
    }
  }

  dispose(): void {
    this.points.geometry.dispose();
    this.mat.dispose();
  }
}
