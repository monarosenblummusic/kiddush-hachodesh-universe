import { useTranslation } from "react-i18next";
import { registerLabel } from "../render/labels.ts";
import { FOCI } from "../url.ts";

const IDS = [...FOCI, "Jerusalem"] as const;

/** DOM labels over the canvas; the render loop positions them. */
export function Labels() {
  const { t } = useTranslation();
  return (
    <div className="labels" aria-hidden="true">
      {IDS.map((id) => (
        <span key={id} className="label" data-label={id} hidden ref={(el) => registerLabel(id, el)}>
          {t(`body.${id}`)}
        </span>
      ))}
    </div>
  );
}
