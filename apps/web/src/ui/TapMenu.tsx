/**
 * The tap menu (JOURNEYS 2.4): a dialog with the thing's name, kind, distance and light-time, then its actions.
 * A sheet from the bottom on a phone; a small panel beside the tap on a wide screen. Esc or a tap outside closes it.
 */
import { useEffect, useId, useRef, useState } from "react";
import { galaxyFile, galaxyName, loadGalaxyNames } from "../data/galaxies.ts";
import { galaxyCard } from "../world/galaxySky.ts";
import { NAMED_GALAXIES } from "../render/layers/CosmicLayer.ts";
import { useTranslation } from "react-i18next";
import type { TFunction } from "i18next";
import { BODY_TABLE, isBodyId, type BodyId } from "@khu/ephemeris";
import { scale } from "@khu/frames";
import { bodyCard } from "../world/instruments.ts";
import { hasFacts } from "@khu/ephemeris";
import { HeadFacts, PlanetCardView } from "./PlanetCard.tsx";
import { AsteroidCard, asteroidName } from "./AsteroidCard.tsx";
import { CometCard } from "./CometCard.tsx";
import { shown } from "../world/pick.ts";
import { applyAction, menuFor, type ActionId, type MenuTarget } from "../world/menu.ts";
import { observerWorld, tree, world } from "../world/world.ts";
import { useInstruments, useSettings, useTap, useUi, type RulerEnd } from "../state/stores.ts";
import { formatDistance, formatLightTime } from "./format.ts";
import { civilFromJd } from "@khu/time";
import { homeTimes } from "../world/thread.ts";
import { C_M_S } from "../world/fly.ts";
import { starCard, type StarRef } from "../world/starSky.ts";
import { exoHostOf } from "../data/exoplanets.ts";
import { starField, type StarNames } from "../data/starField.ts";

const PANEL_W = 260;
/** At most five actions show; the rest are behind "More" (JOURNEYS 2.4). */
const MAX_SHOWN = 5;

/** Measure from here starts the ruler, or ends it if it is waiting; Trail toggles the thing's trail. */
function instrument(id: "measure" | "trail", target: MenuTarget) {
  const ins = useInstruments.getState();
  if (id === "trail") {
    if (target.kind !== "body") return;
    ins.set({ trails: ins.trails.includes(target.id) ? ins.trails.filter((x) => x !== target.id) : [...ins.trails, target.id] });
    return;
  }
  let end: RulerEnd;
  if (target.kind === "body") end = { name: `body.${target.id}`, body: target.id, point: null };
  else if (target.kind === "point" && shown.current) {
    const eye = shown.current.eye;
    const p = tree.vectorToFrame(scale(target.direction, target.distanceM / tree.get("EARTH").unitMeters), "EARTH", eye.frame, world.clock.jd);
    end = { name: "menu.point", body: null, point: { frame: eye.frame, x: eye.x + p.x, y: eye.y + p.y, z: eye.z + p.z } };
  } else return;
  ins.set({ ruler: ins.ruler && !ins.ruler.b ? { a: ins.ruler.a, b: end } : { a: end, b: null } });
}

/** The card (JOURNEYS 2.2): the facts of the thing, each with its tag. */
function Card({ id }: { id: BodyId }) {
  const { t, i18n } = useTranslation();
  const units = useSettings((s) => s.units);
  if (!shown.current) return null;
  const facts = bodyCard(id, shown.current.eye, world.clock.jd);
  const lang = i18n.language;
  const au = (n: string) => t("menu.au", { n });
  const value = (f: (typeof facts)[number]) =>
    f.key === "lightFromYou" ? formatLightTime(f.value * C_M_S, lang) : formatDistance(f.value, lang, au, { units });
  const tagKey = { real: "tag.real", "real-approx": "tag.approximate", model: "tag.model", illustration: "tag.illustration" } as const;
  return (
    <dl className="card" data-testid="card">
      {facts.map((f) => (
        <div key={f.key} data-testid={`card-${f.key}`}>
          <dt>{t(`card.${f.key}`)}</dt>
          <dd>
            <bdi dir="ltr">{value(f)}</bdi> <span className="card-tag">({t(tagKey[f.tag])})</span>
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** A star's name (U3): the Sun; a proper name or Bayer–Flamsteed name from HYG (catalogue data, shown as written);
 * else its catalogue number. Names load when the star is picked (ARCHITECTURE 9.2). */
export function starLabel(r: StarRef, n: StarNames | null, t: TFunction): string {
  if (r.source === "sun") return t("body.Sun");
  if (n?.proper) return n.proper;
  if (n?.bf) return n.bf.trim();
  if (n?.hip) return t("star.hip", { n: `\u2066${n.hip}\u2069` });
  if (r.source === "gaia") return t("star.gaia", { n: `\u2066${r.id}\u2069` });
  return t("star.hyg", { n: `\u2066${r.id}\u2069` });
}

function StarName({ star }: { star: StarRef }) {
  const { t } = useTranslation();
  const [names, setNames] = useState<StarNames | null>(null);
  useEffect(() => {
    let live = true;
    setNames(null);
    void starField.namesOf(star).then((n) => live && setNames(n));
    return () => {
      live = false;
    };
  }, [star]);
  return <span data-testid="star-name">{starLabel(star, names, t)}</span>;
}

/** The star card (JOURNEYS "Star card"): distance, how old its light is, colour, temperature, brightness from here
 * and from home, and its size with the tag of SPEC-SKY 3.7. */
function StarCardView({ star }: { star: StarRef }) {
  const { t, i18n } = useTranslation();
  if (!shown.current) return null;
  const o = tree.toFrame(shown.current.eye, "LOCAL", world.clock.jd);
  const c = starCard(star, [o.x, o.y, o.z], world.clock.jd);
  const lang = i18n.language;
  const num = (x: number, d: number) => `\u2066${x.toLocaleString(lang === "he" ? "he-IL" : "en-GB", { maximumFractionDigits: d, minimumFractionDigits: d })}\u2069`;
  const sig = (x: number) => (x >= 100 ? num(x, 0) : x >= 10 ? num(x, 1) : x >= 1 ? num(x, 2) : num(x, 3));
  const rows: [string, string, string][] = [
    ["distance", t("card.star.ly", { n: sig(c.distanceLy) }), "tag.real"],
    ["light", t("card.star.years", { n: sig(c.lightAgeYears) }), "tag.real"],
    ["colour", num(c.bv, 3), "tag.real"],
    ["temperature", t("card.star.kelvin", { n: num(Math.round(c.temperatureK / 10) * 10, 0) }), "tag.model"],
    ["magHere", num(c.magHere, 2), "tag.real"],
    ...(c.magHome !== null ? [["magHome", num(c.magHome, 2), "tag.real"] as [string, string, string]] : []),
    ["radius", t("card.star.radiusValue", { n: sig(c.radiusSun) }), c.radiusTag === "model" ? "tag.model" : "tag.illustration"],
  ];
  // Known planets (NASA Exoplanet Archive): their names are data.
  const host = exoHostOf(star);
  if (host) {
    const names = host.planets.map((p) => p.name);
    const shownNames = names.length > 4 ? `${names.slice(0, 4).join(", ")}, …` : names.join(", ");
    rows.push(["planets", t("card.star.planetsValue", { n: `\u2066${names.length}\u2069`, names: shownNames }), "tag.real"]);
  }
  return (
    <dl className="card" data-testid="star-card">
      {rows.map(([k, v, tag]) => (
        <div key={k} data-testid={`star-card-${k}`}>
          <dt>{t(`card.star.${k}`)}</dt>
          <dd>
            <bdi dir="ltr">{v}</bdi> <span className="card-tag">({t(tag)})</span>
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** A galaxy's name: the Local Group's in words, else its catalogue name once the names have come (U4). */
function GalaxyName({ index }: { index: number }) {
  const { t } = useTranslation();
  const [, redraw] = useState(0);
  useEffect(() => {
    void loadGalaxyNames().then(() => redraw((n) => n + 1));
  }, [index]);
  const name = galaxyName(index);
  if (name && (NAMED_GALAXIES as readonly string[]).includes(name)) return <>{t(`galaxy.${name}`)}</>;
  return name ? <bdi dir="ltr">{name}</bdi> : <>{t("menu.galaxy")}</>;
}

/** The galaxy card (U4): how far from you and from the Sun, and how that distance is known. */
function GalaxyCardView({ index }: { index: number }) {
  const { t, i18n } = useTranslation();
  const f = galaxyFile();
  if (!f || !shown.current) return null;
  const o = tree.toFrame(shown.current.eye, "LOCAL", world.clock.jd);
  const c = galaxyCard(f, index, [o.x / 1e6, o.y / 1e6, o.z / 1e6]);
  const lang = i18n.language;
  const num = (x: number, d: number) => `\u2066${x.toLocaleString(lang === "he" ? "he-IL" : "en-GB", { maximumFractionDigits: d, minimumFractionDigits: d })}\u2069`;
  const mly = (x: number) => t("card.galaxy.mly", { n: x >= 100 ? num(x, 0) : x >= 10 ? num(x, 1) : num(x, 2) });
  const tag = c.tag === "real" ? "tag.real" : "tag.model";
  const rows: [string, string, string][] = [
    ["distance", mly(c.fromEyeMly), tag],
    ["fromSun", mly(c.fromSunMly), tag],
    ["known", t(`card.galaxy.how.${c.from}`), tag],
    ...(c.kmag !== null ? [["kmag", num(c.kmag, 2), "tag.real"] as [string, string, string]] : []),
  ];
  return (
    <dl className="card" data-testid="galaxy-card">
      {rows.map(([k, v, tg]) => (
        <div key={k} data-testid={`galaxy-card-${k}`}>
          <dt>{t(`card.galaxy.${k}`)}</dt>
          <dd>
            <bdi dir="ltr">{v}</bdi> <span className="card-tag">({t(tg)})</span>
          </dd>
        </div>
      ))}
    </dl>
  );
}

function kindOf(t: MenuTarget): "star" | "galaxy" | "planet" | "moon" | "point" | "dwarf" | "small" | "spacecraft" | "thread" | "asteroid" | "comet" {
  if (t.kind === "point" || t.kind === "thread" || t.kind === "asteroid" || t.kind === "comet") return t.kind;
  if (t.kind === "star" || t.kind === "galaxy") return t.kind;
  return isBodyId(t.id) ? BODY_TABLE[t.id].kind : "planet";
}

const pad2 = (n: number) => String(n).padStart(2, "0");
/** A moment as the clock writes it, to the second, UT. */
function utText(jd: number): string {
  const c = civilFromJd(jd);
  return `${c.year}-${pad2(c.month)}-${pad2(c.day)} ${pad2(c.hour)}:${pad2(c.minute)}:${pad2(Math.floor(c.second))}`;
}

/** JOURNEYS 2.3: the time at home now, and the time at home you would see from here, earlier by the light-time. */
function HomeTimes({ distanceM }: { distanceM: number }) {
  const { t } = useTranslation();
  const h = homeTimes(world.clock.jd, distanceM / C_M_S);
  return (
    <div className="home-times" data-testid="home-times" role="status">
      <p data-testid="home-now">{t("thread.timeNow", { time: `\u2066${utText(h.nowJd)}\u2069` })}</p>
      <p data-testid="home-seen">{t("thread.timeSeen", { time: `\u2066${utText(h.seenJd)}\u2069` })}</p>
    </div>
  );
}

export function TapMenu() {
  const { t, i18n } = useTranslation();
  const units = useSettings((s) => s.units);
  const tap = useTap((s) => s.tap);
  const close = useTap((s) => s.close);
  const mode = useUi((s) => s.mode);
  const [why, setWhy] = useState<string | null>(null);
  const [times, setTimes] = useState(false);
  const [card, setCard] = useState(false);
  const [more, setMore] = useState(false);
  const first = useRef<HTMLButtonElement>(null);
  const titleId = useId();

  useEffect(() => {
    setWhy(null);
    setTimes(false);
    setCard(false);
    setMore(false);
    if (!tap) return;
    first.current?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [tap, close]);

  if (!tap) return null;
  const { target } = tap;
  const items = menuFor(target, mode, world.observer.controller.kind);
  const name =
    target.kind === "point" ? t("menu.point") : target.kind === "thread" ? t("menu.thread") : target.kind === "star" ? <StarName star={target.ref} /> : target.kind === "galaxy" ? <GalaxyName index={target.index} /> : target.kind === "asteroid" ? <bdi>{asteroidName(target.index, t)}</bdi> : target.kind === "comet" ? t(`cometName.${target.id}`) : t(`body.${target.id}`);
  const lang = i18n.language;
  const au = (n: string) => t("menu.au", { n });

  const run = (id: ActionId) => {
    // What time is it at home? shows its two lines here and moves nothing.
    if (id === "homeTime") return setTimes(true);
    if (id === "card") return setCard(true);
    if (id === "months" && target.kind === "body") {
      useInstruments.getState().set({ calendar: target.id });
      return close();
    }
    if (id === "measure" || id === "trail") {
      instrument(id, target);
      world.invalidate();
      return close();
    }
    const { reduceMotion } = useSettings.getState();
    world.observer = applyAction(id, target, world.observer, observerWorld, world.clock.jd, performance.now(), reduceMotion);
    world.invalidate();
    close();
  };

  // Beside the tap, on the side with room, never over the thing tapped. Physical pixels from the canvas, so left/top.
  const wide = window.innerWidth > 640;
  const w = card ? 340 : PANEL_W;
  const left = tap.x + 24 + w < window.innerWidth ? tap.x + 24 : Math.max(8, tap.x - 24 - w);
  // Never under the bottom bar: with "More" open the list can be long, so it scrolls inside (JOURNEYS 2.4).
  const bottomBar = parseFloat(document.documentElement.style.getPropertyValue("--bottom-h")) || 0;
  // A planet card is long (U5): the panel then rises to just under the top bar, to use the screen's height.
  const top = card && target.kind === "body" && hasFacts(target.id) ? 56 : Math.max(8, Math.min(tap.y - 40, window.innerHeight - 280, window.innerHeight - bottomBar - 208));
  const style = wide ? { left, top, maxHeight: Math.max(200, window.innerHeight - bottomBar - top - 8), overflowY: "auto" as const } : undefined;

  return (
    <div className="tapmenu" role="dialog" aria-modal="false" aria-labelledby={titleId} data-testid="tapmenu" style={style}>
      <header>
        <h2 id={titleId}>{name}</h2>
        <p className="kind">{t(`menu.kind.${kindOf(target)}`)}</p>
        <p className="dist">
          <bdi dir="ltr">{formatDistance(tap.distanceM, lang, au, { units })}</bdi> · {t("menu.light")} <bdi dir="ltr">{formatLightTime(tap.distanceM, lang)}</bdi>
        </p>
        {target.kind === "body" && <HeadFacts id={target.id} />}
        <button type="button" className="close" aria-label={t("menu.close")} onClick={close}>
          ×
        </button>
      </header>
      <div className="actions" role="group" aria-label={t("menu.title")}>
        {(more || items.length <= MAX_SHOWN ? items : items.slice(0, MAX_SHOWN)).map((a, i) => (
          <button
            key={a.id}
            ref={i === 0 ? first : undefined}
            type="button"
            data-testid={`action-${a.id}`}
            aria-disabled={a.state === "greyed" ? true : undefined}
            className={a.state === "greyed" ? "greyed" : undefined}
            onClick={() => (a.state === "greyed" ? setWhy(a.reason) : run(a.id))}
          >
            {t(`menu.action.${a.id}`)}
          </button>
        ))}
        {!more && items.length > MAX_SHOWN && (
          <button type="button" data-testid="action-more" onClick={() => setMore(true)}>
            {t("menu.more")}
          </button>
        )}
      </div>
      {times && <HomeTimes distanceM={tap.distanceM} />}
      {card && target.kind === "body" && isBodyId(target.id) && <Card id={target.id} />}
      {card && target.kind === "body" && hasFacts(target.id) && <PlanetCardView id={target.id} jd={world.clock.jd} />}
      {card && target.kind === "star" && <StarCardView star={target.ref} />}
      {card && target.kind === "galaxy" && <GalaxyCardView index={target.index} />}
      {card && target.kind === "asteroid" && <AsteroidCard index={target.index} />}
      {card && target.kind === "comet" && <CometCard id={target.id} />}
      {card && target.kind === "body" && target.id === "Halley" && <CometCard id="Halley" />}
      {why && (
        <p className="why" role="status">
          {t(why)}
        </p>
      )}
    </div>
  );
}
