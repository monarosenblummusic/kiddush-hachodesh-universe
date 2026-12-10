/**
 * The scale ladder (JOURNEYS 3.4): a strip of rungs along the end edge. The bright bar is the power of ten of
 * your distance to your anchor; the gold tick that of the Thread home. A lit rung flies to its scale; holding
 * the top or bottom climbs one power of ten a second. On a narrow phone it folds to its markers and the two
 * nearest rungs; a tap unfolds it.
 */
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { BUILT, RUNGS, climb, climbStepS, flyToScale, litRungs, type Rung } from "../world/ladder.ts";
import { observerWorld, world } from "../world/world.ts";
import { useLesson, useSettings, useUi, useWorldView } from "../state/stores.ts";

/** The ladder's span, in powers of ten of metres: a little below a person to a little above the Galaxy's centre. */
const LO = -0.5;
const HI = 27;
const at = (power: number) => `${(100 * (HI - Math.min(HI, Math.max(LO, power)))) / (HI - LO)}%`;
const power = (r: Rung) => Math.log10(r.meters);
const lit = new Set(litRungs(BUILT).map((r) => r.id));

/** The world and the instant, so the climb keeps the eye in place when its anchor changes (U4). */
const climbAt = () => ({ w: observerWorld, jd: world.clock.jd, nowMs: performance.now() });

function useClimb() {
  const held = useRef<{ sign: 1 | -1; last: number; raf: number } | null>(null);
  const stop = () => {
    const h = held.current;
    if (h) {
      cancelAnimationFrame(h.raf);
      // The time since the last frame counts too, so the climb matches how long the hold lasted.
      world.observer = climb(world.observer, h.sign, climbStepS(h.last, performance.now()), climbAt());
      world.invalidate();
    }
    held.current = null;
  };
  const start = (sign: 1 | -1) => {
    stop();
    const tick = (now: number) => {
      const h = held.current;
      if (!h) return;
      const dt = climbStepS(h.last, now);
      h.last = now;
      world.observer = climb(world.observer, sign, dt, climbAt());
      world.invalidate();
      h.raf = requestAnimationFrame(tick);
    };
    held.current = { sign, last: performance.now(), raf: requestAnimationFrame(tick) };
  };
  useEffect(() => stop, []);
  return { start, stop };
}

export function ScaleLadder() {
  const { t } = useTranslation();
  const mode = useUi((s) => s.mode);
  const distanceMeters = useWorldView((s) => s.distanceMeters);
  const home = useWorldView((s) => s.hud?.home ?? null);
  const [open, setOpen] = useState(false);
  const { start, stop } = useClimb();
  const lessonLadder = useLesson((s) => s.overlays.includes("scale-ladder"));
  // The Calculator and the lessons set the scale themselves, except a lesson beat that hands the ladder over (Lesson 10).
  if (mode !== "explore" && !(mode === "learn" && lessonLadder)) return null;
  const view = Math.log10(Math.max(distanceMeters, 1e-3));
  const homePower = home && !home.atHome ? Math.log10(home.distanceM) : null;
  // Folded: the two rungs nearest the bright bar.
  const near = new Set([...RUNGS].sort((a, b) => Math.abs(power(a) - view) - Math.abs(power(b) - view)).slice(0, 2).map((r) => r.id));
  const go = (r: Rung) => {
    world.observer = flyToScale(world.observer, r, observerWorld, world.clock.jd, performance.now(), useSettings.getState().reduceMotion);
    world.invalidate();
  };
  const hold = (sign: 1 | -1) => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.currentTarget.setPointerCapture?.(e.pointerId);
      start(sign);
    },
    onPointerUp: stop,
    onPointerCancel: stop,
    onPointerLeave: stop,
  });
  return (
    <nav className={`ladder${open ? " ladder-open" : ""}${mode === "learn" ? " ladder-learn" : ""}`} aria-label={t("ladder.label")} data-testid="ladder">
      <button type="button" className="ladder-end" data-testid="ladder-up" aria-label={t("ladder.up")} {...hold(1)}>
        ▲
      </button>
      <div className="ladder-rail" onClick={() => setOpen(true)}>
        {RUNGS.map((r) => {
          const name = t(`ladder.rung.${r.id}`);
          const on = lit.has(r.id);
          return (
            <button
              key={r.id}
              type="button"
              className={`rung${near.has(r.id) ? " rung-near" : ""}`}
              style={{ insetBlockStart: at(power(r)) }}
              data-testid={`rung-${r.id}`}
              disabled={!on}
              title={on ? name : t("ladder.dark", { rung: name })}
              onClick={(e) => {
                e.stopPropagation();
                if (on) go(r);
              }}
            >
              <span className="rung-name">{name}</span>
            </button>
          );
        })}
        <span className="ladder-bar" data-testid="ladder-view" role="img" aria-label={t("ladder.view")} data-power={view.toFixed(2)} style={{ insetBlockStart: at(view) }} />
        {homePower !== null && (
          <span className="ladder-tick" data-testid="ladder-home" role="img" aria-label={t("ladder.home")} data-power={homePower.toFixed(2)} style={{ insetBlockStart: at(homePower) }} />
        )}
        {!open && <button type="button" className="ladder-unfold sr-only" onClick={() => setOpen(true)}>{t("ladder.unfold")}</button>}
      </div>
      <button type="button" className="ladder-end" data-testid="ladder-down" aria-label={t("ladder.down")} {...hold(-1)}>
        ▼
      </button>
    </nav>
  );
}
