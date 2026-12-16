import { useTranslation } from "react-i18next";
import { registerLabel } from "../render/labels.ts";
import { BODY_IDS } from "@khu/ephemeris";
import { useLesson, useUi } from "../state/stores.ts";
import { findLesson } from "../modes/learn/runtime.ts";
import { NAMED_GALAXIES } from "../render/layers/CosmicLayer.ts";
import { LABELLED_ASTEROIDS } from "../world/asteroids.ts";
import { COMET_IDS, COMETS_IN_BODY_TABLE } from "../world/comets.ts";

const IDS = [...BODY_IDS, "Jerusalem"] as const;
/** The echoes of light-time (JOURNEYS 4.4); their words are set by the render loop. */
const ECHOES = BODY_IDS.map((id) => `echo.${id}`);
/** The compass on the horizon, standing (layer 1). */
const COMPASS = ["compass.N", "compass.E", "compass.S", "compass.W"] as const;
/** U4: the map of galaxies: the empty stripe (twice) and the Local Group galaxies named. */
const COSMIC = [
  ["zone.notMapped", "zone.notMapped"],
  ["zone.notMapped2", "zone.notMapped"],
  ["zone.edge", "zone.edge"],
  ["zone.galacticCentre", "zone.galacticCentre"],
  ["zone.eyeBubble", "zone.eyeBubble"],
  ...NAMED_GALAXIES.map((n) => [`galaxy.${n}`, `galaxy.${n}`] as const),
] as const;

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
      {ECHOES.map((id) => (
        <span key={id} className="label label-echo" data-label={id} hidden ref={(el) => registerLabel(id, el)} />
      ))}
      {COSMIC.map(([id, key]) => (
        <span key={id} className="label label-cosmic" data-label={id} hidden ref={(el) => registerLabel(id, el)}>
          {t(key)}
        </span>
      ))}
      {LABELLED_ASTEROIDS.map((n) => (
        <span key={n} className="label label-asteroid" data-label={`ast.${n}`} hidden ref={(el) => registerLabel(`ast.${n}`, el)}>
          {t(`asteroid.${n}`)}
        </span>
      ))}
      {COMET_IDS.filter((id) => !COMETS_IN_BODY_TABLE.includes(id)).map((id) => (
        <span key={id} className="label label-comet" data-label={`comet.${id}`} hidden ref={(el) => registerLabel(`comet.${id}`, el)}>
          {t(`cometName.${id}`)}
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
