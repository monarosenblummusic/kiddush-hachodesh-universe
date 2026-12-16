/**
 * The HUD for what exists in U1 (JOURNEYS 3.1): where you are, and the thread home with its light-time.
 * It reads the published store only, so it never causes a frame to be drawn.
 */
import { useEffect, useState } from "react";

/** A Julian light-year, metres. */
const LY_M = 299_792_458 * 365.25 * 86400;
import { shown } from "../world/pick.ts";
import { useTranslation } from "react-i18next";
import type { TFunction } from "i18next";
import { useEye, useInstruments, useLesson, usePlay, useSettings, useTap, useUi, useWorldView, type EyeSetBy } from "../state/stores.ts";
import { useNarrow } from "./measure.ts";
import { togglePlay } from "./Instruments.tsx";
import { hasCalendar } from "../world/calendarHere.ts";
import type { Where } from "../world/hud.ts";
import type { StarRef } from "../world/starSky.ts";
import { starField, type StarNames } from "../data/starField.ts";
import { starLabel } from "./TapMenu.tsx";
import { world } from "../world/world.ts";
import { formatDistance, formatLightTime, type Units } from "./format.ts";

/** A distance as the HUD writes it: metres, km, millions of km, AU. Numbers stay left to right. */
export function hudDistance(m: number, lang: string, t: TFunction, units: Units = useSettings.getState().units): string {
  const million = (n: string) => t(units === "mi" ? "hud.millionMi" : "hud.millionKm", { n });
  return formatDistance(m, lang, (n) => t("menu.au", { n }), { million, digits: 4, units });
}

const LTR = "⁦"; // left-to-right isolate, so a number keeps its order inside Hebrew
const POP = "⁩";
const iso = (s: string) => `${LTR}${s}${POP}`;

function angle(v: number, pos: string, neg: string, t: TFunction): string {
  return t(v >= 0 ? pos : neg, { v: iso(Math.abs(v).toFixed(2)) });
}

/** A speed in units of c: two significant figures below 1, whole numbers with separators above 10. */
export function formatSpeedC(c: number, lang: string): string {
  const loc = lang === "he" ? "he-IL" : "en-US";
  if (c === 0) return "0";
  if (c < 10) return new Intl.NumberFormat(loc, { maximumSignificantDigits: 2 }).format(c);
  return new Intl.NumberFormat(loc, { maximumFractionDigits: 0 }).format(c);
}

export function whereText(w: Where, lang: string, t: TFunction, starName = ""): string {
  const world = w.world ? t(`body.${w.world}`) : "";
  const distance = w.distanceM !== undefined ? iso(hudDistance(w.distanceM, lang, t)) : "";
  switch (w.key) {
    case "hud.where.site":
      return t(w.key, { world, site: t(`body.${w.site}`) });
    case "hud.where.latLon":
      return t(w.key, { world, lat: angle(w.latDeg!, "hud.north", "hud.south", t), lon: angle(w.lonDeg!, "hud.east", "hud.west", t) });
    case "hud.where.fromStar":
      return t(w.key, { star: starName, distance });
    case "hud.where.toward": {
      // Light-years, as the star card gives them (JOURNEYS 3.2: "4.32 light-years from the Sun, toward …").
      const ly = w.distanceM! / LY_M;
      const d = ly >= 100 ? 0 : ly >= 10 ? 1 : ly >= 1 ? 2 : 3;
      const n = iso(ly.toLocaleString(lang === "he" ? "he-IL" : "en-GB", { maximumFractionDigits: d, minimumFractionDigits: d }));
      return t(w.key, { distance: t("card.star.ly", { n }), constellation: t(`constellation.${w.constellation}`) });
    }
    case "hud.where.galaxy": {
      // Light-years from the Sun and above (or below) the Milky Way's plane, to three figures (U4).
      const ly = (m: number) => t("card.star.ly", { n: iso(Number((Math.abs(m) / LY_M).toPrecision(3)).toLocaleString(lang === "he" ? "he-IL" : "en-GB")) });
      return t(w.heightM! >= 0 ? "hud.where.galaxyAbove" : "hud.where.galaxyBelow", { distance: ly(w.distanceM!), height: ly(w.heightM!) });
    }
    default:
      return t(w.key, { world, distance });
  }
}

function openThread(e: React.MouseEvent<HTMLButtonElement>) {
  const r = e.currentTarget.getBoundingClientRect();
  const h = useWorldView.getState().hud?.home;
  useTap.getState().open({ target: { kind: "thread" }, distanceM: h?.distanceM ?? 0, x: r.left + r.width / 2, y: r.bottom });
}

/** What the eye is set for, in words (ARCHITECTURE 5.5). */
export function eyeWhat(by: EyeSetBy, t: TFunction): string {
  if (by.kind === "sky") return t(by.day ? "eye.what.daySky" : "eye.what.sky");
  if (by.kind === "ground") return t("eye.what.ground");
  if (by.id === "Sun") return t("eye.what.Sun");
  if (by.id?.startsWith("star:")) return t("eye.what.star");
  return t("eye.what.body", { name: t(`body.${by.id}`) });
}

/** "Your eyes are set for: sunlit ground. Stars fainter than magnitude 1 are hidden.", with Shade your eyes. */
function EyeLine({ lang }: { lang: string }) {
  const { t } = useTranslation();
  const { by, limitMag, shade } = useEye();
  const mag = iso(new Intl.NumberFormat(lang === "he" ? "he-IL" : "en-US", { maximumFractionDigits: 1, minimumFractionDigits: 1 }).format(limitMag));
  // Shading helps only against a source; against the sky or the ground a hand does nothing.
  const canShade = shade || by.kind === "source";
  return (
    <p className="hud-eye" data-testid="hud-eye" data-limit={limitMag.toFixed(2)} data-by={by.id ?? by.kind}>
      {by.kind === "dark" ? t("eye.dark", { mag }) : t("eye.set", { what: eyeWhat(by, t), mag })}
      {canShade && (
        <>
          {" "}
          <button type="button" className="hud-home-open" data-testid="eye-shade" aria-pressed={shade} onClick={() => { useEye.getState().set({ shade: !shade }); world.invalidate(); }}>
            {t(shade ? "eye.unshade" : "eye.shade")}
          </button>
        </>
      )}
    </p>
  );
}

/** The nearest star's name for the HUD; its names file loads once, the label falls back to a catalogue number. */
function useStarName(star: StarRef | null): string {
  const { t } = useTranslation();
  const [names, setNames] = useState<{ at: string; n: StarNames | null } | null>(null);
  const at = star ? `${star.source}:${star.id}:${star.key}` : "";
  useEffect(() => {
    if (!star) return;
    let live = true;
    void starField.namesOf(star).then((n) => live && setNames({ at, n }));
    return () => {
      live = false;
    };
  }, [at]);
  return star ? starLabel(star, names?.at === at ? names.n : null, t) : "";
}

export function Hud() {
  const { t, i18n } = useTranslation();
  const hud = useWorldView((s) => s.hud);
  const exploring = useUi((s) => s.mode === "explore");
  const narrow = useNarrow();
  const playOpen = usePlay((s) => s.open);
  useSettings((s) => s.units); // read by hudDistance: draw again when it changes
  const starName = useStarName(hud?.where.star ?? null);
  if (!hud) return null;
  const lang = i18n.language;
  return (
    <section className="hud" aria-label={t("hud.label")} data-testid="hud">
      <p className="hud-where" data-testid="hud-where">
        {whereText(hud.where, lang, t, starName)}
      </p>
      {hud.speedC !== undefined && hud.speedC !== null && (
        <p className="hud-speed" data-testid="hud-speed">
          {t("hud.speed", { v: iso(formatSpeedC(hud.speedC, lang)) })}
        </p>
      )}
      {exploring && (hud.where.key === "hud.where.site" || hud.where.key === "hud.where.latLon") && hud.where.world && hasCalendar(hud.where.world) && (
        // Standing on a world: its "Months and years here" (JOURNEYS 5.2).
        <p className="hud-calendar">
          <button type="button" className="hud-home-open" data-testid="hud-calendar" onClick={() => useInstruments.getState().set({ calendar: hud.where.world! })}>
            {t("cal.open")}
          </button>
        </p>
      )}
      {exploring && narrow && (
        // On a phone, Play the calendar opens from here rather than from the switches row (U6-A8).
        <p className="hud-play">
          <button type="button" className="hud-home-open" data-testid="play-open" aria-pressed={playOpen} onClick={() => togglePlay(playOpen)}>
            {t("play.open")}
          </button>
        </p>
      )}
      {exploring && <EyeLine lang={lang} />}
      {(shown.current?.starsNoDistance ?? 0) > 0 && (
        // ARCHITECTURE 9.2: away from the Sun, the stars nobody knows the distance of are left out, and counted.
        <p className="hud-nodist" data-testid="hud-nodist">
          {t("hud.noDistance", { n: iso(String(shown.current!.starsNoDistance)) })}
        </p>
      )}
      {hud.home && (
        <p className="hud-home" data-testid="hud-home">
          {hud.home.atHome ? (
            t("hud.atHome")
          ) : (
            // Tapping the Home line opens the Thread's menu (JOURNEYS 3.3).
            <button type="button" className="hud-home-open" onClick={openThread}>
              {t(hud.home.asSeen ? "hud.homeSeen" : "hud.home", { distance: iso(hudDistance(hud.home.distanceM, lang, t)), light: iso(formatLightTime(hud.home.distanceM, lang, 3)) })}
            </button>
          )}
        </p>
      )}
    </section>
  );
}

const SHAPE = { real: "●", approximate: "◐", model: "▲", illustration: "✎" } as const;

/** The computed honesty tag (JOURNEYS 3.5): text and a shape, never colour alone. Pressing it lists what set it. */
/**
 * ARCHITECTURE 6.6: the Rambam's computed positions carry their own tag, "shown beside the others, never merged
 * with them" (PHASE3-AUDIT S2). It stands while any of his marks is on the sky.
 */
export function RambamTag() {
  const { t } = useTranslation();
  const on = useLesson((s) => s.overlays.includes("rambam-stations") && s.presses > 0);
  const learning = useUi((s) => s.mode === "learn");
  if (!on || !learning) return null;
  return (
    <span className="tag tag-rambam" data-testid="rambam-tag">
      {t("tag.rambam")}
    </span>
  );
}

export function HonestyTagButton({ open, onToggle }: { open: boolean; onToggle: () => void }) {
  const { t } = useTranslation();
  const tag = useWorldView((s) => s.hud?.tag);
  if (!tag) return null;
  return (
    <span className="honesty">
      <button type="button" className={`tag tag-${tag.tag}`} data-testid="honesty-tag" aria-expanded={open} onClick={onToggle}>
        <span aria-hidden="true">{SHAPE[tag.tag]} </span>
        {t(`tag.${tag.tag}`)}
      </button>
      {open && (
        <ul className="honesty-list" data-testid="honesty-list" aria-label={t("hud.tagList")}>
          {tag.list.map((g) => (
            <li key={`${g.tag}-${g.why}`}>
              <span aria-hidden="true">{SHAPE[g.tag]} </span>
              {t(`tag.${g.tag}`)}: {t(`hud.why.${g.why}`, { names: g.ids.map((id) => t(`body.${id}`)).join(", ") })}
            </li>
          ))}
          {tag.list.length === 0 && <li>{t("hud.nothing")}</li>}
        </ul>
      )}
    </span>
  );
}
