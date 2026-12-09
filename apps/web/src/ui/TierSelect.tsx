import { useTranslation } from "react-i18next";
import { useTier, type TierPick } from "../state/stores.ts";

/** The picture tier (ARCHITECTURE 11): automatic, or the user's choice; it takes effect on the next load. */
export function TierSelect() {
  const { t } = useTranslation();
  const { choice, inUse, setChoice } = useTier();
  return (
    <label className="tier">
      {t("settings.tier")}{" "}
      <select data-testid="tier" value={choice} onChange={(e) => setChoice(e.target.value as TierPick)}>
        {(["auto", "low", "mid", "high"] as const).map((c) => (
          <option key={c} value={c}>
            {c === "auto" && inUse ? t("settings.tierAutoIs", { tier: t(`settings.tierName.${inUse}`) }) : t(`settings.tierName.${c}`)}
          </option>
        ))}
      </select>
      {choice !== "auto" && inUse && choice !== inUse && <span className="hint"> {t("settings.tierReload")}</span>}
    </label>
  );
}
