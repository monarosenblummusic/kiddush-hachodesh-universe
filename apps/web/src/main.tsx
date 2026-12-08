import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App.tsx";
import { initI18n } from "./ui/i18n.ts";
import { useCalculator, useSettings, useUi } from "./state/stores.ts";
import { DEFAULT_VIEW, parseView } from "./url.ts";
import { clampDistance } from "./world/camera.ts";
import { DEFAULT_DISTANCE, minDistance, world } from "./world/world.ts";
import { observerFromView } from "./world/observer.ts";
import { writeClock } from "./world/clock.ts";
import "./styles.css";

const view = parseView(window.location.search, {
  ...DEFAULT_VIEW,
  lang: navigator.language?.toLowerCase().startsWith("he") ? "he" : "en",
});
writeClock({ jd: view.jd }, "url");
world.rig.focus = view.focus;
const hasDist = new URLSearchParams(window.location.search).has("dist");
world.rig.distanceMeters = clampDistance(hasDist ? view.distanceMeters : DEFAULT_DISTANCE[view.focus], minDistance(view.focus));
// A version 2 link may set the orbit angles; the old rig honours them too (ARCHITECTURE 6.5).
if (view.v === 2) {
  world.rig.azimuth = view.az ?? world.rig.azimuth;
  world.rig.elevation = view.el ?? world.rig.elevation;
}
world.observer = observerFromView(view, hasDist);
useUi.setState({ mode: view.mode, lang: view.lang });
if (view.hdate) useCalculator.setState({ hdate: view.hdate });
initI18n(view.lang);
// Which camera this page runs (ARCHITECTURE 12.3 rule 3); read by the end-to-end suite.
document.documentElement.dataset.observer = useSettings.getState().observer;

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
