/**
 * Diagram 4, will it be seen (RAMBAM-SECTION-PLAN 5.1; chapter 17). Two drawings.
 *
 * The western horizon at Jerusalem, as a sketch: the horizon, the Sun below it, the Sun's road rising from it, and
 * the Moon placed by the Rambam's figures: its true place at the first longitude and first latitude, and, step by
 * step, its place as seen (second longitude and latitude), then the third and fourth longitudes and the arc of
 * vision as marks along the road. The slope of the road and the Sun's depth are the app's choice (an Illustration);
 * every distance along and across the road is his figure, drawn at one scale.
 *
 * The limits chart: arc of vision against first longitude, with the region "will be seen" shaded from the quick
 * rules (17:3–4) and the limits (17:15–21), and tonight's point on it. Its region is the calendar's rule exactly
 * (logic.ts `verdictAt`, held against the calendar by unitF.test.ts).
 */
import { useRef, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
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
/** The sketch's choices (an Illustration): where the Sun stands, the horizon, and the road's slope by the Moon's half. */
const SUN: Vec2 = [70, -62];
const HORIZON_Y = -48;
/** Units of the drawing per degree, along the road and across it alike. */
const K = 3;
const rad = (d: number) => (d * Math.PI) / 180;
const sy = (y: number) => -y;
const clampLon = (x: number) => Math.max(-5, Math.min(45, x));

type Props = {
  view: VisView;
  layers: VisLayers;
  light: ReadonlySet<Part> | null;
  onPick: (id: AnyCardId) => void;
  onDragN: (n: number) => void;
};

type Label = { id: string; card: AnyCardId; at: Vec2; from?: Vec2; text: string; value?: string; part: Part };

const mins = (a: number) => `${a < 0 ? "−" : ""}${formatAngle(Math.abs(a), { seconds: false })}`;

export function VisibilityDiagram({ view, layers, light, onPick, onDragN }: Props) {
  const { t } = useTranslation();
  const host = useRef<HTMLDivElement>(null);
  const chartHost = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  useLabelsApart(host, ".vis-grip");
  useLabelsApart(chartHost, ".chart-grip");
  const drag = useRef<{ id: number; x: number; y: number; moved: boolean } | null>(null);
  const v = view.v;
  const north = view.north ?? true;
  const a = north ? 118 : 148;
  const u: Vec2 = [Math.cos(rad(a)), Math.sin(rad(a))];
  // North of the road is to its right, seen facing west.
  const nrm: Vec2 = [Math.sin(rad(a)), -Math.cos(rad(a))];
  const P = (lon: number, lat = 0): Vec2 => [SUN[0] + K * clampLon(lon) * u[0] + K * lat * nrm[0], SUN[1] + K * clampLon(lon) * u[1] + K * lat * nrm[1]];
  const dim = (p: Part) => (light && light.size > 0 && !light.has(p) ? " dim" : "");
  const deg = (x: number | undefined) => (x ?? 0) / DEG;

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
  const tick = (lon: number, cls: string) => {
    const c = P(lon);
    return seg([c[0] - 2.5 * nrm[0], c[1] - 2.5 * nrm[1]], [c[0] + 2.5 * nrm[0], c[1] + 2.5 * nrm[1]], `tick-mark ${cls}`);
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

  const long1 = deg(v.long1);
  const lat1 = deg(v.lat1);
  const long2 = deg(v.long2);
  const lat2 = deg(v.lat2);
  const long3 = deg(v.long3);
  const long4 = deg(v.long4);
  const arc = deg(v.arc);
  const moonTrue = P(long1, lat1);
  const moonSeen = P(long2, lat2);
  // Labels stand on the far side of the road from the Moon, so they never cover it.
  const side = lat1 >= 0 ? -1 : 1;
  const off = (p: Vec2, d: number): Vec2 => [p[0] + side * d * nrm[0], p[1] + side * d * nrm[1]];

  const labels: Label[] = [];
  if (layers.labels) {
    labels.push({ id: "horizon", card: "horizon", at: [-80, HORIZON_Y + 3], from: [-80, HORIZON_Y], text: t("rambam.label.horizon"), part: "horizon" });
    labels.push({ id: "visSun", card: "visSun", at: [SUN[0] + 6, SUN[1] - 4], from: SUN, text: t("rambam.label.visSun"), value: formatAngle(v.trueSunMin, { seconds: false }), part: "visSun" });
    labels.push({ id: "road", card: "horizon", at: off(P(-3), 4), from: P(-3), text: t("rambam.label.road"), part: "horizon" });
    if (view.ok) {
      labels.push({ id: "moonTrue", card: "lat1", at: [moonTrue[0] - side * 5, moonTrue[1] + 4], from: moonTrue, text: t("rambam.label.moonTrue"), value: `${mins(v.lat1! < 0 ? -v.lat1! : v.lat1!)} ${t(`rambam.label.${v.lat1! < 0 ? "south" : v.lat1! > 0 ? "north" : "none"}`)}`, part: "moonTrue" });
      labels.push({ id: "long1", card: "long1", at: off(P(long1), 6), from: P(long1), text: t("rambam.label.long1"), value: mins(v.long1!), part: "long1" });
      if (layers.steps) {
        labels.push({ id: "moonSeen", card: "lat2", at: [moonSeen[0] + side * 5, moonSeen[1] - 4], from: moonSeen, text: t("rambam.label.moonSeen"), value: mins(Math.abs(v.lat2!)), part: "moonSeen" });
        labels.push({ id: "long2", card: "parallax", at: off(P(long2), 6), from: P(long2), text: t("rambam.label.long2"), value: mins(v.long2!), part: "long2" });
        labels.push({ id: "long3", card: "long3", at: off(P(long3), 6), from: P(long3), text: t("rambam.label.long3"), value: mins(v.long3!), part: "long3" });
        labels.push({ id: "long4", card: "long4", at: off(P(long4), 6), from: P(long4), text: t("rambam.label.long4"), value: mins(v.long4!), part: "long4" });
      }
      labels.push({ id: "arc", card: "arc", at: off(P(arc), 6), from: P(arc), text: t("rambam.label.arc"), value: mins(v.arc!), part: "arc" });
    }
  }

  /* ---------- the limits chart ---------- */
  const X = (l: number) => 12 + (Math.max(0, Math.min(CHART.xMax, l)) / CHART.xMax) * 84;
  const Y = (y: number) => 66 - (Math.max(0, Math.min(CHART.yMax, y)) / CHART.yMax) * 60;
  const q = quickRuleOf(north);
  const regions = limitsRegions(north);
  const beyond = view.ok && (long1 > CHART.xMax || long1 < 0 || arc > CHART.yMax || arc < 0);
  const cpct = (x: number, y: number) => ({ left: `${x}%`, top: `${(y / 75) * 100}%` });
  const chartLabels: { id: string; card: AnyCardId; x: number; y: number; text: string; value?: string; part: Part; align?: string }[] = [];
  if (layers.labels) {
    chartLabels.push({ id: "chartX", card: "long1", x: 54, y: 73, text: t("rambam.label.chartX"), part: "long1" });
    chartLabels.push({ id: "chartY", card: "arc", x: 13, y: 1.5, text: t("rambam.label.chartY"), part: "arc", align: "start" });
    if (layers.region) {
      chartLabels.push({ id: "seen", card: "limits", x: X((q.hi + CHART.xMax) / 2), y: Y(17), text: t("rambam.label.seen"), part: "limits" });
      chartLabels.push({ id: "notSeen", card: "limits", x: X(q.lo / 2), y: Y(5), text: t("rambam.label.notSeen"), part: "limits" });
    }
    if (view.ok) chartLabels.push({ id: "tonight", card: "verdict", x: X(long1), y: Y(arc) + (arc > 15 ? 6 : -6), text: t("rambam.label.tonight"), value: `${mins(v.long1!)}, ${mins(v.arc!)}`, part: "tonight" });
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
            {seg(P(-5), P(45), "road")}
          </Tap>
          {view.ok && (
            <>
              <Tap id="long1" part="long1" card="long1">
                {seg(SUN, P(long1), "long1")}
                {tick(long1, "long1")}
              </Tap>
              <Tap id="lat1" part="lat1" card="lat1">
                {seg(P(long1), moonTrue, "lat")}
              </Tap>
              {layers.steps && (
                <>
                  <Tap id="long2" part="long2" card="parallax">
                    {tick(long2, "step")}
                  </Tap>
                  <Tap id="lat2" part="lat2" card="lat2">
                    {seg(P(long2), moonSeen, "lat seen")}
                  </Tap>
                  <Tap id="long3" part="long3" card="long3">
                    {tick(long3, "step")}
                  </Tap>
                  <Tap id="long4" part="long4" card="long4">
                    {tick(long4, "step")}
                  </Tap>
                  <g className={`rp rp-moonSeen${dim("moonSeen")}`} data-testid="part-moonSeen" role="button" tabIndex={0} aria-label={t("rambam.card.lat2.name")} onClick={pick("lat2")} onKeyDown={keyPick("lat2")}>
                    <circle cx={moonSeen[0]} cy={sy(moonSeen[1])} r={2} className="pt moon seen" />
                    <circle cx={moonSeen[0]} cy={sy(moonSeen[1])} r={5} className="hit-fill" />
                  </g>
                </>
              )}
              <Tap id="arc" part="arc" card="arc">
                {tick(arc, "arcmark")}
              </Tap>
            </>
          )}
          <Tap id="visSun" part="visSun" card="visSun">
            <circle cx={SUN[0]} cy={sy(SUN[1])} r={3.2} className="pt sun" />
            <circle cx={SUN[0]} cy={sy(SUN[1])} r={6} className="hit-fill" />
          </Tap>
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
              <circle cx={moonTrue[0]} cy={sy(moonTrue[1])} r={7} className="hit-fill" />
            </g>
          )}
        </svg>
        {labels.map((l) => (
          <button key={l.id} type="button" className={`rambam-label rl-${l.id}${dim(l.part)}`} data-testid={`label-${l.id}`} style={labelStyle(l.at, l.from)} onClick={() => onPick(l.card)}>
            <span dir="auto">{l.text}</span>
            {l.value && (
              <bdi dir="ltr" className="rl-value">
                {l.value}
              </bdi>
            )}
          </button>
        ))}
        {view.ok && (
          <div
            className="sun-grip vis-grip"
            data-testid="vis-grip"
            aria-hidden="true"
            style={{ left: `${((moonTrue[0] + VIEW) / (2 * VIEW)) * 100}%`, top: `${((VIEW - moonTrue[1]) / (2 * VIEW)) * 100}%` }}
            onPointerDown={down}
            onPointerMove={move}
            onPointerUp={up}
            onPointerCancel={() => (drag.current = null)}
          />
        )}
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
            <line x1={X(0)} y1={Y(0)} x2={X(CHART.xMax)} y2={Y(0)} className="ln axis" />
            <line x1={X(0)} y1={Y(0)} x2={X(0)} y2={Y(CHART.yMax)} className="ln axis" />
            {[0, 5, 10, 15, 20, 25, 30].map((x) => (
              <text key={`x${x}`} x={X(x)} y={Y(0) + 4} className="axis-num" textAnchor="middle">
                {x}°
              </text>
            ))}
            {[0, 5, 10, 15, 20].map((y) => (
              <text key={`y${y}`} x={X(0) - 1.5} y={Y(y) + 1} className="axis-num" textAnchor="end">
                {y}°
              </text>
            ))}
          </g>
          <Tap id="quick" part="quick" card="quickRules">
            <line x1={X(q.lo)} y1={Y(0)} x2={X(q.lo)} y2={Y(CHART.yMax)} className="ln quick" />
            <line x1={X(q.hi)} y1={Y(0)} x2={X(q.hi)} y2={Y(CHART.yMax)} className="ln quick" />
            <line x1={X(q.lo)} y1={Y(0)} x2={X(q.lo)} y2={Y(CHART.yMax)} className="hit" />
            <line x1={X(q.hi)} y1={Y(0)} x2={X(q.hi)} y2={Y(CHART.yMax)} className="hit" />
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
      {beyond && (
        <p className="rambam-diagram-note" data-testid="vis-beyond">
          {t("rambam.vis.beyond")}
        </p>
      )}
    </>
  );
}
