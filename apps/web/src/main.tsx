import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App.tsx";
import { initI18n } from "./ui/i18n.ts";
import { useCalculator, useUi } from "./state/stores.ts";
import { DEFAULT_VIEW, parseView } from "./url.ts";
import { clampDistance } from "./world/camera.ts";
import { DEFAULT_DISTANCE, minDistance, world } from "./world/world.ts";
import { observerFromV1 } from "./world/observer.ts";
import "./styles.css";

const view = parseView(window.location.search, {
  ...DEFAULT_VIEW,
  lang: navigator.language?.toLowerCase().startsWith("he") ? "he" : "en",
});
world.clock = { ...world.clock, jd: view.jd };
world.rig.focus = view.focus;
const hasDist = new URLSearchParams(window.location.search).has("dist");
world.rig.distanceMeters = clampDistance(hasDist ? view.distanceMeters : DEFAULT_DISTANCE[view.focus], minDistance(view.focus));
world.observer = observerFromV1(view, hasDist);
useUi.setState({ mode: view.mode, lang: view.lang });
if (view.hdate) useCalculator.setState({ hdate: view.hdate });
initI18n(view.lang);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
