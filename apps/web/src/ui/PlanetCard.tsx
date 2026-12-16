/**
 * The planet card (U5, docs/U5-PLAN.md section 3), under the body card's distances: one sentence on what the body is,
 * a drawing of it beside the Earth to scale, and its facts in groups (size, motion, energy, and "More"), each with its
 * tag and, on a switch, its multiple of the Earth's. Also the four facts at the head of the tap menu (U5-A5).
 */
import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { TFunction } from "i18next";
import { PLANET_FACTS, type FactBodyId } from "@khu/ephemeris";
import { headFacts, planetCard, type CardLine } from "../world/planetCard.ts";
import { durationParts, numberText, sigText, timesText, UNIT_KEY } from "./cardFormat.ts";

const TAG_KEY = { real: "tag.real", "real-approx": "tag.approximate", model: "tag.model", illustration: "tag.illustration" } as const;
const NOTED = new Set(["backwards", "oneBar", "range", "effective"]);

function valueText(l: CardLine, lang: string, t: TFunction): string {
  if (l.key === "sunSeconds") {
    const d = durationParts(l.value);
    return t(`pcard.dur.${d.unit}`, { n: `⁦${sigText(d.n, lang, 2)}⁩` });
  }
  return t(UNIT_KEY[l.unit], { n: numberText(l, lang) });
}

/** The body and the Earth as two discs to scale. For the Sun the Earth is a dot beside its edge. */
function ScaleDrawing({ id }: { id: FactBodyId }) {
  const { t } = useTranslation();
  if (id === "Earth") return null;
  const d = PLANET_FACTS[id].diameterKm;
  const e = PLANET_FACTS.Earth.diameterKm;
  const big = Math.max(d, e);
  const H = 64;
  const r = (x: number) => Math.max(0.6, (x / big) * (H / 2 - 2));
  const rb = r(d);
  const re = r(e);
  const W = 2 * rb + 2 * re + 24;
  return (
    <figure className="pcard-scale" data-testid="pcard-scale">
      <svg width={Math.min(W, 240)} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={t(id === "Sun" ? "pcard.sunScale" : "pcard.scale")}>
        <circle cx={rb + 2} cy={H / 2} r={rb} className={`pcard-disc pcard-${id}`} />
        <circle cx={2 * rb + 14 + re} cy={H / 2} r={re} className="pcard-disc pcard-Earth" />
      </svg>
      <figcaption>{t(id === "Sun" ? "pcard.sunScale" : "pcard.scale")}</figcaption>
    </figure>
  );
}

export function PlanetCardView({ id, jd }: { id: FactBodyId; jd: number }) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const [times, setTimes] = useState(false);
  const [more, setMore] = useState(false);
  const lines = planetCard(id, jd);
  const groups = (["size", "motion", "energy", ...(more ? (["more"] as const) : [])] as const).filter((g) => lines.some((l) => l.group === g));
  return (
    <div className="pcard" data-testid="pcard">
      <p className="pcard-what" data-testid="pcard-what">
        {t(`pcard.what.${id}`)}
      </p>
      <ScaleDrawing id={id} />
      {id !== "Earth" && id !== "Sun" && (
        <label className="pcard-switch">
          <input type="checkbox" checked={times} onChange={(e) => setTimes(e.target.checked)} data-testid="pcard-times" /> {t("pcard.showTimes")}
        </label>
      )}
      {groups.map((g) => (
        <section key={g} data-testid={`pcard-${g}`}>
          <h3>{t(`pcard.group.${g}`)}</h3>
          <dl className="card">
            {lines
              .filter((l) => l.group === g)
              .map((l) => (
                <div key={l.key} data-testid={`pcard-${l.key}`}>
                  <dt>
                    {t(`pcard.line.${l.key}`)}
                    {l.note && NOTED.has(l.note) && <span className="pcard-note"> ({t(`pcard.note.${l.note}`)})</span>}
                  </dt>
                  <dd>
                    <bdi>{valueText(l, lang, t)}</bdi>
                    {times && l.timesEarth !== null && <span className="pcard-times"> · {t("pcard.timesValue", { n: timesText(l.timesEarth, lang) })}</span>}{" "}
                    <span className="card-tag">({t(TAG_KEY[l.tag])})</span>
                    {l.key === "givesOff" && <span className="pcard-note pcard-why">{t("pcard.note.givesOff")}</span>}
                    {l.key === "moons" && <span className="pcard-note pcard-why">{t("pcard.note.moonsDate")}</span>}
                  </dd>
                </div>
              ))}
          </dl>
        </section>
      ))}
      {!more && lines.some((l) => l.group === "more") && (
        <button type="button" className="pcard-more" data-testid="pcard-show-more" onClick={() => setMore(true)}>
          {t("pcard.group.more")}
        </button>
      )}
      <p className="pcard-source">{t("pcard.source")}</p>
    </div>
  );
}

/** Four facts under the name in the tap menu's header: diameter, mass, day, year, and each × the Earth's. */
export function HeadFacts({ id }: { id: string }) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const h = headFacts(id);
  if (!h) return null;
  return (
    <dl className="head-facts" data-testid="head-facts">
      {h.map((l) => (
        <div key={l.key} data-testid={`head-${l.key}`}>
          <dt>{t(`pcard.head.${l.key}`)}</dt>
          <dd>
            <bdi>{valueText(l, lang, t)}</bdi>
            {id !== "Earth" && l.timesEarth !== null && <span className="pcard-times"> ({t("pcard.timesValue", { n: timesText(l.timesEarth, lang) })})</span>}
          </dd>
        </div>
      ))}
    </dl>
  );
}
