import { useTranslation } from "react-i18next";
import { FOCI } from "../url.ts";
import { flyTo } from "../world/world.ts";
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
          onClick={() => flyTo(id, useSettings.getState().reduceMotion)}
        >
          {t(`body.${id}`)}
        </button>
      ))}
    </nav>
  );
}
