/**
 * Diagram 1, the Sun's sphere (RAMBAM-SECTION-PLAN 5.1; SPEC-RAMBAM-MODEL 3): the Earth at the centre of the circle
 * of the mazalot, the Sun's circle with its centre set off toward the govah, the mean and the true Sun, the course
 * as an angle at the circle's centre and the equation as the angle at the Earth. SVG for the drawing, DOM for the
 * labels, so Hebrew stays sharp and right to left. The drawing itself keeps the seforim's orientation (the order
 * of the mazalot counter-clockwise) in both languages.
 *
 * Every arc and ray that carries a figure is drawn from packages/rambam-model's `kind: "calendar"` arcs, which turn
 * by exactly the calendar's figure; the bodies sit on the construction (SPEC-RAMBAM-MODEL 2.3).
 */
import { useRef, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import type { Arc } from "@khu/rambam-model";
import { formatAngle } from "../calculator/format.ts";
import { formatApogee } from "./checks.ts";
import type { CardId } from "./cards.ts";
import { nForMeanSun, type Layers, type SunView } from "./logic.ts";
import type { Part } from "./units.ts";

/** Drawing radii, in the construction's parts (the Sun's circle is 60). The circle of the mazalot's size is the app's choice. */
const R_MAZALOT = 84;
const R_SIGN = 93;
const VIEW = 100;

const rad = (d: number) => (d * Math.PI) / 180;
/** Construction coordinates (y north) → SVG coordinates (y down). */
const sx = (x: number) => x;
const sy = (y: number) => -y;
const polar = (c: readonly [number, number], r: number, deg: number): [number, number] => [c[0] + r * Math.cos(rad(deg)), c[1] + r * Math.sin(rad(deg))];
const pct = (p: readonly [number, number]) => ({ left: `${((p[0] + VIEW) / (2 * VIEW)) * 100}%`, top: `${((VIEW - p[1]) / (2 * VIEW)) * 100}%` });
/**
 * Where a label stands: at `at`, with its box pushed away from `from` (the point it names), so that the box's near
 * edge or corner touches `at` and the box lies on the far side. Its width does not matter, so a longer Hebrew label
 * never reaches back over what it names (R2 audit B1).
 */
export function labelStyle(at: readonly [number, number], from?: readonly [number, number], view = VIEW) {
  const base = { left: `${((at[0] + view) / (2 * view)) * 100}%`, top: `${((view - at[1]) / (2 * view)) * 100}%` };
  if (!from) return { ...base, transform: "translate(-50%, -50%)" };
  const dx = at[0] - from[0];
  const dy = at[1] - from[1];
  const m = Math.max(Math.abs(dx), Math.abs(dy)) || 1;
  // Screen y runs down; the construction's y runs up.
  const tx = -50 + 50 * (dx / m);
  const ty = -50 - 50 * (dy / m);
  return { ...base, transform: `translate(${tx.toFixed(1)}%, ${ty.toFixed(1)}%)` };
}

/** An SVG arc about `c` of radius `r`, from `from` turning by `sweep` degrees (counter-clockwise positive). */
export function arcPath(c: readonly [number, number], r: number, from: number, sweep: number): string {
  const a = polar(c, r, from);
  const b = polar(c, r, from + sweep);
  const large = Math.abs(sweep) > 180 ? 1 : 0;
  // y is flipped on screen, so a counter-clockwise turn in the construction is SVG's negative direction.
  const dir = sweep > 0 ? 0 : 1;
  return `M ${sx(a[0])} ${sy(a[1])} A ${r} ${r} 0 ${large} ${dir} ${sx(b[0])} ${sy(b[1])}`;
}

type Props = {
  view: SunView;
  layers: Layers;
  /** Parts the beat lights; null lights everything. */
  light: ReadonlySet<Part> | null;
  onPick: (id: CardId) => void;
  onDragN: (n: number) => void;
};

export function SunDiagram({ view, layers, light, onPick, onDragN }: Props) {
  const { t } = useTranslation();
  const svg = useRef<SVGSVGElement>(null);
  const drag = useRef<{ id: number; x: number; y: number; moved: boolean } | null>(null);
  const m = view.model;
  const E: [number, number] = [0, 0];
  const C = m.centre;
  const arc = (id: string): Arc => m.arcs.find((a) => a.id === id)!;
  const apogee = arc("sun.apogee");
  const mean = arc("sun.mean");
  const course = arc("sun.course");
  const equation = arc("sun.equation");
  const tru = arc("sun.true");
  const A = apogee.sweep;
  const Lm = mean.sweep;
  const trueDir = tru.from + tru.sweep;
  const dim = (p: Part) => (light && light.size > 0 && !light.has(p) ? " dim" : "");

  const pick = (id: CardId) => (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    onPick(id);
  };
  const keyPick = (id: CardId) => (e: { key: string; preventDefault: () => void }) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onPick(id);
    }
  };
  /** A tappable group: what is drawn, plus a wide transparent stroke so a thin line is easy to tap. */
  const Tap = ({ id, part, card, children }: { id: string; part: Part; card: CardId; children: ReactNode }) => (
    <g
      className={`rp rp-${part}${dim(part)}`}
      data-testid={`part-${id}`}
      role="button"
      tabIndex={0}
      aria-label={t(`rambam.card.${card}.name`)}
      onClick={pick(card)}
      onKeyDown={keyPick(card)}
    >
      {children}
    </g>
  );
  const line = (a: readonly [number, number], b: readonly [number, number], cls = "") => (
    <>
      <line x1={sx(a[0])} y1={sy(a[1])} x2={sx(b[0])} y2={sy(b[1])} className={`ln ${cls}`} />
      <line x1={sx(a[0])} y1={sy(a[1])} x2={sx(b[0])} y2={sy(b[1])} className="hit" />
    </>
  );
  const arcEl = (c: readonly [number, number], r: number, a: Arc, cls = "") => (
    <>
      <path d={arcPath(c, r, a.from, a.sweep)} className={`ar ${cls}`} />
      <path d={arcPath(c, r, a.from, a.sweep)} className="hit" />
    </>
  );

  /* ---------- dragging the mean Sun (plan 5.5; SPEC-RAMBAM-MODEL 9.4) ---------- */
  const toConstruction = (e: ReactPointerEvent): [number, number] | null => {
    const el = svg.current;
    const ctm = el?.getScreenCTM();
    if (!el || !ctm) return null;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse());
    return [p.x, -p.y];
  };
  const down = (e: ReactPointerEvent<Element>) => {
    e.stopPropagation();
    (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false };
  };
  const move = (e: ReactPointerEvent<Element>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    if (!d.moved && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 4) return;
    d.moved = true;
    const p = toConstruction(e);
    if (!p) return;
    const deg = (Math.atan2(p[1] - C[1], p[0] - C[0]) * 180) / Math.PI;
    const n = nForMeanSun((deg + 360) % 360, view.n);
    if (n !== view.n) onDragN(n);
  };
  const up = (e: ReactPointerEvent<Element>) => {
    const d = drag.current;
    drag.current = null;
    (e.currentTarget as Element).releasePointerCapture?.(e.pointerId);
    if (d && !d.moved) onPick("sunBody");
  };

  const P = m.body;
  const govah = m.apogeePoint;
  const labels: { id: string; card: CardId; at: readonly [number, number]; from?: readonly [number, number]; text: string; value?: string; part: Part }[] = [];
  // Labels for the Sun stand on the side away from the govah, so the two never cover each other.
  const side = ((((Lm - A) % 360) + 540) % 360) - 180 >= 0 ? 1 : -1;
  if (layers.labels) {
    labels.push({ id: "earth", card: "earth", at: [0, -5], from: E, text: t("rambam.label.earth"), part: "earth" });
    if (layers.mazalot) {
      // The Sun's circle crosses the line of Taleh, so its label stands on the other side of the line from the Sun.
      const away = P[1] >= 0 ? -1 : 1;
      labels.push({ id: "taleh", card: "mazalot", at: [R_MAZALOT - 12, away * 4], from: [R_MAZALOT - 12, 0], text: t("rambam.label.taleh"), part: "taleh" });
    }
    if (layers.circles) {
      labels.push({ id: "centre", card: "centre", at: polar(C, 4, A + 90), from: C, text: t("rambam.label.centre"), part: "centre" });
      labels.push({ id: "govah", card: "govah", at: polar(govah, 5, A - side * 50), from: govah, text: t("rambam.label.govah"), value: formatApogee(view.v.apogee), part: "govah" });
    }
    labels.push({ id: "meanSun", card: "meanSun", at: polar(P, 8, Lm + side * 60), from: P, text: t("rambam.label.meanSun"), value: formatAngle(view.v.meanSun), part: "meanSun" });
    if (layers.arcs) {
      labels.push({ id: "trueSun", card: "trueSun", at: polar(E, 46, trueDir + side * 9), from: P, text: t("rambam.label.trueSun"), value: formatAngle(view.v.trueSun), part: "trueSun" });
      labels.push({ id: "course", card: "course", at: polar(C, 20, A + course.sweep / 2), text: t("rambam.label.course"), value: `${formatApogee(view.v.sunCourse)}`, part: "course" });
      labels.push({ id: "equation", card: "equation", at: polar(E, 40, Lm + side * 40), text: t("rambam.label.equation"), value: formatAngle(view.v.sunEq, { seconds: false }), part: "equation" });
    }
  }

  return (
    <div className="rambam-diagram" dir="ltr" data-testid="sun-diagram" data-n={view.n} data-enlarged={view.enlarged ? "1" : "0"}>
      <svg ref={svg} viewBox={`${-VIEW} ${-VIEW} ${2 * VIEW} ${2 * VIEW}`} role="img" aria-label={t("rambam.units.name.d")}>
        {layers.mazalot && (
          <Tap id="mazalot" part="mazalot" card="mazalot">
            <circle cx={0} cy={0} r={R_MAZALOT} className="ln mazalot" />
            <circle cx={0} cy={0} r={R_MAZALOT} className="hit" />
            {Array.from({ length: 12 }, (_, i) => {
              const a = polar(E, R_MAZALOT, 30 * i);
              const b = polar(E, R_MAZALOT + 4, 30 * i);
              return <line key={i} x1={sx(a[0])} y1={sy(a[1])} x2={sx(b[0])} y2={sy(b[1])} className="ln tick" />;
            })}
          </Tap>
        )}
        {layers.mazalot && (
          <Tap id="taleh" part="taleh" card="mazalot">
            {line(E, [R_MAZALOT, 0], "taleh")}
          </Tap>
        )}
        {layers.arcs && (
          <>
            <Tap id="apogee-ray" part="govah" card="govah">
              {line(E, polar(E, R_MAZALOT, A), "apogee")}
            </Tap>
            <Tap id="apogee-arc" part="apogeeArc" card="govah">
              {arcEl(E, 18, apogee, "apogee")}
            </Tap>
            <Tap id="mean-arc" part="meanArc" card="meanSun">
              {arcEl(C, 30, mean, "mean")}
            </Tap>
            <Tap id="mean-ray" part="meanSun" card="meanSun">
              {line(E, polar(E, R_MAZALOT, Lm), "mean")}
            </Tap>
            <Tap id="true-ray" part="trueSun" card="trueSun">
              {line(E, polar(E, R_MAZALOT, trueDir), "true")}
            </Tap>
            <Tap id="course" part="course" card="course">
              {arcEl(C, 14, course, "course")}
            </Tap>
            <Tap id="equation" part="equation" card="equation">
              {arcEl(E, 76, equation, "equation")}
            </Tap>
          </>
        )}
        {layers.circles && (
          <>
            <Tap id="eccentric" part="eccentric" card="eccentric">
              <circle cx={sx(C[0])} cy={sy(C[1])} r={60} className="ln eccentric" />
              <circle cx={sx(C[0])} cy={sy(C[1])} r={60} className="hit" />
            </Tap>
            <Tap id="radius" part="meanSun" card="meanSun">
              {line(C, P, "radius")}
            </Tap>
            <Tap id="govah" part="govah" card="govah">
              <circle cx={sx(govah[0])} cy={sy(govah[1])} r={2} className="pt govah" />
              <circle cx={sx(govah[0])} cy={sy(govah[1])} r={5} className="hit-fill" />
            </Tap>
          </>
        )}
        <Tap id="earth" part="earth" card="earth">
          <circle cx={0} cy={0} r={3} className="pt earth" />
          <circle cx={0} cy={0} r={5} className="hit-fill" />
        </Tap>
        {layers.circles && (
          // Drawn after the Earth, whose tap area would otherwise cover it: the centre is only 2 parts away.
          <Tap id="centre" part="centre" card="centre">
            <circle cx={sx(C[0])} cy={sy(C[1])} r={1.4} className="pt centre" />
            <circle cx={sx(C[0])} cy={sy(C[1])} r={2.6} className="hit-fill" />
          </Tap>
        )}
        {layers.circles && (
          <g
            className={`rp rp-sunBody sun-handle${dim("sunBody")}`}
            data-testid="part-sun"
            role="button"
            tabIndex={0}
            aria-label={t("rambam.card.sunBody.name")}
            onPointerDown={down}
            onPointerMove={move}
            onPointerUp={up}
            onPointerCancel={() => (drag.current = null)}
            onKeyDown={keyPick("sunBody")}
          >
            <circle cx={sx(P[0])} cy={sy(P[1])} r={3.4} className="pt sun" />
            <circle cx={sx(P[0])} cy={sy(P[1])} r={8} className="hit-fill" />
          </g>
        )}
      </svg>
      {layers.mazalot &&
        layers.labels &&
        Array.from({ length: 12 }, (_, i) => (
          <span key={i} className="rambam-sign" style={pct(polar(E, R_SIGN, 30 * i + 15))} dir="auto">
            {t(`rambam.mazal.${i}`)}
          </span>
        ))}
      {labels.map((l) => (
        <button
          key={l.id}
          type="button"
          className={`rambam-label rl-${l.id}${dim(l.part)}`}
          data-testid={`label-${l.id}`}
          style={labelStyle(l.at, l.from)}
          onClick={() => onPick(l.card)}
        >
          <span dir="auto">{l.text}</span>
          {l.value && (
            <bdi dir="ltr" className="rl-value">
              {l.value}
            </bdi>
          )}
        </button>
      ))}
      {layers.circles && (
        // The Sun's grip lies over the labels, so a press on the Sun always reaches the Sun (R2 audit B1). The SVG
        // group above keeps the role and the keyboard; this one only takes the pointer.
        <div
          className="sun-grip"
          data-testid="sun-grip"
          aria-hidden="true"
          style={pct(P)}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={() => (drag.current = null)}
        />
      )}
    </div>
  );
}
