import { useEffect } from "react";
import { Canvas } from "@react-three/fiber";
import { useTranslation } from "react-i18next";
import { Sky } from "./render/Sky.tsx";
import { ClockPanel } from "./ui/ClockPanel.tsx";
import { FocusBar } from "./ui/FocusBar.tsx";
import { Labels } from "./ui/Labels.tsx";
import { TopBar } from "./ui/TopBar.tsx";
import { useCalculator, useUi, useWorldView } from "./state/stores.ts";
import { CalculatorPanel } from "./modes/calculator/CalculatorPanel.tsx";
import { serializeView } from "./url.ts";

/** Mirror the view to the address bar, at most twice a second. */
function useUrlMirror() {
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null;
    const write = () => {
      timer = null;
      const v = useWorldView.getState();
      const ui = useUi.getState();
      const hdate = ui.mode === "calculator" ? useCalculator.getState().hdate : null;
      const search = serializeView({
        mode: ui.mode,
        jd: Number(v.jd.toFixed(6)),
        focus: v.focus,
        distanceMeters: Number(v.distanceMeters.toPrecision(6)),
        lang: ui.lang,
        ...(hdate ? { hdate } : {}),
      });
      if (search !== window.location.search) history.replaceState(null, "", search + window.location.hash);
    };
    const schedule = () => {
      if (!timer) timer = setTimeout(write, 500);
    };
    const a = useWorldView.subscribe(schedule);
    const b = useUi.subscribe(schedule);
    const c = useCalculator.subscribe(schedule);
    return () => {
      a();
      b();
      c();
      if (timer) clearTimeout(timer);
    };
  }, []);
}

export function App() {
  const { t } = useTranslation();
  const mode = useUi((s) => s.mode);
  useUrlMirror();
  return (
    <div className={`app mode-${mode}`}>
      <Canvas
        className="sky"
        frameloop="demand"
        dpr={[1, 2]}
        gl={{ antialias: true, powerPreference: "high-performance" }}
        fallback={<p className="nowebgl">{t("app.noWebgl")}</p>}
        aria-label={t("help.controls")}
        data-testid="sky"
      >
        <Sky />
      </Canvas>
      <Labels />
      <TopBar />
      {mode === "calculator" && <CalculatorPanel />}
      <div className="bottom">
        <FocusBar />
        <ClockPanel />
        <p className="help">{t("help.controls")}</p>
      </div>
    </div>
  );
}
