/**
 * Calculator mode (ARCHITECTURE 6.4, PLAN): any Hebrew or civil date → the molad, the year's structure,
 * the tekufot, and the Rambam's visibility calculation step by step (SPEC-RAMBAM). The sky is pinned to
 * the evening being calculated: 20 minutes after sunset in Jerusalem (ARCHITECTURE 8).
 */
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { JDN_OF_EDAY_0, isLeap, monthLength, monthOrder, splitChalakim, type Month, type VisibilityResult } from "@khu/calendar";
import { civilFromJd, civilFromJdn, formatHebrewNumber } from "@khu/time";
import { useCalculator, useUi } from "../../state/stores.ts";
import { world } from "../../world/world.ts";
import { lockClock, unlockClock } from "../../world/clock.ts";
import { parseDateInput } from "../../ui/dateInput.ts";
import { RAMBAM_MAX_N, type HebrewDate } from "../../url.ts";
import { useRambamNav } from "../rambam/nav.ts";
import { formatAngle, formatChalakimTime } from "./format.ts";
import { calculatorModel, hebrewFromCivil, signOf, type CalculatorModel, type Step } from "./model.ts";
import { pinTarget, type Pin } from "./pin.ts";

const p2 = (n: number) => String(n).padStart(2, "0");

/**
 * Pin the clock to 20 minutes after sunset in Jerusalem on the evening that begins the date, stop it, and hold
 * it there (ARCHITECTURE 3.1). With no evening to pin, it is held where it is.
 */
function pinClock(eday: number): Pin["kind"] {
  const p = pinTarget(eday);
  lockClock("calculator", p.kind === "pinned" ? p.jd : world.clock.jd);
  world.invalidate();
  return p.kind;
}

/** The Rambam section at this evening (RAMBAM-SECTION-PLAN 4; ARCHITECTURE 8): Unit D, or Unit F, the sighting (R4). */
/** Unit F opens at its fifth beat (17:13–14), where every step of the sighting is worked for the evening. */
const VIS_STEPS_BEAT = 4;

function openRambamEvening(n: number, unit: "d" | "f" = "d"): void {
  useRambamNav.getState().set({ unit, n, step: unit === "f" ? VIS_STEPS_BEAT : 0 });
  useUi.getState().setMode("rambam");
}

function todayHebrew(): HebrewDate {
  return hebrewFromCivil(civilFromJd(world.clock.jd));
}

export function CalculatorPanel() {
  const { t } = useTranslation();
  const lang = useUi((s) => s.lang);
  const hdate = useCalculator((s) => s.hdate);
  const setDate = useCalculator((s) => s.setDate);
  const pin = useCalculator((s) => s.pin);
  const setPin = useCalculator((s) => s.setPin);

  useEffect(() => {
    if (!hdate) setDate(todayHebrew());
  }, [hdate, setDate]);

  // A date the model cannot build must not take the whole app down (Phase 2 audit F1).
  const model = useMemo((): CalculatorModel | "failed" | null => {
    if (!hdate) return null;
    try {
      return calculatorModel(hdate);
    } catch {
      return "failed";
    }
  }, [hdate]);
  useEffect(() => {
    if (model && model !== "failed") setPin(pinClock(model.date.eday));
    else setPin(null);
  }, [model, setPin]);
  useEffect(() => () => setPin(null), [setPin]);
  useEffect(() => () => unlockClock("calculator"), []);

  if (!model || !hdate) return null;
  if (model === "failed") {
    return (
      <aside className="calc" data-testid="calculator" aria-label={t("mode.calculator")}>
        <DateForm hdate={hdate} onDate={setDate} monthName={(y, m) => t(m === 12 && isLeap(y) ? "calc.month.12leap" : `calc.month.${m}`)} />
        <p role="alert" className="error">
          {t("calc.failed")}
        </p>
      </aside>
    );
  }

  /* ---------- formatting with i18n ---------- */
  const num = (n: number) => (lang === "he" ? formatHebrewNumber(n) : String(n));
  const monthName = (y: number, m: number) => t(m === 12 && isLeap(y) ? "calc.month.12leap" : `calc.month.${m}`);
  const hebrewDate = (h: HebrewDate | null) => (h ? `${num(h.d)} ${monthName(h.y, h.m)} ${num(h.y)}` : t("calc.beforeYear1"));
  const weekday = (eday: number) => t(`calc.weekday.${((eday % 7) + 7) % 7}`);
  const civil = (jdn: number) => {
    const c = civilFromJdn(jdn);
    const s = `${String(c.year).padStart(4, "0")}-${p2(c.month)}-${p2(c.day)}`;
    return c.calendar === "julian" ? `${s} ${t("calc.julian")}` : s;
  };
  const civilTime = (jd: number) => {
    const c = civilFromJd(jd);
    return `${civil(Math.floor(jd + 0.5))} ${p2(c.hour)}:${p2(c.minute)} ${t("clock.ut")}`;
  };

  const v = model.visibility;
  const y = model.year;

  return (
    <aside className="calc" data-testid="calculator" aria-label={t("mode.calculator")}>
      <DateForm hdate={hdate} onDate={setDate} monthName={monthName} />

      <section>
        <h2 data-testid="calc-hebrew-date">
          {hebrewDate(hdate)} · {weekday(model.date.eday)}
        </h2>
        <p className="muted">
          {t("calc.beginsEvening", { date: civil(model.date.jdn - 1) })} · {t("calc.daytime", { date: civil(model.date.jdn) })}
        </p>
        {pin && (
          <p data-testid="calc-pin" className={pin === "pinned" ? "muted" : "warn"} role={pin === "pinned" ? undefined : "status"}>
            {t(`calc.pin.${pin}`)}
          </p>
        )}
      </section>

      <section>
        <h3>{t("calc.molad.title")}</h3>
        <p data-testid="calc-molad">
          {t("calc.molad.of", { month: monthName(hdate.y, hdate.m) })}: <b dir="ltr">{model.molad.sign}</b> ·{" "}
          {t("calc.molad.reading", {
            weekday: weekday(splitChalakim(model.molad.t).day),
            hours: splitChalakim(model.molad.t).hours,
            chalakim: splitChalakim(model.molad.t).chalakim,
          })}
        </p>
        <p className="muted">
          {t("calc.molad.civil", { time: civilTime(model.molad.jd) })} <span className="src">{t("calc.src", { ref: "6:3, 6:8" })}</span>
        </p>
        <p className="note">{t("calc.molad.meridian")}</p>
      </section>

      <section>
        <h3>{t("calc.year.title", { year: num(y.year) })}</h3>
        <p data-testid="calc-year-length">
          {t("calc.year.summary", {
            length: y.length,
            type: t(`calc.yearType.${y.type}`),
            leap: t(y.leap ? "calc.year.leap" : "calc.year.regular"),
          })}{" "}
          <span className="src">{t("calc.src", { ref: "8:5–10" })}</span>
        </p>
        <p>
          {t("calc.year.rh", { weekday: weekday(y.roshHashanah.eday), date: civil(y.roshHashanah.eday + JDN_OF_EDAY_0) })}{" "}
          {y.roshHashanah.rules.length === 0
            ? t("calc.year.noDechiyah")
            : t("calc.year.dechiyot", { rules: y.roshHashanah.rules.map((r) => t(`calc.dechiyah.${r}`)).join(", ") })}{" "}
          <span className="src">{t("calc.src", { ref: "7:1–6" })}</span>
        </p>
        <table data-testid="calc-months">
          <thead>
            <tr>
              <th>{t("calc.table.month")}</th>
              <th>{t("calc.table.firstDay")}</th>
              <th>{t("calc.table.days")}</th>
              <th>{t("calc.table.molad")}</th>
            </tr>
          </thead>
          <tbody>
            {y.months.map((mo) => (
              <tr key={mo.m} aria-current={mo.m === hdate.m ? "true" : undefined}>
                <td>{monthName(y.year, mo.m)}</td>
                <td>
                  {weekday(mo.firstEday)} {civil(mo.firstEday + JDN_OF_EDAY_0)}
                </td>
                <td>{mo.length}</td>
                <td dir="ltr">{formatChalakimTime(mo.molad)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section>
        <h3>{t("calc.tekufot.title")}</h3>
        <table data-testid="calc-tekufot">
          <thead>
            <tr>
              <th>{t("calc.table.tekufah")}</th>
              <th>{t("calc.tekufot.shmuel")}</th>
              <th>{t("calc.tekufot.ada")}</th>
            </tr>
          </thead>
          <tbody>
            {model.tekufot.shmuel.map((s, i) => {
              const a = model.tekufot.ada[i]!;
              return (
                <tr key={s.q}>
                  <td>{t(`calc.tekufot.q${s.q}`)}</td>
                  <td>
                    <span dir="ltr">{s.sign}</span> · {hebrewDate(s.hebrew)}
                  </td>
                  <td>
                    <span dir="ltr">
                      {a.sign} +{a.regaim}r
                    </span>{" "}
                    · {hebrewDate(a.hebrew)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className="muted">
          {t("calc.tekufot.talUmatar", { date: civil(model.talUmatar.eveningJdn) })} <span className="src">{t("calc.src", { ref: "9:3, 10:3" })}</span>
        </p>
        {model.birkatHachamah && (
          <p data-testid="calc-birkat">{t("calc.tekufot.birkat", { date: civil(model.birkatHachamah.eday + JDN_OF_EDAY_0) })}</p>
        )}
        <p className="note">{t("calc.tekufot.note")}</p>
      </section>

      <section>
        <h3>{t("calc.vis.title")}</h3>
        {v.kind === "beforeEpoch" ? (
          <p data-testid="calc-before-epoch">{t("calc.vis.beforeEpoch")}</p>
        ) : (
          <>
            <p data-testid="calc-verdict" className={`verdict verdict-${v.result.verdict}`}>
              {t(`calc.verdict.${v.result.verdict}`)} — {t(`calc.stageText.${v.result.stage}`)}
            </p>
            {v.result.N <= RAMBAM_MAX_N && (
              <p>
                <button type="button" className="linklike" data-testid="calc-rambam-frame" onClick={() => openRambamEvening(v.result.N)}>
                  {t("calc.rambamFrame")}
                </button>
                {" · "}
                <button type="button" className="linklike" data-testid="calc-rambam-visibility" onClick={() => openRambamEvening(v.result.N, "f")}>
                  {t("calc.rambamVisibility")}
                </button>
              </p>
            )}
            <table className="steps">
              <thead>
                <tr>
                  <th>{t("calc.table.step")}</th>
                  <th>{t("calc.table.value")}</th>
                  <th>{t("calc.table.source")}</th>
                </tr>
              </thead>
              <tbody>
                {v.steps.map((s) => (
                  <tr key={s.id} data-testid={`step-${s.id}`}>
                    <th scope="row">{t(`calc.step.${s.id}`)}</th>
                    <td>
                      <StepValue step={s} result={v.result} />
                    </td>
                    <td className="src">{s.source}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="note">{t("calc.vis.note")}</p>
          </>
        )}
      </section>
    </aside>
  );
}

function StepValue({ step, result }: { step: Step; result: VisibilityResult }) {
  const { t } = useTranslation();
  const where = step.id === "trueSun" ? result.trueSunMin : step.id === "trueMoon" ? result.trueMoonMin : undefined;
  if (step.id === "moonSign") return <>{t(`calc.sign.${step.value}`)}</>;
  if (step.id === "stage") return <>{t(`calc.stage.${step.value}`)}</>;
  if (step.id === "verdict") return <>{t(`calc.verdict.${step.value}`)}</>;
  const lat = step.id === "lat1" || step.id === "lat2";
  return (
    <>
      <bdi dir="ltr">{step.value}</bdi>
      {lat && step.value !== "0°00′" && <> {t(step.value.startsWith("−") ? "calc.south" : "calc.north")}</>}
      {step.detail && (
        <span className="muted">
          {" "}
          (<bdi dir="ltr">{step.detail}</bdi>)
        </span>
      )}
      {where !== undefined && (
        <span className="muted">
          {" "}
          {t("calc.inSign", { pos: formatAngle(signOf(where).within, { seconds: false }), sign: t(`calc.sign.${signOf(where).sign}`) })}
        </span>
      )}
    </>
  );
}

function DateForm({ hdate, onDate, monthName }: { hdate: HebrewDate; onDate: (d: HebrewDate) => void; monthName: (y: number, m: number) => string }) {
  const { t } = useTranslation();
  const [year, setYear] = useState(String(hdate.y));
  const [month, setMonth] = useState(String(hdate.m));
  const [day, setDay] = useState(String(hdate.d));
  const [civilText, setCivilText] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setYear(String(hdate.y));
    setMonth(String(hdate.m));
    setDay(String(hdate.d));
  }, [hdate]);

  const yNum = Number(year);
  const yearOk = Number.isInteger(yNum) && yNum >= 1 && yNum <= 9999;
  const months: Month[] = yearOk ? monthOrder(yNum) : monthOrder(5787);

  const submitHebrew = (e: FormEvent) => {
    e.preventDefault();
    const m = Number(month);
    const d = Number(day);
    if (!yearOk || !months.includes(m as Month) || !Number.isInteger(d) || d < 1 || d > monthLength(yNum, m)) {
      setError(t("calc.badHebrew"));
      return;
    }
    setError(null);
    onDate({ y: yNum, m, d });
  };

  const submitCivil = (e: FormEvent) => {
    e.preventDefault();
    const jd = parseDateInput(civilText);
    if (jd === null) {
      setError(t("clock.badDate"));
      return;
    }
    try {
      const c = civilFromJd(jd);
      setError(null);
      onDate(hebrewFromCivil(c));
    } catch {
      setError(t("calc.badHebrew"));
    }
  };

  return (
    <div className="calc-form">
      <form className="row" onSubmit={submitHebrew}>
        <label>
          <span>{t("calc.day")}</span>
          <input data-testid="calc-day" inputMode="numeric" size={2} value={day} onChange={(e) => setDay(e.target.value)} />
        </label>
        <label>
          <span>{t("calc.monthLabel")}</span>
          <select data-testid="calc-month" value={month} onChange={(e) => setMonth(e.target.value)}>
            {months.map((m) => (
              <option key={m} value={m}>
                {monthName(yearOk ? yNum : 5787, m)}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>{t("calc.year.label")}</span>
          <input data-testid="calc-year" inputMode="numeric" size={4} value={year} onChange={(e) => setYear(e.target.value)} />
        </label>
        <button type="submit" data-testid="calc-go">
          {t("calc.calculate")}
        </button>
      </form>
      <form className="row" onSubmit={submitCivil}>
        <label>
          <span>{t("calc.civil")}</span>
          <input data-testid="calc-civil" dir="ltr" placeholder="YYYY-MM-DD" title={t("calc.civilHint")} value={civilText} onChange={(e) => setCivilText(e.target.value)} />
        </label>
        <button type="submit" data-testid="calc-civil-go">
          {t("clock.go")}
        </button>
      </form>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
    </div>
  );
}

