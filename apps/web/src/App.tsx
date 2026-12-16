import { Suspense, lazy, useEffect } from "react";
import { Canvas } from "@react-three/fiber";
import { useTranslation } from "react-i18next";
import { Sky } from "./render/Sky.tsx";
import { ClockPanel } from "./ui/ClockPanel.tsx";
import { FocusBar } from "./ui/FocusBar.tsx";
import { Labels } from "./ui/Labels.tsx";
import { TapMenu } from "./ui/TapMenu.tsx";
import { Hud } from "./ui/Hud.tsx";
import { GlobeInset } from "./ui/GlobeInset.tsx";
import { FlyStick } from "./ui/FlyStick.tsx";
import { ThreadEnd } from "./ui/ThreadEnd.tsx";
import { ScaleLadder } from "./ui/ScaleLadder.tsx";
import { Instruments } from "./ui/Instruments.tsx";
import { CalendarPanel } from "./ui/CalendarPanel.tsx";
import { PlayPanel } from "./ui/PlayPanel.tsx";
import { BeltPanelSlot } from "./ui/BeltPanel.tsx";
import { CometPanelSlot } from "./ui/CometPanel.tsx";
import { TopBar } from "./ui/TopBar.tsx";
import { useHeightVar } from "./ui/measure.ts";
import { useCalculator, useUi, useWorldView } from "./state/stores.ts";
import { CalculatorPanel } from "./modes/calculator/CalculatorPanel.tsx";
import { LearnPanel } from "./modes/learn/LearnPanel.tsx";
import { closeLesson, followHash } from "./modes/learn/runtime.ts";
import { FOCI, serializeView, type FocusId, type ViewV2 } from "./url.ts";
import { rambamLink, useRambamNav } from "./modes/rambam/nav.ts";

/** The Rambam section, loaded on demand so the main bundle does not carry it (ARCHITECTURE 6.4). */
const RambamMode = lazy(() => import("./modes/rambam/RambamMode.tsx"));

/** Mirror the view to the address bar, at most twice a second. */
/** Link fields rounded for the address bar, as jd and dist are: about 10 m on the ground, 0.01° of look. */
function roundLink(l: ViewV2): ViewV2 {
  const r = (x: number, digits: number) => Number(x.toFixed(digits));
  return {
    ...l,
    ...(l.az !== undefined ? { az: r(l.az, 4) } : {}),
    ...(l.el !== undefined ? { el: r(l.el, 4) } : {}),
    ...(l.site ? { site: { lat: r(l.site.lat, 4), lon: r(l.site.lon, 4) } } : {}),
    ...(l.look ? { look: { az: r(l.look.az, 2) % 360, alt: r(l.look.alt, 2) } } : {}),
    ...(l.fov !== undefined ? { fov: Number(l.fov.toPrecision(4)) } : {}),
    ...(l.pd !== undefined ? { pd: Number(l.pd.toPrecision(6)) } : {}),
  };
}

function useUrlMirror() {
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null;
    const write = () => {
      timer = null;
      const v = useWorldView.getState();
      const ui = useUi.getState();
      // Learn mode keeps its own address, /learn/<lesson>#<step> (ARCHITECTURE 6.1); the player writes it.
      if (ui.mode === "learn") return;
      const hdate = ui.mode === "calculator" ? useCalculator.getState().hdate : null;
      const search = serializeView({
        mode: ui.mode,
        jd: Number(v.jd.toFixed(6)),
        // At a free point the link's focus is the point (v.link.point); "Earth" is only what a version 1 reader opens.
        // A body version 1 did not know is written by the link fields (v.link.body); version 1 readers open the Earth.
        focus: v.focus !== null && (FOCI as readonly string[]).includes(v.focus) ? (v.focus as FocusId) : "Earth",
        distanceMeters: Number(v.distanceMeters.toPrecision(6)),
        lang: ui.lang,
        ...(hdate ? { hdate } : {}),
        // With the Observer: v=2 and its fields, after the version 1 fields (ARCHITECTURE 6.5 rule 4).
        ...(v.link ? roundLink(v.link) : {}),
        // The Rambam section's own fields, last and only in that mode (ARCHITECTURE 6.5).
        ...(ui.mode === "rambam" ? rambamLink(useRambamNav.getState()) : {}),
      });
      if (window.location.pathname !== "/") history.replaceState(null, "", `/${search}`);
      else if (search !== window.location.search) history.replaceState(null, "", search + window.location.hash);
    };
    const schedule = () => {
      if (!timer) timer = setTimeout(write, 500);
    };
    const a = useWorldView.subscribe(schedule);
    const b = useUi.subscribe(schedule);
    const c = useCalculator.subscribe(schedule);
    const d = useRambamNav.subscribe(schedule);
    return () => {
      a();
      b();
      c();
      d();
      if (timer) clearTimeout(timer);
    };
  }, []);
}

/** In Learn mode, follow an edited #step; leaving Learn mode leaves the lesson. */
function useLearnAddress() {
  useEffect(() => {
    window.addEventListener("hashchange", followHash);
    const off = useUi.subscribe((s, prev) => {
      if (prev.mode === "learn" && s.mode !== "learn") closeLesson();
      if (s.mode === "learn" && prev.mode !== "learn" && !window.location.pathname.startsWith("/learn")) history.replaceState(null, "", "/learn");
    });
    return () => {
      window.removeEventListener("hashchange", followHash);
      off();
    };
  }, []);
}

export function App() {
  const { t } = useTranslation();
  const mode = useUi((s) => s.mode);
  useUrlMirror();
  useLearnAddress();
  const bottom = useHeightVar<HTMLDivElement>("--bottom-h");
  // In the Rambam section the universe is not drawn: its canvas stops and its panels are not shown (ARCHITECTURE 6.4).
  const rambam = mode === "rambam";
  return (
    <div className={`app mode-${mode}`}>
      <Canvas
        className="sky"
        frameloop={rambam ? "never" : "demand"}
        dpr={[1, 2]}
        gl={{ antialias: true, powerPreference: "high-performance" }}
        fallback={<p className="nowebgl">{t("app.noWebgl")}</p>}
        aria-label={t("help.controls")}
        aria-hidden={rambam ? true : undefined}
        data-testid="sky"
      >
        <Sky />
      </Canvas>
      {!rambam && (
        <>
          <Labels />
          <TapMenu />
          <Hud />
          <GlobeInset />
          <FlyStick />
          <ThreadEnd />
          <ScaleLadder />
          <Instruments />
          <CalendarPanel />
          <PlayPanel />
          <BeltPanelSlot />
          <CometPanelSlot />
        </>
      )}
      <TopBar />
      {mode === "calculator" && <CalculatorPanel />}
      {mode === "learn" && <LearnPanel />}
      {rambam && (
        <Suspense fallback={<p className="rambam-loading">{t("mode.rambamLoading")}</p>}>
          <RambamMode />
        </Suspense>
      )}
      {!rambam && (
        <div className="bottom" ref={bottom}>
          <FocusBar />
          <ClockPanel />
          <p className="help">{t("help.controls")}</p>
        </div>
      )}
    </div>
  );
}
