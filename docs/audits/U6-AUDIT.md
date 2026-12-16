# U6 audit: Play the calendar, Next event, Journey 9 (PR 21)

Auditor: Fable. Date: 16 December 2026. Head audited: `e900733` on `claude/project-thread-q9gezk`, against `origin/main` `60a6e1a`.
The audit changed no code, test, string or data file. Probe scripts are in `/tmp/probe6` (not in the repository).

**What I could not do.** The other full Playwright run had not finished when I ended (`/tmp/e2efull.log` had no EXIT line),
so I ran no e2e spec and saw no screen. Everything below about the picture is measured from the app's own functions in
Node (`observerPosition`, `bodyPosition`, `cameraOffset`, the scene table), not from a screenshot. Phone layout is read
from the code and the stylesheet only.

## Verdict: NO-GO as it stands. Two blockers.

The event searches and the counters are sound. Over six start dates from 2999 BCE to 3000 CE no event was found twice
and none ran backwards; the counters agree with counting one by one; Rosh Hashanah 5788 comes out at the sunset of
Friday 1 October 2027 (15:24 UT); the molad sits beside the real new Moon and is never merged with it. The independent
script gives 202 numbers, identical to the JSON. Nothing frozen was touched and no test was loosened.

What holds the merge is one sign and one library call. The Earth's north pole is drawn on the wrong side of the
ecliptic pole, so scene 1 is not seen from above the pole and scene 3 shows the tilt reversed. And for the years 0 to 99
the season search lands in the twentieth century.

## Blockers

**B1. The Earth's north pole has the wrong sign. Scene 1 is seen from 47° off the pole, and scene 3 draws the axis tilted away from the Sun in June.**

- `apps/web/src/world/playScenes.ts:268-271`: `EARTH_POLE = (0, −sin ε, cos ε)`, "toward ecliptic longitude 270°".
  The north celestial pole is at ecliptic longitude 90°: `(0, +sin ε, cos ε)`. The same sign is in scene 1's view
  (`playScenes.ts:51`, `az: -Math.PI / 2`) and in Journey 9's `ABOVE_POLE` (`content/journeys/j9-day-month-year/lesson.ts:15`).
- Measured in the app's own EARTH frame. The axis Jerusalem turns about on 1 January 2027 (from `observerPosition`
  at three moments) is `(0.003, +0.398, 0.917)`. `EARTH_POLE` and scene 1's camera direction are both 46.88° from it
  (twice the obliquity).
- Scene 1 and Journey 9 beat 2, as built, projected on the screen:

  | Moment | Green line (Jerusalem) against | As built | From the true pole |
  |---|---|---|---|
  | Noon in Jerusalem, the scene's start | yellow (the Sun) | 30.5° apart | 0.01° |
  | One turn against the stars | white (the star line) | 30.5° apart | 0.01° |
  | The next noon | yellow | 32.4° apart | 0.01° |

  So the panel says "Jerusalem is under the Sun: noon" and "Jerusalem is back on the star line" while the green line
  is a twelfth of a turn from either. The intro's "Seen from above the Earth's north pole" is false; the eye is over
  about 43° north.
- Scene 3 and Journey 9 beat 5 (`render/layers/OverlayLayer.ts:331-335`): at the June solstice of 2027 the drawn north
  end of the axis is 113.4° from the Sun; it should be 66.6°. The picture shows the north tilted away from the Sun in
  June, beside the words "the seasons come from the tilt".
- No test looks at this: `playScenes.test.ts` checks the times of the events, not the directions.
- To fix: `y: +Math.sin(e)`, `az: +Math.PI / 2` in both places, and the comments. Add two tests: at `sceneStart(1)` the
  projections of Jerusalem's direction and the Sun's on the plane across the camera's direction agree within 0.1°; at
  the June solstice the pole is 66.56° from the Sun. See S1 for the better form of the fix.

**B2. For the years 0 to 99 every season and perihelion comes from 1900 to 1999.**

- `packages/ephemeris/src/index.ts:186-200`: `A.Seasons(year)` and `Date.UTC(year, 0, 1)` both read a year from 0 to
  99 as 1900 + year (JavaScript's rule). The functions are older than U6; U6 is the first to call them with the
  clock's own year (`world/playCalendar.ts:31-39` and `:103-106`, `world/playScenes.ts:124-131`, `:238-241`, `:276`).
- Seen in Node, clock on 1 February of the year:

  | Clock year | "Next: Equinox or solstice" goes to | Scene 3's marks and perihelion |
  |---|---|---|
  | −1 | 23 March −1 (right) | year −1 (right) |
  | 30 | 21 March 1929 | 1930 |
  | 66 | 20 March 1965 | 1966 |
  | 100 (January) | 21 March 1999 | year 100 (right) |

  The clock jumps 1,900 years under the tag "Real data". The Years counter turns on 1 January instead of at the March
  equinox. Scene 4 for the cycle of 3820–3838 reads "15 Nisan 3830 falls 693,937 days before the March equinox".
- These are the last years of the Second Temple, when the month was fixed by sighting: dates a learner of this
  subject will set.
- To fix: in `equinox`, search the Sun's longitude from a JD built by `jdFromCivil` (`A.SearchSunLongitude`), and build
  `jdOfCivilStart` the same way; `packages/ephemeris` is not frozen. Add a test at year 30 and year 66 for each of the
  five kinds, the Years counter and `pesachAfterEquinox`.

## Should fix

- **S1. The axis is J2000's, whatever the clock's date.** After B1's sign is right, the constant pole is still off by
  the precession: about 11° in 30 CE and 26° in 2999 BCE (the clock's range). Scene 1's lines would then miss each
  other at noon by several degrees, and scene 3's axis would point wrong. Take the pole of date from the ephemeris
  (the Earth's turn already has it) for the view, the axis and the Journey.
- **S2. Scene 3's answer is fixed text; the picture follows the clock.** `locales/en.json:1469` and `he.json`: "The
  Earth is nearest the Sun in early January, in the northern winter." By the ephemeris the perihelion was three days
  before the December solstice in 1000 CE, on it in 1246, and in early November (Julian) in 2999 BCE, seventy days
  before the solstice: the northern autumn. The orange dot shows that; the sentence denies it. Say "in our time", or
  build the sentence from the clock's year. The unit test pins 2028 only.
- **S3. Scene 4's words against its own numbers** (`ui/PlayPanel.tsx:461-595`, `en.json:1431-1481`).
  (a) "After 19 years the two meet within about 2 hours." The panel's solar year is Rav Ada's (its foot says so), and
  235 molad months are 19 of his years exactly (I get 2 × 10⁻¹¹ h). The 2 hours are against the real year (2.11 h).
  Name the year meant. Beside this sentence the jar ends the cycle at −0.3, +0.7 or −0.3 days (cycles of 5700, 5814,
  5795), because calendar years are whole days; say so in one line.
  (b) "a thirteenth month is added and the jar empties": after the leap years of the cycle of 5777–5795 the jar holds
  3.7, 7.5, 0.0, 1.7, 5.5, 9.2 and −0.3 days. It drops by a month; it does not empty.
  (c) The jar's line prints a negative level ("In the jar: -2.0 days", year 8 of the cycle of 5682–5700).
  (d) `playScenes.ts:240` measures 15 Nisan from the end of its civil day (`jdn + 0.5`), so the count can read a day
  high: 15 Nisan 5777 is 11 April 2017 and the equinox 20 March 10:29 UT, 22 days by the dates and 21.2 to the evening
  the day begins; the panel shows 23. Measure from the day's noon or from the sunset that begins it.
- **S4. "Stop at each event" is shown, ticked, and does nothing in three states.** `PlayPanel.tsx:154-157`: the watcher
  runs only for a scene with events. With no scene (how the panel opens), in scene 4 and in scene 5 the box stays
  ticked and nothing stops; the line under the counters never names an event, although the panel says "press Play
  and watch the counters". U6-A9 covers scene 5 only. With no scene, watch the three counted events (sunset, new Moon,
  March equinox) so the line and the stop work; where there is nothing to stop at, disable the box.
- **S5. The tests did not catch B1 or B2, and three planned ones are missing.**
  (a) No test of a direction or a view (B1), none for a year before 1582 in the panel's code (B2).
  (b) The plan's step 4 lists a picture test; there is none for U6 (as U5-S9). One picture of scene 1 at noon would
  have shown B1.
  (c) `e2e/play.spec.ts:71` is titled "opens from the Earth's Months and years here" and presses the switches-row
  button; `cal-play` (`ui/CalendarPanel.tsx:125-137`) is pressed by no test.
- **S6. No green GitHub run confirmed on `e900733`.** The API lists one check run on the head, "Vercel Preview
  Comments". The local full e2e was still running when I finished. The gate needs guard, check, e2e and e2e-pictures
  green on the final head.

## Remarks

- **R1.** `playScenes.ts:106`: 86,164.0905 s is the sidereal day (to the equinox). Against the stars the turn is
  86,164.0989 s. The "turn" event drifts 0.008 s a turn from the drawn line; nothing shows. Correct the comment.
- **R2.** `lapsSince` reads −1 for every planet the moment the clock is behind the scene's start; the three counters
  read 0 until an event is passed going back.
- **R3.** The switches-row button closes the panel and keeps the scene, its lines' moment and the guess; opening again
  resets the counters' origin but not the lines. The × clears everything. Make the two agree.
- **R4.** A jump forward of up to 400 days is replayed event by event: in scene 1 a 399-day jump made 1,197 events in
  110 ms in Node, in one frame, and marks the guess answered. Re-seed past a few days' jump.
- **R5.** Scene 4 resets `answered` when its button is pressed again while the rows stay; its rate of a year a second
  moves the sky with nothing in the scene to watch. With the clock running backwards the speed list sets a forward rate.
- **R6.** `journeys_numbers.py`: J9-planets takes 87.969 and 60182 as literals copied from `ORBITAL_PERIOD_DAYS`, and
  J9-year uses the same Meeus formula as `tropicalYear`. The panel's own numbers (the jar, 15 Nisan, the laps) are in
  unit tests but not in the script.
- **R7. Hebrew, for the owner:** in scene 2 "מולד" means the real new Moon ("במולד שבו התמונה התחילה", "האם הוא שוב
  במולד?") and the Rambam's molad ("בקצב השווה של המולד") in the same paragraph. Elsewhere the panel says "מולד אמיתי".
- **R8.** Cost per render is small: the three counters 0.8 ms, the eight laps 0.9 ms (Node).
- **R9. Phone, from the code only:** the panel opens with controls, counters and the line (`PlayPanel.tsx:146-150`);
  the scene buttons are behind "Scenes and details", and the open panel may take 42% of the height
  (`styles.css`), which reaches the middle of the view where the Earth or the Sun is drawn. Not seen on a screen.

## The flags

- **U6-A3 (Rosh Hashanah at the sunset that begins 1 Tishrei): correct.** 5788: Friday 1 October 2027, 15:24 UT.
- **U6-A4 (the molad beside the real new Moon): correct.** 7 January 2027: new Moon 20:25 UT, molad 21:34 UT, tagged
  apart. BaHaRaD plus whole months, Jerusalem mean time through `packages/time`, unchanged.
- **U6-A5, A11 (what the counters count): correct.** 800 sunsets and 27 new Moons counted one by one agree with the
  event numbers at four dates from 2999 BCE to 3000 CE.
- **U6-A6 (scene 4 a panel): agreed.** Its tag is right; its foot says the equinox is real. See S3.
- **U6-A7 (Journey 9 in the list): in order.** Four lines, each widened to nine Journeys or made to find Journey 8 by
  place; guard passes.
- **U6-A8 (where the button sits): acceptable.** Test the second entry (S5c).
- **U6-A9 (scene 5 has no stops): acceptable for scene 5**, but the box should not stay live there (S4).
- **U6-A10 (29.8 days): correct.** I get 29.81 for the month from 7 January 2027, and 13 new Moons in 2027.

## What holds

- **Frozen paths and the guard.** No file under `packages/` changed. `node tools/guard.js`: 186 test files on main,
  193 here, no test deleted or loosened, frozen paths unchanged. `packages/` imports nothing from three, react or the DOM.
- **Tests.** The U6 unit tests, all of `modes/learn` and the guard tests: 977 passed in 24 files. Typecheck and lint clean.
- **The independent script.** `python3 journeys_numbers.py`: 202 numbers, identical to the JSON.
- **Events.** Sixty events in a row of each kind from six start dates: none repeated, none earlier than the last.
  A sunset is found once on either side of its own moment.
- **Scene 1's times.** Noon in Jerusalem on 1 January 2027 is JD 2461406.904482, the Journey's constant; the turn
  comes 0.99727 days later and the next noon 1.00033.
- **Scene 2.** From the new Moon of 7 January 2027 the Moon is back at its star after 27.26 days and new after 29.81.
- **Scene 4's arithmetic.** Leap years 3, 6, 8, 11, 14, 17, 19 from `packages/calendar`; year lengths 353 to 385.
- **Scene 5.** The Earth makes 99 laps in 36,500 days, Mercury 414, Neptune none; whole laps turn over at the right moment.
- **Honesty tags.** Real events are tagged Real data, the molad and Rosh Hashanah "The Rambam's calculation", the
  molad's dot a Model through the HUD, enlarged planets an Illustration through the HUD's own rule.
- **The Calculator's lock.** Next is refused through the clock gate; the panel and its button are not drawn there.
- **Strings.** Every new key is in both languages. No exclamation mark, no praise, nothing given feelings.
