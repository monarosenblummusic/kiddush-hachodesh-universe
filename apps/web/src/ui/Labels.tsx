import { useTranslation } from "react-i18next";
import { registerLabel } from "../render/labels.ts";
import { FOCI } from "../url.ts";
import { useLesson, useUi } from "../state/stores.ts";
import { findLesson } from "../modes/learn/runtime.ts";

const IDS = [...FOCI, "Jerusalem"] as const;
/** The compass on the horizon, standing (layer 1). */
const COMPASS = ["compass.N", "compass.E", "compass.S", "compass.W"] as const;

/** DOM labels over the canvas; the render loop positions them. */
export function Labels() {
  const { t } = useTranslation();
  // A lesson step may hide the sky's names while the learner looks, until its hint (PHASE3-AUDIT S3).
  const hidden = useLesson((s) => s.id !== null && !s.hint && findLesson(s.id)?.lesson.steps[s.index]?.labels === "hidden");
  const learning = useUi((s) => s.mode === "learn");
  return (
    <div className={learning && hidden ? "labels labels-hidden" : "labels"} aria-hidden="true">
      {IDS.map((id) => (
        <span key={id} className="label" data-label={id} hidden ref={(el) => registerLabel(id, el)}>
          {t(`body.${id}`)}
        </span>
      ))}
      {COMPASS.map((id) => (
        <span key={id} className="label label-compass" data-label={id} hidden ref={(el) => registerLabel(id, el)}>
          {t(id)}
        </span>
      ))}
    </div>
  );
}
