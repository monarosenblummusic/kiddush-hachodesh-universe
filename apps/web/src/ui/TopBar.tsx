import { useState } from "react";
import { useTranslation } from "react-i18next";
import { HonestyTagButton } from "./Hud.tsx";
import { useSettings, useUi, useWorldView } from "../state/stores.ts";
import { MODES } from "../url.ts";
import { setLanguage } from "./i18n.ts";

export function TopBar() {
  const { t } = useTranslation();
  const lang = useUi((s) => s.lang);
  const setLang = useUi((s) => s.setLang);
  const quality = useWorldView((s) => s.quality);
  const factor = useWorldView((s) => s.enlargement);
  const moonGround = useWorldView((s) => s.moonGround ?? 1);
  const mode = useUi((s) => s.mode);
  const setMode = useUi((s) => s.setMode);
  const next = lang === "he" ? "en" : "he";
  const [tagOpen, setTagOpen] = useState(false);
  const units = useSettings((s) => s.units);
  const setUnits = useSettings((s) => s.setUnits);
  const otherUnits = units === "km" ? "mi" : "km";
  return (
    <header className="topbar">
      <h1 className="title">{t("app.title")}</h1>
      <nav className="modes" aria-label={t("mode.label")}>
        {MODES.map((m) => (
          <button key={m} type="button" data-testid={`mode-${m}`} aria-pressed={mode === m} onClick={() => setMode(m)}>
            {t(`mode.${m}`)}
          </button>
        ))}
      </nav>
      <div className="tags">
        <HonestyTagButton open={tagOpen} onToggle={() => setTagOpen(!tagOpen)} />
        <span className="tag" data-testid="quality-tag">
          {t(`tag.${quality}`)}
        </span>
        {factor > 1.05 && (
          <span className="tag tag-model" data-testid="enlarged-tag">
            {t("tag.enlarged", { factor: Math.round(factor) })}
          </span>
        )}
        {moonGround > 1 && (
          <span className="tag tag-model" data-testid="moon-ground-tag">
            {t("tag.moonGround")}
          </span>
        )}
      </div>
      <button
        type="button"
        className="units"
        aria-label={t(`units.switchTo.${otherUnits}`)}
        data-testid="units-switch"
        onClick={() => setUnits(otherUnits)}
      >
        {t(`units.${units}`)}
      </button>
      <button
        type="button"
        className="lang"
        lang={next}
        aria-label={t("lang.switchLabel")}
        data-testid="lang-switch"
        onClick={() => {
          setLang(next);
          void setLanguage(next);
        }}
      >
        {t("lang.switch")}
      </button>
    </header>
  );
}
