/**
 * Diagram 2, the Moon's spheres (RAMBAM-SECTION-PLAN 5.1; SPEC-RAMBAM-MODEL 4): the Earth at the centre of the
 * circle of the mazalot, the direction of the mean Sun, the large circle that carries the small one round the world
 * (14:1), the small circle and the Moon on it, the correct course as an angle at the small circle's centre and the
 * equation as the angle at the Earth (15:4). The elongation and its double (15:1) are angles at the Earth.
 *
 * On an evening the Rambam carries through to the true Moon (status OK) the drawing is the table construction:
 * every arc that carries a figure turns by exactly the calendar's figure. On any other evening he computes no true
 * Moon, so the Moon is placed by the full construction, a Model. The full construction can also be shown as a layer
 * (off by default): it is the Almagest's, not the Rambam's text. Labels follow SunDiagram's pattern.
 */
import { useRef, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import type { Arc, Vec2 } from "@khu/rambam-model";
import { DEG } from "@khu/calendar";
import { formatAngle } from "../calculator/format.ts";
import type { AnyCardId } from "./cards.ts";
import { nForMeanMoon, type MoonLayers, type MoonView } from "./logic.ts";
import { arcPath, labelStyle } from "./SunDiagram.tsx";
import type { Part } from "./units.ts";

const R_MAZALOT = 84;
const R_SIGN = 93;
const VIEW = 100;

const rad = (d: number) => (d * Math.PI) / 180;
const sx = (x: number) => x;
const sy = (y: number) => -y;
const polar = (c: Vec2, r: number, deg: number): [number, number] => [c[0] + r * Math.cos(rad(deg)), c[1] + r * Math.sin(rad(deg))];
const pct = (p: Vec2) => ({ left: `${((p[0] + VIEW) / (2 * VIEW)) * 100}%`, top: `${((VIEW - p[1]) / (2 * VIEW)) * 100}%` });
const angOf = (p: Vec2) => (Math.atan2(p[1], p[0]) * 180) / Math.PI;
const arcsec = (deg: number) => Math.round(deg * 3600);

type Props = {
  view: MoonView;
  layers: MoonLayers;
  light: ReadonlySet<Part> | null;
  onPick: (id: AnyCardId) => void;
  onDragN: (n: number) => void;
};

type Label = { id: string; card: AnyCardId; at: Vec2; from?: Vec2; text: string; value?: string; part: Part };

export function MoonDiagram({ view, layers, light, onPick, onDragN }: Props) {
  const { t } = useTranslation();
  const svg = useRef<SVGSVGElement>(null);
  const drag = useRef<{ id: number; x: number; y: number; moved: boolean } | null>(null);
  const v = view.v;
  const E: Vec2 = [0, 0];
  const table = view.table;
  const full = view.full;
  const showFull = !view.ok || layers.full;
  const Sm = v.meanSun / DEG;
  const Mm = v.meanMoon / DEG;
  const elongDeg = v.elong / DEG;
  const dblDeg = v.dblElong === undefined ? null : v.dblElong / DEG;
  const dim = (p: Part) => (light && light.size > 0 && !light.has(p) ? " dim" : "");

  // The Moon as drawn: on the table construction when he computes it, else on the full construction.
  const body: Vec2 = table ? table.body : full.body;
  const K: Vec2 = table ? table.epicycleCentre : full.epicycleCentre;
  const r = table ? table.epicycleRadius : full.epicycleRadius;
  const tarc = (id: string): Arc | null => table?.arcs.find((a) => a.id === id) ?? null;
  const lam = table ? (tarc("moon.true")!.from + tarc("moon.true")!.sweep) : full.longitude;
  const eqArc = tarc("moon.equation") ?? full.arcs.find((a) => a.id === "moonFull.equation")!;
  // The equation is subtracted (the true Moon behind the mean) or added; labels stand on the side away from it.
  const s = Math.sign(((lam - Mm + 540) % 360) - 180) || 1;

  const pick = (id: AnyCardId) => (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    onPick(id);
  };
  const keyPick = (id: AnyCardId) => (e: { key: string; preventDefault: () => void }) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onPick(id);
    }
  };
  const Tap = ({ id, part, card, children }: { id: string; part: Part; card: AnyCardId; children: ReactNode }) => (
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
  const line = (a: Vec2, b: Vec2, cls = "") => (
    <>
      <line x1={sx(a[0])} y1={sy(a[1])} x2={sx(b[0])} y2={sy(b[1])} className={`ln ${cls}`} />
      <line x1={sx(a[0])} y1={sy(a[1])} x2={sx(b[0])} y2={sy(b[1])} className="hit" />
    </>
  );
  const arcD = (c: Vec2, radius: number, from: number, sweep: number, cls = "") => (
    <>
      <path d={arcPath(c, radius, from, sweep)} className={`ar ${cls}`} />
      <path d={arcPath(c, radius, from, sweep)} className="hit" />
    </>
  );
  const circle = (c: Vec2, radius: number, cls: string) => (
    <>
      <circle cx={sx(c[0])} cy={sy(c[1])} r={radius} className={`ln ${cls}`} />
      <circle cx={sx(c[0])} cy={sy(c[1])} r={radius} className="hit" />
    </>
  );

  /* ---------- dragging the Moon round the Earth (plan 5.5; SPEC-RAMBAM-MODEL 9.4) ---------- */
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
    const n = nForMeanMoon((angOf(p) + 360) % 360, view.n);
    if (n !== view.n) onDragN(n);
  };
  const up = (e: ReactPointerEvent<Element>) => {
    const d = drag.current;
    drag.current = null;
    (e.currentTarget as Element).releasePointerCapture?.(e.pointerId);
    if (d && !d.moved) onPick("moonBody");
  };

  /* ---------- labels ---------- */
  const labels: Label[] = [];
  if (layers.labels) {
    labels.push({ id: "earth", card: "earth", at: [0, -5], from: E, text: t("rambam.label.earth"), part: "earth" });
    if (layers.mazalot) {
      const away = body[1] >= 0 ? -1 : 1;
      labels.push({ id: "taleh", card: "mazalot", at: [R_MAZALOT - 12, away * 4], from: [R_MAZALOT - 12, 0], text: t("rambam.label.taleh"), part: "taleh" });
    }
    if (layers.arcs) {
      // The Sun is always behind the Moon (cw) on these evenings, so its labels stand on its far side, away from the Moon.
      labels.push({ id: "meanSunDir", card: "meanSunDir", at: polar(E, 66, Sm - 8), from: polar(E, 66, Sm), text: t("rambam.label.meanSunDir"), value: formatAngle(v.meanSun), part: "meanSunDir" });
      if (dblDeg !== null) {
        labels.push({ id: "dblElong", card: "dblElong", at: polar(E, 30, Mm - dblDeg - 11), from: E, text: t("rambam.label.dblElong"), value: formatAngle(v.dblElong!), part: "dblElong" });
      }
      labels.push({ id: "elong", card: "elong", at: polar(E, 10, Sm - 70), from: E, text: t("rambam.label.elong"), value: formatAngle(v.elong), part: "elong" });
      labels.push({
        id: "moonEquation",
        card: "moonEquation",
        at: polar(E, 40, Mm - s * 14),
        from: polar(E, 40, Mm),
        text: t("rambam.label.equation"),
        value: view.ok ? formatAngle(Math.abs(v.moonEq!), { seconds: false }) : formatAngle(arcsec(Math.abs(full.equation)), { seconds: false }),
        part: "moonEquation",
      });
    }
    labels.push({ id: "meanMoon", card: "meanMoon", at: polar(E, 76, Mm - s * 3), from: polar(E, 76, Mm), text: t("rambam.label.meanMoon"), value: formatAngle(v.meanMoon), part: "meanMoon" });
    labels.push({
      id: view.ok ? "trueMoon" : "moonModel",
      card: view.ok ? "trueMoon" : "moonBody",
      at: polar(E, 36, lam + s * 6),
      from: polar(E, 36, lam),
      text: t(view.ok ? "rambam.label.trueMoon" : "rambam.label.moonModel"),
      value: view.ok ? formatAngle(v.trueMoon!) : formatAngle(arcsec(full.longitude)),
      part: "trueMoon",
    });
    if (layers.circles) {
      if (table) labels.push({ id: "carrier", card: "carrier", at: polar(E, table.carrierRadius + 1, Mm + 200), from: E, text: t("rambam.label.carrier"), part: "carrier" });
      labels.push({ id: "epicycle", card: "epicycle", at: polar(K, r + 1.5, Mm - s * 70), from: K, text: t("rambam.label.epicycle"), part: "epicycle" });
      if (view.ok && layers.arcs) {
        const cc = tarc("moon.correctCourse")!;
        labels.push({
          id: "correctCourse",
          card: "correctCourse",
          at: polar(K, r + 4, cc.from + cc.sweep / 2),
          from: K,
          text: t("rambam.label.correctCourse"),
          value: `${v.correctCourseDeg}°`,
          part: "correctCourse",
        });
      }
    }
    if (showFull) {
      labels.push({
        id: "fullDeferent",
        card: "fullDeferent",
        at: polar(full.deferentCentre, 50, angOf(full.deferentFarPoint) + 210),
        from: full.deferentCentre,
        text: t("rambam.label.fullDeferent"),
        part: "carrier",
      });
      labels.push({ id: "fullFarSide", card: "fullFarSide", at: polar(full.farSidePoint, 3, angOf(full.farSidePoint)), from: full.farSidePoint, text: t("rambam.label.fullFarSide"), part: "carrier" });
    }
  }

  const fullBody = full.body;
  const fullK = full.epicycleCentre;

  return (
    <div
      className="rambam-diagram"
      dir="ltr"
      data-testid="moon-diagram"
      data-n={view.n}
      data-ok={view.ok ? "1" : "0"}
      data-enlarged={view.enlarged ? "1" : "0"}
    >
      <svg ref={svg} viewBox={`${-VIEW} ${-VIEW} ${2 * VIEW} ${2 * VIEW}`} role="img" aria-label={t("rambam.units.name.e")}>
        {layers.mazalot && (
          <Tap id="mazalot" part="mazalot" card="mazalot">
            {circle(E, R_MAZALOT, "mazalot")}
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
            <Tap id="meanSunDir" part="meanSunDir" card="meanSunDir">
              {line(E, polar(E, R_MAZALOT, Sm), "sundir")}
            </Tap>
            <Tap id="elong" part="elong" card="elong">
              {arcD(E, 14, Sm, elongDeg, "elong")}
            </Tap>
            {dblDeg !== null && (
              <Tap id="dblElong" part="dblElong" card="dblElong">
                {arcD(E, 24, Mm - dblDeg, dblDeg, "dbl")}
              </Tap>
            )}
            <Tap id="moonEquation" part="moonEquation" card="moonEquation">
              {arcD(E, 40, eqArc.from, eqArc.sweep, "equation")}
            </Tap>
            <Tap id="trueMoon" part="trueMoon" card={view.ok ? "trueMoon" : "moonBody"}>
              {line(E, polar(E, R_MAZALOT, lam), view.ok ? "true" : "true model")}
            </Tap>
          </>
        )}
        <Tap id="meanMoon" part="meanMoon" card="meanMoon">
          {line(E, polar(E, R_MAZALOT, Mm), "mean")}
        </Tap>
        {showFull && (
          <g className={`rp-full${view.ok ? " ghost" : ""}`}>
            <Tap id="fullDeferent" part="carrier" card="fullDeferent">
              {circle(full.deferentCentre, Math.hypot(full.deferentFarPoint[0] - full.deferentCentre[0], full.deferentFarPoint[1] - full.deferentCentre[1]), "full")}
            </Tap>
            <Tap id="fullFarSide" part="carrier" card="fullFarSide">
              {line(full.farSidePoint, full.meanFarPoint, "full thin")}
              <circle cx={sx(full.farSidePoint[0])} cy={sy(full.farSidePoint[1])} r={1.2} className="pt full" />
              <circle cx={sx(full.deferentCentre[0])} cy={sy(full.deferentCentre[1])} r={1.2} className="pt full" />
              <circle cx={sx(full.farSidePoint[0])} cy={sy(full.farSidePoint[1])} r={3} className="hit-fill" />
            </Tap>
            {view.ok && (
              <Tap id="fullEpicycle" part="epicycle" card="fullDeferent">
                {circle(fullK, full.epicycleRadius, "full")}
                <circle cx={sx(fullBody[0])} cy={sy(fullBody[1])} r={1.6} className="pt full" />
              </Tap>
            )}
          </g>
        )}
        {layers.circles && (
          <>
            {table && (
              <Tap id="carrier" part="carrier" card="carrier">
                {circle(E, table.carrierRadius, "carrier")}
              </Tap>
            )}
            <Tap id="epicycle" part="epicycle" card="epicycle">
              {circle(K, r, "epicycle")}
              {line(K, table ? table.farPoint : full.meanFarPoint, "radius")}
            </Tap>
            {layers.arcs && table && (
              <>
                <Tap id="correctCourse" part="correctCourse" card="correctCourse">
                  {arcD(K, r * 0.62, tarc("moon.correctCourse")!.from, tarc("moon.correctCourse")!.sweep, "course")}
                </Tap>
                <Tap id="courseAdd" part="courseAdd" card="courseAdd">
                  {arcD(K, r * 0.85, tarc("moon.courseAdd")!.from, tarc("moon.courseAdd")!.sweep, "add")}
                </Tap>
              </>
            )}
            <Tap id="moonRadius" part="moonBody" card="moonBody">
              {line(K, body, "radius")}
            </Tap>
          </>
        )}
        <Tap id="earth" part="earth" card="earth">
          <circle cx={0} cy={0} r={3} className="pt earth" />
          <circle cx={0} cy={0} r={5} className="hit-fill" />
        </Tap>
        <g
          className={`rp rp-moonBody moon-handle${dim("moonBody")}`}
          data-testid="part-moon"
          role="button"
          tabIndex={0}
          aria-label={t("rambam.card.moonBody.name")}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={() => (drag.current = null)}
          onKeyDown={keyPick("moonBody")}
        >
          <circle cx={sx(body[0])} cy={sy(body[1])} r={2.4} className={`pt moon${view.ok ? "" : " model"}`} />
          <circle cx={sx(body[0])} cy={sy(body[1])} r={7} className="hit-fill" />
        </g>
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
      {/* The Moon's grip lies over the labels, so a press on the Moon always reaches it (as for the Sun, R2 audit B1). */}
      <div
        className="sun-grip moon-grip"
        data-testid="moon-grip"
        aria-hidden="true"
        style={pct(body)}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={() => (drag.current = null)}
      />
      {!view.ok && (
        <p className="rambam-diagram-note" data-testid="moon-outside">
          {t(v.status === "MOON_BEHIND_SUN" ? "rambam.moon.behind" : "rambam.moon.tooFar")}
        </p>
      )}
    </div>
  );
}
