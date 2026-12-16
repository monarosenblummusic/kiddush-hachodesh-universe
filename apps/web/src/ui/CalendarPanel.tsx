/**
 * "Months and years here" (JOURNEYS 5.2): a world's three clocks as three turning rings, one sentence, the
 * calendar lab's slider ("make them meet"), home beside it, a moon to pick, and the line at the foot.
 */
import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { MoonName } from "@khu/sky";
import { lessonFor, moonsFor, worldCalendar, type WorldCalendar } from "../world/calendarHere.ts";
import { useInstruments, usePlay, useUi, useWorldView } from "../state/stores.ts";
import { world as theWorld } from "../world/world.ts";

const iso = (s: string) => `⁦${s}⁩`;
const n = (x: number, d: number, lang: string) => iso(x.toLocaleString(lang === "he" ? "he-IL" : "en-US", { maximumFractionDigits: d, minimumFractionDigits: 0 }));

/** The three clocks, turning with the clock: the year outside, the month, the day inside. */
function Rings({ c, jd }: { c: WorldCalendar; jd: number }) {
  const { t } = useTranslation();
  const ring = (period: number, r: number, cls: string, label: string) => {
    const a = 2 * Math.PI * (((jd / period) % 1) + 1) - Math.PI / 2;
    return (
      <g className={cls} key={cls}>
        <circle cx="60" cy="60" r={r} className="cal-ring" />
        <circle cx={60 + r * Math.cos(a)} cy={60 + r * Math.sin(a)} r="4" className="cal-dot" />
        <title>{label}</title>
      </g>
    );
  };
  return (
    <svg viewBox="0 0 120 120" width="120" height="120" role="img" aria-label={[t("cal.ring.year"), c.month ? t("cal.ring.month") : null, t("cal.ring.day")].filter(Boolean).join(", ")} data-testid="cal-rings">
      {ring(c.yearDays, 54, "cal-year", t("cal.ring.year"))}
      {c.month && ring(c.month.days, 38, "cal-month", t("cal.ring.month"))}
      {ring(c.dayDays, 22, "cal-day", t("cal.ring.day"))}
    </svg>
  );
}

export function CalendarPanel() {
  const { t, i18n } = useTranslation();
  const world = useInstruments((s) => s.calendar);
  const set = useInstruments((s) => s.set);
  const mode = useUi((s) => s.mode);
  const jd = useWorldView((s) => s.jd);
  const [moonChoice, setMoon] = useState<MoonName | null>(null);
  const [years, setYears] = useState<number | null>(null);
  const [compare, setCompare] = useState(false);
  if (!world || mode !== "explore") return null;
  const lang = i18n.language;
  const moons = moonsFor(world);
  const moon = moonChoice && moons.includes(moonChoice) ? moonChoice : (moons[0] ?? null);
  const c = worldCalendar(world, moon);
  const unitDays = c.month ? c.month.days : c.dayDays;
  const perYear = c.month ? c.month.perYear : c.daysInYear;
  const best = (c.month ? c.month.cycles : c.dayCycles).filter((x) => x.years <= 60);
  const y = years ?? best.reduce((a, b) => (b.years <= 19 ? b : a), best[0]!).years;
  const whole = Math.max(1, Math.round(y * perYear));
  const left = y * c.yearDays - whole * unitDays;
  const isBest = best.some((x) => x.years === y && x.months === whole);
  const lesson = lessonFor(c);
  const home = worldCalendar("Earth", "Moon");
  const close = () => set({ calendar: null });
  return (
    <section className="calendar-panel" role="dialog" aria-label={t("cal.title", { world: t(`body.${world}`) })} data-testid="calendar">
      <header>
        <h2>{t("cal.title", { world: t(`body.${world}`) })}</h2>
        <button type="button" className="close" aria-label={t("cal.close")} data-testid="calendar-close" onClick={close}>
          ×
        </button>
      </header>
      {moons.length > 1 && (
        <label className="cal-moon">
          {t("cal.moon")}{" "}
          <select data-testid="cal-moon" value={moon ?? ""} onChange={(e) => (setMoon(e.target.value as MoonName), setYears(null))}>
            {moons.map((m) => (
              <option key={m} value={m}>
                {t(`body.${m}`)}
              </option>
            ))}
          </select>
        </label>
      )}
      <div className="cal-top">
        <Rings c={c} jd={jd} />
        <div>
          <p className="cal-sentence" data-testid="cal-sentence">
            {c.month
              ? t("cal.sentence", { days: n(c.daysInYear, 2, lang), months: n(c.month.perYear, 3, lang) })
              : t("cal.sentenceNoMoon", { days: n(c.daysInYear, c.daysInYear < 10 ? 3 : c.daysInYear < 20 ? 4 : 2, lang) })}
          </p>
          <p className="cal-periods">
            {c.month
              ? t("cal.periods", { year: n(c.yearDays, 3, lang), day: n(c.dayDays * 24, 3, lang), month: n(c.month.days, 4, lang) })
              : t("cal.periodsNoMoon", { year: n(c.yearDays, 3, lang), day: n(c.dayDays, 6, lang) })}
          </p>
          {c.month && <p className="cal-tag">{t("cal.monthTag")}</p>}
        </div>
      </div>
      {lesson && (
        <p className="cal-lesson" data-testid="cal-lesson">
          {t(lesson.key, Object.fromEntries(Object.entries(lesson.values).map(([k, v]) => [k, iso(v)])))}
        </p>
      )}
      <h3>{t("cal.meet")}</h3>
      <label className="cal-slider">
        {t("cal.years", { n: y })}
        <input type="range" min={1} max={60} value={y} data-testid="cal-years" onChange={(e) => setYears(Number(e.target.value))} />
      </label>
      <p className={`cal-left${isBest ? " cal-best" : ""}`} data-testid="cal-left">
        {t(c.month ? "cal.left" : "cal.daysOnly", { months: n(whole, 0, lang), days: n(whole, 0, lang), years: y, left: n(Math.round(left * 1e4) / 1e4, 4, lang) })}
        {" · "}
        {t(left > 0 ? "cal.short" : "cal.over")}
        {isBest && <> · {t("cal.best")}</>}
      </p>
      <div className="cal-bar" aria-hidden="true">
        <span style={{ inlineSize: `${Math.min(100, (100 * Math.abs(left)) / unitDays)}%` }} />
      </div>
      <label>
        <input type="checkbox" data-testid="cal-compare" checked={compare} onChange={(e) => setCompare(e.target.checked)} /> {t("cal.compare")}
      </label>
      {compare && (
        <p className="cal-home" data-testid="cal-home">
          {t("cal.home", { days: n(home.daysInYear, 2, lang), months: n(home.month!.perYear, 3, lang) })}
        </p>
      )}
      <p className="cal-foot">{t("cal.foot")}</p>
      {world === "Earth" && (
        <button
          type="button"
          data-testid="cal-play"
          onClick={() => {
            // U6: the Earth's three clocks in motion (Play the calendar), in place of this panel.
            usePlay.getState().set({ open: true, origin: usePlay.getState().origin ?? theWorld.clock.jd });
            close();
          }}
        >
          {t("play.open")}
        </button>
      )}
    </section>
  );
}
