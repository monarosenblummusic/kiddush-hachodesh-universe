/**
 * The touch stick of Fly (ARCHITECTURE 4.4): push up to go ahead, down to go back, sideways to turn. It writes
 * world/flyInput.ts's `stick`; the frame loop reads it. Shown only while flying, with the keys written beside it.
 */
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useUi, useWorldView } from "../state/stores.ts";
import { stick } from "../world/flyInput.ts";
import { world } from "../world/world.ts";

const R = 44;

export function FlyStick() {
  const { t } = useTranslation();
  const flyLink = useWorldView((s) => s.link?.ctl === "fly");
  const explore = useUi((s) => s.mode === "explore");
  const flying = flyLink && explore;
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const origin = useRef<{ x: number; y: number } | null>(null);
  if (!flying) return null;

  const set = (x: number, y: number) => {
    const m = Math.hypot(x, y);
    const k = m > 1 ? 1 / m : 1;
    stick.x = x * k;
    stick.y = y * k;
    setKnob({ x: stick.x, y: stick.y });
    world.invalidate();
  };
  const release = () => {
    origin.current = null;
    set(0, 0);
  };

  return (
    <section className="fly-stick" data-testid="fly-stick" aria-label={t("fly.stick")}>
      <div
        className="fly-pad"
        role="slider"
        aria-label={t("fly.stick")}
        aria-valuemin={-1}
        aria-valuemax={1}
        aria-valuenow={Number(knob.y.toFixed(2))}
        style={{ width: 2 * R, height: 2 * R, touchAction: "none" }}
        onPointerDown={(e) => {
          const box = e.currentTarget.getBoundingClientRect();
          origin.current = { x: box.left + R, y: box.top + R };
          e.currentTarget.setPointerCapture(e.pointerId);
          set((e.clientX - origin.current.x) / R, -(e.clientY - origin.current.y) / R);
        }}
        onPointerMove={(e) => {
          if (origin.current) set((e.clientX - origin.current.x) / R, -(e.clientY - origin.current.y) / R);
        }}
        onPointerUp={release}
        onPointerCancel={release}
      >
        <span className="fly-knob" style={{ transform: `translate(${knob.x * R * 0.7}px, ${-knob.y * R * 0.7}px)` }} />
      </div>
      <p className="fly-keys">{t("fly.keys")}</p>
    </section>
  );
}
