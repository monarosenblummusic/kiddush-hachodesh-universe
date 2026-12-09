/**
 * The Thread's end on the screen (JOURNEYS 3.3): a small gold ring on home when it is in view, a gold arrow on
 * the edge when it is not. The render loop places it (render/labels.ts); pressing it opens the Thread's menu.
 */
import { useTranslation } from "react-i18next";
import { registerThreadMarker } from "../render/labels.ts";
import { threadShown } from "../world/thread.ts";
import { useTap } from "../state/stores.ts";

export function ThreadEnd() {
  const { t } = useTranslation();
  const open = () => {
    const tap = useTap.getState();
    if (tap.tap?.target.kind === "thread") return tap.close();
    const m = threadShown.marker;
    tap.open({ target: { kind: "thread" }, distanceM: threadShown.distanceM, x: m?.x ?? 0, y: m?.y ?? 0 });
  };
  return <button type="button" className="thread-end" data-testid="thread-end" ref={registerThreadMarker} hidden aria-label={t("thread.open")} onClick={open} />;
}
