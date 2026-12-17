/**
 * Units B and C (RAMBAM-SECTION-PLAN 5.4): the week ring with the molad and a month's step (chapter 6), the wheel
 * of the 19 years (6:10–13), the gates of Rosh Hashanah (chapter 7, the panel of lesson 8 reused), and the year
 * ring of the tekufot of Shmuel and Rav Ada (chapters 9–10). SVG for the drawing, DOM for the labels, so Hebrew
 * stays sharp. Every point sits at exactly the calendar's figure: a molad at its weekday, hour and part; a tekufah
 * at its moment in Shmuel's year from his tekufah of Nisan. The drawings run clockwise from the top in both
 * languages.
 */
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { create } from "zustand";
import { DAY, isLeap, mod } from "@khu/calendar";
import { formatHebrewNumber } from "@khu/time";
import { useUi } from "../../state/stores.ts";
import { GatesList } from "../../overlays/GatesList.tsx";
import type { CalCardId, CalPick } from "./cards.ts";
import { CAL_MAX_YEAR, CYCLE_LEAPS, TRUE_TEKUFAH_YEARS, dhpOf, dhpSign, pointSign, stepExample, stepMonth, WEEK, type CalExample, type CalLayers, type CalView, type TekLayers, type TekufahView } from "./calLogic.ts";
import { iso } from "./i18n.ts";
import { useLabelsApart } from "./MoonDiagram.tsx";
import { labelStyle } from "./SunDiagram.tsx";
import type { Part } from "./units.ts";

/**
 * The rings' year and month from Tishrei. Not in the link: the section's link keeps its unit, day and beat only.
 * `example` is a beat's own example on the week ring (b3, 6:7). Next and Previous month step the example itself by
 * the month's remainder (R5 re-check N3); any other move of the ring leaves it (R5 audit S9).
 */
export const useCalPos = create<{ year: number; k: number; example: CalExample | null; set: (p: { year?: number; k?: number; example?: CalExample | null }) => void }>((set) => ({
  year: 1,
  k: 0,
  example: null,
  set: (p) => set({ example: null, ...p }),
}));

/** Which point of a ring was tapped, so its card shows that point's own figure (R5 audit S4). */
export const useCalPick = create<CalPick & { set: (p: CalPick) => void }>((set) => ({ q: 0, prev: false, set: (p) => set(p) }));
const NO_PICK: CalPick = { q: 0, prev: false };

const VIEW = 100;
const rad = (d: number) => (d * Math.PI) / 180;
/** A point at `r` and `deg` degrees clockwise from the top, in construction coordinates (y up). */
const at = (r: number, deg: number): [number, number] => [r * Math.sin(rad(deg)), r * Math.cos(rad(deg))];
const pct = (p: readonly [number, number]) => ({ left: `${((p[0] + VIEW) / (2 * VIEW)) * 100}%`, top: `${((VIEW - p[1]) / (2 * VIEW)) * 100}%` });
/** An SVG arc on radius r from `from` clockwise by `sweep` degrees. */
function arc(r: number, from: number, sweep: number): string {
  const a = at(r, from);
  const b = at(r, from + sweep);
  return `M ${a[0]} ${-a[1]} A ${r} ${r} 0 ${Math.abs(sweep) > 180 ? 1 : 0} ${sweep >= 0 ? 1 : 0} ${b[0]} ${-b[1]}`;
}
/** A band between radii r0 < r1 from `from` clockwise by `sweep` degrees. */
function band(r0: number, r1: number, from: number, sweep: number): string {
  const a = at(r1, from);
  const b = at(r1, from + sweep);
  const c = at(r0, from + sweep);
  const d = at(r0, from);
  return `M ${a[0]} ${-a[1]} A ${r1} ${r1} 0 0 1 ${b[0]} ${-b[1]} L ${c[0]} ${-c[1]} A ${r0} ${r0} 0 0 0 ${d[0]} ${-d[1]} Z`;
}
const wrap180 = (d: number) => ((((d + 180) % 360) + 360) % 360) - 180;

type Label = { id: string; part: Part; card: CalCardId; pick?: CalPick; at: [number, number]; from: [number, number]; text: string; value?: string };

function useTap(light: ReadonlySet<Part> | null, onPick: (id: CalCardId) => void) {
  const { t } = useTranslation();
  const dim = (p: Part) => (light && light.size > 0 && !light.has(p) ? " dim" : "");
  const go = (c: CalCardId, pick: CalPick = NO_PICK) => {
    useCalPick.getState().set(pick);
    onPick(c);
  };
  const key = (c: CalCardId, pick?: CalPick) => (e: KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      go(c, pick);
    }
  };
  const Tap = ({ id, part, card, pick, children }: { id: string; part: Part; card: CalCardId; pick?: CalPick; children: ReactNode }) => (
    <g className={`rp rp-${part}${dim(part)}`} data-testid={`part-${id}`} role="button" tabIndex={0} aria-label={t(`rambam.card.${card}.name`)} onClick={() => go(card, pick)} onKeyDown={key(card, pick)}>
      {children}
    </g>
  );
  const Labels = ({ labels }: { labels: Label[] }) => (
    <>
      {labels.map((l) => (
        <button key={l.id} type="button" className={`rambam-label rl-${l.id}${dim(l.part)}`} data-testid={`label-${l.id}`} style={labelStyle(l.at, l.from)} onClick={() => go(l.card, l.pick)}>
          <span dir="auto">{l.text}</span>
          {l.value && (
            <bdi dir="ltr" className="rl-value">
              {l.value}
            </bdi>
          )}
        </button>
      ))}
    </>
  );
  return { Tap, Labels, dim };
}

/* ---------- the week ring (6:2–9) ---------- */

const R_WEEK = 70;

export function WeekRing({ view, layers, light, onPick }: { view: CalView; layers: CalLayers; light: ReadonlySet<Part> | null; onPick: (id: CalCardId) => void }) {
  const { t } = useTranslation();
  const { Tap, Labels } = useTap(light, onPick);
  const host = useRef<HTMLDivElement>(null);
  // Labels kept inside the drawing and clear of each other and of the weekdays' names (R5 audit S7).
  useLabelsApart(host, ".cal-none", ".rambam-sign");
  const deg = view.molad.frac * 360;
  const prev = view.prev ? view.prev.frac * 360 : null;
  const first = view.prevT === null;
  const sweep = prev === null ? 0 : ((deg - prev + 360) % 360);
  const P = at(R_WEEK, deg);
  const monthName = t(view.month === 12 && view.leap ? "calc.month.12leap" : `calc.month.${view.month}`);
  const sign = pointSign(view.molad);
  const labels: Label[] = [];
  if (layers.labels) {
    labels.push({ id: "molad", part: first ? "baharad" : "molad", card: first ? "baharad" : "molad", at: at(R_WEEK + 9, deg), from: P, text: first ? t("rambam.cal.baharad") : t("rambam.cal.moladOf", { month: monthName }), value: iso(sign) });
    if (prev !== null && layers.steps) {
      labels.push({ id: "prevMolad", part: "molad", card: "molad", pick: { q: 0, prev: true }, at: at(R_WEEK + 9, prev), from: at(R_WEEK, prev), text: t("rambam.cal.prev") });
      labels.push({ id: "moladStep", part: "moladStep", card: "moladStep", at: at(R_WEEK - 24, prev + sweep / 2), from: at(R_WEEK, prev + sweep / 2), text: t("rambam.cal.step"), value: iso(dhpSign(dhpOf(mod(view.moladT - view.prevT!, WEEK)))) });
    }
  }
  return (
    <div ref={host} className="rambam-diagram cal-ring" dir="ltr" data-testid="cal-diagram" data-year={view.year} data-k={view.k} data-molad={sign} data-prev={view.prev ? pointSign(view.prev) : undefined}>
      <svg viewBox={`${-VIEW} ${-VIEW} ${2 * VIEW} ${2 * VIEW}`} role="img" aria-label={t("rambam.cal.weekTitle")}>
        <Tap id="weekRing" part="weekRing" card="weekRing">
          <circle cx={0} cy={0} r={R_WEEK} className="ln mazalot" />
          <circle cx={0} cy={0} r={R_WEEK} className="hit" />
          <circle cx={0} cy={0} r={1.6} className="pt cal-hub" />
          <circle cx={0} cy={0} r={8} className="hit-fill" />
          {Array.from({ length: 7 * 4 }, (_, i) => {
            const a = at(R_WEEK, (i * 360) / 28);
            const b = at(i % 4 === 0 ? R_WEEK - 7 : R_WEEK - 3, (i * 360) / 28);
            return <line key={i} x1={a[0]} y1={-a[1]} x2={b[0]} y2={-b[1]} className="ln tick" />;
          })}
        </Tap>
        {prev !== null && layers.steps && (
          <>
            <Tap id="moladStep" part="moladStep" card="moladStep">
              <path d={band(R_WEEK - 20, R_WEEK + 5, prev, sweep)} className="hit-fill" />
              <path d={arc(R_WEEK, prev, sweep)} className="ar cal-step" />
            </Tap>
            <Tap id="prevMolad" part="molad" card="molad" pick={{ q: 0, prev: true }}>
              <circle cx={at(R_WEEK, prev)[0]} cy={-at(R_WEEK, prev)[1]} r={2.4} className="pt cal-prev" />
            </Tap>
          </>
        )}
        <line x1={0} y1={0} x2={P[0]} y2={-P[1]} className="ln cal-hand" />
        <Tap id="molad" part={first ? "baharad" : "molad"} card={first ? "baharad" : "molad"}>
          <circle cx={P[0]} cy={-P[1]} r={3.4} className="pt cal-molad" />
          <circle cx={P[0]} cy={-P[1]} r={8} className="hit-fill" />
        </Tap>
      </svg>
      {Array.from({ length: 7 }, (_, i) => (
        <span key={i} className="rambam-sign" style={pct(at(52, ((i + 0.5) * 360) / 7))} dir="auto">
          {t(`rambam.clock.weekday.${i}`)}
        </span>
      ))}
      <Labels labels={labels} />
    </div>
  );
}

/* ---------- the wheel of 19 years (6:10–13) ---------- */

export function CycleWheel({ view, light, onPick, onYear }: { view: CalView; light: ReadonlySet<Part> | null; onPick: (id: CalCardId) => void; onYear: (y: number) => void }) {
  const { t } = useTranslation();
  const lang = useUi((s) => s.lang);
  const { Tap, dim } = useTap(light, onPick);
  const base = (view.cycle.cycle - 1) * 19;
  const num = (n: number) => (lang === "he" ? formatHebrewNumber(n).replace(/'/g, "׳").replace(/"/g, "״") : String(n));
  return (
    <div className="rambam-diagram cal-wheel" dir="ltr" data-testid="cal-wheel">
      <svg viewBox={`${-VIEW} ${-VIEW} ${2 * VIEW} ${2 * VIEW}`} role="group" aria-label={t("rambam.cal.wheelTitle")}>
        {Array.from({ length: 19 }, (_, i) => {
          const y = i + 1;
          const leap = CYCLE_LEAPS.includes(y);
          const from = (i * 360) / 19;
          const mid = at(80, from + 180 / 19);
          const year = base + y;
          const on = year === view.year;
          return (
            <g
              key={y}
              className={`rp rp-leapYear cal-seg${leap ? " leap" : ""}${on ? " on" : ""}${dim(leap ? "leapYear" : "cycleWheel")}`}
              data-testid={`cal-year-${y}`}
              data-leap={leap}
              role="button"
              tabIndex={0}
              aria-pressed={on}
              aria-label={t("rambam.cal.wheelYear", { year: y, kind: t(leap ? "rambam.cal.leap" : "rambam.cal.regular") })}
              onClick={() => year <= CAL_MAX_YEAR && onYear(year)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  if (year <= CAL_MAX_YEAR) onYear(year);
                }
              }}
            >
              <path d={band(70, 90, from + 0.8, 360 / 19 - 1.6)} className="cal-seg-fill" />
              <text x={mid[0]} y={-mid[1]} className="cal-seg-num" textAnchor="middle" dominantBaseline="central">
                {num(y)}
              </text>
            </g>
          );
        })}
        <Tap id="cycleWheel" part="cycleWheel" card="cycleWheel">
          <circle cx={0} cy={0} r={60} className="hit-fill cal-wheel-centre" />
        </Tap>
      </svg>
      <span className="rambam-sign cal-wheel-text" style={pct([0, 0])} dir="auto">
        {t("rambam.cal.cycleYear", { cycle: iso(view.cycle.cycle), year: iso(view.cycle.year) })}
      </span>
    </div>
  );
}

/* ---------- the gates (7:1–8), the panel of lesson 8 ---------- */

export function Gates({ view, ran }: { view: CalView; ran: boolean }) {
  const { t } = useTranslation();
  // The year's molad of Tishrei, whatever month or example the week ring shows (R5 re-check N1).
  const w = view.tishrei;
  return (
    <section className="cal-gates-panel">
      <h4 className="rambam-diagram-title">{t("rambam.cal.gatesTitle", { year: iso(view.year) })}</h4>
      <p data-testid="cal-tishrei" data-molad={pointSign(w)}>{t("rambam.cal.tishreiMolad", { weekday: t(`rambam.clock.weekday.${w.weekday - 1}`), h: iso(w.h), p: iso(w.p) })}</p>
      <GatesList rules={view.rh.rules} ran={ran} testId="cal-gates" />
      {ran ? (
        <p data-testid="cal-rh">
          {t("rambam.cal.rh", { weekday: t(`rambam.clock.weekday.${view.rh.weekday - 1}`), length: iso(view.length), type: t(`rambam.cal.type.${view.type}`) })}
        </p>
      ) : (
        <p className="muted">{t("rambam.cal.guessFirst")}</p>
      )}
    </section>
  );
}

/* ---------- the year ring of the tekufot (9:1–10:7) ---------- */

const R_YEAR = 70;
const QUARTER_NAMES = ["nisan", "tammuz", "tishrei", "tevet"] as const;

export function TekufahRing({ view, layers, light, hide, onPick }: { view: TekufahView; layers: TekLayers; light: ReadonlySet<Part> | null; hide: boolean; onPick: (id: CalCardId) => void }) {
  const { t } = useTranslation();
  const { Tap, Labels } = useTap(light, onPick);
  const host = useRef<HTMLDivElement>(null);
  // The labels keep clear of the tekufot's ticks and tips too, so a tap on a tick reaches it (PR 28 CI: on the
  // phone, with wider fonts, Tammuz's label lay over its own tick).
  useLabelsApart(host, ".cal-none", ".rambam-sign, .tick-mark, .cal-shmuel-tip, .cal-ada-tip, .cal-true");
  const ada0 = view.ada.angles[0]!;
  const trueAngle = layers.trueTekufah ? view.trueAngle : null;
  // Rav Ada's Nisan relative to Shmuel's: negative when it is earlier.
  const rel = wrap180(ada0);
  const side = rel < 0 ? -1 : 1;
  const tip = (r: number, d: number) => at(r, d);
  const labels: Label[] = [];
  if (layers.labels) {
    QUARTER_NAMES.forEach((q, i) => {
      const d = view.shmuel.angles[i]!;
      const off = i === 0 && layers.ada ? -side * 10 : 0;
      labels.push({
        id: i === 0 ? "tShmuel" : `tShmuel-${q}`,
        part: "tShmuel",
        card: "tShmuel",
        pick: { q: i, prev: false },
        at: at(R_YEAR + 12, d + off),
        from: tip(R_YEAR + 4, d + off),
        text: i === 0 ? t("rambam.cal.shmuelNisan") : t(`rambam.cal.q.${q}`),
        ...(i === 0 ? { value: hide ? "?" : iso(view.shmuel.signs[0]!) } : {}),
      });
    });
    if (layers.ada) {
      labels.push({ id: "tAda", part: "tAda", card: "tAda", at: at(R_YEAR + 12, ada0 + side * 10), from: tip(R_YEAR + 4, ada0 + side * 10), text: t("rambam.cal.adaNisan"), value: hide ? "?" : iso(view.ada.signs[0]!) });
      labels.push({ id: "tGap", part: "tGap", card: "tGap", at: at(44, rel / 2), from: at(R_YEAR, rel / 2), text: t("rambam.cal.gap"), value: iso((Math.abs(view.gapParts) / DAY).toFixed(2)) });
    }
    if (trueAngle !== null) labels.push({ id: "tTrue", part: "tTrue", card: "tTrue", at: at(20, trueAngle), from: at(R_YEAR, trueAngle), text: t("rambam.cal.trueTekufah") });
  }
  return (
    <>
    <div ref={host} className="rambam-diagram tek-ring" dir="ltr" data-testid="tek-diagram" data-year={view.year} data-shmuel={view.shmuel.signs[0]} data-ada={view.ada.signs[0]}>
      <svg viewBox={`${-VIEW} ${-VIEW} ${2 * VIEW} ${2 * VIEW}`} role="img" aria-label={t("rambam.cal.tekTitle")}>
        <circle cx={0} cy={0} r={R_YEAR} className="ln mazalot" />
        {layers.months && (
          <Tap id="monthTicks" part="monthTicks" card="monthTicks">
            {view.months.map((m) => {
              const a = at(R_YEAR, m.angle);
              const b = at(R_YEAR - 6, m.angle);
              return (
                <g key={`${m.y}-${m.m}`}>
                  <line x1={a[0]} y1={-a[1]} x2={b[0]} y2={-b[1]} className="ln tick cal-month" />
                  <line x1={a[0]} y1={-a[1]} x2={b[0]} y2={-b[1]} className="hit" />
                </g>
              );
            })}
          </Tap>
        )}
        {layers.ada && (
          <Tap id="tGap" part="tGap" card="tGap">
            <path d={arc(R_YEAR + 4.5, Math.min(0, rel), Math.abs(rel))} className="ar cal-gap" />
            <path d={arc(R_YEAR + 4.5, Math.min(0, rel), Math.abs(rel))} className="hit" />
          </Tap>
        )}
        {/* The hands from the Earth are drawn only; each tekufah is tapped at its tick on the ring. */}
        {view.shmuel.angles.map((d, i) => {
          const p = at(R_YEAR, d);
          return <line key={`s${i}`} x1={0} y1={0} x2={p[0]} y2={-p[1]} className={`ln cal-shmuel cal-hand-line${i === 0 ? " first" : ""}`} />;
        })}
        {layers.ada &&
          view.ada.angles.map((d, i) => {
            const p = at(R_YEAR - 10, d);
            return <line key={`a${i}`} x1={0} y1={0} x2={p[0]} y2={-p[1]} className={`ln cal-ada cal-hand-line${i === 0 ? " first" : ""}`} />;
          })}
        {view.shmuel.angles.map((d, i) => {
          const a = at(R_YEAR, d);
          const b = at(R_YEAR + 9, d);
          return (
            <Tap key={`s${i}`} id={i === 0 ? "tShmuel" : `tShmuel-${QUARTER_NAMES[i]}`} part="tShmuel" card="tShmuel" pick={{ q: i, prev: false }}>
              <line x1={a[0]} y1={-a[1]} x2={b[0]} y2={-b[1]} className={`ln cal-shmuel tick-mark${i === 0 ? " first" : ""}`} />
              <line x1={a[0]} y1={-a[1]} x2={b[0]} y2={-b[1]} className="hit" />
              <circle cx={b[0]} cy={-b[1]} r={1.8} className="pt cal-shmuel-tip" />
            </Tap>
          );
        })}
        {layers.ada &&
          view.ada.angles.map((d, i) => {
            const a = at(R_YEAR - 10, d);
            const b = at(R_YEAR, d);
            return (
              <Tap key={`a${i}`} id={i === 0 ? "tAda" : `tAda-${QUARTER_NAMES[i]}`} part="tAda" card="tAda" pick={{ q: i, prev: false }}>
                <line x1={a[0]} y1={-a[1]} x2={b[0]} y2={-b[1]} className={`ln cal-ada tick-mark${i === 0 ? " first" : ""}`} />
                <line x1={a[0]} y1={-a[1]} x2={b[0]} y2={-b[1]} className="hit" />
                <circle cx={a[0]} cy={-a[1]} r={1.8} className="pt cal-ada-tip" />
              </Tap>
            );
          })}
        {trueAngle !== null && (
          <Tap id="tTrue" part="tTrue" card="tTrue">
            <circle cx={at(R_YEAR, trueAngle)[0]} cy={-at(R_YEAR, trueAngle)[1]} r={2.6} className="pt cal-true" />
            <circle cx={at(R_YEAR, trueAngle)[0]} cy={-at(R_YEAR, trueAngle)[1]} r={7} className="hit-fill" />
          </Tap>
        )}
        <circle cx={0} cy={0} r={1.6} className="pt earth cal-hub" />
      </svg>
      {layers.months &&
        layers.labels &&
        view.months.map((m, i) => {
          const next = view.months[i + 1]?.angle ?? 360;
          return (
            <span key={`${m.y}-${m.m}`} className="rambam-sign cal-month-name" style={pct(at(R_YEAR - 13, (m.angle + next) / 2))} dir="auto">
              {t(m.m === 12 && isLeap(m.y) ? "calc.month.12leap" : `calc.month.${m.m}`)}
            </span>
          );
        })}
      <Labels labels={labels} />
    </div>
    {/* He gives the true Sun's tekufah of "these times" only, so in other years nothing is drawn (R5 audit B2). */}
    {layers.trueTekufah && view.trueAngle === null && (
      <p className="muted rambam-diagram-note" data-testid="tek-true-none">
        {t("rambam.cal.trueNone", { from: iso(TRUE_TEKUFAH_YEARS.from), to: iso(TRUE_TEKUFAH_YEARS.to) })}
      </p>
    )}
    </>
  );
}

/* ---------- the controls: year and month, by taps ---------- */

export function CalControls({ unit }: { unit: "b" | "c" }) {
  const { t } = useTranslation();
  const { year, k, example, set } = useCalPos();
  const [text, setText] = useState(String(year));
  const [playing, setPlaying] = useState(false);
  useEffect(() => setText(String(year)), [year]);
  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      const s = useCalPos.getState();
      if (s.year >= CAL_MAX_YEAR) return setPlaying(false);
      s.set(unit === "b" ? (s.example ? { example: stepExample(s.example, 1) } : stepMonth(s.year, s.k, 1)) : { year: s.year + 1 });
    }, 700);
    return () => window.clearInterval(id);
  }, [playing, unit]);
  const go = (e: { preventDefault: () => void }) => {
    e.preventDefault();
    const y = Number(text);
    if (Number.isInteger(y) && y >= 1 && y <= CAL_MAX_YEAR) set({ year: y, k: 0 });
    else setText(String(year));
  };
  const month = (dk: number) => set(example ? { example: stepExample(example, dk) } : stepMonth(year, k, dk));
  return (
    <div className="rambam-play cal-controls">
      <form className="row" onSubmit={go}>
        <label>
          {t("rambam.cal.year")} <input data-testid="cal-year" inputMode="numeric" size={5} value={text} onChange={(e) => setText(e.target.value)} onBlur={go} />
        </label>
        <button type="submit" data-testid="cal-go">
          {t("rambam.cal.go")}
        </button>
      </form>
      <p className="row">
        <button type="button" data-testid="cal-prev-year" disabled={year <= 1} onClick={() => set({ year: year - 1, k: 0 })}>
          {t("rambam.cal.prevYear")}
        </button>
        <button type="button" data-testid="cal-next-year" disabled={year >= CAL_MAX_YEAR} onClick={() => set({ year: year + 1, k: 0 })}>
          {t("rambam.cal.nextYear")}
        </button>
        {unit === "b" && (
          <>
            <button type="button" data-testid="cal-prev-month" disabled={year === 1 && k === 0} onClick={() => month(-1)}>
              {t("rambam.cal.prevMonth")}
            </button>
            <button type="button" data-testid="cal-next-month" disabled={year >= CAL_MAX_YEAR} onClick={() => month(1)}>
              {t("rambam.cal.nextMonth")}
            </button>
          </>
        )}
        <button type="button" data-testid="cal-play" aria-pressed={playing} onClick={() => setPlaying(!playing)}>
          {t(playing ? "rambam.play.pause" : unit === "b" ? "rambam.cal.playMonths" : "rambam.cal.playYears")}
        </button>
      </p>
    </div>
  );
}
