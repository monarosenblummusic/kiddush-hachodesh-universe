/**
 * The tap menu (JOURNEYS 2.4): a dialog with the thing's name, kind, distance and light-time, then its actions.
 * A sheet from the bottom on a phone; a small panel beside the tap on a wide screen. Esc or a tap outside closes it.
 */
import { useEffect, useId, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { BODY_TABLE, isBodyId, type BodyId } from "@khu/ephemeris";
import { scale } from "@khu/frames";
import { bodyCard } from "../world/instruments.ts";
import { shown } from "../world/pick.ts";
import { applyAction, menuFor, type ActionId, type MenuTarget } from "../world/menu.ts";
import { observerWorld, tree, world } from "../world/world.ts";
import { useInstruments, useSettings, useTap, useUi, type RulerEnd } from "../state/stores.ts";
import { formatDistance, formatLightTime } from "./format.ts";
import { civilFromJd } from "@khu/time";
import { homeTimes } from "../world/thread.ts";
import { C_M_S } from "../world/fly.ts";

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

function kindOf(t: MenuTarget): "star" | "planet" | "moon" | "point" | "dwarf" | "small" | "spacecraft" | "thread" {
  if (t.kind === "point" || t.kind === "thread") return t.kind;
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
  const name = target.kind === "point" ? t("menu.point") : target.kind === "thread" ? t("menu.thread") : t(`body.${target.id}`);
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
  const left = tap.x + 24 + PANEL_W < window.innerWidth ? tap.x + 24 : Math.max(8, tap.x - 24 - PANEL_W);
  // Never under the bottom bar: with "More" open the list can be long, so it scrolls inside (JOURNEYS 2.4).
  const bottomBar = parseFloat(document.documentElement.style.getPropertyValue("--bottom-h")) || 0;
  const top = Math.max(8, Math.min(tap.y - 40, window.innerHeight - 280, window.innerHeight - bottomBar - 208));
  const style = wide ? { left, top, maxHeight: Math.max(200, window.innerHeight - bottomBar - top - 8), overflowY: "auto" as const } : undefined;

  return (
    <div className="tapmenu" role="dialog" aria-modal="false" aria-labelledby={titleId} data-testid="tapmenu" style={style}>
      <header>
        <h2 id={titleId}>{name}</h2>
        <p className="kind">{t(`menu.kind.${kindOf(target)}`)}</p>
        <p className="dist">
          <bdi dir="ltr">{formatDistance(tap.distanceM, lang, au, { units })}</bdi> · {t("menu.light")} <bdi dir="ltr">{formatLightTime(tap.distanceM, lang)}</bdi>
        </p>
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
      {why && (
        <p className="why" role="status">
          {t(why)}
        </p>
      )}
    </div>
  );
}
