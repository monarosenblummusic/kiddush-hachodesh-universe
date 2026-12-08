/**
 * The tap menu (JOURNEYS 2.4): a dialog with the thing's name, kind, distance and light-time, then its actions.
 * A sheet from the bottom on a phone; a small panel beside the tap on a wide screen. Esc or a tap outside closes it.
 */
import { useEffect, useId, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { BODY_TABLE, isBodyId } from "@khu/ephemeris";
import { applyAction, menuFor, type ActionId, type MenuTarget } from "../world/menu.ts";
import { observerWorld, world } from "../world/world.ts";
import { useSettings, useTap, useUi } from "../state/stores.ts";
import { formatDistance, formatLightTime } from "./format.ts";
import { civilFromJd } from "@khu/time";
import { homeTimes } from "../world/thread.ts";
import { C_M_S } from "../world/fly.ts";

const PANEL_W = 260;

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
  const first = useRef<HTMLButtonElement>(null);
  const titleId = useId();

  useEffect(() => {
    setWhy(null);
    setTimes(false);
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
    const { reduceMotion } = useSettings.getState();
    world.observer = applyAction(id, target, world.observer, observerWorld, world.clock.jd, performance.now(), reduceMotion);
    world.invalidate();
    close();
  };

  // Beside the tap, on the side with room, never over the thing tapped. Physical pixels from the canvas, so left/top.
  const wide = window.innerWidth > 640;
  const left = tap.x + 24 + PANEL_W < window.innerWidth ? tap.x + 24 : Math.max(8, tap.x - 24 - PANEL_W);
  const top = Math.min(Math.max(8, tap.y - 40), window.innerHeight - 280);
  const style = wide ? { left, top } : undefined;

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
        {items.map((a, i) => (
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
      </div>
      {times && <HomeTimes distanceM={tap.distanceM} />}
      {why && (
        <p className="why" role="status">
          {t(why)}
        </p>
      )}
    </div>
  );
}
