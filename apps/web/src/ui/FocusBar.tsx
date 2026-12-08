import { useTranslation } from "react-i18next";
import { FOCI } from "../url.ts";
import { flyTo, observerWorld, world } from "../world/world.ts";
import { flyToBody } from "../world/observer.ts";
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
            const { reduceMotion, observer } = useSettings.getState();
            if (observer === "observer") {
              world.observer = flyToBody(world.observer, id, observerWorld, world.clock.jd, performance.now(), reduceMotion);
              world.invalidate();
            } else flyTo(id, reduceMotion);
          }}
        >
          {t(`body.${id}`)}
        </button>
      ))}
    </nav>
  );
}
