import { useTranslation } from "react-i18next";
import { FOCI } from "../url.ts";
import { observerWorld, world } from "../world/world.ts";
import { DEFAULT_LOOK, atPoint, flyToBody, observerPose, standAt, startFlight } from "../world/observer.ts";
import { flyFrom } from "../world/fly.ts";
import { JERUSALEM } from "@khu/ephemeris";
import { useSettings, useWorldView } from "../state/stores.ts";

export function FocusBar() {
  const { t } = useTranslation();
  const focus = useWorldView((s) => s.focus);
  const flyingFree = useWorldView((s) => s.link?.ctl === "fly");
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
      <button
        type="button"
        data-testid="fly-free"
        aria-pressed={flyingFree}
        onClick={() => {
          // Fly (ARCHITECTURE 4.4) from where you are; pressed again, stop there and look about (Orbit at zero distance).
          const now = performance.now();
          const jd = world.clock.jd;
          if (world.observer.controller.kind === "fly") {
            const pose = observerPose(world.observer, observerWorld, jd, now);
            const f = pose.forward;
            world.observer = atPoint(pose.position, Math.atan2(-f.y, -f.x), Math.asin(Math.max(-1, Math.min(1, -f.z))), world.observer.fovDeg);
          } else {
            world.observer = flyFrom(world.observer, observerWorld, jd, now);
          }
          world.invalidate();
        }}
      >
        {t("focus.fly")}
      </button>
    </nav>
  );
}
