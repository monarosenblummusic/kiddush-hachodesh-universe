/**
 * Panels of Phase 4b for Journeys 1–3 (U2-AUDIT O1): Journey 1's stopwatch, Journey 2's two pictures and light meter,
 * Journey 3's lap counter. Each reads the clock and computes from the same engines as the Journey's checks.
 */
import { useEffect, useState, type ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { useWorldView } from "../state/stores.ts";
import { writeClock } from "../world/clock.ts";
import { world } from "../world/world.ts";
import { BEAM_PACES, beamAt, beamMarks } from "../modes/learn/beam.ts";
import { JOURNEY_CHECKS } from "../modes/learn/journeyChecks.ts";

const num = (x: number, d: number, lang: string) => `⁦${x.toLocaleString(lang === "he" ? "he-IL" : "en-GB", { minimumFractionDigits: d, maximumFractionDigits: d })}⁩`;

/** Journey 1, beats 2–4: how long since the light left the Sun, how far it has gone, the roads it has crossed. */
function BeamStopwatch(): ReactElement {
  const { t, i18n } = useTranslation();
  const jd = useWorldView((s) => s.jd);
  const b = beamAt(jd);
  // The stopwatch stops when the light lands (PHASE4B-AUDIT S3): 8:19, the light's time from the Sun to the hilltop.
  const shown = b.landed ? beamMarks()[2]!.minutes : b.minutes;
  const m = Math.floor(shown);
  const s = Math.min(59.9, (shown - m) * 60);
  const pace = (rate: number) => {
    if (writeClock({ rate, playing: true }, "lesson")) world.invalidate();
  };
  return (
    <section className="overlay" data-testid="overlay-beam-stopwatch">
      <h3>{t("overlay.beam.title")}</h3>
      <p className="stopwatch" data-testid="beam-time" dir="ltr">
        {m}:{s.toFixed(1).padStart(4, "0")}
      </p>
      <p className="muted">{t("overlay.beam.since")}</p>
      <p data-testid="beam-km">{t("overlay.beam.distance", { km: num(b.km / 1e6, 1, i18n.language) })}</p>
      <ul className="beam-marks">
        {beamMarks().map((k) => {
          const passed = b.minutes >= k.minutes;
          return (
            <li key={k.id} data-testid={`beam-mark-${k.id}`} data-passed={passed} className={passed ? "beam-passed" : undefined}>
              {t(k.id === "Earth" ? "overlay.beam.home" : "overlay.beam.mark", { body: t(`body.${k.id}`), min: num(k.minutes, 2, i18n.language) })}
              {passed ? " ✓" : ""}
            </li>
          );
        })}
      </ul>
      {b.landed && <p data-testid="beam-landed">{t("overlay.beam.landed")}</p>}
      <div className="row">
        <span className="muted">{t("overlay.beam.pace")}</span>{" "}
        <button type="button" data-testid="beam-pace-real" onClick={() => pace(BEAM_PACES.real)}>
          {t("overlay.beam.real")}
        </button>{" "}
        <button type="button" data-testid="beam-pace-fast" onClick={() => pace(BEAM_PACES.fast)}>
          {t("overlay.beam.fast")}
        </button>
      </div>
    </section>
  );
}

/** A disc lit to `pct` per cent, its lit side to the right (or left): the terminator is an ellipse. */
function Phase({ pct, r, litRight, fill, label }: { pct: number; r: number; litRight: boolean; fill: string; label: string }): ReactElement {
  const k = Math.min(1, Math.max(0, pct / 100));
  // The lit limb is a half circle; the terminator a half ellipse of semi-axis r·|1 − 2k|, bulging out past the
  // middle when more than half is lit.
  const rx = Math.abs(1 - 2 * k) * r;
  const sweepLimb = litRight ? 1 : 0;
  const sweepTerm = (k > 0.5) === litRight ? 1 : 0;
  const d = `M 0 ${-r} A ${r} ${r} 0 0 ${sweepLimb} 0 ${r} A ${rx} ${r} 0 0 ${sweepTerm} 0 ${-r} Z`;
  return (
    <g role="img" aria-label={label}>
      <circle r={r} fill="#1b1f27" stroke="#3a4150" />
      {k > 0.0005 && <path d={d} fill={fill} />}
    </g>
  );
}

/** Journey 2, beat 3: the Earth as the Moon sees it beside the Moon as the hilltop sees it; the two add up to a whole. */
function TwoPictures(): ReactElement {
  const { t, i18n } = useTranslation();
  const jd = useWorldView((s) => s.jd);
  const p = JOURNEY_CHECKS["ephemeris.phasesAt"]!(jd) as unknown as { earthLit: number; moonLit: number };
  const day = (d: number) => {
    // From the clock itself, not the last published moment, so quick presses each count a day.
    if (writeClock({ jd: world.clock.jd + d, playing: false }, "lesson")) world.invalidate();
  };
  return (
    <section className="overlay" data-testid="overlay-two-pictures">
      <h3>{t("overlay.twoPictures.title")}</h3>
      <svg viewBox="-110 -48 220 96" width="220" height="96">
        <g transform="translate(-55 0)">
          <Phase pct={p.earthLit} r={40} litRight={false} fill="#7fb3ff" label={t("overlay.twoPictures.earth")} />
        </g>
        <g transform="translate(55 0)">
          <Phase pct={p.moonLit} r={40} litRight fill="#e9e4d4" label={t("overlay.twoPictures.moon")} />
        </g>
      </svg>
      <p data-testid="two-earth">{t("overlay.twoPictures.earthLit", { pct: num(p.earthLit, 2, i18n.language) })}</p>
      <p data-testid="two-moon">{t("overlay.twoPictures.moonLit", { pct: num(p.moonLit, 2, i18n.language) })}</p>
      <p className="muted" data-testid="two-sum">{t("overlay.twoPictures.sum", { pct: num(p.earthLit + p.moonLit, 0, i18n.language) })}</p>
      <div className="row">
        <button type="button" data-testid="two-back" onClick={() => day(-1)}>{t("overlay.twoPictures.back")}</button>{" "}
        <button type="button" data-testid="two-on" onClick={() => day(1)}>{t("overlay.twoPictures.on")}</button>
      </div>
    </section>
  );
}

/** Journey 2, beat 4: the Earth's light on the ground of the Moon, against a full Moon's at home. */
function LightMeter(): ReactElement {
  const { t, i18n } = useTranslation();
  const jd = useWorldView((s) => s.jd);
  const here = (JOURNEY_CHECKS["ephemeris.phasesAt"]!(jd) as unknown as { earthLux: number }).earthLux;
  const home = Number(JOURNEY_CHECKS["sky.magnitudeToLux"]!(-12.717));
  return (
    <section className="overlay" data-testid="overlay-light-meter">
      <h3>{t("overlay.lightMeter.title")}</h3>
      <p className="stopwatch" data-testid="meter-lux">{t("overlay.lightMeter.lux", { lux: num(here, 2, i18n.language) })}</p>
      <p>{t("overlay.lightMeter.home", { lux: num(home, 2, i18n.language) })}</p>
      <p className="muted" data-testid="meter-ratio">{t("overlay.lightMeter.ratio", { n: num(here / home, 1, i18n.language) })}</p>
    </section>
  );
}

/** Journey 3, beat 5: whole laps of Io, Europa and Ganymede since the counter opened. Four, two, one. */
function LapCounter(): ReactElement {
  const { t, i18n } = useTranslation();
  const jd = useWorldView((s) => s.jd);
  // From the clock itself when the panel opens: the published moment can still be unset after a reload or a link
  // (PHASE4B-AUDIT S1). A start more than ten years off is taken as unset and set again.
  const [start, setStart] = useState(() => world.clock.jd);
  const stale = !(Math.abs(jd - start) < 3653);
  useEffect(() => {
    if (stale) setStart(world.clock.jd);
  }, [stale]);
  const days = stale ? 0 : Math.max(0, jd - start);
  const laps = JOURNEY_CHECKS["sky.jupiterLaps"]!(days) as unknown as Record<"io" | "europa" | "ganymede", number>;
  const rows = [
    ["Io", laps.io],
    ["Europa", laps.europa],
    ["Ganymede", laps.ganymede],
  ] as const;
  return (
    <section className="overlay" data-testid="overlay-lap-counter">
      <h3>{t("overlay.laps.title")}</h3>
      <p className="muted">{t("overlay.laps.since", { days: num(days, 1, i18n.language) })}</p>
      <ul className="beam-marks">
        {rows.map(([id, n]) => (
          <li key={id} data-testid={`laps-${id}`} data-laps={n}>
            {t("overlay.laps.row", { body: t(`body.${id}`), n: num(n, 0, i18n.language) })}
          </li>
        ))}
      </ul>
      <button type="button" data-testid="laps-reset" onClick={() => setStart(world.clock.jd)}>{t("overlay.laps.reset")}</button>
    </section>
  );
}

export const JOURNEY_PANELS = {
  "lap-counter": LapCounter,
  "beam-stopwatch": BeamStopwatch,
  "two-pictures": TwoPictures,
  "light-meter": LightMeter,
} as const;
