/**
 * The four gates of Rosh Hashanah (Rambam 7:1–6), as a list: each open, or closed and moving the day on. Shared by
 * the Rosh Hashanah machine of lesson 8 (lessonPanels.tsx) and the Rambam section's Unit B, so the gates read the
 * same in both. Presentational only: the caller passes the rules packages/calendar applied.
 */
import { useTranslation } from "react-i18next";

export const MACHINE_GATES = ["ZAKEN", "GATRAD", "BETUTAKPAT", "ADU"] as const;

export function GatesList({ rules, ran, testId }: { rules: readonly string[]; ran: boolean; testId?: string }) {
  const { t } = useTranslation();
  const closed = new Set(rules);
  return (
    <ol className="gates" data-testid={testId}>
      {MACHINE_GATES.map((g) => (
        <li key={g} data-closed={ran && closed.has(g)} className={ran && closed.has(g) ? "gate-closed" : undefined}>
          {t(`calc.dechiyah.${g}`)}: {ran ? (closed.has(g) ? t("overlay.machine.closed") : t("overlay.machine.open")) : "…"}
        </li>
      ))}
    </ol>
  );
}
