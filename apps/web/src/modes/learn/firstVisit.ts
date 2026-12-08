/** STORYBOARDS 2: the Prologue "plays once on first visit and is skippable" (PHASE3-AUDIT S3). */

export const PROLOGUE_ID = "00-prologue";
export const SEEN_KEY = "khu.prologueSeen";

/** The lesson a visit should open by itself: the Prologue on a bare first visit, else none. */
export function firstVisitLesson(v: { pathname: string; search: string; hash: string; seen: boolean }): string | null {
  if (v.seen || v.pathname !== "/" || v.search !== "" || v.hash !== "") return null;
  return PROLOGUE_ID;
}

export function prologueSeen(): boolean {
  try {
    return window.localStorage.getItem(SEEN_KEY) === "1";
  } catch {
    return false;
  }
}

export function markPrologueSeen(): void {
  try {
    window.localStorage.setItem(SEEN_KEY, "1");
  } catch {
    // Private browsing: it may play again next time, which is harmless.
  }
}
