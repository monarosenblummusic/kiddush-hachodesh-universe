/**
 * The panel overlays (ARCHITECTURE 6.3): self-contained drawings beside the sky, registered once by id.
 * Lessons switch them on and off; a panel never knows which lesson shows it. Numbers come from the engines.
 */
import { useMemo, type ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { BAHARAD, DEG, MONTH, edayToHebrew, isLeap, molad, visibility, EPOCH_EDAY, hebrewToEday } from "@khu/calendar";
import { JERUSALEM, crescent, eclipticOfDate, nextNewMoon, sunset } from "@khu/ephemeris";
import { chalakimFromJd, edayFromJd, jdFromChalakim, moladParts } from "@khu/time";
import { useLesson, useWorldView } from "../state/stores.ts";
import { JD_MIN } from "../world/clock.ts";
import { formatAngle } from "../modes/calculator/format.ts";
import { CHECKS, jdOfIso, moonSeenAltitude, verdictOf } from "../modes/learn/checks.ts";
import { RAMBAM_COLOURS } from "../render/layers/OverlayLayer.ts";
import type { PANEL_OVERLAYS } from "../modes/learn/registry.ts";
import { LESSON_PANELS } from "./lessonPanels.tsx";
import { JOURNEY_PANELS } from "./journeyPanels.tsx";

type PanelId = (typeof PANEL_OVERLAYS)[number];
const deg1 = (x: number) => `${x.toFixed(1)}°`;
const wrap = (d: number) => ((d + 540) % 360) - 180;

/** The Hebrew date that begins on the evening of the civil day jd falls on in Jerusalem. */
function eveningDate(jd: number) {
  const civilJdn = Math.floor(jd + 0.5 + JERUSALEM.lon / 360);
  return edayToHebrew(edayFromJd(civilJdn + 0.5));
}

/* ---------- the chalakim clock (STORYBOARDS 1.2, device 4) ---------- */

function ChalakimClock() {
  const { t } = useTranslation();
  const jd = useWorldView((s) => s.jd);
  const t0 = Math.floor(chalakimFromJd(jd) + 0.001); // a molad set by a cue lands on its chelek, not one before
  const k = Math.floor((t0 - BAHARAD) / MONTH);
  const m = BAHARAD + Math.max(0, k) * MONTH;
  const p = moladParts(m);
  const hourAngle = ((p.hours + p.chalakim / 1080) / 24) * 360;
  const partAngle = (p.chalakim / 1080) * 360;
  const hand = (angle: number, r: number) => {
    const a = ((angle - 90) * Math.PI) / 180;
    return { x2: 60 + r * Math.cos(a), y2: 60 + r * Math.sin(a) };
  };
  return (
    <section className="overlay" data-testid="overlay-chalakim-clock">
      <h3>{t("overlay.clock.title")}</h3>
      <div className="clock-face">
        <svg viewBox="0 0 120 120" width="120" height="120" role="img" aria-label={t("overlay.clock.title")}>
          <circle cx="60" cy="60" r="56" fill="none" stroke="currentColor" strokeOpacity="0.4" />
          {Array.from({ length: 24 }, (_, i) => {
            const a = ((i * 15 - 90) * Math.PI) / 180;
            return <line key={i} x1={60 + 50 * Math.cos(a)} y1={60 + 50 * Math.sin(a)} x2={60 + 56 * Math.cos(a)} y2={60 + 56 * Math.sin(a)} stroke="currentColor" strokeOpacity="0.6" />;
          })}
          <line x1="60" y1="60" {...hand(hourAngle, 34)} stroke="#e8c66a" strokeWidth="3" />
          <line x1="60" y1="60" {...hand(partAngle, 50)} stroke="#cfd8ff" strokeWidth="1.5" />
        </svg>
        <div>
          <p className="big" data-testid="clock-sign">
            <bdi dir="ltr">
              {p.weekday}-{p.hours}-{p.chalakim}
            </bdi>
          </p>
          <p>{t("overlay.clock.sign", { day: t(`calc.weekday.${p.weekday - 1}`), h: p.hours, p: p.chalakim })}</p>
          <p className="muted">{t("overlay.clock.hands")}</p>
          <p className="muted">{t("overlay.clock.month")}</p>
        </div>
      </div>
    </section>
  );
}

/* ---------- the Rambam's daily motions ---------- */

function DailyMotion() {
  const { t } = useTranslation();
  const d = useMemo(() => CHECKS["calendar.dailyMotion"]!() as { sun: string; moon: string; gain: string; monthDays: number }, []);
  return (
    <section className="overlay" data-testid="overlay-daily-motion">
      <h3>{t("overlay.daily.title")}</h3>
      <table>
        <tbody>
          <tr>
            <th>{t("overlay.daily.moon")}</th>
            <td><bdi dir="ltr">{d.moon}</bdi></td>
          </tr>
          <tr>
            <th>{t("overlay.daily.sun")}</th>
            <td><bdi dir="ltr">{d.sun}</bdi></td>
          </tr>
          <tr>
            <th>{t("overlay.daily.gain")}</th>
            <td><bdi dir="ltr">{d.gain}</bdi></td>
          </tr>
          <tr>
            <th>{t("overlay.daily.lap")}</th>
            <td><bdi dir="ltr">360° ÷ {d.gain} = {d.monthDays.toFixed(2)}</bdi></td>
          </tr>
        </tbody>
      </table>
    </section>
  );
}

/* ---------- the Moon's oval path, exaggerated (Illustration) ---------- */

function OrbitOval() {
  const { t } = useTranslation();
  // An ellipse of eccentricity 0.6 (the real one is 0.055), the Earth at a focus; colour by speed.
  const a = 80;
  const e = 0.6;
  const b = a * Math.sqrt(1 - e * e);
  const c = a * e;
  const segs = Array.from({ length: 48 }, (_, i) => {
    const E0 = (i / 48) * 2 * Math.PI;
    const E1 = ((i + 1) / 48) * 2 * Math.PI;
    const pt = (E: number) => ({ x: 100 + a * Math.cos(E), y: 70 + b * Math.sin(E) });
    const r = a * (1 - e * Math.cos((E0 + E1) / 2)); // distance from the focus at x = 100 + c
    const speed = Math.sqrt(2 / r - 1 / a) / Math.sqrt(2 / (a * (1 - e)) - 1 / a); // 1 at the nearest point
    const p0 = pt(E0);
    const p1 = pt(E1);
    return <line key={i} x1={p0.x} y1={p0.y} x2={p1.x} y2={p1.y} stroke={`hsl(${Math.round(220 - 200 * speed)}, 80%, 60%)`} strokeWidth="3" />;
  });
  return (
    <section className="overlay" data-testid="overlay-orbit-oval">
      <h3>{t("overlay.oval.title")}</h3>
      <svg viewBox="0 0 200 140" width="200" height="140" role="img" aria-label={t("overlay.oval.title")}>
        {segs}
        <circle cx={100 + c} cy="70" r="7" fill="#4a90d9" />
        <text x={100 + a - 4} y="66" fontSize="10" fill="currentColor" textAnchor="end">{t("overlay.oval.fast")}</text>
        <text x={100 - a + 4} y="66" fontSize="10" fill="currentColor">{t("overlay.oval.slow")}</text>
      </svg>
      <p className="note">{t("overlay.oval.note")}</p>
    </section>
  );
}

/* ---------- true new Moon minus molad, 5780–5789 ---------- */

function GapChart() {
  const { t } = useTranslation();
  const gaps = useMemo(() => {
    const out: number[] = [];
    for (let y = 5780; y <= 5789; y++) {
      for (let k = 0; k < (isLeap(y) ? 13 : 12); k++) {
        const jd = jdFromChalakim(molad(y, k));
        out.push((nextNewMoon(jd - 3) - jd) * 24);
      }
    }
    return out;
  }, []);
  const w = 248;
  const h = 120;
  const y0 = h / 2;
  const scale = h / 2 / 16;
  const bw = w / gaps.length;
  const min = Math.min(...gaps);
  const max = Math.max(...gaps);
  return (
    <section className="overlay" data-testid="overlay-gap-chart">
      <h3>{t("overlay.gaps.title")}</h3>
      <svg viewBox={`0 0 ${w} ${h}`} width={w} height={h} role="img" aria-label={t("overlay.gaps.title")}>
        <line x1="0" x2={w} y1={y0} y2={y0} stroke="currentColor" strokeOpacity="0.5" />
        {gaps.map((g, i) => (
          <rect key={i} x={i * bw} width={Math.max(1, bw - 0.5)} y={g < 0 ? y0 : y0 - g * scale} height={Math.abs(g) * scale} fill={g < 0 ? "#cfd8ff" : "#e8c66a"} />
        ))}
      </svg>
      <p className="muted">{t("overlay.gaps.axis")}</p>
      <p data-testid="gap-extremes">{t("overlay.gaps.extremes", { before: Math.abs(min).toFixed(1), after: max.toFixed(1) })}</p>
    </section>
  );
}

/* ---------- the two reckonings ---------- */

function TwoReckonings() {
  const { t } = useTranslation();
  return (
    <section className="overlay two-columns" data-testid="overlay-two-reckonings">
      <div>
        <h3>{t("overlay.two.meanTitle")}</h3>
        <p>{t("overlay.two.mean")}</p>
      </div>
      <div>
        <h3>{t("overlay.two.trueTitle")}</h3>
        <p>{t("overlay.two.true")}</p>
      </div>
    </section>
  );
}

/* ---------- two evenings side by side (Lesson 3) ---------- */

const EVENINGS = ["2028-04-25", "2027-10-30"] as const;

function TwoEvenings() {
  const { t, i18n } = useTranslation();
  const chosen = useLesson((s) => s.choice !== null);
  const reports = useMemo(() => EVENINGS.map((d) => ({ d, r: crescent(jdOfIso(d), JERUSALEM), v: verdictOf(d) })), []);
  const date = (iso: string) => new Intl.DateTimeFormat(i18n.language, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${iso}T12:00:00Z`));
  return (
    <section className="overlay" data-testid="overlay-two-evenings">
      <h3>{t("overlay.evenings.title")}</h3>
      <table>
        <thead>
          <tr>
            <th />
            {reports.map(({ d }) => (
              <th key={d}>{date(d)}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr>
            <th>{t("overlay.evenings.age")}</th>
            {reports.map(({ d, r }) => (
              <td key={d}>{t("overlay.evenings.hours", { n: r.ageH.toFixed(1) })}</td>
            ))}
          </tr>
          <tr>
            <th>{t("overlay.evenings.fromSun")}</th>
            {reports.map(({ d, r }) => (
              <td key={d}><bdi dir="ltr">{deg1(r.deltaLonDeg)}</bdi></td>
            ))}
          </tr>
          {chosen && (
            <>
              <tr>
                <th>{t("overlay.evenings.alt")}</th>
                {reports.map(({ d, r }) => (
                  <td key={d}><bdi dir="ltr">{deg1(r.moonAltDeg)}</bdi></td>
                ))}
              </tr>
              <tr>
                <th>{t("overlay.evenings.lag")}</th>
                {reports.map(({ d, r }) => (
                  <td key={d}>{t("overlay.evenings.minutes", { n: Math.round(r.lagMin ?? 0) })}</td>
                ))}
              </tr>
              <tr>
                <th>{t("overlay.evenings.seen")}</th>
                {reports.map(({ d, v }) => (
                  <td key={d} className={`verdict-${v}`} data-testid={`evening-seen-${d}`}>
                    {t(v === "VISIBLE" ? "overlay.evenings.yes" : "overlay.evenings.no")}
                  </td>
                ))}
              </tr>
            </>
          )}
        </tbody>
      </table>
    </section>
  );
}

/* ---------- how high a Moon 12° from the Sun stands tonight ---------- */

function SeasonAltitude() {
  const { t } = useTranslation();
  const jd = useWorldView((s) => s.jd);
  const day = Math.floor(jd + 0.5 + JERUSALEM.lon / 360);
  const v = useMemo(() => {
    if (jd <= JD_MIN) return null;
    const ss = sunset(day - 0.5 - JERUSALEM.lon / 360, JERUSALEM);
    return ss === null ? null : moonSeenAltitude(ss, 12, 0);
  }, [day]);
  if (!v) return null;
  return (
    <section className="overlay" data-testid="overlay-season-altitude">
      <h3>{t("overlay.season.title")}</h3>
      <p data-testid="season-altitude">{t("overlay.season.text", { alt: v.altDeg.toFixed(1) })}</p>
      <p className="muted">{t(v.northHalf ? "overlay.season.north" : "overlay.season.south")}</p>
    </section>
  );
}

/* ---------- the nine stations of the Rambam's example (STORYBOARDS 3, Lesson 3 beat 5) ---------- */

/** What each colour on the sky is, from the station that lights it (PHASE3-AUDIT S2). */
const LEGEND = [
  { id: "meanSun", from: 1 },
  { id: "trueSun", from: 1 },
  { id: "meanMoon", from: 2 },
  { id: "trueMoon", from: 3 },
  { id: "head", from: 4 },
  { id: "moonLat", from: 4 },
] as const;

function Stations() {
  const { t } = useTranslation();
  const shown = useLesson((s) => s.presses);
  const r = useMemo(() => visibility(4938, 2, 2), []);
  const a = (x: number | undefined) => (x === undefined ? "" : formatAngle(x));
  const m = (x: number | undefined) => (x === undefined ? "" : formatAngle(x, { seconds: false }));
  const lat = (x: number | undefined) => (x === undefined ? "" : t(x < 0 ? "overlay.stations.south" : "overlay.stations.north", { v: m(Math.abs(x)) }));
  const rows = [
    t("overlay.stations.s1", { mean: a(r.meanSun), true: m(r.trueSunMin) }),
    t("overlay.stations.s2", { mean: a(r.meanMoon), dbl: m(r.dblElong), course: r.correctCourseDeg }),
    t("overlay.stations.s3", { true: m(r.trueMoonMin) }),
    t("overlay.stations.s4", { node: m(r.nodeMin), lat: lat(r.lat1) }),
    t("overlay.stations.s5", { long1: m(r.long1) }),
    t("overlay.stations.s6", { long2: m(r.long2), lat2: lat(r.lat2) }),
    t("overlay.stations.s7", { circuit: m(r.circuit), long3: m(r.long3), adj4: m(r.adj4), long4: m(r.long4) }),
    t("overlay.stations.s8", { geo: m(r.geo !== undefined ? Math.abs(r.geo) : undefined), arc: m(r.arc) }),
    t("overlay.stations.s9", { arc: m(r.arc), long1: m(r.long1) }),
  ];
  return (
    <section className="overlay" data-testid="overlay-stations">
      <h3>{t("overlay.stations.title")}</h3>
      <ol className="stations">
        {rows.slice(0, shown).map((text, i) => (
          <li key={i} data-testid={`station-${i + 1}`}>
            {text}
          </li>
        ))}
      </ol>
      {shown >= 1 && (
        <ul className="stations-legend" data-testid="stations-legend" aria-label={t("overlay.stations.legend")}>
          {LEGEND.filter((l) => shown >= l.from).map((l) => (
            <li key={l.id}>
              <span className="swatch" style={{ background: `#${RAMBAM_COLOURS[l.id].toString(16).padStart(6, "0")}` }} aria-hidden="true" />
              {t(`overlay.stations.mark.${l.id}`)}
            </li>
          ))}
        </ul>
      )}
      {shown >= 9 && <p className={`verdict verdict-${r.verdict}`} data-testid="stations-verdict" ref={(el) => el?.scrollIntoView({ block: "center" })}>{t(`calc.verdict.${r.verdict}`)}</p>}
    </section>
  );
}

/* ---------- the quick rules ---------- */

function QuickRules() {
  const { t } = useTranslation();
  return (
    <section className="overlay" data-testid="overlay-quick-rules">
      <h3>{t("overlay.rules.title")}</h3>
      <table>
        <thead>
          <tr>
            <th>{t("overlay.rules.moonIn")}</th>
            <th>{t("overlay.rules.never")}</th>
            <th>{t("overlay.rules.always")}</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th>{t("overlay.rules.north")}</th>
            <td><bdi dir="ltr">≤ 9°</bdi></td>
            <td><bdi dir="ltr">&gt; 15°</bdi></td>
          </tr>
          <tr>
            <th>{t("overlay.rules.south")}</th>
            <td><bdi dir="ltr">≤ 10°</bdi></td>
            <td><bdi dir="ltr">&gt; 24°</bdi></td>
          </tr>
        </tbody>
      </table>
      <p className="muted">{t("overlay.rules.between")}</p>
    </section>
  );
}

/* ---------- the Rambam against the modern sky, tonight ---------- */

function RambamCompare() {
  const { t } = useTranslation();
  const jd = useWorldView((s) => s.jd);
  // Before the first frame is published the store's jd is 0: nothing to compare yet.
  const h = jd > JD_MIN ? eveningDate(jd) : null;
  const v = useMemo(() => (h && hebrewToEday(h.y, h.m, h.d) >= EPOCH_EDAY ? visibility(h.y, h.m, h.d) : null), [h?.y, h?.m, h?.d]);
  if (!v) return null;
  const sun = eclipticOfDate("Sun", jd).lon;
  const moon = eclipticOfDate("Moon", jd).lon;
  const row = (name: string, rambam: number | undefined, modern: number) =>
    rambam === undefined ? null : (
      <tr>
        <th>{t(name)}</th>
        <td><bdi dir="ltr">{formatAngle(rambam, { seconds: false })}</bdi></td>
        <td><bdi dir="ltr">{formatAngle(Math.round(modern * DEG), { seconds: false })}</bdi></td>
        <td><bdi dir="ltr">{formatAngle(Math.round(wrap(rambam / DEG - modern) * DEG), { seconds: false, plus: true })}</bdi></td>
      </tr>
    );
  return (
    <section className="overlay" data-testid="overlay-rambam-compare">
      <h3>{t("overlay.compare.title")}</h3>
      <table>
        <thead>
          <tr>
            <th />
            <th>{t("overlay.compare.rambam")}</th>
            <th>{t("overlay.compare.modern")}</th>
            <th>{t("overlay.compare.gap")}</th>
          </tr>
        </thead>
        <tbody>
          {row("overlay.compare.sun", v.trueSunMin, sun)}
          {row("overlay.compare.moon", v.trueMoonMin, moon)}
        </tbody>
      </table>
      <p className="muted">{t("overlay.compare.note")}</p>
    </section>
  );
}

/** Journey 1's ride (JOURNEYS 6): says what is not drawn, so the honesty tag reads Illustration with a reason. */
function LightRide() {
  const { t } = useTranslation();
  return (
    <section className="overlay" data-testid="overlay-light-ride">
      <h3>{t("overlay.lightRide.title")}</h3>
      <p className="muted">{t("overlay.lightRide.note")}</p>
    </section>
  );
}

export const PANELS: Record<PanelId, () => ReactElement | null> = {
  "chalakim-clock": ChalakimClock,
  "daily-motion": DailyMotion,
  "orbit-oval": OrbitOval,
  "gap-chart": GapChart,
  "two-reckonings": TwoReckonings,
  "two-evenings": TwoEvenings,
  "season-altitude": SeasonAltitude,
  stations: Stations,
  "quick-rules": QuickRules,
  "rambam-compare": RambamCompare,
  "light-ride": LightRide,
  ...LESSON_PANELS,
  ...JOURNEY_PANELS,
};
