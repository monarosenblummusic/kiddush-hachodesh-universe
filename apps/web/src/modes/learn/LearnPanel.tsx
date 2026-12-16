/**
 * Learn mode (ARCHITECTURE 6.4): the list of lessons, and the player's panel. Every interaction has a tap
 * alternative, so a lesson can be completed by taps alone (12.3).
 */
import { useTranslation } from "react-i18next";
import { useLesson, useUi } from "../../state/stores.ts";
import { LESSON_LIST, choose, closeLesson, dispatch, doItForMe, findLesson, lessonText, next, press, startLesson } from "./runtime.ts";
import { PANELS } from "../../overlays/panels.tsx";
import { LessonBeltPanel } from "../../ui/BeltPanel.tsx";
import { CometPanel } from "../../ui/CometPanel.tsx";
import { PANEL_OVERLAYS } from "./registry.ts";
import { useHeightVar } from "../../ui/measure.ts";
import { JOURNEY_OFFERS } from "./offers.ts";
import { useInstruments } from "../../state/stores.ts";

/** Overlays that set a molad against the real sky. */
const MOLAD_ON_SKY: readonly string[] = ["molad-marker", "gap-chart"];

export function LearnPanel() {
  const { t } = useTranslation();
  useUi((s) => s.lang); // re-render on a language change: the lesson's own text follows it
  const play = useLesson();
  // Its height, so a beat that hands over the scale ladder (Lesson 10) can put it below the panel.
  const box = useHeightVar<HTMLElement>("--learn-h");
  const l = play.id ? findLesson(play.id) : undefined;

  if (!l) {
    return (
      <aside ref={box} className="calc learn" data-testid="learn" aria-label={t("mode.learn")}>
        <h2>{t("learn.title")}</h2>
        {(["lesson", "journey"] as const).map((kind) => (
          <section key={kind} aria-label={kind === "journey" ? t("learn.journeys") : t("learn.title")}>
            {kind === "journey" && <h3>{t("learn.journeys")}</h3>}
            <ol className="lesson-list">
              {LESSON_LIST.filter((x) => (x.lesson.kind === "journey") === (kind === "journey")).map((x) => (
                <li key={x.lesson.id}>
                  <button type="button" data-testid={`lesson-open-${x.lesson.id}`} onClick={() => startLesson(x.lesson.id)}>
                    <span className="lesson-number">
                      {kind === "journey" ? t("learn.journeyNumber", { n: x.lesson.number }) : x.lesson.number === 0 ? t("learn.prologue") : t("learn.number", { n: x.lesson.number })}
                    </span>{" "}
                    <span className="lesson-title">{lessonText(x, x.lesson.titleKey)}</span>{" "}
                    <span className="muted">{t("learn.minutes", { n: x.lesson.minutes })}</span>
                  </button>
                </li>
              ))}
            </ol>
          </section>
        ))}
      </aside>
    );
  }

  const text = (k: string) => lessonText(l, k);
  const step = l.lesson.steps[play.index]!;
  const n = l.lesson.steps.length;
  const following = LESSON_LIST[LESSON_LIST.findIndex((x) => x.lesson.id === l.lesson.id) + 1];
  const waiting = play.phase === "waiting";
  const a = step.act;
  const panels = play.overlays.filter((o): o is (typeof PANEL_OVERLAYS)[number] => (PANEL_OVERLAYS as readonly string[]).includes(o));

  return (
    <aside ref={box} className="calc learn" data-testid="learn" aria-label={text(l.lesson.titleKey)} data-step={step.id} data-phase={play.phase}>
      <header className="learn-head">
        <h2 data-testid="lesson-title">{text(l.lesson.titleKey)}</h2>
        <p className="muted" data-testid="lesson-progress">
          {t("learn.step", { i: play.index + 1, n })}
        </p>
        <button type="button" className="learn-exit" data-testid="lesson-exit" onClick={closeLesson}>
          {t("learn.exit")}
        </button>
      </header>

      {play.phase === "done" ? (
        <section data-testid="lesson-done">
          <p>{t("learn.done")}</p>
          <div className="learn-buttons">
            {following && (
              <button type="button" data-testid="lesson-following" onClick={() => startLesson(following.lesson.id)}>
                {t("learn.following", { title: lessonText(following, following.lesson.titleKey) })}
              </button>
            )}
            {(JOURNEY_OFFERS[l.lesson.id] ?? []).map((j) => {
              const journey = findLesson(j);
              return (
                <button
                  key={j}
                  type="button"
                  data-testid={`lesson-offer-${j}`}
                  onClick={() => {
                    if (journey) return startLesson(j);
                    // "A calendar anywhere": the Earth's months and years, in Explore.
                    closeLesson();
                    useUi.getState().setMode("explore");
                    useInstruments.getState().set({ calendar: "Earth" });
                  }}
                >
                  {journey ? t("learn.offer", { title: lessonText(journey, journey.lesson.titleKey) }) : t("learn.offerCalendar")}
                </button>
              );
            })}
            <button type="button" data-testid="lesson-list" onClick={closeLesson}>
              {t("learn.all")}
            </button>
            <button type="button" data-testid="lesson-back" onClick={() => dispatch({ type: "back" })}>
              {t("learn.back")}
            </button>
          </div>
        </section>
      ) : (
        <section>
          <p className="say" data-testid="lesson-say" aria-live="polite">
            {text(step.say)}
          </p>
          {step.sources && (
            <p className="src">
              {/* The reference is isolated left to right, so "2:2–4" is not reordered in Hebrew (Phase 4). */}
              {step.sources.map((s) => t("learn.source", { work: t(`learn.work.${s.work}`), ref: `\u2066${s.ref}\u2069` })).join(" · ")}
            </p>
          )}

          {a?.kind === "choose" && (
            <div className="learn-buttons" role="group" aria-label={t("learn.guess")}>
              {a.options.map((o) => (
                <button
                  key={o.id}
                  type="button"
                  data-testid={`lesson-choice-${o.id}`}
                  aria-pressed={play.choice === o.id}
                  disabled={!waiting || play.choice !== null}
                  onClick={() => choose(o.id)}
                >
                  {text(o.label)}
                </button>
              ))}
            </div>
          )}
          {a?.kind === "choose" && play.met && a.reveal && (
            <p className="reveal" data-testid="lesson-reveal">
              {text(a.reveal)}
            </p>
          )}
          {a?.kind === "choose" && play.met && step.afterChoice && (
            <p className="reveal" data-testid="lesson-after-choice">
              {text(step.afterChoice.say)}
            </p>
          )}
          {a?.kind === "press" && (
            <div className="learn-buttons">
              <button type="button" data-testid="lesson-press" disabled={!waiting || play.met} onClick={press}>
                {text(a.button)}
              </button>
              {a.count > 1 && <span className="muted">{t("learn.presses", { i: Math.min(play.presses, a.count), n: a.count })}</span>}
            </div>
          )}
          {(a?.kind === "tap" || a?.kind === "stop") && (
            <>
              {play.hint && (
                <p className="hint" data-testid="lesson-hint">
                  {text(a.hint)}
                </p>
              )}
              <div className="learn-buttons">
                <button type="button" data-testid="lesson-alt" disabled={!waiting} onClick={doItForMe}>
                  {text(a.alt)}
                </button>
              </div>
            </>
          )}

          {panels.map((id) => {
            const P = PANELS[id];
            return <P key={id} />;
          })}
          {/* U5: the small worlds' panels, inside the lesson panel. */}
          {play.overlays.includes("belt-panel") && <LessonBeltPanel />}
          {play.overlays.includes("comet-panel") && <CometPanel embedded />}
          {/* ARCHITECTURE 3: wherever a molad is shown on the real sky, say how calendar time is read (PHASE3-AUDIT S6). */}
          {play.overlays.some((o) => MOLAD_ON_SKY.includes(o)) && (
            <p className="muted" data-testid="molad-convention">
              {t("learn.moladConvention")}
            </p>
          )}

          <nav className="learn-buttons learn-nav" aria-label={t("learn.nav")}>
            <button type="button" data-testid="lesson-back" disabled={play.index === 0} onClick={() => dispatch({ type: "back" })}>
              {t("learn.back")}
            </button>
            <button
              type="button"
              data-testid="lesson-next"
              className="primary"
              disabled={!waiting || (step.next === "goal" && !play.met)}
              onClick={next}
            >
              {play.index + 1 === n ? t("learn.finish") : t("learn.next")}
            </button>
          </nav>
        </section>
      )}
    </aside>
  );
}
