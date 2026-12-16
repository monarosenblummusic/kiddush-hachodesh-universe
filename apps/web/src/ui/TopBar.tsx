import { useEffect, useState } from "react";
import { type Credit, loadCredits } from "./credits.ts";
import { TierSelect } from "./TierSelect.tsx";
import { useHeightVar } from "./measure.ts";
import { useTranslation } from "react-i18next";
import { HonestyTagButton, RambamTag } from "./Hud.tsx";
import { useSettings, useUi, useWorldView } from "../state/stores.ts";
import { MODES } from "../url.ts";
import { setLanguage } from "./i18n.ts";

export function TopBar() {
  const { t } = useTranslation();
  const lang = useUi((s) => s.lang);
  const setLang = useUi((s) => s.setLang);
  const factor = useWorldView((s) => s.enlargement);
  const moonGround = useWorldView((s) => s.moonGround ?? 1);
  const mode = useUi((s) => s.mode);
  const setMode = useUi((s) => s.setMode);
  const next = lang === "he" ? "en" : "he";
  const [tagOpen, setTagOpen] = useState(false);
  const [creditsOpen, setCreditsOpen] = useState(false);
  // Panels sit below the bar, however many rows it wraps to on a phone (PHASE3-AUDIT R1).
  const bar = useHeightVar<HTMLElement>("--topbar-h");
  const units = useSettings((s) => s.units);
  const setUnits = useSettings((s) => s.setUnits);
  const otherUnits = units === "km" ? "mi" : "km";
  return (
    <header className="topbar" ref={bar}>
      <h1 className="title">{t("app.title")}</h1>
      <nav className="modes" aria-label={t("mode.label")}>
        {MODES.map((m) => (
          <button key={m} type="button" data-testid={`mode-${m}`} aria-pressed={mode === m} onClick={() => setMode(m)}>
            {t(`mode.${m}`)}
          </button>
        ))}
      </nav>
      {/* In the Rambam section its own tags stand here (modes/rambam); the universe's are not shown. */}
      {mode === "rambam" ? (
        <div className="tags" id="rambam-tags" data-testid="rambam-tags" />
      ) : (
      <div className="tags">
        <HonestyTagButton open={tagOpen} onToggle={() => setTagOpen(!tagOpen)} />
        <RambamTag />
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
      )}
      <button
        type="button"
        className="units"
        aria-label={t(`units.switchTo.${otherUnits}`)}
        data-testid="units-switch"
        onClick={() => setUnits(otherUnits)}
      >
        {t(`units.${units}`)}
      </button>
      <button type="button" className="credits-open" data-testid="credits-open" onClick={() => setCreditsOpen(true)}>
        {t("credits.open")}
      </button>
      {creditsOpen && <Credits onClose={() => setCreditsOpen(false)} />}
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

/** The credits page (ARCHITECTURE 9; PHASE3-AUDIT S5), read from the data manifest. */
function Credits({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const [credits, setCredits] = useState<Credit[] | null>(null);
  useEffect(() => {
    let live = true;
    loadCredits().then((c) => live && setCredits(c), () => live && setCredits([]));
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    return () => {
      live = false;
      window.removeEventListener("keydown", esc);
    };
  }, [onClose]);
  return (
    <div className="credits" role="dialog" aria-modal="true" aria-labelledby="credits-title" data-testid="credits">
      <header>
        <h2 id="credits-title">{t("credits.title")}</h2>
        <button type="button" data-testid="credits-close" aria-label={t("credits.close")} onClick={onClose}>
          ×
        </button>
      </header>
      <p className="muted">{t("credits.intro")}</p>
      <ul>
        {(credits ?? []).map((c) => (
          <li key={`${c.name}@${c.version}`}>
            <strong>
              <bdi dir="ltr">{c.name} {c.version}</bdi>
            </strong>{" "}
            · {t("credits.licence")} <bdi dir="ltr">{c.licence}</bdi>
            <p dir="ltr" lang="en">{c.credit}</p>
          </li>
        ))}
      </ul>
      {/* The picture tier lives here, out of the way: most people never change it (ARCHITECTURE 11). */}
      <p className="settings">
        <TierSelect />
      </p>
    </div>
  );
}
