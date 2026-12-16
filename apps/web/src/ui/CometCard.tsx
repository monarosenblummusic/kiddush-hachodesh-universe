/**
 * The comet card (U5, docs/U5-PLAN.md section 2): what kind of comet it is, its nucleus, its orbit, when it was last
 * closest to the Sun in JPL's elements and when it next will be (JPL Horizons' dates, 1985 to 2076),
 * where it is now, the meteor shower it feeds and the spacecraft that visited it.
 */
import { useTranslation } from "react-i18next";
import { aphelionAu, cometRow, perihelia, type CometId } from "@khu/ephemeris";
import { civilFromJd } from "@khu/time";
import { length } from "@khu/frames";
import { COMETS_IN_BODY_TABLE, headShown } from "../world/comets.ts";
import { cometPlace } from "../world/menu.ts";
import { shown } from "../world/pick.ts";
import { drawnPositionsAt, tree, world } from "../world/world.ts";
import { useSettings } from "../state/stores.ts";
import { formatDistance } from "./format.ts";

/** Short-period comets return within 200 years (the usual line between short and long periods). */
export const SHORT_PERIOD_YEARS = 200;

export type CometKind = "short" | "long" | "open";
export function cometKind(id: CometId): CometKind {
  const r = cometRow(id)!;
  if (r.periodDays === null) return "open";
  return r.periodDays / 365.25 < SHORT_PERIOD_YEARS ? "short" : "long";
}

/**
 * The month and year only: the perihelion time in a comet's osculating elements can differ from the real passage by
 * a day or more when the elements' epoch is years away (Halley's 1968 elements give 8 February 1986; it was the 9th).
 */
export function monthText(jd: number, lang: string): string {
  const c = civilFromJd(jd);
  return new Date(Date.UTC(c.year, c.month - 1, 15)).toLocaleDateString(lang === "he" ? "he-IL" : "en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
}

export function CometCard({ id }: { id: CometId }) {
  const { t, i18n } = useTranslation();
  const units = useSettings((s) => s.units);
  const r = cometRow(id);
  if (!r) return null;
  const jd = world.clock.jd;
  const lang = i18n.language;
  const loc = lang === "he" ? "he-IL" : "en-GB";
  const num = (x: number, d: number) => `⁦${x.toLocaleString(loc, { maximumFractionDigits: d, minimumFractionDigits: d })}⁩`;
  const au = (x: string) => t("menu.au", { n: x });
  const real = t("tag.real");
  const approx = t("tag.approximate");
  const kind = cometKind(id);
  const p = perihelia(r, jd);
  const aph = aphelionAu(r);
  const rows: [string, string, string][] = [
    ["designation", r.name, real],
    ["kind", t(`card.comet.kindOf.${kind}`), real],
  ];
  if (r.diameterKm !== null) rows.push(["nucleus", t("pcard.unit.km", { n: num(r.diameterKm, r.diameterKm >= 10 ? 0 : 1) }), real]);
  if (r.periodDays !== null) {
    const y = r.periodDays / 365.25;
    rows.push(["period", t("card.asteroid.years", { n: num(y, y >= 1000 ? 0 : y >= 100 ? 0 : 1) }), real]);
  }
  rows.push(["q", au(num(r.qAu, 2)), real]);
  if (aph !== null) rows.push(["aphelion", au(num(aph, aph >= 100 ? 0 : 1)), real]);
  rows.push(["lastPerihelion", monthText(p.elementsJd, lang), real]);
  // From JPL Horizons' dates, which follow the planets' pull (U5 audit B2).
  if (r.periodDays !== null && kind === "short") rows.push(["nextPerihelion", p.nextJd !== null ? monthText(p.nextJd, lang) : t("card.comet.tooFar"), p.nextJd !== null ? real : approx]);
  // A comet in the body table (Halley) has its place on the body's own card already (U5 audit S7).
  const inBodyTable = COMETS_IN_BODY_TABLE.includes(id);
  if (!inBodyTable && headShown(r, jd) && shown.current) {
    const at = cometPlace(id, jd);
    const auM = tree.get("SOLAR").unitMeters;
    const sun = drawnPositionsAt(jd).bodies.get("Sun")!;
    const fmt = (m: number) => formatDistance(m, lang, au, { units });
    rows.push(["fromYou", fmt(length(tree.relative(shown.current.eye, at, jd, "SOLAR")) * auM), approx]);
    rows.push(["fromSun", fmt(length(tree.relative(sun, at, jd, "SOLAR")) * auM), approx]);
  } else if (!inBodyTable) rows.push(["now", t("card.comet.notDrawn"), real]);
  if (r.shower.length) rows.push(["shower", r.shower.map((s) => t(`shower.${s}`)).join("; "), real]);
  if (r.visited.length) rows.push(["visited", r.visited.map((v) => t(`visit.${v}`)).join("; "), real]);
  return (
    <dl className="card" data-testid="comet-card">
      {rows.map(([k, v, tg]) => (
        <div key={k} data-testid={`comet-card-${k}`}>
          <dt>{t(`card.comet.${k}`)}</dt>
          <dd>
            <bdi>{v}</bdi> <span className="card-tag">({tg})</span>
          </dd>
        </div>
      ))}
    </dl>
  );
}
