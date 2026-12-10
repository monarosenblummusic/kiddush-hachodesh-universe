/**
 * Panels of Phase 4b for Journeys 1–3 (U2-AUDIT O1): Journey 1's stopwatch, Journey 2's two pictures and light meter,
 * Journey 3's lap counter. Each reads the clock and computes from the same engines as the Journey's checks.
 */
import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { useWorldView } from "../state/stores.ts";
import { writeClock } from "../world/clock.ts";
import { world } from "../world/world.ts";
import { BEAM_PACES, beamAt, beamMarks } from "../modes/learn/beam.ts";

const num = (x: number, d: number, lang: string) => `⁦${x.toLocaleString(lang === "he" ? "he-IL" : "en-GB", { minimumFractionDigits: d, maximumFractionDigits: d })}⁩`;

/** Journey 1, beats 2–4: how long since the light left the Sun, how far it has gone, the roads it has crossed. */
function BeamStopwatch(): ReactElement {
  const { t, i18n } = useTranslation();
  const jd = useWorldView((s) => s.jd);
  const b = beamAt(jd);
  const m = Math.floor(b.minutes);
  const s = Math.min(59.9, (b.minutes - m) * 60);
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

export const JOURNEY_PANELS = {
  "beam-stopwatch": BeamStopwatch,
} as const;
