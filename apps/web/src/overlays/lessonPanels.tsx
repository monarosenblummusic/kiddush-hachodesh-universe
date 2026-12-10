/**
 * The panels of Lessons 4–10 (Phase 4; STORYBOARDS 3), in the manner of panels.tsx: self-contained drawings,
 * registered by id. A beat that asks the learner to do something counts their presses (`useLesson.presses`)
 * and the panel draws what that many presses have shown. Every number comes from an engine or a check.
 */
import { useEffect, useMemo, useState, type ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { visibility } from "@khu/calendar";
import { JERUSALEM, crescent, type CrescentReport } from "@khu/ephemeris";
import { useLesson, useSettings } from "../state/stores.ts";
import { formatAngle } from "../modes/calculator/format.ts";
import { jdOfIso } from "../modes/learn/checks.ts";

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
  const side = t(c.moonAzDeg > c.sunAzDeg ? "overlay.court.north" : "overlay.court.south");
  return (
    <div className="court-pair" data-testid={`court-pair-${p}`}>
      <Sketch limbDeg={wrong ? c.brightLimbDeg + 180 : c.brightLimbDeg} />
      <div>
        <strong>{t("overlay.court.pair", { p: p.toUpperCase() })}</strong>
        {p === "c" && <p className="muted">{t("overlay.court.evening", { date: PAIR_C })}</p>}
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

export const LESSON_PANELS = {
  "witness-map": WitnessMap,
  court: Court,
  mekudash: Mekudash,
  beacons: Beacons,
  messengers: Messengers,
} as const;
