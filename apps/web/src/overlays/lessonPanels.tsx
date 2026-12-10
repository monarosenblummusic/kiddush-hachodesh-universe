/**
 * The panels of Lessons 4–10 (Phase 4; STORYBOARDS 3), in the manner of panels.tsx: self-contained drawings,
 * registered by id. A beat that asks the learner to do something counts their presses (`useLesson.presses`)
 * and the panel draws what that many presses have shown. Every number comes from an engine or a check.
 */
import { useEffect, useMemo, useState, type ReactElement } from "react";
import { useTranslation } from "react-i18next";
import type { TFunction } from "i18next";
import { visibility } from "@khu/calendar";
import { JERUSALEM, bodyPosition, crescent, dayLengthHours, sunNoon, type CrescentReport } from "@khu/ephemeris";
import { civilFromJd } from "@khu/time";
import { useLesson, useSettings, useWorldView } from "../state/stores.ts";
import { CALENDAR_CHECKS, SYNODIC_MONTH, jarYears, pesachDayOfYear, poleNearest, refStarDirection, tiltModel, tropicalYear } from "../modes/learn/calendarChecks.ts";
import { equatorPoleEqu, equToEcl } from "@khu/sky";
import { CHECKS } from "../modes/learn/checks.ts";
import { calendarLab } from "@khu/physics";
import { worldCalendar } from "../world/calendarHere.ts";
import { MOON_YEAR_SHORTFALL, REAL_LEAPS, SKY_YEAR, START_OFFSET, YEARS, leapGame, seasonOf } from "./leapGame.ts";
import { JOURNEY_CHECKS } from "../modes/learn/journeyChecks.ts";

const CALENDAR_CHECKS_ALL = (fn: string, ...args: (string | number)[]) => (CALENDAR_CHECKS[fn] ?? JOURNEY_CHECKS[fn])!(...args);
import { formatAngle } from "../modes/calculator/format.ts";
import { jdOfIso } from "../modes/learn/checks.ts";
import { civilDateText, parseHebrewYear } from "./lessonText.ts";
import { RIBBON_FIRST_YEAR, RIBBON_YEARS, ribbonFacts } from "../world/calendarRibbon.ts";

const useCivilDate = () => {
  const { t, i18n } = useTranslation();
  return (iso: string) => civilDateText(t, i18n.language, iso);
};
/** Keeps a run of the other direction (a Hebrew siman in English) from reordering the sentence round it. */
const isolate = (x: string | number) => `\u2068${x}\u2069`;

/* ---------- a small map of the Land (Illustration: places approximate) ---------- */

/** Longitude, latitude → map units: a degree of latitude is 100 units, of longitude 84.8 (cos 32°). */
const W = 240;
const H = 230;
const LON0 = 34.05;
const LAT0 = 33.35;
const mx = (lon: number) => (lon - LON0) * 100 * 0.848;
const my = (lat: number) => (LAT0 - lat) * 100;
const pt = (lat: number, lon: number) => `${mx(lon).toFixed(1)},${my(lat).toFixed(1)}`;
/** The Mediterranean coast from Rosh HaNikra to Rafah, and the Jordan from the Hula to the Dead Sea (approximate). */
const COAST: [number, number][] = [[33.09, 35.1], [32.92, 35.07], [32.82, 34.99], [32.5, 34.89], [32.08, 34.77], [31.8, 34.64], [31.67, 34.55], [31.5, 34.45], [31.28, 34.24]];
const JORDAN: [number, number][] = [[33.1, 35.62], [32.9, 35.6], [32.7, 35.57], [32.4, 35.55], [32.1, 35.53], [31.85, 35.55], [31.76, 35.56]];
const KINNERET = { lat: 32.82, lon: 35.59, rx: 4, ry: 9 };
const DEAD_SEA = { lat: 31.5, lon: 35.48, rx: 5, ry: 20 };
const J = { lat: JERUSALEM.lat, lon: JERUSALEM.lon };

function LandMap({ children, cityLabel = true }: { children?: ReactElement | ReactElement[]; cityLabel?: boolean }) {
  const { t } = useTranslation();
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} role="img" aria-label={t("overlay.witness.title")} className="land-map">
      <polyline points={COAST.map(([a, o]) => pt(a, o)).join(" ")} fill="none" stroke="#4a90d9" strokeWidth="2" />
      <polyline points={JORDAN.map(([a, o]) => pt(a, o)).join(" ")} fill="none" stroke="#4a90d9" strokeWidth="1.2" />
      <ellipse cx={mx(KINNERET.lon)} cy={my(KINNERET.lat)} rx={KINNERET.rx} ry={KINNERET.ry} fill="#4a90d9" fillOpacity="0.6" />
      <ellipse cx={mx(DEAD_SEA.lon)} cy={my(DEAD_SEA.lat)} rx={DEAD_SEA.rx} ry={DEAD_SEA.ry} fill="#4a90d9" fillOpacity="0.6" />
      <text x="34" y={my(31.95)} fontSize="9" fill="currentColor" opacity="0.7" textAnchor="middle">{t("overlay.witness.sea")}</text>
      <circle cx={mx(J.lon)} cy={my(J.lat)} r="4" fill="#e8c66a" />
      {cityLabel && (
        <text x={mx(J.lon) - 22} y={my(J.lat) + 16} fontSize="10" fill="currentColor" textAnchor="middle">
          {t("overlay.witness.jerusalem")}
        </text>
      )}
      {children}
    </svg>
  );
}

/** Hilltops where pairs of witnesses watch (for the story: places approximate). */
const HILLS: [number, number][] = [[32.95, 35.35], [32.6, 35.2], [32.25, 35.27], [31.53, 35.1], [32.7, 35.85]];
const SENT = HILLS[2]!;

function WitnessMap() {
  const { t } = useTranslation();
  const sent = useLesson((s) => s.presses) >= 1;
  return (
    <section className="overlay" data-testid="overlay-witness-map">
      <h3>{t("overlay.witness.title")}</h3>
      <LandMap>
        <>
          {HILLS.map(([a, o], i) => (
            <g key={i}>
              <path d={`M${mx(o) - 6},${my(a) + 4} L${mx(o)},${my(a) - 4} L${mx(o) + 6},${my(a) + 4} Z`} fill="#8a7a5a" />
              <circle cx={mx(o) - 2} cy={my(a) - 6} r="1.6" fill="#f2f2f2" />
              <circle cx={mx(o) + 2} cy={my(a) - 6} r="1.6" fill="#f2f2f2" />
            </g>
          ))}
          {sent && (
            <g data-testid="witness-road">
              <line x1={mx(SENT[1])} y1={my(SENT[0])} x2={mx(J.lon)} y2={my(J.lat)} stroke="#e8c66a" strokeDasharray="4 3" strokeWidth="1.5" />
              <circle r="3" fill="#f2f2f2">
                <animateMotion dur="4s" fill="freeze" path={`M${mx(SENT[1])},${my(SENT[0])} L${mx(J.lon)},${my(J.lat)}`} />
              </circle>
            </g>
          )}
        </>
      </LandMap>
      <p className="muted">{sent ? t("overlay.witness.onRoad") : t("overlay.witness.pair")}</p>
      {sent && <p className="muted">{t("overlay.witness.yaazek")}</p>}
    </section>
  );
}

/* ---------- the court: three pairs and their sketches ---------- */

const EVENING = "2028-04-25";
const PAIR_C = "2026-12-09";

/** A sketch of the crescent: a lit disc less a dark one, the bright edge turned `limbDeg` from straight down. */
function Sketch({ limbDeg, thin = 0.18 }: { limbDeg: number; thin?: number }) {
  const r = 18;
  const a = (limbDeg * Math.PI) / 180;
  // Screen y runs down: "straight down" is (0, 1); positive angles turn toward the right.
  const dx = -Math.sin(a) * 2 * r * thin;
  const dy = -Math.cos(a) * 2 * r * thin;
  const id = `m${Math.round(limbDeg * 10)}-${Math.round(thin * 100)}`;
  return (
    <svg viewBox="0 0 60 60" width="60" height="60" aria-hidden="true">
      <rect width="60" height="60" fill="#0d1530" />
      <mask id={id}>
        <circle cx="30" cy="30" r={r} fill="#fff" />
        <circle cx={30 + dx} cy={30 + dy} r={r} fill="#000" />
      </mask>
      <circle cx="30" cy="30" r={r} fill="#f4efd8" mask={`url(#${id})`} />
    </svg>
  );
}

function PairCard({ p, c, wrong, calc }: { p: "a" | "b" | "c"; c: CrescentReport; wrong?: boolean; calc?: string }) {
  const { t } = useTranslation();
  const civil = useCivilDate();
  const side = t(c.moonAzDeg > c.sunAzDeg ? "overlay.court.north" : "overlay.court.south");
  return (
    <div className="court-pair" data-testid={`court-pair-${p}`}>
      <Sketch limbDeg={wrong ? c.brightLimbDeg + 180 : c.brightLimbDeg} />
      <div>
        <strong>{t("overlay.court.pair", { p: t(`overlay.court.letter.${p}`) })}</strong>
        {p === "c" && <p className="muted">{t("overlay.court.evening", { date: civil(PAIR_C) })}</p>}
        <ul>
          <li>{t("overlay.court.before")}</li>
          <li>{t("overlay.court.sideOf", { side })}</li>
          <li>{t("overlay.court.high", { alt: `${Math.max(1, c.moonAltDeg).toFixed(0)}°` })}</li>
          <li>{t(wrong ? "overlay.court.leanWrong" : "overlay.court.lean")}</li>
          <li>{t("overlay.court.wide")}</li>
        </ul>
        {calc && <p className="verdict verdict-NOT_VISIBLE">{calc}</p>}
      </div>
    </div>
  );
}

function Court() {
  const { t } = useTranslation();
  const heard = useLesson((s) => (s.overlays.includes("court") ? s.presses : 0));
  const step = useLesson((s) => s.index);
  const tonight = useMemo(() => crescent(jdOfIso(EVENING), JERUSALEM), []);
  const other = useMemo(() => crescent(jdOfIso(PAIR_C), JERUSALEM), []);
  const long1C = useMemo(() => visibility(5787, 9, 30).long1 ?? 0, []);
  // From the judging beat on, all three have been heard.
  const n = step >= 2 ? 3 : heard;
  const side = t(tonight.moonAzDeg > tonight.sunAzDeg ? "overlay.court.north" : "overlay.court.south");
  return (
    <section className="overlay" data-testid="overlay-court">
      <h3>{t("overlay.court.title")}</h3>
      <p data-testid="court-sky">{t("overlay.court.sky", { alt: `${tonight.moonAltDeg.toFixed(1)}°`, side })}</p>
      {n >= 1 ? <PairCard p="a" c={tonight} /> : <p className="muted">{t("overlay.court.waiting")}</p>}
      {n >= 2 && <PairCard p="b" c={tonight} wrong />}
      {n >= 3 && <PairCard p="c" c={other} calc={t("overlay.court.calcNo", { long1: formatAngle(long1C, { seconds: false }) })} />}
    </section>
  );
}

function Mekudash() {
  const { t } = useTranslation();
  const said = useLesson((s) => s.presses) >= 1;
  return (
    <section className="overlay" data-testid="overlay-mekudash">
      <h3>{t("overlay.mekudash.title")}</h3>
      {said && (
        <>
          <p className="big" data-testid="mekudash-head">{t("overlay.mekudash.head")}</p>
          <p className="big">{t("overlay.mekudash.people")}</p>
        </>
      )}
    </section>
  );
}

/* ---------- the beacons (Mishnah Rosh Hashanah 2:4): places approximate ---------- */

/** Har HaMishchah (the Mount of Olives), Sartava (Alexandrium), Grofina, Chavran (the Hauran), Beit Baltin (off the map, east). */
const BEACONS: { id: string; lat: number; lon: number }[] = [
  { id: "mishchah", lat: 31.778, lon: 35.244 },
  { id: "sartava", lat: 32.1, lon: 35.46 },
  { id: "grofina", lat: 32.45, lon: 35.75 },
  { id: "chavran", lat: 32.75, lon: 36.35 },
  { id: "baltin", lat: 33.05, lon: 36.75 },
];

/** How many of `n` things are lit `ms` after the press, one every `step` ms; all at once when motion is reduced. */
function useChain(n: number, started: boolean, stepMs: number): number {
  const reduce = useSettings((s) => s.reduceMotion);
  const [lit, setLit] = useState(0);
  useEffect(() => {
    if (!started) return setLit(0);
    if (reduce) return setLit(n);
    setLit(1);
    const id = setInterval(() => setLit((k) => (k >= n ? k : k + 1)), stepMs);
    return () => clearInterval(id);
  }, [started, reduce, n, stepMs]);
  return lit;
}

function Beacons() {
  const { t } = useTranslation();
  const lit = useChain(BEACONS.length, useLesson((s) => s.presses) >= 1, 700);
  return (
    <section className="overlay" data-testid="overlay-beacons">
      <h3>{t("overlay.beacons.title")}</h3>
      <LandMap cityLabel={false}>
        <>
          {BEACONS.map((b, i) => {
            const x = Math.min(W - 30, mx(b.lon));
            const y = my(b.lat);
            return (
              <g key={b.id} data-testid={`beacon-${b.id}`} data-lit={i < lit ? "1" : "0"}>
                <circle cx={x} cy={y} r={i < lit ? 6 : 3} fill={i < lit ? "#ff9a3c" : "#555"} />
                <text x={x} y={y + 16} fontSize="9" fill="currentColor" textAnchor="middle">{t(`overlay.beacons.site.${b.id}`)}</text>
              </g>
            );
          })}
          {lit >= BEACONS.length && <text x={W - 4} y="14" fontSize="9" fill="#ff9a3c" textAnchor="end">{t("overlay.beacons.east")} →</text>}
        </>
      </LandMap>
      <p className="muted">{t("overlay.beacons.note")}</p>
    </section>
  );
}

/* ---------- the messengers: a circle that grows by a day's ride (Illustration) ---------- */

function Messengers() {
  const { t } = useTranslation();
  const day = Math.min(15, useLesson((s) => s.presses));
  // Drawn, not measured: the circle grows by the same step each day.
  const r = day * 7;
  const far: [number, number][] = [[33.05, 35.3], [32.9, 36.6], [31.3, 34.3], [33.3, 35.9]];
  return (
    <section className="overlay" data-testid="overlay-messengers">
      <h3>{t("overlay.messengers.title")}</h3>
      <LandMap>
        <>
          {day === 0 && <text x={mx(35.9)} y={my(32.2)} fontSize="9" fill="#ff5a3c">{t("overlay.messengers.fires")}</text>}
          <circle cx={mx(J.lon)} cy={my(J.lat)} r={r} fill="#e8c66a" fillOpacity="0.12" stroke="#e8c66a" />
          {far.map(([a, o], i) => {
            const d = Math.hypot(mx(o) - mx(J.lon), my(a) - my(J.lat));
            return <circle key={i} cx={mx(o)} cy={my(a)} r="3" fill={d <= r ? "#7fd48a" : "#888"} />;
          })}
        </>
      </LandMap>
      <p data-testid="messengers-day">{t("overlay.messengers.day", { n: day })}</p>
      <p className="muted">{t("overlay.messengers.reached")} · {t("overlay.messengers.notReached")}</p>
    </section>
  );
}

/* ================= Lesson 5: the year of the Sun ================= */

const isoOf = (jd: number) => {
  const c = civilFromJd(jd);
  return `${c.year}-${String(c.month).padStart(2, "0")}-${String(c.day).padStart(2, "0")}`;
};
/** 00:00 UT of the civil day in Jerusalem that jd falls in. */
const dayOf = (jd: number) => Math.floor(jd + 0.5 + JERUSALEM.lon / 360) - 0.5;

/** 00:00 UT, 21 December 2026: where Lesson 5's year starts. */
const MIDWINTER_2026 = 2461395.5;

/** A stick and its noon shadow, and the noon Sun's height through the year (Real data: astronomy-engine). */
function NoonShadow() {
  const { t } = useTranslation();
  const jd = useWorldView((s) => s.jd);
  const day = dayOf(jd);
  const v = useMemo(() => ({ noon: sunNoon(day, JERUSALEM), len: dayLengthHours(day, JERUSALEM) }), [day]);
  const year = useMemo(() => Array.from({ length: 13 }, (_, k) => sunNoon(MIDWINTER_2026 + k * 30.44, JERUSALEM)), []);
  const alt = v.noon.altDeg;
  const shadow = Math.min(150, 40 / Math.tan((alt * Math.PI) / 180));
  return (
    <section className="overlay" data-testid="overlay-noon-shadow">
      <h3>{t("overlay.noon.title")}</h3>
      <svg viewBox="0 0 200 80" width="200" height="80" aria-hidden="true">
        <line x1="10" y1="70" x2="190" y2="70" stroke="currentColor" strokeOpacity="0.5" />
        <line x1="30" y1="70" x2="30" y2="30" stroke="#e8c66a" strokeWidth="3" />
        <line x1="30" y1="70" x2={30 + shadow} y2="70" stroke="#000" strokeWidth="5" strokeOpacity="0.8" />
        <line x1="30" y1="30" x2={30 + shadow} y2="70" stroke="#e8c66a" strokeOpacity="0.4" strokeDasharray="2 2" />
      </svg>
      <p>
        <bdi dir="ltr">{isoOf(v.noon.jd)}</bdi> · {t("overlay.noon.alt")} <span data-testid="noon-altitude">{alt.toFixed(1)}°</span> · {t("overlay.noon.day")}{" "}
        <span data-testid="noon-daylength">{t("overlay.noon.hours", { h: v.len.toFixed(1) })}</span>
      </p>
      <svg viewBox="0 0 200 60" width="200" height="60" aria-label={t("overlay.noon.chart")}>
        <polyline points={year.map((n, k) => `${10 + k * 15},${55 - (n.altDeg - 30) * 0.9}`).join(" ")} fill="none" stroke="currentColor" strokeOpacity="0.4" />
      </svg>
    </section>
  );
}

/**
 * The four tekufot on the orbit, the axis parallel all year (a diagram, not to scale: Illustration). Seen from
 * the north, the Earth goes round counterclockwise: Nisan (left), Tammuz (bottom), Tishrei (right), Tevet (top).
 */
const TEKUFOT = [
  { id: "nisan", sign: "aries", angle: 180 },
  { id: "tammuz", sign: "cancer", angle: 90 },
  { id: "tishrei", sign: "libra", angle: 0 },
  { id: "tevet", sign: "capricorn", angle: 270 },
] as const;
function TekufahOrbit() {
  const { t } = useTranslation();
  const n = useLesson((s) => (s.overlays.includes("tekufah-orbit") ? s.presses : 0));
  const shown = Math.max(1, Math.min(4, n + 1));
  return (
    <section className="overlay" data-testid="overlay-tekufah-orbit">
      <h3>{t("overlay.tekufot.title")}</h3>
      <svg viewBox="-30 0 260 200" width="260" height="200" aria-hidden="true">
        <circle cx="100" cy="100" r="70" fill="none" stroke="currentColor" strokeOpacity="0.4" />
        <circle cx="100" cy="100" r="10" fill="#ffd060" />
        {TEKUFOT.slice(0, shown).map((q, i) => {
          const a = (q.angle * Math.PI) / 180;
          const x = 100 + 70 * Math.cos(a);
          const y = 100 + 70 * Math.sin(a);
          return (
            <g key={q.id} data-testid={`tekufah-${q.id}`} opacity={i === shown - 1 ? 1 : 0.5}>
              <circle cx={x} cy={y} r="6" fill="#4a90d9" />
              {/* The axis: the same direction everywhere on the orbit, tilted toward the top right. */}
              <line x1={x - 6} y1={y + 9} x2={x + 6} y2={y - 9} stroke="#f2f2f2" strokeWidth="1.5" />
              <text x={x} y={y + (y > 100 ? 20 : -12)} fontSize="9" fill="currentColor" textAnchor="middle">
                {t(`overlay.tekufot.${q.id}`)}
              </text>
            </g>
          );
        })}
      </svg>
      <p className="muted">{t(`overlay.tekufot.enters.${TEKUFOT[shown - 1]!.sign}`)}</p>
    </section>
  );
}

/** The Earth's distance from the Sun through 2027 (astronomy-engine), its least marked once the learner has guessed. */
function SunDistance() {
  const { t } = useTranslation();
  const civil = useCivilDate();
  const guessed = useLesson((s) => s.choice !== null);
  const pts = useMemo(() => {
    const j0 = 2461406.5; // 1 January 2027, 00:00 UT
    return Array.from({ length: 74 }, (_, k) => {
      const jd = j0 + k * 5;
      const e = bodyPosition("Earth", jd);
      const sun = bodyPosition("Sun", jd);
      return { k, au: Math.hypot(e.x - sun.x, e.y - sun.y, e.z - sun.z) };
    });
  }, []);
  const near = CALENDAR_CHECKS["ephemeris.perihelion"]!(2027) as string;
  const y = (au: number) => 70 - (au - 0.98) * 1600;
  return (
    <section className="overlay" data-testid="overlay-sun-distance">
      <h3>{t("overlay.distance.title")}</h3>
      <svg viewBox="0 0 200 80" width="200" height="80" aria-label={t("overlay.distance.title")}>
        <polyline points={pts.map((p) => `${10 + p.k * 2.5},${y(p.au)}`).join(" ")} fill="none" stroke="#4a90d9" strokeWidth="1.5" />
        {guessed && <circle cx={10 + 0.4} cy={y(pts[0]!.au)} r="4" fill="#e8c66a" />}
      </svg>
      <p className="muted">{t("overlay.distance.axis")}</p>
      {guessed && <p data-testid="perihelion">{t("overlay.distance.nearest", { date: civil(near) })}</p>}
    </section>
  );
}

/** The tilt Model (P4-A4): 23.4°, then 0°, 45° and back. */
const TILTS = [23.44, 0, 45, 23.44];
function TiltModel() {
  const { t } = useTranslation();
  const n = useLesson((s) => (s.overlays.includes("tilt-model") ? s.presses : 0));
  const tilt = TILTS[Math.min(3, n)]!;
  const m = tiltModel(tilt);
  return (
    <section className="overlay" data-testid="overlay-tilt-model">
      <h3>{t("overlay.tilt.title")}</h3>
      <p className="big" data-testid="tilt-value">{tilt.toFixed(1)}°</p>
      <svg viewBox="0 0 80 80" width="80" height="80" aria-hidden="true">
        <circle cx="40" cy="40" r="22" fill="#4a90d9" />
        <line x1={40 - 34 * Math.sin((tilt * Math.PI) / 180)} y1={40 + 34 * Math.cos((tilt * Math.PI) / 180)} x2={40 + 34 * Math.sin((tilt * Math.PI) / 180)} y2={40 - 34 * Math.cos((tilt * Math.PI) / 180)} stroke="#f2f2f2" strokeWidth="2" />
      </svg>
      <table>
        <thead>
          <tr>
            <th />
            <th>{t("overlay.tilt.winter")}</th>
            <th>{t("overlay.tilt.summer")}</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th>{t("overlay.tilt.noon")}</th>
            <td>{m.noonWinter.toFixed(1)}°</td>
            <td>{m.noonSummer.toFixed(1)}°</td>
          </tr>
          <tr>
            <th>{t("overlay.tilt.day")}</th>
            <td data-testid="tilt-day-winter">{m.dayWinter.toFixed(1)} h</td>
            <td>{m.daySummer.toFixed(1)} h</td>
          </tr>
        </tbody>
      </table>
      <p className="muted">{t("overlay.tilt.note")}</p>
    </section>
  );
}

function TiltCompare() {
  const { t } = useTranslation();
  const v = useMemo(() => ({ mars: CALENDAR_CHECKS_ALL("physics.tilt", "Mars") as number, earth: CALENDAR_CHECKS_ALL("physics.tilt", "Earth") as number, year: CALENDAR_CHECKS_ALL("physics.yearInEarthYears", "Mars") as number }), []);
  return (
    <section className="overlay" data-testid="overlay-tilt-compare">
      <h3>{t("overlay.marsTilt.title")}</h3>
      <table>
        <tbody>
          <tr>
            <th>{t("overlay.marsTilt.earth")}</th>
            <td>{v.earth.toFixed(2)}°</td>
            <td>1</td>
          </tr>
          <tr>
            <th>{t("overlay.marsTilt.mars")}</th>
            <td>{v.mars.toFixed(2)}°</td>
            <td>{v.year.toFixed(2)}</td>
          </tr>
        </tbody>
      </table>
      <p className="muted">{t("overlay.marsTilt.note")}</p>
    </section>
  );
}

/** Three rulers: the calendar's years against the sky's, the differences drawn 1,000 times larger. */
function ThreeRulers() {
  const { t } = useTranslation();
  const over = (sys: string) => CALENDAR_CHECKS["ephemeris.yearMinutesOver"]!(sys, 2026) as number;
  const rows = [
    { id: "shmuel", sign: "365 · 6 · 0", min: over("shmuel") },
    { id: "ada", sign: "365 · 5 · 997 · 48", min: over("ada") },
    { id: "sky", sign: t("overlay.rulers.skySign"), min: 0 },
  ];
  return (
    <section className="overlay" data-testid="overlay-three-rulers">
      <h3>{t("overlay.rulers.title")}</h3>
      {rows.map((r) => (
        <div key={r.id} className="ruler-row" data-testid={`ruler-${r.id}`}>
          <span>{t(`overlay.rulers.${r.id}`)}</span>
          <svg viewBox="0 0 200 12" width="200" height="12" aria-hidden="true">
            <rect x="0" y="2" width={160 + r.min * 3} height="8" fill={r.id === "sky" ? "#7fd48a" : "#e8c66a"} />
          </svg>
          <bdi dir="ltr" className="muted">{r.sign}</bdi>
          {r.min > 0 && <span className="muted">{t("overlay.rulers.over", { m: r.min.toFixed(2) })}</span>}
        </div>
      ))}
      <p className="muted">{t("overlay.rulers.note")}</p>
    </section>
  );
}

/** The four tekufot of 4930 on the chalakim clock's signs (SPEC-RAMBAM vectors S2–S5). */
const STEPS: [number, 0 | 1 | 2 | 3, string][] = [
  [4930, 2, "nisan"],
  [4930, 3, "tammuz"],
  [4931, 0, "tishrei"],
  [4931, 1, "tevet"],
];
function TekufahSteps() {
  const { t } = useTranslation();
  const n = useLesson((s) => (s.overlays.includes("tekufah-steps") ? s.presses : 0));
  return (
    <section className="overlay" data-testid="overlay-tekufah-steps">
      <h3>{t("overlay.tekufahSteps.title")}</h3>
      <ol>
        {STEPS.slice(0, n + 1).map(([y, q, id]) => (
          <li key={id} data-testid={`tekufah-step-${id}`}>
            {t(`overlay.tekufot.${id}`)}: <bdi dir="ltr">{CALENDAR_CHECKS["calendar.tekufah"]!(y, q) as string}</bdi> · {t(`overlay.tekufahSteps.${id}`)}
          </li>
        ))}
      </ol>
      <p className="muted">{t("overlay.tekufahSteps.note")}</p>
    </section>
  );
}

/* ================= Lesson 6: the year of the Moon ================= */

/** Twelve new Moons as marks round the Earth's path, from the first; the gap left after twelve (to scale in angle). */
function TwelveMoons() {
  const { t } = useTranslation();
  const n = Math.min(12, useLesson((s) => (s.overlays.includes("twelve-moons") ? s.presses : 0)));
  const step = (360 * SYNODIC_MONTH) / SKY_YEAR;
  const at = (deg: number, r: number) => {
    const a = ((deg - 90) * Math.PI) / 180;
    return { x: 100 + r * Math.cos(a), y: 100 + r * Math.sin(a) };
  };
  const end = at(n * step, 70);
  return (
    <section className="overlay" data-testid="overlay-twelve-moons">
      <h3>{t("overlay.twelve.title")}</h3>
      <svg viewBox="0 0 200 200" width="200" height="200" aria-hidden="true">
        <circle cx="100" cy="100" r="70" fill="none" stroke="currentColor" strokeOpacity="0.4" />
        <circle cx="100" cy="100" r="9" fill="#ffd060" />
        {Array.from({ length: n + 1 }, (_, k) => {
          const p = at(k * step, 70);
          return <circle key={k} cx={p.x} cy={p.y} r={k === 0 ? 5 : 3} fill={k === 0 ? "#e8c66a" : "#cfd8ff"} />;
        })}
        <circle cx={end.x} cy={end.y} r="6" fill="#4a90d9" />
        {n === 12 && <path d={`M${at(12 * step, 82).x},${at(12 * step, 82).y} A82,82 0 0,1 ${at(360, 82).x},${at(360, 82).y}`} fill="none" stroke="#ff9a3c" strokeWidth="3" />}
      </svg>
      <p data-testid="twelve-count">{t("overlay.twelve.count", { n })}</p>
      {n === 12 && <p data-testid="twelve-gap">{t("overlay.twelve.gap", { d: (SKY_YEAR - 12 * SYNODIC_MONTH).toFixed(2) })}</p>}
    </section>
  );
}

const SEASON_COLOURS = ["#7fd48a", "#ffd060", "#ff9a3c", "#7fb0ff"];

/** A band of the seasons (spring from the March equinox), and 15 Nisan's place on it in a year of `offset` days. */
function SeasonBand({ marks }: { marks: { offset: number; key: number; strong?: boolean }[] }) {
  const { t } = useTranslation();
  const x = (offset: number) => 10 + ((((offset % SKY_YEAR) + SKY_YEAR) % SKY_YEAR) / SKY_YEAR) * 220;
  return (
    <svg viewBox="0 0 240 34" width="240" height="34" aria-label={t("overlay.ribbon.pesach")}>
      {SEASON_COLOURS.map((c, i) => (
        <g key={i}>
          <rect x={10 + i * 55} y="14" width="55" height="14" fill={c} fillOpacity="0.5" />
          <text x={37 + i * 55} y="10" fontSize="8" fill="currentColor" textAnchor="middle">{t(`overlay.ribbon.season.${i}`)}</text>
        </g>
      ))}
      {marks.map((m) => (
        <circle key={m.key} cx={x(m.offset)} cy="21" r={m.strong ? 5 : 2.5} fill={m.strong ? "#f2f2f2" : "#f2f2f2"} fillOpacity={m.strong ? 1 : 0.5} />
      ))}
    </svg>
  );
}

/** A calendar of the Moon alone (Model): 15 Nisan 10.88 days earlier each year. Faster in the beat after. */
function CalendarRibbon() {
  const { t } = useTranslation();
  const presses = useLesson((s) => (s.overlays.includes("calendar-ribbon") ? s.presses : 0));
  const fast = useLesson((s) => s.overlays.includes("calendar-ribbon") && s.index === 2);
  const reduce = useSettings((s) => s.reduceMotion);
  const [auto, setAuto] = useState(0);
  useEffect(() => {
    if (!fast) return setAuto(0);
    if (reduce) return setAuto(34);
    const id = setInterval(() => setAuto((k) => (k >= 34 ? k : k + 1)), 250);
    return () => clearInterval(id);
  }, [fast, reduce]);
  const years = fast ? Math.max(12, auto) : Math.min(12, presses);
  const off = (k: number) => START_OFFSET - k * MOON_YEAR_SHORTFALL;
  const season = seasonOf(off(years));
  return (
    <section className="overlay" data-testid="overlay-calendar-ribbon">
      <h3>{t("overlay.ribbon.title")}</h3>
      <SeasonBand marks={Array.from({ length: years + 1 }, (_, k) => ({ offset: off(k), key: k, strong: k === years }))} />
      <p className="muted">{t("overlay.ribbon.pesach")}</p>
      <p data-testid="ribbon-year">{t("overlay.ribbon.year", { n: years, season: t(`overlay.ribbon.season.${season}`) })}</p>
    </section>
  );
}

/** Lesson 6, beat 5: the learner's own leap years against the seasons (Model; leapGame.ts). */
function LeapGame() {
  const { t } = useTranslation();
  const [choices, setChoices] = useState<boolean[]>([]);
  const g = leapGame(choices);
  const done = choices.length >= YEARS || g.leftSpringAt !== null;
  return (
    <section className="overlay" data-testid="overlay-leap-game">
      <h3>{t("overlay.leapGame.title")}</h3>
      <SeasonBand marks={g.offsets.map((o, k) => ({ offset: o, key: k, strong: k === g.offsets.length - 1 }))} />
      <p>
        {t("overlay.leapGame.year", { n: choices.length, of: YEARS })} · {t("overlay.leapGame.added")} <span data-testid="leap-game-count">{g.leaps}</span>
      </p>
      <div className="learn-buttons">
        <button type="button" data-testid="leap-game-plain" disabled={done} onClick={() => setChoices([...choices, false])}>
          {t("overlay.leapGame.plain")}
        </button>
        <button type="button" data-testid="leap-game-leap" disabled={done} onClick={() => setChoices([...choices, true])}>
          {t("overlay.leapGame.leap")}
        </button>
      </div>
      <div className="learn-buttons">
        <button type="button" data-testid="leap-game-real" onClick={() => setChoices([...REAL_LEAPS])}>
          {t("overlay.leapGame.real")}
        </button>
        <button type="button" data-testid="leap-game-again" onClick={() => setChoices([])}>
          {t("overlay.leapGame.again")}
        </button>
      </div>
      {done && (
        <p data-testid="leap-game-result" className={g.allSpring ? "verdict verdict-VISIBLE" : "verdict verdict-NOT_VISIBLE"}>
          {g.allSpring ? t("overlay.leapGame.kept", { n: g.leaps }) : t("overlay.leapGame.left", { n: g.leftSpringAt })}
        </p>
      )}
    </section>
  );
}

/* ---------- Lesson 7 ---------- */

const JAR = jarYears(1);
/** Lesson 7, beats 1–2: the jar of nineteenths (Rambam 6:10–11). Beat 1 counts presses as years; beat 2 runs to 19. */
function LeapJar() {
  const { t } = useTranslation();
  const index = useLesson((s) => s.index);
  const presses = useLesson((s) => (s.overlays.includes("leap-jar") ? s.presses : 0));
  const run = index >= 1 && presses >= 1;
  const ran = useChain(19, run, 350);
  const years = index === 0 ? Math.min(4, presses) : run ? Math.max(4, ran) : 4;
  const level = years === 0 ? 1 : JAR.level[years - 1]!;
  const full = JAR.leaps.filter((y) => y <= years);
  const H0 = 150;
  return (
    <section className="overlay" data-testid="overlay-leap-jar">
      <h3>{t("overlay.jar.title")}</h3>
      <svg viewBox="0 0 120 170" width="120" height="170" role="img" aria-label={t("overlay.jar.title")}>
        <rect x="30" y="10" width="60" height={H0} rx="6" fill="none" stroke="currentColor" strokeOpacity="0.6" />
        <rect x="31" y={10 + H0 - (level / 19) * H0} width="58" height={(level / 19) * H0} fill="#7fb0ff" fillOpacity="0.6" />
        {Array.from({ length: 18 }, (_, k) => (
          <line key={k} x1="30" x2="38" y1={10 + H0 - ((k + 1) / 19) * H0} y2={10 + H0 - ((k + 1) / 19) * H0} stroke="currentColor" strokeOpacity="0.4" />
        ))}
      </svg>
      <p>{t("overlay.jar.level", { year: years, n: level })}</p>
      <p>
        {t("overlay.jar.leaps")} <span data-testid="jar-leaps">{full.join(", ")}</span>
      </p>
    </section>
  );
}

/** Lesson 7, beat 3: twelve years of twelve months and seven of thirteen. */
function CycleTally() {
  const { t } = useTranslation();
  const months = Number(CALENDAR_CHECKS_ALL("calendar.cycleMonths"));
  return (
    <section className="overlay" data-testid="overlay-cycle-tally">
      <h3>{t("overlay.tally.title")}</h3>
      <svg viewBox="0 0 230 80" width="230" height="80" role="img" aria-label={t("overlay.tally.title")}>
        {Array.from({ length: 19 }, (_, k) => {
          const leap = JAR.leaps.includes(k + 1);
          return (
            <g key={k}>
              {Array.from({ length: leap ? 13 : 12 }, (_, m) => (
                <rect key={m} x={4 + k * 12} y={62 - m * 4.4} width="9" height="3.4" fill={m === 12 ? "#ffd060" : "#7fb0ff"} />
              ))}
              <text x={8.5 + k * 12} y="76" fontSize="7" fill="currentColor" textAnchor="middle">{k + 1}</text>
            </g>
          );
        })}
      </svg>
      <p data-testid="tally-months">{t("overlay.tally.sum", { plain: 12 * 12, leap: 7 * 13, n: months })}</p>
    </section>
  );
}

/** "d-h-ch-r" → "h:ch" words. */
const leftOverText = (t: TFunction, dhpr: string) => {
  const [d, h, ch] = dhpr.split("-").map(Number) as [number, number, number];
  return d === 0 && h === 0 && ch === 0 ? t("overlay.leftovers.nothing") : t("overlay.leftovers.hp", { h: h + 24 * d, p: ch });
};
/** Lesson 7, beat 4: 235 months against 19 years on the three rulers (Rambam 9:1, 10:1, and the sky). */
function CycleLeftovers() {
  const { t } = useTranslation();
  const ada = String(CALENDAR_CHECKS_ALL("calendar.cycleLeftover", "ada"));
  const shmuel = String(CALENDAR_CHECKS_ALL("calendar.cycleLeftover", "shmuel"));
  const sky = Number(CALENDAR_CHECKS_ALL("ephemeris.cycleMinusSkyHours", 2026));
  return (
    <section className="overlay" data-testid="overlay-cycle-leftovers">
      <h3>{t("overlay.leftovers.title")}</h3>
      <p className="lesson-row">{t("overlay.rulers.ada")}: {leftOverText(t, ada)}</p>
      <p className="lesson-row">{t("overlay.rulers.shmuel")}: {leftOverText(t, shmuel)}</p>
      <p className="lesson-row" data-testid="leftovers-sky">{t("overlay.rulers.sky")}: {t("overlay.leftovers.sky", { h: sky.toFixed(1) })}</p>
    </section>
  );
}

const WORLDS: [string, string][] = [["Earth", "Moon"], ["Mars", "Deimos"], ["Saturn", "Titan"]];
/** Lesson 7, beats 5, 5a and 5b: the calendar designer (Model; packages/physics calendarLab, ARCHITECTURE 7.5). */
function CalendarDesigner() {
  const { t } = useTranslation();
  const index = useLesson((s) => s.index);
  const presses = useLesson((s) => s.presses);
  const onMoon = index >= 6;
  const w = index === 5 ? WORLDS[Math.min(2, presses)]! : WORLDS[0]!;
  const cycles = useMemo(() => {
    if (onMoon) return worldCalendar("Moon", null).dayCycles;
    if (w[0] === "Earth") return calendarLab(tropicalYear(2026), SYNODIC_MONTH, 7);
    return worldCalendar(w[0], w[1] as never).month!.cycles;
  }, [onMoon, w]);
  const shown = index === 4 ? Math.min(cycles.length - 1, 2 + presses) : cycles.length;
  const rows = cycles.slice(0, shown);
  const next = cycles[shown];
  return (
    <section className="overlay" data-testid="overlay-calendar-designer">
      <h3>{t("overlay.designer.title")}</h3>
      <p className="muted" data-testid="designer-world">
        {onMoon ? t("overlay.designer.moonWorld") : t("overlay.designer.world", { world: t(`body.${w[0]}`), moon: t(`body.${w[1]}`) })}
      </p>
      <table className="designer-table">
        <thead>
          <tr>
            <th>{t("overlay.designer.years")}</th>
            <th>{onMoon ? t("overlay.designer.days") : t("overlay.designer.months")}</th>
            <th>{t("overlay.designer.error")}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((c) => (
            <tr key={c.years} data-testid="designer-row">
              <td>{c.years}</td>
              <td>{c.months.toLocaleString("en-US")}</td>
              <td>{t("overlay.designer.hours", { h: (Math.abs(c.leftOverDays) * 24).toFixed(1) })}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {index === 4 && shown === cycles.length - 1 && next && <p className="muted">{t("overlay.designer.next", { years: next.years })}</p>}
    </section>
  );
}

/** Lesson 7, beat 6: the court's three signs (Rambam 4:2–3; Sanhedrin 11b). Illustration. */
function ThreeSigns() {
  const { t } = useTranslation();
  const n = Math.min(3, useLesson((s) => (s.overlays.includes("three-signs") ? s.presses : 0)));
  const civil = useCivilDate();
  const tekufah = civil(String(CALENDAR_CHECKS_ALL("calendar.tekufahCivil", 5787, 2)));
  const pesach = civil(String(CALENDAR_CHECKS_ALL("calendar.pesachCivil", 5787)));
  return (
    <section className="overlay" data-testid="overlay-three-signs">
      <h3>{t("overlay.signs.title")}</h3>
      <ol>
        <li>{t("overlay.signs.aviv")}</li>
        {n >= 1 && <li>{t("overlay.signs.fruit")}</li>}
        {n >= 2 && <li data-testid="signs-tekufah">{t("overlay.signs.tekufah", { when: tekufah, pesach })}</li>}
      </ol>
      {n >= 3 && <p className="muted">{t("overlay.signs.two")}</p>}
    </section>
  );
}

/** Lesson 7, beat 7: Pesach over a hundred years on three calendars (Model; the mean sky). */
const RIBBON_Y0 = 5787;
const RIBBON_N = 100;
function ThreeRibbons() {
  const { t } = useTranslation();
  const lines = useMemo(() => {
    const heb = Array.from({ length: RIBBON_N }, (_, k) => pesachDayOfYear(RIBBON_Y0 + k));
    const sun = heb[0]!;
    const moon = heb.map((_, k) => {
      const v = sun - k * MOON_YEAR_SHORTFALL;
      return ((((v + 10) % SKY_YEAR) + SKY_YEAR) % SKY_YEAR) - 10;
    });
    return { heb, sun, moon };
  }, []);
  const X = (k: number) => 10 + k * 2.2;
  const Y = (d: number) => 130 - (d + 10) * 1.6;
  // The Moon-alone Pesach moves 11 days a year round the whole year: one dot a year, and only the years it is inside the chart.
  const CHART_TOP = 4;
  const range = CALENDAR_CHECKS_ALL("ephemeris.pesachAfterEquinox", RIBBON_Y0, RIBBON_Y0 + RIBBON_N - 1) as unknown as { min: number; max: number };
  return (
    <section className="overlay" data-testid="overlay-three-ribbons">
      <h3>{t("overlay.ribbons.title")}</h3>
      <svg viewBox="0 0 240 140" width="240" height="140" role="img" aria-label={t("overlay.ribbons.title")}>
        <defs>
          <clipPath id="ribbons-clip">
            <rect x="0" y={CHART_TOP} width="240" height={134 - CHART_TOP} />
          </clipPath>
        </defs>
        <line x1="10" x2="230" y1={Y(0)} y2={Y(0)} stroke="currentColor" strokeOpacity="0.4" strokeDasharray="3 3" />
        <text x="12" y={Y(0) + 10} fontSize="8" fill="currentColor" opacity="0.7">{t("overlay.ribbons.equinox")}</text>
        <g clipPath="url(#ribbons-clip)" data-testid="ribbons-moon">
          {lines.moon.map((v, k) =>
            Y(v) >= CHART_TOP ? <circle key={k} cx={X(k)} cy={Y(v)} r="1.4" fill="#c9c9c9" /> : null,
          )}
        </g>
        <line x1={X(0)} x2={X(RIBBON_N - 1)} y1={Y(lines.sun)} y2={Y(lines.sun)} stroke="#ff9a3c" strokeWidth="1.5" />
        <polyline points={lines.heb.map((v, k) => `${X(k).toFixed(1)},${Y(v).toFixed(1)}`).join(" ")} fill="none" stroke="#7fd48a" strokeWidth="1.5" />
      </svg>
      <ul className="ribbon-legend">
        <li style={{ color: "#c9c9c9" }}>{t("overlay.ribbons.moon")}</li>
        <li style={{ color: "#ff9a3c" }}>{t("overlay.ribbons.sun")}</li>
        <li style={{ color: "#7fd48a" }}>{t("overlay.ribbons.hebrew")}</li>
      </ul>
      <p className="muted" data-testid="ribbons-spread">{t("overlay.ribbons.spread", { a: Math.floor(range.min), b: Math.ceil(range.max), y0: RIBBON_Y0, y1: RIBBON_Y0 + RIBBON_N - 1 })}</p>
    </section>
  );
}

/* ---------- Lesson 8 ---------- */

type RhOut = { molad: string; rules: string; weekday: number; civil: string };
const rhOf = (y: number) => CALENDAR_CHECKS_ALL("calendar.roshHashanah", y) as unknown as RhOut;
const MACHINE_GATES = ["ZAKEN", "GATRAD", "BETUTAKPAT", "ADU"] as const;
const GATE_YEARS = [5788, 5786, 5789, 5766];

function YearInput({ value, onChange, testId }: { value: number; onChange: (y: number) => void; testId: string }) {
  const { t } = useTranslation();
  const [text, setText] = useState(String(value));
  // A four-figure year counts at once; a shorter one on Enter or on leaving the field, so that
  // deleting "5787" key by key does not pass through the years 578, 57 and 5.
  const ok = parseHebrewYear(text) === value;
  const commit = () => {
    const y = parseHebrewYear(text);
    if (y !== null) onChange(y);
  };
  return (
    <div className="year-input">
      <label>
        {t("overlay.machine.year")}{" "}
        <input
          type="text"
          inputMode="numeric"
          enterKeyHint="done"
          autoComplete="off"
          maxLength={4}
          value={text}
          aria-invalid={!ok}
          data-testid={testId}
          onChange={(e) => {
            setText(e.target.value);
            const y = parseHebrewYear(e.target.value);
            if (y !== null && e.target.value.trim().length === 4) onChange(y);
          }}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === "Enter") commit();
          }}
        />
      </label>
      <p className={ok ? "muted" : "muted year-wait"} data-testid={`${testId}-hint`}>
        {ok ? t("overlay.machine.hint") : t("overlay.machine.wait", { y: value })}
      </p>
    </div>
  );
}

/** Lesson 8, beats 1, 2 and 6: the Rosh Hashanah machine (Rambam 7:1–8). The engine of packages/calendar decides. */
function RhMachine() {
  const { t } = useTranslation();
  const civil = useCivilDate();
  const index = useLesson((s) => s.index);
  const presses = useLesson((s) => s.presses);
  const [own, setOwn] = useState(5787);
  const fixed = index === 0 ? 5787 : index === 1 ? (presses >= 1 ? GATE_YEARS[Math.min(4, presses) - 1]! : 5787) : null;
  const year = fixed ?? own;
  const ran = index === 0 ? presses >= 1 : true;
  const r = rhOf(year);
  const [w, h, p] = r.molad.split("-").map(Number) as [number, number, number];
  const closed = new Set(r.rules.split(",").filter(Boolean));
  return (
    <section className="overlay" data-testid="overlay-rh-machine">
      <h3>{t("overlay.machine.title")}</h3>
      {fixed === null ? <YearInput value={own} onChange={setOwn} testId="rh-year" /> : <p data-testid="rh-year-shown">{t("overlay.machine.yearIs", { y: year })}</p>}
      <p>{t("overlay.machine.molad", { day: t(`calc.weekday.${w - 1}`), h, p })}</p>
      <ol className="gates">
        {MACHINE_GATES.map((g) => (
          <li key={g} data-closed={ran && closed.has(g)} className={ran && closed.has(g) ? "gate-closed" : undefined}>
            {t(`calc.dechiyah.${g}`)}: {ran ? (closed.has(g) ? t("overlay.machine.closed") : t("overlay.machine.open")) : "…"}
          </li>
        ))}
      </ol>
      {ran && (
        <p className="verdict verdict-VISIBLE" data-testid="rh-out">
          {t("overlay.machine.out", { day: t(`calc.weekday.${r.weekday - 1}`), date: civil(r.civil) })}
        </p>
      )}
    </section>
  );
}

const REMOVED: ("ADU" | "GATRAD" | "BETUTAKPAT")[] = ["ADU", "GATRAD", "BETUTAKPAT"];
type Without = { y356: number; y382: number; ykFriday: number; ykSunday: number; hoshanaShabbat: number };
/** Lesson 8, beat 3: a gate taken out for the thousand years 5001–6000 (Rosh Hashanah 20a, Sukkah 43b). */
function GateRemoved() {
  const { t } = useTranslation();
  const n = Math.min(3, useLesson((s) => (s.overlays.includes("gate-removed") ? s.presses : 0)));
  const all = useMemo(() => {
    const out: Record<string, Without> = {};
    for (const g of ["NONE", ...REMOVED]) out[g] = CALENDAR_CHECKS_ALL("calendar.withoutGate", g, 5001, 6000) as unknown as Without;
    return out;
  }, []);
  const line = (g: string) => {
    const x = all[g]!;
    if (g === "ADU") return t("overlay.removed.adu", { fri: x.ykFriday, sun: x.ykSunday, hr: x.hoshanaShabbat });
    if (g === "GATRAD") return t("overlay.removed.days", { n: x.y356, d: 356 });
    return t("overlay.removed.days", { n: x.y382, d: 382 });
  };
  return (
    <section className="overlay" data-testid="overlay-gate-removed">
      <h3>{t("overlay.removed.title")}</h3>
      <p className="muted">{t("overlay.removed.all", { n: all.NONE!.y356 + all.NONE!.y382 + all.NONE!.ykFriday + all.NONE!.ykSunday + all.NONE!.hoshanaShabbat })}</p>
      {REMOVED.slice(0, n).map((g) => (
        <p key={g} data-testid={`removed-${g}`}>
          <strong>{t("overlay.removed.without", { gate: t(`calc.dechiyah.${g}`) })}</strong> {line(g)}
        </p>
      ))}
    </section>
  );
}

type Shape = { length: number; leap: boolean; kind: string; cheshvan: number; kislev: number };
const shapeOf = (y: number) => CALENDAR_CHECKS_ALL("calendar.yearShape", y) as unknown as Shape;
/** Lesson 8, beat 4: two years side by side (Rambam 8:5–8). */
function YearLengths() {
  const { t } = useTranslation();
  const civil = useCivilDate();
  const lengths = String(CALENDAR_CHECKS_ALL("calendar.yearLengths", 1, 6000)).split(",").join(", ");
  return (
    <section className="overlay" data-testid="overlay-year-lengths">
      <h3>{t("overlay.lengths.title")}</h3>
      {[5787, 5788].map((y) => {
        const s = shapeOf(y);
        return (
          <p key={y} className="lesson-row" data-testid="year-length">
            {t("overlay.lengths.row", { y, from: civil(rhOf(y).civil), to: civil(rhOf(y + 1).civil), n: s.length, kind: t(`overlay.lengths.${s.kind}`), ch: s.cheshvan, ki: s.kislev })}
          </p>
        );
      })}
      <p className="muted">{t("overlay.lengths.all", { list: lengths })}</p>
    </section>
  );
}

const KEVIYOT = String(CALENDAR_CHECKS_ALL("calendar.keviyotList", 1, 6000)).split(",");
/** Lesson 8, beat 5: the fourteen keviyot (Rambam 8:9–10; the simanim as the Tur gives them). */
function KeviyotWall() {
  const { t } = useTranslation();
  const [year, setYear] = useState(5787);
  const lit = String(CALENDAR_CHECKS_ALL("calendar.keviyah", year));
  const s = shapeOf(year);
  return (
    <section className="overlay" data-testid="overlay-keviyot-wall">
      <h3>{t("overlay.wall.title")}</h3>
      <YearInput value={year} onChange={setYear} testId="keviyah-year" />
      <div className="keviyot" dir="rtl">
        {KEVIYOT.map((k) => (
          <span key={k} data-testid="keviyah" data-lit={k === lit} className={k === lit ? "keviyah keviyah-lit" : "keviyah"}>
            {k}
          </span>
        ))}
      </div>
      <p data-testid="keviyah-says">{t("overlay.wall.says", { y: year, k: isolate(lit), n: s.length, kind: t(`overlay.lengths.${s.kind}`) })}</p>
      <p className="muted">{t("overlay.wall.key")}</p>
    </section>
  );
}

/* ---------- Lesson 9 ---------- */

/** Steps a shown count toward a target, one every `ms` (at once with reduced motion). */
function useStepTo(target: number, ms: number): number {
  const reduce = useSettings((s) => s.reduceMotion);
  const [n, setN] = useState(0);
  useEffect(() => {
    if (reduce) return setN(target);
    const id = setInterval(() => setN((k) => (k < target ? k + 1 : k > target ? target : k)), ms);
    return () => clearInterval(id);
  }, [target, reduce, ms]);
  return n;
}

/** Lesson 9, beat 2: the wheel of the week; Shmuel's year moves tekufat Nisan on 1¼ days (Rambam 9:3). */
function WeekWheel() {
  const { t } = useTranslation();
  const presses = useLesson((s) => (s.overlays.includes("week-wheel") ? s.presses : 0));
  const n = useStepTo(presses >= 2 ? 28 : presses >= 1 ? 4 : 0, 250);
  const shift = Number(CALENDAR_CHECKS_ALL("calendar.shmuelCycleDays", 1));
  const days = n * shift;
  // The week starts at the evening that begins Sunday; tekufat Nisan of year 1 is at the evening that begins Wednesday (day 4).
  const at = 3 + days;
  const angle = (d: number) => ((d % 7) / 7) * 2 * Math.PI - Math.PI / 2;
  const R = 70;
  const hand = angle(at);
  return (
    <section className="overlay" data-testid="overlay-week-wheel">
      <h3>{t("overlay.wheel.title")}</h3>
      <svg viewBox="-100 -100 200 200" width="200" height="200" role="img" aria-label={t("overlay.wheel.title")}>
        <circle r={R} fill="none" stroke="currentColor" strokeOpacity="0.5" />
        {Array.from({ length: 28 }, (_, q) => {
          const a = angle(q / 4);
          const r0 = q % 4 === 0 ? R - 10 : R - 4;
          return <line key={q} x1={r0 * Math.cos(a)} y1={r0 * Math.sin(a)} x2={R * Math.cos(a)} y2={R * Math.sin(a)} stroke="currentColor" strokeOpacity={q % 4 === 0 ? 0.8 : 0.4} />;
        })}
        {Array.from({ length: 7 }, (_, d) => {
          const a = angle(d + 0.5);
          return (
            <text key={d} x={(R + 16) * Math.cos(a)} y={(R + 16) * Math.sin(a) + 3} fontSize="8" fill="currentColor" textAnchor="middle">
              {t(`overlay.wheel.day.${d}`)}
            </text>
          );
        })}
        <line x1="0" y1="0" x2={(R - 14) * Math.cos(hand)} y2={(R - 14) * Math.sin(hand)} stroke="#e8c66a" strokeWidth="3" />
        <circle r="3" fill="#e8c66a" />
      </svg>
      <p>
        {t("overlay.wheel.years", { n })} <span data-testid="wheel-days">{String(days)}</span> {t("overlay.wheel.days")}
      </p>
      {n === 4 && <p className="muted">{t("overlay.wheel.four")}</p>}
      {n === 28 && <p className="verdict verdict-VISIBLE">{t("overlay.wheel.home")}</p>}
    </section>
  );
}

/** Lesson 9, beat 4: the three mornings (calendar.birkatMorning); the clock goes to each (`birkat-morning`). */
function BirkatTimeline() {
  const { t } = useTranslation();
  const civil = useCivilDate();
  const k = useLesson((s) => (s.overlays.includes("birkat-timeline") ? s.presses : 0));
  const mornings = [5741, 5769, 5797].map((y) => ({ y, date: String(CALENDAR_CHECKS_ALL("calendar.birkatMorning", y)) }));
  return (
    <section className="overlay" data-testid="overlay-birkat-timeline">
      <h3>{t("overlay.birkat.title")}</h3>
      <ol>
        {mornings.map((m, i) => (
          <li key={m.y} className={k > 0 && (k - 1) % 3 === i ? "gate-closed" : undefined}>
            {t("overlay.birkat.row", { y: m.y, date: civil(m.date) })}
          </li>
        ))}
      </ol>
      <p className="muted">{t("overlay.birkat.next", { y: String(CALENDAR_CHECKS_ALL("calendar.birkatYears", 5798, 5830)) })}</p>
    </section>
  );
}

/** Lesson 9, beat 5: Shmuel's tekufat Nisan against the real equinox, 2037. */
function ShmuelGap() {
  const { t } = useTranslation();
  const eq = String(CALENDAR_CHECKS_ALL("ephemeris.marchEquinox", 2037));
  const tq = String(CALENDAR_CHECKS_ALL("calendar.tekufahCivil", 5797, 2));
  const civil = useCivilDate();
  const gap = Number(CALENDAR_CHECKS_ALL("ephemeris.shmuelAfterEquinox", 2037));
  const per = Number(CALENDAR_CHECKS_ALL("ephemeris.shmuelGapPer128", 2037));
  const X = (d: number) => 10 + d * 7;
  return (
    <section className="overlay" data-testid="overlay-shmuel-gap">
      <h3>{t("overlay.gap.title")}</h3>
      <svg viewBox="0 0 230 50" width="230" height="50" role="img" aria-label={t("overlay.gap.title")}>
        <line x1="10" x2="220" y1="25" y2="25" stroke="currentColor" strokeOpacity="0.5" />
        <line x1={X(0)} x2={X(0)} y1="12" y2="38" stroke="#7fd48a" strokeWidth="3" />
        <line x1={X(gap)} x2={X(gap)} y1="12" y2="38" stroke="#e8c66a" strokeWidth="3" />
        <text x={X(gap / 2)} y="20" fontSize="9" fill="currentColor" textAnchor="middle">{t("overlay.gap.days", { d: gap.toFixed(1) })}</text>
      </svg>
      <p style={{ color: "#7fd48a" }}>{t("overlay.gap.equinox", { date: civil(eq) })}</p>
      <p style={{ color: "#e8c66a" }}>{t("overlay.gap.shmuel", { date: civil(tq) })}</p>
      <p className="muted">{t("overlay.gap.grows", { d: per.toFixed(2) })}</p>
    </section>
  );
}

/** Lesson 9, beat 5a: the calendar designer counting days in years (Model; world/calendarHere.ts). */
function DayDesigner() {
  const { t } = useTranslation();
  const presses = useLesson((s) => (s.overlays.includes("day-designer") ? s.presses : 0));
  const cycles = useMemo(() => worldCalendar("Earth", null).dayCycles, []);
  const rows = cycles.slice(0, Math.min(cycles.length, 2 + presses));
  return (
    <section className="overlay" data-testid="overlay-day-designer">
      <h3>{t("overlay.designer.title")}</h3>
      <p className="muted">{t("overlay.designer.earthDays")}</p>
      <table className="designer-table">
        <thead>
          <tr>
            <th>{t("overlay.designer.years")}</th>
            <th>{t("overlay.designer.days")}</th>
            <th>{t("overlay.designer.error")}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((c) => (
            <tr key={c.years} data-testid="designer-row">
              <td>{c.years}</td>
              <td>{c.months.toLocaleString("en-US")}</td>
              <td>{t("overlay.designer.hours", { h: (Math.abs(c.leftOverDays) * 24).toFixed(1) })}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

/** Lesson 9, beat 6: the first request for rain outside Israel (Taanit 10a; SPEC 3.3). */
function TalUmatar() {
  const { t } = useTranslation();
  const civil = useCivilDate();
  const rows = [5787, 5788, 5789, 5861, 5864].map((y) => ({ y, date: String(CALENDAR_CHECKS_ALL("calendar.talUmatar", y)) }));
  return (
    <section className="overlay" data-testid="overlay-tal-umatar">
      <h3>{t("overlay.rain.title")}</h3>
      <ul>
        {rows.map((r) => (
          <li key={r.y}>{t("overlay.rain.row", { y: r.y, date: civil(r.date) })}</li>
        ))}
      </ul>
    </section>
  );
}

/* ---------- Lesson 10 ---------- */

/** Lesson 10, beat 1: four rulers against the sky's year (minutes too long; Rav Ada's day in ~216 years). */
function FourRulers() {
  const { t } = useTranslation();
  const rows = (["shmuel", "ada", "civil"] as const).map((k) => ({ k, m: Number(CALENDAR_CHECKS_ALL("ephemeris.yearMinutesOver", k, 2026)) }));
  const perDay = Number(CALENDAR_CHECKS_ALL("ephemeris.yearsPerDay", "ada", 2026));
  const W = 180;
  return (
    <section className="overlay" data-testid="overlay-four-rulers">
      <h3>{t("overlay.fourRulers.title")}</h3>
      <p className="lesson-row">{t("overlay.rulers.sky")}: {t("overlay.rulers.skySign")}</p>
      {rows.map((r) => (
        <div key={r.k} className="lesson-row">
          <span>{t(`overlay.fourRulers.${r.k}`)}: {t("overlay.fourRulers.over", { m: r.m.toFixed(2) })}</span>
          <svg viewBox={`0 0 ${W} 8`} width={W} height="8" aria-hidden="true">
            <rect x="0" y="1" width={(r.m / 12) * W} height="6" fill="#e8c66a" />
          </svg>
        </div>
      ))}
      <p className="muted">{t("overlay.fourRulers.adaDay", { n: Math.round(perDay) })}</p>
    </section>
  );
}

const PESACH_SPANS: [number, number][] = [
  [5761, 5860],
  [6761, 6860],
  [8761, 8860],
];
/** Lesson 10, beat 2: the civil date of 15 Nisan, one dot a year, now and 1,000 and 3,000 years on. */
function PesachDrift() {
  const { t, i18n } = useTranslation();
  const n = Math.min(2, useLesson((s) => (s.overlays.includes("pesach-drift") ? s.presses : 0)));
  const [y0, y1] = PESACH_SPANS[n]!;
  const dots = useMemo(() => {
    const out: { k: number; d: number }[] = [];
    for (let y = y0; y <= y1; y++) {
      const iso = String(CALENDAR_CHECKS_ALL("calendar.pesachCivil", y));
      const [, mm, dd] = iso.split("-").map(Number) as [number, number, number];
      out.push({ k: y - y0, d: (mm - 3) * 31 + dd });
    }
    return out;
  }, [y0, y1]);
  const r = CALENDAR_CHECKS_ALL("calendar.pesachRange", y0, y1) as unknown as { first: string; last: string };
  const fmt = (md: string) => new Intl.DateTimeFormat(i18n.language, { day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(`2001-${md}T12:00:00Z`));
  const X = (k: number) => 10 + k * 2.2;
  const Y = (d: number) => 100 - (d - 20) * 1.6;
  return (
    <section className="overlay" data-testid="overlay-pesach-drift">
      <h3>{t("overlay.pesach.title")}</h3>
      <svg viewBox="0 0 240 110" width="240" height="110" role="img" aria-label={t("overlay.pesach.title")}>
        {[["03-31", 31], ["04-30", 61]].map(([lab, d]) => (
          <g key={lab as string}>
            <line x1="10" x2="230" y1={Y(d as number)} y2={Y(d as number)} stroke="currentColor" strokeOpacity="0.25" />
          </g>
        ))}
        {dots.map((p) => (
          <circle key={p.k} cx={X(p.k)} cy={Y(p.d)} r="1.4" fill="#7fd48a" />
        ))}
      </svg>
      <p className="muted">{t("overlay.pesach.lines", { a: fmt("03-31"), b: fmt("04-30") })}</p>
      <p data-testid="pesach-range" data-range={`${r.first}/${r.last}`}>
        {t("overlay.pesach.range", { y0, y1, first: fmt(r.first), last: fmt(r.last) })}
      </p>
    </section>
  );
}

const POLE_STARS: { id: string; key: string; y0: number; y1: number; step: number }[] = [
  { id: "Thuban", key: "thuban", y0: -3500, y1: -2000, step: 1 },
  { id: "Polaris", key: "polaris", y0: 1900, y1: 2300, step: 1 },
  { id: "Vega", key: "vega", y0: 12000, y1: 16000, step: 2 },
];
/** Lesson 10 beat 6 (Phase 4b): the key to the calendar ribbon drawn round the Earth's orbit (overlay "orbit-ribbon"). */
function OrbitRibbonKey() {
  const { t } = useTranslation();
  const f = useMemo(() => ribbonFacts(), []);
  return (
    <section className="overlay" data-testid="overlay-orbit-ribbon-key">
      <h3>{t("overlay.orbitRibbon.title")}</h3>
      <p>{t("overlay.orbitRibbon.body", { from: isolate(RIBBON_FIRST_YEAR), to: isolate(RIBBON_FIRST_YEAR + RIBBON_YEARS - 1), years: isolate(RIBBON_YEARS), months: isolate(f.months) })}</p>
      <p data-testid="ribbon-nisan">
        <span className="ribbon-swatch" style={{ background: "#ffd36e" }} /> {t("overlay.orbitRibbon.nisan", { before: isolate(Math.round(-f.nisanEarliestDays)), after: isolate(Math.round(f.nisanLatestDays)) })}
      </p>
      <p data-testid="ribbon-added">
        <span className="ribbon-swatch" style={{ background: "#ff8a65" }} /> {t("overlay.orbitRibbon.added", { n: isolate(f.leapYears) })}
      </p>
    </section>
  );
}

/** Lesson 10, bridge 2a (P4-A1): the pole's slow circle, a Model panel from packages/sky's precession (SPEC-SKY 7). */
function PoleCircle() {
  const { t } = useTranslation();
  const n = Math.min(3, useLesson((s) => (s.overlays.includes("pole-circle") ? s.presses : 0)));
  // Looking down on the north pole of the ecliptic (the catalogue's own J2000 ecliptic axes), the sky seen from inside.
  const S = 3.2; // px a degree from the ecliptic pole
  const proj = (v: readonly [number, number, number]) => {
    const d = Math.acos(Math.max(-1, Math.min(1, v[2]))) / (Math.PI / 180);
    const a = Math.atan2(v[1], v[0]);
    return [d * S * Math.cos(a), d * S * Math.sin(a)] as const;
  };
  const path = useMemo(() => {
    const pts: string[] = [];
    for (let y = -13000; y <= 13000; y += 250) {
      const [x, z] = proj(equToEcl(equatorPoleEqu(y)) as [number, number, number]);
      pts.push(`${x.toFixed(1)},${z.toFixed(1)}`);
    }
    return pts.join(" ");
  }, []);
  const shown = n === 0 ? null : POLE_STARS[n - 1]!;
  const result = useMemo(() => (shown ? poleNearest(shown.id, shown.y0, shown.y1, shown.step) : null), [shown]);
  const year = result?.year ?? 2026;
  const [px, py] = proj(equToEcl(equatorPoleEqu(year)) as [number, number, number]);
  const starPts = POLE_STARS.map((s) => ({ s, xy: proj(refStarDirection(s.id, year)) }));
  return (
    <section className="overlay" data-testid="overlay-pole-circle">
      <h3>{t("overlay.pole.title")}</h3>
      <svg viewBox="-110 -110 220 220" width="170" height="170" role="img" aria-label={t("overlay.pole.title")}>
        <polyline points={path} fill="none" stroke="currentColor" strokeOpacity="0.4" strokeDasharray="2 3" />
        <circle r="2" fill="currentColor" opacity="0.6" />
        {starPts.map(({ s, xy }) => (
          <g key={s.id}>
            <circle cx={xy[0]} cy={xy[1]} r="2.5" fill="#cfd8ff" />
            <text x={xy[0] + 5} y={xy[1] + 3} fontSize="9" fill="currentColor">{t(`overlay.pole.${s.key}`)}</text>
          </g>
        ))}
        <circle cx={px} cy={py} r="4" fill="none" stroke="#e8c66a" strokeWidth="2" />
      </svg>
      <p className="muted">{t("overlay.pole.key")}</p>
      {result && shown ? (
        <p>
          {t("overlay.pole.year")} <span data-testid="pole-year">{String(result.year)}</span>:{" "}
          {t(shown.key === "vega" ? "overlay.pole.highest" : "overlay.pole.nearest", { star: t(`overlay.pole.${shown.key}`), d: shown.key === "vega" ? result.declination.toFixed(2) : result.polarDistance.toFixed(2) })}
        </p>
      ) : (
        <p>{t("overlay.pole.now")}</p>
      )}
    </section>
  );
}

/** Lesson 10, beat 3: the molad against the true new Moon, the Rambam's time and ours (ephemeris.newMoonMinusMolad). */
function MoladDrift() {
  const { t } = useTranslation();
  const over = Number(CALENDAR_CHECKS_ALL("ephemeris.moladMonthOverSkySeconds"));
  const rows = useMemo(
    () =>
      ([[4938, 4947], [5780, 5789]] as const).map(([a, b]) => ({ a, b, mean: (CHECKS["ephemeris.newMoonMinusMolad"]!(a, b) as { mean: number }).mean })),
    [],
  );
  return (
    <section className="overlay" data-testid="overlay-molad-drift">
      <h3>{t("overlay.moladDrift.title")}</h3>
      <p>{t("overlay.moladDrift.month", { s: over.toFixed(2) })}</p>
      {rows.map((r) => (
        <p key={r.a} className="lesson-row">
          {t("overlay.moladDrift.row", { a: r.a, b: r.b, h: Math.abs(r.mean).toFixed(1) })}
        </p>
      ))}
    </section>
  );
}

export const LESSON_PANELS = {
  "witness-map": WitnessMap,
  court: Court,
  mekudash: Mekudash,
  beacons: Beacons,
  messengers: Messengers,
  "noon-shadow": NoonShadow,
  "tekufah-orbit": TekufahOrbit,
  "sun-distance": SunDistance,
  "tilt-model": TiltModel,
  "tilt-compare": TiltCompare,
  "three-rulers": ThreeRulers,
  "tekufah-steps": TekufahSteps,
  "twelve-moons": TwelveMoons,
  "calendar-ribbon": CalendarRibbon,
  "leap-game": LeapGame,
  "leap-jar": LeapJar,
  "cycle-tally": CycleTally,
  "cycle-leftovers": CycleLeftovers,
  "calendar-designer": CalendarDesigner,
  "three-signs": ThreeSigns,
  "three-ribbons": ThreeRibbons,
  "rh-machine": RhMachine,
  "gate-removed": GateRemoved,
  "year-lengths": YearLengths,
  "keviyot-wall": KeviyotWall,
  "week-wheel": WeekWheel,
  "birkat-timeline": BirkatTimeline,
  "shmuel-gap": ShmuelGap,
  "day-designer": DayDesigner,
  "tal-umatar": TalUmatar,
  "four-rulers": FourRulers,
  "pesach-drift": PesachDrift,
  "pole-circle": PoleCircle,
  "orbit-ribbon-key": OrbitRibbonKey,
  "molad-drift": MoladDrift,
} as const;
