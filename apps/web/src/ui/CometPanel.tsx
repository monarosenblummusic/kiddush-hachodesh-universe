/**
 * The comet panel (U5, docs/U5-PLAN.md section 2): what a comet is, why it has two tails and which way they point,
 * where meteor showers come from, the key of colours, and which comets are nearest the Sun now. Shown in Explore while
 * the comets are on (closable, a button reopens it), and in a lesson step that shows `comet-panel`.
 */
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useInstruments, useLesson, useUi, useWorldView } from "../state/stores.ts";
import { cometsAt } from "../world/comets.ts";
import { world } from "../world/world.ts";

export const COMET_KEY = [
  ["head", "#eaf6ff"],
  ["ion", "#86b8ff"],
  ["dust", "#ffe6a8"],
  ["orbit", "#7fa7bf"],
] as const;

export function CometPanel({ onClose, embedded }: { onClose?: () => void; embedded?: boolean }) {
  const { t, i18n } = useTranslation();
  const jd = useWorldView((s) => s.jd);
  const [more, setMore] = useState(false);
  const loc = i18n.language === "he" ? "he-IL" : "en-GB";
  const near = cometsAt(jd)
    .filter((c) => c.head)
    .sort((a, b) => a.rAu - b.rAu)
    .slice(0, 3);
  return (
    <section className={embedded ? "belt-panel comet-panel embedded" : "belt-panel comet-panel"} data-testid="comet-panel" aria-label={t("comets.title")}>
      <header>
        <h2>{t("comets.title")}</h2>
        {onClose && (
          <button type="button" className="close" aria-label={t("comets.close")} onClick={onClose}>
            ×
          </button>
        )}
      </header>
      <p>{t("comets.what")}</p>
      <p>{t("comets.wake")}</p>
      <ul className="belt-key">
        {COMET_KEY.map(([k, c]) => (
          <li key={k}>
            <span className="belt-swatch" style={{ background: c }} /> {t(`comets.key.${k}`)}
          </li>
        ))}
      </ul>
      <p className="belt-small">{t("comets.notToScale")}</p>
      {near.length > 0 && (
        <p data-testid="comets-nearest">
          {t("comets.nearest")}{" "}
          {near.map((c, i) => (
            <span key={c.id}>
              {i > 0 && "; "}
              <bdi>{t(`cometName.${c.id}`)}</bdi> <bdi dir="ltr">{`⁦${c.rAu.toLocaleString(loc, { maximumFractionDigits: 1, minimumFractionDigits: 1 })}⁩`}</bdi> {t("comets.auUnit")}
            </span>
          ))}
        </p>
      )}
      <button type="button" aria-expanded={more} data-testid="comets-more" onClick={() => (setMore(!more), world.invalidate())}>
        {t("comets.tailsTitle")}
      </button>
      {more && (
        <>
          <p data-testid="comets-tails">{t("comets.tails")}</p>
          <p>{t("comets.showers")}</p>
          <p>{t("comets.kinds")}</p>
        </>
      )}
    </section>
  );
}

/** Where the panel shows: as the belt panel does; the belt panel, when both are on, comes first. */
export function CometPanelSlot() {
  const { t } = useTranslation();
  const mode = useUi((s) => s.mode);
  const comets = useInstruments((s) => s.comets);
  const belt = useInstruments((s) => s.belt);
  const calendar = useInstruments((s) => s.calendar);
  const overlays = useLesson((s) => s.overlays);
  const [closed, setClosed] = useState(false);
  // In a lesson step the panel sits inside the lesson panel (LearnPanel), so it never covers the step's buttons.
  const want = !overlays.includes("comet-panel") && mode === "explore" && comets && !belt && calendar === null;
  useEffect(() => setClosed(false), [comets]);
  if (!want) return null;
  if (closed)
    return (
      <button type="button" className="belt-reopen" data-testid="comets-reopen" onClick={() => setClosed(false)}>
        {t("comets.show")}
      </button>
    );
  return <CometPanel onClose={() => setClosed(true)} />;
}
