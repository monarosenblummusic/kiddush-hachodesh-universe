/**
 * The rotatable 3D view of the Rambam's spheres (RAMBAM-SECTION-PLAN 5.1, "3D"; SPEC-RAMBAM-MODEL 7.2): its own small
 * scene, loaded on demand inside the section's chunk. The circles (the Sun's circle off the Earth, the Moon's
 * inclined circle, the circle of the mazalot) are placed by packages/rambam-model for the section's evening and are a
 * Model; the shells drawn round them are an Illustration, at display radii of the app's choice (Moon 60, Sun 150,
 * mazalot 240). Turned and zoomed by touch, mouse or the four buttons. Kept light for a phone: a few hundred
 * vertices, drawn only when something changes.
 *
 * This folder is the one place in the section that imports three (ARCHITECTURE 6.4: "imports nothing from the 3D
 * renderer except its own small scene for the spheres view"). It imports nothing from the universe's world, renderer,
 * clock or ephemeris; logic.test.ts holds both rules.
 */
import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { useTranslation } from "react-i18next";
import { Canvas, useThree } from "@react-three/fiber";
import { BufferGeometry, Float32BufferAttribute, Quaternion, Spherical, Vector3 } from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { meanPositions, visibilityForN } from "@khu/calendar";
import { CONSTANTS, spheres3d, type Vec3 } from "@khu/rambam-model";
import { ENLARGE_MOON, TRUE_SCALE } from "../logic.ts";
import { KEY_COLOUR, SPHERES_KEY } from "../spheresKey.ts";

const D = CONSTANTS.display;
const MIN_DIST = 180;
const MAX_DIST = 1100;

/** A circle of `r` about `c` in the plane whose normal is `normal`, as a closed line. */
function ring(c: Vec3, r: number, normal: Vec3 = [0, 0, 1], segments = 96): BufferGeometry {
  const q = new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), new Vector3(...normal).normalize());
  const pts: number[] = [];
  for (let i = 0; i <= segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    const p = new Vector3(r * Math.cos(a), r * Math.sin(a), 0).applyQuaternion(q);
    pts.push(c[0] + p.x, c[1] + p.y, c[2] + p.z);
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(pts, 3));
  return g;
}

type Controls = { left: () => void; right: () => void; zoomIn: () => void; zoomOut: () => void };

/** Orbit controls on the scene's camera, reporting the view to the wrapper's data attributes (for the tests). */
/** `onReady` says when the controls exist: until then the turn and zoom buttons are disabled, so an early tap is not lost. */
function Orbit({ host, api, onReady }: { host: RefObject<HTMLDivElement | null>; api: RefObject<Controls | null>; onReady: (ready: boolean) => void }) {
  const { camera, gl, invalidate } = useThree();
  useEffect(() => {
    const c = new OrbitControls(camera, gl.domElement);
    c.enablePan = false;
    c.minDistance = MIN_DIST;
    c.maxDistance = MAX_DIST;
    c.target.set(0, 0, 0);
    const report = () => {
      const el = host.current;
      if (el) {
        el.dataset.azimuth = c.getAzimuthalAngle().toFixed(5);
        el.dataset.distance = c.getDistance().toFixed(2);
      }
      invalidate();
    };
    c.addEventListener("change", report);
    c.update();
    report();
    const turn = (deg: number) => {
      const off = camera.position.clone().sub(c.target);
      const s = new Spherical().setFromVector3(off);
      s.theta += (deg * Math.PI) / 180;
      camera.position.copy(new Vector3().setFromSpherical(s).add(c.target));
      c.update();
    };
    const zoom = (f: number) => {
      const off = camera.position.clone().sub(c.target);
      const d = Math.min(MAX_DIST, Math.max(MIN_DIST, off.length() * f));
      camera.position.copy(off.setLength(d).add(c.target));
      c.update();
    };
    api.current = { left: () => turn(-20), right: () => turn(20), zoomIn: () => zoom(0.8), zoomOut: () => zoom(1.25) };
    onReady(true);
    return () => {
      c.removeEventListener("change", report);
      c.dispose();
      api.current = null;
      onReady(false);
    };
  }, [camera, gl, invalidate, host, api, onReady]);
  return null;
}

/** Redraw when the evening changes (the canvas draws on demand). */
function Redraw({ k }: { k: string }) {
  const { invalidate } = useThree();
  useEffect(() => invalidate(), [k, invalidate]);
  return null;
}

function Scene({ n, enlarged }: { n: number; enlarged: boolean }) {
  const e = enlarged ? ENLARGE_MOON : TRUE_SCALE;
  const s = useMemo(() => {
    const v = visibilityForN(n);
    const p = spheres3d(v, meanPositions(n).meanNode, v.status === "OK" ? "table" : "full", e);
    return { p, sunRadius: D.sunRadius, moonDist: Math.hypot(...p.moon) };
  }, [n, e]);
  const geo = useMemo(
    () => ({
      mazalot: ring([0, 0, 0], D.mazalotRadius),
      sunCircle: ring(s.p.sunCentre, s.sunRadius),
      moonCircle: ring([0, 0, 0], s.moonDist, s.p.inclinedNormal),
    }),
    [s],
  );
  useEffect(() => () => Object.values(geo).forEach((g) => g.dispose()), [geo]);
  const head = s.p.headDirection;
  return (
    // The construction's z is north of the Sun's circle; three's y is up.
    <group rotation={[-Math.PI / 2, 0, 0]}>
      <ambientLight intensity={0.9} />
      <mesh>
        <sphereGeometry args={[7, 16, 12]} />
        <meshBasicMaterial color={KEY_COLOUR.earth} />
      </mesh>
      <lineLoop geometry={geo.mazalot}>
        <lineBasicMaterial color={KEY_COLOUR.mazalot} />
      </lineLoop>
      <lineLoop geometry={geo.sunCircle}>
        <lineBasicMaterial color={KEY_COLOUR.sunCircle} />
      </lineLoop>
      <lineLoop geometry={geo.moonCircle}>
        <lineBasicMaterial color={KEY_COLOUR.moonCircle} />
      </lineLoop>
      {/* The shells: an Illustration. */}
      <mesh>
        <sphereGeometry args={[s.moonDist + 6, 24, 16]} />
        <meshBasicMaterial color="#9fb3d9" transparent opacity={0.07} depthWrite={false} />
      </mesh>
      <mesh position={s.p.sunCentre as unknown as [number, number, number]}>
        <sphereGeometry args={[s.sunRadius, 24, 16]} />
        <meshBasicMaterial color="#e0b33a" transparent opacity={0.04} depthWrite={false} wireframe />
      </mesh>
      <mesh position={s.p.sun as unknown as [number, number, number]}>
        <sphereGeometry args={[9, 16, 12]} />
        <meshBasicMaterial color={KEY_COLOUR.sun} />
      </mesh>
      <mesh position={s.p.moon as unknown as [number, number, number]}>
        <sphereGeometry args={[4.5, 16, 12]} />
        <meshBasicMaterial color={KEY_COLOUR.moon} />
      </mesh>
      <mesh position={[head[0] * s.moonDist, head[1] * s.moonDist, 0]}>
        <sphereGeometry args={[2.6, 12, 8]} />
        <meshBasicMaterial color={KEY_COLOUR.head} />
      </mesh>
    </group>
  );
}

/** One object for the life of the page: a new camera option on a re-render could make the canvas set the camera
 * back to its first place, undoing a turn (PR 28 CI). */
const CAMERA = { position: [0, 260, 520] as [number, number, number], fov: 40, near: 1, far: 4000 };

export default function Spheres3D({ n, enlarged }: { n: number; enlarged: boolean }) {
  const { t } = useTranslation();
  const host = useRef<HTMLDivElement>(null);
  const api = useRef<Controls | null>(null);
  const [ready, setReady] = useState(false);
  // Opened below the diagrams, the view may start under the bottom of the screen: bring all of it into sight, so the
  // picture can be dragged at once (PR 28 CI: a drag at the canvas's centre fell below the window).
  useEffect(() => {
    host.current?.scrollIntoView({ block: "nearest" });
  }, []);
  return (
    <div className="rambam-3d" ref={host} data-testid="spheres3d" data-n={n} data-ready={ready ? "1" : "0"} dir="ltr">
      <Canvas
        frameloop="demand"
        dpr={[1, 1.5]}
        gl={{ antialias: true, powerPreference: "low-power" }}
        camera={CAMERA}
        onCreated={({ gl }) => gl.setClearColor("#0b1020")}
      >
        <Orbit host={host} api={api} onReady={setReady} />
        <Redraw k={`${n}-${enlarged}`} />
        <Scene n={n} enlarged={enlarged} />
      </Canvas>
      <div className="rambam-3d-buttons row">
        <button type="button" data-testid="spheres3d-left" disabled={!ready} aria-label={t("rambam.spheres3d.left")} onClick={() => api.current?.left()}>
          ⟲
        </button>
        <button type="button" data-testid="spheres3d-right" disabled={!ready} aria-label={t("rambam.spheres3d.right")} onClick={() => api.current?.right()}>
          ⟳
        </button>
        <button type="button" data-testid="spheres3d-in" disabled={!ready} aria-label={t("rambam.spheres3d.in")} onClick={() => api.current?.zoomIn()}>
          +
        </button>
        <button type="button" data-testid="spheres3d-out" disabled={!ready} aria-label={t("rambam.spheres3d.out")} onClick={() => api.current?.zoomOut()}>
          −
        </button>
      </div>
      {/* The key: what each colour is (R3 audit S8). */}
      <ul className="rambam-3d-key" data-testid="spheres3d-key" aria-label={t("rambam.spheres3d.keyTitle")} dir="auto">
        {SPHERES_KEY.map((k) => (
          <li key={k.id}>
            <span className={`swatch swatch-${k.shape}`} style={k.shape === "dot" ? { background: k.colour } : { borderColor: k.colour }} aria-hidden="true" />
            {t(`rambam.spheres3d.key.${k.id}`)}
          </li>
        ))}
      </ul>
      <p className="rambam-3d-note" dir="auto">
        <span className="tag tag-model">▲ {t("rambam.tag.model")}</span> {t("rambam.spheres3d.circles")}{" "}
        <span className="tag tag-illustration">✎ {t("rambam.tag.illustration")}</span> {t("rambam.spheres3d.shells")}
      </p>
    </div>
  );
}
