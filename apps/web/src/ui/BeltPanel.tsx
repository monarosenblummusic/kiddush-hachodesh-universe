/**
 * The belt panel (U5, docs/U5-PLAN.md section 1): what the belt is, what is drawn (the key of colours), how empty it
 * is, the nearest drawn asteroid, and the gaps Jupiter clears, as a chart of the numbered asteroids' orbit sizes with
 * the resonances marked. Shown in Explore while the asteroids are on, and in a lesson step that shows `belt-panel`.
 */
import { useTranslation } from "react-i18next";
import { PLANET_FACTS, SMALL_CLASSES, resonanceAu } from "@khu/ephemeris";
import { asteroidFile, asteroidInfo, loadAsteroids } from "../data/asteroids.ts";
import { ASTEROIDS_PER_TIER, CLASS_COLOUR, GAPS, beltState, liveBeltPlaces, nearestTo } from "../world/asteroids.ts";
import { shown } from "../world/pick.ts";
import { drawnPositionsAt, tree, world } from "../world/world.ts";
import { useInstruments, useLesson, useSettings, useTier, useUi, useWorldView } from "../state/stores.ts";
import { useEffect, useState } from "react";
import { formatDistance } from "./format.ts";

const AU_KM = 149_597_870.7;

function GapChart() {
  const { t, i18n } = useTranslation();
  const info = asteroidInfo();
  if (!info) return null;
  const g = info.gaps;
  const W = 300;
  const H = 90;
  const from = 2.0;
  const to = 3.6;
  const x = (a: number) => ((a - from) / (to - from)) * W;
  const k0 = Math.round((from - g.fromAu) / g.binAu);
  const k1 = Math.round((to - g.fromAu) / g.binAu);
  const bins = g.counts.slice(k0, k1);
  const max = Math.max(...bins);
  const aJ = (PLANET_FACTS.Jupiter.periKm! + PLANET_FACTS.Jupiter.aphKm!) / 2 / AU_KM;
  const num = (n: number, d = 1) => n.toLocaleString(i18n.language === "he" ? "he-IL" : "en-GB", { maximumFractionDigits: d, minimumFractionDigits: d });
  return (
    <figure className="gap-chart" data-testid="belt-gaps" dir="ltr">
      <svg viewBox={`0 0 ${W} ${H + 26}`} width="100%" role="img" aria-label={t("belt.gaps")}>
        {bins.map((c, i) => (
          <rect key={i} x={(i / bins.length) * W} y={H - (c / max) * H} width={W / bins.length + 0.2} height={(c / max) * H} className="gap-bar" />
        ))}
        {GAPS.map(([p, q]) => {
          const a = resonanceAu(p, q, aJ);
          return (
            <g key={`${p}${q}`} data-testid={`gap-${p}-${q}`}>
              <line x1={x(a)} x2={x(a)} y1={0} y2={H} className="gap-mark" />
              <text x={x(a)} y={H + 11} textAnchor="middle" className="gap-label">{`${p}:${q}`}</text>
            </g>
          );
        })}
        {[2, 2.5, 3, 3.5].map((a) => (
          <text key={a} x={x(a)} y={H + 23} textAnchor="middle" className="gap-axis">
            {num(a)}
          </text>
        ))}
      </svg>
      <figcaption>{t("belt.gapsAxis")}</figcaption>
    </figure>
  );
}

export function BeltPanel({ onClose, embedded }: { onClose?: () => void; embedded?: boolean }) {
  const { t, i18n } = useTranslation();
  const units = useSettings((s) => s.units);
  const tier = useTier((s) => s.inUse);
  const jd = useWorldView((s) => s.jd);
  const [gaps, setGaps] = useState(true);
  const f = asteroidFile();
  const info = asteroidInfo();
  if (!f || !info) return null;
  const lang = i18n.language;
  const n = Math.min(f.count, ASTEROIDS_PER_TIER[tier ?? "low"]);
  const st = beltState(f, jd);
  let nearest: string | null = null;
  if (shown.current) {
    // The places the picture was drawn from (U5 audit S8): no second solution at the panel's own date.
    const places = liveBeltPlaces(f);
    const sun = drawnPositionsAt(jd).bodies.get("Sun")!;
    const sunEye = tree.relative(shown.current.eye, sun, jd, "SOLAR");
    const drawn = places.peek();
    const near = nearestTo(drawn && drawn.n >= n ? drawn.helio : places.at(jd, n).helio, f, n, st.classes, sunEye);
    if (near) nearest = formatDistance(near.distanceAu * tree.get("SOLAR").unitMeters, lang, (x) => t("menu.au", { n: x }), { units, million: (x) => t("hud.millionKm", { n: x }) });
  }
  const loc = lang === "he" ? "he-IL" : "en-GB";
  return (
    <section className={embedded ? "belt-panel embedded" : "belt-panel"} data-testid="belt-panel" aria-label={t("belt.title")}>
      <header>
        <h2>{t("belt.title")}</h2>
        {onClose && (
          <button type="button" className="close" aria-label={t("belt.close")} onClick={onClose}>
            ×
          </button>
        )}
      </header>
      <p>{t("belt.what")}</p>
      <p data-testid="belt-drawn">{t("belt.drawn", { n: `⁦${n.toLocaleString(loc)}⁩` })}</p>
      <ul className="belt-key">
        {SMALL_CLASSES.filter((c) => st.classes.includes(c)).map((c) => (
          <li key={c}>
            <span className="belt-swatch" style={{ background: CLASS_COLOUR[c] }} /> {t(`belt.key.${c}`)}
          </li>
        ))}
      </ul>
      <p data-testid="belt-empty">
        {t("belt.empty", { count: `⁦${info.spacing.ofNumbered.toLocaleString(loc)}⁩`, km: `⁦${(Math.round(info.spacing.medianNearestKm / 1e5) * 1e5).toLocaleString(loc)}⁩` })}
      </p>
      {nearest && <p data-testid="belt-nearest">{t("belt.nearest", { d: `⁦${nearest}⁩` })}</p>}
      <button type="button" aria-expanded={gaps} onClick={() => (setGaps(!gaps), world.invalidate())}>
        {t("belt.gaps")}
      </button>
      {gaps && (
        <>
          <p className="belt-small">{t("belt.gapsWhat")}</p>
          <GapChart />
        </>
      )}
    </section>
  );
}

/**
 * Where the panel shows: in Explore while the asteroids are on and the panel has not been closed (a button reopens
 * it), and in a lesson step that shows `belt-panel`. The calendar panel, when open, takes the place first.
 */
export function BeltPanelSlot() {
  const { t } = useTranslation();
  const mode = useUi((s) => s.mode);
  const belt = useInstruments((s) => s.belt);
  const calendar = useInstruments((s) => s.calendar);
  const overlays = useLesson((s) => s.overlays);
  const [closed, setClosed] = useState(false);
  const [, loaded] = useState(0);
  // In a lesson step the panel sits inside the lesson panel (LessonBeltPanel), so it never covers the step's buttons.
  const inLesson = overlays.includes("belt-panel");
  const want = !inLesson && mode === "explore" && belt && calendar === null;
  useEffect(() => {
    if (want) void loadAsteroids(() => loaded((n) => n + 1));
  }, [want]);
  useEffect(() => setClosed(false), [belt]);
  if (!want) return null;
  if (closed)
    return (
      <button type="button" className="belt-reopen" data-testid="belt-reopen" onClick={() => setClosed(false)}>
        {t("belt.show")}
      </button>
    );
  return <BeltPanel onClose={() => setClosed(true)} />;
}

/** The belt panel inside the lesson panel, for a step that shows `belt-panel`. */
export function LessonBeltPanel() {
  const [, loaded] = useState(0);
  useEffect(() => {
    void loadAsteroids(() => loaded((n) => n + 1));
  }, []);
  return <BeltPanel embedded />;
}
