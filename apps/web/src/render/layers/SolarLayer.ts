/**
 * Layer 3, Solar System (ARCHITECTURE 4.3). Frame SOLAR, units of AU, drawn
 * relative to the camera. Bodies are enlarged by default (4.5); the Earth and
 * Moon here fade in only as the Earth–Moon layer fades out.
 */
import {
  AmbientLight,
  BufferAttribute,
  BufferGeometry,
  Color,
  LineBasicMaterial,
  LineLoop,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PerspectiveCamera,
  PointLight,
  Points,
  PointsMaterial,
  Scene,
  SphereGeometry,
  Vector3,
} from "three";
import { length, sub, toLayer, type Position } from "@khu/frames";
import { BODY_RADIUS_KM, KM_PER_AU, ORBITAL_PERIOD_DAYS, PLANETS, bodyPosition, type Body } from "@khu/ephemeris";
import type { DepthItem } from "../../world/camera.ts";
import { positionsAt, tree } from "../../world/world.ts";
import { toThree } from "../toThree.ts";
import type { LabelPoint } from "../labels.ts";

export const BODY_COLOR: Record<Body, string> = {
  Sun: "#ffd36b",
  Mercury: "#a6a19b",
  Venus: "#e8cfa0",
  Earth: "#4a86d4",
  Moon: "#c8c8c8",
  Mars: "#d0592a",
  Jupiter: "#d8b48a",
  Saturn: "#e6d49e",
  Uranus: "#a6dde4",
  Neptune: "#5b7ff0",
};

const SOLAR_BODIES: readonly Body[] = ["Sun", ...PLANETS, "Moon"];
const ORBIT_SAMPLES = 256;
const MARKER_PX = 3;

export type SolarCtx = {
  jd: number;
  camera: Position;
  earthMoonWeight: number;
  planetFactor: number;
  sunFactor: number;
  pixelsPerRadian: number;
};

type Orbit = { line: LineLoop; jd0: number };

export class SolarLayer {
  readonly scene = new Scene();
  readonly camera = new PerspectiveCamera(45, 1, 1e-3, 1e2);
  private readonly meshes = new Map<Body, Mesh>();
  private readonly orbits = new Map<(typeof PLANETS)[number], Orbit>();
  private readonly light = new PointLight(0xffffff, 2.6, 0, 0);
  private readonly markers: Points;
  private readonly markerPos = new Float32Array(SOLAR_BODIES.length * 3);
  private readonly markerCol = new Float32Array(SOLAR_BODIES.length * 4);
  private orbitCursor = 0;
  labels: LabelPoint[] = [];

  constructor() {
    const sphere = new SphereGeometry(1, 48, 24);
    for (const b of SOLAR_BODIES) {
      const mat =
        b === "Sun"
          ? new MeshBasicMaterial({ color: BODY_COLOR.Sun })
          : new MeshStandardMaterial({ color: BODY_COLOR[b], roughness: 0.95, metalness: 0 });
      const m = new Mesh(sphere, mat);
      m.name = b;
      this.meshes.set(b, m);
      this.scene.add(m);
    }
    for (const p of PLANETS) {
      const g = new BufferGeometry();
      g.setAttribute("position", new BufferAttribute(new Float32Array(ORBIT_SAMPLES * 3), 3));
      const line = new LineLoop(g, new LineBasicMaterial({ color: BODY_COLOR[p], transparent: true, opacity: 0.35, depthWrite: false }));
      line.frustumCulled = false;
      this.orbits.set(p, { line, jd0: Number.NaN });
      this.scene.add(line);
    }
    const mg = new BufferGeometry();
    mg.setAttribute("position", new BufferAttribute(this.markerPos, 3));
    mg.setAttribute("color", new BufferAttribute(this.markerCol, 4));
    this.markers = new Points(
      mg,
      new PointsMaterial({ size: 6, sizeAttenuation: false, vertexColors: true, transparent: true, depthTest: false, depthWrite: false }),
    );
    this.markers.frustumCulled = false;
    this.markers.renderOrder = 10;
    this.scene.add(this.markers, this.light, new AmbientLight(0xffffff, 0.06));
  }

  /** True while some orbit line is stale; the frame loop keeps drawing until it is not. */
  busy = true;

  /**
   * Re-sample stale orbit lines within a small time budget per frame, round-robin,
   * so a fast clock stays smooth.
   */
  private refreshOrbits(jd: number): void {
    const start = performance.now();
    let stale = 0;
    for (let k = 0; k < PLANETS.length; k++) {
      const p = PLANETS[this.orbitCursor % PLANETS.length]!;
      this.orbitCursor++;
      const o = this.orbits.get(p)!;
      const period = ORBITAL_PERIOD_DAYS[p];
      if (Number.isFinite(o.jd0) && Math.abs(jd - o.jd0) < period / 50) continue;
      if (performance.now() - start > 4) {
        stale++;
        continue;
      }
      const attr = o.line.geometry.getAttribute("position") as BufferAttribute;
      const arr = attr.array as Float32Array;
      const v = new Vector3();
      for (let i = 0; i < ORBIT_SAMPLES; i++) {
        const t = jd + period * (i / ORBIT_SAMPLES - 0.5);
        toThree(sub(bodyPosition(p, t), bodyPosition("Sun", t)), v);
        arr.set([v.x, v.y, v.z], i * 3);
      }
      attr.needsUpdate = true;
      o.line.geometry.computeBoundingSphere();
      o.jd0 = jd;
    }
    this.busy = stale > 0;
  }

  update(ctx: SolarCtx): DepthItem[] {
    const { jd, camera } = ctx;
    const pos = positionsAt(jd);
    const items: DepthItem[] = [];
    const fadeIn = 1 - ctx.earthMoonWeight;
    this.labels = [];
    this.refreshOrbits(jd);

    const sunRel = toThree(toLayer(tree, pos.bodies.get("Sun")!, camera, "SOLAR", jd));
    this.light.position.copy(sunRel);
    for (const o of this.orbits.values()) o.line.position.copy(sunRel);

    const earthRel = tree.relative(camera, pos.bodies.get("Earth")!, jd, "SOLAR");
    SOLAR_BODIES.forEach((b, i) => {
      const mesh = this.meshes.get(b)!;
      let rel = tree.relative(camera, pos.bodies.get(b)!, jd, "SOLAR");
      let factor = b === "Sun" ? ctx.sunFactor : ctx.planetFactor;
      if (b === "Moon") {
        // Scale the Moon's orbit with the Earth's enlargement so they never overlap (4.5),
        // easing in as the true-scale Earth–Moon layer fades out.
        factor = 1 + (ctx.planetFactor - 1) * fadeIn;
        const geo = sub(rel, earthRel);
        rel = { x: earthRel.x + geo.x * factor, y: earthRel.y + geo.y * factor, z: earthRel.z + geo.z * factor };
      }
      const radius = (BODY_RADIUS_KM[b] / KM_PER_AU) * factor;
      const dist = length(rel);
      const alpha = b === "Earth" || b === "Moon" ? fadeIn : 1;
      const v = toThree(new Float32Array([rel.x, rel.y, rel.z]));
      mesh.position.copy(v);
      mesh.scale.setScalar(radius);
      mesh.visible = alpha > 0.01;
      const mat = mesh.material as MeshStandardMaterial | MeshBasicMaterial;
      mat.transparent = alpha < 1;
      mat.opacity = alpha;
      if (mesh.visible) items.push({ distance: dist, radius });

      const px = (radius / Math.max(dist, 1e-30)) * ctx.pixelsPerRadian;
      const c = new Color(BODY_COLOR[b]);
      this.markerPos.set([v.x, v.y, v.z], i * 3);
      this.markerCol.set([c.r, c.g, c.b, px < MARKER_PX ? alpha : 0], i * 4);
      // The Moon is labelled only by the Earth–Moon layer; out here it would sit on the Earth's label.
      if (alpha > 0.5 && b !== "Moon") this.labels.push({ id: b, position: v.clone(), alpha });
    });
    this.markers.geometry.getAttribute("position").needsUpdate = true;
    this.markers.geometry.getAttribute("color").needsUpdate = true;
    return items;
  }
}
