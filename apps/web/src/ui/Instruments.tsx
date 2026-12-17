/**
 * The instruments' own panel in Explore (ARCHITECTURE 6.3, U2 item 9): the shadow cones' switch, the ruler's
 * reading, and a way to clear the ruler and the trails. Started from the tap menu (Measure from here, Trail).
 */
import { useTranslation } from "react-i18next";
import { useInstruments, usePlay, useSettings, useUi, useWorldView } from "../state/stores.ts";
import { world } from "../world/world.ts";
import { shown } from "../world/pick.ts";
import { measure, rulerPosition } from "../world/instruments.ts";
import { formatDistance } from "./format.ts";
import { useHeightVar, useNarrow } from "./measure.ts";
import { loadAsteroids } from "../data/asteroids.ts";

/** Open or close Play the calendar; opening counts from the clock's moment. */
export function togglePlay(open: boolean): void {
  usePlay.getState().set({ open: !open, ...(open ? {} : { origin: world.clock.jd }) });
}

export function Instruments() {
  const { t, i18n } = useTranslation();
  const mode = useUi((s) => s.mode);
  const ins = useInstruments();
  const units = useSettings((s) => s.units);
  const jd = useWorldView((s) => s.jd); // read again as the clock moves
  const playOpen = usePlay((s) => s.open);
  const narrow = useNarrow();
  // Its height, so the belt and comet panels stop above it however many rows it wraps to (U5 audit S5).
  const row = useHeightVar<HTMLElement>("--instruments-h", mode === "explore");
  if (mode !== "explore") return null;
  const lang = i18n.language;
  let reading: string | null = null;
  if (ins.ruler) {
    const a = t(ins.ruler.a.name);
    if (!ins.ruler.b) reading = t("ruler.waiting", { a });
    else {
      const pa = rulerPosition(ins.ruler.a, jd);
      const pb = rulerPosition(ins.ruler.b, jd);
      if (pa && pb && shown.current) {
        const m = measure(shown.current.eye, pa, pb, jd);
        const angle = `⁦${m.angleDeg.toFixed(m.angleDeg < 10 ? 2 : 1)}°⁩`;
        const distance = `⁦${formatDistance(m.distanceM, lang, (n) => t("menu.au", { n }), { units })}⁩`;
        reading = t("ruler.reading", { a, b: t(ins.ruler.b.name), angle, distance });
      }
    }
  }
  return (
    <section ref={row} className="instruments" aria-label={t("ruler.title")} data-testid="instruments">
      <label>
        <input
          type="checkbox"
          data-testid="cones"
          checked={ins.cones}
          onChange={(e) => {
            ins.set({ cones: e.target.checked });
            world.invalidate();
          }}
        />{" "}
        {t("settings.cones")}
      </label>
      <label>
        <input
          type="checkbox"
          data-testid="belt-toggle"
          checked={ins.belt}
          onChange={(e) => {
            ins.set({ belt: e.target.checked });
            if (e.target.checked) void loadAsteroids(() => world.invalidate());
            world.invalidate();
          }}
        />{" "}
        {t("settings.belt")}
      </label>
      <label>
        <input
          type="checkbox"
          data-testid="comets-toggle"
          checked={ins.comets}
          onChange={(e) => {
            ins.set({ comets: e.target.checked });
            world.invalidate();
          }}
        />{" "}
        {t("settings.comets")}
      </label>
      <label>
        <input
          type="checkbox"
          data-testid="clouds-toggle"
          checked={ins.clouds}
          onChange={(e) => {
            ins.set({ clouds: e.target.checked });
            world.invalidate();
          }}
        />{" "}
        {t("settings.clouds")}
      </label>
      {!narrow && (
        // On a phone it sits in the HUD instead: here it would cover the Thread's end on the sky (Hud.tsx).
        <button type="button" className="play-open" data-testid="play-open" aria-pressed={playOpen} onClick={() => togglePlay(playOpen)}>
          {t("play.open")}
        </button>
      )}
      {reading && (
        <p className="ruler-reading" data-testid="ruler-reading">
          {reading}{" "}
          <button type="button" aria-label={t("ruler.clear")} data-testid="ruler-clear" onClick={() => (ins.set({ ruler: null }), world.invalidate())}>
            ×
          </button>
        </p>
      )}
      {ins.trails.length > 0 && (
        <button type="button" data-testid="trails-clear" onClick={() => (ins.set({ trails: [] }), world.invalidate())}>
          {t("trail.clear")}
        </button>
      )}
    </section>
  );
}
