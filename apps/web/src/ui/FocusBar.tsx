import { useTranslation } from "react-i18next";
import { FOCI } from "../url.ts";
import { observerWorld, world } from "../world/world.ts";
import { DEFAULT_LOOK, flyToBody, standAt, startFlight } from "../world/observer.ts";
import { JERUSALEM } from "@khu/ephemeris";
import { useSettings, useWorldView } from "../state/stores.ts";

export function FocusBar() {
  const { t } = useTranslation();
  const focus = useWorldView((s) => s.focus);
  return (
    <nav className="focus" aria-label={t("focus.label")}>
      <span className="focus-label">{t("focus.label")}</span>
      {FOCI.map((id) => (
        <button
          key={id}
          type="button"
          data-testid={`focus-${id}`}
          aria-pressed={focus === id}
          onClick={() => {
            const { reduceMotion } = useSettings.getState();
            world.observer = flyToBody(world.observer, id, observerWorld, world.clock.jd, performance.now(), reduceMotion);
            world.invalidate();
          }}
        >
          {t(`body.${id}`)}
        </button>
      ))}
      <button
        type="button"
        data-testid="stand-jerusalem"
        onClick={() => {
          // Layer 1's ground view: stand on the hilltop, facing west just above the horizon (ARCHITECTURE 12.5, Phase 3).
          const { reduceMotion } = useSettings.getState();
          const target = standAt("Earth", JERUSALEM.lat, JERUSALEM.lon, DEFAULT_LOOK);
          world.observer = startFlight(world.observer, target, observerWorld, world.clock.jd, performance.now(), reduceMotion);
          world.invalidate();
        }}
      >
        {t("focus.standJerusalem")}
      </button>
    </nav>
  );
}
