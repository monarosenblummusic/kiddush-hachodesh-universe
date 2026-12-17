/**
 * The Rambam section (RAMBAM-SECTION-PLAN; ARCHITECTURE 6.4 Rambam row), phase R2: the section home with its header
 * line, the units A–G, the section's own day count, and Unit D (the Sun, chapters 11–13) on Diagram 1. Loaded on
 * demand. No ephemeris and no modern data; the app's clock is neither read nor moved. Every figure shown as the
 * Rambam's is from packages/calendar.
 */
import type { TFunction } from "i18next";
import { Suspense, lazy, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import { create } from "zustand";
import { DEG, FULL, apogeeThirds, isLeap, meanPositions, mod, monthLength, monthOrder, toMinute, type VisibilityResult } from "@khu/calendar";
import { formatHebrewNumber } from "@khu/time";
import { useCalculator, useUi } from "../../state/stores.ts";
import { RAMBAM_MAX_N } from "../../url.ts";
import { formatAngle } from "../calculator/format.ts";
import { ACTIVE_UNITS, RAMBAM_DEFAULT_N, defaultNFor, useRambamNav } from "./nav.ts";
import { addRambamStrings, formatRef, iso, readerRef } from "./i18n.ts";
import { CAL_CARDS, CARDS, MOON_CARDS, VIS_CARDS, calCardTag, cardTag, closureText, isCalCard, isMoonCard, isVisCard, moonCardTag, moonCardWhoKey, moonClosureText, visCardTag, calName, type AnyCardId, type CalCardId, type CalState } from "./cards.ts";
import { DEFAULT_CAL_LAYERS, DEFAULT_TEK_LAYERS, calItems, calView, exampleView, inTrueTekufahYears, tekufahView, type CalLayers, type TekLayers } from "./calLogic.ts";
import { CalControls, CycleWheel, Gates, TekufahRing, WeekRing, useCalPick, useCalPos } from "./CalendarDiagrams.tsx";
import { formatApogee, fractionText } from "./checks.ts";
import { beatValues } from "./values.ts";
import {
  DEFAULT_LAYERS,
  DEFAULT_MOON_LAYERS,
  DEFAULT_VIS_LAYERS,
  clampN,
  eveningOfN,
  latitudeStep,
  mazalOf,
  meanSunSum,
  moonItems,
  moonRow,
  moonView,
  nFromHebrew,
  sectionTag,
  sunItems,
  sunView,
  quickRuleOf,
  visItems,
  visView,
  yearWindow,
  type ItemTag,
  type Layers,
  type MoonLayers,
  type MoonView,
  type TagItem,
  type VisLayers,
  type VisView,
} from "./logic.ts";
import { halacha, refOf, rendering } from "./sources.ts";
import { SunDiagram } from "./SunDiagram.tsx";
import { MoonDiagram } from "./MoonDiagram.tsx";
import { InclinedDiagram } from "./InclinedDiagram.tsx";
import { VisibilityDiagram } from "./VisibilityDiagram.tsx";
import "./rambam.css";
import { UNITS, unitBeats, type Beat, type LineId, type Part } from "./units.ts";

addRambamStrings();

/** The rotatable 3D view of the spheres, loaded only when asked for (it stays out of the section's first load). */
const Spheres3D = lazy(() => import("./spheres/Spheres3D.tsx"));

const SHAPE: Record<ItemTag, string> = { rambam: "◆", model: "▲", illustration: "✎" };

/** What the section has on screen, for the tags in the top bar. */
const useSectionItems = create<{ items: TagItem[]; set: (items: TagItem[]) => void }>((set) => ({ items: [], set: (items) => set({ items }) }));

/* ---------- helpers ---------- */

function useDate() {
  const { t } = useTranslation();
  const lang = useUi((s) => s.lang);
  // The section writes Hebrew numbers with geresh and gershayim, and a year with its thousands (R2 audit S4, R2-6).
  const he = (n: number, thousands = false) => formatHebrewNumber(n, { thousands }).replace(/'/g, "׳").replace(/"/g, "״");
  const num = (n: number) => (lang === "he" ? he(n) : String(n));
  const year = (y: number) => (lang === "he" ? he(y, true) : String(y));
  const month = (y: number, m: number) => t(m === 12 && isLeap(y) ? "calc.month.12leap" : `calc.month.${m}`);
  return {
    lang,
    hebrewDate: (h: { y: number; m: number; d: number }) => (lang === "he" ? `${num(h.d)} ב${month(h.y, h.m)} ${year(h.y)}` : `${h.d} ${month(h.y, h.m)} ${h.y}`),
    weekday: (w: number) => t(`rambam.clock.weekday.${w}`),
    month,
  };
}

/* ---------- the tags in the top bar ---------- */

function SectionTags() {
  const { t } = useTranslation();
  const items = useSectionItems((s) => s.items);
  const [open, setOpen] = useState(false);
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  useEffect(() => {
    setSlot(document.getElementById("rambam-tags"));
  }, []);
  // Escape closes the list, as a second tap on its tag does (R3 audit S4).
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [open]);
  const tag = sectionTag(items);
  if (!slot) return null;
  return createPortal(
    <span className="honesty rambam-honesty">
      {tag.rambam && (
        <button type="button" className="tag tag-rambam" data-testid="rambam-calc-tag" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
          <span aria-hidden="true">{SHAPE.rambam} </span>
          {t("rambam.tag.rambam")}
        </button>
      )}
      {tag.drawn && (
        <button type="button" className={`tag tag-${tag.drawn}`} data-testid="rambam-tag" data-tag={tag.drawn} aria-expanded={open} onClick={() => setOpen((o) => !o)}>
          <span aria-hidden="true">{SHAPE[tag.drawn]} </span>
          {t(`rambam.tag.${tag.drawn}`)}
        </button>
      )}
      {open && (
        <ul className="honesty-list" data-testid="rambam-tag-list" aria-label={t("rambam.tag.list")} onClick={() => setOpen(false)}>
          {tag.list.map((g) => (
            <li key={`${g.tag}-${g.why}`}>
              <span aria-hidden="true">{SHAPE[g.tag]} </span>
              {t(`rambam.tag.${g.tag}`)}: {t(`rambam.why.${g.why}`)}
            </li>
          ))}
        </ul>
      )}
    </span>,
    slot,
  );
}

/* ---------- the section ---------- */

export default function RambamMode() {
  const { t } = useTranslation();
  const unit = useRambamNav((s) => s.unit);
  const n = useRambamNav((s) => s.n);
  useEffect(() => () => useSectionItems.getState().set([]), []);
  const compare = () => {
    const h = eveningOfN(n);
    useCalculator.getState().setDate({ y: h.y, m: h.m, d: h.d });
    useUi.getState().setMode("calculator");
  };
  return (
    <main className="rambam" data-testid="rambam" aria-label={t("rambam.title")}>
      <SectionTags />
      <header className="rambam-head">
        <h2>{t("rambam.title")}</h2>
        <p data-testid="rambam-header">
          {t("rambam.header")}{" "}
          <button type="button" className="linklike" data-testid="rambam-compare" onClick={compare}>
            {t("rambam.compare")}
          </button>
        </p>
      </header>
      {unit && ACTIVE_UNITS.includes(unit) ? <UnitPlayer /> : <Home />}
    </main>
  );
}

function Home() {
  const { t } = useTranslation();
  const set = useRambamNav((s) => s.set);
  const n = useRambamNav((s) => s.n);
  useEffect(() => {
    useSectionItems.getState().set([{ tag: "rambam", why: "figures" }]);
  }, []);
  return (
    <div className="rambam-home">
      <section className="rambam-units">
        <h3>{t("rambam.units.title")}</h3>
        <ol>
          {UNITS.map((u) => {
            const active = ACTIVE_UNITS.includes(u.id);
            return (
              <li key={u.id}>
                <button type="button" data-testid={`rambam-unit-${u.id}`} disabled={!active} onClick={() => set({ unit: u.id, step: 0, ...(u.example !== undefined && n === RAMBAM_DEFAULT_N ? { n: u.example } : {}) })}>
                  <span className="rambam-unit-letter">{u.id.toUpperCase()}</span> {t(`rambam.units.name.${u.id}`)} ·{" "}
                  <span className="muted">{t("rambam.units.chapters", { range: u.chapters })}</span>
                  {active ? <span className="muted"> · {t("rambam.units.beats", { count: u.beats.length })}</span> : <span className="rambam-coming"> · {t("rambam.units.coming")}</span>}
                </button>
              </li>
            );
          })}
        </ol>
      </section>
      <DayClock />
    </div>
  );
}

/** The section's own day count (plan 5.3): N from the epoch, entered by Hebrew date from 3 Nisan 4938 on. */
function DayClock() {
  const { t } = useTranslation();
  const n = useRambamNav((s) => s.n);
  const unit = useRambamNav((s) => s.unit);
  const set = useRambamNav((s) => s.set);
  const { hebrewDate, weekday, month } = useDate();
  const h = eveningOfN(n);
  const [y, setY] = useState(String(h.y));
  const [m, setM] = useState(String(h.m));
  const [d, setD] = useState(String(h.d));
  const [error, setError] = useState<"bad" | "before" | null>(null);
  useEffect(() => {
    setY(String(h.y));
    setM(String(h.m));
    setD(String(h.d));
  }, [h.y, h.m, h.d]);
  const go = (e: FormEvent) => {
    e.preventDefault();
    const yy = Number(y);
    const mm = Number(m);
    const dd = Number(d);
    const v = nFromHebrew(yy, mm, dd);
    if (v !== null) {
      setError(null);
      set({ n: v });
      return;
    }
    const valid = Number.isInteger(yy) && yy >= 1 && yy <= 9999 && monthOrder(yy).includes(mm as never) && Number.isInteger(dd) && dd >= 1 && dd <= monthLength(yy, mm);
    setError(valid ? "before" : "bad");
  };
  const months = Number.isInteger(Number(y)) && Number(y) >= 1 && Number(y) <= 9999 ? monthOrder(Number(y)) : monthOrder(h.y);
  return (
    <section className="rambam-clock" data-testid="rambam-clock">
      <h3>{t("rambam.clock.title")}</h3>
      <p className="muted">{t("rambam.clock.explain")}</p>
      <p>
        <b data-testid="rambam-n">{t("rambam.clock.n", { n: iso(n) })}</b> ·{" "}
        <span data-testid="rambam-evening">{t("rambam.clock.evening", { weekday: weekday(h.weekday), date: hebrewDate(h) })}</span>
      </p>
      <form className="row" onSubmit={go}>
        <label>
          {t("rambam.clock.day")} <input data-testid="rambam-day" inputMode="numeric" size={3} value={d} onChange={(e) => setD(e.target.value)} />
        </label>
        <label>
          {t("rambam.clock.month")}{" "}
          <select data-testid="rambam-month" value={m} onChange={(e) => setM(e.target.value)}>
            {months.map((mo) => (
              <option key={mo} value={mo}>
                {month(Number(y) || h.y, mo)}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t("rambam.clock.year")} <input data-testid="rambam-year" inputMode="numeric" size={5} value={y} onChange={(e) => setY(e.target.value)} />
        </label>
        <button type="submit" data-testid="rambam-go">
          {t("rambam.clock.go")}
        </button>
      </form>
      {error && (
        <p role="alert" className="error" data-testid="rambam-date-error">
          {t(`rambam.clock.${error}`)}
        </p>
      )}
      <p className="row">
        <button type="button" data-testid="rambam-prev" disabled={n <= 0} onClick={() => set({ n: clampN(n - 1) })}>
          {t("rambam.clock.prev")}
        </button>
        <button type="button" data-testid="rambam-next" disabled={n >= RAMBAM_MAX_N} onClick={() => set({ n: clampN(n + 1) })}>
          {t("rambam.clock.next")}
        </button>
        <button type="button" data-testid="rambam-example" onClick={() => set({ n: defaultNFor(unit) })}>
          {t(unit === "e" ? "rambam.clock.exampleMoon" : unit === "f" ? "rambam.clock.exampleVis" : "rambam.clock.example")}
        </button>
      </p>
    </section>
  );
}

/* ---------- play and scrub (plan 5.3, 5.5) ---------- */

const RATES = { day: 1, month: 30, year: 365 } as const;
type Rate = keyof typeof RATES;

function PlayControls() {
  const { t } = useTranslation();
  const n = useRambamNav((s) => s.n);
  const set = useRambamNav((s) => s.set);
  const [playing, setPlaying] = useState(false);
  const [rate, setRate] = useState<Rate>("day");
  const w = yearWindow(n);
  useEffect(() => {
    if (!playing) return;
    let last = performance.now();
    let acc = 0;
    let raf = 0;
    const tick = (now: number) => {
      acc += ((now - last) / 1000) * RATES[rate];
      last = now;
      if (acc >= 1) {
        const step = Math.floor(acc);
        acc -= step;
        const cur = useRambamNav.getState().n;
        const next = clampN(cur + step);
        useRambamNav.getState().set({ n: next });
        if (next >= RAMBAM_MAX_N) {
          setPlaying(false);
          return;
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, rate]);
  return (
    <div className="rambam-play">
      <div className="row">
        <button type="button" data-testid="rambam-play" aria-pressed={playing} onClick={() => setPlaying(!playing)}>
          {t(playing ? "rambam.play.pause" : "rambam.play.play")}
        </button>
        <label>
          {t("rambam.play.rate")}{" "}
          <select data-testid="rambam-rate" value={rate} onChange={(e) => setRate(e.target.value as Rate)}>
            {(Object.keys(RATES) as Rate[]).map((r) => (
              <option key={r} value={r}>
                {t(`rambam.play.rates.${r}`)}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label className="rambam-slider">
        <span className="muted">{t("rambam.play.slider")}</span>
        <input type="range" data-testid="rambam-slider" min={w.start} max={w.end} step={1} value={n} onChange={(e) => set({ n: clampN(Number(e.target.value)) })} />
      </label>
    </div>
  );
}

/* ---------- the unit player: Unit D (the Sun) and Unit E (the Moon) ---------- */

/** The figures a line or card reads: the evening's calendar result and day number. */
type Evening = { n: number; v: VisibilityResult };

function UnitPlayer() {
  const { t } = useTranslation();
  const lang = useUi((s) => s.lang);
  const { unit, n, step, set } = useRambamNav();
  const moon = unit === "e";
  const vis = unit === "f";
  // Units B and C: the fixed calendar and the tekufot, on their own rings (phase R5).
  const calUnit = unit === "b" || unit === "c" ? unit : null;
  const calYear = useCalPos((s) => s.year);
  const calK = useCalPos((s) => s.k);
  const calExample = useCalPos((s) => s.example);
  const calPickQ = useCalPick((s) => s.q);
  const calPickPrev = useCalPick((s) => s.prev);
  const beats = unitBeats(unit);
  const index = Math.min(step, beats.length);
  const done = index >= beats.length;
  const beat = done ? null : beats[index]!;
  const [layers, setLayers] = useState<Layers>(DEFAULT_LAYERS);
  const [moonLayers, setMoonLayers] = useState<MoonLayers>(DEFAULT_MOON_LAYERS);
  const [visLayers, setVisLayers] = useState<VisLayers>(DEFAULT_VIS_LAYERS);
  const [calLayers, setCalLayers] = useState<CalLayers>(DEFAULT_CAL_LAYERS);
  const [tekLayers, setTekLayers] = useState<TekLayers>(DEFAULT_TEK_LAYERS);
  const [enlarged, setEnlarged] = useState(false);
  const [show3d, setShow3d] = useState(false);
  const [seeAll, setSeeAll] = useState(false);
  const [lit, setLit] = useState<string | null>(null);
  const [card, setCard] = useState<AnyCardId | null>(null);
  const [reader, setReader] = useState<string[] | null>(null);
  const [choice, setChoice] = useState<string | null>(null);
  const view = useMemo(() => sunView(n, moon || vis ? false : enlarged), [n, enlarged, moon, vis]);
  const mview = useMemo(() => (moon ? moonView(n, enlarged) : null), [n, enlarged, moon]);
  const vview = useMemo(() => (vis ? visView(n) : null), [n, vis]);
  const cstate = useMemo<CalState | null>(() => {
    if (!calUnit) return null;
    const base = calView(calYear, calK);
    return { cal: calExample ? exampleView(calExample, base) : base, tek: tekufahView(calYear), pick: { q: calPickQ, prev: calPickPrev } };
  }, [calUnit, calYear, calK, calExample, calPickQ, calPickPrev]);
  useEffect(() => {
    setChoice(null);
  }, [index]);
  const ok = mview?.ok ?? true;
  const visOk = vview?.ok ?? true;
  useEffect(() => {
    useSectionItems
      .getState()
      .set(
        calUnit
          ? calItems(calUnit === "b" ? calLayers : tekLayers, calUnit, calYear)
          : vis
            ? visItems(visLayers, { ok: visOk })
            : moon
              ? moonItems(moonLayers, { ok, enlarged }, true, show3d)
              : sunItems(layers, enlarged, true),
      );
  }, [calUnit, calLayers, tekLayers, calYear, vis, moon, layers, moonLayers, visLayers, enlarged, ok, visOk, show3d]);
  const shownBeat = seeAll ? beats.find((b) => b.id === lit) ?? null : beat;
  const light = useMemo<ReadonlySet<Part> | null>(() => (shownBeat ? new Set(shownBeat.light) : null), [shownBeat]);
  const blocked = !!beat?.predict && choice === null && !seeAll;
  // The true Sun's card belongs to the years the ring marks it in; it closes when the year leaves them.
  useEffect(() => {
    if (card === "tTrue" && !inTrueTekufahYears(calYear)) setCard(null);
  }, [card, calYear]);
  // A beat of Units B and C moves the rings to its year and month when it opens.
  const calAt = shownBeat?.cal;
  useEffect(() => {
    if (calUnit && calAt) useCalPos.getState().set({ year: calAt.year, k: calAt.k ?? 0, example: calAt.example ?? null });
  }, [calUnit, calAt]);
  const panel = useRef<HTMLDivElement>(null);
  // A block body: in current browsers scrollTo returns a promise, which React would take for a cleanup.
  useEffect(() => {
    void panel.current?.scrollTo?.({ top: 0 });
  }, [index, seeAll]);
  const shownLayers: Record<string, boolean> = calUnit === "b" ? calLayers : calUnit === "c" ? tekLayers : vis ? visLayers : moon ? moonLayers : layers;
  const setLayer = (k: string, on: boolean) =>
    calUnit === "b"
      ? setCalLayers({ ...calLayers, [k]: on })
      : calUnit === "c"
        ? setTekLayers({ ...tekLayers, [k]: on })
        : vis
          ? setVisLayers({ ...visLayers, [k]: on })
          : moon
            ? setMoonLayers({ ...moonLayers, [k]: on })
            : setLayers({ ...layers, [k]: on });
  const evening: Evening = { n, v: view.v };

  return (
    <div className="rambam-unit" data-testid="rambam-unit">
      <div className="rambam-unit-head row">
        <button type="button" data-testid="rambam-home" onClick={() => set({ unit: null })}>
          {t("rambam.home")}
        </button>
        <h3>
          {unit?.toUpperCase()} · {t(`rambam.units.name.${unit}`)}
        </h3>
      </div>
      <div className="rambam-grid">
        <div className="rambam-left">
          {cstate && calUnit === "b" ? (
            <>
              <h4 className="rambam-diagram-title">{t("rambam.cal.weekTitle")}</h4>
              <WeekRing view={cstate.cal} layers={calLayers} light={light} onPick={setCard} />
              <CalControls unit="b" />
              <p className="muted rambam-hint">{t("rambam.cal.hintB")}</p>
              <h4 className="rambam-diagram-title">{t("rambam.cal.wheelTitle")}</h4>
              <CycleWheel view={cstate.cal} light={light} onPick={setCard} onYear={(y) => useCalPos.getState().set({ year: y, k: 0 })} />
              <Gates view={cstate.cal} ran={!blocked} />
            </>
          ) : cstate ? (
            <>
              <h4 className="rambam-diagram-title">{t("rambam.cal.tekTitle", { year: iso(cstate.tek.year) })}</h4>
              <TekufahRing view={cstate.tek} layers={tekLayers} light={light} hide={blocked} onPick={setCard} />
              <CalControls unit="c" />
              <p className="muted rambam-hint">{t("rambam.cal.hintC")}</p>
            </>
          ) : vview ? (
            <>
              <h4 className="rambam-diagram-title">{t("rambam.vis.horizonTitle")}</h4>
              <VisibilityDiagram view={vview} layers={visLayers} light={light} onPick={setCard} onDragN={(v) => set({ n: v })} />
              <p className="muted rambam-hint">{t("rambam.player.dragHintVis")}</p>
            </>
          ) : mview ? (
            <>
              <MoonDiagram view={mview} layers={moonLayers} light={light} onPick={setCard} onDragN={(v) => set({ n: v })} />
              <p className="muted rambam-hint">{t("rambam.player.dragHintMoon")}</p>
              <h4 className="rambam-diagram-title">{t("rambam.inclined.title")}</h4>
              <InclinedDiagram view={mview} showLabels={moonLayers.labels} light={light} onPick={setCard} />
              <p className="row">
                <button type="button" data-testid="rambam-3d" aria-pressed={show3d} onClick={() => setShow3d(!show3d)}>
                  {t(show3d ? "rambam.spheres3d.close" : "rambam.spheres3d.open")}
                </button>
              </p>
              {show3d && (
                <Suspense fallback={<p className="muted">{t("rambam.spheres3d.loading")}</p>}>
                  <Spheres3D n={n} enlarged={enlarged} />
                </Suspense>
              )}
            </>
          ) : (
            <>
              <SunDiagram view={view} layers={layers} light={light} onPick={setCard} onDragN={(v) => set({ n: v })} />
              <p className="muted rambam-hint">{t("rambam.player.dragHint")}</p>
            </>
          )}
          {!calUnit && <PlayControls />}
          {!calUnit && <DayClock />}
          {/* The sighting's drawings have no enlarged view: the sketch is already an Illustration, the chart is exact. */}
          {!vis && !calUnit && (
            <div className="row rambam-switches">
              <button type="button" data-testid="rambam-scale-true" aria-pressed={!enlarged} onClick={() => setEnlarged(false)}>
                {t("rambam.scale.true")}
              </button>
              <button type="button" data-testid="rambam-scale-enlarged" aria-pressed={enlarged} onClick={() => setEnlarged(true)}>
                {t("rambam.scale.enlarged")}
              </button>
            </div>
          )}
          {enlarged && !vis && <p className="note">{t(moon ? "rambam.scale.enlargedNoteMoon" : "rambam.scale.enlargedNote")}</p>}
          <fieldset className="rambam-layers">
            <legend>{t("rambam.layers.title")}</legend>
            {Object.keys(shownLayers).map((k) => (
              <label key={k}>
                <input type="checkbox" data-testid={`rambam-layer-${k}`} checked={shownLayers[k]} onChange={(e) => setLayer(k, e.target.checked)} /> {t(`rambam.layers.${k}`)}
              </label>
            ))}
          </fieldset>
        </div>
        <div className="rambam-panel" ref={panel} data-testid="rambam-panel">
          <div className="row rambam-nav">
            <button type="button" data-testid="rambam-back" disabled={index === 0 || seeAll} onClick={() => set({ step: index - 1 })}>
              {t("rambam.player.back")}
            </button>
            <span className="muted" data-testid="rambam-step">
              {done ? "" : t("rambam.player.step", { i: index + 1, n: beats.length })}
            </span>
            <button type="button" data-testid="rambam-next-beat" disabled={done || blocked || seeAll} onClick={() => set({ step: index + 1 })}>
              {t("rambam.player.next")}
            </button>
            <button type="button" data-testid="rambam-see-all" aria-pressed={seeAll} onClick={() => setSeeAll(!seeAll)}>
              {t(seeAll ? "rambam.player.stepByStep" : "rambam.player.seeAll")}
            </button>
          </div>
          {seeAll ? (
            <ol className="rambam-all" data-testid="rambam-all">
              {beats.map((b) => (
                <li key={b.id}>
                  <button type="button" data-testid={`rambam-all-${b.id}`} aria-pressed={lit === b.id} onClick={() => setLit(lit === b.id ? null : b.id)}>
                    {t(beatKey(b, "title"))} <span className="muted">({formatRef(b.ref, lang)})</span>
                  </button>
                  {lit === b.id && <BeatBody beat={b} evening={evening} choice={null} onChoice={() => {}} onCard={setCard} onRead={setReader} compact />}
                </li>
              ))}
            </ol>
          ) : beat ? (
            <BeatBody beat={beat} evening={evening} choice={choice} onChoice={setChoice} onCard={setCard} onRead={setReader} />
          ) : (
            <div data-testid="rambam-done">
              <p>{t("rambam.player.done")}</p>
              <p className="row">
                <button type="button" data-testid="rambam-again" onClick={() => set({ step: 0 })}>
                  {t("rambam.player.again")}
                </button>
                <button type="button" data-testid="rambam-to-home" onClick={() => set({ unit: null })}>
                  {t("rambam.player.toHome")}
                </button>
              </p>
            </div>
          )}
        </div>
      </div>
      {card && <Card id={card} view={view} mview={mview} vview={vview} cstate={cstate} hide={blocked} onClose={() => setCard(null)} onRead={setReader} />}
      {reader && <Reader ids={reader} onClose={() => setReader(null)} />}
    </div>
  );
}

/** A beat's string: rambam.d.d3.say, rambam.e.e5.title. */
const beatKey = (b: Beat, k: string) => `rambam.${b.id[0]}.${b.id}.${k}`;

function BeatBody(props: {
  beat: Beat;
  evening: Evening;
  choice: string | null;
  onChoice: (c: string) => void;
  onCard: (c: AnyCardId) => void;
  onRead: (ids: string[]) => void;
  compact?: boolean;
}) {
  const { beat, evening, choice, onChoice, onCard, compact } = props;
  const { t } = useTranslation();
  const lang = useUi((s) => s.lang);
  const values = beatValues(beat);
  const pk = `rambam.${beat.predict?.key ?? "predict"}`;
  return (
    <article className="rambam-beat" data-testid={`beat-${beat.id}`}>
      {!compact && (
        <h3 data-testid="beat-title">
          {t(beatKey(beat, "title"))} <span className="muted">({formatRef(beat.ref, lang)})</span>
        </h3>
      )}
      <p className="say" data-testid="beat-say">
        {t(beatKey(beat, "say"), values)}
      </p>
      {beat.predict && !compact && (
        <div className="rambam-predict" data-testid="rambam-predict">
          <p>
            <b>{t(`${pk}.question`, values)}</b>
          </p>
          {choice === null && <p className="muted">{t("rambam.predict.prompt")}</p>}
          <div className="row">
            {beat.predict.choices.map((c) => (
              <button key={c} type="button" data-testid={`predict-${c}`} aria-pressed={choice === c} disabled={choice !== null} onClick={() => onChoice(c)}>
                {t(`${pk}.choice.${c}`)}
              </button>
            ))}
          </div>
          {choice !== null && (
            <p data-testid="predict-reveal">
              {t("rambam.predict.your", { choice: t(`${pk}.choice.${choice}`) })} {t(`${pk}.reveal`, values)}
            </p>
          )}
        </div>
      )}
      {beat.lines.length > 0 && (
        <section className="rambam-lines">
          <h4>{t("rambam.player.thisEvening")}</h4>
          {beat.lines.map((l) => (
            <Line key={l} id={l} evening={evening} onCard={onCard} />
          ))}
        </section>
      )}
      <section className="rambam-text">
        <h4>{t("rambam.player.halacha")}</h4>
        {beat.halachot.map((id) => {
          const h = halacha(id);
          const en = rendering(id);
          return (
            <div key={id} className="rambam-halacha" data-testid={`halacha-${id}`}>
              <p className="rambam-ref">
                <b>{formatRef(refOf(id), lang)}</b>
                {!h.proofread && (
                  <span className="rambam-unproofread" data-testid="not-proofread" title={t("rambam.player.notProofread")}>
                    {" "}
                    · {t("rambam.player.notProofread")}
                  </span>
                )}
              </p>
              <blockquote lang="he" dir="rtl">
                {h.text}
              </blockquote>
              {lang === "en" && en && (
                <p className="rambam-rendering" lang="en" data-testid={`rendering-${id}`}>
                  {en}
                </p>
              )}
            </div>
          );
        })}
        {lang === "en" && <p className="muted rambam-small">{t("rambam.player.rendering")}</p>}
        <p className="muted rambam-small">{t("rambam.player.attribution")}</p>
      </section>
    </article>
  );
}

const VIS_LINES = ["long1", "parallax", "circuit", "long4", "arc", "verdict"] as const;
type VisLine = (typeof VIS_LINES)[number];
const VIS_LINE_CARD: Record<VisLine, AnyCardId> = { long1: "long1", parallax: "parallax", circuit: "circuit", long4: "long4", arc: "arc", verdict: "verdict" };

/** A line of chapter 17 for the evening on the dial, with the Rambam's figures from the calendar. */
function visLine(id: VisLine, v: VisibilityResult, t: TFunction): { text: string; card: AnyCardId } {
  const card = VIS_LINE_CARD[id];
  if (v.status !== "OK") return { text: t("rambam.line.notComputedVis", { line: t(`rambam.line.nameVis.${id}`) }), card };
  const m = (a: number) => iso(`${a < 0 ? "−" : ""}${formatAngle(Math.abs(a), { seconds: false })}`);
  const dirOf = (a: number) => t(`rambam.label.${a < 0 ? "south" : a > 0 ? "north" : "none"}`);
  const op = (plus: boolean) => (plus ? "+" : "−");
  const sign = v.moonSign!;
  const north = sign >= 9 || sign <= 2;
  if (id === "long1")
    return {
      text: t("rambam.line.long1", {
        moon: m(v.trueMoonMin!),
        sun: m(v.trueSunMin),
        long1: m(v.long1!),
        lat1: m(Math.abs(v.lat1!)),
        dir: dirOf(v.lat1!),
        sign: t(`rambam.mazal.${sign}`),
        half: t(`rambam.vis.half.${north ? "north" : "south"}`, quickRuleOf(north)),
      }),
      card,
    };
  if (id === "parallax") {
    // 17:7–8: the table's figure for the Moon's mazal, with both directions (R4 audit B2).
    const s = latitudeStep(v);
    return {
      text: t("rambam.line.parallax", {
        long1: m(v.long1!),
        lp: m(v.long1! - v.long2!),
        long2: m(v.long2!),
        lat1: m(s.lat1),
        dir1: t(`rambam.label.${s.lat1Dir}`),
        op: s.op,
        latp: m(s.latp),
        lat2: m(s.lat2),
        dir: t(`rambam.label.${s.lat2Dir}`),
      }),
      card,
    };
  }
  if (id === "circuit")
    return {
      text: t("rambam.line.circuit", {
        fraction: iso(fractionText(v.circuitFraction!)),
        lat2: m(Math.abs(v.lat2!)),
        circuit: m(v.circuit!),
        long2: m(v.long2!),
        op: op(v.long3! >= v.long2!),
        long3: m(v.long3!),
      }),
      card,
    };
  if (id === "long4" && v.fourthFraction!.num === 0)
    return { text: t("rambam.line.long4None", { sign: t(`rambam.mazal.${sign}`), long4: m(v.long4!) }), card };
  if (id === "long4")
    return {
      text: t("rambam.line.long4", { long3: m(v.long3!), op: op(v.adj4! >= 0), fraction: iso(fractionText({ num: Math.abs(v.fourthFraction!.num), den: v.fourthFraction!.den })), adj: m(Math.abs(v.adj4!)), long4: m(v.long4!) }),
      card,
    };
  if (id === "arc") return { text: t("rambam.line.arc", { lat1: m(Math.abs(v.lat1!)), geo: m(Math.abs(v.geo!)), long4: m(v.long4!), op: op(v.geo! >= 0), arc: m(v.arc!) }), card };
  return { text: t("rambam.line.verdict", { verdict: t(`rambam.vis.verdict.${v.verdict}`), stage: t(`rambam.vis.stage.${v.stage}`) }), card };
}

/** One arithmetic line for the evening on the dial, with the Rambam's figures from the calendar (plan 5.2). */
function Line({ id, evening, onCard }: { id: LineId; evening: Evening; onCard: (c: AnyCardId) => void }) {
  const { t } = useTranslation();
  const { hebrewDate, weekday } = useDate();
  const v = evening.v;
  const f = (a: number) => iso(formatAngle(a));
  const fm = (a: number) => iso(formatAngle(Math.abs(a), { seconds: false }));
  const sign = (a: number) => t(`rambam.mazal.${mazalOf(a).sign}`);
  const within = (a: number) => fm(mazalOf(a).within);
  let text: string;
  let card: AnyCardId = "trueSun";
  let extra: string | null = null;
  if (id === "mazal") {
    const z = mazalOf(v.trueSun);
    text = t("rambam.line.mazal", { trueSun: f(v.trueSun), sign: t(`rambam.mazal.${z.sign}`), within: f(z.within) });
  } else if (id === "meanTrue") {
    text = t("rambam.line.meanTrue", { mean: f(v.meanSun), true: f(v.trueSun), eq: iso(formatAngle(Math.abs(v.sunEq), { seconds: false })) });
    card = "equation";
  } else if (id === "dayCount") {
    const h = eveningOfN(evening.n);
    text = t("rambam.line.dayCount", { n: iso(evening.n), weekday: weekday(h.weekday), date: hebrewDate(h) });
    card = "earth";
  } else if (id === "rows") {
    const s = meanSunSum(evening.n);
    const parts = [t("rambam.line.epochPart", { epoch: f(s.epoch) }), ...s.parts.map((p) => `${t("rambam.line.rowPart", { count: iso(p.count), period: iso(p.period.toLocaleString("en-US")) })} (${f(p.value)})`)];
    text = t("rambam.line.rows", { sum: parts.join(" + "), mean: f(s.total) });
    card = "meanSun";
  } else if (id === "apogee") {
    text = t("rambam.line.apogee", { epoch: iso(formatApogee(apogeeThirds(0))), n: iso(evening.n), apogee: iso(formatApogee(v.apogee)) });
    card = "govah";
  } else if (id === "course") {
    text = t("rambam.line.course", {
      mean: f(v.meanSun),
      apogee: iso(formatApogee(v.apogee)),
      course: iso(formatApogee(v.sunCourse)),
      courseDeg: iso(`${v.sunCourseDeg}°`),
      eq: iso(formatAngle(Math.abs(v.sunEq), { seconds: false })),
    });
    extra = t("rambam.line.true", { mean: f(v.meanSun), op: v.sunEq <= 0 ? "−" : "+", eq: iso(formatAngle(Math.abs(v.sunEq), { seconds: false })), true: f(v.trueSun) });
    card = "course";
  } else if (id === "moonRows") {
    // 14:4: the mean Moon is the epoch plus the rows for the days, as the Sun's is (12:2).
    text = t("rambam.line.moonRows", { epoch: f(meanPositions(0).meanMoon), n: iso(evening.n), row: f(moonRow("moon", evening.n)), mean: f(v.meanMoonSunset) });
    card = "meanMoon";
  } else if (id === "moonMean") {
    const m = v.seasonalAdj / 60;
    text = t("rambam.line.moonMean", { sunset: f(v.meanMoonSunset), op: m < 0 ? "−" : "+", adj: iso(`${Math.abs(m)}′`), mean: f(v.meanMoon) });
    card = "meanMoon";
  } else if (id === "elong") {
    text =
      v.dblElong === undefined
        ? t("rambam.line.elongBehind", { moon: f(v.meanMoon), sun: f(v.meanSun), elong: f(v.elong) })
        : t("rambam.line.elong", { moon: f(v.meanMoon), sun: f(v.meanSun), elong: f(v.elong), dbl: f(v.dblElong), dblDeg: iso(`${v.dblElongDeg}°`) });
    card = "dblElong";
  } else if (id === "head") {
    // 16:3: the head is 360° less the mean head, on every evening; his figures, from the calendar's mean head.
    const meanNode = meanPositions(evening.n).meanNode;
    const node = mod(FULL - meanNode, FULL);
    const nodeMin = mod(toMinute(node), FULL);
    text = t("rambam.line.head", { mean: f(meanNode), head: f(node), sign: sign(nodeMin), within: within(nodeMin), tailSign: sign(nodeMin + 180 * DEG), tailWithin: within(nodeMin + 180 * DEG) });
    card = "head";
  } else if ((VIS_LINES as readonly string[]).includes(id)) {
    ({ text, card } = visLine(id as VisLine, v, t));
  } else if (v.status !== "OK") {
    // His calculation stops at the double elongation (15:2–3): he computes no true Moon for this evening.
    text = t("rambam.line.notComputed", { line: t(`rambam.line.name.${id}`) });
    card = id === "latitude" ? "latitude" : "moonBody";
  } else if (id === "moonCourse") {
    text = t("rambam.line.moonCourse", {
      mean: f(v.meanCourse),
      add: iso(`${v.courseAdd}°`),
      correct: f(v.correctCourse!),
      deg: iso(`${v.correctCourseDeg}°`),
      eq: fm(v.moonEq!),
    });
    card = "correctCourse";
  } else if (id === "moonTrue") {
    text = t("rambam.line.moonTrue", { mean: f(v.meanMoon), op: v.moonEq! <= 0 ? "−" : "+", eq: fm(v.moonEq!), true: f(v.trueMoon!), sign: sign(v.trueMoonMin!), within: within(v.trueMoonMin!) });
    card = "trueMoon";
  } else {
    const dir = v.lat1! < 0 ? "south" : v.lat1! > 0 ? "north" : "none";
    text = t("rambam.line.latitude", { moon: fm(v.trueMoonMin!), head: fm(v.nodeMin!), course: fm(v.latCourse!), deg: iso(`${v.latCourseDeg}°`), lat: fm(v.lat1!), dir: t(`rambam.label.${dir}`) });
    card = "latitude";
  }
  return (
    <>
      <button type="button" className="rambam-line" data-testid={`line-${id}`} onClick={() => onCard(card)}>
        {text}
      </button>
      {extra && (
        <button type="button" className="rambam-line" data-testid={`line-${id}-true`} onClick={() => onCard("trueSun")}>
          {extra}
        </button>
      )}
    </>
  );
}

const QUARTER_KEYS = ["nisan", "tammuz", "tishrei", "tevet"] as const;

/** What a calendar card's figure is: which molad, which tekufah, of which year, or his example (R5 audit S3–S4; re-check N2). */
function calWhat(id: string, s: CalState, t: TFunction): string {
  const year = (y: number) => iso(String(y));
  const monthName = (m: number, leap: boolean) => t(m === 12 && leap ? "calc.month.12leap" : `calc.month.${m}`);
  const n = isCalCard(id as AnyCardId) ? calName(id as CalCardId, s) : null;
  if (!n) return t(`rambam.card.${id}.name`);
  switch (n.kind) {
    case "molad":
      return t("rambam.cal.cardMolad", { month: monthName(n.month, n.leap), year: year(n.year) });
    case "prevMolad":
      return t("rambam.cal.cardPrevMolad", { month: monthName(n.month, n.leap), year: year(n.year) });
    case "exampleMolad":
      return t("rambam.cal.cardExampleMolad", { month: monthName(n.month, false) });
    case "examplePrev":
      return t("rambam.cal.cardExamplePrev", { month: monthName(n.month, false) });
    case "tekufah":
      return t("rambam.cal.cardTekufah", {
        who: t(n.who === "shmuel" ? "rambam.cal.cardShmuel" : "rambam.cal.cardAda"),
        q: t(`rambam.cal.q.${QUARTER_KEYS[n.q] ?? "nisan"}`),
        year: year(n.year),
      });
    case "gap":
      return t("rambam.cal.cardGap", { year: year(n.year) });
  }
}

/** A card: the Hebrew name, what it is, the halacha, and the source chip (plan 5.5; SPEC-RAMBAM-MODEL 9.2). */
function Card(props: {
  id: AnyCardId;
  view: ReturnType<typeof sunView>;
  mview: MoonView | null;
  vview: VisView | null;
  cstate: CalState | null;
  /** A guess is open: a card does not show the moment the guess asks for (R5 audit S2). */
  hide?: boolean;
  onClose: () => void;
  onRead: (ids: string[]) => void;
}) {
  const { id, view, mview, vview, cstate, hide, onClose, onRead } = props;
  const { t, i18n } = useTranslation();
  const lang = useUi((s) => s.lang);
  const calCard = isCalCard(id);
  const visCard = !calCard && isVisCard(id);
  const moonCard = !calCard && !visCard && isMoonCard(id);
  const def = calCard ? CAL_CARDS[id] : visCard ? VIS_CARDS[id] : moonCard ? MOON_CARDS[id] : CARDS[id as keyof typeof CARDS];
  const enlarged = calCard || visCard ? false : moonCard ? (mview?.enlarged ?? false) : view.enlarged;
  const tag = calCard ? calCardTag(id) : visCard ? visCardTag(id) : moonCard ? moonCardTag(id, enlarged) : cardTag(id as keyof typeof CARDS, enlarged);
  const he = i18n.getFixedT("he")(`rambam.card.${id}.name`);
  let text: string;
  let value: string | null = null;
  if (calCard) {
    text = t(`rambam.card.${id}.text`);
    const cv = CAL_CARDS[id].value;
    if (cv && cstate) {
      const r = hide && (id === "tShmuel" || id === "tAda") ? "?" : cv(cstate);
      const figure =
        id === "tGap" && r !== null
          ? t("rambam.cal.gapValue", { days: iso(r), earlier: t(`rambam.cal.earlier.${cstate.tek.gapParts > 0 ? "ada" : cstate.tek.gapParts < 0 ? "shmuel" : "none"}`) })
          : r;
      // Each calendar card names what its figure is, by the point tapped (R5 audit S3–S4).
      if (figure !== null) value = t("rambam.cal.cardValue", { what: calWhat(id, cstate, t), value: iso(figure) });
    }
  } else if (visCard) {
    text = t(`rambam.card.${id}.text`);
    const vv = VIS_CARDS[id].value;
    if (vv && vview) {
      const r = vv(vview);
      value = r === null ? t("rambam.card.notComputed") : id === "verdict" ? t(`rambam.vis.verdict.${r}`) : r;
    }
  } else if (moonCard) {
    text = t(`rambam.card.${id}.text`, { closure: iso(mview ? (moonClosureText(mview) ?? "—") : "—") });
    if (id === "moonBody" && mview && !mview.ok) text = t("rambam.card.moonBody.textOutside");
    else if (id === "moonBody" && enlarged) text = t("rambam.card.moonBody.textEnlarged");
    const mv = MOON_CARDS[id].value;
    if (mv && mview) value = mv(mview) ?? t("rambam.card.notComputed");
  } else {
    const d = CARDS[id as keyof typeof CARDS];
    const closure = closureText(view);
    text = view.enlarged && d.enlargedText ? t(`rambam.card.${id}.textEnlarged`) : t(`rambam.card.${id}.text`, { closure: iso(closure ?? "") });
    if (d.value) value = d.value(view);
  }
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [onClose]);
  return (
    <div className="rambam-card" role="dialog" aria-modal="true" aria-labelledby="rambam-card-title" data-testid="rambam-card" data-card={id}>
      <header>
        <h3 id="rambam-card-title">
          <span lang="he" dir="rtl">
            {he}
          </span>
          {lang !== "he" && <> · {t(`rambam.card.${id}.name`)}</>}
        </h3>
        <button type="button" data-testid="rambam-card-close" aria-label={t("rambam.card.close")} onClick={onClose}>
          ×
        </button>
      </header>
      <p data-testid="card-text">{text}</p>
      {value !== null && <p data-testid="card-value">{calCard ? value : t("rambam.card.value", { value: iso(value) })}</p>}
      <p>
        {t("rambam.card.halacha", { ref: formatRef(def.ref, lang) })}{" "}
        <button type="button" className="linklike" data-testid="card-read" onClick={() => onRead(def.halachot)}>
          {t("rambam.card.readHalacha")}
        </button>
      </p>
      <div className={`rambam-chip chip-${tag}`} data-testid="source-chip">
        <span className={`tag tag-${tag}`}>
          <span aria-hidden="true">{SHAPE[tag]} </span>
          {t(`rambam.tag.${tag}`)}
        </span>
        <p>
          <b>{t("rambam.card.who")}:</b> {t(moonCard ? moonCardWhoKey(id, mview) : `rambam.card.${id}.who`)}
        </p>
        {"sizes" in def && def.sizes && (
          <p>
            <b>{t("rambam.card.sizes")}:</b> {t(`rambam.card.${id}.sizes`)}
          </p>
        )}
        {tag === "illustration" && <p>{t(moonCard ? "rambam.why.moonEnlarged" : "rambam.why.enlarged")}</p>}
      </div>
    </div>
  );
}

/** The source reader: the halachot in Hebrew, with the fresh English rendering in the English interface. */
function Reader({ ids, onClose }: { ids: string[]; onClose: () => void }) {
  const { t } = useTranslation();
  const lang = useUi((s) => s.lang);
  return (
    <div className="rambam-card rambam-reader" role="dialog" aria-modal="true" data-testid="rambam-reader">
      <header>
        <h3>{t("rambam.player.read", { ref: readerRef(ids, lang) })}</h3>
        <button type="button" data-testid="rambam-reader-close" aria-label={t("rambam.card.close")} onClick={onClose}>
          ×
        </button>
      </header>
      {ids.map((id) => {
        const h = halacha(id);
        const en = rendering(id);
        return (
          <div key={id} className="rambam-halacha">
            <p className="rambam-ref">
              <b>{formatRef(refOf(id), lang)}</b>
              {!h.proofread && <span className="rambam-unproofread"> · {t("rambam.player.notProofread")}</span>}
            </p>
            <blockquote lang="he" dir="rtl">
              {h.text}
            </blockquote>
            {lang === "en" && en && <p lang="en">{en}</p>}
          </div>
        );
      })}
      <p className="muted rambam-small">{t("rambam.player.attribution")}</p>
    </div>
  );
}
