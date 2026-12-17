/**
 * Diagram 4, will it be seen (RAMBAM-SECTION-PLAN 5.1; chapter 17). Two drawings.
 *
 * The western horizon at Jerusalem, as a sketch: the horizon, the Sun below it, the Sun's road rising from it, and
 * the Moon placed by the Rambam's figures: its true place at the first longitude and first latitude, and, step by
 * step, its place as seen (second longitude and latitude), then the third and fourth longitudes and the arc of
 * vision as marks along the road. The slope of the road, the Sun's depth and where the Sun stands are the app's
 * choice (an Illustration), and so is setting out the third and fourth longitudes and the arc, which are numbers in
 * the Rambam, as marks along the road (R4 audit S4). Within one evening every distance along and across the road is
 * his figure at one scale; the scale is as large as the evening's figures allow (R4 audit S5). Each mark's label
 * stands beside the road in the marks' order, with a leader to its mark.
 *
 * The limits chart: arc of vision against first longitude, with the region "will be seen" shaded from the quick
 * rules (17:3–4) and the limits (17:15–21), and tonight's point on it. Its region is the calendar's rule exactly
 * (logic.ts `verdictAt`, held against the calendar by unitF.test.ts).
 */
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { DEG } from "@khu/calendar";
import { formatAngle } from "../calculator/format.ts";
import type { AnyCardId } from "./cards.ts";
import { CHART, limitsRegions, nForLong1, quickRuleOf, ARC_RULE, type VisLayers, type VisView } from "./logic.ts";
import { labelStyle } from "./SunDiagram.tsx";
import { useLabelsApart } from "./MoonDiagram.tsx";
import type { Part } from "./units.ts";

type Vec2 = readonly [number, number];
const VIEW = 100;
/** The sketch's choices (an Illustration): the Sun's depth, the horizon, the road's slope by the Moon's half. */
const SUN_Y = -56;
const HORIZON_Y = -44;
/** Where the points of an evening may stand, in drawing units; the scale is the largest that keeps them inside. */
const FRAME = { xMin: -90, xMax: 90, yMin: -93, yMax: 86 } as const;
const K_MIN = 1.5;
const K_MAX = 20;
/** The marks' labels: their distance beside the road and their spacing, in drawing units. */
const CALLOUT_GAP = 12;
const CALLOUT_STEP = 15;
/** The widest label, in drawing units, kept inside the drawing. */
const LABEL_W = 38;
const STEP_TICK = 4;
/** How much longer each earlier mark is drawn than a later one on the same spot. */
const STAGGER = 3;
/** The first longitude's line starts at the Sun's edge, so that a tap on the Sun reaches the Sun. */
const SUN_CLEAR = 4;
/** The share of the land's latitude is drawn this far beside the road, beyond the arc's mark. */
const GEO_OFF = 5.5;
const rad = (d: number) => (d * Math.PI) / 180;
const sy = (y: number) => -y;

type Props = {
  view: VisView;
  layers: VisLayers;
  light: ReadonlySet<Part> | null;
  onPick: (id: AnyCardId) => void;
  onDragN: (n: number) => void;
};

type Label = { id: string; card: AnyCardId; at: Vec2; from?: Vec2; text: string; value?: string; note?: string; part: Part };
type Callout = { id: string; card: AnyCardId; part: Part; lon: number; target: Vec2; text: string; value: string; x: number; y: number };

const mins = (a: number) => `${a < 0 ? "−" : ""}${formatAngle(Math.abs(a), { seconds: false })}`;

/**
 * The marks' labels in a column beside the road, kept in the marks' order from top to bottom and `CALLOUT_STEP`
 * apart, as near their marks as that allows and inside the drawing.
 */
function layOutCallouts(cs: Callout[], roadX: (y: number) => number, side: 1 | -1, gap = CALLOUT_GAP): Callout[] {
  const out = [...cs].sort((a, b) => b.target[1] - a.target[1]);
  if (out.length === 0) return out;
  const top = VIEW - 8;
  const bottom = -VIEW + 8;
  const ys = out.map((c) => c.target[1]);
  for (let i = 1; i < ys.length; i++) ys[i] = Math.min(ys[i]!, ys[i - 1]! - CALLOUT_STEP);
  // Centre the column on its marks, then keep it inside the drawing.
  const shift = out.reduce((s, c, i) => s + (c.target[1] - ys[i]!), 0) / out.length;
  for (let i = 0; i < ys.length; i++) ys[i] = ys[i]! + shift;
  if (ys[0]! > top) for (let i = 0; i < ys.length; i++) ys[i] = ys[i]! - (ys[0]! - top);
  const last = ys.length - 1;
  if (ys[last]! < bottom) for (let i = 0; i < ys.length; i++) ys[i] = ys[i]! + (bottom - ys[last]!);
  return out.map((c, i) => {
    const y = ys[i]!;
    const raw = roadX(y) + side * gap;
    // Past the road's ends there is nothing to cover, so a label may be drawn in to stay inside the drawing.
    const x = side > 0 ? Math.min(raw, VIEW - 2 - LABEL_W) : Math.max(raw, -VIEW + 2 + LABEL_W);
    return { ...c, x, y };
  });
}

export function VisibilityDiagram({ view, layers, light, onPick, onDragN }: Props) {
  const { t } = useTranslation();
  const host = useRef<HTMLDivElement>(null);
  const chartHost = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  // Drawing units per screen pixel, so the Moon's drag area can be held to 24 px across on a phone (R4 re-check N4).
  const [unitsPerPx, setUnitsPerPx] = useState(0);
  useEffect(() => {
    const el = svg.current;
    if (!el) return;
    const measure = () => {
      const w = el.getBoundingClientRect().width;
      setUnitsPerPx(w > 0 ? (2 * VIEW) / w : 0);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  // The points and marks stay uncovered: the other labels keep clear of them and of the marks' labels (R4 audit S5).
  useLabelsApart(host, ".vis-none", ".rambam-callout, .pt, .tick-mark");
  useLabelsApart(chartHost, ".chart-grip");
  const drag = useRef<{ id: number; x: number; y: number; moved: boolean } | null>(null);
  const v = view.v;
  const north = view.north ?? true;
  const deg = (x: number | undefined) => (x ?? 0) / DEG;
  const long1 = deg(v.long1);
  const lat1 = deg(v.lat1);
  const long2 = deg(v.long2);
  const lat2 = deg(v.lat2);
  const long3 = deg(v.long3);
  const long4 = deg(v.long4);
  const arc = deg(v.arc);

  // The marks' labels stand on the far side of the road from the Moon (`side`, along the road's north), and the Sun
  // stands so that they have room: to the left when they go right, to the right when they go left.
  const side: 1 | -1 = lat1 >= 0 ? -1 : 1;
  const a = north ? 118 : 135;
  const u: Vec2 = [Math.cos(rad(a)), Math.sin(rad(a))];
  // North of the road is to its right, seen facing west.
  const nrm: Vec2 = [Math.sin(rad(a)), -Math.cos(rad(a))];
  const SUN: Vec2 = [side > 0 ? 10 : 62, SUN_Y];
  // The evening's points, as (longitude, latitude) in degrees: the scale is the largest that keeps them all inside
  // the frame, with two degrees of road beyond the farthest mark (R4 audit S5).
  const lons = view.ok ? [long1, long2, long3, long4, arc] : [30];
  const lonMax = Math.max(6, ...lons) + 2;
  const lonMin = Math.min(-2, ...lons) - 1;
  const pts: [number, number][] = view.ok ? [[lonMax, 0], [lonMin, 0], [long1, lat1], [long2, lat2], ...lons.map((l): [number, number] => [l, 0])] : [[lonMax, 0], [lonMin, 0]];
  // The two Moons can stand close; each one's tap area stops short of the other's centre (R4 audit S5).
  const moonHitAt = (k: number) => Math.max(1.2, Math.min(3, 0.9 * k * Math.hypot(long1 - long2, lat1 - lat2)));
  // Marks that fall on one spot are drawn at staggered lengths, the later ones shorter, so that each keeps an end
  // a tap can reach (R4 audit S5). Lengths are in drawing units on the labels' side; the first longitude's mark
  // also reaches 2.5 units to the Moon's side. A Moon on the labels' side, with its latitude line, counts as a mark
  // drawn over them.
  type Reach = Record<"long1" | "long2" | "long3" | "long4", number>;
  const staggered = (k: number): Reach => {
    const reach: Reach = { long1: 2.5, long2: STEP_TICK, long3: STEP_TICK, long4: STEP_TICK };
    const marks: { at: number; len: number }[] = [];
    if (view.ok)
      for (const [lon, lat, on] of [[long1, lat1, true], [long2, lat2, layers.steps]] as const)
        if (on && Math.sign(lat) === side) marks.push({ at: lon * k, len: Math.abs(lat) * k + moonHitAt(k) });
    const order = layers.steps ? (["long4", "long3", "long2", "long1"] as const) : (["long1"] as const);
    const at = { long1: long1 * k, long2: long2 * k, long3: long3 * k, long4: long4 * k };
    for (const id of order) {
      let len = reach[id];
      for (const o of marks) if (Math.abs(o.at - at[id]) < 2.4 && o.len + STAGGER > len) len = o.len + STAGGER;
      reach[id] = len;
      marks.push({ at: at[id], len });
    }
    return reach;
  };
  // How far the marks' labels stand from the road, measured across: farther when staggered marks reach farther.
  const gapFor = (r: Reach) => CALLOUT_GAP + Math.max(0, Math.max(...Object.values(r)) - STEP_TICK) / Math.abs(nrm[0] || 1);
  // The marks on the road also leave room on the labels' side for their column (R4 audit S5).
  const fit = (gap: number) => {
    let k = K_MAX;
    for (const [lo, la] of pts) {
      const dx = lo * u[0] + la * nrm[0];
      const dy = lo * u[1] + la * nrm[1];
      if (dx > 1e-9) k = Math.min(k, (FRAME.xMax - SUN[0]) / dx);
      if (dx < -1e-9) k = Math.min(k, (SUN[0] - FRAME.xMin) / -dx);
      if (dy > 1e-9) k = Math.min(k, (FRAME.yMax - SUN[1]) / dy);
      if (dy < -1e-9) k = Math.min(k, (SUN[1] - FRAME.yMin) / -dy);
    }
    const room = VIEW - 2 - LABEL_W - gap;
    if (view.ok)
      for (const lo of lons) {
        const dx = lo * u[0];
        if (side < 0 && dx < -1e-9) k = Math.min(k, (SUN[0] + room) / -dx);
        if (side > 0 && dx > 1e-9) k = Math.min(k, (room - SUN[0]) / dx);
      }
    return Math.max(K_MIN, k);
  };
  const K = fit(gapFor(staggered(fit(CALLOUT_GAP))));
  const reach = staggered(K);
  // The arc's mark goes to the Moon's side. A latitude line there, drawn over it, can lie along it when the arc falls
  // at the same place as a longitude; the mark then reaches past that line and its Moon, so its end stays reachable
  // (R4 re-check N2, day 59).
  const arcReach = (() => {
    let len = STEP_TICK;
    if (view.ok)
      for (const [lon, lat, on] of [[long1, lat1, true], [long2, lat2, layers.steps]] as const)
        if (on && Math.sign(lat) === -side && Math.abs(lon - arc) * K < 2.4) len = Math.max(len, Math.abs(lat) * K + moonHitAt(K) + STAGGER);
    return len;
  })();
  const lonEnd = lonMax;
  const clampLon = (x: number) => Math.max(lonMin, Math.min(lonEnd, x));
  const P = (lon: number, lat = 0): Vec2 => [SUN[0] + K * clampLon(lon) * u[0] + K * lat * nrm[0], SUN[1] + K * clampLon(lon) * u[1] + K * lat * nrm[1]];
  const out = (p: Vec2, d: number): Vec2 => [p[0] + side * d * nrm[0], p[1] + side * d * nrm[1]];
  const roadX = (y: number) => SUN[0] + ((y - SUN[1]) * u[0]) / u[1];
  const dim = (p: Part) => (light && light.size > 0 && !light.has(p) ? " dim" : "");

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
    <g className={`rp rp-${part}${dim(part)}`} data-testid={`part-${id}`} role="button" tabIndex={0} aria-label={t(`rambam.card.${card}.name`)} onClick={pick(card)} onKeyDown={keyPick(card)}>
      {children}
    </g>
  );
  const seg = (p: Vec2, q: Vec2, cls: string) => (
    <>
      <line x1={p[0]} y1={sy(p[1])} x2={q[0]} y2={sy(q[1])} className={`ln ${cls}`} />
      <line x1={p[0]} y1={sy(p[1])} x2={q[0]} y2={sy(q[1])} className="hit" />
    </>
  );
  /** A latitude line from the road to a Moon: drawn whole, but its tap area stops short of the Moon's centre, so that
   *  a tap on the Moon reaches the Moon (R4 audit S5). */
  const latSeg = (p: Vec2, q: Vec2, cls: string) => {
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const f = len > 0 ? Math.min(0.5, (0.8 * moonHit) / len) : 0.5;
    const e: Vec2 = [q[0] + (p[0] - q[0]) * f, q[1] + (p[1] - q[1]) * f];
    return (
      <>
        <line x1={p[0]} y1={sy(p[1])} x2={q[0]} y2={sy(q[1])} className={`ln ${cls}`} />
        <line x1={p[0]} y1={sy(p[1])} x2={e[0]} y2={sy(e[1])} className="hit" />
      </>
    );
  };
  /** A mark across the road at `lon`, from `d0` to `d1` drawing units on the labels' side (negative: the Moon's side). */
  const tick = (lon: number, d0: number, d1: number, cls: string) => {
    const c = P(lon);
    return seg(out(c, d0), out(c, d1), `tick-mark ${cls}`);
  };

  /* ---------- dragging the Moon along the road (plan 5.5) ---------- */
  const toDrawing = (e: ReactPointerEvent): Vec2 | null => {
    const ctm = svg.current?.getScreenCTM();
    if (!ctm) return null;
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
    if (!d || d.id !== e.pointerId || !view.ok) return;
    if (!d.moved && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 4) return;
    d.moved = true;
    const p = toDrawing(e);
    if (!p) return;
    const lon = ((p[0] - SUN[0]) * u[0] + (p[1] - SUN[1]) * u[1]) / K;
    const n = nForLong1(lon, view.n);
    if (n !== view.n) onDragN(n);
  };
  const up = (e: ReactPointerEvent<Element>) => {
    const d = drag.current;
    drag.current = null;
    (e.currentTarget as Element).releasePointerCapture?.(e.pointerId);
    if (d && !d.moved) onPick("long1");
  };

  const moonTrue = P(long1, lat1);
  const moonSeen = P(long2, lat2);
  const moonHit = moonHitAt(K);
  // The Moons' labels stand beyond them, on the far side from the marks' labels.
  const beyond = (p: Vec2): Vec2 => out(p, -8);

  const labels: Label[] = [];
  let callouts: Callout[] = [];
  if (layers.labels) {
    labels.push({ id: "horizon", card: "horizon", at: [side > 0 ? 70 : -70, HORIZON_Y + 3], from: [side > 0 ? 70 : -70, HORIZON_Y], text: t("rambam.label.horizon"), part: "horizon" });
    labels.push({ id: "visSun", card: "visSun", at: [SUN[0], SUN[1] - 7], from: SUN, text: t("rambam.label.visSun"), value: formatAngle(v.trueSunMin, { seconds: false }), part: "visSun" });
    const roadEnd = P(lonEnd);
    labels.push({ id: "road", card: "horizon", at: out(roadEnd, -5), from: roadEnd, text: t("rambam.label.road"), part: "horizon" });
    if (view.ok) {
      const tl = beyond(moonTrue);
      labels.push({ id: "moonTrue", card: "lat1", at: tl, from: moonTrue, text: t("rambam.label.moonTrue"), value: mins(Math.abs(v.lat1!)), note: t(`rambam.label.${v.lat1! < 0 ? "south" : v.lat1! > 0 ? "north" : "none"}`), part: "moonTrue" });
      const mk = (id: string, card: AnyCardId, part: Part, lon: number, reachOut: number, value: number): Callout => ({
        id,
        card,
        part,
        lon,
        target: out(P(lon), reachOut),
        text: t(`rambam.label.${id}`),
        value: mins(value),
        x: 0,
        y: 0,
      });
      const cs: Callout[] = [mk("long1", "long1", "long1", long1, reach.long1, v.long1!)];
      if (layers.steps) {
        const sl = beyond(moonSeen);
        labels.push({ id: "moonSeen", card: "lat2", at: sl, from: moonSeen, text: t("rambam.label.moonSeen"), value: mins(Math.abs(v.lat2!)), note: t(`rambam.label.${v.lat2! < 0 ? "south" : v.lat2! > 0 ? "north" : "none"}`), part: "moonSeen" });
        cs.push(mk("long2", "parallax", "long2", long2, reach.long2, v.long2!), mk("long3", "long3", "long3", long3, reach.long3, v.long3!), mk("long4", "long4", "long4", long4, reach.long4, v.long4!));
      }
      cs.push(mk("arc", "arc", "arc", arc, 0, v.arc!));
      // Staggered marks reach farther from the road; the column stands back by as much (R4 audit S5).
      callouts = layOutCallouts(cs, roadX, side, gapFor(reach));
    }
  }

  /* ---------- the limits chart ---------- */
  const spanX = CHART.xMax - CHART.xMin;
  const spanY = CHART.yMax - CHART.yMin;
  const X = (l: number) => 12 + ((Math.max(CHART.xMin, Math.min(CHART.xMax, l)) - CHART.xMin) / spanX) * 84;
  const Y = (y: number) => 66 - ((Math.max(CHART.yMin, Math.min(CHART.yMax, y)) - CHART.yMin) / spanY) * 60;
  const q = quickRuleOf(north);
  const regions = limitsRegions(north);
  const offChart = view.ok && (long1 > CHART.xMax || long1 < CHART.xMin || arc > CHART.yMax || arc < CHART.yMin);
  const cpct = (x: number, y: number) => ({ left: `${x}%`, top: `${(y / 75) * 100}%` });
  const ticksX = Array.from({ length: Math.floor(spanX / 5) + 1 }, (_, i) => CHART.xMin + 5 * i);
  const ticksY = Array.from({ length: Math.floor(spanY / 5) + 1 }, (_, i) => CHART.yMin + 5 * i);
  const chartLabels: { id: string; card: AnyCardId; x: number; y: number; text: string; value?: string; part: Part; align?: string }[] = [];
  if (layers.labels) {
    chartLabels.push({ id: "chartX", card: "long1", x: 54, y: 73, text: t("rambam.label.chartX"), part: "long1" });
    chartLabels.push({ id: "chartY", card: "arc", x: 13, y: 1.5, text: t("rambam.label.chartY"), part: "arc", align: "start" });
    if (layers.region) {
      chartLabels.push({ id: "seen", card: "limits", x: X((q.hi + CHART.xMax) / 2), y: Y(27), text: t("rambam.label.seen"), part: "limits" });
      chartLabels.push({ id: "notSeen", card: "limits", x: X((CHART.xMin + q.lo) / 2), y: Y(22), text: t("rambam.label.notSeen"), part: "limits" });
    }
    if (view.ok) chartLabels.push({ id: "tonight", card: "verdict", x: X(long1), y: Y(arc) + (arc > 20 ? 6 : -6), text: t("rambam.label.tonight"), value: `${mins(v.long1!)}, ${mins(v.arc!)}`, part: "tonight" });
  }

  return (
    <>
      <div
        ref={host}
        className="rambam-diagram vis-diagram"
        dir="ltr"
        data-testid="vis-diagram"
        data-n={view.n}
        data-ok={view.ok ? "1" : "0"}
        data-north={north ? "1" : "0"}
      >
        <svg ref={svg} viewBox={`${-VIEW} ${-VIEW} ${2 * VIEW} ${2 * VIEW}`} role="img" aria-label={t("rambam.vis.horizonTitle")}>
          <Tap id="horizon" part="horizon" card="horizon">
            <rect x={-VIEW} y={sy(HORIZON_Y)} width={2 * VIEW} height={VIEW + HORIZON_Y} className="ground" />
            {seg([-VIEW, HORIZON_Y], [VIEW, HORIZON_Y], "horizon")}
            {seg(P(lonMin), P(lonEnd), "road")}
          </Tap>
          {/* The Moon's drag area, 24 px across at least, under every other part so it takes only taps that reach
              nothing else (R4 re-check N4). */}
          {view.ok && (
            <circle
              data-testid="moon-drag-area"
              cx={moonTrue[0]}
              cy={sy(moonTrue[1])}
              r={Math.max(moonHit, 12 * unitsPerPx)}
              className="hit-fill moon-handle"
              aria-hidden="true"
              onPointerDown={down}
              onPointerMove={move}
              onPointerUp={up}
              onPointerCancel={() => (drag.current = null)}
            />
          )}
          {/* The Sun under the marks: on an evening when the Moon is close to it the marks stay reachable. */}
          <Tap id="visSun" part="visSun" card="visSun">
            <circle cx={SUN[0]} cy={sy(SUN[1])} r={3.2} className="pt sun" />
            <circle cx={SUN[0]} cy={sy(SUN[1])} r={3.6} className="hit-fill" />
          </Tap>
          {view.ok && (
            <>
              <Tap id="long1" part="long1" card="long1">
                {seg(Math.abs(long1 * K) > SUN_CLEAR ? P(Math.sign(long1) * (SUN_CLEAR / K)) : SUN, P(long1), "long1")}
                {tick(long1, -2.5, reach.long1, "long1")}
              </Tap>
              {layers.steps && (
                <>
                  <Tap id="long2" part="long2" card="parallax">
                    {tick(long2, 0, reach.long2, "step")}
                  </Tap>
                  <Tap id="long3" part="long3" card="long3">
                    {tick(long3, 0, reach.long3, "step")}
                  </Tap>
                  <Tap id="long4" part="long4" card="long4">
                    {tick(long4, 0, reach.long4, "step")}
                  </Tap>
                </>
              )}
              <Tap id="arc" part="arc" card="arc">
                {tick(arc, 0, -arcReach, "arcmark")}
              </Tap>
              {layers.steps && (
                // The share of the land's latitude: from the fourth longitude to the arc of vision, beside the road on
                // the Moon's side, beyond the arc's mark (R4 audit S6).
                <Tap id="geo" part="geo" card="geo">
                  {seg(out(P(long4), -GEO_OFF), out(P(arc), -GEO_OFF), "geo")}
                </Tap>
              )}
              {layers.steps && (
                <g className={`rp rp-moonSeen${dim("moonSeen")}`} data-testid="part-moonSeen" role="button" tabIndex={0} aria-label={t("rambam.card.lat2.name")} onClick={pick("lat2")} onKeyDown={keyPick("lat2")}>
                  <circle cx={moonSeen[0]} cy={sy(moonSeen[1])} r={2} className="pt moon seen" />
                  <circle cx={moonSeen[0]} cy={sy(moonSeen[1])} r={moonHit} className="hit-fill" />
                </g>
              )}
            </>
          )}
          {view.ok && (
            <g
              className={`rp rp-moonTrue moon-handle${dim("moonTrue")}`}
              data-testid="part-moonTrue"
              role="button"
              tabIndex={0}
              aria-label={t("rambam.card.long1.name")}
              onPointerDown={down}
              onPointerMove={move}
              onPointerUp={up}
              onPointerCancel={() => (drag.current = null)}
              onKeyDown={keyPick("long1")}
            >
              <circle cx={moonTrue[0]} cy={sy(moonTrue[1])} r={2.4} className="pt moon" />
              <circle cx={moonTrue[0]} cy={sy(moonTrue[1])} r={moonHit} className="hit-fill" />
            </g>
          )}
          {/* The latitudes last: when the Moon stands near the road they are short, and stay reachable over its dot. */}
          {view.ok && (
            <Tap id="lat1" part="lat1" card="lat1">
              {latSeg(P(long1), moonTrue, "lat")}
            </Tap>
          )}
          {view.ok && layers.steps && (
            <Tap id="lat2" part="lat2" card="lat2">
              {latSeg(P(long2), moonSeen, "lat seen")}
            </Tap>
          )}
          {callouts.length > 0 && (
            <g className="leaders" aria-hidden="true">
              {callouts.map((c) => (
                <line key={c.id} data-testid={`leader-${c.id}`} x1={c.target[0]} y1={sy(c.target[1])} x2={c.x} y2={sy(c.y)} className={`leader${dim(c.part)}`} />
              ))}
            </g>
          )}
        </svg>
        {callouts.map((c) => (
          <button
            key={c.id}
            type="button"
            className={`rambam-label rambam-callout rl-${c.id}${dim(c.part)}`}
            data-testid={`label-${c.id}`}
            style={{ left: `${((c.x + VIEW) / (2 * VIEW)) * 100}%`, top: `${((VIEW - c.y) / (2 * VIEW)) * 100}%`, transform: side > 0 ? "translate(0, -50%)" : "translate(-100%, -50%)" }}
            onClick={() => onPick(c.card)}
          >
            <span dir="auto">{c.text}</span>
            <bdi dir="ltr" className="rl-value">
              {c.value}
            </bdi>
          </button>
        ))}
        {labels.map((l) => (
          <button key={l.id} type="button" className={`rambam-label rl-${l.id}${dim(l.part)}`} data-testid={`label-${l.id}`} style={labelStyle(l.at, l.from)} onClick={() => onPick(l.card)}>
            <span dir="auto">{l.text}</span>
            {l.value && !l.note && (
              <bdi dir="ltr" className="rl-value">
                {l.value}
              </bdi>
            )}
            {l.value && l.note && (
              <span className="rl-value" dir="auto">
                <bdi dir="ltr">{l.value}</bdi> {l.note}
              </span>
            )}
          </button>
        ))}
      </div>
      {!view.ok && (
        <p className="rambam-diagram-note" data-testid="vis-outside">
          {t("rambam.vis.outside")}
        </p>
      )}
      <h4 className="rambam-diagram-title">{t("rambam.vis.title")}</h4>
      <div
        ref={chartHost}
        className="rambam-diagram rambam-chart"
        dir="ltr"
        data-testid="vis-chart"
        data-north={north ? "1" : "0"}
        data-verdict={view.ok ? v.verdict : ""}
        data-stage={view.ok ? v.stage : ""}
      >
        <svg viewBox="0 0 100 75" role="img" aria-label={t("rambam.vis.title")}>
          {layers.region && (
            <Tap id="region" part="limits" card="limits">
              {regions.map((r, i) => (
                <rect key={i} x={X(r.x0)} y={Y(r.y1)} width={X(r.x1) - X(r.x0)} height={Y(r.y0) - Y(r.y1)} className="region" />
              ))}
            </Tap>
          )}
          <g className="axes" aria-hidden="true">
            <line x1={X(CHART.xMin)} y1={Y(CHART.yMin)} x2={X(CHART.xMax)} y2={Y(CHART.yMin)} className="ln axis" />
            <line x1={X(CHART.xMin)} y1={Y(CHART.yMin)} x2={X(CHART.xMin)} y2={Y(CHART.yMax)} className="ln axis" />
            <line x1={X(CHART.xMin)} y1={Y(0)} x2={X(CHART.xMax)} y2={Y(0)} className="ln axis zero" />
            <line x1={X(0)} y1={Y(CHART.yMin)} x2={X(0)} y2={Y(CHART.yMax)} className="ln axis zero" />
            {ticksX.map((x) => (
              <text key={`x${x}`} x={X(x)} y={Y(CHART.yMin) + 4} className="axis-num" textAnchor="middle">
                {x < 0 ? `\u2212${-x}` : x}°
              </text>
            ))}
            {ticksY.map((y) => (
              <text key={`y${y}`} x={X(CHART.xMin) - 1.5} y={Y(y) + 1} className="axis-num" textAnchor="end">
                {y < 0 ? `\u2212${-y}` : y}°
              </text>
            ))}
          </g>
          <Tap id="quick" part="quick" card="quickRules">
            <line x1={X(q.lo)} y1={Y(CHART.yMin)} x2={X(q.lo)} y2={Y(CHART.yMax)} className="ln quick" />
            <line x1={X(q.hi)} y1={Y(CHART.yMin)} x2={X(q.hi)} y2={Y(CHART.yMax)} className="ln quick" />
            <line x1={X(q.lo)} y1={Y(CHART.yMin)} x2={X(q.lo)} y2={Y(CHART.yMax)} className="hit" />
            <line x1={X(q.hi)} y1={Y(CHART.yMin)} x2={X(q.hi)} y2={Y(CHART.yMax)} className="hit" />
          </Tap>
          <Tap id="arcRule" part="limits" card="limits">
            <line x1={X(q.lo)} y1={Y(ARC_RULE.never)} x2={X(q.hi)} y2={Y(ARC_RULE.never)} className="ln arcrule" />
            <line x1={X(q.lo)} y1={Y(ARC_RULE.always)} x2={X(q.hi)} y2={Y(ARC_RULE.always)} className="ln arcrule" />
          </Tap>
          {view.ok && (
            <g className={`rp rp-tonight chart-point${dim("tonight")}`} data-testid="part-tonight" role="button" tabIndex={0} aria-label={t("rambam.card.verdict.name")} onClick={pick("verdict")} onKeyDown={keyPick("verdict")}>
              <circle cx={X(long1)} cy={Y(arc)} r={1.6} className={`pt tonight ${v.verdict === "VISIBLE" ? "seen" : "unseen"}`} />
              <circle cx={X(long1)} cy={Y(arc)} r={4} className="hit-fill" />
            </g>
          )}
        </svg>
        {chartLabels.map((l) => (
          <button
            key={l.id}
            type="button"
            className={`rambam-label rl-${l.id}${dim(l.part)}`}
            data-testid={`label-${l.id}`}
            style={{ ...cpct(l.x, l.y), transform: l.align === "start" ? "translate(0, 0)" : "translate(-50%, -50%)" }}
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
        {view.ok && <div className="chart-grip" aria-hidden="true" style={{ ...cpct(X(long1), Y(arc)) }} />}
      </div>
      {/* Whose bounds the chart draws: on an evening he does not compute, those of Gedi to Te'omim (R4 audit S8). */}
      <p className="rambam-diagram-note muted" data-testid="vis-chart-half">
        {t(`rambam.vis.chartHalf.${north ? "north" : "south"}`, quickRuleOf(north))}
      </p>
      {offChart && (
        <p className="rambam-diagram-note" data-testid="vis-beyond">
          {t("rambam.vis.beyond")}
        </p>
      )}
    </>
  );
}
