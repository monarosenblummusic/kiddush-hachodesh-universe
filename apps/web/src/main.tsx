import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App.tsx";
import { initI18n } from "./ui/i18n.ts";
import { useCalculator, useUi } from "./state/stores.ts";
import { DEFAULT_VIEW, parseView } from "./url.ts";
import { world } from "./world/world.ts";
import { observerFromView } from "./world/observer.ts";
import { writeClock } from "./world/clock.ts";
import "./styles.css";

const view = parseView(window.location.search, {
  ...DEFAULT_VIEW,
  lang: navigator.language?.toLowerCase().startsWith("he") ? "he" : "en",
});
writeClock({ jd: view.jd }, "url");
const hasDist = new URLSearchParams(window.location.search).has("dist");
world.observer = observerFromView(view, hasDist);
useUi.setState({ mode: view.mode, lang: view.lang });
if (view.hdate) useCalculator.setState({ hdate: view.hdate });
initI18n(view.lang);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
