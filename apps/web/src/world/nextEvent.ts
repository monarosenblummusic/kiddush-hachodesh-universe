/**
 * The Next event buttons (U6 step 2): run the clock to the next sunset in Jerusalem, new Moon, molad, season or
 * Rosh Hashanah, and stop there. They write through the clock gate like any panel control, so the Calculator's
 * lock refuses them (ARCHITECTURE 3.1).
 */
import { JD_MAX, writeClock, type Writer } from "./clock.ts";
import { nextEvent, type EventKind, type PlayEvent } from "./playCalendar.ts";
import { world } from "./world.ts";

/** Move the clock to the next event of a kind and stop play. Null, and nothing changes, if refused or past the data. */
export function goToNext(kind: EventKind, by: Writer = "panel"): PlayEvent | null {
  const e = nextEvent(kind, world.clock.jd);
  if (!e || e.jd > JD_MAX) return null;
  return writeClock({ jd: e.jd, playing: false }, by) ? e : null;
}
