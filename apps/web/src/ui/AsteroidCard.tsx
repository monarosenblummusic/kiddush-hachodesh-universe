/**
 * The asteroid card (U5): a named asteroid's designation as JPL writes it, its class in a sentence, its size where
 * measured, its orbit (size, period, how stretched, how tilted), and how far it is from you and from the Sun now.
 */
import { useTranslation } from "react-i18next";
import { SMALL_CLASSES } from "@khu/ephemeris";
import { asteroidFile, asteroidInfo } from "../data/asteroids.ts";
import { LABELLED_ASTEROIDS, asteroidPlace, beltState, periodYears } from "../world/asteroids.ts";
import { shown } from "../world/pick.ts";
import { drawnPositionsAt, tree, world } from "../world/world.ts";
import { useSettings } from "../state/stores.ts";
import { formatDistance } from "./format.ts";
import { length } from "@khu/frames";

/** Its name: the well-known ones in the language, the rest as IAU writes them (Latin script). */
export function asteroidName(index: number, t?: (k: string) => string): string {
  const n = asteroidInfo()?.named.find((x) => x.index === index);
  if (!n) return `#${index}`;
  return t && (LABELLED_ASTEROIDS as readonly string[]).includes(n.name) ? t(`asteroid.${n.name}`) : n.name;
}

export function AsteroidCard({ index }: { index: number }) {
  const { t, i18n } = useTranslation();
  const units = useSettings((s) => s.units);
  const f = asteroidFile();
  const n = asteroidInfo()?.named.find((x) => x.index === index);
  const at = asteroidPlace(index, world.clock.jd);
  if (!f || !n || !at || !shown.current) return null;
  const jd = world.clock.jd;
  const lang = i18n.language;
  const loc = lang === "he" ? "he-IL" : "en-GB";
  const num = (x: number, d: number) => `⁦${x.toLocaleString(loc, { maximumFractionDigits: d, minimumFractionDigits: d })}⁩`;
  const au = (x: string) => t("menu.au", { n: x });
  const auM = tree.get("SOLAR").unitMeters;
  const sun = drawnPositionsAt(jd).bodies.get("Sun")!;
  const fromYou = length(tree.relative(shown.current.eye, at, jd, "SOLAR")) * auM;
  const fromSun = length(tree.relative(sun, at, jd, "SOLAR")) * auM;
  const tag = t(beltState(f, jd).tag === "approximate" ? "tag.approximate" : "tag.illustration");
  const a = f.a[index]!;
  const cls = SMALL_CLASSES[f.cls[index]!]!;
  const rows: [string, string, string][] = [
    ["designation", n.designation, t("tag.real")],
    ["class", t(`belt.key.${cls}`), t("tag.real")],
    ...(n.diameterKm !== null ? [["diameter", t("pcard.unit.km", { n: num(n.diameterKm, n.diameterKm >= 100 ? 0 : 1) }), t("tag.real")] as [string, string, string]] : []),
    ["h", num(n.H, 2), t("tag.real")],
    ["a", au(num(a, 2)), t("tag.real")],
    ["period", t("card.asteroid.years", { n: num(periodYears(a), periodYears(a) >= 100 ? 0 : 2) }), t("tag.real")],
    ["e", num(f.e[index]!, 3), t("tag.real")],
    ["i", `${num((f.i[index]! * 180) / Math.PI, 1)}°`, t("tag.real")],
    ["fromYou", formatDistance(fromYou, lang, au, { units }), tag],
    ["fromSun", formatDistance(fromSun, lang, au, { units }), tag],
  ];
  return (
    <dl className="card" data-testid="asteroid-card">
      {rows.map(([k, v, tg]) => (
        <div key={k} data-testid={`asteroid-card-${k}`}>
          <dt>{t(`card.asteroid.${k}`)}</dt>
          <dd>
            <bdi dir="ltr">{v}</bdi> <span className="card-tag">({tg})</span>
          </dd>
        </div>
      ))}
    </dl>
  );
}
