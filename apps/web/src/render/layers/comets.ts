/**
 * The comets as drawn (U5, docs/U5-PLAN.md section 2): heads and tails as one additive Points draw, each orbit as a
 * line, and the Perseids' stream (Swift–Tuttle's orbit as a band of dust) when a step asks for it. Like the asteroids,
 * all are drawn with the depth test off and placed at the Sun's place relative to the camera (float64 each frame);
 * each place is heliocentric float64 (world/comets.ts) stored in float32 relative to the Sun.
 */
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, Line, LineBasicMaterial, LineLoop, LineSegments, Points, ShaderMaterial, Vector3, type Object3D, type Quaternion, type Scene } from "three";
import { cometHelio, cometRow, type CometId } from "@khu/ephemeris";
import { COMET_IDS, COMETS_IN_BODY_TABLE, TAIL_POINTS, allTails, cometsAt, orbitPoints } from "../../world/comets.ts";
import { toThree } from "../toThree.ts";
import { POINT_FRAG, POINT_VERT } from "./belt.ts";
import type { LabelPoint } from "../labels.ts";

const HEAD = new Color("#eaf6ff");
const ION = new Color("#86b8ff");
const DUST = new Color("#ffe6a8");
const ORBIT = "#7fa7bf";
const STREAM = new Color("#c9a66b");
/** The stream's grains: STREAM_WIDE along the whole drawn orbit, the rest inside STREAM_NEAR_AU of the Sun, where the
 * Earth crosses it (U5 audit S3: 3,000 along the whole orbit left a handful near the Earth). */
const STREAM_POINTS = 15_000;
const STREAM_WIDE = 3_000;
const STREAM_NEAR_AU = 2;
/** Heads, then the tails of up to this many comets at once. */
const MAX_POINTS = COMET_IDS.length * (1 + 2 * TAIL_POINTS);

/** A deterministic scatter for the stream band (the same picture every time). */
function rand(seed: number): () => number {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}

/** The camera's turn and field, for what is on screen. */
export type View = { q: Quaternion; fovDeg: number; aspect: number };

export class CometLayer {
  readonly group: Object3D[] = [];
  private readonly pts: Points;
  private readonly pos = new Float32Array(MAX_POINTS * 3);
  private readonly col = new Float32Array(MAX_POINTS * 4);
  private readonly size = new Float32Array(MAX_POINTS);
  private readonly mat: ShaderMaterial;
  /** The tails also as lines joining their points, so each reads as one streak at any distance (U5 audit S4). */
  private readonly tailLines: LineSegments;
  private readonly linePos = new Float32Array(MAX_POINTS * 2 * 3);
  private readonly lineCol = new Float32Array(MAX_POINTS * 2 * 4);
  private readonly orbits = new Map<CometId, Line>();
  private readonly stream: Points;
  private readonly streamMat: ShaderMaterial;
  labels: LabelPoint[] = [];
  shown: { heads: boolean; tails: boolean; stream: boolean; orbits: boolean } = { heads: false, tails: false, stream: false, orbits: false };
  /** The tails' points last drawn, relative to the camera, three.js axes (for tailsSeen). */
  private tailRel: number[] = [];

  constructor(scene: Scene) {
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(this.pos, 3));
    g.setAttribute("colour", new BufferAttribute(this.col, 4));
    g.setAttribute("size", new BufferAttribute(this.size, 1));
    this.mat = pointMaterial();
    this.pts = new Points(g, this.mat);
    this.pts.frustumCulled = false;
    this.pts.renderOrder = -1;
    this.pts.visible = false;
    scene.add(this.pts);
    const lg0 = new BufferGeometry();
    lg0.setAttribute("position", new BufferAttribute(this.linePos, 3));
    lg0.setAttribute("color", new BufferAttribute(this.lineCol, 4));
    this.tailLines = new LineSegments(lg0, new LineBasicMaterial({ vertexColors: true, transparent: true, depthTest: false, depthWrite: false, blending: AdditiveBlending }));
    this.tailLines.frustumCulled = false;
    this.tailLines.renderOrder = -1;
    this.tailLines.visible = false;
    scene.add(this.tailLines);
    for (const id of COMET_IDS) {
      const o = orbitPoints(cometRow(id)!);
      const lg = new BufferGeometry();
      const a = new Float32Array(o.points.length * 3);
      const v = new Vector3();
      o.points.forEach((p, k) => (toThree(p, v), a.set([v.x, v.y, v.z], 3 * k)));
      lg.setAttribute("position", new BufferAttribute(a, 3));
      const m = new LineBasicMaterial({ color: ORBIT, transparent: true, opacity: 0.3, depthTest: false, depthWrite: false });
      const line = o.closed ? new LineLoop(lg, m) : new Line(lg, m);
      line.name = `comet.orbit.${id}`;
      line.frustumCulled = false;
      line.renderOrder = -1;
      line.visible = false;
      this.orbits.set(id, line);
      scene.add(line);
    }
    // The Perseids' stream: dust spread a little about Swift–Tuttle's orbit, thicker near the Sun.
    const st = orbitPoints(cometRow("SwiftTuttle")!, 1024).points;
    const sp = new Float32Array(STREAM_POINTS * 3);
    const sc = new Float32Array(STREAM_POINTS * 4);
    const ss = new Float32Array(STREAM_POINTS);
    const r = rand(109);
    const v = new Vector3();
    const near = st.filter((p) => Math.hypot(p.x, p.y, p.z) < STREAM_NEAR_AU);
    for (let k = 0; k < STREAM_POINTS; k++) {
      const from = k < STREAM_WIDE ? st : near;
      const p = from[Math.floor(r() * from.length)]!;
      const spread = 0.04 * Math.hypot(p.x, p.y, p.z) ** 0.5;
      toThree({ x: p.x + (r() - 0.5) * spread, y: p.y + (r() - 0.5) * spread, z: p.z + (r() - 0.5) * spread }, v);
      sp.set([v.x, v.y, v.z], 3 * k);
      sc.set([STREAM.r, STREAM.g, STREAM.b, 0.45], 4 * k);
      ss[k] = 2.4;
    }
    const sg = new BufferGeometry();
    sg.setAttribute("position", new BufferAttribute(sp, 3));
    sg.setAttribute("colour", new BufferAttribute(sc, 4));
    sg.setAttribute("size", new BufferAttribute(ss, 1));
    this.streamMat = pointMaterial();
    this.stream = new Points(sg, this.streamMat);
    this.stream.name = "comet.stream.Perseids";
    this.stream.frustumCulled = false;
    this.stream.renderOrder = -1;
    this.stream.visible = false;
    scene.add(this.stream);
  }

  /** `sunRel`: the Sun relative to the camera, three.js axes; called after the Solar layer has placed the Sun. */
  update(o: { jd: number; on: boolean; stream: boolean; sunRel: Vector3; pixelRatio: number; view?: View }): void {
    this.labels = [];
    this.stream.visible = o.stream;
    this.stream.position.copy(o.sunRel);
    this.streamMat.uniforms.uScale!.value = o.pixelRatio;
    this.shown = { heads: false, tails: false, stream: o.stream, orbits: o.on };
    this.tailRel = [];
    for (const l of this.orbits.values()) {
      l.visible = o.on;
      l.position.copy(o.sunRel);
    }
    this.pts.visible = o.on;
    this.tailLines.visible = o.on;
    if (!o.on) return;
    this.pts.position.copy(o.sunRel);
    this.tailLines.position.copy(o.sunRel);
    this.mat.uniforms.uScale!.value = o.pixelRatio;
    const v = new Vector3();
    let n = 0;
    const put = (p: { x: number; y: number; z: number }, c: Color, a: number, s: number) => {
      toThree(p, v);
      this.pos.set([v.x, v.y, v.z], 3 * n);
      this.col.set([c.r, c.g, c.b, a], 4 * n);
      this.size[n] = s;
      n++;
    };
    for (const c of cometsAt(o.jd)) {
      if (!c.head) continue;
      this.shown.heads = true;
      // The head (coma) brightens as the comet wakes; a sleeping nucleus is a faint point.
      put(c.helio, HEAD, 0.6 + 0.4 * Math.min(1, c.activity), 3 + 2.5 * Math.min(1.5, c.activity));
      if (!COMETS_IN_BODY_TABLE.includes(c.id)) {
        toThree(c.helio, v);
        this.labels.push({ id: `comet.${c.id}`, position: v.clone().add(o.sunRel), alpha: 0.8 });
      }
    }
    let m = 0;
    const w = new Vector3();
    for (const t of allTails(o.jd)) {
      for (const kind of ["ion", "dust"] as const) {
        const c = kind === "ion" ? ION : DUST;
        const pts = t.points.filter((p) => p.kind === kind);
        for (let k = 1; k < pts.length; k++) {
          for (const q of [pts[k - 1]!, pts[k]!]) {
            toThree(q.pos, w);
            this.linePos.set([w.x, w.y, w.z], 3 * m);
            this.lineCol.set([c.r, c.g, c.b, 0.7 * q.fade], 4 * m);
            m++;
          }
        }
      }
      for (const p of t.points) {
        put(p.pos, p.kind === "ion" ? ION : DUST, 0.55 * p.fade, p.kind === "ion" ? 2.6 : 3.2);
        this.tailRel.push(v.x + o.sunRel.x, v.y + o.sunRel.y, v.z + o.sunRel.z);
      }
    }
    // U5 audit S6b: the tails count for the honesty list only where some of one is in the view.
    this.shown.tails = o.view ? this.tailsSeen(o.view) : this.tailRel.length > 0;
    const lgx = this.tailLines.geometry;
    lgx.setDrawRange(0, m);
    for (const k of ["position", "color"]) (lgx.getAttribute(k) as BufferAttribute).needsUpdate = true;
    const g = this.pts.geometry;
    g.setDrawRange(0, n);
    for (const k of ["position", "colour", "size"]) (g.getAttribute(k) as BufferAttribute).needsUpdate = true;
  }

  /** Is any tail point in the view (camera turned by `q`, vertical field `fovDeg`, `aspect` width over height)? */
  tailsSeen(view: View): boolean {
    const inv = view.q.clone().invert();
    const ty = Math.tan((view.fovDeg * Math.PI) / 360);
    const tx = ty * view.aspect;
    const v = new Vector3();
    const r = this.tailRel;
    for (let k = 0; k < r.length; k += 3) {
      v.set(r[k]!, r[k + 1]!, r[k + 2]!).applyQuaternion(inv);
      if (v.z < 0 && Math.abs(v.x) <= -v.z * tx && Math.abs(v.y) <= -v.z * ty) return true;
    }
    return false;
  }

  dispose(): void {
    this.pts.geometry.dispose();
    this.mat.dispose();
    this.stream.geometry.dispose();
    this.streamMat.dispose();
    // U5 audit R8: the line materials too, and everything out of the scene.
    for (const l of this.orbits.values()) {
      l.geometry.dispose();
      (l.material as LineBasicMaterial).dispose();
      l.removeFromParent();
    }
    this.pts.removeFromParent();
    this.tailLines.geometry.dispose();
    (this.tailLines.material as LineBasicMaterial).dispose();
    this.tailLines.removeFromParent();
    this.stream.removeFromParent();
  }
}

function pointMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    vertexShader: POINT_VERT,
    fragmentShader: POINT_FRAG,
    uniforms: { uScale: { value: 1 } },
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: AdditiveBlending,
  });
}

/** Where a comet is at `jd`, heliocentric AU (for Fly to and the card). */
export const cometHelioAt = (id: CometId, jd: number) => cometHelio(cometRow(id)!, jd);
