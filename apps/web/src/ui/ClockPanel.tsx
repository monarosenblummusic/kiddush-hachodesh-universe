import { useEffect, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import type { TFunction } from "i18next";
import { civilFromJd, formatCivilDate, jdFromDate } from "@khu/time";
import { RATES, clampJd, setRate, writeClock } from "../world/clock.ts";
import { world } from "../world/world.ts";
import { setLightTime } from "../world/lightTime.ts";
import { DEEP_MAX_YEARS, writeDeepYears } from "../world/deepTime.ts";
import { useInstruments, useSettings, useUi, useWorldView } from "../state/stores.ts";
import { formatDateInput, parseDateInput } from "./dateInput.ts";
import { hebrewJump } from "./hebrewJump.ts";
import { isLeap, monthOrder } from "@khu/calendar";
import { EVENT_KINDS, type EventKind, type PlayEvent } from "../world/playCalendar.ts";
import { goToNext } from "../world/nextEvent.ts";

const pad2 = (n: number) => String(n).padStart(2, "0");

function changeClock(f: (c: typeof world.clock) => typeof world.clock) {
  if (writeClock(f(world.clock), "panel")) world.invalidate();
}

export function ClockPanel() {
  const { t } = useTranslation();
  const { jd, rate, playing } = useWorldView();
  const settings = useSettings();
  // In the Calculator the sky is pinned to the evening being calculated (ARCHITECTURE 6.4).
  const pinned = useUi((s) => s.mode) === "calculator";
  const explore = useUi((s) => s.mode) === "explore";
  const clouds = useInstruments((s) => s.clouds);
  const setInstruments = useInstruments((s) => s.set);
  const seenPublished = useWorldView((s) => s.link?.lt === true) && !pinned;
  // The published link catches up a frame later; until then the box shows what was just chosen.
  const [seenChosen, setSeenChosen] = useState<boolean | null>(null);
  useEffect(() => setSeenChosen(null), [seenPublished]);
  const seenOn = !pinned && (seenChosen ?? seenPublished);
  const [text, setText] = useState<string | null>(null);
  const [bad, setBad] = useState(false);
  const [hDay, setHDay] = useState("1");
  const [hMonth, setHMonth] = useState("7");
  const [hYear, setHYear] = useState("5787");
  const [hError, setHError] = useState<string | null>(null);
  const [nextKind, setNextKind] = useState<EventKind>("sunset");
  const [reached, setReached] = useState<PlayEvent | null>(null);
  const hYearNum = Number(hYear);
  const hMonths = monthOrder(Number.isInteger(hYearNum) && hYearNum >= 1 && hYearNum <= 9999 ? hYearNum : 5787);
  const monthName = (m: number) => t(m === 12 && isLeap(Number.isInteger(hYearNum) && hYearNum >= 1 ? hYearNum : 5787) ? "calc.month.12leap" : `calc.month.${m}`);

  const submitHebrew = (e: FormEvent) => {
    e.preventDefault();
    if (pinned) return;
    const r = hebrewJump(hYearNum, Number(hMonth), Number(hDay));
    if (r.kind !== "ok") {
      setHError(r.kind === "bad" ? t("calc.badHebrew") : t("clock.hebrewOutOfRange"));
      return;
    }
    setHError(null);
    setText(null);
    changeClock((k) => ({ ...k, jd: clampJd(r.jd), playing: false }));
  };

  const c = civilFromJd(jd);
  const rateIndex = RATES.reduce((best, r, i) => (Math.abs(Math.log(r.daysPerSecond / Math.abs(rate))) < Math.abs(Math.log(RATES[best]!.daysPerSecond / Math.abs(rate))) ? i : best), 0);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (pinned) return;
    const v = parseDateInput(text ?? formatDateInput(jd));
    if (v === null) {
      setBad(true);
      return;
    }
    setBad(false);
    setText(null);
    changeClock((k) => ({ ...k, jd: clampJd(v) }));
  };

  return (
    <section className="clock" aria-label={t("clock.speed")}>
      <div className="readout" data-testid="clock-readout">
        <span className="date" data-testid="clock-date">
          {formatCivilDate({ ...c, calendar: "gregorian" })}
        </span>{" "}
        <span className="time">
          {pad2(c.hour)}:{pad2(c.minute)}:{pad2(Math.floor(c.second))} {t("clock.ut")}
        </span>{" "}
        <span className="cal">{t(c.calendar === "julian" ? "clock.julian" : "clock.gregorian")}</span>{" "}
        <span className="jd">
          {t("clock.jd")} {jd.toFixed(5)}
        </span>
        {rate < 0 && <span className="backwards"> · {t("clock.backwards")}</span>}
      </div>
      {reached && !pinned && Math.abs(reached.jd - jd) < 1e-6 && (
        <p className="next-reached" data-testid="clock-next-reached">
          {reachedText(reached, t)} · <span data-tag={reached.tag}>{t(reached.tag === "rambam" ? "tag.rambam" : "tag.real")}</span>
        </p>
      )}
      {pinned && (
        <p className="pinned" data-testid="clock-pinned">
          {t("clock.pinned")}
        </p>
      )}
      <div className="row">
        <button
          type="button"
          data-testid="clock-direction"
          disabled={pinned}
          aria-pressed={rate < 0}
          onClick={() => changeClock((k) => ({ ...k, rate: -k.rate }))}
        >
          {rate < 0 ? t("clock.forward") : t("clock.reverse")}
        </button>
        <button
          type="button"
          data-testid="clock-play"
          disabled={pinned}
          onClick={() => changeClock((k) => ({ ...k, playing: !k.playing }))}
        >
          {playing ? t("clock.pause") : t("clock.play")}
        </button>
        <button
          type="button"
          data-testid="clock-now"
          disabled={pinned}
          onClick={() => changeClock((k) => ({ ...k, jd: jdFromDate(new Date()) }))}
        >
          {t("clock.now")}
        </button>
        <span className="next-event">
          <label>
            <span className="sr-only">{t("clock.next")}</span>
            <select data-testid="clock-next-kind" disabled={pinned} aria-label={t("clock.next")} value={nextKind} onChange={(e) => setNextKind(e.target.value as EventKind)}>
              {EVENT_KINDS.map((k) => (
                <option key={k} value={k}>
                  {t(`event.${k}`)}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            data-testid="clock-next"
            disabled={pinned}
            title={t("clock.nextHint")}
            onClick={() => {
              // Reads world.clock.jd, not the published jd, which lags a frame on quick presses.
              const e = goToNext(nextKind, "panel");
              setReached(e);
              if (e) world.invalidate();
            }}
          >
            {t("clock.nextGo")}
          </button>
        </span>
        <label className="speed">
          <span>{t("clock.speed")}</span>
          <select
            data-testid="clock-speed"
            disabled={pinned}
            value={RATES[rateIndex]!.id}
            onChange={(e) => {
              const r = RATES.find((x) => x.id === e.target.value)!;
              changeClock((k) => setRate(k, r.daysPerSecond));
            }}
          >
            {RATES.map((r) => (
              <option key={r.id} value={r.id}>
                {t(`rate.${r.id}`)}
              </option>
            ))}
          </select>
        </label>
      </div>
      <form className="row" onSubmit={submit}>
        <label className="dateinput">
          <span>{t("clock.date")}</span>
          <input
            data-testid="clock-input"
            disabled={pinned}
            dir="ltr"
            inputMode="numeric"
            title={t("clock.dateHint")}
            aria-invalid={bad}
            value={text ?? formatDateInput(jd)}
            onChange={(e) => {
              setText(e.target.value);
              setBad(false);
            }}
            onBlur={() => {
              // Leaving the field unchanged lets it follow the running clock again.
              if (text === formatDateInput(jd)) setText(null);
            }}
          />
        </label>
        <button type="submit" data-testid="clock-go" disabled={pinned}>
          {t("clock.go")}
        </button>
        {bad && (
          <span role="alert" className="error">
            {t("clock.badDate")}
          </span>
        )}
      </form>
      <form className="row" onSubmit={submitHebrew}>
        <span className="hjump-label">{t("clock.hebrewDate")}</span>
        <label>
          <span className="sr-only">{t("calc.day")}</span>
          <input data-testid="hjump-day" inputMode="numeric" size={2} disabled={pinned} aria-label={t("calc.day")} value={hDay} onChange={(e) => setHDay(e.target.value)} />
        </label>
        <select data-testid="hjump-month" disabled={pinned} aria-label={t("calc.monthLabel")} value={hMonth} onChange={(e) => setHMonth(e.target.value)}>
          {hMonths.map((m) => (
            <option key={m} value={m}>
              {monthName(m)}
            </option>
          ))}
        </select>
        <input data-testid="hjump-year" inputMode="numeric" size={4} disabled={pinned} aria-label={t("calc.year.label")} value={hYear} onChange={(e) => setHYear(e.target.value)} />
        <button type="submit" data-testid="hjump-go" disabled={pinned} title={t("clock.hebrewHint")}>
          {t("clock.go")}
        </button>
        {hError && (
          <span role="alert" className="error" data-testid="hjump-error">
            {hError}
          </span>
        )}
      </form>
      <div className="row settings">
        <label>
          <input type="checkbox" checked={settings.trueScale} onChange={(e) => { settings.set({ trueScale: e.target.checked }); world.invalidate(); }} />{" "}
          {t("settings.trueScale")}
        </label>
        <label>
          <input
            type="checkbox"
            data-testid="light-time"
            checked={seenOn}
            disabled={pinned}
            onChange={(e) => {
              // Light-time (ARCHITECTURE 3.3): changes what is drawn, never the clock. Off in the Calculator (3.1).
              world.observer = setLightTime(world.observer, e.target.checked ? "seen" : "now");
              setSeenChosen(e.target.checked);
              world.invalidate();
            }}
          />{" "}
          {t("settings.lightTime")}
        </label>
        <label>
          <input type="checkbox" checked={settings.reduceMotion} onChange={(e) => settings.set({ reduceMotion: e.target.checked })} />{" "}
          {t("settings.reduceMotion")}
        </label>
        <label>
          <input type="checkbox" data-testid="lines" checked={settings.lines} onChange={(e) => { settings.set({ lines: e.target.checked }); world.invalidate(); }} />{" "}
          {t("settings.lines")}
        </label>
        {explore && (
          // V3 D2: the Earth's clouds, off by default. In this row, which scrolls sideways on a phone, and not in the
          // switches over the sky, where a fourth switch covered the Thread's end on CI's wider fonts.
          <label>
            <input
              type="checkbox"
              data-testid="clouds-toggle"
              checked={clouds}
              onChange={(e) => {
                setInstruments({ clouds: e.target.checked });
                world.invalidate();
              }}
            />{" "}
            {t("settings.clouds")}
          </label>
        )}
        <DeepDial pinned={pinned} />
      </div>
    </section>
  );
}

/** What the Next button reached, in words. */
function reachedText(e: PlayEvent, t: TFunction): string {
  switch (e.kind) {
    case "sunset":
      return t("event.reachedSunset");
    case "newMoon":
      return t("event.reachedNewMoon");
    case "molad":
      return t("event.reachedMolad");
    case "season":
      return t(`event.${e.which ?? "march"}`);
    case "roshHashanah":
      return t("event.reachedRoshHashanah", { year: e.year });
  }
}

/** Deep time (ARCHITECTURE 3.2): a second dial that moves only the stars, by up to ±200,000 years. Off in the Calculator. */
function DeepDial({ pinned }: { pinned: boolean }) {
  const { t, i18n } = useTranslation();
  const years = useWorldView((s) => s.deepYears ?? 0);
  const set = (y: number) => {
    if (writeDeepYears(y, "panel")) world.invalidate();
  };
  const n = `\u2066${Math.abs(years).toLocaleString(i18n.language === "he" ? "he-IL" : "en-GB")}\u2069`;
  return (
    <span className="deep">
      <label>
        {t("clock.deep")}{" "}
        <input
          type="range"
          data-testid="deep-time"
          min={-DEEP_MAX_YEARS}
          max={DEEP_MAX_YEARS}
          step={1000}
          disabled={pinned}
          value={years}
          onChange={(e) => set(Number(e.target.value))}
        />
      </label>{" "}
      {/* A span, not <output>: <output> is a role="status" and would answer for the tap menu's own status line. */}
      <span data-testid="deep-time-value">{years === 0 ? t("clock.deepToday") : t(years > 0 ? "clock.deepAhead" : "clock.deepAgo", { n })}</span>
      {years !== 0 && (
        <button type="button" data-testid="deep-time-reset" disabled={pinned} onClick={() => set(0)}>
          {t("clock.deepReset")}
        </button>
      )}
    </span>
  );
}
