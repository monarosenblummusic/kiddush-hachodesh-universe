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

---

# Re-audit at `2b8fb32`

Auditor: Fable. Date: 16 December 2026, 17:00 UTC. Head: `2b8fb32` (the fix pass, `git diff e900733 2b8fb32`, 12 files).
The re-audit changed no code, test, string or data file. Probes: `/tmp/probe6/q.test.ts` and `r.test.ts`.

**What I could not do.** The other full Playwright run was still going (`/tmp/e2efull.log` had no EXIT line, at test
393), so I ran no e2e spec and saw no screen. The two new browser tests are read, not run. The camera is measured from
`cameraOffset` in Node, as before.

## Verdict: GO on green CI, on a new head. Both blockers are fixed. Two things must be in that head.

B1 and B2 are fixed and measured. The new head is needed because `2b8fb32` cannot get a GitHub run: the pull request
conflicts with `main` (N1). The same commit should correct one new sentence that the panel's own numbers contradict (N2).

## Local results at `2b8fb32`

| Check | Result |
|---|---|
| `npx vitest run` | 150 files, 2,614 tests, all passed |
| `pnpm typecheck` | exit 0 |
| `pnpm lint` | exit 0 |
| `node tools/guard.js` | 186 test files on `60a6e1a`, 194 here; none deleted or loosened; frozen paths unchanged |
| `python3 journeys_numbers.py` | 202 numbers, identical to the JSON |
| Playwright | not run (see above) |
| GitHub CI on `2b8fb32` | no run exists. The only check is "Vercel Preview Comments" (success). See N1 |

## The findings

| Finding | Status | Measured |
|---|---|---|
| **B1** pole sign | **Fixed** | `earthPole(jd)` is 0.0000° from the axis Jerusalem turns about (from `observerPosition`) in 2999 BCE, 30, 1000, 2027 and 3000 CE. Scene 1 from `abovePole(ref)`: Jerusalem's line against the Sun's at noon 0.006°, against the star line after one turn 0.006°, at the next noon 0.006°, at six dates from 2999 BCE to 3000 CE (0.005° to 0.006°). Journey 9's fixed view (longitude 90°, 66.56°): 0.15° from the pole of 2027, the lines 0.15° apart at noon and at the turn; the old view gave 30.5°. Axis against the Sun in 2027: 66.56° in June, 113.44° in December, 90.00° at the March equinox |
| **B2** years 0–99 | **Fixed** | All four seasons of every year from −3000 to 3000 (24,004 searches): none failed, all in order, all inside their proleptic Gregorian year. Outside 0–99 they agree with `A.Seasons` to 0.009 s. `jdOfCivilStart` equals `Date.UTC` exactly outside 0–99 and `setUTCFullYear` inside. Year 30: 22 March, 24 June, 25 September, 23 December (Julian dates, as the clock shows them); perihelion 2 December. "Next season" and scene 3's perihelion event against a list built one by one, 7,500 start moments in five spans (2999–2900 BCE, 0–110, 1180–1320, 1570–1600, 2900–2998): no mismatch. The Years counter keeps one offset through each span. 15 Nisan 3790 falls 14.6 days after the equinox of 30 CE. Cost 0.04 ms a search (`A.Seasons` 0.06 ms for four) |
| **S1** pole of date | **Fixed** | Pole at longitude 117.7° in 30 CE and 160.4° in 2999 BCE, latitude 66.54° and 66.29°; June solstice 66.33° and 66.13° from the Sun (the obliquity of date) |
| **S2** scene 3's answer | **Fixed** | "In our time … the date moves slowly over the centuries": true (about a day in 58 years). Tone in order, both languages |
| **S3a** | **Partly: see N2** | "Nineteen of Rav Ada's years are exactly 235 months": exact, 179,876,755 chalakim each. "About 2 hours longer": 2.11 h in 2027, 1.99 to 2.14 h across the clock's range. "Within a day of empty": false in 53 of 343 cycles |
| **S3b** "drops by a month's days" | Fixed (remark R10) | |
| **S3c** negative jar | Fixed (remark R11) | `play.cycle.jarOver` in both languages |
| **S3d** 15 Nisan from noon | **Fixed** | 5777: 22.06 days |
| **S4** Stop at each event | **Fixed**, by reading | With no scene the watcher takes sunset, new Moon and the four seasons. The box is disabled when the scene has no kinds, which covers scene 4 as well as scene 5 (STATUS names scene 5 only). The Next buttons write the moment with play off, so the watcher does not interfere with them; the panel and its watcher run in Explore only, so a Journey's clock is not stopped |
| **S5a** direction and early-year tests | **Fixed** | `playScenes.audit.test.ts`, 11 tests, pass. They would have failed at `e900733` |
| **S5b** picture test | **Open** | None added; STATUS does not say so. Carry to the next pass |
| **S5c** `cal-play` | Fixed, not run | `e2e/play.spec.ts:79`; the test ids exist (`Hud.tsx:144`, `CalendarPanel.tsx:128`) |
| **S6** green run | **Open: N1** | |
| R1–R9 | Open, as STATUS says | R4 now also applies with no scene: a jump of up to 400 days replays each sunset in one frame |

**The Gregorian 1 January start.** The clock shows Julian dates before 1582; `equinox(year)` and `perihelion(year)` take
a proleptic Gregorian year. It matters nowhere I could find. The March equinox never crosses a year's start in either
calendar, so the Years counter and scene 4 are right. "Next season" searches the years before and after. Before about
2600 BCE the December solstice of Gregorian year Y falls in January of Julian year Y + 1, so `seasonMarks(Y)` holds a
solstice the clock dates to the next year; the mark's place on the orbit is the same.

## New

- **N1 (holds the merge). The pull request conflicts with `main`, so no CI run exists or can start on `2b8fb32`.**
  `main` moved to `5efa791` at 16:14 UTC (PR 19, the Rambam section R2). GitHub reports PR 21 as `dirty`;
  `git merge-tree` shows conflicts in `apps/web/src/App.tsx` and `docs/STATUS.md`. In `App.tsx` `main` wraps the
  universe's panels in `{!rambam && …}`; `<PlayPanel />` belongs inside that block, after `<CalendarPanel />`.
  Merge `main`, run the unit tests, guard and the Play specs on the result, and let guard, check, e2e and
  e2e-pictures finish green on that head. The merged head is what the GO applies to.
- **N2 (should fix, in the same commit). Scene 4's new answer says "the jar ends the cycle within a day of empty; what
  remains comes from the postponements of Rosh Hashanah".** `ui/locales/en.json:1482`, `he.json:1482`.
  Nineteen calendar years are 6,939, 6,940, 6,941 or 6,942 days against 6,939.69, so the jar ends at +0.69 (160 of
  the first 343 cycles), −0.31 (130), −1.31 (51) or −2.31 (2). The cycle before this one, 5758–5776, ends at −1.31:
  the panel prints "the years have run 1.3 days over" under a sentence saying within a day. Others near our time:
  5511, 5663, 5910, 6005. The cause is also half wrong: +0.69 and −0.31 come from counting whole days (the molad's
  hour); the postponements make the −1.31 and −2.31. Suggested: "so the jar ends the cycle within about two days of
  empty; what remains comes from counting whole days and from the postponements of Rosh Hashanah." The unit test
  already says two days (`playScenes.test.ts:111`). Changed Hebrew goes in the review list.
- **N3 (remark; older than the fix, missed in the first audit). `perihelion(year)` drops a perihelion in 38 years
  between 1784 and 1898.** `packages/ephemeris/src/index.ts:196-200`. In those years the Earth is nearest the Sun
  twice in one Gregorian year (about 1 January and 30 December); the function returns the first and no call returns
  the second (1784, 1792, 1800, 1803, 1806, … 1898). Scene 3 started in such a year passes the December perihelion
  without the event, and the guess is answered a year late. Fix with `perihelionAfter(jd)` for the event.
- **R10.** "The jar drops by a month's days": row to row it drops about 19 (23.5 to 3.7 in 5779), since the leap year
  also puts its own 11 days in. "A month's days come out of the jar" would match the rows.
- **R11.** A jar between −0.05 and 0 reads "none; the years have run 0.0 days over" (5784, year 8 of this cycle).
- **R12.** `playScenes.ts:79`: scene 3's comment still says the axis leans toward 270°. It leans toward 90°.
- **R13.** In scenes 4 and 5 the disabled box stays ticked. Hebrew for the owner: "השנים עברו ב־{{n}} ימים" reads
  short; perhaps "השנים עודפות ב־{{n}} ימים".
