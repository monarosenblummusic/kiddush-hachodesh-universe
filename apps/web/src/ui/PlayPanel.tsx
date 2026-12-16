/**
 * Play the calendar (U6, docs/U5-PLAN.md section 5): the panel. Play and pause, the speed, three counters, five
 * scenes, one line saying what just happened, "Stop at each event", and each scene's guess. The sky moves by the
 * real ephemeris; the counters count real events; the Hebrew months and the molad are the Rambam's calculation.
 */
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import type { TFunction } from "i18next";
import { PLANETS, ORBITAL_PERIOD_DAYS } from "@khu/ephemeris";
import { civilFromJd } from "@khu/time";
import { RATES, setRate, writeClock, type RateId } from "../world/clock.ts";
import { observerWorld, world } from "../world/world.ts";
import { orbitAt, startFlight } from "../world/observer.ts";
import { PlayCounters, hebrewYearOn } from "../world/playCalendar.ts";
import {
  MOLAD_MONTH_DAYS,
  SCENES,
  SCENE_TABLE,
  SceneWatcher,
  abovePole,
  cycleRows,
  lapsSince,
  realMonths,
  sceneStart,
  type SceneEvent,
  type SceneId,
} from "../world/playScenes.ts";
import {
  PLAY_CLOSED,
  usePlay,
  useSettings,
  useUi,
  useWorldView,
} from "../state/stores.ts";

const iso = (s: string) => `⁦${s}⁩`;
const PLAY_RATES: readonly RateId[] = ["hour", "day", "week", "month", "year"];
const num = (x: number, d: number, lang: string) =>
  iso(
    x.toLocaleString(lang === "he" ? "he-IL" : "en-GB", {
      maximumFractionDigits: d,
      minimumFractionDigits: d,
    }),
  );

/** A civil date in words, in the app's language. */
export function dateText(jd: number, lang: string): string {
  const c = civilFromJd(jd);
  const at = new Date(Date.UTC(2000, c.month - 1, c.day, 12));
  at.setUTCFullYear(c.year);
  return new Intl.DateTimeFormat(lang === "he" ? "he-IL" : "en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(at);
}

/** Days as "29 d 12 h 44 min". */
function dhm(days: number, t: TFunction): string {
  const totalMin = Math.round(days * 1440);
  return t("play.dhm", {
    d: Math.floor(totalMin / 1440),
    h: Math.floor((totalMin % 1440) / 60),
    m: totalMin % 60,
  });
}

/** What an event means, in one line. */
export function eventLine(
  e: SceneEvent | NonNullable<ReturnType<typeof usePlay.getState>["last"]>,
  t: TFunction,
): string {
  switch (e.kind) {
    case "sunset":
      return t("event.reachedSunset");
    case "newMoon":
      return t("event.reachedNewMoon");
    case "molad":
      return t("event.reachedMolad");
    case "season":
      return t(`play.season.${e.which ?? "march"}`);
    case "roshHashanah":
      return t("event.reachedRoshHashanah", { year: e.year });
    case "turn":
      return t("play.event.turn");
    case "noon":
      return t("play.event.noon");
    case "lap":
      return t("play.event.lap");
    case "perihelion":
      return t("play.event.perihelion");
    default:
      return "";
  }
}

/** Open a scene: plant its lines, set its moment and pace, fly to its view, and count from here. */
export function openScene(id: SceneId): boolean {
  const scene = SCENE_TABLE[id];
  const ref = sceneStart(id, world.clock.jd);
  const rate = RATES.find((r) => r.id === scene.rate)!.daysPerSecond;
  if (
    !writeClock(
      { ...setRate(world.clock, rate), jd: ref, playing: false },
      "panel",
    )
  )
    return false;
  if (scene.view) {
    const v = scene.view.pole ? { ...scene.view, ...abovePole(ref) } : scene.view;
    const target = orbitAt(
      v.focus,
      { distanceMeters: v.distanceMeters, azimuth: v.az, elevation: v.el },
      v.fov,
    );
    world.observer = startFlight(
      world.observer,
      target,
      observerWorld,
      world.clock.jd,
      performance.now(),
      useSettings.getState().reduceMotion,
    );
  }
  usePlay
    .getState()
    .set({
      scene: id,
      ref,
      origin: ref,
      last: null,
      guess: null,
      answered: false,
    });
  world.invalidate();
  return true;
}

/** What the panel watches before a scene is chosen: sunset in Jerusalem, the new Moon, the equinoxes and solstices. */
const FREE_PLAY = {
  kinds: ["sunset", "newMoon", "season"] as const,
  answer: null,
};

export function PlayPanel() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const mode = useUi((s) => s.mode);
  const p = usePlay();
  const { jd, rate, playing } = useWorldView();
  // On a phone the panel opens small (controls, counters, the line), so the scene stays in view.
  const [more, setMore] = useState(
    () =>
      typeof window === "undefined" ||
      !window.matchMedia?.("(max-width: 640px)").matches,
  );

  // Watch the clock for the scene's events: say what happened, and stop there if asked.
  useEffect(() => {
    if (!p.open || mode !== "explore") return;
    // With no scene chosen, "Stop at each event" stops at the calendar's own events (U6-AUDIT S4).
    const scene =
      p.scene === null ? FREE_PLAY : SCENE_TABLE[p.scene];
    if (scene.kinds.length === 0) return;
    const w = new SceneWatcher(scene.kinds, p.ref ?? world.clock.jd);
    w.seed(world.clock.jd);
    let raf = 0;
    const tick = () => {
      const ev = w.step(world.clock.jd);
      if (ev.length > 0) {
        const s = usePlay.getState();
        let shown = ev[ev.length - 1]!;
        if (s.stop && world.clock.playing) {
          shown = ev[0]!;
          if (writeClock({ jd: shown.jd, playing: false }, "panel")) {
            w.seed(shown.jd);
            world.invalidate();
          }
        }
        const answered =
          s.answered ||
          ev.some(
            (e) => e.kind === scene.answer && (!s.stop || e.jd <= shown.jd),
          );
        s.set({ last: shown, answered });
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [p.open, p.scene, p.ref, mode]);

  const counters = useMemo(
    () => (p.origin === null ? null : new PlayCounters(p.origin)),
    [p.origin],
  );
  if (!p.open || mode !== "explore") return null;
  const n = counters ? counters.at(jd) : { days: 0, months: 0, years: 0 };
  const rateIndex = PLAY_RATES.reduce((best, id, i) => {
    const d = (r: RateId) =>
      Math.abs(
        Math.log(RATES.find((x) => x.id === r)!.daysPerSecond / Math.abs(rate)),
      );
    return d(id) < d(PLAY_RATES[best]!) ? i : best;
  }, 0);
  const scene = p.scene ? SCENE_TABLE[p.scene] : null;
  const close = () => {
    usePlay.getState().set({ ...PLAY_CLOSED });
    world.invalidate();
  };
  const change = (patch: Parameters<typeof writeClock>[0]) => {
    if (writeClock(patch, "panel")) world.invalidate();
  };

  return (
    <section
      className="play-panel"
      role="dialog"
      aria-label={t("play.title")}
      data-testid="play-panel"
    >
      <header>
        <h2>{t("play.title")}</h2>
        <button
          type="button"
          className="close"
          aria-label={t("play.close")}
          data-testid="play-close"
          onClick={close}
        >
          ×
        </button>
      </header>
      <div className="play-controls">
        <button
          type="button"
          className="play-big"
          data-testid="play-toggle"
          onClick={() => change({ playing: !playing })}
        >
          {playing ? t("clock.pause") : t("clock.play")}
        </button>
        <label>
          <span className="sr-only">{t("clock.speed")}</span>
          <select
            data-testid="play-speed"
            aria-label={t("clock.speed")}
            value={PLAY_RATES[rateIndex]}
            onChange={(e) =>
              change(
                setRate(
                  world.clock,
                  RATES.find((r) => r.id === e.target.value)!.daysPerSecond,
                ),
              )
            }
          >
            {PLAY_RATES.map((r) => (
              <option key={r} value={r}>
                {t(`rate.${r}`)}
              </option>
            ))}
          </select>
        </label>
        <label>
          <input
            type="checkbox"
            data-testid="play-stop"
            checked={p.stop}
            disabled={scene !== null && scene.kinds.length === 0}
            onChange={(e) => p.set({ stop: e.target.checked })}
          />{" "}
          {t("play.stop")}
        </label>
      </div>
      <dl className="play-counters">
        <div>
          <dt>{t("play.days")}</dt>
          <dd data-testid="play-days">{iso(String(n.days))}</dd>
        </div>
        <div>
          <dt>{t("play.months")}</dt>
          <dd data-testid="play-months">{iso(String(n.months))}</dd>
        </div>
        <div>
          <dt>{t("play.years")}</dt>
          <dd data-testid="play-years">{iso(String(n.years))}</dd>
        </div>
      </dl>
      <p className="play-now" data-testid="play-now" aria-live="polite">
        {p.last ? (
          <>
            {eventLine(p.last, t)} · {dateText(p.last.jd, lang)} ·{" "}
            <span data-tag={p.last.tag}>
              {t(p.last.tag === "rambam" ? "tag.rambam" : "tag.real")}
            </span>
          </>
        ) : scene ? (
          t("play.watch")
        ) : (
          t("play.choose")
        )}
      </p>
      <button
        type="button"
        className="play-more"
        data-testid="play-more"
        aria-expanded={more}
        onClick={() => setMore(!more)}
      >
        {t(more ? "play.less" : "play.more")}
      </button>
      {more && (
        <>
          <p className="play-from">
            {p.origin !== null &&
              t("play.from", { date: dateText(p.origin, lang) })}{" "}
            <button
              type="button"
              data-testid="play-reset"
              onClick={() => p.set({ origin: world.clock.jd })}
            >
              {t("play.reset")}
            </button>
          </p>
          <nav className="play-scenes" aria-label={t("play.scenes")}>
            {SCENES.map((id) => (
              <button
                key={id}
                type="button"
                data-testid={`play-scene-${id}`}
                aria-pressed={p.scene === id}
                onClick={() => openScene(id)}
              >
                {t(`play.scene.${id}.title`)}
              </button>
            ))}
          </nav>
          {scene && <SceneBody id={scene.id} />}
        </>
      )}
    </section>
  );
}

/** A scene's words: what is drawn, the guess, the answer once its event has come, and the scene's own table. */
function SceneBody({ id }: { id: SceneId }) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const p = usePlay();
  const jd = useWorldView((s) => s.jd);
  const scene = SCENE_TABLE[id];
  const laps =
    id === 5 && p.ref !== null
      ? PLANETS.map((pl) => ({ pl, n: lapsSince(pl, p.ref!, jd) }))
      : [];
  const answered =
    p.answered ||
    (id === 5 && laps.some((l) => l.pl === "Mercury" && l.n >= 1));
  return (
    <div className="play-scene" data-testid={`play-body-${id}`}>
      <p>{t(`play.scene.${id}.intro`)}</p>
      <div className="play-guess" data-testid="play-guess">
        <p>{t(`play.scene.${id}.guess.q`)}</p>
        {p.guess === null ? (
          <div className="play-options">
            {scene.options.map((o) => (
              <button
                key={o}
                type="button"
                data-testid={`play-guess-${o}`}
                onClick={() => p.set({ guess: o })}
              >
                {t(`play.scene.${id}.guess.${o}`)}
              </button>
            ))}
          </div>
        ) : (
          <p data-testid="play-guessed">
            {t("play.yourGuess", { g: t(`play.scene.${id}.guess.${p.guess}`) })}{" "}
            {!answered && t("play.pressPlay")}
          </p>
        )}
        {p.guess !== null && answered && (
          <p className="play-answer" data-testid="play-answer">
            {t(`play.scene.${id}.answer`)}
          </p>
        )}
      </div>
      {id === 2 && <MonthStrip />}
      {id === 4 && <CycleRows />}
      {id === 5 && (
        <table className="play-laps" data-testid="play-laps">
          <thead>
            <tr>
              <th>{t("play.lapsPlanet")}</th>
              <th>{t("play.laps")}</th>
              <th>{t("play.lapYear")}</th>
            </tr>
          </thead>
          <tbody>
            {laps.map(({ pl, n }) => (
              <tr key={pl}>
                <td>{t(`body.${pl}`)}</td>
                <td data-testid={`play-laps-${pl}`}>{iso(String(n))}</td>
                <td>
                  {ORBITAL_PERIOD_DAYS[pl] < 1000
                    ? t("play.lapDays", {
                        n: num(ORBITAL_PERIOD_DAYS[pl], 0, lang),
                      })
                    : t("play.lapYears", {
                        n: num(ORBITAL_PERIOD_DAYS[pl] / 365.25, 1, lang),
                      })}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {(id === 1 || id === 3 || id === 5) && (
        <p className="play-key">{t(`play.scene.${id}.key`)}</p>
      )}
    </div>
  );
}

/** Scene 2: twelve real months beside the molad's one length. */
function MonthStrip() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const ref = usePlay((s) => s.ref);
  const months = useMemo(
    () => (ref === null ? [] : realMonths(ref - 0.5, 12)),
    [ref],
  );
  const lo = 29.2;
  const hi = 29.9;
  const x = (d: number) => `${((d - lo) / (hi - lo)) * 100}%`;
  return (
    <div className="play-months" data-testid="play-month-strip">
      <h3>{t("play.strip.title")}</h3>
      <ul>
        {months.map((m) => (
          <li key={m.start}>
            <span>{dateText(m.start, lang)}</span>{" "}
            <span className="len">{iso(dhm(m.days, t))}</span>
            <span className="bar" aria-hidden="true">
              <span className="tick" style={{ insetInlineStart: x(m.days) }} />
              <span
                className="molad"
                style={{ insetInlineStart: x(MOLAD_MONTH_DAYS) }}
              />
            </span>
          </li>
        ))}
      </ul>
      <p>
        {t("play.strip.molad")} ·{" "}
        <span data-tag="rambam">{t("tag.rambam")}</span>
      </p>
      <p className="play-tagline">
        {t("play.strip.real")} · <span data-tag="real">{t("tag.real")}</span>
      </p>
    </div>
  );
}

/** Scene 4: the nineteen years of the cycle that holds the clock's Hebrew year, one row a year, and the jar. */
function CycleRows() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const jd = useWorldView((s) => s.jd);
  const hy = hebrewYearOn(Math.floor(jd + 0.5));
  const rows = useMemo(() => cycleRows(hy), [hy]);
  const [shown, setShown] = useState(0);
  const [running, setRunning] = useState(false);
  const set = usePlay((s) => s.set);
  useEffect(() => {
    if (!running) return;
    if (shown >= 19) {
      setRunning(false);
      return;
    }
    const id = setTimeout(() => setShown((k) => Math.min(19, k + 1)), 700);
    return () => clearTimeout(id);
  }, [running, shown]);
  useEffect(() => {
    if (shown > 0) set({ answered: true });
  }, [shown, set]);
  const last = shown > 0 ? rows[shown - 1]! : null;
  const jarMax = 32;
  const level = last ? Math.max(0, last.jar) : 0;
  const maxShort = 12.5;
  return (
    <div className="play-cycle" data-testid="play-cycle">
      <div className="play-cycle-buttons">
        <button
          type="button"
          data-testid="play-next-year"
          disabled={shown >= 19}
          onClick={() => setShown((k) => Math.min(19, k + 1))}
        >
          {t("play.cycle.next")}
        </button>
        <button
          type="button"
          data-testid="play-run-cycle"
          disabled={shown >= 19 || running}
          onClick={() => setRunning(true)}
        >
          {t("play.cycle.run")}
        </button>
        <button
          type="button"
          data-testid="play-cycle-reset"
          disabled={shown === 0}
          onClick={() => (setShown(0), setRunning(false))}
        >
          {t("play.cycle.reset")}
        </button>
      </div>
      <div className="play-cycle-body">
        <ol className="play-rows" data-testid="play-rows">
          {rows.slice(0, shown).map((r) => (
            <li key={r.year} data-leap={r.months === 13 ? "1" : "0"}>
              <span className="row-label">
                {t(r.months === 13 ? "play.cycle.rowLeap" : "play.cycle.row", {
                  place: r.place,
                  year: r.year,
                  days: r.days,
                })}
              </span>
              <span className="row-bar" aria-hidden="true">
                <span
                  style={{
                    inlineSize: `${Math.min(100, (Math.abs(r.short) / maxShort) * 100)}%`,
                  }}
                  className={r.short >= 0 ? "short" : "over"}
                />
              </span>
              <span className="row-short">
                {t(r.short >= 0 ? "play.cycle.short" : "play.cycle.over", {
                  n: num(Math.abs(r.short), 1, lang),
                })}
              </span>
            </li>
          ))}
        </ol>
        <svg
          viewBox="0 0 60 120"
          width="60"
          height="120"
          role="img"
          aria-label={t("play.cycle.jar")}
          data-testid="play-jar"
        >
          <rect
            x="10"
            y="6"
            width="40"
            height="108"
            rx="5"
            fill="none"
            stroke="currentColor"
            strokeOpacity="0.6"
          />
          <rect
            x="11"
            y={6 + 108 - (Math.min(level, jarMax) / jarMax) * 108}
            width="38"
            height={(Math.min(level, jarMax) / jarMax) * 108}
            fill="#7fb0ff"
            fillOpacity="0.6"
          />
        </svg>
      </div>
      {last && (
        <>
          <p data-testid="play-jar-level">
            {last.jar > -0.05 // a jar that rounds to 0.0 is empty, not "0.0 days over" (re-audit R11)
              ? t("play.cycle.jarLevel", { n: num(Math.max(0, last.jar), 1, lang) })
              : t("play.cycle.jarOver", { n: num(-last.jar, 1, lang) })}
          </p>
          <p data-testid="play-pesach">
            {t(
              last.pesach >= 0
                ? "play.cycle.pesachAfter"
                : "play.cycle.pesachBefore",
              { year: last.year, n: num(Math.abs(last.pesach), 0, lang) },
            )}{" "}
            {t(
              last.pesachNoLeap >= 0
                ? "play.cycle.noLeapAfter"
                : "play.cycle.noLeapBefore",
              { n: num(Math.abs(last.pesachNoLeap), 0, lang) },
            )}
          </p>
        </>
      )}
      <p className="play-tagline">
        {t("play.cycle.foot")} ·{" "}
        <span data-tag="rambam">{t("tag.rambam")}</span>
      </p>
    </div>
  );
}
