import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App.tsx";
import { initI18n } from "./ui/i18n.ts";
import { useCalculator, useUi } from "./state/stores.ts";
import { DEFAULT_VIEW, parseView } from "./url.ts";
import { world } from "./world/world.ts";
import { observerFromView } from "./world/observer.ts";
import { writeClock } from "./world/clock.ts";
import { writeDeepYears } from "./world/deepTime.ts";
import { learnPath, startLesson } from "./modes/learn/runtime.ts";
import { firstVisitLesson, markPrologueSeen, prologueSeen } from "./modes/learn/firstVisit.ts";
import { RAMBAM_DEFAULT_N, useRambamNav } from "./modes/rambam/nav.ts";
import "./styles.css";

const view = parseView(window.location.search, {
  ...DEFAULT_VIEW,
  lang: navigator.language?.toLowerCase().startsWith("he") ? "he" : "en",
});
writeClock({ jd: view.jd }, "url");
if (view.dy) writeDeepYears(view.dy, "url");
const hasDist = new URLSearchParams(window.location.search).has("dist");
world.observer = observerFromView(view, hasDist);
useUi.setState({ mode: view.mode, lang: view.lang });
if (view.hdate) useCalculator.setState({ hdate: view.hdate });
if (view.mode === "rambam") useRambamNav.setState({ unit: view.ru ?? null, n: view.rn ?? RAMBAM_DEFAULT_N, step: view.rs ?? 0 });
initI18n(view.lang);

// /learn and /learn/<lesson>#<step> (ARCHITECTURE 6.1): Learn mode, at that lesson and step.
const learn = learnPath(window.location.pathname, window.location.hash);
if (learn) {
  useUi.setState({ mode: "learn" });
  if (learn.lesson) startLesson(learn.lesson, learn.step ?? undefined);
} else {
  // A first visit plays the Prologue once (STORYBOARDS 2); "Exit" skips it.
  const first = firstVisitLesson({ pathname: window.location.pathname, search: window.location.search, hash: window.location.hash, seen: prologueSeen() });
  if (first) {
    markPrologueSeen();
    useUi.setState({ mode: "learn" });
    startLesson(first);
  }
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
