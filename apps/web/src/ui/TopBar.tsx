import { useTranslation } from "react-i18next";
import { useUi, useWorldView } from "../state/stores.ts";
import { setLanguage } from "./i18n.ts";

export function TopBar() {
  const { t } = useTranslation();
  const lang = useUi((s) => s.lang);
  const setLang = useUi((s) => s.setLang);
  const quality = useWorldView((s) => s.quality);
  const factor = useWorldView((s) => s.enlargement);
  const next = lang === "he" ? "en" : "he";
  return (
    <header className="topbar">
      <h1 className="title">{t("app.title")}</h1>
      <div className="tags">
        <span className="tag" data-testid="quality-tag">
          {t(`tag.${quality}`)}
        </span>
        {factor > 1.05 && (
          <span className="tag tag-model" data-testid="enlarged-tag">
            {t("tag.enlarged", { factor: Math.round(factor) })}
          </span>
        )}
      </div>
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
