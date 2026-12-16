import { useEffect, useRef } from "react";

/**
 * Keep a CSS variable on the root equal to an element's height, so panels can sit between
 * the top bar and the bottom bar however many rows each wraps to (PHASE3-AUDIT R1, N2).
 */
/** `active`: measured again when it changes (for an element that is not always rendered). */
export function useHeightVar<T extends HTMLElement>(name: string, active = true) {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const root = document.documentElement.style;
    const set = () => root.setProperty(name, `${el.getBoundingClientRect().height}px`);
    set();
    const ro = new ResizeObserver(set);
    ro.observe(el);
    return () => { ro.disconnect(); root.removeProperty(name); };
  }, [name, active]);
  return ref;
}
