/**
 * Diagram 3, the inclined circle (RAMBAM-SECTION-PLAN 5.1; SPEC-RAMBAM-MODEL 5): the band of the sky along the
 * Sun's circle, bent round the Earth, with north outside and south inside. The Moon's circle crosses the Sun's at
 * the head, where the Moon turns north, and at the tail opposite it (16:1); the Moon stands off the Sun's circle by
 * its latitude (16:8–10). A degree of latitude is drawn as long as a degree along the circle, so at true proportions
 * the band is as thin as the sky's; enlarged, the tilt is three times its size (SPEC-RAMBAM-MODEL 8).
 *
 * The head and the latitude are the calendar's figures. The curve of the Moon's circle is the tilted circle of 5°,
 * a Model: it reproduces the table of 16:11 to within a minute (SPEC-RAMBAM-MODEL 10.2). The head moves backward
 * through the mazalot (16:1), so in play the crossing points turn clockwise.
 */
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import type { Vec2 } from "@khu/rambam-model";
import { formatAngle } from "../calculator/format.ts";
import type { AnyCardId } from "./cards.ts";
import { ENLARGE_MOON, type MoonView } from "./logic.ts";
import { arcPath, labelStyle } from "./SunDiagram.tsx";
import type { Part } from "./units.ts";

const VIEW = 80;
/** The Sun's circle, drawn at this radius; one degree along it is R × π / 180 long, and so is a degree of latitude. */
const R = 56;
const PER_DEG = (R * Math.PI) / 180;
const R_SIGN = 72;

const rad = (d: number) => (d * Math.PI) / 180;
const polar = (r: number, deg: number): [number, number] => [r * Math.cos(rad(deg)), r * Math.sin(rad(deg))];
const pct = (p: Vec2) => ({ left: `${((p[0] + VIEW) / (2 * VIEW)) * 100}%`, top: `${((VIEW - p[1]) / (2 * VIEW)) * 100}%` });

type Props = {
  view: MoonView;
  showLabels: boolean;
  light: ReadonlySet<Part> | null;
  onPick: (id: AnyCardId) => void;
};

export function InclinedDiagram({ view, showLabels, light, onPick }: Props) {
  const { t } = useTranslation();
  const dim = (p: Part) => (light && light.size > 0 && !light.has(p) ? " dim" : "");
  const k = view.enlarged ? ENLARGE_MOON.tilt : 1;
  const tilt = 5 * k;
  const head = view.headDeg;
  const tail = (head + 180) % 360;
  const lon = view.moonLon;
  // The latitude as drawn: his figure, times the enlargement.
  const lat = view.moonLat * k;
  const curve = Array.from({ length: 181 }, (_, i) => {
    const l = 2 * i;
    const p = polar(R + PER_DEG * tilt * Math.sin(rad(l - head)), l);
    return `${i === 0 ? "M" : "L"} ${p[0].toFixed(2)} ${(-p[1]).toFixed(2)}`;
  }).join(" ");
  const foot = polar(R, lon);
  const moon = polar(R + PER_DEG * lat, lon);
  const H = polar(R, head);
  const T = polar(R, tail);
  // The figure and the direction stand apart, so neither language's direction reorders the other.
  const latDeg = view.ok ? Math.abs(view.v.lat1!) : Math.round(Math.abs(view.moonLat) * 3600);
  const latSign = view.ok ? Math.sign(view.v.lat1!) : Math.sign(view.moonLat);
  const latText = formatAngle(latDeg, { seconds: false });
  const latDir = t(latSign < 0 ? "rambam.label.south" : latSign > 0 ? "rambam.label.north" : "rambam.label.none");
  const headValue = formatAngle(Math.round(head * 3600));

  const Tap = ({ id, part, card, children }: { id: string; part: Part; card: AnyCardId; children: ReactNode }) => (
    <g
      className={`rp rp-${part}${dim(part)}`}
      data-testid={`part-${id}`}
      role="button"
      tabIndex={0}
      aria-label={t(`rambam.card.${card}.name`)}
      onClick={(e) => {
        e.stopPropagation();
        onPick(card);
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onPick(card);
        }
      }}
    >
      {children}
    </g>
  );
  const labels: { id: string; card: AnyCardId; at: Vec2; from: Vec2; text: string; value?: string; part: Part }[] = [];
  if (showLabels) {
    labels.push({ id: "head", card: "head", at: polar(R - 6, head), from: H, text: t("rambam.label.head"), value: headValue, part: "head" });
    // The Moon's circle is labelled where it stands furthest north, a quarter circle after the head.
    const north = polar(R + PER_DEG * tilt, head + 90);
    labels.push({ id: "inclined", card: "inclined", at: polar(R - 6, head + 90), from: north, text: t("rambam.label.inclined"), part: "inclined" });
    labels.push({ id: "tail", card: "tail", at: polar(R - 6, tail), from: T, text: t("rambam.label.tail"), part: "tail" });
    labels.push({
      id: "latitude",
      card: "latitude",
      at: polar(R + PER_DEG * lat + (lat >= 0 ? 4 : -4), lon),
      from: moon,
      text: t(view.ok ? "rambam.label.latitudeDir" : "rambam.label.latitudeModelDir", { dir: latDir }),
      value: latText,
      part: "latitude",
    });
  }

  return (
    <>
    <div className="rambam-diagram rambam-inclined" dir="ltr" data-testid="inclined-diagram" data-head={head.toFixed(6)} data-enlarged={view.enlarged ? "1" : "0"}>
      <svg viewBox={`${-VIEW} ${-VIEW} ${2 * VIEW} ${2 * VIEW}`} role="img" aria-label={t("rambam.inclined.title")}>
        <Tap id="sunCircle" part="mazalot" card="mazalot">
          <circle cx={0} cy={0} r={R} className="ln suncircle" />
          <circle cx={0} cy={0} r={R} className="hit" />
          {Array.from({ length: 12 }, (_, i) => {
            const a = polar(R - 2, 30 * i);
            const b = polar(R + 2, 30 * i);
            return <line key={i} x1={a[0]} y1={-a[1]} x2={b[0]} y2={-b[1]} className="ln tick" />;
          })}
        </Tap>
        <Tap id="inclined" part="inclined" card="inclined">
          <path d={curve} className="ln inclined" />
          <path d={curve} className="hit" />
        </Tap>
        <Tap id="moonLon" part="trueMoon" card={view.ok ? "trueMoon" : "moonBody"}>
          <line x1={0} y1={0} x2={foot[0]} y2={-foot[1]} className="ln true thin" />
        </Tap>
        <Tap id="head" part="head" card="head">
          <circle cx={H[0]} cy={-H[1]} r={1.8} className="pt head" />
          {/* The head moves backward through the mazalot (16:1): an arrow clockwise. */}
          <path d={arcPath([0, 0], R + 6, head, -14)} className="ar head-arrow" markerEnd="url(#rambam-arrow)" />
          <circle cx={H[0]} cy={-H[1]} r={5} className="hit-fill" />
        </Tap>
        <Tap id="tail" part="tail" card="tail">
          <circle cx={T[0]} cy={-T[1]} r={1.8} className="pt tail" />
          <circle cx={T[0]} cy={-T[1]} r={5} className="hit-fill" />
        </Tap>
        <Tap id="moon-lat" part="latitude" card="latitude">
          <line x1={foot[0]} y1={-foot[1]} x2={moon[0]} y2={-moon[1]} className="ln lat" />
          <circle cx={moon[0]} cy={-moon[1]} r={1.8} className={`pt moon${view.ok ? "" : " model"}`} />
          <circle cx={moon[0]} cy={-moon[1]} r={5} className="hit-fill" />
        </Tap>
        <circle cx={0} cy={0} r={2} className="pt earth" />
        <defs>
          <marker id="rambam-arrow" viewBox="0 0 6 6" refX="3" refY="3" markerWidth="4" markerHeight="4" orient="auto-start-reverse">
            <path d="M0,0 L6,3 L0,6 z" className="arrowhead" />
          </marker>
        </defs>
      </svg>
      {showLabels &&
        Array.from({ length: 12 }, (_, i) => (
          <span key={i} className="rambam-sign" style={pct(polar(R_SIGN, 30 * i + 15))} dir="auto">
            {t(`rambam.mazal.${i}`)}
          </span>
        ))}
      {labels.map((l) => (
        <button
          key={l.id}
          type="button"
          className={`rambam-label rl-${l.id}${dim(l.part)}`}
          data-testid={`label-${l.id}`}
          style={labelStyle(l.at, l.from, VIEW)}
          onClick={() => onPick(l.card)}
        >
          <span dir="auto">{l.text}</span>
          {l.value && (
            <bdi dir="ltr" className="rl-value">
              {l.value}
            </bdi>
          )}
        </button>
      ))}
    </div>
    <p className="muted rambam-hint">{t("rambam.inclined.note")}</p>
    </>
  );
}
