# STATUS

Last updated: 18 December 2026 (visual upgrade: phase V3b at the gate; Rambam section: phase R5 merged)


**Final-check follow-ups (17 December 2026).** F1: three type errors (calLogic.ts `indexOf(month)`, two casts in r5recheck.test.ts) fixed; `pnpm typecheck` exits 0. F2: the example cards read "From his example (6:7)" ("מדוגמתו (ו, ז)"), so a stepped month is not credited to 6:7 itself. F3: the year ring's title reads "The tekufot from Nisan of the year Y", matching its Tishrei and Tevet cards (Y+1). Three Hebrew strings changed, listed in HEBREW-REVIEW-R5.md. Unit 2,891 pass; calendar e2e 56 pass.
## Rambam section, phase R5 (the fixed calendar and the tekufot, chapters 6–10)

Built on `claude/project-thread-umx8jk` from `main` at `e434336` (R4 merged). Owner's go: "Continue to r5", 17 December 2026, 16:03 UTC.

**Unit B, the fixed calendar (chapters 6–8), and Unit C, the tekufot (chapters 9–10)** are active. Unit B has eight beats (b1–b8, 6:1 to 8:10), Unit C six (c1–c6, 9:1 to 10:7); every halacha of chapters 6–10 is shown once, in order, with the Hebrew and a fresh English rendering (`renderings.cal.en.json`, 48 renderings). One guess per unit: b7, Rosh Hashanah of year 3 (molad 3-22-876, molad zaken then ADU: Thursday); c3, the weekday of Shmuel's tekufah of Nisan 4930 (Thursday).
- Every figure is from `packages/calendar` through the check runner (`calChecks.ts`, spread into the section's checks): `calendar.fixedVector` computes each SPEC-RAMBAM 8 vector from its inputs, and the beats hold the expected values. **The R5 gate holds**: every I, A, M, S and R vector plan section 6 names (I1–I9; A1–A5, A7, A9, A11; M1–M5; S1–S6; R1, R2) is a beat check, and `unitBC.test.ts` holds each check's expected value against the spec's table and `rambam-vectors.json`. Other checks: the named spans (`duration`), the cycle's leap years and months, the gates and weekdays of Rosh Hashanah over years 1–6000, the year kinds by weekday (8:10), the gaps by year length (8:7–8), the fixed month lengths (8:5–6), the tekufah hours (9:4), the 28-year return, his weekday and day-of-month rules for 4930, Rav Ada's 9 h 642 p in the first year of a cycle, and the gap between the two tekufot.
- Drawings (`CalendarDiagrams.tsx`, `calLogic.ts`): the week ring (the molad at its weekday, hour and part; the previous molad and a month's step; step by month or year, play); the wheel of nineteen years (leap years shaded, a tap on a year moves to it); the gates panel; and the year ring of the tekufot (Shmuel's four tekufot with Nisan at the top, Rav Ada's beside them, the gap between, the new months, and the true Sun's tekufah of 10:7 as a layer). Every part opens a card with its halacha, source chip and tag; labels are kept apart (e2e). Everything drawn is placed at the calendar's exact figure, so both units carry only "The Rambam's calculation".
- The gates panel is reused: its list is moved out of lesson 8's Rosh Hashanah machine into `overlays/GatesList.tsx`, which the machine now renders with the same markup, strings and behaviour.
- Tests first (commit `e129354`): `unitBC.test.ts` and `e2e/rambam-calendar.spec.ts` (desktop and phone, English and Hebrew, by taps), and the guard test for `REPLACED_R5`.
- Hebrew: 121 new strings, none changed, in `docs/HEBREW-REVIEW-R5.md`. Reading points in `docs/HALACHIC-REVIEW-R5.md`.
- Bundle: main `index-*.js` 2,372.84 kB against 2,365.41 kB on `main` (+7.43 kB; gzip +2.80 kB): the new checks the check runner carries, `calLogic.ts` and the gates list. The section's lazy chunk `RambamMode-*.js` 460.2 kB against 389.2 kB (+71.0 kB: chapters 6–10's renderings, strings and the rings).

**Flags for the owner (R5):**
1. **`REPLACED_R5` awaits the owner's approval in so many words**: the list of built units grows from `["d", "e", "f"]` to `["b", "c", "d", "e", "f"]` (`units.test.ts`). One line only; the `rambam.spec.ts` line that holds Unit G as coming stays true. No test deleted or loosened (`pnpm guard` clean).
2. 9:5: the printed "ליל ז'" for the tekufah of Tevet 4930; the arithmetic gives ליל ו' (HALACHIC-REVIEW-R5 point 1).
3. 10:2: the sign lacks ז' for the seven hours (point 2). The English rendering now writes 91-[7]-519-31 and says the transcription's sign leaves the seven out.
4. 9:6–8: his day-of-month rule. Counting from Adar II only in cycle years 3, 8, 11 and 19 (where the tekufah falls in Adar II) and from Nisan otherwise, every year in 4800–5100 lands on the right day with at most three days added, as 9:8 says. The earlier note that four days were needed came from counting from Adar II in every leap year. The owner rules on the reading (HALACHIC-REVIEW-R5 point 4).
5. The rings' year is not kept in the link (the link keeps unit, day and beat); each beat sets its own year when it opens.
6. M1–M4 and A7, A9, A11 are years of this century: checks only, not in the words or the default drawings (plan 5.4).
7. 10:7: the true Sun's tekufah is marked only in the years 4884–4978 (cycles 258–262, about 4930), the app's reading of "בזמנים אלו" (his own time). The owner rules on the range (HALACHIC-REVIEW-R5 point 6; R5 re-check N4).

**R5 audit and fixes** (`docs/audits/R5-AUDIT.md`, Claude Opus 5.5 standing in for Fable: NO-GO on two blockers, GO once they are fixed and CI is green). Tests first in their own commit (`r5audit.test.ts`, 20 tests, 14 failing before the fixes; `e2e/rambam-calendar-audit.spec.ts`, 20 runs on desktop and phone, 18 failing before), then the fixes.

| Item | Fix | Test |
|---|---|---|
| B1 b3 "on Sunday in the afternoon" | b3 now says "on Sunday, five hours into the day", and that his own sign counts the hours from the morning while the calendar counts from the evening | `r5audit.test.ts` B1/S8: the weekday and part of day of each named moment held against the calendar |
| B2 true Sun's tekufah in every year | Drawn only in cycles 258–262 (years 4884–4978, around his example 4930); outside them the layer draws nothing and a line says he gives it for his own time only (10:7) | unit: `TRUE_TEKUFAH_YEARS`, `tekufahView`, `calItems`; e2e: present in 4930, absent in 5787 with the line |
| S1 9:6–8 reading | `calendar.tekufahDayRule` counts from Adar II only when the tekufah falls in it (cycle years 3, 8, 11, 19); HALACHIC point 4 and flag 4 rewritten for the owner | sweep 4800–5100: agrees every year, adds 0–3 days, all four counts occur |
| S2 guess c3 card reveals the answer | Cards are hidden-aware: Shmuel's and Rav Ada's values show "?" during the guess | e2e S2, both languages |
| S3 calendar cards say "This evening" | Calendar cards use `rambam.cal.cardValue` and name their figure ("Molad of Nisan, year 4930: …") | unit and e2e S3/S4 |
| S4 cards showing another part's figure | Each quarter tick and label opens its own quarter's figure; "Previous molad" opens the previous molad | unit and e2e S3/S4 |
| S5 "the printed text" of 9:5 | "The transcription" in both languages | unit S5 |
| S6 10:2 sign corrected silently | "91-[7]-519-31", with a note that the transcription's sign leaves the seven out | unit S6 |
| S7 labels leave the drawing | Both rings use `useLabelsApart` with their own box | e2e sweep: 12 months in four years, and ten years with every layer on, both languages and screens |
| S8 beat words no test read | Checks for b3, b4, b7, c2, the c3 reveal, c5's seven days, and b8's alternation; b8 now states Adar I 30 and Adar II 29 in a leap year (8:5), which the alternation sweep showed | `r5audit.test.ts` |
| S9 b3's ring not his example | b3 draws his example, 1-17-107 to 3-5-900, until the ring is moved | unit and e2e S9 |
| Remarks (7:7 reason in b7, `moladStep` outline, tGap two forms) | Not done in this pass | — |

Checks after the fixes: lint 0, typecheck 0 (corrected 17 Dec: it was 1 at 8f1bb96, fixed in the final-check follow-up), 2,876 unit tests in 170 files, guard clean (219 test files on `main`, 223 here), build; e2e `rambam*`, `app`, `lesson*`: 270 passed, 12 skipped (the same phone skips as before), none failed.

**R5 re-check and follow-ups** (`docs/audits/R5-AUDIT.md`, "Re-check": NO-GO on N1, N2). Tests first in their own commit (`r5recheck.test.ts`, 15 tests, all failing before; `e2e/rambam-calendar-recheck.spec.ts`), then the fixes.

| Item | Fix | Test |
|---|---|---|
| N1 the gates panel showed the ring's month's molad as Tishrei's | `CalView.tishrei` (the year's molad of Tishrei); the panel reads it, whatever month or example the ring shows | unit: b3 2-5-204, 5787 7-2-1063, b6, every month of 18 years; e2e N1 |
| N2 b3's card named his example "Molad of Iyar, year 1" | `CalView.example`; `calName` names it "His example (6:7), molad of Iyar" and the molad before it, with no year | unit and e2e N2, both languages |
| N3 "Next month steps it the same way" was not true | Next and Previous month (and Play) step his example itself by 1-12-793 (`stepExample`): 3-5-900 → 4-18-613 | unit (30 steps) and e2e N3 |
| N4 the years of 10:7 not put to the owner | HALACHIC-REVIEW-R5 point 6 and R5 flag 7 | unit N4 |
| Remarks | The true Sun's card closes when the year leaves 4884–4978; `calItems` takes the year as a required argument (the two calls in `unitBC.test.ts`, new in this PR, pass `TRUE_TEKUFAH_YEARS.from`) | e2e |
| Sweep (new) | `calName` (cards.ts) says what each figure is the figure of; a sweep holds the figure to the name for every molad, previous molad and tekufah card. It found one more mislabel: tekufah cards took the year from the date of the tekufah, so a tekufah of Tishrei falling in Elul was named by the year before (4,129 of 79,976 cards over years 1–9997). They now name the year the calendar computes the quarter for (`TekHand.years`). The previous molad's card now names its month and year | `r5recheck.test.ts` sweep |

Checks after the re-check fixes: lint 0, typecheck 0, 2,891 unit tests in 171 files, guard clean (219 test files on `main`, 225 here), build 0 (`index-*.js` 2,373.46 kB, `RambamMode-*.js` 464.63 kB). e2e `rambam*`, `app`, `lesson*` on desktop and phone: 284 passed, 12 skipped (the same phone skips), none failed.


Hebrew: 8 new strings and 3 changed, appended to `docs/HEBREW-REVIEW-R5.md`.

## Rambam section, phase R4 (will the Moon be seen, chapter 17)

Built on `claude/project-thread-umx8jk` from `main` at `ec5e329` (R3 and the 14:5 correction merged). Owner's go: 17 December 2026, 03:17 UTC.

**Unit F: the sighting (chapter 17).** Unit F is active and opens on day 29, the Rambam's example (the night that begins Friday, 2 Iyar 4938). Eight beats, f1–f8 (17:1 to 17:24), each with fresh English (`renderings.vis.en.json`, 24 renderings), the Hebrew, values and checks run by the check runner (`calendar.visibilityExample`, `longitudeParallax`, `latitudeParallax`, `printedParallax`, `circuitFraction`, `fourthFraction`, `quickRule`, `arcRule`, `limit`), and quotes held against the halachot. f5 works his example line by line from `packages/calendar`: 11°27′ → 10°27′ → 11°28′ → 13°46′ → arc of vision 11°11′. f6 is the predict-first beat (will it be seen on 2 Iyar 4938?) and also works B10, 1 Adar 5781 (arc 10°03′, first longitude 10°41′, not seen). f2 shows the printed and the corrected readings side by side: 17:5 Sartan 43′ → 52′, 17:8 Deli 24′ → 27′.
- Diagram 4 (`VisibilityDiagram.tsx`): the western horizon at Jerusalem as a sketch (the Sun under the horizon, the Sun's road, the first to fourth longitudes as ticks, the true and the seen Moon, the arc of vision), and the limits chart (first longitude across, arc of vision up; the quick-rule bounds, the 9° and 14° lines, the shaded region "seen", and tonight's point). Every part opens a card with its source chip and tag. Layers: steps, region, labels. Labels are kept apart and inside the drawing. Dragging the Moon along the road chooses the evening, among those a few days either side that the Rambam computes, whose first longitude is nearest; every figure is then the calendar's. Scrubbing to an evening he does not carry through chapter 17 says so and draws nothing of his.
- The chart is drawn from `verdictAt`, which a unit test holds equal to the calendar's verdict and stage on every evening of a sweep of 400,000 days (all six outcomes occur), and the shaded region is held equal to `verdictAt` on a grid.
- Links both ways with the Calculator: a second link under the Calculator's steps, "The sighting step by step in the Rambam section", opens Unit F at f5 on the Calculator's evening (11°11′ for 2 Iyar 4938); the section's "compare" opens the Calculator at the same evening. The Calculator's own tests and its locked sky are unchanged.
- Tests first (commit `ce49997`): `unitF.test.ts` (34 tests) and `e2e/rambam-visibility.spec.ts` (15 tests × desktop and phone, English and Hebrew, by taps), and a guard test for `REPLACED_R4`.
- R3 re-check N1 and N2 fixed (`useLabelsApart` in `MoonDiagram.tsx`): labels are now held inside the drawing and the screen before they are moved apart, and the mazalot's names count as obstacles. Two e2e tests: the equation's label on the 13 evenings N1 named, on both screens; with the Almagest layer on, "Ptolemy's Moon" clear of every label and name on days 30, 58 and 59, both languages.
- Hebrew: 113 new strings and 1 changed, in `docs/HEBREW-REVIEW-R4.md`. Reading points in `docs/HALACHIC-REVIEW-R4.md`.
- Bundle: main `index-*.js` 2,355.48 kB against 2,352.60 kB on `main` (+2.88 kB; gzip +1.03 kB), the new checks the check runner needs. The section's own lazy chunk `RambamMode-*.js` 382.5 kB against 321.1 kB (+61.4 kB: chapter 17's text, renderings, strings and Diagram 4).

**Flags for the owner (R4):**
1. **`REPLACED_R4` awaits the owner's approval in so many words**: the list of built units grows from `["d", "e"]` to `["d", "e", "f"]` (`units.test.ts`) and "not yet built" moves from Unit F to Unit G (`rambam.spec.ts`), exactly as `REPLACED_R3_MOON` did for Unit E. Nothing else is replaced; no test deleted or loosened (`pnpm guard` clean).
2. 17:5 and 17:8: the transcription's 43′ and 24′ are shown beside the corrected 52′ and 27′ that SPEC-RAMBAM uses. A check in a printed edition, like the one for 14:5, would settle them.
3. 17:15 reads "אפשר שיראה" for an arc of nine degrees or less; the rest of the chapter requires "cannot be seen", and the calculation counts it so. Beat f6 says this.
4. 17:3 "מ"ט" is read as "from 9" (מ־ט׳), not 49.
5. Decision D6 (the fourth longitude's share by the Moon's mazal, not "the third longitude's mazal") is stated in beat f4.
6. The horizon sketch's slope of the road and depth of the Sun are the app's choice; the drawing is tagged Illustration, the figures and the limits chart Rambam.
7. `rambam.player.done` is shortened to "End of the unit." / "סוף היחידה.": it promised the sighting for a later phase.
8. The Calculator has a second link, to Unit F at its worked beat; the first link (Unit D) is unchanged, because an R2 test pins it.
9. Unit F has no "enlarged" view: the horizon is already a sketch, and the chart is at the Rambam's own degrees.

### R4 audit and fixes (17 December 2026)

The audit (`docs/audits/R4-AUDIT.md`, commit `e98c436`) found NO-GO on two blockers. Tests first, in commit `ec5e51b` (`r4audit.test.ts`, `e2e/rambam-visibility-audit.spec.ts`, and two lines of `unitF.test.ts` made stricter); 12 of the 48 unit tests in the two files failed before the fixes. Then the fixes.

| Item | What was done |
|---|---|
| B1 | Beat f6 now says the arc of 1 Adar 5781 is "above 10° but not above 11°", so by the second limit (17:18) the first longitude must be 12° or more. A new check `calendar.limitBand` holds the band (k = 1) and that it is not met. |
| B2 | The line "Second latitude" takes the change of sight from `LATITUDE_PARALLAX` (`latitudeStep` in `logic.ts`) and writes directions: "0°10′ north − 0°12′ = 0°02′ south". A unit test sweeps all 400,000 days (the figure is the table's, the sign follows 17:7, 900+ evenings cross from north to south); e2e reads the line on days 324, 1209 and 29, and in Hebrew. |
| S1 | Beat f7 quotes 17:22's "between ten and fourteen" and "more than ten" as the transcription's words and names the limit that applies: above 11°, not above 12°, so 11° or more (17:19). `l3` is gone from f7; `limitBand` holds k = 2 and met. |
| S2 | The card for the change of sight in longitude shows "1°00′ → 10°27′". |
| S3 | "Seen from the Earth it stands lower" is dropped from beat f2 and the card, in both languages. |
| S4 | The horizon card's "Sizes and limits" and the tag's reason say the third and fourth longitudes and the arc of vision are numbers, marked along the road only to compare their lengths. |
| S5 | The horizon sketch is redrawn: the scale is the largest that fits the evening (up to 20 units a degree), labels stand in a column in the marks' order with a leader to each mark, nothing lies over a mark or past the edge, marks on one spot are drawn at staggered lengths, the Sun lies under the marks, and the latitude lines stop short of the Moons' centres for taps. With the labels off, a tap reaches every part on ten evenings (e2e). `useLabelsApart` keeps labels inside the drawing vertically and takes fixed obstacles. |
| S6 | The share of the land's latitude is drawn (an orange dashed segment from the fourth longitude to the arc) and opens its card. |
| S7 | One e2e test opens all 14 cards of Diagram 4 from the drawing, with labels on and off; `unitF.test.ts` sweeps every day instead of every 13th (stricter); arithmetic lines are read on several evenings; checks hold the comparisons beats f6 and f7 state. |
| S8 | The chart's axes run −5° to 40° (first longitude) and −10° to 35° (arc), holding 96% of computed evenings (unit test > 95%). A line under the chart names whose quick-rule bounds it draws (Gedi to Te'omim, or Sartan to Keshet). |
| Remarks | Done: beat f4 lists the sixth pair (Te'omim or Gedi, a sixth); day 1209's line reads "in Sartan the third longitude is left as it is"; 17:2, 17:15 and 17:22 are in `HALACHIC-REVIEW-R4.md` as print checks (points 10–14). Not done: a bracket in the 17:2 rendering (waits for the owner's print check), larger layer checkboxes on the phone, and a picture test of Diagram 4 (the plan does not ask for one). |

Hebrew: 8 strings changed and 3 new, listed at the end of `docs/HEBREW-REVIEW-R4.md`.
Checks: lint, typecheck, `pnpm test` (162 files, 2,788 tests), `pnpm guard` (no test deleted or loosened; frozen paths unchanged) and the build pass. E2e: `rambam*.spec.ts` and `app.spec.ts`, desktop and phone, 159 passed and 1 skipped (the existing wheel test on the phone).
Bundle: main `index-*.js` 2,356.06 kB (was 2,355.48 kB at R4); `RambamMode-*.js` 388.2 kB (was 382.5 kB).

### Re-check follow-ups (17 December 2026)

The independent re-check (`docs/audits/R4-AUDIT.md`, addendum) gave GO on green CI with six notes, all taken:
- N1: the B1 row above now says 12° (17:18).
- N2: on day 59 the arc falls at the second longitude, and the second latitude's line lay along its mark. When a latitude line on the Moon's side lies along the arc's mark, the mark now reaches past that line and its Moon. Day 59 is added to the sketch tests.
- N3: the horizon card and the tag's reason also say the share of the land's latitude is placed by the app (two changed Hebrew strings, end of `HEBREW-REVIEW-R4.md`).
- N4: the Moon has a drag area at least 24 px across, drawn under every other part, so it takes only taps that reach nothing else. A new test drags from its edge.
- N5: negative numbers on the chart's axes use the minus sign "−".
- N6: the latitude check in `r4audit.test.ts` states the one signed rule; the assertion is unchanged.

## Rambam section, phase R3 (the Moon, chapters 14–16)

Built on `claude/project-thread-umx8jk` from `main` at `5efa791` (R2 merged 16:14 UTC).

**Owner, 16 December 2026, 19:26 UTC:** the Hebrew and halachic reviews are approved (`HEBREW-REVIEW-R2.md`, `HALACHIC-REVIEW-R0.md`, `HALACHIC-REVIEW-R2.md`), including the open wording points, which stay as written. Earlier the same day: the diagram opens at true proportions (15:16 UTC); the Sun's eccentricity is taken from the Rambam's own table 13:4, not from al-Battani (15:25 UTC, card).

**Step 1, the Sun's eccentricity from table 13:4.** `sunEccentricityFromTable()` (TypeScript) and `sun_eccentricity_from_table()` (reference) search every size from 2;00 to 2;10 by seconds of a part and return the one whose worst difference from table 13:4 is least: 2;04,54 (worst 0.50′, at 60° and 20°; al-Battani's 2;04,45 gave 0.54′). `SUN_ECC` is that value, and the reference asserts it. `rambam-model-vectors.json` was regenerated by the reference (`--check` passes); it is the model's file, not the frozen `rambam-vectors.json`, whose values are untouched. SPEC-RAMBAM-MODEL 2.2, 3, 8, 9 and 10.1 updated, 13.1 closed for the Sun, so **R0-4 is closed**. No app text names al-Battani now (a test holds it). Seven pinned figures that followed from the old size are replaced by the same claims at the new size, listed as `REPLACED_R3` in `tools/guard-lib.js` (no tolerance changed, nothing dropped): fit 0.54 → 0.50, greatest equation 1°59′09″ → 1°59′18″, the constant and the card's 2;04,45 → 2;04,54, the enlarged true Sun at N = 29 43.79° → 43.80°, the chip's "al-Battani" → "table of 13:4". Four changed Hebrew strings in `docs/HEBREW-REVIEW-R3.md`.

**Step 2, Unit E: the Moon (chapters 14–16).** Unit E is active and opens on day 29, the Rambam's example (the night that begins Friday, 2 Iyar 4938). Eight beats, e1–e8 (14:1 to 16:19), each with fresh English, the Hebrew, values and checks run by the check runner (`calendar.moonRow`, `moonEpoch`, `seasonalAdj`, `courseAdd`, `moonEquation`, `moonEquationGreatest`, `latitudeOf`, `moonExample`), and quotes held against the halachot. e5 is the predict-first beat (where the equation is greatest: near 100°). e6 shows his example line by line from `packages/calendar`: true Moon 48°35′39″ (Shor 18°36′), head 177°30′23″ (Betulah 27°30′), latitude 3°53′ south. 34 renderings in `renderings.moon.en.json`, for review in `docs/HALACHIC-REVIEW-R3.md`.
- Diagram 2, the Moon's spheres (`MoonDiagram.tsx`): the large and small circles at the sizes found from table 15:6 (5;15 at 58;36), mean Sun, mean Moon, elongation and double elongation arcs, correct course, equation and true Moon. 17 cards. Optional layer "full construction" (Almagest, not in the Rambam's text), off by default. On an evening his rules do not cover (the Moon behind the Sun, or the double elongation past 62°) the lines say "not computed" and the diagram shows the full construction only.
- Diagram 3, the inclined circle (`InclinedDiagram.tsx`): head, tail, the Moon's circle and the latitude at true proportions (enlarged: tilt ×3).
- 3D spheres view (`spheres/Spheres3D.tsx`), lazy: 24.8 kB chunk, loaded only on the "3D" button. Buttons turn and zoom it.
- Tests first (commit `36ae9ff`): `unitE.test.ts`, `e2e/rambam-moon.spec.ts` (10 tests, desktop and phone, English and Hebrew, by taps). Two pinned lines replaced, listed as `REPLACED_R3_MOON` in `tools/guard-lib.js` (Unit E is no longer disabled; unit F is).
- Hebrew: 137 new strings and 1 changed, in `docs/HEBREW-REVIEW-R3.md`. No new credits (the Almagest is named only; Wikisource is already credited).

**Flags for the owner (R3 step 2):**
1. The drag moves the Moon round the Earth (the mean Moon, so the day changes), not round its small circle: seen from the Earth the Moon's direction hardly changes as it goes round the small circle, so that drag would show almost nothing.
2. Diagram 3 is drawn as a ring round the Earth rather than a straight band, so that the head and tail sit at their places in the mazalot.
3. The 3D scene lives in `modes/rambam/spheres/` because a test forbids three in the section's own files; ARCHITECTURE 6.4 allows "its own small scene for the spheres view", and a new test holds that only that file imports it and only by dynamic import.
4. Main bundle +7 kB (2,301.9 kB against 2,294.9 kB at `da42eb8`): the new checks and logic, which the check runner needs in the main bundle.
5. Transcription points (14:5, 15:6, 15:8, 15:9, 16:14) are listed in `HALACHIC-REVIEW-R3.md` §2; the calendar was not changed.
6. Not done: the commentary layer (R0-3, no passages transcribed for chapters 14–16). On a phone in Hebrew some diagram labels sit close together near the Earth.
7. **`REPLACED_R3_MOON` awaits the owner's approval in so many words** (R3 audit S7): the list of built units grows from `["d"]` to `["d", "e"]` and "not yet built" moves from Unit E to Unit F, like U4-A6, U5-A7 and U6-A7. It is left as it is.

### R3 audit and fixes (16 December 2026)

Audit `docs/audits/R3-AUDIT.md` (commit `8021bd2`). Tests first in their own commit (`r3audit.test.ts`, 14 unit tests; `e2e/rambam-moon-audit.spec.ts`, 13 tests × desktop and phone), then the fixes. The owner has not yet answered the audit's questions; each is built on the recommended reading and is easy to change.

| Item | What was done |
|---|---|
| B1 | Outside the Rambam's evenings the equation's label is "Equation by Ptolemy's construction" ("מנת המסלול לפי הבנייה של תלמי") and its label and arc open a new Model card, `fullEquation`, whose chip names the Almagest, book V, "Not in the Rambam's text". His `moonEquation` card is used only on evenings he computes. The tag list then reads `moonFiguresOutside`, not "drawn at exactly those figures". The e2e test holds the audit's rule on days 14, 35, 100 and 29, in both languages: no label carrying a number opens a card tagged as his unless that card shows the same number. Owner's question 1 (recommended reading). |
| S1 | Outside the window the Moon's chip reads "Ptolemy, the Almagest, book V. Not in the Rambam's text; he gives no rule for this evening (15:2)" (`moonBody.whoOutside`). |
| S2 | With the full construction layer on, on his evenings, the Almagest's own Moon is drawn with its line, labelled "Ptolemy's Moon, gap to his" and its distance from his true Moon (3′42″ on 2 Iyar 4938), with a Model card `fullMoon`. |
| S3 | The small circle's card and beat e1 say his table of 15:6 fixes only the proportion, and the drawing's 5;15 at 58;36 is fitted to that table. Neither names the Almagest; only the optional layer does. `HALACHIC-REVIEW-R3.md` point 7 says the same. Owner's question 2 (recommended reading). |
| S4 | Labels are moved apart after layout (`useLabelsApart` in `MoonDiagram.tsx`): each, in order, goes straight up or down to the nearest place clear of the labels already placed and of the Moon's grip. The note for an evening outside the window stands below the drawing. The tag list opens below both tags; a second tap and Escape close it. An e2e sweep of 17 evenings in both languages on both screens holds: every label reachable at its centre, no two overlapping by more than 20%, none over the Moon, the note over no mazal's name. |
| S5 | A picture test of the Moon's diagram (the Moon's dot, the Earth, the background, and the Moon on its small circle, days 29 and 14), and Hebrew runs of the cards, the Almagest layer, enlarged and the evening outside the window. |
| S6 | Unit tests hold every typed figure: 10;19, 49;41 and 5;15 against `CONSTANTS`; "within 3′" and "within 1′" against the fits and `TOLERANCES`; 5°08′ at 100° against `MOON_EQ`; 3′11″ a day against the calendar's row and 16:2's Hebrew; 5° to 62° against 15:2's Hebrew; "about a third of an hour" against 14:6's Hebrew (English and Hebrew). |
| S7 | Three more pinned values changed with the size 2;04,54, in table rows the guard does not read: `["model.sunEquationFit", 1, 20]` → `60` in `modelChecks.test.ts`, and in `fits.test.ts` `at: 20` → `60` and `measured: 0.54` → `0.50`. With the seven of `REPLACED_R3` that makes ten. A comment now stands at each of the two test titles that are no longer true ("R2 builds only Unit D", "2;04,45"). `REPLACED_R3_MOON` is flag 7 above. |
| S8 | The 3D view has a key: Earth, Sun, Moon, the head, the Sun's circle, the Moon's inclined circle and the circle of the mazalot, each with its colour, in both languages. The colours come from one list (`spheresKey.ts`) that the scene also draws with. |
| Remarks | Beat d3 says "by its worst entry no other size comes closer" and that sizes a few seconds either side fit almost as well, in both languages. The comment in `units.ts` now says the night that begins Friday. The duplicated block of the Moon's styles inside the phone rule of `rambam.css` was removed. Not done: the shared end-of-unit line, "הלוח" for both the calendar and his table, straight quotes in Hebrew beat titles, the beat bar's transparency. |
| Owner | Questions 3 (`REPLACED_R3_MOON`) and 5 (the drag round the Earth, the ring) are left as they are. New and changed Hebrew: 18 new and 3 changed strings, `HEBREW-REVIEW-R3.md`; new reading points 12–14 in `HALACHIC-REVIEW-R3.md`. |

Checks: `pnpm lint`, `pnpm typecheck` (exit 0), `pnpm test`, `pnpm -s guard` pass. Main bundle 2,344.98 kB against 2,344.95 kB before the fixes (+0.03 kB). e2e: `rambam.spec.ts` and `rambam-moon.spec.ts` 52 passed, `rambam-moon-audit.spec.ts` 26 passed.
## U6 audit and fixes (16 December 2026)

Fable's audit of PR 21 at `e900733` (`docs/audits/U6-AUDIT.md`): NO-GO, two blockers. Fixed on this branch, tests first:

| Finding | Fix | Test |
|---|---|---|
| B1 the Earth's pole had the wrong sign (scene 1's view, Journey 9 beat 2, scene 3's axis) | `packages/ephemeris` `earthPole(jd)`: the pole of date (precession and nutation) in the J2000 ecliptic. Scene 1 looks down it (`abovePole`, at the scene's date); the axis is drawn along it; Journey 9's view turned to longitude 90° | `playScenes.audit.test.ts`: the pole at longitude 90°, 66.56° up; Jerusalem's and the Sun's lines within 0.1° at noon from the view; 66.56°/113.44° from the Sun at the solstices |
| B2 seasons and perihelion of the years 0–99 read as 1900–1999 (`Date.UTC`) | `equinox` searches the Sun's longitude from `jdOfCivilStart(year)`, built from the year's number; `perihelion` uses it too | years 30, 66, 99; the next season after 1 Feb 30 CE is March 30 CE; 2027 unchanged |
| S1 axis was J2000's at any date | Done with B1 (pole of date) | precession about 26° by 2999 BCE |
| S2 scene 3's answer fixed to our time | "In our time … the date moves slowly over the centuries" | — |
| S3 scene 4: words against numbers | (a) the answer names Rav Ada's year (235 months exactly, the jar ends within a day of empty from the postponements) and the real year (about 2 hours); (b) "the jar drops by a month's days"; (c) a negative jar reads "none; the years have run n days over" (`play.cycle.jarOver`); (d) 15 Nisan measured from noon of its day | 5777 reads 22 days |
| S4 "Stop at each event" inert with no scene | With no scene the panel watches sunset, new Moon and the seasons; the box is disabled where a scene has nothing to stop at (scene 5) | `e2e/play.spec.ts` |
| S5 test gaps | direction tests (above); `cal-play` pressed by a test; the switches-row test retitled | `e2e/play.spec.ts` |
| S6 no green run on `e900733` | The fix head goes through CI before the merge card | — |

Hebrew: 2 changed and 1 new string at the end of `docs/HEBREW-REVIEW-U6.md`. Remarks R1–R9 stay open in the audit file.

Fable's re-audit at `2b8fb32`: GO on green CI, on a head with `main` merged in (N1: `main` had moved to Rambam R2; conflicts in `App.tsx`, where `<PlayPanel />` now sits inside the non-Rambam block, and in this file). N2 fixed: scene 4's answer now says the jar ends the cycle within about two days of empty, from counting whole days and from the postponements, and that a leap year runs about 19 days over (R10). R11 (a jar of −0.04 read "0.0 days over") and R12 (a comment said 270°) fixed. GitHub's run on `937c53b` failed two phone tests that pass on desktop: `ground.spec` (dusk: the ground band read bright) and `thread.spec` (Take me home: the tap on the Thread's end opened Play instead). Cause: on a phone the switches row wraps, and the "Play the calendar" button sat over the ground band and over the Thread's end. Fix: on a phone (640 px or less) the button is in the HUD, under "Months and years here", instead of the switches row (U6-A8 placement, phone only); both specs pass on the phone locally. Open: S5b (no picture test for U6), N3 (`perihelion(year)` misses the second perihelion in 38 years between 1784 and 1898, older than U6), R1–R9, R13.

## U6 at the gate (Play the calendar, Journey 9)

Built on `claude/project-thread-q9gezk` from `main` 60a6e1a by the plan below. For Fable's audit; merges after GO and one finished green GitHub run on the final head.

| Step | What was built | Tests |
|---|---|---|
| 1 Events and counters | `world/playCalendar.ts`: the next sunset in Jerusalem, new Moon, molad (BaHaRaD plus whole months, Jerusalem mean time), equinox or solstice, and Rosh Hashanah (the sunset in Jerusalem that begins 1 Tishrei). The counters are event numbers (sunsets, new Moons, March equinoxes up to a moment), so a count over any span takes a few ephemeris calls. astronomy-engine finds an event to about a second, so each search starts 17 s after the last event (`SAME_EVENT_DAYS`) | `playCalendar.test.ts`: each kind, the counters over 2027 (365 sunsets, 13 new Moons, 1 March equinox), against counting one by one over 40 spans, a century in one call, no event found twice |
| 2 Next event | A "Next" choice and button in the clock's first row; a press runs the clock there and stops; the line under the clock names the event and its tag. Through the clock gate, so refused under the Calculator's lock | `nextEvent.test.ts` (1,000 refused presses leave the pinned jd bit-identical), `e2e/nextEvent.spec.ts` |
| 3 The Play panel, scenes 1–3 | "Play the calendar" in the switches row of Explore and at the foot of the Earth's "Months and years here"; Play/Pause, five speeds, "Stop at each event", the three counters, five scenes, the line saying what just happened, and each scene's guess, answered when its event comes. Scene 1: above the Earth's north pole from a noon in Jerusalem; Jerusalem's line (green), the Sun's, and the star line (white). Scene 2: above the Earth and the Moon from a new Moon; the star line, the Sun's line, the molad's dot, and twelve real months beside the molad's month. Scene 3: above the inner planets, the Earth's axis drawn long, this year's tekufot and perihelion on the orbit. On a phone the panel opens small (controls, counters, the line) | `playScenes.test.ts`, `e2e/play.spec.ts` |
| 4 Scenes 4 and 5 | Scene 4: the nineteen years of the cycle that holds the clock's Hebrew year, a row each (months, days, shortfall against Rav Ada's year), the jar, and 15 Nisan against the March equinox with and without the added months; all from `packages/calendar`, tagged "The Rambam's calculation". Scene 5: the whole Solar System, each planet's laps counted from real places | `playScenes.test.ts`, `e2e/play.spec.ts` |
| 5 Journey 9 "Day, month, year" | Eight beats: the hilltop at sunset (guess), the day, the month, the molad, the year, the cycle, the planets, home. Every number in `journeys-numbers.json`, computed again by `journeys_numbers.py journey_9` (new `--only` switch merges one Journey's numbers) | `playJourney.test.ts`, `e2e/playJourney.spec.ts` |
| 6 Gate | `docs/HEBREW-REVIEW-U6.md`: 112 new strings (99 interface, 13 Journey 9), none changed | — |

**Owner's decision.** U6-A7 (16 December, "Yes, update them, listed"): Journey 9 joins the Journey list. Four pinned lines change (journeys, starJourneys, galaxyJourneys, smallWorldJourneys tests), recorded as `REPLACED_U6_JOURNEYS` in `tools/guard-lib.js`; the U3, U4 and U5 guard tests undo U6's lines first.

**Flags for the auditor and the owner**

- U6-A8: the plan put the Play button in the top bar and in the Earth's tap menu. It sits in the switches row (the top bar already wraps to three rows on a phone) and at the foot of the Earth's "Months and years here" panel (a new tap-menu item would change pinned menu lines in `menu.test.ts`). Recommend keeping this.
- U6-A9: scene 5 has no stops (a stop at each season halted the clock before Mercury's first lap). Its laps are the events.
- U6-A10: the month in Journey 9 beat 3 (from the new Moon of 7 January 2027) is 29.8 days, not 29.5; the beat says 29.8 and gives the mean, 29.53. 2027 has 13 new Moons.
- U6-A11: the counters count real events only; the molad and Rosh Hashanah are named on the line, tagged "The Rambam's calculation", never counted.
- Fixed on the way: `journeys_numbers.py` journey_9 first compared astronomy-engine's apsis kind to 0, which never matches in Python, and looped; the full script now runs in about a minute and gives 202 numbers, identical to the JSON.
- Not done from U5's audits: N3–N6 and R2, R3, R4, R5, R7, R11 remain open for a later pass.

## U6 build plan (Play the calendar, Journey 9)

U5 merged to `main` on 16 December 2026 (PR 17, `60a6e1a`, owner's "Merge it" at 15:17 UTC). U6 is built on `claude/project-thread-q9gezk` restarted from that merge, by `docs/U5-PLAN.md` section 5 (owner: "Go as recommended", U6-A1 a free panel plus Journey 9, U6-A2 its own pull request).

| Step | What | Tests |
|---|---|---|
| 1 Events and counters | `world/playCalendar.ts`, pure: next sunset in Jerusalem, next new Moon, next molad (the Rambam's calculation, from `packages/calendar`), next equinox or solstice, next Rosh Hashanah (the sunset that begins 1 Tishrei in Jerusalem); counters of sunsets, new Moons and March equinoxes passed since a start, counted from real events, forward and back | unit: each event against astronomy-engine and the calendar's vectors; counters over a year (365 or 366 sunsets, 12 or 13 new Moons) |
| 2 Next event in the clock | The five Next event buttons run the clock to the event and stop; refused under the Calculator's lock (joins the lock's property test) | unit (gate), e2e |
| 3 The Play panel and scenes 1 to 3 | A "Play the calendar" button in Explore's top bar and in the Earth's tap menu; the panel: Play/Pause, the clock rates, three counters, five scene buttons, one plain line under the view saying what just happened, "Stop at each event"; scene 1 a day (above the pole, the Sun line and a star line from Jerusalem's flag, an hour a second), scene 2 a month (above the Earth and Moon, the Sun line and the star line, a day a second, a strip of real month lengths beside the molad's 29 d 12 h 793 p), scene 3 a solar year (above the inner planets, the tilted axis, the four seasons marked, a week a second). Each scene opens with one guess | unit (scene views and lines), e2e (each scene, Hebrew) |
| 4 Scene 4 and scene 5 | Scene 4: nineteen rows, one per year of the cycle, each a ribbon of its months and its shortfall against the solar year; the jar of Lesson 7 fills and empties in years 3, 6, 8, 11, 14, 17, 19; a line for the date of 15 Nisan against the spring equinox with and without the added months (from `packages/calendar`, tagged "The Rambam's calculation"). Scene 5: the whole Solar System from above, enlarged (tagged), each planet with its lap counter | unit, e2e, picture test |
| 5 Journey 9 "Day, month, year" | Seven beats through the five scenes, from the hilltop and back; every number in `journeys-numbers.json` by `journeys_numbers.py journey_9` | `journeyWords`, lesson tests, e2e |
| 6 Gate | Hebrew list `docs/HEBREW-REVIEW-U6.md`, full e2e, STATUS at the gate, pull request, Fable's audit | — |

**Flags (built as recommended unless the owner says otherwise)**

- U6-A3: "Next Rosh Hashanah" stops at the sunset in Jerusalem that begins 1 Tishrei (the Hebrew day begins at evening), not at midnight.
- U6-A4: "Next molad" stops at the molad as the Rambam reckons it, in Jerusalem mean time, with the meridian note of ARCHITECTURE 3, beside the real new Moon, never merged with it.
- U6-A5: the counters count from the moment Play is pressed (a Reset button sets them to zero); "a day" is counted at each sunset in Jerusalem, "a month" at each real new Moon, "a year" at each March equinox.
- U6-A6: scene 4 is a panel beside the sky (the nineteen rows and the jar), not a 3D scene: the point is arithmetic, and the 3D ribbon of Lesson 10 already shows the months round the orbit.

## Rambam section, phase R2 (mode `rambam`, Unit D: the Sun)

Built on `claude/project-thread-umx8jk` from `main` at `e8e0086` (R0 and R1 merged). Tests in their own commit first, then the code. The first slice users see.

| What | Where | Tests |
|---|---|---|
| Mode `rambam`: `?mode=rambam` with its own fields `ru` (unit), `rn` (day N), `rs` (beat), ARCHITECTURE 6.5 rows and rule 6. A "Rambam" top-bar entry. The code is loaded lazily (its own 239 KB JS and 6 KB CSS chunk). While open, the universe canvas is set to `frameloop="never"` and hidden, and none of the universe's panels, labels, HUD or modern data are drawn. The mode never reads or moves the app clock | `apps/web/src/modes/rambam/`, `url.ts`, `App.tsx`, `TopBar.tsx`, `main.tsx` | `url.rambam.test.ts` (new); every version 1 and version 2 url test unchanged |
| Section home: the header line (the Rambam's astronomy, not today's) with a link to the Calculator; units A–G, only D active, the rest marked "coming"; the section's own day clock, N = whole days from 3 Nisan 4938, entered by Hebrew date, default 14 Tammuz 4938 (N = 100) | `RambamMode.tsx`, `logic.ts`, `nav.ts` | `logic.test.ts` |
| Diagram 1, the Sun's sphere: SVG drawn from `sunModel`, labels as DOM buttons (right to left safe), true proportions / enlarged (×6, the tag turns Illustration) | `SunDiagram.tsx` | e2e |
| Unit D, 11:1–13:11, as eight beats. Each shows the Hebrew from `content/sources` marked "not yet proofread", a fresh English rendering (English interface only; 30 halachot), the quantity on the diagram, and the arithmetic line from `packages/calendar`. Every number in the narration is computed by a `calendar.*` or `model.*` check run in CI. The worked example shows the calendar's true Sun 104°59′25″ for 14 Tammuz 4938 (mean 105°37′25″, govah 86°45′23″, course 18°52′02″ → 19°, equation −0°38′): it matches the Rambam, no stop needed | `units.ts`, `checks.ts`, `values.ts`, `locales/renderings.en.json` | `units.test.ts`, `locales.test.ts` |
| Hands-on: play the day number (an evening, a month or a year per second) or scrub it; drag the mean Sun to choose another evening; tap any part or label for a card (Hebrew name, explanation, halacha, source chip, "Read 13:4"); layers on and off; step through beats or see all; one predict-first beat (13:1–8: where the Sun moves fastest), no praise, no score | `RambamMode.tsx`, `cards.ts` | e2e |
| Honesty: "The Rambam's calculation" ◆ for calendar figures, beside the drawn tag (Model ▲, or Illustration ✎ when enlarged); weakest drawn item wins; tapping lists what set it. Chips name the halacha, and for the Sun's size al-Battani. No commentary is named (none transcribed, R0-3) | `logic.ts` `sunItems`/`sectionTag` | `logic.test.ts`, e2e |
| Calculator: under the verdict, "This evening in the Rambam's own frame" opens Unit D at that evening's N. A pure addition; the Calculator's tests and its lock are untouched | `CalculatorPanel.tsx` | e2e |
| Credits: the Wikisource Hebrew text, CC BY-SA 4.0, via the Sefaria export, in a new `texts` list of the manifest | `public/data/manifest.json`, `ui/credits.ts` | `credits.rambam.test.ts` |
| Reviews for the owner | `docs/HEBREW-REVIEW-R2.md` (173 new Hebrew strings, 0 changed), `docs/HALACHIC-REVIEW-R2.md` (the header, the beat-to-halacha table, 6 points of reading, the 30 English renderings) | |

**Checks, 16 December 2026:** lint 0, typecheck 0, 2,447 unit tests in 143 files (2,394 at R1), guard (174 test files on `main`, 180 here; no test deleted or loosened; frozen paths unchanged), build. `e2e/rambam.spec.ts`: 24 of 24 (12 tests on desktop and phone: Unit D by taps alone in both languages, 14 Tammuz's true Sun, the tag and its change when enlarged, drag, scrub, play, cards, layers, a refused date, the universe not drawn, the Calculator link both ways, opening from a link, no page error). Full e2e suite, once: 495 passed, 1 failed (51.6 min). The one failure is `ladderFar.spec.ts` "held at the top … the frames keep coming" on desktop, a frame-time test (far climb median 50 ms against a bound of 34.3 ms). It fails the same way on `main` at `e8e0086` in this container (1 of 2 runs there; 2 of 2 on this branch), so it is the machine's speed, not R2; R2 does not change the Explore view's drawing. Flagged as R2-8. Screenshots: `/mnt/project-files/rambam/sun-diagram-14-tammuz-4938-desktop-en.png`, `…-phone-he.png`.

**Flags.**
- **R2-1. Two tags.** "Weakest wins" is applied to what is drawn (Model or Illustration). The calendar's figures carry their own tag, "The Rambam's calculation", shown beside it, since the Rambam's figures are not a weaker or stronger kind of the same thing. With the circles and mazalot layers off, only the Rambam tag shows. Owner to confirm.
- **R2-2. Default scale.** The diagram opens in true proportions (Model). The Sun's offset is then small (about 3.5% of the radius) but visible. Owner's call whether it should open enlarged.
- **R2-3. Links.** `ru`, `rn`, `rs` are read in `mode=rambam` without `v=2` (ARCHITECTURE 6.5 rule 6, added here). Owner to confirm the amendment.
- **R2-4. Manifest.** The credits now read a new optional `texts` list from the manifest for written sources.
- **R2-5. 13:9.** The transcription prints 28″ for the mean Sun; 12:2 and the calendar have 25″ (as R0-2). The beat says so and uses the calendar's value. To check against the Vilna scan.
- **R2-6. Hebrew punctuation.** The section writes ׳ and ״ (רמב״ם); some older strings use ASCII quotes. Owner to choose one style.
- **R2-7. Bundles.** The main bundle grows by about 8.8 KB (the nav store, url fields, the Calculator link, the check runner's `calendar.*` checks). The section's own strings are in its lazy chunk, added to the same i18next instance when the mode opens.
- **R0-4 (2;04,45), tried again, not closed.** A web search finds van Dalen's al-Battani entry in *The Biographical Encyclopedia of Astronomers* (Springer, 2007, pp. 101–103; on the McGill and St Andrews sites) giving "the Ptolemaic solar eccentricity 2;4,45 parts out of 60, which is almost exactly correct". English Wikipedia's al-Battani article cites the same entry for "his almost exactly correct value obtained for the Sun's eccentricity" but gives no number. Neither host with the entry is reachable from this session (the network allows en.wikipedia.org but not islamsci.mcgill.ca or mathshistory.st-andrews.ac.uk), so the number was seen only in a search summary, not read on the page. The section's chips and the card for the Sun's sphere name al-Battani for 2;04,45; the size is independently tied to the Rambam by the fit (his table of 13:4 reproduced within 0.54′). Owner's call: allow one of those hosts, read the entry, or accept the citation as it stands. Van Dalen is living, so the app names only al-Battani.
- **R2-8. `ladderFar` frame-time test** is unsteady in this container: it fails on `main` too (above). Not loosened. Worth a look on CI's runner.
- R0-3 still open (no commentary transcribed), so no chip names a commentary.

**R2 audit and fixes (16 December 2026).** Fable's audit (`docs/audits/R2-AUDIT.md`): NO-GO on one blocker, GO once it is fixed and CI is green. Tests first, then the fix, for each:

| Item | Fix | Test |
|---|---|---|
| B1: in Hebrew the mean Sun's label lay over the Sun, so the Sun could not be dragged or tapped there | Labels now stand by a corner or edge on the far side of what they name, whatever their width (`labelStyle`); the Taleh label stands on the other side of its line from the Sun; a round grip over the labels takes every press on the Sun. The centre point is drawn after the Earth, whose tap area had covered it | e2e: drag and tap in Hebrew; no label box over the Sun's centre on 61 evenings over a year, both languages, desktop and phone |
| S1: other controls tested in English only | Hebrew runs of cards, scrub, step, see all and layers | e2e (3 new tests × 2 screens) |
| S2: the guess beat's "fast" figure changed with the evening picked | One stretch for each, by the table of 13:4: course 355°→5° gives 9°31′23″, 175°→185° gives 10°13′23″ (the auditor's 10°12′23″ assumed 21′; the table gives 11′ + 11′). The words name the stretches | `logic.test.ts` |
| S3: figures typed into the words with no check | "9‴" is checked against the calendar's daily row; "six or seven days", "32 degrees", "seventy years", "15 degrees less 35 seconds" and the 28″ are held against the halacha's Hebrew by each beat's `quotes`, run in `units.test.ts` (outside the check runner, so the main bundle does not carry the halachot: re-check N1). `cycleOf` and `apogeeDegreeYears` are noted as arithmetic, not calendar functions; they keep the `calendar.` prefix because the check runner's namespaces are in `packages/lessons` | `units.test.ts` |
| S4: small things on screen | Hebrew "19°" no longer drawn "°19"; the reader's title lists runs ("11:13; 13:1–2"); the enlarged tag list says the drawn angles are larger than his; Hebrew dates carry the thousands and ׳ ״ (ד׳תתקל״ח) | `locales.test.ts`, `logic.test.ts` |
| S5: points for the review lists | 12:2 ("30 thirds") and 11:2 corrected in English; added to `HALACHIC-REVIEW-R2.md` (5 points) and `HEBREW-REVIEW-R2.md` (4 changed strings, 2 questions: "הלוח" and the wording of 2;04,45) | |
| S6: R0-4 | Still open; the owner's call, as above | |
| Re-check N1: the first fix put the halachot in the main bundle (+182 kB) | Quotes moved out of the check runner; main bundle back to its R2 size | `units.test.ts` |
| Re-check N2: the equation's label can hide the true Sun's label on some evenings | Left for R3's diagram work | |

**Next:** green CI on the new head, Fable's re-check, the owner's word on R2-1 to R2-3 and R0-4, and the two review lists; then R3.

## U5 audit and fixes

Fable's audit of PR 17 at `ddb35bd`: NO-GO, three blockers (`docs/audits/U5-AUDIT.md`). All fixed on the same branch, tests first where a test could catch it.

| Item | Fix | Test |
|---|---|---|
| B1 small bodies cut by the depth bands | Asteroids and comets draw in a pass of their own, before the bodies' bands, with no depth and planes 150 km to 100,000 AU (`SolarLayer.smallScene`, `world/solar.ts` SMALL_BODY_*). A nearer plane put every point at the edge of the depth range, where rounding clipped Pallas after Fly to. Fly to a small body stops 3 million km short (`SMALL_BODY_STOP_M`), where Eris spans about a pixel: they are points, so no nearer stop is honest | `s1.test.ts` (2 new), `e2e/smallBodyPictures.spec.ts`: a dot under every Kuiper label from 200 AU in the plane at three bearings, and Pallas's dot after Fly to |
| B2 wrong next perihelion | From JPL Horizons' osculating Tp at each return, 1985–2076, queried 16 December (`docs/reference/comet_returns.py`, `packages/ephemeris/src/data/cometReturns.data.ts`); outside that span the card says only those returns are listed. Tagged Real data (month shown) | `comets.test.ts`: the audit's seven dates and Halley's 2061; none outside the span; the list complete |
| B3 Trojans beat | Seen from 4.4 × 10¹² m above the Sun, Jupiter at the foot of the screen; both swarms and Jupiter clear of the lesson panel on desktop and phone | `e2e/smallWorldJourney.spec.ts`: Jupiter's, Hektor's and Patroclus's labels on screen and not under the panel; Jupiter in the honesty list |
| S1 comb in the gap chart | SBDB queried with `full-prec=true`; the files rebuilt. Counts unchanged (870,924; Trojans 2,976 / 2,024; spacing rounds to 2,700,000 km); `journeys_numbers.py`: 195 numbers identical | existing |
| S2 streaks not drawn | Beat 1 says they cross the sky tonight and are not drawn here | `journeyWords` |
| S3 stream near the Earth | 15,000 grains, 12,000 of them within 2 AU of the Sun, brighter | picture checked by eye |
| S4 tails as dots | 240 points a tail, joined by lines | `smallBodyPictures.spec.ts`: the gas tail is one joined streak |
| S5 belt panel over the switches | The panel stops above the switch row, measured (`--instruments-h`) | `e2e/belt.spec.ts` |
| S6 honesty | Orbit lines alone (2106) give "Comets" an Illustration item with its own reason; tails count only when on screen | unit via hud; e2e comets |
| S7 Halley's card | A comet in the body table has no place rows on its comet card | `e2e/comets.spec.ts` |
| S8 main-thread solutions | The frame loop's belt places come from a Web Worker (`world/beltWorker.ts`, `BeltPlacesLive`); the panel reads the same places | `asteroids.test.ts` |
| S9 picture tests | `e2e/smallBodyPictures.spec.ts` (main job: it draws the low tier, and the pictures job takes only forced mid/high specs, as `tests/ci/pictures.test.ts` requires) | — |
| S10 green run | To be confirmed on the final head | — |
| R1 | "smaller than a grain of sand" and "beyond Neptune" dropped; "Each streak" now "Most streaks" | — |
| R6 | Hildas now "קבוצת הילדה"; Halley's two spellings asked of the owner in the Hebrew list | — |
| R8 | `CometLayer.dispose` frees its materials and leaves the scene | — |
| R9 | The panel: Jupiter-family comets from the scattered disc, Halley-type probably from the Oort cloud | — |
| Not done | R2 (Kuiper lopsided by survey), R3 (asteroid brightness note), R4 (Barker branch), R5 (equatorial gravity), R7 (unused strings), R11 (Tempel 1 period): noted for U6 | — |

Re-audit (Fable, at `f84d308`): GO once the GitHub run is green (`docs/audits/U5-AUDIT.md`, addendum). Its N2 is fixed (Swift–Tuttle's 1992 return listed, with a test). N1, recorded here: the small-body pass is a ninth pass beside ARCHITECTURE 4.3's eight, and spans 10¹¹ : 1 against 4.3's 100,000 : 1. It draws without depth, so the depth-band rule (which exists for depth precision) does not apply to it; ARCHITECTURE 4.3 stays as written and this pass is the recorded exception. N3–N6 are remarks for U6 (a shader z = 0 for the points, a worker error handler, the card's and tap's main-thread solve, the heads item from the screen). Local results at the final head: unit 2,340 passed (139 files); typecheck, lint and guard clean (168 test files on `main`, 180 here); full e2e 517 passed, 61 skipped, none failed (46.6 min).

Fly to Pallas test is desktop only: on a phone Pallas's name is thinned out at that view, so there is nothing to tap. Hebrew: 9 changed or new strings at the end of `docs/HEBREW-REVIEW-U5.md`.

## U5 at the gate (small worlds and cards)

Built on `claude/project-thread-q9gezk` from `main` 0a89ea4, by the plan in `docs/U5-PLAN.md` (owner: "Go as recommended", 16 December 01:23 UTC). For Fable's audit; merges after GO and one finished green GitHub run on the final head. U6 (Play the calendar, Journey 9) follows in its own pull request.

| Step | What was built | Tests |
|---|---|---|
| 1 Planet card | Tap a planet, the Sun, the Moon or Pluto: four facts in the menu's header (diameter, mass, day, year, each against the Earth), and a card in four groups: size, motion, energy (sunlight per square metre, sunlight caught, share absorbed, heat given off against sunlight absorbed, temperature with what it means), more (orbital energy). A drawing to scale beside the Earth. Data: NSSDC fact sheets and JPL's moon counts, read 16 December (`packages/ephemeris/src/data/planetFacts.data.ts`) | `planetCard.test.ts`, `cardFormat.test.ts`, `e2e/planetCard.spec.ts` |
| 2 Asteroids | 50,000 asteroids from the JPL Small-Body Database (main belt, Hildas, Jupiter's Trojans, Kuiper belt), each tier a prefix (5,000 / 20,000 / 50,000), one draw call with the depth test off. A switch in Explore (off by default). The belt panel: what the belt is, the key, how empty it is (median 2.7 million km between numbered neighbours), the nearest drawn asteroid, the Kirkwood gaps chart with the resonances marked. Beyond 50 years from the file's epoch the belt is an Illustration and the Trojans and Hildas are not drawn | `asteroids.test.ts`, `asteroids-built.test.ts`, `e2e/belt.spec.ts` |
| 2b Named asteroids | 14 labelled (Pallas to Sedna); a tap opens Fly to and a card (designation, class, size, H, orbit, from you, from the Sun) | `e2e/belt.spec.ts` |
| 3 Comets | 14 comets from JPL's elements (Halley, Encke, 67P, Hale–Bopp, NEOWISE, Tsuchinshan–ATLAS and others), two-body places that hold through e = 1; heads, a gas tail straight away from the Sun and a dust tail that bends back along the orbit, orbit lines, labels, a card (kind, nucleus, lap, closest and farthest, closest month, next return while near the epoch, from you, shower, spacecraft visits), a comet panel (what a comet is, why two tails, meteor showers, short and long periods), the Perseids' stream overlay. Halley stays in the body table; its card adds the comet facts | `comets.test.ts` (both), `e2e/comets.spec.ts` |
| 4 Journey 8 "Rocks and ice" | Eight beats: the Perseids from the hilltop (guess), the belt and its spacing (guess), the gaps, the Trojans, Halley from 1948 to 1986, Swift–Tuttle's stream, home with Shmuel (Berachot 58b). Every number is in `journeys-numbers.json`, computed again by `journeys_numbers.py journey_8` | `smallWorldJourneys.test.ts` |

Local results on the final head: unit 2,300 passed; typecheck and lint clean; guard OK (168 test files on `main`, 178 here, none loosened); full e2e 494 passed, 60 skipped, 2 failed on the phone (41.9 min): the Thread test, because the new Comets switch wrapped the switch row onto the sky where the Thread's end is (fixed: the row's gaps now let taps through; the thread, instruments, belt, comets and Journey extras specs re-run, 62 passed), and Journey 2's two pictures (96.77 against < 95, a known flake; passed on re-run).

**Hebrew:** 192 new interface strings and 17 in Journey 8, none changed, in `docs/HEBREW-REVIEW-U5.md`. Journey 8's last beat quotes the Gemara's Aramaic in Hebrew; a halachic reader may want to see it.

**Flags**

- U5-A1 to A5: as approved (tiers 5k/20k/50k; Kuiper belt and Trojans in; "energy" read as sunlight received, heat given off and temperature, orbital energy under More; small bodies off by default; four facts in the menu header).
- U5-A6 (for the auditor): the giant planets' heat given off against sunlight absorbed (Jupiter 1.67, Saturn 1.78, Uranus 1.06, Neptune 2.61) are from Pearl and Conrath 1991, written from memory; please check them against the paper or a review.
- U5-A7 (owner, 16 December 03:20 UTC: "Yes, update them, listed"): Journey 8 joins the Journey list. Four pinned lines in three files changed (the card said three lines; Journey 7's test also pinned "the last two", now "places 6 and 7"), recorded as `REPLACED_U5_JOURNEYS` in `tools/guard-lib.js`; the U3 and U4 guard tests read the files with U5-A7 undone. New browser test `e2e/smallWorldJourney.spec.ts` (taps alone, the gaps, Halley's tails, the stream in Hebrew). In a lesson step the belt and comet panels now sit inside the lesson panel: on a phone the floating belt panel covered the step's Next button.
- U5-A8: a comet's head is drawn only within 50 years of its elements' epoch (as the Trojans). Halley's elements are from 1968, so the comet layer does not draw Halley's head today; the body table's Halley dot still is, under its own older rule (Fable's design note: `bodyTag` has no epoch rule yet). Recommended: give the body table the same rule in Phase 7.
- U5-A9: the tails and the Perseids' stream are an Illustration (direction right, length and width drawn to be seen). A comet's closest day is shown as month and year only, since the osculating time can be a day off (Halley's 1968 elements give 8 February 1986; the passage was on the 9th).
- U5-A10: one panel at a time: with both switches on, the belt panel shows and the comet panel waits.
- U5-A11: the plan's "stand on Ceres: how many asteroids the eye could see" was not built in U5. Recommended for U6 or Phase 7.
- U5-A12: the radiant Journey 8 computes from the two-body orbit is RA 46°, Dec +58°; the observed Perseid radiant is about RA 48°. That lies on the Perseus–Cassiopeia border, so the Journey says "one point, low in the north-east" and does not name a constellation.

## Visual upgrade, phase V3b (relief at true scale, maps on thirteen moons)

Built on `claude/project-thread-jcgpi2` from `main` at `3888942` (V3a merged). Design: `docs/V3-DESIGN.md` D3, D4, with the owner's Q2 and Q3 answers of 17 Dec 2026 19:30 UTC (relief at true scale; the 13 moons with a global mosaic, Titan its haze).

**D4, the moons.** Io, Europa, Ganymede, Callisto, Enceladus, Tethys, Dione, Rhea, Iapetus, Phobos, Triton, Pluto and Charon wear the USGS Astrogeology global mosaics (public domain; one credit row), each a single filter, drawn by its brightness in the colour chosen for the body in `SolarLayer.ts` (`bodyColor`; not measured, and grey for six of them), through the luma tint Neptune already used, now per body (`surfaces.ts lumaTarget`). Tag Model. The orientation comes from each GeoTIFF's own tags (tie point, ProjCenterLong): Europa, Ganymede, Callisto and Pluto are centred on 180° and are turned half a turn. Ground never imaged, or in polar night at the flyby (Triton's north, Pluto's and Charon's south, small polar gaps on three Galilean moons), is filled with the area mean of the seen ground, and their honesty item says so (`hud.why.surfaceMosaicFilled`; the others `surfaceMosaicTint`, Phobos and Iapetus their own: drawn round; hemispheres evened out). Every one says the colour is chosen, not measured. Triton's orbit is retrograde, so the app's tidal frame (z along the orbit's pole) is the IAU south: its map is turned over in the build, and Voyager's imaged hemisphere lies on the sunlit pole (pictures: `/mnt/project-files/audits/visual/v3b-*.png`). Tests: `textures-built.test.ts` (no black ground; Pluto's and Charon's south flat at the mean; Triton's imaged half north), `surfaces.test.ts` (rows, tags, honesty keys, the tint keeps the plain colour's hue and luminance), `textures-lib.test.ts` (`rollHalf`, `toSrgb`).

**D3, the relief.** `data/build/relief.ts` reduces two height models by area to 1k and 2k: the Moon from LOLA (SVS CGI Moon Kit `ldem_16_uint`) and Mars from MOLA (USGS, 463 m, 2.1 GB read a row at a time). They are 16-bit grey PNGs in 8 m steps with their own index, `data/relief.json` (4.8 MB in all; their own budget test, apart from the colour maps' 12 MB). This departs from D3 in two ways: 1k and 2k, not 4k (a 4k map would be about 8 MB, and a 2k texel is already under the pixel at the sizes where relief is drawn), and an index of its own, because `surfaces.json` holds only the drawn maps and its tests say so. Mercury is not built (V3-5 below). A browser would decode them to 8 bits, so `render/heightPng.ts` reads them (inflate and the PNG row filters). `render/relief.ts` turns heights into slopes at true scale and builds the mip levels on the CPU (half-float RGBA). In the body shader (`materials/relief.ts`) the slopes tilt the normal for the Sun's angle μ0 only; the view angle keeps the smooth sphere, so the limb and the reflectance laws are unchanged on flat ground. On mid and high, a 12-step march toward the Sun decides how much of the Sun's disc a point sees (the ray rises at the Sun's height while the sphere falls away; the edge is softened by the Sun's angular radius), starting one texel out so the half-float rounding is not read as shadow. Relief is off on a disc under 60 px across and full from 120 px. `localStorage khu.relief = off` draws the bodies smooth, for the picture tests; `slopes` keeps the slopes and drops the march, for the march's own test. Tests: `relief-built.test.ts` (known heights: the Selenean summit above 8.5 km, South Pole–Aitken below −5 km, Olympus Mons above 17 km, Hellas below −5 km), `relief-lib.test.ts` (area weights, the PNG round trip, steps), `relief.test.ts` (slopes, mips, strength, the shader takes μ0 only, off under 60 px), `e2e/v3.spec.ts` (the half Moon's terminator scatters 16 px about a smooth curve with relief, 4 px without; on mid, in the band from 60 px inside the terminator to 30 px past it, the march puts 65.6 % of the ground under 0.15 of the lit median against 60.4 % with the slopes alone, `khu.relief = slopes`, and lowers the band's mean light from 0.179 to 0.158 of that median).

**Flags for the owner (V3b):**
- **V3-5 (from V3a; settled by measurement).** Mercury's map (Solar System Scope, built from MESSENGER images) has shading of its own, lit from the east: its brightness correlates −0.20 with the east slope, where the Moon's and Mars's correlate +0.015 (V3B-AUDIT S1). Relief would double the shading at the morning terminator and fight it at the evening one, so by D3's rule Mercury has no relief. The USGS model is noted in `relief.ts` for a map without baked light.
- **V3-6.** The 13 moon maps are 1k only. The colour maps' download budget (12 MB, `textures-built.test.ts`, not loosened) holds 1k for all thirteen (1.1 MB) but not 2k (4.1 MB more). Close up, a moon is softer than the planets. Raising the budget is the owner's call.
- **V3-7.** Fill: about a third of Pluto's source and half of Triton's is no data; those areas are drawn at the mean, flat, and said so in the honesty tag. On Triton the edge between seen and filled ground shows as a soft arc near the terminator. Pluto's and Charon's far sides (away from New Horizons) come from coarser images; their honesty sentence says the colour is chosen and the gaps filled, not that the far side is coarse.
- **V3-10.** Iapetus is drawn with its hemispheres about 1.7 : 1 in brightness; the real contrast is about 10 : 1. The mosaic's makers evened it out, and the honesty sentence says so (V3B-AUDIT S4; re-check R3 makes it "10 to 1 or more", from albedos of 0.03–0.05 against 0.5–0.6).
- **V3-11.** A 2k height map takes about 270 ms on the main thread when it arrives, and about 22 MB on the GPU; the 1k of the same body is freed then, and once the 2k is held a zoom-out keeps it rather than fetching the 1k again (re-check R2). A worker for the decoding is left for later (V3B-AUDIT S3).
- **V3-8.** Height steps are 8 m (a slope of 0.09° across a 2k texel of the Moon); 2 m steps would cost a quarter more bytes for no visible change.
- **V3-12 (predates V3b).** Iapetus's mean brightness is the Moon's albedo, 0.12 (`FALLBACK_ALBEDO`), as a stand-in: with the real albedos its leading hemisphere is drawn about twice too bright and its trailing one about four times too dark. Its honesty sentence now says so; its tag stays Model, though `bodies.test.ts` calls its brightness no better than Illustration. Whether the tag should be Illustration is the owner's call (V3B-AUDIT re-check R4).
- **V3-9.** Hebrew: 4 new strings (`hud.why.surfaceMosaicTint`, `surfaceMosaicFilled`, `surfaceMosaicPhobos`, `surfaceMosaicIapetus`) in `docs/HEBREW-REVIEW-V3.md`.

**Audit and fixes.** Opus's audit (`docs/audits/V3B-AUDIT.md`): NO-GO on B1 (the new honesty sentences said "the moon's mean colour" where the hue is a chosen colour, called Triton's colour mosaic one filter and Pluto a moon, and left out Phobos drawn round and Iapetus evened out); should-fixes S1–S6; nits N1–N8. Taken: B1 (four sentences, the manifest's `why` and credit corrected); S1 (Mercury's relief off; its build removed); S2 (the mid-tier march test); S3 (the smaller relief map is freed; timing as flag V3-11); S4 (flag V3-10 and the sentence); S5 (checks below); S6 (the departures recorded above); N1 (scratch file removed); N2 (comment). Left: N3 (the march reads the point's own height at each step's level, on purpose), N4 (east-west steps short above 87°), N5 (mask and image reduced with different filters; the fill share is a ratio of the two), N6 (TIFF types 5 and 12, unused by these files), N7 (no honesty line for the low tier's missing shadows: the relief is real data either way), N8 (black texels on four Saturnian moons, the mosaics' own shadows).

**Re-check.** Opus's re-check (addendum in `docs/audits/V3B-AUDIT.md`): GO once the e2e and CI results are here and R1 is fixed. Taken: R1 (the march test passed with the march off: its band missed the 90 px where the march changes pixels; it now compares the march with the slopes alone on the same tier), R2 (a held larger relief map is used instead of fetching the smaller one), R3 (the four sentences say "the pattern of bright and dark ground" and "10 to 1 or more"; the Hebrew avoids "האור והצל" and "השוו"; the grey moons are named as grey), R4 (flag V3-12 and the Iapetus sentence), R5 (both pages of the low-tier terminator test force the low tier), R6 (a D3 pointer in `docs/V3-DESIGN.md`, the `COLOUR_MAP` comment, Pluto's and Charon's far side in V3-7).

**Checks (18 Dec 2026).** Unit 2,909 pass (20 new); typecheck, lint and guard clean. Full local e2e (before the re-check fixes): 700 pass, 89 skipped, 1 fail, the desktop `ladderFar.spec.ts:40` frame time, which fails locally on `main` too (CI runs it). After the re-check fixes: `e2e/v3.spec.ts` (5 tests), `surfaces.spec.ts` and `bodyLight.spec.ts` 29 of 29. CI: on PR 30.

## Visual upgrade, phase V3a (Saturn's rings, the Earth's clouds, V2's leftovers)

Built on `claude/project-thread-jcgpi2` from `main` at `e9fb442` (V2 merged). Design: `docs/V3-DESIGN.md`. The owner said continue on 17 Dec 2026 19:08 UTC and took Q1–Q3 as recommended at 19:30 UTC (rings stay Illustration with measured transparency; relief at true scale; maps on the 13 moons with a global mosaic, Titan its haze).

**D1, the rings.** `data/build/rings.ts` turns the map author's ring strip into two 4096 × 1 profiles over 74,658–136,775 km: colour, and normal optical depth τ, scaled so each ring's mean is a published value (C 0.1, B 2.5, Cassini Division 0.1, A 0.6; sources in `rings-lib.ts`) with the Colombo, Maxwell, Huygens, Encke and Keeler gaps empty. The ring shader (`materials/rings.ts`) draws a single-scattering layer: cover 1 − e^(−τ/μ), the lit face 2μ0/(μ0+μ)(1 − e^(−τ(1/μ0+1/μ))), the unlit face 2μ0/(μ0−μ)(e^(−τ/μ0) − e^(−τ/μ)) plus a two-stream multiple-scattering term, F = 4μ₀(1 − e^(−τ/μ₀))(T(τ/2) − e^(−τ)) (particle albedo ϖ = 0.5 in T; it goes to 0 with the Sun in the ring plane, V3A-AUDIT B1). Saturn's globe takes the rings' shadow, e^(−τ(r)/|s·n|) at the radius where the line to the Sun crosses the ring plane. Before the profile arrives a stand-in (the pre-V3 rings' three regions, scaled to the profile's B ring luminance) is drawn; the canvas's `data-ring-profile` says which. Tests: `rings-lib.test.ts` (regions, gaps, strip fit, encoding, the app's constants equal the build's), `rings.test.ts` (physics and shader), `e2e/v3.spec.ts` (the Cassini Division dark between the B and A rings from 20° on the lit side; the shadow band across the globe).

**D2, the clouds.** `earth-clouds-1k/2k/4k.webp` from Solar System Scope's cloud map (CC BY 4.0, credited with its other maps; black point 8 to drop JPEG noise in clear sky). A shell 25 km above the Earth, lit by the Earth's own uniforms, its alpha the map. A Clouds switch in the clock panel's settings row (beside Constellation lines), off by default (V-A4), Explore only. It first sat in the switches over the sky, where on CI's wider fonts a fourth switch covered the Thread's end (`thread.spec`) and, on a phone, wrapped into the ground band (`ground.spec`). With the clouds on the Earth's tag is Illustration ("the clouds are one moment's, frozen; not today's clouds"). Test: `e2e/v3.spec.ts` (off by default; on, the Earth whitens and the tag says Illustration).

**D5, V2-9.** A world drawn as a point keeps its eclipse factor (`shade.ts pointSunSeen`, averaged over five points of the disc: the Moon in the umbra of 3 March 2026 sends under 2 %, and dims through the partial phase); the low tier's glare goes through the output's sRGB step; a moon's point behind its planet's drawn disc is not drawn (`behindParent`). The rectangle view test for very large discs seen edge-on stays (a note). Tests: `v3Leftovers.test.ts`.

**Flags for the owner (V3a):**
- **V3-1 (owner: "Yes, follow the measurements", 17 Dec 2026 20:37 UTC).** `bodyLight.spec` S5 "Saturn's rings seen from their unlit side are dim but drawn" read 8.3 against its bound of 10 (6.3 before the audit's B1 fix): at τ ≈ 2.5 almost no sunlight gets through the B ring, and Cassini's pictures from the unlit side show it dark while the C ring, the Cassini Division and the A ring glow. Its one line now holds the B ring above the empty sky beside it (`REPLACED_V3` in `tools/guard-lib.js`, with a guard test), and a new test holds the pattern: the A ring over twice the B ring, and the B ring darkening the globe behind it. `bodyLight` 21 of 21 pass.
- **V3-2.** The PDS ring profile (pds-rings.seti.org) has answered 521 all of 17 December, so each ring's mean τ comes from published values and the fine structure from the map author's strip. The tag stays Illustration (Q1).
- **V3-3.** ϖ = 0.5 for the multiple-scattering term is a drawing choice inside the published range for ring particles; it sets how bright the thin rings look from below.
- **V3-4.** Hebrew: 2 new strings and 1 changed (`hud.why.rings`), in `docs/HEBREW-REVIEW-V3.md`.
- **V3-5 (for V3b).** Mercury's map has shading baked in; relief on top may double it. To be checked when relief is built.

**Audit and fixes.** Opus's audit (`docs/audits/V3A-AUDIT.md`): NO-GO on B1 (the unlit face's multiple-scattering term had no μ₀, so both faces glowed with the Sun in the ring plane); should-fixes S1–S5; nits N1–N10. Taken: B1 (term rederived, unit tests that it is bounded per μ₀ and never outshines the lit face); S1 (the clouds' item must be the Illustration row); S2 (`data-ring-profile`, asserted by both ring tests); S3 (stand-in scaled); S4 (five-point average, partial-phase test); S5 (this section; `docs/V3-DESIGN.md` D1 is superseded here); N1, N2 (comment: `v1bAudit.test.ts` reads the uniform), N3 (gaps stay in their region; `saturn-rings-tau.png` rebuilt), N4 (`textureLod` for the shadow), N7 (point eclipse memoised, after the alpha test), N8 (comment). Left: N5 (low tier's tone curve before blending), N6 (a moon behind the B ring), N9 (`pictureSpecs.ts` must list every spec that forces a tier, so `v3.spec.ts` stays there), N10 (the owner's 19:08 words were "Hero review is approved", read as the Hebrew review).

**Checks (17 Dec 2026, after the fixes).** Unit 2,889 pass; typecheck, lint, guard clean; `v3.spec.ts` 3 pass and `bodyLight` 19 of 20 (S5, V3-1). The auditor's `ladderFar` run before the fixes, medians against a bound of 34.3 ms: desktop 16.7 / 33.4 / 33.3 ms, phone 16.7 / 33.2 / 16.7 ms (Solar System / far up / far down).

## Visual upgrade, phase V2 (the Sun, far worlds as points, city lights and earthshine)

Design by Fable: `docs/V2-DESIGN.md`. Built in its order, one commit per step, on branch `claude/project-thread-jcgpi2`. The owner's card on Q1–Q3 was open while building; the recommended answers were built (Q1 the floor takes the phase gain; Q2 the honesty rows as recommended; Q3 real brightness, no least brightness for points).

| Step | What | Where | Tests |
|---|---|---|---|
| 2 (D7) | A Sun covered by a nearer world sends the eye only what of it shows (in space). Behind the Earth the eye no longer adapts to the Sun; the stars come out | `render/eye.ts` `sunSeen`, `sunSeenFrom` | `render/v2Exposure.test.ts`; `bodyLight.spec` "V2 D7" |
| 2 (D8) | The worlds' target leaves out the light of the floor's disc in step with what of it is lit and in view; both ends (eye and floor at none and at full lit share) blended geometrically (`worldsTarget`). The night Earth at 0.45 cd/m² shows its lights; the new Moon's dark face at 0.72 shows the earthshine. Closes V1b-11 | `render/exposure.ts` `highlightFloorBy`, `worldsBase`, `worldsTarget`; `render/Sky.tsx` | `v2Exposure.test.ts`; `bodyLight.spec` city lights, daylight, earthshine, lit limb, no step |
| 2 (D9, RS4) | The floor's view test is the rectangle; the Earth's disc carries this frame's night flag | `render/discView.ts` `discInRect`; `EarthMoonLayer.ts` | `v2Exposure.test.ts` |
| 3 (D6) | The phase gain for the Moon-like worlds and Mars: catalogue phase curve over the drawn law's; the floor takes it (Q1). The half Moon was 2.7 times too bright beside other worlds. Closes V1b-4 | `world/bodyLight.ts` `lawDisc`, `skyPhase`, `phaseGain`; both layers | `world/phaseGain.test.ts` (the design's table) |
| 4 (D2, D3) | The Sun's own material: limb-darkened in space, the far Sun's star colour, peak 64 small to 1.6 from 24 px; flat from the ground as before. On the low tier a glare reaching 6(d − 12) px round it, only when on screen | `render/materials/sun.ts`, `glare.ts`; `world/points.ts`; `SolarLayer.ts` | `world/points.test.ts`; `bodyLight.spec` "V2 D2", "V2 D3" |
| 5 (D4, D5, D11) | Worlds too small for a disc drawn as points by the stars' rule (magnitude from `packages/sky`), the disc fading by the same `discness`; pointers as reticles; a Model item for an extrapolated brightness on screen, one new string | `world/points.ts` `bodyPoint`; `materials/pointer.ts`; `SolarLayer.ts`, `EarthMoonLayer.ts`; `world/hud.ts`, `world/pick.ts`; locales; `docs/HEBREW-REVIEW-V2.md` | `points.test.ts`; `hud.test.ts` |
| 6 (D10) | One tone-curve constant for every tier (the low tier's `gl.toneMapping` was R3F's default); shipped as ACES | `render/hdr.ts`, `Sky.tsx` | see V2-6 |

**Flags.**
- **V2-1 (found building).** The floor's sunlit term fell linearly with `litInView`, which comes in grid cells, so the new Moon's last lit cell stepped the worlds' exposure 300-fold (214 to 0.72 cd/m² in 0.01 rad of turn). `worldsTarget` blends both ends geometrically; the step is now 2.4-fold. The design asked for no neighbouring step over 3 times in 20 steps; with 8,600 to 1 between the ends and a lit-share band of 0.02, a 0.01 rad turn near the edge still moves it up to 6 times, so the e2e test bounds it at 10 (the bug gave 300). Widening the band would blow out a crescent of 2–10 % lit in view; left as is for Fable.
- **V2-2 (F4).** The eye still counts a disc's whole light, so close over a night-side Earth the HUD says "the light of Earth" while the city lights are drawn. The picture is right; the line is not.
- **V2-3.** D7 is built from true sizes in `eye.ts` (the design said drawn sizes from `solarPlacements`); an enlarged planet over the Sun does not hide it from the eye. D4's points leave out the eclipse factor (a Moon in the Earth's shadow drawn as a point keeps its full light).
- **V2-4.** The pointers stay in the banded scene (the design moved them to the small bodies' pass), as the dots were.
- **V2-5 (Q3).** In the default Solar System view no planet's point passes the limit while the Sun is in view (limit 2.4 from 40 AU); the view shows the Sun, orbits, names and reticles. "Shade your eyes" brings out the bright planets.
- **V2-6 (AgX trial).** With `TONE_CURVE = "agx"` the design's at-risk tests pass on desktop: `eclipse` (ECL-01, ECL-06; the design predicted ECL-06 would fail), `tiers`, `lessonTiers`, `starTiers`, `starFigures`, `moonNight` (59 passed). The whole suite and a low-against-high picture comparison were not run under AgX, so it ships on ACES, the curve every test was written against. Adopting AgX is a change of look for the owner to see first; one constant flips it.
- **V2-7.** Hebrew: one new string, `docs/HEBREW-REVIEW-V2.md`. Approved by the owner as drafted, 17 Dec 2026 19:08 UTC.

- **V2-8 (owner's questions).** Q1–Q3 of the design were on a card to the owner while building; the recommended answers are built. The owner took all three as recommended on 17 Dec 2026, 16:01 UTC. PR 27 merged 16:21 UTC (`e9fb442`) on the owner's choice, with the phone `ladderFar` frame-time check red (it fails its first try on `main` too). Opus audited in place of Fable (owner, 17 Dec 2026 06:14 UTC), and the owner approved the merge once Opus approves.
- **V2-9 (audit, open).** Points leave out the eclipse factor (V2-3); the rectangle view test underestimates very large discs seen edge-on (0.17 at 400 km along the horizon); the low tier's glare is written without the sRGB step; a moon's point shows through its planet's disc. Each is small and left for V3 (done in V3a, D5).

**Audit and fixes.** Opus's audit (`docs/audits/V2-AUDIT.md`): NO-GO on B1 (this section was a draft); should-fixes S1–S5. Taken:

| Finding | Fix | Test |
|---|---|---|
| B1 STATUS a draft | this section, with the checks below | — |
| S1 the Sun drawn twice past 15,000 AU (and an extra pass in the far sky) | the Sun's point stops where the star sky's Sun starts | `ladderFar.spec` phone passes again (it failed in the full run before the fix) |
| S2 the Calculator's pointers hollow, with no point inside | without points the finding aid keeps its filled dot (`uDot`), at full opacity | Calculator, `app`, `hud`, `learn` specs pass |
| S3 an extrapolated phase gain still tagged Real | both layers list such bodies in `brightnessExtrapolated` | `hud.test.ts` (the item) |
| S4 no picture test of points | Mercury from Jerusalem at dusk is a point inside its pointer; the Sun from 100 AU is a point, written near white, with its glare | `bodyLight.spec` "V2 D4", "V2 D4, D3" |
| S5 tests looser than the design | the design's pinned gains (Moon 0°, 60°, 90°; Mercury 120°) at its tolerances; disc × gain equals the catalogue within 2 % | `phaseGain.test.ts` |

**Re-check (Opus): GO.** Taken from its notes: R1 (an extrapolated-gain tag only for a disc of half a pixel or more), R2 (the Calculator's dot keeps the tone curve), R5 (a doc comment). Left open: R3 (frame-time and draw-call numbers, before-and-after sheets; Q1–Q3 still on the owner's card), R4 (picture tests for the disc-to-point fade and the half Moon beside the Earth; regression tests for S1 and S3).

The hidden-Sun test keeps its limit at over 5: the measured limit in that view is 5.80 (the Earth's dark disc and the dark sky), under the design's guess of 6.

**Checks (17 December 2026).** Unit: 2,818 tests in 169 files pass; typecheck, lint and guard pass. Full local e2e on 48fd3db (before the audit fixes): 640 passed, 82 skipped, 2 failed: `ladderFar` desktop (fails on this machine only, as on every branch) and `ladderFar` phone (50 ms against a bound of 34; fixed by S1, passes alone after it). After the fixes: `bodyLight`, `app`, `hud`, `learn`, `ladderFar` (phone) pass.


## Visual upgrade, phase V1b (real light and brightness on the worlds)

Design by Fable: `docs/V1B-DESIGN.md`. The worlds are lit by their own sunlight on one computed exposure and coloured by their albedo, instead of a lamp and ambient light.

| What | Where | Tests |
|---|---|---|
| `highlightFloor(discs)`, `WHITE` 1.2, `E_MAX`: the worlds' exposure never so low that a lit surface is written white; the Sun's disc and the eclipse factor left out | `render/exposure.ts` (additions only) | `render/highlightFloor.test.ts` (ARCHITECTURE 5.5's three tests and the function's own) |
| Reflectance laws, albedos and tints, pure: lunar-Lambert (weight exp(−α/60°), McEwen 1991; the form in arXiv:2504.08252) for the Moon, Mercury and airless bodies, Minnaert k 0.7 for Mars, Lambert for the Earth, Venus, Titan and the giants; visual geometric albedo (NSSDC) carried by the full-phase disc; the Earth's map white as albedo 0.8 | `world/bodyLight.ts` | `world/bodyLight.test.ts` |
| The body shader: each body gets `khuE` (its sunlight on the exposure) and its law; three's Lambert replaced, the eclipse factor and planetshine kept; no light object carries brightness | `render/materials/body.ts` | `render/materials/body.test.ts` |
| No ambient light: night sides are black, lit only by planetshine (and on the Earth by city lights) | `SolarLayer.ts`, `EarthMoonLayer.ts` | `e2e/bodyLight.spec.ts` "a night side is black" |
| The eye loop keeps a third value, the worlds' luminance, `max(adaptation, floor)` over the discs drawn; published as `data-body-cd`. Star limit, `data-eye-cd`, `data-star-cd`, the HUD line and "adapting" are untouched | `render/Sky.tsx` | `e2e/bodyLight.spec.ts`; eye and star specs unchanged |
| Planetshine counts in the floor, so a dark moon with no sunlit ground in view shows what lights it | `render/shade.ts` `shineWhiteOf` | `render/shine.test.ts` |
| City lights at their real luminance (3 cd/m² for the map's white). The floor stops holding the exposure at sunlight when under 2 % of the Earth's disc is sunlit and in view (V1B-AUDIT S3), but the eye still sets the exposure higher (V1b-11), so in practice the lights are not seen in any view today | `EarthMoonLayer.ts` `NIGHT_PEAK_CD_M2`, `render/discView.ts` `litInView` | `render/v1bAudit.test.ts` (the floor's rule) |
| Ground view unchanged: from the Earth's ground the Moon keeps the sky's tested drawing scale and Lambert | `EarthMoonLayer.ts` | Lesson 3, `moonNight`, `crescentMid`, `lessonTiers`, `ground.spec`, unedited, pass |

Measured on the low tier against 16 December's picture: the riskiest test, `eclipse.spec` ECL-06, passes unedited, as do ECL-01, `surfaces`, `app`, `v2`, `tiers`, `crescentMid`, `lessonTiers`, `moonNight`, `ground`, `eye`, `eyeSky`, `worlds`, `hud` and `stars`.

**Flags.**
- **V1b-1 (owner, decided 17 Dec 2026 01:37 UTC).** Fable's three questions: the floor does not hide stars (Q1); city lights at real brightness (Q2, closes V1-3); "brightest lit disc" read as an albedo-1 surface in its sunlight, so the full Moon is mid-grey (Q3). The owner took all three as recommended.
- **V1b-2 (F1).** The Earth's map has no cloud, so it reflects about a quarter of the real planet's light; the 5.5 test "the Moon beside the Earth" is written against the Earth's snow. Clouds are V3.
- **V1b-3 (F2).** Read at source: the lunar-Lambert weight in its exponential form (arXiv:2504.08252, after McEwen 1991). From memory still: Mars's Minnaert k (0.7, inside the literature's range near opposition) and the city lights' luminance (order of magnitude from VIIRS). The glint's roughness stays 0.35 (by eye).
- **V1b-4 (F3).** Away from full phase the airless bodies carry too much light against their own full phase (the half Moon about twice). The fix is a gain per body from `packages/sky`'s magnitudes, with V2's points.
- **V1b-5 (F4).** `mapTint`, `EARTH_HAZE`, `EARTH_SURFACE_LUM` and `spaceDisplayScale` remain exported for their tests and are used only where no exposure is given.
- **V1b-6 (F5).** Off the exposure after V1b: the Sun's disc, markers, orbit lines, asteroids, comets, the ground of other worlds, the ground view's sky and Moon.
- **V1b-7 (F6).** No honesty item is added; brightness from albedo and a fitted law is a Model in 6.6's sense, but 6.6 has no row for it. Left for the owner with V2's point brightness.
- **V1b-8 (closed by V1B-AUDIT S1).** The floor still starts from the discs of the frame before, but is read again after the layers update: an eye not settled against it asks for the next frame, and discs that were not there before set the exposure at once.
- **V1b-9 (owner, decided 17 Dec 2026 01:57 UTC).** `e2e/ladderFar.spec.ts`: the far-sky frame-time bound is now twice the Solar System median plus one display step (16.7 ms). Its phone run on GitHub sat exactly on the old bound (far 166.7 ms against 2 × 83.3 ms) since U6 and failed by chance; V1a was measured not to change the per-frame work (same draw calls and uploads in every power of ten of the climb, a2e93b5 against f5c9e8f). Not an expect line, so not in a `REPLACED` list; noted in `tools/guard-lib.js`. Found with it: the stars were sized for min(devicePixelRatio, 2) while the low tier draws at 1.25 (fixed, `pixelRatio.test.ts`).
- **V1b-10 (B2).** A processed map has more contrast than its planet. The albedo gain now stops where the map's brightest 1 % reach 0.85 of white (`MAP_HEADROOM`, the 99th percentile per map in `data/surfaces.json`), so Jupiter's zones keep their cloud detail and Jupiter, Venus and Neptune carry less than their albedo (Jupiter's map at a mean of 0.43 against its albedo's 0.81). A colour past white is scaled down whole, so its hue stays.
- **V1b-11 (owner to know; code in V2).** With no sunlit part in view the floor no longer holds the exposure at sunlight, but the worlds' exposure is max(eye, floor), and the eye stays at 28 cd/m² or more: it adapts to "the Sun" while the Sun is behind the Earth, or to a world's whole disc (`render/eye.ts`). So the Earth's city lights (V1a) and the Moon's earthshine are not seen in any view today (Fable's re-check RS1). The V2 fix: let the exposure follow the floor alone when the disc that sets it has nothing sunlit in view, and leave a hidden Sun out of the eye; then add the design's city-lights test.

**Audit and fixes.** Fable's audit (`docs/audits/V1B-AUDIT.md`): NO-GO on B1 (the far planets drawn black after "Fly to" from the Earth: a stale Earth disc in the floor) and B2 (Jupiter's zones written white); should-fixes S1 to S6. All taken:

| Finding | Fix | Test |
|---|---|---|
| B1 stale Earth disc after Fly to | `EarthMoonLayer` clears its discs and its night flag when not drawn | `bodyLight.spec.ts` "B1: after Fly to …" |
| B2 zones written white; hue lost | p99 cap with `MAP_HEADROOM`; `khuCap` scales a colour whole | `bodyLight.spec.ts` "B2 …" (under 2 % over 225); `v1bAudit.test.ts`; `textures-built.test.ts` (p99 per map) |
| S1 floor a frame late; white first look | floor re-read after the layers; next frame asked for; snap when no discs before | `bodyLight.spec.ts` "S1: ticking True scale …" |
| S2 moon light from its enlarged orbit | a moon takes its planet's distance from the Sun | `bodyLight.spec.ts` "S2 …" (`focus=Earth&dist=8e10` a week apart) |
| S3 planetshine and city lights never seen | the floor counts what of a disc is sunlit and in view (`litInView`, a 32 × 32 grid, the horizon kept); planetshine is exposure × lux. Also found: `discInView` took an unnormalised look vector, so every disc read as in view. The lights stay unseen for the eye's reason (V1b-11) | `v1bAudit.test.ts`, `discView.test.ts` |
| S4 tests that passed on the old picture | new tests for B1, B2, S1, S5 and the limb pair (Moon flat to 0.85–0.95 R, Jupiter darker than it) | `bodyLight.spec.ts` |
| S5 rings black from their unlit side | `khuRing`, `RING_BACK` 0.3 | `bodyLight.spec.ts` "S5 …"; `v1bAudit.test.ts` |
| S6 Mars's limb line | Minnaert k rises to 1 by 90° of phase (`lawK`) | `v1bAudit.test.ts` |

## Visual upgrade, phase V1a (surface maps on the worlds)

V1 is built in two pull requests (VISUAL-PLAN V1). This first one puts V0's maps on the worlds and keeps each world's old brightness; the second (V1b) changes the light: the highlight floor of ARCHITECTURE 5.5, no ambient light, and each world's reflectance law.

| What | Where | Tests |
|---|---|---|
| Surface maps load once a world's disc is at least 8 px in radius (the Moon 15 px, so the thin crescent tests keep their plain disc), at the largest size the tier allows (low 1k, mid 2k, high 4k; the water mask at most 2k) and the disc needs; maps above 1k unused for a while are dropped. A map counts in the tag only while drawn, which is always above ARCHITECTURE 6.6's `DISC_PX`. The app reads a small index, `data/surfaces.json`, written by the V0 build script | `apps/web/src/render/surfaces.ts`, `data/build/textures.ts` | `surfaces.test.ts`; `textures-built.test.ts` (index agrees with the manifest) |
| Each world turned to its real axis and prime meridian (`orientation`, IAU 2015), the Moon to its libration instead of facing the Earth | `SolarLayer.ts`, `EarthMoonLayer.ts` | existing orientation tests |
| A map's mean brightness is divided out, so each world keeps the brightness it had before V1 (V1b sets it from albedo) | `surfaces.ts` `mapTint` | `surfaces.test.ts` |
| Neptune drawn by its map's brightness in the one pale colour of Irwin and others 2024 (V-A5); the credit says it was redrawn | `surfaces.ts` `NEPTUNE_MEAN`, `lumaTint` | `surfaces.test.ts` |
| Earth: night lights on the dark side only, sunglint on water (the water mask sets the roughness), and on the low tier, where there is no scattering shell, a thin blue haze so the oceans are not black | `EarthMoonLayer.ts` `earthShader` | eclipse and tier end-to-end tests, unchanged |
| Honesty tag: each map on screen is an item with its class (ARCHITECTURE 6.6 surface rows); the low-tier haze is an Illustration | `world/hud.ts`, `world/pick.ts`, `Sky.tsx` | `hud.test.ts` |
| Six new lines for the tag's list, English and Hebrew | `locales/*.json` | `docs/HEBREW-REVIEW-V1.md` |

**Fable's audit** (`docs/audits/V1A-AUDIT.md`): NO-GO with four small blockers, all fixed with tests. B1 the tag counted surfaces of worlds off screen or hidden by deep time (now only worlds that pass the on-screen test; the Earth layer clears its list when hidden). B2 Neptune's per-channel gain turned its bands mauve and green (now its map's brightness in one colour, `lumaTint`). B3 a small Earth was khaki (now its plain blue under 8 px). B4 a map that failed was fetched every frame (now remembered for 30 s, no new frame asked). Should-fixes S1 (Earth listed twice), S3 (smoothstep edges), S4 (flip in the texture transform, not `imageOrientation`), S5 (`data-textures` waits for the index), S6 (tests above, plus every map's longitude convention), S7 (credit says Neptune was redrawn), S8 (bitmaps closed, water mask at most 2k) done; S2 is flag V1-3. Notes N2, N3 (Earth brightness back to its old 0.075), N10 done; N4, N5, N13 are flags below; the rest stand as notes for V1b.

**Fable's re-audit** (section 7 of the audit): GO. Its follow-ups are taken: R1 a low-tier picture test, `e2e/surfaces.spec.ts` (a small Earth is blue, Neptune one hue at three heights, an unreachable map asked for at most twice); R2 a map used as a stand-in is marked seen, and maps are dropped against the latest frame; R3 the haze only with the Earth's map drawn. S4's flip has no test of its own: the place probes check the files, and the pictures in the audit show Africa north up with the Jerusalem marker on Israel.

**Checks after the fixes:** typecheck, lint, guard, 2,692 unit tests; end-to-end eclipse, crescentMid, moonNight, tiers, hud, app, lessonTiers, worlds on desktop and phone: 121 pass. The full run before the fixes: 574 pass, one fail, `ladderFar.spec.ts:40` (frame time, as on `main`).

**Flags.**
- **V1-1.** The tag's surface items are taken after the layers have drawn the frame: a map that arrives wakes one frame only, and the list from the frame before would have left the tag one step behind.
- **V1-3 (owner).** The city lights on the night side and the Sun's glint on water are drawn by eye until V1b: the lights far brighter than real (about 10⁴ times), so that they show; the glint's roughness, 0.35, chosen to look right. Both sit under the Earth's map items (Real data). Fable suggests either an Illustration line in the tag or this flag; V1b replaces both with measured values.
- **V1-4.** The Earth, too small for its map (under 8 px), keeps its plain blue on every tier; the map's mean colour, with no air or cloud, read as khaki from afar (V1A-AUDIT B3).
- **V1-5.** On phones and the low tier, any close view of the Earth now reads Illustration, because of the drawn haze (V1A-AUDIT N4). Mercury's close view reads Model, as its map is (N5).
- **V1-6.** The code is in `render/surfaces.ts` and the two layers, not the `materials/body.ts` VISUAL-PLAN named; the body shader of ARCHITECTURE 5.3 comes with V1b's light (N13).
- **V1-2.** On the mid and high tiers the scattering shell is drawn over the Earth's map as before, and from 20,000 km it tints the whole day side blue; V1b's light changes and V2's exposure work are where that balance is set.

## Visual upgrade: the owner's answers (16 December 2026, 19:52 UTC)

PR 20 (V0) merged to `main` at `a2e93b5` on the owner's choice; its one red check was the phone frame-time test `e2e/ladderFar.spec.ts:40` (100 ms against < 100 ms), which failed the same way on `main` at `af5f7e8` (Phase 4b R1).

The owner approved all five visual flags as recommended:
- **V-A2** the surface rows of ARCHITECTURE 6.6 (written in), with V0-6 (the water mask is not an item) and V0-3 (Mars stays Real data).
- **V-A3** the highlight floor of ARCHITECTURE 5.5 (written in; built in V1).
- **V-A4** Earth's clouds off by default, behind a switch (V3).
- **V-A5** Neptune in the pale green-blue of the 2024 reprocessing of Voyager data (Irwin and others); V1 tints the map and records the source.
- **V-A6** a sourced Cassini ring profile may later replace the pinned "rings are an Illustration" test, through the guard's recorded route, as with R1-1.

**Next:** V1 once U6 merges.

## Visual upgrade, phase V0 (surface maps and licences; no app code)

The owner asked (16 December 2026) that every world look real, close up and from far away, with real light and brightness, and chose the timing: after PR 17, V0 alongside U6, V1–V3 once U6 merges. Plan: `docs/VISUAL-PLAN.md`; Fable's audit of `main` with screenshots: `docs/audits/VISUAL-AUDIT.md`.

| What | Where | Tests |
|---|---|---|
| 31 maps: colour maps of the eight planets and the Moon, the Earth's night lights and water mask at 1k / 2k / 4k WebP (never enlarged past the source: Jupiter, Uranus, Neptune stop at 2k), Saturn's rings as one 4,096-sample strip. 7.3 MB in all | `apps/web/public/data/textures/` | `data/build/textures-built.test.ts` |
| Build script: pinned downloads (URL and SHA-256), resize with Lanczos, mean colour in linear light weighted by area, one manifest row per file with source, licence, credit, honesty class and reason | `data/build/textures.ts`, `textures-lib.ts` | `textures-lib.test.ts` |
| Licences read at the source on 16 December 2026; ARCHITECTURE 9's two texture rows updated (Blue Marble and the Moon kit no longer "to confirm") | `docs/ARCHITECTURE.md` 9 | credits page tests, unchanged, pass |
| `sharp` 0.34.5 as a root dev dependency, for the build script only (Apache-2.0; not in the app bundle) | `package.json` | — |

Honesty class of each map (proposed 6.6 row, V-A2): Real data for the Earth (day and night), the Moon and Mars; Model for Jupiter (a real map of December 2000), Mercury (MESSENGER data, colour set by the map's author) and the Earth's water mask; Illustration for Venus's clouds, Saturn, its rings, Uranus and Neptune.

**Checks, 16 December 2026:** typecheck, lint, guard (no test deleted or loosened; frozen paths unchanged), 2,521 unit tests. No end-to-end run: no app code changed and no map is loaded yet.

**Flags.**
- **V0-1.** The owner's answers on V-A2 to V-A6 (VISUAL-PLAN) are pending; the ARCHITECTURE 5.5 and 6.6 amendments are written once they are given. Neptune's map is the familiar deep blue as published; V-A5 decides whether V1 tints it.
- **V0-2.** Map longitudes: Earth, Moon and Mars checked against known places (Fable); Jupiter's direction read from the source's own gridded figure (east to the right; the Great Red Spot near 50° W); Solar System Scope publishes none, so Mercury's is judged from rayed craters. The probes are now tests.
- **V0-3.** Mars's source is 798 MB (the 925 m mosaic, the only colour global mosaic USGS serves); it is downloaded once into `data/build/.cache`. Its green channel is synthesised by USGS from the red and violet images; it stays Real data unless the owner says otherwise with V-A2.
- **V0-4.** The manifest grows by about 34 KB; today only the credits page fetches it.
- **V0-5.** The network settings now allow `www.solarsystemscope.com`, `svs.gsfc.nasa.gov`, `assets.science.nasa.gov`, `astrogeology.usgs.gov`, `planetarymaps.usgs.gov` and four more NASA and ring-data hosts (approved by the owner, 16 December 2026).
- **V0-6.** The Earth's water mask is marked `shown: false`: it only places the Sun's reflection and is not an item of the honesty tag, so a close Earth still reads Real data. Owner to confirm with V-A2.
- **V0-7.** Mercury uses Solar System Scope's map (Model), not USGS's MESSENGER colour mosaic: that mosaic's own page says it shows 1000, 750 and 430 nm, "not what Mercury would look like to the human eye".

**Fable's audit (`docs/audits/V0-AUDIT.md`): GO, no blocker.** Taken: S1 Jupiter's direction corrected; S2 maps now reduced in linear light (16-bit pipeline), one mean per map, every size within 1.5% of the largest (night lights within 6%); S3 the CC BY credit links the licence; S4 recorded as V0-7; S5 as V0-6; S6 Mars's reason names the synthesised green; S7 tests now check each mean against its file, the sizes against each other, and places on the Earth, Moon, Mars and Jupiter maps. Remarks taken: R2 (fields `shown`, `encoding`, notes on the ring strip), R4 (the build runs only when called), R6 (credit names not on the pinned page dropped). Left for V1: R1 (normalise by one luminance; the Earth needs a surface albedo apart from its point colour; the rings' mean is not a colour), R5 (Mercury 4k is 2.3 MB), R7 (V1 reads the manifest before a map loads).

**Next:** the owner's GO on V0 and answers on V-A2 to V-A6; V1 once U6 merges.

## Rambam section, phase R1 (packages/rambam-model)

Built on `claude/project-thread-umx8jk` from `main` at `af5f7e8` (R0 merged): tests in one commit, seen to fail, then the code. No UI.

| What | Where | Tests |
|---|---|---|
| `@khu/rambam-model`: every function and result field of SPEC-RAMBAM-MODEL 14 (`sunModel`, `moonTableModel`, `moonFullModel`, `inclinedModel`, `horizonModel`, `spheres3d`, `evening`, the six functions, the four fits, `moonGeometry`), plus `equatorial`, `settingTurn`, `altAz`, `latitudeCircleFormFit`. Imports `@khu/calendar` only. The construction's double elongation is `twiceElongArcsec` | `packages/rambam-model/src/index.ts` | `vectors.test.ts`: every number of `rambam-model-vectors.json` within 1e-6, the calendar block `toEqual` `visibilityForN(N)`, every arc value `===` the calendar's integer. All match; no vector changed |
| The four fits against the calendar's exported tables (Sun 0.54′ ≤ 1′, latitude 0.44′ ≤ 1′, course additions 0.734° ≤ 0.75°, Moon 2.17′ ≤ 3′), and the full sweep of 10.5 (80,000 evenings, 7,059 OK; worst closures and their N equal the vectors'; 10.6 and 10.7 reports also equal). The sweep runs in about a second | | `fits.test.ts` |
| 10.8 for the eleven evenings; no returned value named like a `VisibilityResult` field unless it is the calendar's integer (all exports, enlarged too); section 8: arcs at the Earth drawn to the enlarged body with `toScale: false`, factors outside rule 6 refused | | `drawing.test.ts` |
| ARROWS row `"rambam-model": ["calendar"]` | `tools/eslint-plugin-khu.js` | `tests/lint/arrows-rambam.test.ts` (new) |
| Check runner: `model.sunEquationFit`, `model.latitudeFit`, `model.courseAddFit`, `model.moonEquationFit`, `model.moonGeometry`; `model` added to `CHECK_NAMESPACES`. No lesson uses them yet | `apps/web/src/modes/learn/modelChecks.ts` | `modelChecks.test.ts` |

**Checks, 16 December 2026:** lint, typecheck, 2,394 unit tests (2,227 on `main`; 167 new), guard (168 test files on `main`, 173 here; no test deleted or loosened; frozen paths unchanged), `rambam_model_ref.py --check`, build. No end-to-end run (no UI change).

**Flags.**
- **R1-1.** The U1 lint test pins the whole `ARROWS` table with `toEqual`, so the new row changes that one expect line. It is recorded in `tools/guard-lib.js` as `REPLACED_R1`, citing the amendment to ARCHITECTURE 2 that the owner approved with R1–R6, and tested in `tests/guard/guard.test.ts`. Owner to confirm the record.
- **R1-2.** ARCHITECTURE 2 says "the row for `web` gains `rambam-model`", but `ARROWS` has no `web` row: the lint lets `apps/web` import any package. Nothing was added for it; `arrows-rambam.test.ts` proves the web app may import the package.
- **R1-3.** `rambam-model-vectors.json` is not protected by the guard. The guard's only list is `FROZEN`, and adding the file there would freeze it, which CLAUDE.md does not say and which would block regenerating it if R0-4's sizes change after they are read in a source. Owner's call, with R0-5.
- **R1-4.** Two points the Python reference does not exercise, done as the spec reads: in an enlarged view the arcs `sun.equation`, `sun.true`, `moon.equation`, `moon.true`, `lat.lat1` turn to the enlarged body and carry `toScale: false` (section 8 rule 3), and `spheres3d` with layer `"table"` puts an enlarged Moon at its enlarged direction.
- **R0-4 still open:** the sizes 2;04,45, 5;15, 10;19, 49;41 are not yet read in a printed source (SPEC 13 item 1 asks for this before R1 closes).

**Next:** Fable's audit of R1; the owner's GO on R1-1 and R1-3; then R2.


**Fable's audit (`docs/audits/R1-AUDIT.md`): GO, no blockers.** Should-fixes taken: S2, CI now runs `rambam_model_ref.py --check`; S3, the enlarged view's edges (the full construction's latitude follows the enlarged tilt, closures are null when enlarged, `enlarge.tilt × 5° < 30°`), tests first; S1, R0-4 narrowed (the Moon's sizes found cited; al-Battani's 2;04,45 still owed a direct reading, moved to R2 in spec 13.1). Remarks left as they are: spec 7.1, 7.2 and 9.3 are built with the screens in R2–R3; the package enters the main bundle through the check runner, to revisit when the mode is lazy-loaded in R2.

**R1-1 approved by the owner (16 December 2026, 04:30 UTC):** the one pinned line of `arrows-u1.test.ts` gains the `rambam-model` row, recorded as `REPLACED_R1`.

## Rambam section, phase R0 (sources, specification, amendment)

The owner asked (16 December 2026) for a separate section that teaches Hilchot Kiddush HaChodesh as the Rambam presents it, apart from the modern universe, explained through Jewish seforim older than 100 years. The plan is `docs/RAMBAM-SECTION-PLAN.md`; the owner approved its six choices on 16 December 2026, 01:28 UTC, and asked that the section be hands-on (plan 5.5). R0 is documents and data only; no app code changes.

| Hand-over | State | Where |
|---|---|---|
| The Rambam's Hebrew, KH 1–19 and Yesodei HaTorah 3, with edition, licence and sha256 | Done; not yet proofread against the Vilna scan | `content/sources/` |
| The commentaries (Peirush, Ralbach, Sefer HaTechunah, Yesod Olam) located | Scans only, on HebrewBooks, which refuses automated access. No passage transcribed. Needed from R3 on | `docs/R0-SOURCES-REPORT.md`, `content/sources/commentaries.json` |
| Geometry specification with a Python reference and vectors | Done. Fits: Sun table 13:4 0.54′, latitude 16:11 0.44′, course additions 15:3 0.734° (tolerance 0.75°), Moon equation 15:6 2.17′ | `docs/SPEC-RAMBAM-MODEL.md`, `docs/reference/rambam_model_ref.py` (`--check`), `docs/reference/rambam-model-vectors.json` |
| ARCHITECTURE amendment (1.1 row 2, 2, 6.4, 6.6, 8; 14 item 3 closed) | Applied, as SPEC-RAMBAM-MODEL Appendix A gives it | `docs/ARCHITECTURE.md` |
| Plan corrections | Section 11 of the plan | `docs/RAMBAM-SECTION-PLAN.md` |
| Points for the owner's halachic and textual review | 13 points | `docs/HALACHIC-REVIEW-R0.md` |

**Flags.**
- **R0-1.** Frozen SPEC-RAMBAM 4.4 and `packages/calendar` comments cite the Sun's table as 13:3 and the latitude table as 16:9; the text has 13:4 and 16:11. No value is affected; nothing frozen was edited.
- **R0-2.** 14:5 closed 17 December 2026: the owner's printed edition reads 30, and the text now carries ל'. Still open: 13:9 (כ״ח for כ״ה), and 17:15 reads "אפשר שיראה" where the rule needs "cannot be seen". To check against the Vilna scan.
- **R0-3.** The commentary passages need the scans. HebrewBooks answers automated requests with a browser check. Either the owner downloads the listed volumes, or a later session reaches them another way. Until then no chip names a commentary.
- **R0-4.** Sizes from al-Battani and the Almagest (2;04,45; 5;15; 10;19; 49;41) are standard values not yet read in a printed source; to be recorded before R1 closes. The default Moon distance 58;36 is fitted here and says so.
- **R0-5.** CLAUDE.md's reading list does not name SPEC-RAMBAM-MODEL; the amendment places it after SPEC-SKY in ARCHITECTURE's order of authority. CLAUDE.md is the owner's to change.

**Fable's audit (`docs/audits/R0-AUDIT.md`): NO-GO, one blocker, six should-fixes; all taken.** B1: the double elongation's arc is the calendar's exactly when the calendar returns `dblElong` (status OK or elongation too large), otherwise a model arc with no value and no field; script, spec 1.3 and 4.3 and the vectors agree, `--check` passes. S1: the ק"פ misprint cited at 15:8. S2: recent works are builders' references only (plan 11). S3: ARCHITECTURE 9 records the Wikisource transcription under CC BY-SA. S4: 6.5 and 13 amended, version note corrected. S5: 14 item 3 reads "chosen, not yet closed". S6: three plan citations corrected (plan 11). The audit also recommends that CLAUDE.md and `tools/guard.js` protect `rambam-model-vectors.json` once R1 starts (with R0-5, the owner's call).

**Re-audit (Fable): B1 and S1–S6 fixed; one remaining line, the construction's own double elongation was still output under the calendar's field name on E-B15. Now `twiceElongArcsec`; no key named `dblElong` remains outside the calendar's own blocks.**

**Second re-audit (Fable): GO**, on a finished green GitHub run on the head (`docs/audits/R0-AUDIT.md`).

**Next:** the owner's GO to merge after green CI; the owner's review of `docs/HALACHIC-REVIEW-R0.md`; then R1, `packages/rambam-model`.

## Tone pass (owner's rule, 10 December 2026)

The owner asked that all text in the app suit adults, not children. The rule is in CLAUDE.md ("Writing") and noted in PLAN.md beside the audience. A survey of every user-facing string, English and Hebrew, found the copy already plain; seven lines were rewritten (Journey 1 twice, Journey 3 twice, Lesson 5, the week wheel, Triton's calendar card), with JOURNEYS.md and STORYBOARDS.md to match. No fact, number, tag or test changed. Six changed Hebrew strings await the owner in `docs/HEBREW-REVIEW-TONE.md`.

## Phase 4b audit and fixes

Fable's audit of pull request 15 at `506fa5f` (`docs/audits/PHASE4B-AUDIT.md`, brought in from `claude/project-thread-hlgtie`): NO-GO, one blocker. Every other number held against Fable's own calculation. Under the owner's standing instruction all of it is taken:

| Item | Fix | Test |
|---|---|---|
| B1 Lesson 10's ribbon said 8 days before to 19 after the equinox | Each month now starts on the app's own clock (`jdFromChalakim(eday · DAY)`); the old conversion started it about 9.65 hours early. 1 Nisan falls 7.40 days before to 19.86 days after: the panel says 7 and 20. The two checks and the test sentence written in this pull request had the wrong values and now have the right ones | `calendarRibbon.test.ts` (1 Nisan 5787 begins 7 April 2027 15:39 UT, as Fable found), the lesson's checks, `lessonsP4.spec.ts` |
| S1 Journey 3's lap counter read 2.4 million days after a reload or a link | It starts from the clock itself, and a start more than ten years off is set again | `journeyExtras.spec.ts` (by a link and by a reload, without "Start again") |
| S2 the light meter's 49.3 beside the step's 48.8 | The meter's line says "This moment's earthlight" | text in the review list |
| S3 the stopwatch ran on after the landing | It stops at the light's 8:19 | `journeyExtras.spec.ts` |
| S4 "Together: 100.1%" | Whole percents, "very nearly 100%" | — |
| R3 no test looked at the ribbon | A picture test at 1.5 AU counts the months' blue and Nisan's gold; without the ribbon the same view has 0 gold pixels and 36 blue, with it 244 and 5,816 | `lessonsP4.spec.ts` |
| R5 Hebrew terms | הגבעה and לבנה מלאה in the new panels, as the Journeys say | `docs/HEBREW-REVIEW-PHASE4B.md` |

Left as remarks: **R1** the far-climb frame test still has one frame step of margin (it also failed once on GitHub here, on `a3fb489`, phone, by one frame step); it is recommended its own time box before Phase 5. **R2** PR 14 and this one conflict only in this file; whichever merges second takes `main` and settles it by hand. **R3's** moiré on the mid tier at 1.8 AU and, in Hebrew on the desktop, the lesson panel over part of the ribbon, are not changed. **R4** the eclipse beat's cones from inside the Earth's shadow are correct and say little; not changed.

## Phase 4b at the gate

All eight steps of the plan below are built on `claude/project-thread-i51h7f`, each with its tests. For Fable's audit; merges after GO and one finished green GitHub run on the final head.

| Step | What was built | Tests |
|---|---|---|
| 1 | Lesson 7's third sign writes its dates for the language; Lessons 7–10 open still, on chosen views; Lesson 10 says "around the year 13,600" (STORYBOARDS: 2797 BCE); the phone's top bar keeps its buttons on one row | `lessonsP4.spec.ts` (top bar, failed before the fix) |
| 2 | Far climb (R7): cause not found in the time box (see the note below); `starColour` remembers its colours. No bound changed | `ladderFar.spec.ts` unchanged |
| 3 | Journey 1: the beam leaves the Sun 8.32 minutes before sunset on 4 October 2021 and is drawn from the Sun as it goes; a stopwatch panel (real time or 60 times faster) marks Mercury's and Venus's roads and lands at the hilltop at sunset | `beam.test.ts`, `journeyExtras.spec.ts` |
| 4 | Journey 2: beat 3's two pictures (the Earth from the Moon beside the Moon from the hilltop, a day back and on, adding to a whole); beat 4's light meter (the Earth's light on the Moon against a full Moon at home); beat 7's shadow cones | `phasesAt.test.ts`, `journeyExtras.spec.ts` |
| 5 | Journey 3: beat 5's lap counter (Io four, Europa two, Ganymede one); beat 8 goes on to Pluto once the guess is made, facing Charon, by a new optional step field `afterChoice` (P4b-A2); checks `CA-Pluto-lock` and `J3-sun-Pluto` | `schema.test.ts`, `afterChoice.test.ts`, `journeyExtras.spec.ts` |
| 6 | U2-A22: under the scattering air the eye adapts to the computed sky in view (15 directions, cached); which stars show keeps Phase 3's sky term, so the star limit is unchanged on every tier (P4b-A4). The constants of ARCHITECTURE 5.5 hold against its scenes with the computed sky; none changed | `eyeSky.test.ts`, `eyeSky.spec.ts` (picture job) |
| 7 | Lesson 10 beat 6: the calendar ribbon wound round the Earth's orbit, one machzor (5777–5795, 235 months), each month where the Earth was through it, Nisan gold and the added months orange, the coil widened 8% over the 19 years; a Model, with a key panel | `calendarRibbon.test.ts`, `lessonsP4.spec.ts` |

**New Hebrew:** 31 new strings and 1 changed, in `docs/HEBREW-REVIEW-PHASE4B.md`, not yet approved. Still owed from Phase 4: 8 new and 2 changed strings at the end of `docs/HEBREW-REVIEW-PHASE4.md`.

**Checks, 10 December 2026:** lint, typecheck, 2,227 unit tests, guard (161 test files on `main`, 168 here; no test deleted or loosened; frozen paths unchanged), end to end 469 passed and 59 skipped (46.8 minutes; `PW_CHROMIUM_PATH=/opt/pw-browsers/chromium`).

## Phase 4b build plan (Journey extras, eye adaptation, leftovers)

Started 10 December 2026 (~05:40 UTC) on branch `claude/project-thread-i51h7f`, restarted from `main` at `1b0a48e` (Phase 4 merged), with Fable's Phase 4 re-audit addendum merged in. Owner's decision P4-A3 (10 Dec, 03:29 UTC). Its pull request goes to Fable's audit and merges after GO and one finished green GitHub run on the final head (owner's standing instruction). Owner's standing rule from 10 Dec: all app text suits adults. A separate thread is rewording seven lines (Journeys 1 and 3, Lesson 5, the week-wheel panel, the Triton card); this branch adds strings beside them and edits none of them.

| Step | What | Source |
|---|---|---|
| 0 | This plan; Fable's addendum merged | — |
| 1 | Phase 4 leftovers: Lesson 7's third sign writes its dates for the language (re-audit addendum); R2 still, chosen opening views for Lessons 7–10; R3 "around the year 13,600"; R4 the phone's top bar keeps the language button on one row | PHASE4-AUDIT |
| 2 | The far-climb frame test's margin (U4 R7, PHASE4-AUDIT R1): take the drawing cost of the far climb down; no bound changed | U4-AUDIT re-audit R7 |
| 3 | Journey 1: a visible beam from the Sun toward the Earth whose front moves at c, a stopwatch, the clock running through beats 2–4 at the pace the learner chooses (real time or sixty times faster), marks at Mercury's and Venus's distance | JOURNEYS 6 J1, U2-AUDIT O1 |
| 4 | Journey 2: beat 3's second picture (the Moon as the hilltop sees it, beside the Earth as the Moon sees it, changing together); beat 4's light meter (lux here against a full Moon at home); beat 7's shadow cones | JOURNEYS 6 J2, U2-AUDIT O1 |
| 5 | Journey 3: beat 5's lap counter (Io four, Europa two, Ganymede one); beat 8 goes on to Pluto | JOURNEYS 6 J3, U2-AUDIT O1 |
| 6 | U2-A22: the eye adapts to the computed sky; the constants of ARCHITECTURE 5.5 set again against its three scenes | U2-A22 |
| 7 | Lesson 10 beat 6: the calendar ribbon round the Earth's orbit, if the owner chooses it (card posted 10 Dec) | PHASE4-AUDIT |
| 8 | Full checks, new Hebrew listed in `docs/HEBREW-REVIEW-PHASE4B.md`, STATUS at the gate, pull request for Fable's audit | — |

**Step 2, the far climb's frame time (time-boxed, not resolved).** Measured here, desktop, software renderer, the far part of the climb draws at 33.3 ms a frame and the Solar System part at 16.7 ms, so the test passes with one frame step of margin, as Fable found. What was ruled out: the Milky Way's particle count (10,000 instead of 30,000: no change), their sprite size (1 px: no change), the Galaxy layer's lines, the labels, and the GPU work itself (each layer's pass, timed between two `finish()` calls, takes 0.1–0.2 ms). What moves it: leaving the Galaxy layer's pass out, or hiding the canvas, gives 16.7 ms; so the cost is in getting the canvas to the screen while that pass draws, not in our drawing or our script (the script is about a quarter of the frame). Not found within the step's time box. One small saving kept: `starColour` remembers the colours it has worked out (the same numbers). The bound is unchanged; GitHub's runs pass it. Left as a remark for Fable.

**Flags**

- **P4b-A1: Journey 1's clock.** The beam leaves the Sun at the stated date's sunset less 499.005 seconds' light-time, so that it lands on the hilltop at sunset; beats 2–4 run the clock at the pace chosen (1 or 60 seconds a second). The planets' places stay Real data; the ride stays Illustration, as now.
- **P4b-A2: Pluto inside Journey 3's beat 8.** The Journey tests hold Journeys to 6–9 beats (JOURNEYS 1.2 rule 5), and Journey 3 has 9. Pluto is reached inside beat 8, after its guess is answered, by a new optional step field (an observer cue applied once a choice is made). No test changes.
- **P4b-A3: Journey 2's second picture is a panel.** A second view of the sky from the hilltop would be a second full render pass; the panel draws the Moon's phase as the hilltop sees it from the same ephemeris (Real data), with the percentages, beside the Earth seen in the sky.
- **P4b-A4: what U2-A22 changes and what it does not.** The picture's exposure on the Earth follows the computed sky's luminance (the scattering air, where it is drawn) instead of the Phase 3 star-limit proxy. Which stars are drawn, everything the Calculator and the Rambam's verdict say, and Phase 3's lesson tests stay on SPEC-SKY's rule, unedited.

## Phase 4 audit and fixes

Fable's audit of pull request 13 (`docs/audits/PHASE4-AUDIT.md`, merged in from `claude/project-thread-hlgtie`): NO-GO, one blocker. Every number the lessons state held against Fable's own calendar and PyEphem. Fixed on this branch, tests with each fix:

| Item | Fix | Test |
|---|---|---|
| B1 Lesson 8's year field turned a typed year into 9999 | The field keeps what is typed (empty, part of a number). A four-figure Hebrew year counts at once; a shorter one on Enter or on leaving the field, so deleting key by key does not pass through 578, 57 and 5. A line under the field says it is a Hebrew year (5787 began in September 2026) or that it is still showing the last year. The narration says "a Hebrew year" | `e2e/lessonsP4.spec.ts`: two tests that delete and type with the keyboard, desktop and phone; `overlays/lessonText.test.ts` |
| S1 Lesson 7, the Moon-alone ribbon ran out of the chart | One dot a year, drawn only inside the chart, clipped | picture checked by hand |
| S2 Lesson 10 rows squeezed into a 5 rem column | Text rows use their own `.lesson-row` (whole width, bar under the sentence) in Lessons 7–10 | picture checked by hand |
| S3 The siman reordered the English sentence | Isolated (U+2068 … U+2069) | picture checked by hand |
| S4 Raw ISO dates | Every lesson panel date is written for the language ("12 September 2026"); before 15 October 1582 it says "(Julian calendar)", and years before the common era say BCE | `lessonText.test.ts`; e2e reads "12 September 2026", "30 September 1989" and "(Julian calendar)" |
| S5 "A gate taken out" tagged Real data | Tagged Model (`hud.why.gateRemoved`) | `lessonText.test.ts` |
| S6 "זוג A" in Hebrew | Letters from i18n: א׳, ב׳, ג׳ | `lessonText.test.ts` |
| S7 No Hebrew run-through of Lessons 4–10 | One test per lesson, taps alone, Hebrew, both projects, no page error | `e2e/lessonsP4.spec.ts` |
| S8 "the night of Wednesday 8 April" | "the evening of Tuesday 7 April 2037, as the night of Wednesday begins", the date computed, with a new check `calendar.tekufahCivil(5797, 2) = 2037-04-07` in Lesson 9 | lesson checks |
| S9 Gate declared with a red typecheck | Each command's exit status is read; the gate claim rests on the finished GitHub run on the head | process |

Remarks: R1 (U4's far-climb frame test, one frame step of margin) goes to Phase 4b with the picture work, no bound changed; R2–R4 noted for Phase 4b. The Lesson 10 ribbon round the orbit also goes on Phase 4b's list. 8 new and 2 changed strings since the owner's approval are listed at the end of `docs/HEBREW-REVIEW-PHASE4.md`.

## Phase 4 gate (ARCHITECTURE 12.5)

Phase 4 stops here for Fable's audit. Do not merge before Fable's GO and one finished green GitHub run on the final head.

| Hand-over | State | Where |
|---|---|---|
| Lessons 4–10, each with every stated number a CI check | Done | `content/lessons/04-…10-`, `modes/learn/calendarChecks.ts`, `lessonsP4.test.ts` |
| Bridge beats 4a (L5), 5a and 5b (L7), 5a (L9), 2a (L10, as a panel: P4-A1), 6 on the ladder (L10) | Done | the lessons; `overlays/lessonPanels.tsx` |
| One lesson list, Prologue and Lessons 1–10 (P4-A2, owner) | Done | `content/lessons/index.ts`; guard `REPLACED_P4` |
| Each lesson's end offers its Journey (STORYBOARDS 7.5) | Done | `modes/learn/offers.ts`, `LearnPanel.tsx` |
| Each lesson by taps alone, desktop and phone, English; Hebrew screens looked at by hand | Done | `e2e/lessonsP4.spec.ts` |
| New Hebrew listed | 311 strings, all approved by the owner (10 Dec, 03:26 UTC) | `docs/HEBREW-REVIEW-PHASE4.md` |
| Halachic review of the lesson text | Approved by the owner (10 Dec, 03:26 UTC) | `docs/HALACHIC-REVIEW-PHASE4.md` |

**Checks, 10 December 2026 ~03:05 UTC:** lint, typecheck, 2,185 unit tests, guard (155 test files on `main`, 160 here; no test deleted or loosened; frozen paths unchanged), end to end 429 passed and 57 skipped (41.6 minutes; `PW_CHROMIUM_PATH=/opt/pw-browsers/chromium`). Correction: the typecheck had in fact failed since step 5 (an unexported `MoonName` import and a translation-function type); my runs piped `pnpm -s typecheck` through `tail`, which hid the exit code. GitHub caught it on the first run; fixed in the next commit, typecheck now exits 0 (types only, no behaviour change).

**Approved by the owner (10 Dec, 03:26 UTC):** the 311 Hebrew strings and the halachic review list (STORYBOARDS points 1, 3–10, and its five findings as the lessons now word them). **P4-A3 decided by the owner (10 Dec, 03:29 UTC):** Phase 4b after this gate, its own pull request and audit, for U2-AUDIT O1 and U2-A22. Known gaps: Lesson 10 beat 6 does not draw "the calendar ribbon wound round the Earth's orbit"; Hebrew is not covered by an end-to-end test of its own for Lessons 4–10 (the lesson tests check both languages' strings exist and fit 45 words).

## Phase 4 build plan (Lessons 4–10)

Started 10 December 2026 on branch `claude/project-thread-i51h7f`, from `main` at `b770b44` (U4 merged), with Fable's U4 re-audit addendum merged in (`fc45c2a`, from `be5e270`). Its pull request stands in for `phase-4`. It merges after Fable's GO and one finished green GitHub run on the final head (owner's standing instruction).

What Phase 4 hands over (ARCHITECTURE 12.5): Lessons 4–10; the Journeys as their phases ship (all seven shipped in U2–U4: here each lesson's end offers its Journey, STORYBOARDS 7.5); the halachic review of the lesson text (the owner's, from `docs/HALACHIC-REVIEW-PHASE4.md`). The bridge beats of STORYBOARDS 7.3 for Lessons 5, 7, 9 and 10 are built with their lessons, since U2–U4 have shipped.

**Numbers checked before planning.** Every number of STORYBOARDS 3 for Lessons 4–10 was recomputed on 10 December 2026 from the engines (`packages/calendar`, `packages/ephemeris`): all hold. Noon altitudes 34.81° and 81.66°, day lengths 10.07 h and 14.22 h, perihelion 3 January 2027; molad Tishrei 5786 Monday 18 h 187 (zaken), 5788 Friday 0 h 572 (ADU), 5789 Tuesday 9 h 368 plain (GaTRaD then ADU, Thursday), 5766 Monday 16 h 876 after a leap year (BeTUTaKPaT), next 6013; without GaTRaD 34 years of 356 days in 5001–6000, without BeTUTaKPaT 6 of 382; 14 keviyot in years 1–6000; 12 months 354 d 8 h 876 p, Shmuel's year less that 10 d 21 h 204 p; Birkat HaChamah 5741, 5769, 5797 at Wednesday 0 h; the 2037 equinox 20 March, Shmuel's tekufah 18.37 days after it, about a day in 128 years; Pesach 26 March–25 April (5761–5860), 31 March–30 April (6761–6860), 9 April–8 May (8761–8860); true new Moon minus molad −0.69 h (4938–4947) and −2.08 h (5780–5789).

Each step is its tests in one commit, then its code in the next. Every number a lesson states is a `check`; every new string is in both languages and listed in `docs/HEBREW-REVIEW-PHASE4.md`.

| Step | What |
|---|---|
| 0 | U4 re-audit addendum merged; this plan and the flags |
| 1 | The check runner for Lessons 4–10 (`modes/learn/calendarChecks.ts`): the gates removed, the keviyot, the jar, the tekufot, Birkat HaChamah, tal u'matar, Pesach's range, the rulers; noon altitude, day length, perihelion, the equinox gap, the evening for Pair C |
| 2 | Lesson 4 "Beit Din and the witnesses": the map and the witnesses' road, the court with three pairs (sketches from `ephemeris.crescent`), Mekudash, the beacons and the messengers (Illustration) |
| 3 | Lesson 5 "The year of the Sun" with bridge beat 4a (Mars's tilt): the stick and its noon shadow through a year, the four tekufot on the orbit, the nearest point, the tilt Model, three rulers, the four tekufot of 4930 on the chalakim clock |
| 4 | Lesson 6 "The year of the Moon": twelve months along the orbit, the calendar ribbon, 33 years, the verse, the thirteenth-month game |
| 5 | Lesson 7 "The secret of the leap year" with bridge beats 5a and 5b: the jar, 235, the leftovers, the calendar designer (`physics.calendarLab`, Model), the three signs, three ribbons over 100 years |
| 6 | Lesson 8 "The fixed calendar": the Rosh Hashanah machine, a gate removed for a thousand years, the year lengths, the fourteen keviyot, a year of the learner's choice |
| 7 | Lesson 9 "Birkat HaChamah" with bridge beat 5a: the week wheel, 1981, 2009, 2037, Shmuel's tekufah against the equinox, tal u'matar |
| 8 | Lesson 10 "The long view" with bridge beat 2a (P4-A1) and beat 6 on the scale ladder: four rulers, Pesach's date over 3,000 years, the molad against the true new Moon, the closing statements |
| 9 | Each lesson's end offers its Journey (STORYBOARDS 7.5); end to end: each lesson by taps alone, both languages, phone; Hebrew listed; `docs/HALACHIC-REVIEW-PHASE4.md`; STATUS at the gate; pull request for Fable's audit |

**Progress.** Step 0 done. Step 1 done: `modes/learn/calendarChecks.ts` (with `sunNoon`, `dayLengthHours` and `perihelion` in `packages/ephemeris`); the sky's year is Laskar's mean tropical year (365.242188 days in 2026) and the sky's month the mean synodic month (29.530588853), both cited in the file. Pair C's evening is the one after 29 Kislev 5787 (9 December 2026): a witness comes only for the 30th night, and that evening's first longitude is 6°51′, not seen by the calculation; the storyboard's "6°" reads "7°". Step 2 done: Lesson 4, seven beats; the map, the court's sketches, the beacons and the messengers are Illustrations (`hud.why.*`); a press with action `reveal` lets a panel draw its next part; a source may name a folio of the Gemara ("59b"); a source's reference is isolated left to right so "2:2–4" keeps its order in Hebrew. Step 3 done: Lesson 5, six beats with bridge beat 4a (Mars) and a hand-over beat ("spring", Devarim 16:1). Finding: STORYBOARDS says the noon Sun climbs "from 35° in Tevet to 82° in Tammuz"; 21 December 2026 is 11 Tevet 5787, but 21 June 2027 is 17 Sivan, so the narration names the dates. Each press of "Next month" moves the clock to Jerusalem's noon 30 or 31 days on (`next-noon`); the noon shadow panel reads the clock. The tilt slider is a Model panel (P4-A4, `physics.tiltModel`, without refraction); on the ground the Moon drawn ×3 makes the tag Illustration (weakest wins), and the e2e test finds the Model in the honesty list. The orbit diagram is an Illustration (not to scale). Step 4 done: Lesson 6, five beats and a hand-over ("seven"). Twelve presses of "Next new Moon" step the clock through the true new Moons from Tishrei 5787 (`next-new-moon`). The ribbon (a calendar of the Moon alone) and the leap game are Models (`overlays/leapGame.ts`: the sky's mean year and month, spring as the quarter from the March equinox, starting at Pesach 5777, 22 days after the equinox); the game's "Show the calendar's way" plays the calendar's own seven leap years (5778–5796) and Pesach stays in spring. The game is played with the panel's own buttons; the beat itself moves on with Next. Step 5 done: Lesson 7, seven beats with bridge beats 5a and 5b and a hand-over ("day"). The jar of nineteenths starts with one nineteenth (Rambam 6:11) and gives 3, 6, 8, 11, 14, 17, 19, ending where it began; started empty it would give 9 for 8 (checked). The leftovers on the three rulers: Rav Ada nothing, Shmuel 1 h 485 chalakim, the sky about 2.1 h. The calendar designer (Model, `calendarLab` with the sky's mean year and month) shows 1, 2, 3, 8, 11 and 19 years and names 334 as the next better cycle; in beat 5a it shows Mars with Deimos and Saturn with Titan from `world/calendarHere.ts` (the numbers of JOURNEYS 5), in 5b the Moon's own days (235 in 19 years). The three signs are an Illustration; the tekufah sign shows Shmuel's tekufat Nisan 5787 (8 April 2027) beside Pesach (22 April 2027). Three ribbons (Model): from 5787 to 5886 the Hebrew Pesach falls 7 to 37 days after the March equinox, the Moon-alone calendar's laps across, the Sun-alone calendar's stays put. Step 6 done: Lesson 8, six beats. The Rosh Hashanah machine (`rh-machine`) runs `roshHashanah` of packages/calendar and lights the gates it names; beat 1 runs 5787 (A12), beat 2 one year per gate (A13, A11, A14, A9; BeTU TaKPaT in 5766 and next in 6013), the last beat takes any year from 2 to 9999. A gate taken out for 5001–6000 (`gate-removed`): without lo ADU Yom Kippur on Friday 177 times and Sunday 140, Hoshana Rabbah on Shabbat 146; without GaTRaD 34 years of 356 days; without BeTU TaKPaT 6 of 382; with all four none. The fourteen keviyot are drawn by their simanim (Rosh Hashanah's day, ח/כ/ש, Pesach's day), and the set the engine gives for years 1–6000 is the Tur's list (OC 428), tested. STORYBOARDS' beat 2 text gives BeTU TaKPaT's molad as 16 hours 876 (right for 5766); the panel shows each year's molad, the narration names the gate only, to stay within 45 words. Step 7 done: Lesson 9, six beats with bridge beat 5a and a hand-over ("slow"). The wheel of the week (`week-wheel`) runs 4 years (5 days on, same hour) and then 28 (35 days, home); the tradition that tekufat Nisan of year 1 fell at the start of Wednesday night is checked as Shmuel's count gives it (4-0-0). "Next blessing" moves the clock to a quarter of an hour after sunrise in Jerusalem on 8 April 1981, 2009 and 2037 (`birkat-morning`; `sunrise` added to packages/ephemeris). Shmuel's tekufat Nisan 2037 is 18.4 days after the equinox of 20 March, and the gap grows 0.98 days per 128 years. Bridge 5a: the designer counting the Earth's days in its year (Model): 365/1, 1461/4, 10592/29, 12053/33, 46751/128. Tal u'matar: 4 December 2026, 5 December 2027, 4 December 2028; 5 December 2100 and 6 December 2103 (T1–T3). Step 8 done: Lesson 10, six beats with bridge beat 2a. Four rulers: Shmuel 11.25, Rav Ada 6.67 and the civil year 0.45 minutes longer than the sky's year (2026); Rav Ada's a day in 216 years. Pesach's civil range 26 March–25 April (5761–5860), 31 March–30 April (6761–6860), 9 April–8 May (8761–8860). Bridge 2a as P4-A1 recommends: a Model panel (`pole-circle`) from SPEC-SKY 7's precession, three presses to Thuban, Polaris and Vega, checked against PRE-11…13 with the vectors' own tolerances, from the vectors' own star rows (`REF_STARS`, now exported by packages/sky); the app's star file (float32) puts Polaris 0.00014° off, outside PRE-11's 0.0001, so it is not used for these checks. Finding: STORYBOARDS' "2796 BCE" is the astronomical year −2796, which is 2797 BCE; the narration says 2797 BCE (for the halachic and wording review). The molad against the true new Moon: −0.69 h for 4938–4947, −2.08 h for 5780–5789, the molad's month 0.46 s longer. Beat 6: a beat may show the scale ladder (`scale-ladder`, a new kind of overlay, `UI_OVERLAYS`), placed below the lesson panel; the learner climbs and comes back down themselves. Not built: "the calendar ribbon wound round the Earth's orbit" (STORYBOARDS beat 6); the narration does not mention it. P4-A2 done (owner chose "Yes, update the one line", 10 Dec 2026 02:06 UTC): `LESSONS` is now the Prologue and Lessons 1–10; the pinning test has two lines (ids and numbers), both updated and recorded as `REPLACED_P4` in `tools/guard-lib.js`, with a guard test. So that Lessons 4–10 pass Phase 3's lesson tests unchanged, `CHECKS` is now every check a lesson may use (Phase 3's, the calendar's, the Journeys'), and Lesson 10 cites the Rambam's chapter 17 by chapter only (PHASE3-AUDIT S7).

Flags for the owner:

- **P4-A1: Lesson 10's bridge beat 2a needs deep time, which a lesson may not use.** STORYBOARDS 7.3 turns the deep-time dial in Lesson 10; ARCHITECTURE 7.6 (higher) says a lesson about the calendar may not use deep time, and the schema refuses it. Recommend: the pole's slow circle drawn as a panel computed by `packages/sky`'s precession (Model), turned by the learner, with checks `PRE-11`…`PRE-13` as written; the sky behind does not move. No schema change.
- **P4-A2: Lessons 4–10 join the one lesson list.** `lessons.test.ts` pins the list to the Prologue and Lessons 1–3, so one `expect` line changes (asked of the owner on a card, as U4-A6 was). Recorded for the guard as its own list.
- **P4-A3: work owed to "Phase 4" from earlier phases.** U2-AUDIT O1 (Journey 1's beam, stopwatch and light meter; Journey 2's second picture and shadow cones; Journey 3's lap counter and Pluto) and U2-A22 (the eye adapting to the computed sky, with the exposure constants of ARCHITECTURE 5.5 set again). Neither is in ARCHITECTURE 12.5's Phase 4 hand-over. Recommend a short Phase 4b after this gate, its own pull request and audit, so the lessons are not held by picture work. **Owner chose this, 10 Dec 2026, 03:29 UTC.**
- **P4-A4: the tilt slider (Lesson 5 beat 4) and the calendar designer (Lesson 7 beat 5) are panels, tagged Model.** The toy model of ARCHITECTURE 7.5 ships in Phase 6; until then these two beats compute their pictures in the panel from the same formulas (the designer from `packages/physics`'s calendar lab, which exists).

## U4 audit and fixes

Fable audited pull request 12 at `3f67a93`: NO-GO, three blockers, five should-fixes (docs/audits/U4-AUDIT.md, merged into this branch at `040ebe7`). Under the owner's standing instruction all of it is taken. Each fix has its tests first, in their own commit, seen to fail before the code.

| Item | What was wrong | Fix | Tests |
|---|---|---|---|
| **B1** frames out in the Galaxy and beyond were far slower than near the Earth on GitHub | The galaxies and the Milky Way were placed on the CPU every frame (87,581 and up to 250,000 points), the star sky remade every frame, and the barycentric states worked out again for each body | The eye is a uniform: the GPU places each galaxy and particle (`materials/galaxies.ts`, `milkyWay.ts`). The CPU picture (cut, brightness scale, sky for picking) is remade at rest or at most every 250 ms (`REMAKE_MS`), and a tap remakes it first. Only the tier's galaxies are sent. The star sky is remade at most every 100 ms while moving. GitHub's run at `214ac62` passed on the desktop and failed on the phone going down (far part 183 to 200 ms a frame against a bound of 167): with frames slower than the interval every frame was a remake, so each remake now also waits 8 frames (`REMAKE_FRAMES`; stars 4). The run at `dc7772c` still failed there (183 ms against 167): the galaxies and the Milky Way sized their points for min(devicePixelRatio, 2) while the canvas is drawn at the tier's cap (low 1.25), so on a phone each point was up to 1.6 times too wide. They now take the renderer's own ratio; here the phone climb runs 33 ms far up and far down. Barycentric states are remembered per moment (`packages/ephemeris` `memo.ts`) | `farFrames.test.ts`: no per-frame remake, per-update cost bounded. `e2e/ladderFar.spec.ts` (R6): the far part of the climb held to the tier's target frame time whenever the Solar System part of the same climb meets it, else to twice that part; `farFrames.test.ts` "on a slow machine" with a 300 ms clock; `pixelRatio.test.ts` |
| **B2** Journey 7 asked about a stripe the picture did not show | Galaxies drawn at 2 px and a third of full strength; a 45° view mostly filled by the stripe; the panel over half the far side | With the Journey's `galaxies` overlay on, each galaxy is a warm soft blot (5 to 14 px, at least 0.6 opacity), unlike any star. Beat 2 is a 60° view and beat 3 a 70° view looking higher (az 150°, alt 40°), so sky shows on both sides of the stripe | New `e2e/galaxyStripe.spec.ts` (in `e2e-pictures`), low, mid and high, desktop and phone: lit galaxy pixels (the frame less the same frame with the galaxy file blocked), sorted by each pixel's galactic latitude from the view (`data-galaxy-pole`), clear of the panel. North and south of the stripe each at least one sampled pixel in 60 lit; the stripe (\|b\| < 5°, where the map is empty; between 5° and 10° it thins) under a third of that. The test first counted \|b\| < 10° as the stripe; the first run showed the map thinning but not empty between 5° and 10° (2MRS stops at 5°), so the stripe is counted where the map is empty, before the code was settled |
| **B3** constellation lines shot out of the Sun across every far view in Explore | A star of unknown distance is a fixed direction, so from far out a line from the Sun ran toward it | Explore's figures fade out between 200 and 1,000 pc from the Sun (`FIGURE_FADE_PC`); away from home (past 0.1 pc) no segment is drawn to a star of unknown distance (`seenSegments`) | `constellationFade.test.ts`; `e2e/figuresFar.spec.ts`: figures on screen from the hilltop, none from above the Galaxy |
| **S1** the Milky Way went out during the climb | U4-A4's rule | Fable's view taken: in Explore the glow is drawn wherever the stars are, in Orbit and Fly as well as standing; never in the Calculator; in the lessons as before (`milkyWayAllowed`) | `galaxySky.test.ts`; `e2e/milkyWayClimb.spec.ts` (100,000 km above the Earth, 668 AU out) |
| **S2** the honesty list named things not on screen | The Earth's air listed from 26,700 light-years; under deep time the Sun listed as Real data while its place on the lap is a Model | The Earth's air is listed only when the Earth is at least `RIM_MIN_PX` across on screen. Under deep time with the lap drawn the Sun is listed as a Model (`hud.why.sunLap`, new string). The Milky Way is listed only when some of its lit particles lie in the view (`GalaxyLayer.seenCount`, counted again when the view rests), not when they are anywhere on the sky. "Your eyes adjusting" is kept: the adjustment changes the whole picture's exposure while it runs, so it is on screen; it clears in seconds | `honestyFar.test.ts`; `milkyWaySeen.test.ts` |
| **S3** no U4 picture tested on mid or high | | Journey 6 centre and above, Journey 7 wedges on mid and high; Journey 7 beats 2 and 3 on low, mid and high (B2) | `e2e/galaxyStripe.spec.ts` |
| **S4** "the night after the new Moon" had no check | | Dropped, in both languages (the Hebrew said "after the molad", a different claim) | words test unchanged |
| **S5** "of the galaxies drawn" | | "of the galaxies in the map" (en and he) | |

**CI.** On `d757ce9` guard, check and e2e passed on GitHub; `e2e-pictures` passed every measurement but timed out three high-tier tests (software drawing at a frame every few seconds). Time only: Journey 7's picture tests may take 10 minutes, the waits for a beat 150 s, and the other U4 pictures run one beat per test.

**U4-A9 (owner, 9 December 2026, 22:24 and 22:28 UTC, two cards).** With S1 the opening view shows the Milky Way, so its tag reads Model at any date. Two lines of the U1 test "labels data far from today as approximate" (`app.spec.ts`) changed: the tag on opening now expects Model, and after the date is set to 1178 the honesty list (opened by a new click line) must read "Real data, approximate: Earth, … Moon". Recorded as `REPLACED_U4_OPENING` in `tools/guard-lib.js`, with its own guard tests; the Phase 3 guard test that pins those lines reads the file with U4-A9 undone (as for U4-A6).

Flags after Fable's views: **U4-A4** done as Fable put it (S1). **U4-A7** stands as built. **U4-A8**: measured, see B1; the owner's check on a real phone in the Vercel preview stays worth doing before public release and does not hold the merge.

## U4 gate (ARCHITECTURE 12.5)

**U4 is at its gate**, on branch `claude/project-thread-m67olf`, for Fable's audit. Claude does not merge it; it merges after Fable's GO and one finished green GitHub run on the final head (owner's standing instruction).

| Hand-over item (U4 build plan) | State | Where |
|---|---|---|
| 1 `packages/sky` the Galaxy (frame, the Sun's place, speed and lap); GAL vectors | Done | SPEC-SKY 17, `sky-galaxy-vectors.json`, `packages/sky/src/galaxy.ts` |
| 2 The galaxy catalogue (2MRS, Cosmicflows-4, Local Group), licences in the manifest | Done (U4-A2, A3) | `data/build/galaxies.ts`, `apps/web/public/data/galaxies/` |
| 3 The Galaxy and cosmic layers: the Milky Way from inside and outside, the galaxies from anywhere, the stripe left empty and named, a galaxy's card | Done (U4-A4) | `render/layers/GalaxyLayer.ts`, `CosmicLayer.ts`, `e2e/galaxy.spec.ts` |
| 4 The ladder to the observable universe; one unbroken flight out and home (T-F5) | Done (U4-A5, A8) | `world/ladder.ts`, `ladderFar.test.ts`, `e2e/ladderFar.spec.ts` |
| 5 Journeys 6 and 7, every number a check | Done (U4-A6, A7) | `content/journeys/j6-*`, `j7-*`, `galaxyJourneys.test.ts`, `e2e/galaxyJourneys.spec.ts` |
| 6 Credits complete; picture tests in their own CI job; Hebrew listed | Done | `ui/credits.ts`, `.github/workflows/ci.yml`, `docs/HEBREW-REVIEW-U4.md` |
| Owed from U3: R1, R2, R4, R5, the star link, the J5 race | Done (U4-A1) | steps 0–2 above |

### Checks, as run on 9 December 2026 at the gate

- `pnpm lint`, `pnpm typecheck`: clean. Guard: no test deleted or loosened, frozen paths unchanged (130 test files on `main`, 147 on this branch). Old test lines changed only as U4-A1, A5 and A6 record, each in its own guard list with its own guard test.
- `pnpm test`: 1,844 tests in 117 files pass.
- End to end, desktop and phone, the whole suite in one run: 373 passed, 51 skipped (desktop-only tests on the phone project and phone-only on the desktop), 0 failed, in 30.1 minutes. On GitHub it now runs as two jobs, `e2e` and `e2e-pictures`.
- New Hebrew: 55 new strings, none changed, in `docs/HEBREW-REVIEW-U4.md`; none approved yet.
- For the owner: the Hebrew; U4-A4, A7, A8 (recommendations given). U4-A5 and A6 were decided by the owner.
- Known limits: Journey 7 beat 1 has no switches for each line, and beat 5 states the counts instead of counting with the telescope (JOURNEYS.md notes both); the frame rate is unmeasured here (U4-A8).

## U4 build plan (Galaxy and beyond)

Started 9 December 2026 on branch `claude/project-thread-m67olf`, from `main` at `f6d919b` (U3 merged). Its pull request stands in for `u4`. It merges after Fable's GO and one finished green GitHub run (guard, check, e2e) on the final head (owner's standing instruction).

**Time box.** None is set for U4 in PLAN, ARCHITECTURE or UNIVERSE-PLAN. As in U2 and U3, STATUS says after each step how far the work has got.

| Step | What | Hand-over item |
|---|---|---|
| 0 | Owed from U3: Fable's last two U3 audit addenda onto the branch; the Journey 5 tier test's race (U4-A1) | — |
| 1 | Owed from U3, the catalogue: R1 (about 130 faint stars in both trees, with Fable's wider net as a test on the built files) and R4 (HYG 82472) in **one** rebuild of the star tiles (star-files rule) | — |
| 2 | Owed from U3, the app: R2 (Journey 5 on an upright phone: the figures clear of the lesson panel, and the phone test counts only what is clear of it); R5 (Journey 4 "acen" to "turn": a move between two beats at one place is a turn in place); a link beside a star (U3-A4, A8: `focus=star:<source>:<id>` that waits for the tiles, with its distance) | — |
| 3 | SPEC-SKY: the Galaxy's frame (the north galactic pole and the zero of longitude, confirmed against the published definition, JOURNEYS 7), the Sun's place and speed round the centre (sourced), the Sun's lap; new vectors `GAL-*` in their own file, the 108 and RAD untouched | 1 |
| 4 | `data/build/galaxies.ts`: the 2MASS Redshift Survey and Cosmicflows-4 (VizieR, pinned by hash), merged once per galaxy, Cosmicflows-4's distance where it has one, else redshift at H₀ = 70; the Local Group table (McConnachie 2012, sources in the file); `catalog.countInBand`; licences in the manifest | 2 |
| 5 | The Galaxy layer: the seeded Milky Way model (bar, bulge, four arms; Model) drawn from inside (the band on the sky) and outside; the Sun's path round the centre under deep time (Model); the HUD "above the plane of the Milky Way" | 1 |
| 6 | The cosmic layer: the galaxies from anywhere, the Local Group named, the zone of avoidance left empty and labelled "Not mapped here"; picking a galaxy, its card | 2, 3 |
| 7 | The scale ladder complete: `LAD-centre` lit, the far rungs computed (nearest large galaxy, the cosmic web, the observable universe) and lit; Orbit and the climb out to them; one unbroken flight from the hilltop to the cosmic web and back, its place continuous through every frame change (T-F5), at the frame rate of section 11 | 3, 4 |
| 8 | Journeys 6 "Inside the Milky Way" and 7 "Where the galaxies hide", every number a check (the galaxy counts from `countInBand`) | 5 |
| 9 | The attribution page complete (Credits from the manifest); the mid and high picture tests in their own CI job (Fable's U3 note); STATUS at the gate; new Hebrew in `docs/HEBREW-REVIEW-U4.md`; pull request for Fable's audit | 6 |

**Progress.** Step 0 done (6c9152d): `docs/audits/U3-AUDIT.md` now has Fable's second re-audit and the note on 32533cb; the patch saved at the U3 merge is applied to `e2e/starTiers.spec.ts` (lines, ghosts and rings polled in one predicate, bounds unchanged). Step 1 done (4fccf85 tests, edfc47b): one rebuild of the star tiles. R4: a Hipparcos pair whose distances differ by more than 1.5 times, fainter than 6.5 from the Sun, is kept from Gaia and its HYG row leaves HYG's tiles (233 stars, HYG 82472 among them: its Gaia star is 2.3″ away at 62.8 pc and has no Hipparcos number in Gaia's cross-match, so the pair is also found by place within 5″ and 0.15 mag); a planet host that moved is re-pointed to its Gaia star (HD 80606). R1: Fable's net, a Gaia star within 5″ and 0.15 mag of an HYG star, or within 60″ with distance within 20% and 0.3 mag, is now a match. Fable's re-audit asked for a net out to 115″; the existing tests (60″ and 15%; a 2.5″, 0.2 mag pair kept apart) pin those limits, so the net stops at 60″ and the tests on the built files use the same net (with the two real pairs named as before). A place match (3″, 20%) now also needs the magnitudes within 1 where both are known: a faint companion had taken HYG 118518's row. With it about 790 Gaia stars more are kept; they are mostly real fainter companions (median 3.4 mag fainter than the HYG star beside them). Built: HYG 109,236 stars in 322 tiles; Gaia 308,359 kept in 1,425 tiles (17,289 matched by number, 5,233 by place, 886 of those by the nearby rules, 233 kept from Gaia over Hipparcos's distance). Step 2 done (67fd2a5, ac1ad23 for R5; e8d18af tests, 21f5558): R5, out among the stars "Show me" toward the Sun turns in place (it flew to Jerusalem and back, the five light-years Fable saw); the e2e test samples the HUD 40 times during the turn. R2, in a lesson the view is framed into the band the panel leaves clear (`world/framing.ts`: the field of view widens until that band holds three quarters of it, at most 100°, and the view tilts so the faced direction sits at the band's centre); `data-figures-clear` counts only figure points in that band, and a new phone test per Journey 5 beat asks for every line, ghost and ring there. The framing unit tests were written alongside the code, not first. The star link (U3-A4, A8): a point beside a star is written in LOCAL at full precision (the star's SYS frame cannot be named in a link), with the Orbit's distance as a new v2 field `pd` (metres); `e2e/stars.spec.ts` flies to Sirius, opens the link in a new page and finds itself 1.583 AU from Sirius. Step 3 done (7814d3b tests, 515efe9): SPEC-SKY 17 and GAL-01 … 13 in `sky-galaxy-vectors.json` (`sky_ref.py --galaxy`); the 108 and the RAD vectors are unchanged. The pole of the Galaxy is confirmed: the Hipparcos Catalogue's three angles, as ERFA's `eraIcrs2g` gives them with its matrix (GAL-01 agrees to 1e-11), so the `J7-` numbers stand (GAL-06 … 08). The frame tree's "Sgr A*" direction is the zero of galactic coordinates (GAL-03); Sgr A* is 0.07° from it (GAL-04); comment corrected. The Sun's speed and lap from Bland-Hawthorn & Gerhard (2016): R0 8.2 kpc, Ω 30.24 km/s/kpc, 248 km/s, a lap of 203 million years (a circular orbit at R0: 212), quoted as "about 200 million years", Model. `packages/sky/src/galaxy.ts`. Step 4 done (e98ea81 tests, fe2f828): `data/build/galaxies.ts` reads 2MRS (44,599), Cosmicflows-4 (55,877) and McConnachie's Local Group table (102 rows) from the VizieR mirror, each pinned by the SHA-256 of the table without VizieR's dated header. Merge (`packages/catalog` `mergeGalaxies`): the Local Group table first (it replaces catalogue rows within 2′ or twice the half-light radius moving under 1,000 km/s: 69 rows); then 2MRS with Cosmicflows-4 by place, within 10″ always and within 60″ when the speeds agree within 1,000 km/s, closest first, one to one (11,846 pairs); Cosmicflows-4's distance where it has one, else redshift at H0 = 70; 1,065 2MRS rows with no redshift and 16 not receding are left out. Result: 87,581 galaxies (1.5 MB, four floats and a byte each), names in `ids.json` (loaded for a card), the Local Group's details in `local-group.json`. Fewer than 30 close pairs remain (real pairs such as HIZSS 3A and 3B). Within 10° of the galactic plane, 17% of the sky, lie 2,927 of them (3.3%). `countInBand` and `countInCone` for Journey 7. ARCHITECTURE 9's "hand-made table of about 80" is McConnachie's 101 (the Milky Way itself left out).

Step 5 done (54099c3 tests, 644df76): the Galaxy layer. A seeded Milky Way model (bar, bulge, four arms; scale lengths from Bland-Hawthorn & Gerhard 2016; Model), drawn as directions from the eye in GALAXY: from home the band on the sky, from outside the whole disc. Past 1,000 pc from the Sun home is marked and the Sun's lap round the centre drawn; under deep time the Sun moves along it. The HUD out in the Galaxy reads "N light-years from the Sun, M above the plane of the Milky Way". Where the glow may be drawn is U4-A4. Step 6 done (36e8842 tests, aa9a80d): the cosmic layer. The 87,581 galaxies drawn from the eye's place in COSMOS, their brightness from 2MRS Ks; the Local Group named; "Not mapped here (hidden behind the Milky Way)" labels the empty stripe; a galaxy can be tapped for Fly to and a card (distance, from the Sun, how the distance is known, brightness). Step 7 done (e69768e tests, 95f2b6e): the ladder complete. New rungs computed in `journeys_numbers.py`: the Andromeda Galaxy (LAD-andromeda, 2.42 × 10²² m), nine in ten mapped galaxies (LAD-web, 1.12 × 10²⁵ m, the 90th percentile of `galaxies.bin`) and the edge of the observable universe (LAD-universe, 4.37 × 10²⁶ m, Planck 2018's particle horizon; Model, drawn as a ring). Past the stars an Orbit hands over to a free point at the body's place with the eye unchanged, out to 1.5 × 10²⁷ m; the climb from the hilltop rises straight up to 100 km and then orbits; holding the bottom falls home along the Thread and lands standing on the hilltop. One unbroken climb from the hilltop past 10²⁵ m and back, through EARTH, SOLAR, LOCAL, GALAXY and COSMOS, with no jump (worst step under 5%) in `ladderFar.test.ts` and in `e2e/ladderFar.spec.ts`. The tier caps of ARCHITECTURE 11 apply: Milky Way particles 30,000 / 100,000 / 250,000; galaxies drawn 10,000 brightest / 43,533 / all. Frame rate: on this machine's software renderer every frame takes about 50 ms, near the Earth as well, so the e2e test compares the far climb with the near one (median under twice) rather than with 60 fps; the absolute rate needs a real GPU (see the gate). Step 8 done (d292a8d tests, 02e8e2f): Journeys 6 "Inside the Milky Way" and 7 "Where the galaxies hide", eight beats each, from the hilltop and back. Every number is a check in `journeys-numbers.json` (`J6-*`, `J7-*`, computed by `journeys_numbers.py` from the star catalogue, `galaxies.bin` and SPEC-SKY 17); new checks in `modes/learn/galaxyChecks.ts`. A Journey can now name a place out in the Galaxy (`{ ctl: "far", place }`, Journeys only; places computed in `world/farPlaces.ts`), a goal "the Sun passes the centre", and new marks (the galactic equator, the centre, the eye's bubble; the galaxies; the Milky Way on or off). JOURNEYS.md notes what was built differently from its table (beat 4 of Journey 6 is watched from beside the Earth; Journey 7's switches and telescope counting are not built). A body far below a pixel is no longer called "larger than life" in the honesty list (it was, from 40,000 light-years out). Step 9 done: Credits now list the two published models drawn from where no file is shipped (Bland-Hawthorn & Gerhard 2016; Planck 2018), from a `models` list in the manifest; the five specs that force the mid or high tier run in their own CI job, `e2e-pictures` (`e2e/pictureSpecs.ts`, `E2E_PART`), checked by `tests/ci/pictures.test.ts`; new Hebrew in `docs/HEBREW-REVIEW-U4.md`.

Flags for the owner:

- **U4-A1 (taken under the standing instruction, 9 December 2026): the Journey 5 tier test's three reads become one polled predicate.** Fable's note at the U3 GO found the race. The three `expect` lines are recorded for the guard as `REPLACED_U4` in `tools/guard-lib.js`, with a guard test that pins them.
- **U4-A3: the galaxy catalogues' terms.** VizieR's rules: free for scientific and educational use; commercial use is subject to the rules of each catalogue's origin, and the authors are cited. Like Gaia's nearby catalogue (U3-A1), the galaxy files are marked with these terms in the manifest and credited on the Credits page. Nothing to decide unless the app is ever sold.
- **U4-A4: where the Milky Way's glow is drawn.** Out past the Sun's 15,000 AU always. Inside the Solar System only standing on a world in Explore, or in a Journey that asks for it (overlay `milky-way`). Never in the Calculator (its sky is locked, ARCHITECTURE 3.1) and not in the Phase 3 lessons, whose pictures are tested as they are. Recommend keep; the lessons can take it in a later phase with their own picture tests.
- **U4-A5 (owner, 9 December 2026, 18:29 UTC): three ladder test lines updated.** U4 lights the last rungs, so three lines that pinned them dark now pin them lit: `ladderStars.test.ts` (`BUILT` "U3" to "U4"), `ladder.test.ts` (the rung list gains andromeda, web, universe), `thread.spec.ts` (those rungs `toBeEnabled`). Recorded as `REPLACED_U4_LADDER` with its own guard test.
- **U4-A6 (owner, 9 December 2026, 18:52 UTC): Journeys 6 and 7 join the one Journey list.** Two lines updated: `journeys.test.ts` (the JOURNEYS ids, 1–5 to 1–7) and `starJourneys.test.ts` (the player's Journey numbers, 1–5 to 1–7), recorded as `REPLACED_U4_JOURNEYS` with its own guard test. A consequence: U3's guard test checked that U3's form of the first line is in the file; it now reads the file with U4-A6's change undone (one line in `tests/guard/guard.test.ts`, no `expect` changed), so it still checks U3's record and U4-A6's describe checks the line as it is now.
- **U4-A7: Journey 6, beat 6, is tagged Illustration, not Model.** JOURNEYS asserted Model for beats 5 and 6. Beat 6 turns the deep-time dial to its end, 200,000 years, and the engine tags star motion past 100,000 years an Illustration (`STAR_MOTION_MODEL_YEARS`); the weakest item wins, so the tag says Illustration, and the e2e test asserts that (beat 5 is Model). Recommend keep the dial's end (the beat's point is how little the Sun moves in the dial's whole reach) and accept the tag; the other choice is 100,000 years and a new J6-dial number.
- **U4-A8: frame rate.** ARCHITECTURE 11's frame rates cannot be measured here: the software renderer takes about 50 ms a frame even beside the Earth. The test holds the far climb to under twice the near one. Recommend a check on a real phone in the Vercel preview.
- **U4-A2: the galaxy catalogues' host.** CDS in Strasbourg (VizieR, the CDS archive, SIMBAD) has been degraded since a security incident in November 2026. The catalogues are read from the official VizieR mirror at the Center for Astrophysics (`vizier.cfa.harvard.edu`), which serves the same tables; the owner allowed the hosts on 9 December 2026. The download is pinned by its SHA-256 as for the stars.

## U3 build plan (The stars)

Started 9 December 2026 on branch `claude/project-thread-xzhchr`, based on pull request 10's head (`5097462`, U2 step 12, in Fable's re-audit). It is brought up to `main` once pull request 10 merges (a merge, no force-push). Its pull request stands in for `u3`. Claude does not merge to `main`; it merges after Fable's GO and green CI.

**Time box.** None is set for U3 in PLAN, ARCHITECTURE or UNIVERSE-PLAN. As in U2 (U2-A1), STATUS says after each step how far the work has got.

What U3 hands over (ARCHITECTURE 12.5), and where each item is built. Each step is its tests in one commit, then its code in the next.

| Step | What | Hand-over item |
|---|---|---|
| 1 | `packages/sky` complete: the groups `stars`, `motion`, `colour`, `precession` (SPEC-SKY 3, 7, 8) ported from `sky_ref.py`; all 108 vectors pass | 1 |
| 2 | The star-radius rule (ARCHITECTURE 14 item 10): a sourced bolometric correction, R from L and T, added to SPEC-SKY as a new section with new vectors (`RAD-*`); no existing vector changes | 8 |
| 3 | `packages/catalog` (pure: octree keys, the "wanted" rule, tile encode and decode, duplicate matching) and `data/build/catalog.ts` (HYG v4.1 pinned by hash; the Gaia nearby catalogue if U3-A1 allows; names file; `stars/index.json`; manifest with licences and merge counts) | 2 |
| 4 | The tile loader (`apps/web/src/data/`: at most 4 requests, worker decode, memory budget, home file until tiles arrive); the 32 nearest stars on the CPU in float64; `SYS` frames for them; T-F4 and T-F5 run with real stars | 3 |
| 5 | The Stars layer from any point (brightness and colour from the observer's true position, depth bands); picking stars; the star card (JOURNEYS "Star card"); stars without a distance fade out by 10 pc with the HUD count; Fly's home frame extended to `SYS` (U2-A11) | 4 |
| 6 | Deep time: proper motion and long-term precession under the deep-time dial; constellation lines (d3-celestial data, BSD-3) that bend with their stars; tags Model within ±100,000 years, Illustration beyond (SPEC-SKY 3.2); STORYBOARDS 2a's pole-star facts as checks | 5 |
| 7 | Exoplanet systems from the NASA Exoplanet Archive (pinned query, hashed), orbits as data, every picture of a planet Illustration (ARCHITECTURE 9) | 6 |
| 8 | Journeys 4 "The Sun as a star" and 5 "Orion falls apart" (JOURNEYS), every number a check; J1-AlphaCen (left out in U2-A21) now checked | 7 |
| 8b | Fable's follow-ups from the U2 scattering re-audit (owner's standing rule: take Fable's recommendations): R3, Lesson 3's crescent at least a pixel wide on the mid tier, with a test the marker cannot satisfy (done in step 8b); R4, a capped Moon keeps the air's colour (done with step 5's merge: the ceiling is on brightness, `moonTint.test.ts`) | — |
| 9 | The scale ladder's star rungs lit (`LAD-acen`, `LAD-eye`); STATUS at the gate; new Hebrew listed in `docs/HEBREW-REVIEW-U3.md`; pull request for Fable's audit | — |

**Progress.** Step 1 done: `packages/sky/src/stars.ts` (SPEC-SKY 3, 7, 8 from `sky_ref.py`), tests in `vectors.u3.test.ts`; with `vectors.test.ts` all 108 vectors pass (COL-14 as flag U3-A3 says). Step 2 done: SPEC-SKY 3.7 (Flower 1996 bolometric correction with Torres 2010's corrected coefficients; R from L and T; Sun's BC from the same table), vectors RAD-01 … 11 in their own file `sky-radius-vectors.json` made by `sky_ref.py --radius` (the 108 are byte-for-byte unchanged); `starRadius` and `starRadiusTag` (Model 4,000–12,000 K and M_V ≥ −2, else Illustration: Barnard's Star comes out at half its size, Betelgeuse at two thirds). Step 3 done: `packages/catalog` (octree with a root cube 2,048 pc wide and capacity 1,024, stars beyond the cube in one `far` node always wanted; the wanted rule; tile format version 1 with float64 tile centres and 64-bit ids; duplicate match by Hipparcos number, then by place within 3″ and 20% in distance) and `data/build/catalog.ts`. Built: HYG 109,400 stars in 322 tiles (4.4 MB), 10,225 without a distance in `stars/nodist.bin`; Gaia's 331,312 rows (ESA archive TAP, paged by source id, pinned by the SHA-256 of the joined pages), 431 with no G magnitude left out, 17,453 merged by Hipparcos number and 4,717 by place, 308,711 kept in 1,420 tiles of their own (12.4 MB), 6,574 without BP/RP given the Sun-like colour. Gaia rows are carried back from 2016.0 to J2000.0 along their straight lines. Names: one file per HYG tile plus `names/proper.json`. Tests: `catalog.test.ts` (seeded skies, the wanted rule against brute force in seven views), `catalog-lib.test.ts`, `catalog-built.test.ts` (hashes, counts, licences, merge report, the vector stars, brute force from the Sun, Alpha Centauri and 60 pc for both trees). Found on the way: HYG's x, y, z for Rigil Kentaurus differ from its own ra and dec by about 1′; the tiles keep x, y, z as `home.bin` does. From the Sun HYG's tiles hold 8,665 stars to 6.5 by absolute magnitude and distance, where `home.bin` (HYG's apparent magnitude) has 8,714; the 49 sit at the limit within HYG's rounding. Step 4 done: `data/starTiles.ts` (`TileStore`: both catalogues' wanted tiles interleaved by need, at most 4 in flight, decoding in `tileWorker.ts`, budgets 8, 16 and 32 MB by tier, least-recently-wanted dropped first, a failed tile asked again on the next want, HYG alone when the index has no Gaia); `world/nearStars.ts` (the 32 nearest stars in float64 from the loaded tiles, moving on their lines; `SYS:<catalogue>:<id>` frames from `FrameManager.ensureStar`, children of LOCAL in AU; the home frame among the stars: SOLAR, the nearest star's SYS within 15,000 AU, LOCAL to 1,000 pc, GALAXY beyond). T-F4 runs again with the real star nearest 1,000 pc (HYG places none past about 990 pc) and T-F5 with Alpha Centauri A (`nearStars.test.ts`). Found: HYG v4.1 writes Barnard's Star's proper motion in declination as 9,999.99 mas/yr (Gaia 10,362), so its line in the tiles does not reach MOT-02's closest approach; the star is in both catalogues and kept from HYG by the merge rule. The nearStars tests were written alongside the code, not first. Step 5 done: `world/starSky.ts` (the sky of both catalogues' loaded tiles from any point, float64 on the CPU, capped at 20k/60k/120k by tier; stars without a distance fade between 1 and 10 pc; picking; the star card) and `data/starField.ts` (asks for tiles as the eye moves; the home file shows until tiles arrive). Tap a star for Fly to and Card (distance, light's age, colour, temperature, magnitude here and from home, radius with its SPEC-SKY 3.7 tag). Fly to a star stops 200 of its radii out (at least 0.05 AU) in its SYS frame, looking at it; the HUD names the nearest star once you are past 15,000 AU from the Sun ("1.583 AU from Sirius"); the nearest 32 stars count in the eye's adaptation like the bodies (Sirius from 1.6 AU sets the limit near −11.5); a star nearer than 0.01 pc is drawn at least as wide as it is (at most 64 px), and then adds its radius tag to the honesty list (Model, or Illustration for stars outside the rule's range). "N stars hidden: nobody knows how far they are" counts a no-distance star once its faded light no longer shows (the layer's own 0.02 test); my own new test first counted all 206 from 1 pc on and was changed to this before the step was committed. Tests: `starSky.test.ts`, `starDisc.test.ts`, more in `nearStars.test.ts` (Fly to a star, the HUD among the stars, the eye beside a star), `e2e/stars.spec.ts` (tiles at most 4 in flight, honesty list, tap and card on Sirius in English and Hebrew, Fly to Sirius). Step 6 done: deep time (`world/deepTime.ts`: its own writer gate, ±200,000 years, the reach of SPEC-SKY 7's precession; zero and refused while the Calculator holds the clock; the dial in the clock panel; `dy` in the link). It moves the stars along their lines and, standing on the Earth, turns the sky by the long-term precession (the sky of the deep date seen through today's Earth: Vega near the pole in 14,000); planets and moons are hidden and cannot be tapped; the honesty list adds deep time, Model to ±100,000 years, Illustration beyond. Constellation lines: d3-celestial's figures (BSD 3-Clause, pinned by hash, credit from the manifest) tied at build time to the HYG star at each end within 0.3° (`data/build/constellations.ts`: 88 constellations, 893 line ends, 757 stars, 10 of them with no distance and kept as fixed directions), drawn from the eye at the stars' date, so they bend from elsewhere and over deep time (J5-dipper-time, MOT-04: Dubhe to Alkaid 25.709° now, 27.177° in 100,000 years, checked in `constellationLines.test.ts`); on by default in Explore, a checkbox in the clock panel. The HUD now follows JOURNEYS 3.2 among the stars: "4.32 light-years from the Sun, toward Centaurus" (the constellation from astronomy-engine's IAU boundaries, `constellationOf` in packages/ephemeris), and names a star only within its own 15,000 AU. New Hebrew: the 88 constellation names come from d3-celestial's Hebrew list (the zodiac ones are the mazalot: טלה, שור, תאומים …), listed for the owner's review. Known limit: under deep time a star's card and Fly to a star still use today's place of the star (the dial moves what is drawn). Step 7 done: exoplanets from the NASA Exoplanet Archive's Planetary Systems Composite table (`data/build/exoplanets.ts`, query pinned in the script, download pinned by SHA-256, the archive's acknowledgement in the manifest and so in Credits). Hosts are tied to our stars by Hipparcos number to HYG, else by Gaia DR3 id to the Gaia tiles: 1,713 of the archive's 6,476 planets, round 1,175 of our stars (the rest orbit stars beyond the catalogues, mostly Kepler's). A pair that HIP does not split (HD 133131 A and B, HD 41004 A and B) is one host. The star card lists a host's planets (Real data). Near a host its orbits are drawn at their measured size and shape, tilted as measured when the archive gives a tilt (else 60°), and with the planets placed by their period from a transit time when there is one; the turn about the line of sight, the nearest point and the planet's place otherwise are assumed, so the honesty list adds an Illustration item (ARCHITECTURE 9). Fly to a star with planets stops three of its largest orbits out, so the whole system is in view. Tests: `exoplanets-lib.test.ts`, `exoplanets-built.test.ts`, `world/exoplanets.test.ts`, `e2e/exoplanets.spec.ts` (epsilon Eridani's card and orbit). Step 8 done: Journeys 4 "The Sun as a star" (9 beats) and 5 "Orion falls apart" (7 beats), in `content/journeys/j4-sun-as-star` and `j5-orion`. A new observer cue, `ctl: "space"` (Journeys only, like deep time): a free point in LOCAL so many light-years (and AU) from the Sun toward a star named by its HYG id, or "orion-side", at right angles to Orion's belt and the pole as `journeys_numbers.py` steps; it faces a star or the Sun. The Journeys' stars come from the catalogue the sky draws its figures from (`data/constellations.json`, HYG v4.1), through `world/starCatalogue.ts`; the app hands it in when the file loads, the unit tests from the file (`tests/setup-stars.ts`). Their check functions (`modes/learn/starChecks.ts`: distances, magnitudes from anywhere, the constellation a direction falls in with `constellationInfo` from packages/ephemeris, angles from anywhere and over time, the figure's change for a sideways step, the day whose light arrives) match every J4 and J5 entry of `journeys-numbers.json` with its tolerance, except J5-side-1000 (the beats stop at 500 light-years, listed with the reason). A step's `time.deepYears` now sets the dial (Journey 5 beat 6, 100,000 years, Model) and leaving the Journey puts today back. A tap on a star the beat asks for (`star:hyg:<id>`, or the Sun seen from afar) is the step's goal; its tap alternative turns to face it. J1-AlphaCen is now checked in Journey 1's beat 7, which says "The nearest star is 4.32 years of light away" (one changed Hebrew string). Tests: `starJourneys.test.ts` (as `journeys.test.ts` and `journeyWords.test.ts` hold Journeys 1–3: valid, 6–9 beats from the hilltop and back, checks run and match the JSON, every number in the words a check's), `cues.test.ts` (the space cue), `schema.test.ts`, `e2e/starJourneys.spec.ts` (both finished by taps alone; at Alpha Centauri the HUD reads "… AU from Rigil Kentaurus" and a tap on the Sun meets the goal; 500 light-years to the side reads "500 light-years from the Sun, toward …"; the deep-time beat is on the Model line, gone after Exit). Step 8b done (Fable R3): from the ground, while the young crescent is thinner than 1.5 pixels at its widest, its lit edge is drawn as a line one pixel wide, half a circle round the side toward the Sun, in the colour the lit surface is drawn (`EarthMoonLayer`, `limbShown`). New `e2e/crescentMid.spec.ts` on the mid tier measures what the finding aid's dot cannot give: pixels above the sky along the edge, unbroken (no gap over 12°) over 90° or more. Checked both ways: on the code before the fix it fails (30° and 38°, the dot), with the fix it passes (about 185°) in all four of Lesson 3's evenings. Its threshold is 20 of 255 above the sky, not `lessonTiers`' 40: the autumn Moon, 2.8° up in bright twilight, is drawn faint, as the lesson says it is. Step 9: the ladder's star rungs are built (`ladder.ts`: a star rung is an Orbit about the Sun at its scale, past the 670 AU an Orbit stops at; out there a scroll and the climb move on from where you are, up to 1.5 × 10¹⁹ m; a version 2 link out there reopens there, version 1 links read exactly as before), tested with `litRungs("U3")` in `ladderStars.test.ts`. They are not lit yet: see U3-A5. New Hebrew: `docs/HEBREW-REVIEW-U3.md`.

Flags for the owner:

- **U3-A1 (decided 9 December 2026, 03:04 UTC: use Gaia, kept in its own files): the Gaia licence (ARCHITECTURE 14 item 6).** ESA's Gaia page says free to use with credit "ESA/Gaia/DPAC"; ESA's archive terms say CC BY-NC 3.0 IGO, with commercial use needing ESA's permission. HYG is CC BY-SA 4.0, whose processed files must be shared under the same licence, so the two must not be mixed in one file. Recommended: use Gaia while the site is free, in its own tiles (a star found in both is kept once, from HYG), credited and marked non-commercial in the manifest, so a paid version can drop it with one build switch. The owner chose the recommendation on the decision card.
- **U3-A3: COL-14's input is rounded, its expected value is not.** `sky_ref.py` writes the input as `V_SUN_1AU` rounded to 4 decimals (−26.7421) but computes the expected 126,382 lux from the unrounded −26.742126; the rounded input gives 126,378.7, outside the 1 lux tolerance, in the Python reference too. No expected value was changed. The test runs the vector as it was generated (the Sun at 1 AU, `magnitudeToLux(V_SUN_1AU)`) and checks that the input is that number rounded. This line of the test was written after it first failed, for this reason only. For the owner or the spec's author: either the input should carry more decimals or the tolerance should be 4 lux.
- **U3-A4: a link made beside a star opens the default view.** A star's SYS frame is made at run time from the tiles, and a link may name a point only in a spine frame (U1), so `focus=@SYS:hyg:32263:…` is not read and the default view opens; nothing breaks. Making it reopen needs a star focus id (`focus=star:hyg:32263`) that waits for the tiles, and a distance in the link (U1-A11). Recommendation: build it with step 8 (Journeys start from links), unless Fable says otherwise.
- **U3-A2: HYG has moved.** The HYG repository on GitHub now says HYG lives on Codeberg. The pinned v4.1 file is still served at the GitHub URL in the manifest and its SHA-256 still matches (checked 9 December 2026). Codeberg could not be reached from the build session. The pin stays.
- **U3-A5 (decided 9 December 2026: update them, as Fable recommended; done in the fix pass): two U2 tests pin U2's unfinished state.** `e2e/thread.spec.ts` "the scale ladder: U2's rungs lit, the stars' and the Galaxy's dark …" asserts the Alpha Centauri and naked-eye rungs are disabled, and `journeys.test.ts` "are Journeys 1–3, in order" asserts the list is exactly three. U3 is meant to change both. Until the owner answers, the star rungs stay dark (`BUILT = "U2"`, the flight code is in and tested) and Journeys 4 and 5 sit in their own list, `STAR_JOURNEYS`, which the player lists after the others. Recommended (as U2-A9): update the two lines, recorded for the guard as `REPLACED_U3`, then light the rungs and join the lists.
- **U3-A6: J4-seen-date's civil date depends on the last digit of the distance.** HYG's x, y, z for Alpha Centauri A give 1.32457 pc; its `dist` column, which `journeys_numbers.py` uses, gives 1.3248. The light leaving home 4.3215 or 4.3209 years before 00:00 UT on 12 September 2026 left on 18 May 2022 at 01:30 UT or 17 May at 18:49 UT: either way the evening of 17 Iyar 5782 in Jerusalem. The check states the Hebrew date (equal to the JSON's), and the words name the month only, as JOURNEYS' note on beat 6 asks. No expected value was changed.
- **U3-A7: Journeys 4 and 5 as built, simplified for the audit to judge.** No meter on the Sun and no holding the ladder in Journey 4 beat 2 (the flight goes to 10,000 AU and the words give the four magnitudes); no "Home sky" switch or "As you would see it" switch (beats 5 and 6 state the numbers); Journey 5 has no slider for the sideways step (beats 2 and 4 fly to 20 and 500 light-years), no seven markers on a line of distance (beat 3 views the figure from 1,500 light-years to the side and asks for a tap on Alnilam), and the mazalot of beat 7 are the ecliptic line through the constellation figures rather than lit one by one. Beat order in Journey 5: the 500 light-year step comes before the side view (2, 4, 3 of JOURNEYS), so the flights only go outward.
- **U3-A8: Orbit past 670 AU.** `MAX_DISTANCE_M` (1 × 10¹⁴ m, U1) still bounds an Orbit reached by scrolling from inside it and every version 1 link; the star rungs and the climb reach `STAR_MAX_DISTANCE_M` (1.5 × 10¹⁹ m). U3-A4 (a link beside a star) is still open: it needs a star focus id that waits for the tiles; recommended for U4 or a follow-up, since the Journeys start from their own path and need no such link.

## U3 re-audit and fixes

Fable re-audited pull request 11 at `bde47a3`: B1 and B2 fixed, NO-GO on one new blocker (addendum in docs/audits/U3-AUDIT.md, merged into this branch).

| Item | What was done | Tests |
|---|---|---|
| **B3** beside a star, every frame threw on mid and high and the HUD, honesty tag and link froze | `sameView` (`state/publisher.ts`) compared HUD views with `JSON.stringify`, which cannot write the star's `bigint` id that `hud.where.fromStar` carries. It now writes a bigint as text. The unit test failed with Fable's error before the fix | `publisher.test.ts` "U3 re-audit B3"; `e2e/starTiers.spec.ts` on mid and high at Journey 4 "acen" and "sirius2": the HUD reads "… AU from Rigil Kentaurus" / "… AU from Sirius" and no page error is thrown while the view rests |
| **R3** the gold Thread gave "find the Sun" away | In a Journey step that hides the names (a find step), the Thread waits for the hint too (`threadDrawn(mode, lesson, finding)`) | `thread.test.ts`; `starTiers.spec.ts` (Thread end and Sun's name hidden in "sirius" and "acen") |
| S4 | Fable withdrew the diagnosis (it was B3's frozen HUD); the 4.316 light-year stop stays, as Fable says it may | |

CI note: the first end-to-end run on GitHub to finish on the fix pass (2dc4352, 41 minutes) failed on time, not on any assertion. Pre-existing high-tier picture tests (`lessonTiers`, `moonNight`, `tiers` "at night") passed their checks on retry or timed out at the 60 s limit while taking a screenshot: GitHub's runners draw the high tier in software at a frame or two a second, and U3's 120,000 stars on that tier pushed them over (on `main` they already took 48 s to 1.1 minutes there). The per-test limit on CI is now 150 s (`playwright.config.ts`, time only; locally it stays 60 s). The new `starTiers.spec.ts` Journey 5 "dipper" test on mid counted 5 of 7 lines before the slow flight had landed; it now waits up to 90 s for the count. For Fable to judge.

Recorded, not fixed now (Fable: not blocking):
- **R1.** About 130 faint stars (all fainter than 7.2, most fainter than 11) are still in both trees, nearly all against HYG rows with no Hipparcos number whose distances are rough. Fix in the next catalogue rebuild, with Fable's wider net as a test.
- **R2.** Journey 5 on an upright phone: in beat 1 Orion is behind the lesson panel, in beats 3–7 about half of each figure is; the phone test counts lines under the panel as shown. Fix with the phone layout in U4, and count only what is clear of the panel.
- **R4.** HYG 82472: 3.70 pc in HYG, 62.8 pc in Gaia at the same place and brightness. Look at it with R1.

**The star files (owner, 9 December 2026, 07:06 UTC: Fable's recommendation taken).** The built tiles stay in git under `apps/web/public/data/stars`, hash-pinned in the manifest and tested as built files, with no Git LFS and no download at deploy time. Rebuild only when the catalogue rule changes, and at most once a phase: R1 and R4 go into one rebuild at the start of U4's data work. The build stays deterministic, so a rebuild that changes nothing changes no file. Look again if the data folder passes 100 MB or the repository 500 MB; then move the tiles to a release asset fetched at build time against the pinned hashes.

## U3 audit and fixes

Fable audited pull request 11: NO-GO on two blockers (docs/audits/U3-AUDIT.md, merged into this branch). The fix pass, built test first on this branch; the pull request goes back to Fable and merges only on GO with CI green.

| Item | What was done | Tests |
|---|---|---|
| **U3-A5** (owner, 9 Dec, on Fable's view) | The ladder's star rungs are lit (`BUILT = "U3"`). Journeys 4 and 5 are in the one `JOURNEYS` list. The U2 line `journeys.test.ts` "are Journeys 1–3" now lists five ids, recorded as `REPLACED_U3` in `tools/guard-lib.js`. `thread.spec.ts` "the scale ladder" moves `acen` and `eye` from the dark loop to the lit loop; its expect lines keep their text, so the guard cannot see that change, recorded here. Journeys 4 and 5's numbers that are not measurements join `journeyWords.test.ts`'s list, with the same reasons as `starJourneys.test.ts` | `tests/guard/guard.test.ts` (REPLACED_U3 pinned and honoured), `ladderStars.test.ts` |
| **B1** about 650 stars twice | `matchDuplicates` adds three rules after Hipparcos number and place-and-distance: the same place within 2″ and brightness from the Sun within 0.5 mag whatever the distances; any Gaia star brighter than 6.5 from the Sun (Hipparcos is complete there; such a star is a companion whose light the HYG row holds, or a false source beside a bright one); and, for an HYG star not yet matched, 60″ with distance within 15% and brightness within 0.6 mag, one Gaia star per HYG star, the closest. Rebuilt: by Hipparcos 17,453, by place 5,956 (479 by brightness, 20 naked-eye, 740 nearby), 307,472 kept. Gaia-only stars brighter than 6.5: 79 → 0. Gaia stars inside 25 pc within 30″, 10% and 0.4 mag of an HYG star: 514 → 2, both real pairs that Gaia splits where HYG has one row, named in the test with the reason | `catalog.test.ts` (five new), `catalog-built.test.ts` (Fable's two tests on the built files) |
| **S2** 57 Gaia tiles from home | The Sun sits on the corner of eight boxes at every depth, so every box round it "held the observer". The index now gives each node `sunMag` and `sunR` (the brightest any star below it looks from the Sun, the nearest any is to it); a node whose stars cannot reach the limit is skipped, also at that corner when the eye is within half `sunR` of the Sun (then each of its stars is farther than the Sun). From home to 6.5: Gaia 57 → 1 tile (the root), HYG 73 → 55 | `catalog.test.ts` (brute force from nine views with the bounds; bounds hold every star below), `catalog-built.test.ts` |
| **B2** Journey 5 drew no figure | New sky overlays drawn by the Stars layer through the stars' own turn: `figure-orion`, `figure-dipper` (blue), `ghost-orion`, `ghost-dipper` (violet: the shape from the Sun today, turned so its middle lies on the figure's), `marks-orion`, `marks-dipper` (green rings), and `figures` (every stick figure, for the mazalot with the Sun's road). Beat 1 joins the seven; beats 2–4 show figure, ghost and rings; beat 5 the Dipper; beat 6 the Dipper in 100,000 years over today's; beat 7 all figures. Beats 3 and 4 frame the scattered figure (fov 70, facing Saiph and Rigel) | `figures.test.ts`; `e2e/starFigures.spec.ts`: in each beat the drawn segments with both ends on screen (Sky.tsx `data-figures`), nothing drawn a beat does not ask for, the blue in the picture, gone after Exit |
| **S1** labels on the Sun in Journey 4's find steps | Beats "sirius" and "acen" hide the sky's names until the hint, as the Prologue does. Past 1,000 AU from the Sun a body's label within 8 px of the Sun's is not drawn (never near home, so an eclipse keeps both names) | `labels.test.ts` |
| **S3** no test of a star Journey's picture | Journey 4's two find steps (the Sun a bright star mid-view among a field of stars) and Journey 5's side, Dipper and mazalot beats on the mid and high tiers | `e2e/starTiers.spec.ts` |
| **S4** 4.32 in the words, 4.31 in the HUD | The Alpha Centauri beats stop at 4.316 light-years (the star is at 4.3202), so the HUD rounds to 4.32 | `e2e/starJourneys.spec.ts` (unchanged, still reads "… AU from Rigil Kentaurus") |

Checks after the fix pass (9 December 2026): `pnpm lint`, `pnpm typecheck` clean; `pnpm guard`: no test deleted or loosened, frozen paths unchanged; `pnpm test`: 1,649 tests in 103 files pass; end to end, desktop and phone: 327 passed, 39 skipped (desktop-only tests on the phone project), 0 failed, in 14.2 minutes. No new Hebrew strings.

Known limit, new: on an upright phone the view is narrow and the lesson panel covers its top, so Journey 5's far beats show about half of each figure there (the test asks at least half on the phone, all on the desktop). Recommended for U4, with the phone layout.

Flags after Fable's views: U3-A3 is the spec author's to regenerate (owner's call, not blocking). U3-A4 and A8 are accepted for this gate; the star focus id is built in U4, before public release. U3-A5 is done as above. U3-A6 stands as built. U3-A7: the simplifications stand, the figures are now drawn (B2). Size: the tiles add about 28 MB to git and this rebuild adds its weight again; the owner (9 December, 07:06 UTC) will follow Fable's recommendation on whether built tiles stay in git, to be given in the re-audit.

## U3 gate (ARCHITECTURE 12.5)

**U3 is at its gate**, on branch `claude/project-thread-xzhchr`, for Fable's audit. Claude does not merge it; it merges after Fable's GO with CI green (owner's standing instruction).

| Hand-over item (ARCHITECTURE 12.5) | State | Where |
|---|---|---|
| 1 `packages/sky` complete (stars, motion, colour, precession); all vectors pass | Done; COL-14 as U3-A3 says | `packages/sky/src/vectors.u3.test.ts` |
| 2 `packages/catalog` and the built catalogue (HYG, Gaia in its own tiles) | Done (U3-A1) | `packages/catalog`, `data/build/catalog.ts` |
| 3 Tile loader, nearest stars in float64, `SYS` frames, T-F4 and T-F5 with real stars | Done | `data/starTiles.ts`, `world/nearStars.ts` |
| 4 Stars from any point, picking, star card, Fly to a star | Done | `world/starSky.ts`, `e2e/stars.spec.ts` |
| 5 Deep time and constellation lines | Done | `world/deepTime.ts`, `world/constellationLines.ts`, `e2e/deepTime.spec.ts` |
| 6 Exoplanets | Done | `data/build/exoplanets.ts`, `e2e/exoplanets.spec.ts` |
| 7 Journeys 4 and 5, J1-AlphaCen | Done (U3-A5, A6, A7) | `content/journeys`, `starJourneys.test.ts`, `e2e/starJourneys.spec.ts` |
| 8 The star-radius rule | Done | SPEC-SKY 3.7, `sky-radius-vectors.json` |
| Fable R3, R4 | Done | `e2e/crescentMid.spec.ts`, `moonTint.test.ts` |
| Ladder star rungs | Built and lit (U3-A5) | `world/ladder.ts`, `ladderStars.test.ts` |

### Checks, as run on 9 December 2026 at the gate

- `pnpm lint`, `pnpm typecheck`: clean. `pnpm guard`: no test deleted or loosened, frozen paths unchanged (101 test files on `main`, 126 on this branch). No U1, Phase 3 or U2 test line was changed; `journeys.test.ts` still lists J1-AlphaCen as not stated, a reason now out of date (the check exists), left as it is with U3-A5.
- `pnpm test`: 1,558 tests in 101 files pass.
- End to end, desktop and phone: 302 passed, 28 skipped (desktop-only tests on the phone project), 0 failed, in 16.1 minutes.
- New Hebrew: 152 new strings and 1 changed, in `docs/HEBREW-REVIEW-U3.md`: all approved by the owner on 9 December 2026, 07:06 UTC.
- For the owner: U3-A5 (decision card), U3-A3, U3-A6.

## U2 step 12 re-audit and fixes

Fable re-audited pull request 10 at `b7167ea`: B1 fixed, NO-GO on one new blocker (addendum in docs/audits/U2-SCATTERING-AUDIT.md, merged into this branch). Tests first: the new end-to-end tests failed on `b7167ea` in 7 of 12 cases (mid and high), as Fable saw.

| Item | What was done | Tests |
|---|---|---|
| **B2** in a dark sky the Moon was not drawn on mid and high, and in late twilight it flooded the view white | The ground view's scale had no ceiling, so at night it and the Moon's colour ran past what the half-float buffer holds. Now `SCALE_MAX` = the scale for a zenith of 0.001 cd/m² (`SCALE_FLOOR_CD_M2`, about the darkest moonless sky): the eye adapts no further. The Moon's lit face is drawn by `moonDisplay`, held to `MOON_DRAWN_MAX` = 1.5, about what the low tier draws (colour 0xbdbdbd under the ground light, 1.46); the bloom shows its glare. It stays above twice `SKY_MAX`, so the dusk crescent still shows | `air.test.ts` "re-audit B2": the scale is finite and at most `SCALE_MAX` for the Sun from 12° to 90° down; the Moon's drawn value is finite and at most `MOON_DRAWN_MAX` at any scale; the Lesson 3 contrast test now uses the drawn (capped) Moon. New `e2e/moonNight.spec.ts`, low, mid and high, desktop and phone: Fable's four scenes (a nearly full Moon 57° up on 24 December 2026 at 20:00 UT; the half Moon of 16 December at 15:50, 16:48 and 18:00 UT): the disc is drawn (peak above 150), no white flood (under 1% of the view above 200), and stars still show away from the Moon |
| **U2-A24** the red ring | Owner accepted Fable's recommendation (9 December 2026). Journey 2's beat 7 and its words are unchanged. JOURNEYS.md's builder note to beat 7 and the row in its table of honest limits now say the ring comes out of the `scattering` air only in a view close to the Earth; from the Moon's distance it is under a pixel and is not seen, and the eclipsed Moon's red stays decision S11's numbers. No close view is added | none (wording) |

**Not done here, recorded for later (Fable's notes, not blockers):**
- **R3.** On the mid tier, with no anti-aliasing, Lesson 3's one-pixel crescent and dotted outline mostly drop out (the same on `main`). `lessonTiers.spec.ts` can pass on the marker square alone. To do: draw the crescent and outline at least a pixel wide on mid, and make the test measure something the marker cannot satisfy.
- `lighttime.spec.ts` flaked once under load on Fable's machine (passed 3 of 3 alone); not touched by this pull request.

**Time box.** The glow's two sessions (U2-A1) are used up with this pass. If the next re-audit finds another blocker in the air, the fallback stands: `gradient` with a simple limb glow, `scattering` moves to Phase 7.

**Checks.** Lint, typecheck, guard clean; 1,308 unit tests pass in 81 files; e2e 269 pass, 23 skipped (desktop 145 and 1 skipped, phone 124 and 22 skipped). No new Hebrew strings. Back to Fable for a re-audit.

## U2 step 12 audit and fixes

Fable audited pull request 10 at `70867a3`: NO-GO, one blocker (docs/audits/U2-SCATTERING-AUDIT.md, now merged into this branch). Under the owner's standing instruction all of Fable's recommendations are taken. Tests were written first and each new test was seen to fail on `70867a3` before the fix.

| Item | What was done | Tests |
|---|---|---|
| **B1** the sky drawn brighter than the Moon and the Sun | One drawing scale for the ground view (`air.ts`). The eye still adapts three quarters of the way to the zenith (`skyDisplayScale`), with two limits. (1) The brightest near-horizon sky (`skyGlowDirs`: 3° up and the Sun's height + 10°, ±10° round the Sun's azimuth, brightest channel) is drawn at most `glowMax`: `SKY_MAX` = 0.5, below white, from sunset on, rising to `GLOW_MAX` = 4 once the Sun is 10° up. A first try held it at 0.5 by day too and made the midday sky dull (mean 46 of 255 in `tiers.spec.ts`), so by day the horizon may go white, where it hides nothing the air does not. (2) Where the Moon is up and outshines its sky 3 times or more, the sky behind it is drawn at most `SKY_MAX`. A daytime Moon the air hides changes nothing. The Moon and the Sun are drawn on that same scale from their sourced luminances: the Moon's lit face `MOON_CD_M2` = albedo 0.12 / π × the Sun's illuminance (about 4,830 cd/m²), the Sun's disc `SUN_CD_M2` = illuminance / its solid angle (about 1.9 × 10⁹ cd/m²), capped at 64 before tone mapping (`sunDisplay`). `GroundLayer` computes the scale when the Sun or the Moon moves; `EarthMoonLayer` and `SolarLayer` use it. | `air.test.ts` "one drawing scale": the glow never passes `glowMax`, and from sunset on never `SKY_MAX`; by day the zenith stays near `SKY_KEY`; a hidden daytime Moon does not darken the sky; wherever the Moon is physically more than 3× its sky (the eight Lesson 3 cases among them) the drawn Moon is more than 2× the drawn sky; the Sun's disc is not below the sky 1° above it. `e2e/tiers.spec.ts`: the Sun's disc is not darker than the sky round it, at noon and low in the west, mid and high. Before the fix: crescent 240 vs sky 229, disc 225 vs 228. |
| **S1** lessons on the tiers people get | New `e2e/lessonTiers.spec.ts`, mid and high: Lesson 3 steps `spring`, `autumn`, `stations`, `compare`, the crescent's brightest pixels beat the sky beside it by more than 40; the Prologue's `find`, the Moon stands out of its sky. | as described |
| **S2** violet twilight | Kept as sourced. With three colours the model's ozone takes green, so the twilight zenith comes out violet where a real one is blue. Known limit, recorded here; not tuned by eye. A spectral or more-colour sky would fix it and belongs with A22's Phase 4 work. | none (no change) |
| **S3** orange ground glow at sunset | Gone: it was the over-bright sky lighting the ground through the same scale. With B1's cap the ground at sunset is dark on mid and high, as on low. Checked by eye at sunset on high. | covered by B1's cap test |
| **S4** the red ring round a night-side Earth | Not drawn visibly: the air shell is 100 km thick, about 0.9′ seen from the Moon, under one pixel at the default field of view. Journey 2's words do not promise it (`eclipses.say` names only the sizes); the promise is in JOURNEYS.md's builder note to beat 7 and in its table of honest limits. **Flag U2-A24** below. | none |

**U2-A22, split as Fable recommends.** Now: the sky, the Moon and the Sun in the ground view share one drawing scale (B1). Phase 4: the eye adapts to the computed sky, with the exposure constants of ARCHITECTURE 5.5 set again against the three scenes. Always: which stars show, and everything the Calculator and the Rambam's verdict say, stay on SPEC-SKY's rule; the computed sky changes how the picture looks, never what is counted as visible.

**U2-A23, accepted as sourced.** Clean air, black ground, a day zenith near 1,000 cd/m². A hazier or brighter air needs its own source and goes with A22's Phase 4 work.

**U2-A24 (new, for the owner).** JOURNEYS.md's builder note to Journey 2 beat 7 says the ring of red light round the eclipsed Earth "is drawn by the `scattering` atmosphere". At the beat's distance it is under a pixel, so it is not seen. The Journey's own words make no claim, so nothing a learner reads is wrong. Recommendation: leave the beat as it is and change the builder note to say the ring shows only close to the Earth (or in a later step add a close view, with a test). Not changed here because JOURNEYS.md is the owner's.

**Checks.** Lint, typecheck, guard clean; 1,306 unit tests pass in 81 files; e2e 245 pass, 23 skipped (desktop 133 and 1 skipped, phone 112 and 22 skipped). No new Hebrew strings. **The owner approved all 208 U2 Hebrew strings on 9 December 2026 (02:55 UTC)**, and said to take Fable's recommendation on U2-A24. Back to Fable for a re-audit.

## U2 step 12: the Earth's air (`scattering`) and Fable's R1, R2

Pull request 9 (U2) merged to `main` on 9 December 2026 at 00:57 UTC after Fable's re-audit gave GO. Decision U2-A20 made the Earth's `scattering` its own step with its own audit, time boxed to two working sessions (U2-A1). Fable's two follow-ups from the re-audit come with it, under the owner's standing instruction: **R1**, no automated test draws the mid or high picture tier; **R2**, Journey 3's Phobos beat can arrive with Phobos out of sight, and its test leans on a 10-second wait.

**Source of the air.** Hillaire, "A Scalable and Production Ready Sky and Atmosphere Rendering Technique", Computer Graphics Forum 39(4), 2020, doi 10.1111/cgf.14050; parameters as in the paper's reference code (`SetupEarthAtmosphere`, github.com/sebh/UnrealEngineSkyAtmosphere, MIT licence, read 9 December 2026), which takes them from Bruneton's precomputed atmospheric scattering (2017). Ground 6,360 km, top of the air 6,460 km; Rayleigh scattering 5.802, 13.558, 33.1 per 1,000 km (red, green, blue), scale height 8 km; Mie scattering 3.996 and extinction 4.40 per 1,000 km, scale height 1.2 km, phase g = 0.8; ozone absorption 0.650, 1.881, 0.085 per 1,000 km in a layer peaking at 25 km and gone at 10 and 40 km. The code here is written fresh from the paper's method; none of it is copied.

| Part | What | Tests first |
|---|---|---|
| a | `world/scattering.ts`: the air on the CPU (transmittance, multiple scattering by Hillaire's approximation, sky luminance in cd/m²), behind ARCHITECTURE 5.6's `Atmosphere` | Zenith optical depth equals the closed form; a clear day sky's luminance and colour; twilight darkens; the Sun reddens at the horizon; the Earth's shadow |
| b | GLSL: transmittance and multiple-scattering lookup tables, built once on the GPU; the ground sky on the mid (coarse) and high (fine) tiers; `gradient` stays on the low tier | The tier's atmosphere is chosen by a tested function; tags |
| c | The shell seen from space: the blue limb, the red ring round a night-side Earth | Honesty items |
| d | Sun, Moon and stars near the horizon dimmed and reddened by `transmittance`, where the tier draws `scattering` | Unit tests |
| e | R1: end-to-end tests that force the mid and high tiers and read pixels of the sky | `e2e/tiers.spec.ts` |
| f | R2: the Phobos beat starts when Phobos is up and clear of the panel | `journeys.test.ts`, `journeys.spec.ts` |

**At the gate (9 December 2026), pull request into `main` from `claude/project-thread-2x96gc`, for Fable's audit. Claude does not merge it.** All six parts are built, within the first of the two sessions.

| Part | As built | Tests |
|---|---|---|
| a | `world/scattering.ts`: `EARTH_AIR` (the source's numbers), `opticalDepth`, `transmittanceToTop`, Hillaire's multiple scattering (64 directions, Ψ = L₂ / (1 − f_ms)), `skyRadiance` per lux of sunlight, `SCATTERING` behind 5.6's `Atmosphere` (tag Model). Zenith with the Sun 45° up: about 1,250 cd/m²; 6° down: about 2.6 cd/m²; 18° down: below 10⁻⁵ | `scattering.test.ts` (16): source numbers, ozone tent, zenith optical depth equal to the closed form to 4 decimals, the ground blocks, sunset reddening, day sky blue and about a thousand cd/m² (hand check 1,040 in green), paler low down, forward glow, darkening with the Sun, civil and astronomical twilight, the glow over the set Sun |
| b | `render/materials/atmosphere.ts`: the transmittance (256×64, Bruneton's parametrisation) and multiple-scattering (32×32) tables built once on the GPU in half float; the ground sky a full-screen pass that marches each pixel (16 steps mid, 32 high). The low tier keeps `gradient`. How bright the sky is drawn: the eye adapts only partly (`skyDisplayScale`, a drawing decision in `world/air.ts`) | `air.test.ts`: tier to air, steps, display scale (day zenith at the key, darker skies darker, night all but black) |
| c | The shell from space: a sphere 100 km above the Earth, each pixel's ray marched, dimming what is behind it by its transmittance; drawn on the scale of the sunlit ground below (`spaceDisplayScale`). Checked by eye from four sides at 30,000 km: the glow sits on the lit limb only, the night limb stays dark | `ground.test.ts`: honesty items `sky` and `Earth`, both Model, "scattering" |
| d | `horizonTint`: the air's own transmittance relative to the zenith; the Sun's and Moon's colours and every star's colour and magnitude (green transmittance in magnitudes) take it, only where `scattering` is drawn | `scattering.test.ts` (3) |
| e | R1: `e2e/tiers.spec.ts` forces mid and high: the tier is in use; midday blue and bright; sunset red over the Sun; night all but black; the air from space and its honesty line; no shader or WebGL error on the console. The low tier keeps the gradient | 18 tests, both projects |
| f | R2: the Phobos beat holds the clock (Play still runs it at 1.2 hours a second), so Phobos is where you land facing it | `journeys.test.ts`: every faced body within 15° of where you face it and above 5° from landing to 20 s after, however the clock runs (it failed first: Phobos had moved 65°). `journeys.spec.ts`: Phobos in view 1.5 s after landing and 3 s later. The B3 test's `{ timeout: 10_000 }` line is unchanged (the guard pins it) |

Checks at the gate: 1,300 unit tests in 81 files; end to end 227 passed (desktop 119, phone 108) and 13 skipped; lint, typecheck and guard clean. One new Hebrew string (`hud.why.scattering`), listed in `docs/HEBREW-REVIEW-U2.md`; 208 in all.

Flags for this gate:

- **U2-A22: the eye still adapts to Phase 3's twilight number, not to the computed sky.** `render/eye.ts` keeps `luminanceForLimit(starLimitMag(sunAlt))` for the sky term, so the star limits, the Calculator and Phase 3's tests are unchanged. ARCHITECTURE 5.6 says the computed sky should feed the eye. The two disagree in level (the star-limit rule stands for about 0.5 cd/m² by day, the air computes about 1,000), so wiring it in needs the exposure constants of 5.5 set again against the three scenes. Recommended for Phase 4 with the light-in-lux materials (U2-A19). The sky's own drawn brightness uses `skyDisplayScale` meanwhile.
- **U2-A23: the source's air is clean and its ground black.** A clear day zenith comes out near 1,000 cd/m² where hazier measured skies give a few thousand. Kept as sourced; a hazier row would need its own source.
- **Not tests first:** the GPU code (b, c) and its end-to-end tests (e) were written together; those tests were not first seen to fail. The CPU model, the honesty items, `horizonTint` and R2 were tests first.
- **The red ring round a night-side Earth** comes out of the model (sunlight grazing the terminator), but no test pins it. The Moon's red in a lunar eclipse is refraction, which this model does not have; the eclipse shader keeps decision S11's numbers.
- The first time a mid or high tier stands on the Earth, the CPU builds its own small tables once (a fraction of a second).
- Mars, Venus and Titan keep `rim` (ARCHITECTURE 14 item 7: no sourced parameters yet).

## U2 build plan (The Solar System, alive)

Started 8 December 2026 on branch `claude/project-thread-2x96gc`, based on pull request 7's head (Phase 3, approved by the owner and awaiting merge). It is rebased onto `main` once pull request 7 merges. Its pull request stands in for `u2`. Claude does not merge to `main`.

**Time box.** The coordinator's brief asks to respect "the U2 time box". Neither PLAN nor ARCHITECTURE nor UNIVERSE-PLAN sets one for U2 (U1 had 6 working sessions; Phase 3 had none). Flag U2-A1 below: the owner may set one. Until then the steps are built in the order below and STATUS says after each how far the work has got.

What U2 hands over (ARCHITECTURE 12.5), and where each item is built:

| Step | What | Hand-over item |
|---|---|---|
| 1 | `packages/sky` with the vector groups `constants`, `bodies`, `planets`, `light_time`, `eclipses`, `moons`, `cycles`; `packages/physics` with the calendar lab (`CYC-02`) | 1 |
| 2 | The body table: SPEC-SKY 10's moons with accuracy flags; dwarf planets; small bodies (JPL elements, stated epoch); Voyager 1's path from JPL Horizons; `ephemeris.position()` | 2 |
| 3 | `orientation()` and `SITE` frames for every world with a rotation model; Look from here and Land here on them; "Float at the cloud tops"; the globe inset; "follow the sunrise line" | 3 |
| 4 | The Fly controller, its keys and touch stick, its speed readout | 4 |
| 5 | Light-time mode: the switch, the echo, "as seen" on the Thread | 8 |
| 6 | The instruments of ARCHITECTURE 6.3: the gold Thread drawn in the sky with its menu (Take me home, What time is it at home?), ruler, trails, shadow cones, the telescope's star limit, the scale ladder's lit rungs; the rest of the tap menu (Ride along, Measure, Trail, Card, Months and years here) | 9 |
| 7 | "A calendar anywhere" (JOURNEYS 5), every number a check | 10 |
| 8 | Light in physical units: `render/exposure.ts`, adaptation and exposure as pure functions, the three scenes of ARCHITECTURE 5.5; the half-float buffer, bloom and tone mapping; the low tier with the same shaders | 5 |
| 9 | `scattering` for the Earth and `rim` elsewhere; eclipse shadows and planetshine in the body shader; rings; the two eclipse picture tests | 6, 7 |
| 10 | The Journeys "Ride a beam of light", "The molad seen from the Moon", "Grand tour of the planets" | 11 |
| 11 | Picture baselines re-recorded in a commit of their own | 12 |
| Gate | Gate table here; pull request for the Fable audit | |

Carried in: the gold Thread drawn in the sky (U1 left it to U2's instruments), the scale ladder (U1-A3: ARCHITECTURE 6.3 lists it with the instruments, rungs lit "as their layers ship", so its near rungs and the light-day rung light in U2; the far rungs stay dark until U3 and U4), and "Take me home" (JOURNEYS 2.2 puts it in U1, ARCHITECTURE in none; it is the Thread's own action, so it comes with the Thread). Each step is its tests in one commit, then its code in the next.

**Progress.** Steps 1 and 2 done; step 3 built (orientation of every world with a rotation model, site frames, Stand, Look from here, Land here, Float at the cloud tops, the globe inset, the sunrise line, links), waiting only on U2-A9 for its last test changes. Step 4 done: Fly with its throttle law, keys, touch stick, speed readout, "faster than light" tag and links. Step 5 done: light-time. Step 6 under way: the gold Thread in the sky (ring or edge arrow, "as seen"), its menu (Take me home, What time is it at home?) and the scale ladder (lit rungs, bright bar, gold tick, tap a rung, hold to climb, folded on a phone) are built; so are the ruler (Measure from here), trails, the card, Ride along, the shadow cones and the telescope's star limit, with "More" in the tap menu. Step 7 done: "Months and years here" from the tap menu and from the HUD while standing on a world. Step 8 done: the eye's exposure computed from what is in view (the three scenes of ARCHITECTURE 5.5 pass in unit and end-to-end tests), the HUD line "Your eyes are set for…" with Shade your eyes, the half-float scene buffer with bloom and tone mapping on the mid and high tiers, and a picture setting (in Credits). Step 9 done except `scattering` (U2-A20): eclipse shadows and planetshine in the body shader, both eclipse picture tests, Saturn's rings, and the `rim` air glow. Step 10 done: Journeys 1–3 ("Ride a beam of light", "The molad seen from the Moon", "Grand tour of the planets") at `/journey/<id>`, listed under their own heading, every stated number a check matched to `journeys-numbers.json` with its tolerance (`journeys.test.ts`), each finished by taps alone in the end-to-end tests (U2-A21). New Hebrew so far: 202 strings, including the three Journey scripts, in `docs/HEBREW-REVIEW-U2.md`.

## U2 audit and fixes (8 December 2026)

Fable's audit of pull request 9 (`docs/audits/U2-AUDIT.md`, merged into this branch) gave NO-GO with three blockers and seven should-fixes. All are fixed on this branch, each with its tests first. The owner's standing instruction (8 December, 19:32 UTC) is to take all of Fable's recommendations, so its three answers are taken as decisions:

- **U2-A20 (`scattering`):** its own step, on its own branch, with its own audit, after pull request 9 merges. Hand-over item 6 stays open and U2 is not called done until it lands. Built as U2 step 12 (above), at its gate 9 December 2026. The Earth keeps no `rim` meanwhile; the low tier keeps `gradient`.
- **U2-A1 (time box):** one working session for this fix pass; two for the scattering step. If scattering is not at its gate by then, the owner is told and may ship `gradient` with a simple limb glow tagged Illustration and move scattering to Phase 7.
- **U2-A16 (Measure from here on a point): approved and built.** One U1 line changed (`tapmenu.spec.ts`, "a tap on empty space offers Fly here"), recorded as the fourth entry of `REPLACED_U2`, whose own test now expects four. The data row `[point, "flyHere"]` in `menu.test.ts` became `"flyHere measure"` (a data row the guard does not see, audit O4).

| Finding | Fix | Tests |
|---|---|---|
| B1 e2e red on GitHub | Auto picks the low tier on a software renderer (SwiftShader, llvmpipe), so no bloom or multisampling where there is no GPU; the eye's per-frame step cap went from 0.1 s to 1 s, so it adapts in real seconds at low frame rates. That took the job from 21 to about 10 minutes and cleared the 12 flaky tests. Three more causes showed only on GitHub (its fonts are wider and its frames slower): the ladder's rung names caught taps meant for the sky (now `pointer-events: none`); on a phone the clock's rows wrapped and the bottom bar rose over the middle of the screen (now one row each, scrolling sideways); and holding the top of the ladder climbed by frames, capped at 0.25 s each, so slow frames climbed too little (now by the clock, up to 1 s a frame, including the time up to release) | `tier.test.ts`, `exposure.test.ts`, `ladder.test.ts` (`climbStepS`), `e2e/phoneLayout.spec.ts` (bar in the bottom third, rows 40 px or less), `e2e/instruments.spec.ts` (rung names let taps through) |
| B2 tag "Real data" over Illustration | `onScreen` now tests a disc against the view's four side planes, so a world below you counts as soon as its limb enters. Eclipse shadows (an occulter's penumbra reaches a body drawn at 2 px or more) and planetshine (a moon showing at least 5% night side) are Model items | `honestyU2.test.ts` |
| B3 Journey 3 faces empty sky | `horizontalFrom` in `packages/ephemeris` gives a body's azimuth and altitude from a site on any world; a `look: {body}` cue uses it off the Earth (and the cue's own site on the Earth). Mercury: stand at 10° N 105° W, facing the Sun 24° up. Mars: 150° W at twilight, facing the Earth 18° up. Phobos: 45° W at night, facing Phobos 24° up in the west. Journey 2 faces the Earth from the Moon the same way | `horizon.test.ts`; `journeys.test.ts` (every faced body above 5°); `journeys.spec.ts` (each label visible and clear of the panel, English and Hebrew) |
| S1 Thread not in Journeys | `threadDrawn(mode, lessonId)`: drawn in a Journey, still not in a lesson or the Calculator | `thread.test.ts`, `journeys.spec.ts` |
| S2 eye set for an eclipsed Moon | A body's light at the eye is multiplied by the shader's eclipse factor at the middle of the disc you see | `exposure.test.ts` |
| S3 trail of a fast moon smeared | A moon traced about its own planet spans two laps (from SPEC-SKY 10's mean motion; the Moon two sidereal months) | `instruments.test.ts` |
| S4 air glow floods the disc | `rimFade`: whole from 2.5 radii out, gone by 1.5 (the world 42° in radius); the honesty item follows it | `air.test.ts`, `honestyU2.test.ts` |
| S5 HUD on the sunrise line | The HUD's longitude is the line's at each instant; the link still holds the start (U2-A8) | `honestyU2.test.ts` |
| S6 words not tied to checks | `journeyWords.test.ts`: every number in each Journey's English and Hebrew is a check's value as written, or is listed as a date or a non-measurement with its reason. Voyager 1 also checked against the app's own table at 8 December 2026 (24.03 h). Journey 1 beats 2 to 4 show a "Riding the light" note whose overlay is tagged Illustration, asserted end to end | `journeyWords.test.ts`, `journeys.spec.ts` |
| S7 `.pyc` committed | Removed; `__pycache__/` in `.gitignore` | |

CI prints each failed test's page snapshot and the element a tap lands on, since its artifacts cannot be fetched from a thread session. Five new Hebrew strings (two for B2, three for S6) are added to `docs/HEBREW-REVIEW-U2.md` (207 in all).

**Owed to Phase 4 (audit O1), not claimed for U2 item 11:** Journey 1 has no visible beam, stopwatch or light meter, and its clock holds still during the ride; Journey 2 has no second picture of the Moon from the hill, no light meter and no shadow cones in beat 7 (instruments draw in Explore only); Journey 3 has no lap counter and no Pluto. Audit O2 to O9 are recorded in the audit file and left for later.

## U2 gate (ARCHITECTURE 12.5)

**U2 is at its gate**, on branch `claude/project-thread-2x96gc`, for the Fable audit. All steps are built except `scattering` for the Earth (U2-A20). Claude does not merge it.

| Hand-over item (ARCHITECTURE 12.5) | State | Where |
|---|---|---|
| 1 `packages/sky` with `constants`, `bodies`, `planets`, `light_time`, `eclipses`, `moons`, `cycles` | Done; `CYC-02` checked in `packages/physics` (U2-A2) | `packages/sky/src/vectors.test.ts`, `packages/physics` |
| 2 Body table: moons with accuracy flags, dwarf planets, small bodies, a spacecraft | Done; Eris, Haumea, Makemake left out (U2-A3) | `packages/ephemeris`, `apps/web/src/world/bodiesU2.test.ts` |
| 3 `orientation()` and `SITE` frames; Land and Stand; globe inset; sunrise line | Done (U2-A8) | `world/`, `e2e/worlds.spec.ts` |
| 4 Fly with its speed readout | Done; no gamepad (U2-A12) | `world/fly.ts`, `world/flyInput.ts`, `e2e/fly.spec.ts` |
| 5 Half-float buffer, bloom, tone mapping, computed adaptation, the three scenes, low tier | Done; materials not yet in light units (U2-A19) | `render/exposure.ts`, `render/hdr.ts`, `e2e/eye.spec.ts` |
| 6 `scattering` for the Earth; `rim` elsewhere | **`rim` done; `scattering` not built** (U2-A20: recommended as its own step after the gate) | `render/materials/rim.ts`, `world/air.ts` |
| 7 Eclipse shadows, planetshine, rings, the two eclipse picture tests | Done; the rings' shadow on Saturn not drawn | `world/shadows.ts`, `render/materials/eclipse.ts`, `e2e/eclipse.spec.ts` |
| 8 Light-time mode | Done | `e2e/lighttime.spec.ts` |
| 9 The instruments of 6.3 | Done (U2-A14 to A17); "Measure from here" on empty space waits for the owner (U2-A16) | `e2e/instruments.spec.ts`, `e2e/thread.spec.ts` |
| 10 "A calendar anywhere", every number a check | Done (U2-A18) | `world/calendarHere.ts`, `e2e/calendar.spec.ts` |
| 11 Journeys 1–3 | Done (U2-A21) | `content/journeys`, `journeys.test.ts`, `e2e/journeys.spec.ts` |
| 12 Re-recorded picture baselines in their own commit | **Nothing to re-record:** the repository has no screenshot baselines (no `toHaveScreenshot` anywhere; rule 6 of ARCHITECTURE 12.4 says "any that exist"). The picture tests of U2 measure brightness instead (`eye.spec.ts`, `eclipse.spec.ts`). If the owner wants baselines to look at, they can be recorded now in a commit of their own | |

### Checks, as run on 8 December 2026 at the gate

- `pnpm lint`, `pnpm typecheck`: clean. `node tools/guard.js`: no test deleted or loosened, frozen paths unchanged (63 test files on `main`, 92 on this branch); the three replaced lines of U2-A9 are recorded as `REPLACED_U2`.
- `pnpm test`: 1,240 tests in 76 files pass.
- End to end, desktop and phone: 193 passed, 5 skipped (desktop-only tests on the phone project), 0 failed, in 9.8 minutes.
- New Hebrew: all 208 U2 strings in `docs/HEBREW-REVIEW-U2.md` approved by the owner on 9 December 2026.
- For the owner: U2-A1 (time box), U2-A16 (Measure from here on empty space), and whether to record picture baselines.

### U2 flags

- **U2-A1: no time box is set for U2.** See above. For the owner.
- **U2-A2: SPEC-SKY 11 says "`packages/physics` already owns the continued-fraction code".** It did not exist; `packages/physics` is created in step 1 with the calendar lab (`calendarLab`, `convergents`). SPEC-SKY (higher authority) also says sky "calls it and does not copy it"; ARCHITECTURE 2 and 7.5 forbid sky to import physics. Both hold as built: sky has no copy of the code, and the app hands sky's numbers to the lab. Vector `CYC-02` is therefore checked in `packages/physics`, and the sky vector test records that.
- **U2-A3: dwarf planets.** The body table has Pluto (astronomy-engine) and Ceres (JPL elements). Eris, Haumea and Makemake are left out: the JPL Small-Body Database gives no diameter or albedo for them, and a body without a sourced size cannot be drawn or given a brightness. They can join when a source is chosen.
- **U2-A4: the years in which astronomy-engine places Jupiter's large moons.** ARCHITECTURE 7.3 says "inside its range"; the library states none for `JupiterMoons`. Taken: 1600–2200, the window ARCHITECTURE 6.6 calls Real data. Outside it, the fit of SPEC-SKY 10. Against Horizons on 1 January 2030 the library is within 0.05° seen from Jupiter (the fit: 0.03°–0.21°).
- **U2-A5: how good the two-body small bodies are**, measured against JPL Horizons on 8 December 2026: Ceres and Vesta within 0.0005 AU near their 2026 epoch and 0.09 AU in 2000; Halley within 0.035 AU at its 1986 perihelion from 1968 elements. Tagged "Real data, approximate", as ARCHITECTURE 7.3 says. Voyager 1's table holds to Horizons within 100 km at Jupiter and 10 km in cruise.
- **U2-A6: links to a new body.** URL v2's `focus` listed only the v1 bodies. A link to any body of the table now writes `focus=<id>` with `v=2`; a v1 link that names one falls back to the Earth, as before. Tested in `bodiesU2.test.ts`.
- **U2-A7: when a moon or small body is drawn.** Nothing in the specs said when a body of the full table is too small or too far to draw, and drawing all of them broke two U1 HUD tests (which pass unedited). Taken: a moon other than ours is drawn only while the eye is within 1,000 of its planet's radii of the planet (Jupiter: 0.47 AU) and the moon stands at least 4 px clear of the planet's disc on screen; Ceres, Vesta, Halley and Voyager 1 only within 2 AU of the observer. Whatever is the focus is always drawn. Pluto is always drawn, like the planets. (The 1,000-radii rule was added in step 3, when the e2e test "labels data far from today as approximate" found Phoebe beside an enlarged Saturn in 1178.)
- **U2-A8: the sunrise line is a site that moves, not a `path` anchor.** ARCHITECTURE 4.4 lists "Follow the sunrise line" under `path` anchors with J2000 axes; standing on it needs east-north-up axes and the Stand controller, so it is built as a site anchor with `follow: "sunrise"` whose frame takes its longitude from `sunriseLongitude()` at each instant. Where the Sun does not rise that day (polar day or night) it keeps to the place where the Sun comes nearest the horizon. A link written while following holds the place where the line started, standing still: URL v2 has no field for it.
- **U2-A9: three U1 tests pinned what U1 had not built, and U2 builds it. Owner decision, 8 December 2026 (20:32 UTC): "Update them, listed in STATUS". Done:** `menu.test.ts` "menuFor (JOURNEYS 2.3)": the rows (data, read by one unchanged expect line) are now the U2 rows built so far (Land here on the worlds with ground; Float at the cloud tops, Land here greyed, on the four giants; Land here greyed on the Sun); "in Stand, Look from here leads" gains `landHere` in its two expect lines. `url.v2.test.ts` "what U1 cannot open yet opens as Orbit": its cases `&ctl=stand&site=10,20` (Stand on Mars) and `&ctl=fly&pos=…` (Fly, which the first failure had hidden) are removed from its list, which keeps `&ctl=stand` with no site; two new tests say what they open now. `e2e/tapmenu.spec.ts` "a tap on the Earth offers…": the button list gains "Land here". The three changed expect lines are recorded in the guard as `REPLACED_U2` (`tools/guard-lib.js`), with a test of their own; the Phase 3 list and its test are untouched. The test titles are unchanged, as the guard requires, though the url test's title still names the two cases that moved. Step 6 then added Ride along, Measure from here, Trail and Card to the rows, and "More" (JOURNEYS 2.4: at most five actions show) to the tap-menu button list; the three recorded lines say so.
- **U2-A10: the sky of other worlds is airless until step 9.** Standing on Mars, Venus or Titan, the sky is black and the ground a plain sphere in the world's colour (tagged Illustration, "plainGround"). Their air comes with scattering (ARCHITECTURE 5.6) in step 9.
- **U2-A11: Fly's home frame is still the Earth's or SOLAR.** ARCHITECTURE 4.4 stores a free observer in a `BODY` frame within 100 radii of a body. In SOLAR at Saturn's distance a float64 step is 0.3 mm, so Fly keeps U1's rule (EARTH within 100 Earth radii, else SOLAR) until U3's star frames need the rest.
- **U2-A12: Fly has keys and a touch stick, not yet a gamepad.** ARCHITECTURE 4.4 names "keys, a touch stick or a gamepad". The gamepad is left for later: it needs no new engine, and nothing in U2's Journeys asks for it. Keys work wherever the focus is, except in a text field.
- **U2-A13: "What time is it at home?" is written in UT, as the clock is.** JOURNEYS 2.3 asks for "the time at home"; the clock shows UT and nothing in the specs picks a local time (Jerusalem mean time, or civil time with its changes). The two lines are to the second, so the Moon's 1.26 s shows.
- **U2-A14: the Thread home is not drawn in the lessons.** JOURNEYS 3.3 says it is always on outside the Calculator; a lesson draws its own Thread (witness to Moon, STORYBOARDS 1.2), and two gold lines would confuse a step. The HUD's Home line stays.
- **U2-A15: what counts as tapping the Thread.** Its end on the screen (the ring, or the arrow on the edge) and the HUD's Home line open its menu; a tap along the line itself does not yet, because seen from the eye the line runs straight away from you and covers almost nothing.
- **U2-A16: "Measure from here" for a point in empty space. Approved (Fable's recommendation, taken under the owner's standing instruction) and built; see "U2 audit and fixes". The original note:** JOURNEYS 2.5 offers it, but it would change one more U1 test line (`e2e/tapmenu.spec.ts` "a tap on empty space offers Fly here": its button list `["Fly here"]`), which the owner's U2-A9 answer did not name. Until then a point offers Fly here only. Not built yet either, by choice: "Look from here" for a point (Fly here already ends there at zero distance), the row for "the ground under you, in Stand", and hiding the actions a lesson step does not allow (JOURNEYS 2.7; there are no U2 lesson steps that use the menu yet). "Months and years here" comes with step 7.
- **U2-A17: the instruments' choices.** A trail spans a year centred on the clock (361 points), drawn about the anchor where it is now and pinned through the body as drawn, so with light-time on it passes through the seen body. Ride along keeps the eye behind the body and 0.15 rad above its line of travel; a drag ends it, a zoom keeps it. In the Calculator Ride along and Trail stay offered: neither runs the clock (a trail is computed, not recorded), so JOURNEYS 2.7's reason to grey them does not arise. The shadow cones are drawn for the Earth and the Moon, the umbra to its tip and the penumbra to 1.5 times that length. The instruments are drawn in Explore only.
- **U2-A18: "A calendar anywhere" as built (step 7).** Every number of JOURNEYS 5.4–5.6 is computed in `world/calendarHere.ts` from the NSSDC values of `journeys_numbers.py` (copied with their source) and the fitted moon periods of SPEC-SKY 10, through `sky.synodicPeriod` and `physics.calendarLab`, and checked against `journeys-numbers.json` and vector CYC-02 (`calendarHere.test.ts`). The lines under the rings fill their numbers from the same results; their fixed words (235 in 19, 1,461 in 4, 3,259 in 6, 673, 3,343 in 5) are checked to be among the computed cycles. Choices: "Pick a moon" offers every moon of the world, JOURNEYS's row first; a moon stood on gets the Moon's rule (its day is new moon to new moon), with no month; the slider runs 1–60 years and starts on the best cycle of 19 years or fewer; on a world without a moon it fits days instead. The Earth's "days only" line has no switch yet. The set piece of 5.7 ("Show me the molad from here") comes with Journey 2 in step 10.
- **U2-A19: light as built in step 8.** `render/exposure.ts` holds the constants and the pure functions (`adaptation`, `exposure`, `starLimit`, `stepAdaptation`); `render/eye.ts` gathers what is in view: every body's light at the eye from `sky.sunMagnitude`, `planetMagnitude`, `moonMagnitude` and `bodyMagnitude`, the sunlit ground of a world without air, and on the Earth the twilight model's sky. Drawing decisions, each tested: (1) a small bright thing counts by a glare weight (1×10⁻⁴) that grows to full as it fills the view, because the eye sets itself by the brightest large thing and a full Moon must not wipe out the stars; (2) on the Earth the sky counts whole and the ground not at all, so Phase 3's twilight limit is unchanged (checked), and the Calculator keeps `starLimitMag` exactly; (3) moonlit or earthlit ground is not counted yet; (4) a body behind another still counts (no occlusion); (5) adaptation settles within 3 s of real time (0.15 s brightening, 0.35 s darkening), at any frame rate down to 1 a second, and the honesty tag says Illustration while it moves. **Not yet physical:** the materials still write their chosen colours; exposure today sets which stars show and what the HUD says, not the brightness of a lit sphere. The body shader in light units comes with step 9, which rewrites it anyway for eclipse shadows and planetshine. Tiers: auto picks high on a computer, mid on a touch screen, low without half-float, with 2 GB or less, or on a software renderer (SwiftShader, llvmpipe: added at the gate, when CI's slower runner timed out twelve tests at the high tier); the choice sits in the Credits dialog because the bottom bar on a phone had no room (it pushed the bottom bar 34 px taller and broke four phone tap tests). The star shader now ends with three's tone mapping and colour-space chunks, so all tiers share one curve; stars look slightly brighter than in Phase 3 as a result. Cost: the full end-to-end run takes about 7 minutes instead of 5 in the cloud browser (software WebGL).
- **U2-A20: step 9 as built, and what waits.** Built: the eclipse factor in the body shader (`render/materials/eclipse.ts`), the GLSL port of `sky.discOverlap` over at most four occulters chosen by `sky.shadowAt` (`world/shadows.ts`), with the Earth's shadow on the Moon enlarged by decision S11. Its CPU twin `sunVisible` is checked against the catalogue: total lunar eclipses ECL-01, 02 and 05 leave the whole Moon at 0, the partial ECL-03 and penumbral ECL-04 shade only the near limb as they should, and the solar eclipses ECL-06 to 09 give 1 − obscuration to 4 decimals. The two picture tests of 5.7 pass and were checked to fail with the factor switched off. Planetshine: a moon's night side gets its planet's light at the ratio of their lux (`sky.bodyMagnitude` and the planet formulas), so earthshine is about 1/8,000 of sunlight and is invisible until materials carry exposure (U2-A19). Saturn's rings: C, B and A from the NSSDC radii with the Cassini Division open, in Saturn's equator plane (checked edge-on at the 23 March 2025 crossing), shadowed by Saturn, tagged Illustration for their transparency. The rings' shadow on Saturn is not drawn yet. `rim` glows on Venus, Mars, Titan and the four giants, tagged Illustration. **Not built: `scattering`** (Hillaire's lookup tables) for the Earth, so the Earth's limb from space has no glow and the ground sky stays version 1's `gradient` on every tier. The Earth gets no `rim` either, on purpose: the opening view shows the Earth, and a rim tagged Illustration would turn that view's tag from Real data to Illustration and break the U1 test "labels data far from today as approximate". `scattering` is the hardest shader in the plan (ARCHITECTURE 1.2 row 2); I recommend it as its own step after the U2 gate rather than holding the gate for it. Fable should say whether the gate can pass without it.
- **U2-A21: the Journeys as built (step 10).** Each Journey is a lesson of kind `journey` (same schema, same player), 8, 8 and 9 beats, starting and ending on the hilltop. A check may now carry the id of its `journeys-numbers.json` entry; the test requires its value and tolerance to be that entry's, and requires every J1–J3 entry to be cited or listed with a reason. Not stated, with reasons in `journeys.test.ts`: J1-AlphaCen (the star catalogue reaches the check runner in U3), and eleven numbers the 45-word limit pushed out or the beats give another way (for example Mars's distance as 14.9 light-minutes rather than 1.787 AU). Voyager 1's light time is checked from vector LT-04 (173.38 AU), since the ephemeris table gives 24.03 h against the JSON's figure at its own date. Simplified, for the audit to judge: Journey 1 fires no visible beam and has no light meter; it moves the clock and the eye and states the numbers. "Show me the molad from here" (JOURNEYS 5.7, U2-A18) is not a button yet: Journey 2 is that set piece. A `look: {body}` cue still aims from Jerusalem, so Journeys off the Earth use az/alt. The HUD reads "On Moon", not "On the Moon" (an existing string; Hebrew is unaffected).
- **Sources read for the body table (8 December 2026):** moon radii from JPL SSD "Planetary Satellite Physical Parameters"; moon albedos from the NSSDC satellite fact sheets (Iapetus's "0.05 / 0.5" has no single value, so its brightness stays Illustration; this answers part of SPEC-SKY 15 item 10 and ARCHITECTURE 14 question 8); Ceres, Vesta and Halley from the JPL Small-Body Database; Voyager 1 from JPL Horizons. `data/build/solar-bodies.ts` fetches the last two.

Phase 3 was merged to main after Fable's re-audit (see "Re-audit and merge"); main was merged into this branch on 8 December.

## Phase 3 build plan (Moon and sky)

Started 8 December 2026, on top of branch `u1` (pull request 4 is not merged yet; this work is rebased onto `main` once it is). Thread sessions push only their own branch, so Phase 3 lives on `claude/project-thread-i0uyer` and its pull request stands in for `phase-3`. The owner approved all U1 Hebrew strings and said to continue with Phase 3 as planned. No time box is set for Phase 3 in PLAN or ARCHITECTURE.

What Phase 3 hands over (ARCHITECTURE 12.5): layer 1 ground view built as "Stand in Jerusalem"; the crescent drawn from real geometry; the `gradient` sky with refraction; the home star file; the bridge test; the lesson player with `ObserverCue`; the Prologue and Lessons 1–3 in both languages; then the Fable audit. Carried in from earlier phases: `ephemeris.crescent()` with the Yallop constants checked against NAO Technical Note 69, the Hebrew-date jump of PLAN's time machine, and retiring version 1's `quality-tag` (U1-A9).

Each step is its tests in one commit, then its code in the next.

| Step | What | Hand-over item |
|---|---|---|
| 1 | Yallop's constants checked against the paper; `ephemeris.crescent()`, `refraction()`; the Prologue and Lesson 3 evenings as tests | crescent from real geometry |
| 2 | The bridge test of ARCHITECTURE 8 (Rambam against modern, every evening of 4938–4948 and 5780–5790) | bridge test |
| 3 | `data/build/home-stars.ts` (HYG v4.1, pinned and hashed) → `public/data/stars/home.bin` and `manifest.json`; its decoder; the Stars layer drawing the home file | home star file |
| 4 | The `Atmosphere` interface and `gradient`; refraction lifting bodies near the horizon, agreeing with `horizontal()` | `gradient` sky with refraction |
| 5 | Layer 1: ground and horizon, the sky behind them, the Moon ×3 with its tag; "Stand in Jerusalem" in the app | layer 1 ground view |
| 6 | The Hebrew-date jump in the clock panel | PLAN's time machine |
| 7 | `packages/lessons`: schema, the player's state machine, `ObserverCue` and `TimeCue`; the check runner; lesson validation | lesson player |
| 8 | Learn mode: lesson list, player panel, `/learn/<lesson>#<step>`, overlays the lessons use | lesson player |
| 9 | The Prologue and Lessons 1–3, Hebrew and English, every number a `check` | Prologue, Lessons 1–3 |
| 10 | Version 1's `quality-tag` retired: the three assertions of `app.spec.ts` move to `honesty-tag` in a commit that does nothing else, with a one-time guard exception | U1-A9 |
| Gate | Gate table here; pull request for the Fable audit | |

## Phase 3 audit and fixes (8 December 2026)

Fable's audit of pull request 7 is `docs/audits/PHASE3-AUDIT.md`: **NO-GO** as the branch stood at `7baaded`, with two blockers (B1, B2) and eight should-fix items (S1–S8). Every number the gate report claimed was reproduced, most by a second route. Both blockers and all eight should-fix items are fixed below, each as a commit of tests and then a commit of the fix. The wording question of P3-1 is left for the owner, as asked.

| Finding | Fix | Tests |
|---|---|---|
| **B1** the last press of a counted step left it at once: station 9 and the verdict were never seen (also Lesson 1's last evening and second week) | After its last press a step waits for Next, as a choice does; the press button is then disabled (`runtime.ts` `meet()`, `press()`) | `e2e/learn.spec.ts`: the stations test now also sees station 9 and "It will be seen" before Next; a new test for Lesson 1's `half` |
| **B2** Lesson 2's Hebrew wrote the molad as תתקס"ג (963) | Now ז' ב' תתרס"ג (1,063). Flagged for the owner in `docs/HEBREW-REVIEW-PHASE3.md` | `hebrewNumerals.test.ts` reads the letters back and compares them with the engine; it failed on the old string |
| **S1** Lesson 3's heights were for a point seen from the Earth's centre | New check `ephemeris.moonAltitude`: a Moon at its mean distance seen from Jerusalem, parallax and refraction. Narration now 8°–10°, 5°–8°, and 6°, 10°, under 3°; the seasons are named by the halves of the quick rules (Capricorn through Gemini, Cancer through Sagittarius); the panel shows the same Moon | `checks.test.ts`: the audit's heights to a tenth of a degree, and the seen Moon 0.5°–1° below the point |
| **S2** the Rambam's quantities were not drawn on the sky | Sky overlay `rambam-stations`: his mean and true Sun and Moon, the head, his latitude (arc) and first longitude (beaded arc), lit station by station, carried from his ecliptic of date to the sky's J2000 ecliptic. A legend in the panel. Their own tag, "The Rambam's calculation", stands beside the honesty tag and never merges with it (ARCHITECTURE 6.6) | `rambamSky.test.ts` (stages, his values to the minute, the precession shift, the gap from the real Sun and Moon); `e2e` S2 test for the tag and legend |
| **S3** the Moon was labelled in "Can you find it?"; the Prologue did not open on a first visit | Step field `labels: "hidden"` (schema), used by the Prologue's `find` step until the hint. A bare first visit to `/` opens the Prologue once (`firstVisit.ts`, remembered in localStorage); Exit skips it | schema test; `firstVisit.test.ts`; `e2e` S3 test |
| **S4** the young Moon's dark side was lighter than the sky | From the ground the Moon gets no ambient light (with additive blending its dark side is then the sky's colour); the 5-pixel finding aid sits on the lit limb, toward the Sun | `e2e/ground.spec.ts` S4: through the telescope, the disc's middle is no lighter than the sky beside it (it failed before: 126 against 122) |
| **S5** no credits in the app for HYG (CC BY-SA 4.0) | A Credits page from the top bar, generated from `public/data/manifest.json`; the manifest now also lists astronomy-engine (MIT) under `libraries`. Credit lines are shown in their original words (data, not translated) | `credits.test.ts` (every source in the manifest, the MIT notice at the version built with, never Hebcal); `e2e/hud.spec.ts` S5 |
| **S6** the molad shown on the real sky without its time convention | "Calendar time is read as Jerusalem mean solar time." under the panel wherever `molad-marker` or `gap-chart` is on | `e2e` S6 |
| **S7** "20 April 1178" without "Julian"; "17:3–4" | "in the Julian calendar" in both languages; chapter 17 cited by chapter | `lessons.test.ts`: early civil years labelled Julian; no `17:` citation |
| **S8** two facts without a check | The two-evenings panel reads the Rambam's verdict from `visibility()` (`calendar.verdictOf`), and Lesson 3 checks it; Lesson 2 checks 1-12-793 (`calendar.monthSignWeeksDropped`) | `checks.test.ts` S8 |

Left for the owner: P3-1's wording (Fable recommends keeping 10° and 13.3° and saying "along the Sun's road"); the 23 changed or new Hebrew strings at the top of `docs/HEBREW-REVIEW-PHASE3.md`; STORYBOARDS' changed numbers in Lesson 3 (P3-2 and S1 together). Observation O4 (the panel covers the Moon in Lesson 3's first step on a 1280 × 800 screen) is not changed.

### Owner decisions, 8 December 2026 (19:15 UTC)

- **Pull request 4 (U1) merges to `main`**: approved by the owner.
- **All Phase 3 Hebrew is approved**, including the 23 strings changed after the audit and the B2 correction (ז' ב' תתרס"ג).
- **P3-1, the wording: "along the Sun's road"**, as Fable recommended. The numbers stay (10° and 13.3° are the Rambam's first longitude, the difference in longitude). Applied in Lesson 3 (`guess.say`, `shallow.say`, `latitude.say`) and the season panel's title; a test now refuses a number put plainly "from the Sun" in the English narration. STORYBOARDS 2's Prologue check now says "longitude from the Sun 10.0°" in place of "elongation", as Fable recommended and the owner accepted (8 December 2026, 19:31 UTC). The Rambam's own term "double elongation" (station 2) is unchanged.
- **Lesson 3's heights as the witness sees them (S1, and P3-2 with it)**: accepted. STORYBOARDS' Lesson 3 beat 3 numbers (9°–11°, 2°–8°) are superseded by the lesson's checked 8°–10° and 5°–8°.

New Hebrew wording from the P3-1 decision, written as Fable recommended (the lessons' term for the ecliptic, דרך השמש):

| Key | Hebrew | English |
|---|---|---|
| `03-seeing` `guess.say` | שני ערבים. 25 באפריל 2028: הלבנה בת 20½ שעות, 10° מן השמש לאורך דרך השמש. 30 באוקטובר 2027: בת 25 שעות, 13.3° לאורך הדרך. איזו לבנה תיראה? | Two evenings. 25 April 2028: the Moon is 20½ hours old, 10° from the Sun along the Sun's road. 30 October 2027: 25 hours old, 13.3° along the road. Which Moon will be seen? |
| `03-seeing` `shallow.say` | כשהלבנה מסרטן עד קשת, הדרך שוכבת נמוך לאורך האופק. אותן 12° לאורך הדרך נותנות רק 5° עד 8° גובה. אותו מרחק מן השמש, גובה שונה מאוד. | With the Moon in Cancer through Sagittarius, the road lies low along the horizon. The same 12° along the road gives only 5° to 8° of height. Same distance from the Sun, very different height. |
| `03-seeing` `latitude.say` | מסלול הלבנה עצמו נוטה 5° מגלגל המזלות. כשהלבנה מסרטן עד קשת, לבנה 12° לאורך הדרך גבוהה בממוצע 6°; 5° צפונה מן הדרך, 10°; 5° דרומה, פחות מ־3°. זהו הרוחב. | The Moon's own path tilts 5° to the ecliptic. With the Moon in Cancer through Sagittarius, a Moon 12° along the road stands 6° high on average; 5° north of the road, 10°; 5° south, under 3°. This is the latitude, the rochav. |
| `overlay.season.title` | לבנה 12° לאורך דרך השמש | A Moon 12° along the Sun's road |

### Re-audit and merge (8 December 2026)

Fable re-audited the fixes at `eea8212` (addendum in `docs/audits/PHASE3-AUDIT.md`): **GO for the merge to `main`**. Under the owner's standing instruction of 19:32 UTC (take all of Fable's recommendations, including on merges), pull request 7 was merged into `main` once CI was green (`8ab79cf`). Phase 3 is done.

The re-audit's recommendations, taken in a follow-up pull request, each with a test first:

| Item | Fix | Test |
|---|---|---|
| **R1** on a phone the lesson panel covered the language and units switches, Credits and the honesty tag (must be fixed before the public is invited) | The top bar measures its own height (`--topbar-h`); on a phone the panel starts below it however many rows it wraps to | `e2e` R1: each of the four controls is the element under its own centre, on desktop and phone |
| **R2** the Prologue asked "Can you find it?" while the Moon was still named | The first step hides the sky's names too | `e2e` R2 |
| **R3** STATUS said both "approved" and "none is approved yet" | Corrected above; the four strings written after the approval (P3-1 wording) are listed under "Owner decisions" | |
| Smaller: the verdict under the stations needed a scroll on a 1280 × 800 desktop | It is scrolled into view when it appears | `e2e`: the verdict is wholly in view |
| Smaller: O4, the panel covered the Moon in Lesson 3's first step on a desktop | That step looks at azimuth 300°, so the Moon (291°) stands left of the panel | `e2e` O4 |

Fable's review of that follow-up (pull request 8, merged to `main` as `7dfc5ed`; second addendum in `docs/audits/PHASE3-AUDIT.md`) gave GO and left three notes. They are fixed on the U2 branch, each with a test:

| Item | Fix | Test |
|---|---|---|
| **N1** Lesson 3's first step cleared the Moon in English but put it under the panel in Hebrew on a desktop, where the panel sits on the other side; the test was English only | The step looks at azimuth 291°, alt 16°: the Moon stands centred and below the panel, whichever side the panel is on | `e2e` N1, in English and in Hebrew: the Moon's box and the panel's do not meet |
| **N2** on a 640 × 360 phone held sideways the lesson panel was 45 px tall | The bottom bar measures its own height too (`--bottom-h`); on a phone the panel fills the room between the two bars (167 px there) | `e2e` N2 at 640 × 360: at least 110 px, and it ends above the clock |
| **N3** names on the sky drew across the top bar ("Saturn" over the Learn button) | The names layer is clipped at the foot of the top bar | `e2e` N3 |

Open items, carried:
- The owner may glance at the four Hebrew strings written for "along the Sun's road" (`guess.say`, `shallow.say`, `latitude.say`, `overlay.season.title`).
- Not checked by either audit: NAO Technical Note 69's own pages, performance on a real phone, and the picture on a real graphics card.
- Next: U2 (ARCHITECTURE 12.5).

### Checks after the fixes, 8 December 2026

| Check | Result |
|---|---|
| `pnpm lint`, `pnpm typecheck` | clean |
| `pnpm test` | 840 tests in 56 files pass |
| `node tools/guard.js origin/main` and `origin/u1` | no test deleted or loosened; frozen paths unchanged |
| `pnpm build` | builds |
| `pnpm e2e` (desktop and phone) | 98 pass, 2 skipped by design |

## Phase 3 gate (ARCHITECTURE 12.5)

**All ten steps are built, tests first, and Phase 3 stops here for the Fable audit.** The pull request is based on `u1` (pull request 4 is not merged yet) and is rebased onto `main` once it is. Claude does not merge to `main`.

| Hand-over item | Where | Evidence |
|---|---|---|
| Crescent from real geometry; Yallop checked against NAO Technical Note 69 | `packages/ephemeris` `crescent()`, `refraction()` | `crescent.test.ts`: the paper's limits re-derived; the Prologue's and Lesson 3's evenings |
| Bridge test (ARCHITECTURE 8) | `apps/web/src/bridge.test.ts` | Every evening of 4938–4948 and 5780–5790; numbers below |
| Home star file | `data/build/home-stars.ts` → `public/data/stars/home.bin` + manifest, HYG v4.1 pinned by hash | build, file and decoder tests |
| `gradient` sky with refraction | `world/sky.ts`, `GroundLayer`, `StarsLayer` | sky tests; refraction agrees with `horizontal()` |
| Layer 1 ground view, "Stand in Jerusalem" | `render/layers/GroundLayer.ts`, FocusBar | `e2e` ground view: dusk sky over dark ground, stars at night, telescope |
| Hebrew-date jump (PLAN's time machine) | clock panel | opens on the evening the date begins, as the Calculator pins it; refused while the Calculator is locked |
| Lesson player with `ObserverCue` and `TimeCue` | `packages/lessons` (schema, player, validation), `modes/learn` | schema, player and cue tests; every lesson validated in CI |
| Prologue and Lessons 1–3, Hebrew and English | `content/lessons/00–03` | every number is a `check`, and `lessons.test.ts` runs every check; `e2e/learn.spec.ts` plays Lesson 1 by taps alone |
| Version 1's `quality-tag` retired (U1-A9) | `ui/TopBar.tsx` | see "U1-A9 carried out" below |

### Checks, as run on 8 Dec 2026 at the gate

| Check | Result |
|---|---|
| `pnpm lint` | clean |
| `pnpm typecheck` | clean |
| `pnpm test` | 817 tests in 52 files pass |
| `node tools/guard.js origin/main` and `origin/u1` | no test deleted or loosened; frozen paths unchanged (two recorded A9 replacements, below) |
| `pnpm build` | builds |
| `pnpm e2e` (desktop and phone) | 86 pass, 2 skipped by design (no mouse wheel on a phone; one view geometry worked out for desktop) |

### The bridge, in numbers

The Rambam's values against the modern sky at the Calculator's pin (20 minutes after sunset in Jerusalem), longitudes of date. Bounds: Sun 1°, Moon 2°, latitude 30′.

| Years | Evenings | Moon evenings | Sun, worst | Sun, mean (his ahead) | Moon, worst | Latitude, worst |
|---|---|---|---|---|---|---|
| 4938–4948 | 3,838 | 337 | 0.74° | +0.57° | 1.14° | 16.7′ |
| 5780–5790 | 4,016 | 359 | 0.78° | +0.56° | 1.44° | 16.0′ |

"Moon evenings" are the evenings on which `visibility()` computes the Moon (status OK).

### U1-A9 carried out

As the owner decided, version 1's `quality-tag` is gone and the computed `honesty-tag` stands alone. The two assertions that read it (`e2e/app.spec.ts:96` and `:99`, "labels data far from today as approximate") now read `honesty-tag`, in commit `0b256c7`, which changes nothing else. The tag now starts with its symbol (● or ◐), so the new lines match `/^\W*Real data$/` and `/^\W*Real data, approximate$/`. The guard accepts exactly these two lines through a recorded list (`REPLACED` in `tools/guard-lib.js`, each naming the decision), and its tests check that any other change to an expect line is still refused. STATUS's earlier note spoke of three assertions; the third, `:33`, is the "Planets ×15" `enlarged-tag`, which A9 does not retire, so it is unchanged.

### Phase 3 findings (no spec conflict; recorded for the audit and the owner)

- **P3-1: STORYBOARDS' "distance from the Sun" is the difference in ecliptic longitude, not the angle on the sky.** The Prologue's 10.0° and Lesson 3's 13.3° are the Moon's ecliptic longitude minus the Sun's, at sunset. The true angle on the sky (the elongation) on 25 April 2028 is 10.2° seen from Jerusalem and 11.1° from the Earth's centre. The lessons keep STORYBOARDS' numbers and their checks name the quantity (`deltaLonDeg`). For the owner: keep "from the Sun" in the wording, or say "along the Sun's road"?
- **P3-2: Lesson 3 beat 3, the autumn heights.** STORYBOARDS says "in autumn, 2° to 8°" with the Moon 12° from the Sun. With the Moon on the ecliptic, the autumn range is 6° to 9° (spring 9° to 11°, as STORYBOARDS says). The 2–3° heights come only with the Moon south of the ecliptic, which beat 4 shows (7° on average; 11° five degrees north; 3° five degrees south). The lesson says 6° to 9°, and every number is checked.
- **P3-3: Lesson 1 beat 5, "the Earth has moved about 27°".** In the lesson's month (May 2028, near aphelion) the Earth moves 26.2° in a sidereal month; 27° is the yearly average. The lesson says "about 26°", checked.
- **P3-4: Lesson 1 beat 1, "about 13° east each night".** In the lesson's fourteen evenings the step runs from 12.9° to 14.5°. The lesson says "between 13° and 14½°", checked.
- **P3-5: Lesson 1 beat 6 is a choice, not a division the learner types.** "How many days to gain a whole circle?" offers about 27⅓, 29½ and 30½ days, then reveals 360° ÷ 12°11′27″ = 29.53. Guess first, as STORYBOARDS 7.2 asks.
- **P3-6: the young crescent from the ground is smaller than a pixel.** At the ground view's field of view, even ×3 the sliver of a 20-hour Moon is under a pixel wide. Two choices, both drawn as Illustration under the Moon ×3 tag: a soft point of light on the Moon (`EarthMoonLayer`'s glow, 5 px) so it can be found, and the sunlight on the Moon turned up while standing (intensity 9 instead of 2.4) so its lit edge shows. The telescope shows the Moon at true size without them.
- **P3-7: the Lesson 3 Rambam example evening.** STORYBOARDS' "20 April 1178, Julian" is the civil date on which the evening that begins 2 Iyar 4938 falls; its Julian Day at midnight is 2151431.5 (checked with an independent formula). `calendar.eveningOf("1178-04-20")` = 4938-2-2 is a check.
- **P3-9: on a phone the Fly-to bar is now one row that scrolls sideways.** The new "Stand in Jerusalem" button wrapped the bar onto a third row on a Pixel 7, where it covered the sky; the full e2e run caught it (`tapmenu.spec.ts` "a tap on empty space…" tapped a body button instead). Fixed in CSS; no test changed.
- **P3-8: labels below the horizon are hidden while standing,** so a lesson's ground view never names a body under the ground.

### New Hebrew for the owner's review

All new Hebrew of Phase 3 is in `docs/HEBREW-REVIEW-PHASE3.md`: 110 app strings and 59 lesson strings, 169 in all after the audit fixes, each with its English; the 23 changed or added after the audit are listed first. All were approved by the owner on 8 December 2026 at 19:15 UTC; the four strings rewritten afterwards for "along the Sun's road" are listed under "Owner decisions" for the owner to glance at (PHASE3-AUDIT R3). No existing Hebrew string was changed or removed.

## Design: universe upgrade — 8 December 2026

- Pull request 3 (branch design-universe) is merged. Documents only; no code changed.
- New or changed: docs/UNIVERSE-PLAN.md, docs/SPEC-SKY.md v1 with
  docs/reference/sky_ref.py and sky-vectors.json (108 vectors), docs/ARCHITECTURE.md v2,
  docs/JOURNEYS.md v1 with docs/reference/journeys_numbers.py and journeys-numbers.json
  (176 numbers), docs/STORYBOARDS.md section 7, and CLAUDE.md updated to list them.
- The owner approved the design as the working draft on 8 December 2026.
  Nothing in it is built yet.
- Order of work: U1, Phase 3, U2, U3, U4 (ARCHITECTURE 12.5). U1 is next, with a
  time box of 6 working sessions.
- M2, M3 and M4 are scheduled for U1, and each has a named test (ARCHITECTURE 12.4).
  Do not patch them in the old rig.
- The F3 pin is kept: ARCHITECTURE 3.1 adds a clock lock, and the two F3 tests
  must pass unedited.
- Document authority: SPEC-RAMBAM, SPEC-SKY, ARCHITECTURE, STORYBOARDS, JOURNEYS,
  PLAN, UNIVERSE-PLAN.
- The owner does the halachic review and the Hebrew review himself (SPEC-RAMBAM
  section 9, STORYBOARDS section 5, JOURNEYS section 8, all Hebrew text).
- Open for the owner: ARCHITECTURE section 14, SPEC-SKY section 15, JOURNEYS section 8.

## Reviewer

The owner does the halachic review and the Hebrew review himself: SPEC-RAMBAM section 9, STORYBOARDS section 5, JOURNEYS section 8.2, and all Hebrew text.

## U1 audit and fixes (8 December 2026)

Fable's gate audit of pull request 4 is `docs/audits/U1-AUDIT.md`: **NO-GO** as the branch stood, with one blocker (B1) and five should-fix items (S1–S5); every other gate claim was reproduced. All six are fixed, each as a commit of tests and then a commit of code, and the old rig is removed in its own commit. With B1 fixed and tested, the audit's verdict becomes GO.

| Finding | Fix | Tests |
|---|---|---|
| **B1** "Fly here" while standing at a tapped site killed the sky after 10 s | The point is stored in its home frame (EARTH within 100 Earth radii, else SOLAR; ARCHITECTURE 4.4), never in the site frame (`world/menu.ts`, `homeFrame`/`atHome` in `world/observer.ts`). The observer holds every frame its anchor and its flight use: `observerFrames()` and `FrameManager.retain()` in `world/frames.ts`, called by `Sky.tsx` each frame before the sweep (4.7) | `world/b1.test.ts` (stand at a tapped site, fly to a point, sweep past 10 s, pose; the same in the first half of a flight; in TOPO the point no longer turns with the Earth). `e2e/tapmenu.spec.ts` "B1: …" runs the audit's steps in a browser; with the fix taken out it fails with the audit's error, `unknown frame SITE:Earth:40,-74` |
| **S1** orbit lines cut by the band planes | `coverSpan()` in `world/camera.ts`: the Solar layer's bands also cover the depth the orbit lines span (`orbitSpan()` in `world/solar.ts`, a 30.4 AU sphere round the Sun), filling gaps between bands and reaching past the farthest body, with passes that draw no body, inside the pass budget. The Earth–Moon layer leaves at least one pass to the Solar layer (audit O1) | `world/s1.test.ts`: the default Mars view reaches at least as far as version 1's one pass; 800 km above Mars no depth between bands is left undrawn |
| **S2** the opening view's HUD named the Moon or the Sun | The body you orbit is named while you are within twice its default distance (`ANCHOR_REACH` in `world/hud.ts`, an addition to flag U1-A8's thresholds) | `world/hud.test.ts` "S2: …": the Earth at 1.6 million km on five dates; each body at its default distance |
| **S3** the link after "Fly here" said `focus=Earth&dist=0` | A free point is the link's focus, `focus=@<frame>:<x>,<y>,<z>` (ARCHITECTURE 6.5's object id), read into `ViewV2.point` with `v=2` (spine frames only in U1), and reopens as Orbit at zero distance from it (`atPoint`). The "Fly to" bar presses nothing there. Flag U1-A11 | `url.v2.test.ts` "S3: …"; `state/publisher.test.ts` "S3: …" |
| **S4** the guard missed `describe.skip`, `.only` and `it.each` | `tools/guard-lib.js` reads Playwright's `test.describe` into the title chain, treats a test inside a skipped suite (`describe.skip`, `test.describe.skip`) or marked `fixme`/`fail` as loosened, refuses `.only` anywhere on the branch, and tracks tables by title. `playwright.config.ts` sets `forbidOnly` in CI | `tests/guard/guard.test.ts` "S4: …" |
| **S5** a second `bindClock` reset the lock; aliases could write the clock | `bindClock` refuses a second call; the gate freezes every clock object it writes, so `const c = world.clock; c.jd = 1` and `Object.assign` throw | `world/clockgate.test.ts` "S5: …" |

**The old rig is removed** (commit "Remove the old rig", rule 7). Every condition of rule 7 held: the parity suite was green; both end-to-end runs were green in CI; `url.v1-golden.json` was recorded from the rig; the audit has read the branch. Before removing it, the parity suite's cases were answered by the rig and saved to `apps/web/src/world/parity-golden.json`; the Observer now gives exactly those answers, bit for bit (`parity-golden.test.ts`), as rule 7 says. Removed with the rig: `settings.observer`, `VITE_KHU_OBSERVER`, `localStorage["khu.observer"]`, `<html data-observer>`, `rigLook`, `oldRigAnswer`, and CI's matrix over the switch. Tests that compared the rig with the Observer now compare the Observer with the two golden files; the rig-only tests went with it (the switch tests, the rig half of M4, "with the old rig a tap opens no menu"). None of them is on `main`, and the guard passes.

**Decided by the owner, 8 December 2026** (he accepted the auditor's recommendations):
- **U1-A1:** the radius stays 15,000 AU; the guarantee is 1 m within 5,000 AU and 2 m within 15,000 AU. ARCHITECTURE 4.8 says so, and T-F7 has a second case at 15,000 AU with the 2 m bound (three seeds).
- **U1-A9:** version 1's two tags stay beside the computed tag for this merge; version 1's `quality-tag` is retired no later than the Phase 3 gate. Moving the three assertions of `e2e/app.spec.ts` (`:33`, `:96`, `:99`) to `honesty-tag` is then done in a commit that does nothing else, with a one-time exception in the guard.
- **U1-A10:** the default `"observer"` is accepted now that B1 is fixed. ARCHITECTURE 12.3 rule 3 now reads "`"rig"` (the default until the U1 gate)". The switch itself is gone with the rig.
- **Hebrew:** all 32 U1 strings in "For Hebrew review" are approved as written.

**Owner's request, 8 December 2026: distances in miles as well.** A switch in the top bar (`units-switch`, beside the language switch) shows distances in kilometres or miles, in the HUD and in the tap menu, and is remembered in the browser (`localStorage["khu.units"]`). Kilometres are the default. In miles: feet below a mile, miles below a million, then millions of miles, then AU (`formatDistance(…, { units: "mi" })` in `ui/format.ts`). Tests: `ui/format.test.ts`, `state/units.test.ts`, `e2e/hud.spec.ts` "distances can be read in miles, and the choice is kept". Its five new strings are listed under "For Hebrew review", approved by the owner.

**Not changed** (audit observations, no action needed before merge): O2 (`Observer.orientation` while standing is in east-north-up axes), O3 (the far tap on a tiny Earth), O4 (HUD work every frame, not measured against the 4 ms budget), O5 (tapped sites at height 0), O6 (`startFlight`'s unit), O7 (the rule that feeds the publisher `moving` has no test of its own), O8 (English "above Earth" against JOURNEYS' "above the Earth", for the owner's text review). O1 is fixed with S1. O9 is fixed in "Where things stand" below.

### Checks after the fixes, 8 December 2026

- `pnpm lint`, `pnpm typecheck`: clean.
- `pnpm test`: 614 tests pass (592 at the gate, plus the new tests, less the rig-only ones and the rig-against-Observer parity cases, which now run against `parity-golden.json`).
- `node tools/guard.js origin/main`: no test deleted or loosened; frozen paths unchanged.
- `pnpm build`: passes.
- End to end, locally, desktop and phone: 60 passed, 2 skipped (the 2 desktop-only tests on the phone project).

## U1 build plan

Branch `u1`, from `main` at `2547982` (pull request 3 merged, CLAUDE.md updated). Each step is two commits: its tests first, then its code. Lint, typecheck, unit tests and both end-to-end runs pass before the next step starts, and every step is pushed so Vercel builds a preview.

| Step | Commits | Delivers hand-over item of ARCHITECTURE 12.5 |
|---|---|---|
| 1 | CI guard of migration rules 1 and 2 (test titles and `expect` lines against `main`; frozen paths), plus `.github/CODEOWNERS` | 12 |
| 2 | `apps/web/src/url.v1-golden.json` recorded from the old rig, before any camera code changes | 3 (golden file) |
| 3 | `FrameTree.attach`, `detach`, `hold`, `has`, `version`; LOCAL in the spine; tests T-F1 to T-F7 | 1 |
| 4 | The Observer, anchors, and the Orbit, Stand (Earth sites) and Flight controllers as pure functions, behind `settings.observer` (default `"rig"`) | 2 |
| 5 | The parity suite (old rig against the Observer, bit-identical where rule 3 says so); the end-to-end suite run with both switch values | 3 (parity, both e2e runs) |
| 6 | Depth bands; the M2 tests of 12.4 | 4 |
| 7 | Flights from the current pose along an arc; the M3 test | 5 |
| 8 | One store publisher; the M4 test | 6 |
| 9 | The clock gate and lock; `lockClock` in the Calculator (rule 5 only); the lock's property test; F1, F3 and 11°11′ unedited and green with both switch values | 7 |
| 10 | URL v2; every version 1 link in the golden file opens the same view | 8 |
| 11 | Picking for bodies and empty space; the first tap menu (Fly to, Orbit, Look from here) | 9 |
| 12 | HUD: where you are, the thread home, the computed honesty tag | 10 |
| 13 | `ARROWS` rows for `sky` and `catalog`, with lint tests | 11 |
| Gate | Default switched to `"observer"` only when every check passes; gate table and M2–M4 evidence here; pull request "U1: Observer core" | 13 |

Hand-over item 3 also says "the old rig removed in the last commit". Per migration rule 7 and the owner's instruction, the old rig stays in the code at the U1 gate and is removed only after the Fable audit has read the branch. Not in U1: Fly, sites on other worlds, moons, HDR, tiles, light-time.

## U1 gate (ARCHITECTURE 12.5)

**U1 is at its gate.** All 13 steps are built on branch `u1`. Every check passes with both switch values. The default is now `"observer"`. The old rig is still in the code: migration rule 7 removes it only after the Fable audit has read the branch. One working session was used of the six in the time box.

| Hand-over item (ARCHITECTURE 12.5) | State | Where |
|---|---|---|
| 1 `FrameTree.attach`, `detach`, `hold`; LOCAL; T-F1 to T-F7 | Done. T-F7 is tested to 5,000 AU (flag U1-A1) | `packages/frames/src/runtime.test.ts`, `packages/ephemeris` |
| 2 The Observer: Orbit, Stand (Earth sites), Flight, as pure tested functions | Done | `apps/web/src/world/observer.ts`, `observer.test.ts` |
| 3 Parity suite; e2e green with both switch values; golden file; old rig removed last | Parity, both e2e runs and the golden file: done. **The old rig is not removed**, by rule 7 and the owner's instruction: it goes in its own commit after the audit | `world/parity.test.ts`, `url.v1-golden.json`, CI job `e2e` (matrix `rig`, `observer`) |
| 4 Depth bands; the M2 tests | Done | `world/camera.ts`, `world/bands.test.ts`, `e2e/v2.spec.ts` |
| 5 Flights from the current pose, along an arc; M3 | Done | `world/observer.ts`, `world/flight.test.ts` |
| 6 One store publisher; M4 | Done | `state/publisher.ts`, `state/publisher.test.ts` |
| 7 Clock gate and lock; `lockClock` in the Calculator; property test; F3 unedited | Done. `CalculatorPanel.tsx` changed only where rule 5 allows | `world/clock.ts`, `world/clockgate.test.ts`, lint rule `khu/clock-gate` |
| 8 URL v2; the version 1 link test | Done. All 106 golden links open the same view through the Observer | `url.ts`, `url.v2.test.ts`, `url.v1-golden.test.ts` |
| 9 Picking for bodies and empty space; first tap menu | Done: Fly to, Orbit, Look from here (Earth sites), Fly here (flag U1-A7) | `world/pick.ts`, `world/menu.ts`, `ui/TapMenu.tsx`, `e2e/tapmenu.spec.ts` |
| 10 HUD values: where you are, the thread home, the computed honesty tag | Done (flags U1-A8, U1-A9) | `world/hud.ts`, `ui/Hud.tsx`, `e2e/hud.spec.ts` |
| 11 `ARROWS` rows for `sky` and `catalog`, with lint tests | Done, with `ephemeris → sky` as ARCHITECTURE 2 lists it | `tools/eslint-plugin-khu.js`, `tests/lint/arrows-u1.test.ts` |
| 12 CI guard of rules 1 and 2 | Done. It passes on every push | `tools/guard.js`, CI job `guard` |
| 13 STATUS.md at the gate | This section | |

### Checks, as run on 8 Dec 2026 at the gate

- `pnpm lint`, `pnpm typecheck`: clean.
- `pnpm test`: 592 tests in 34 files pass, run three times: with `VITE_KHU_OBSERVER` unset (now the Observer), `rig` and `observer`.
- `node tools/guard.js origin/main`: no test deleted or loosened; frozen paths unchanged (17 test files on `main`, 39 on `u1`).
- End to end, locally, desktop and phone projects:

| Switch | Passed | Skipped | Failed | Why tests are skipped |
|---|---|---|---|---|
| `rig` | 50 | 12 | 0 | 2 desktop-only tests on the phone project; the 10 tap menu tests, which need the Observer (flag U1-A7) |
| `observer` | 58 | 4 | 0 | 2 desktop-only tests on the phone project; the 2 runs of "with the old rig a tap opens no menu" |
| unset (the new default) | 58 | 4 | 0 | as `observer` |

- CI on the last step's commit `7da71f8`: `check`, `guard`, `e2e (rig)` and `e2e (observer)` all succeeded.
- The F1, both F3 and the 11°11′ tests in `e2e/app.spec.ts` pass unedited with both switch values. `app.spec.ts` is not edited.

### M2, M3 and M4: the evidence (ARCHITECTURE 12.4)

| Flag | Test | Result |
|---|---|---|
| **M2** bodies vanish beyond the far plane | `world/bands.test.ts`, "M2: no body is cut off by a far plane": 800 km above Mars, the Sun, Saturn, Uranus and Neptune each lie inside a band; 800 km above Mercury and at Mercury's distance from the Sun, the outer planets each lie inside a band. Each at 3 dates and 3 viewing angles | Pass |
| | The same file: the version 1 far plane, computed as version 1 did, ends before the Sun in the picture test's view, so the test has teeth | Pass |
| | `e2e/v2.spec.ts`, "M2: the Sun is on screen in a close view of Mars": 1.8 million km above Mars, the Sun 42° off the line of sight, 2400 × 1000 pixels | Pass with both switches. With depth bands turned off it fails with both (0 Sun-coloured pixels); checked by hand during step 6 |
| **M3** a flight during a flight jumps back | `world/flight.test.ts`, "M3: a second flight continues from where you are": 5 trips; at half-way a second flight starts, and its first position equals the last of the first within 10⁻⁹ of the distance to the nearest body. The second flight still ends exactly at its target | Pass |
| **M4** the store is written every frame while paused | `state/publisher.test.ts`, "M4: paused and dragging": 600 frames at 16 ms, dragging and pinching, give at most 97 store writes, the last being the final state; with nothing changing, none. Both switch values | Pass |

### What in ARCHITECTURE turned out wrong or unclear

Each is a flag below, with file and line where there is one. In short:

- U1-A1: the 1 m precision guarantee of 4.8 holds to about 5,000 AU, not 15,000 AU.
- U1-A2: depth bands must measure depth along the line of sight, not distance (4.3).
- U1-A3: JOURNEYS lists the ladder's near rungs and "Take me home" for U1; ARCHITECTURE does not. Not built.
- U1-A4, U1-A5, U1-A6: what a version 2 link opens that U1 cannot show; the Calculator's lock with no evening; the black ground while standing.
- U1-A7: the tap menu opens with the Observer only, and a point offers "Fly here" alone.
- U1-A8: "where you are" needs thresholds that JOURNEYS 3.2 does not give.
- U1-A9: version 1's two tags contradict the computed tag; both are kept.
- U1-A10: rule 3 calls `"rig"` the default; at the gate the default is `"observer"`, by the owner's instruction.

### What to look at in the Vercel preview

- The preview runs the Observer; the old rig is removed. A switch in the top bar shows distances in kilometres or miles.
- **M2:** open `/?jd=2461469.5&focus=Mars&dist=5189500&lang=en&v=2&az=-2.82&el=0.04` in a window about 2.4 times as wide as it is high (the test uses 2400 × 1000). The Sun is at the right edge, with Mars in the middle. In a 16 : 9 window the Sun is just outside the view, which is correct.
- **M3:** press Jupiter in the "Fly to" bar, and press Mars half-way. The view turns toward Mars from where it is, with no jump back.
- **Flights:** any flight rises off the straight line so that both ends fit in view, and lands on the target.
- **Tap menu:** tap the Earth: Fly to, Orbit, Look from here. "Look from here" stands you where you tapped. Tap the Sun and press its greyed "Look from here". Tap empty space: "Fly here". Esc or a tap outside closes it. Try it in Hebrew, and on a phone, where it is a sheet from the bottom.
- **HUD:** top left (top right in Hebrew): where you are and the way home with its light-time. It is hidden in the Calculator. The new tag in the top bar says "Illustration" while planets are enlarged; press it to see why.
- **The Calculator:** 2 Iyar 4938 still shows 11°11′ and the sky stays pinned.
- **Links:** the address bar now carries `v=2` with the Observer's fields. Old links still open the same view.

## U1 progress

Session 1 (8 December 2026). Steps done are listed with their commits; see `git log u1`.

- Step 1 done: `tools/guard.js` + `tools/guard-lib.js` (CI job `guard`), `.github/CODEOWNERS`.
- Step 2 done: `apps/web/src/url.v1-golden.json`, 106 links (the commit message says 94; 106 is right), recorded from the old rig by `apps/web/src/testing/v1links.ts`.
- Step 3 done: `FrameTree.attach`, `detach`, `hold`, `has`, `version`; LOCAL in `realFrameTree`; T-F2 to T-F7 in `packages/frames/src/runtime.test.ts`.
- Step 4 done: `apps/web/src/world/observer.ts` (Observer, anchors, Orbit, Stand on Earth sites, Flight; pure), `world/frames.ts` (SITE frames on demand, held and swept), `settings.observer` with the default `"rig"`.
- Step 5 done: `world/parity.test.ts`, bit-identical (`toStrictEqual`) for 10 bodies × 3 distances × 3 dates × 7 inputs, flight end states identical. CI's e2e job runs a matrix over both switch values.
- Step 6 done: `depthBands()` in `world/camera.ts`, `world/solar.ts` (the Solar layer's placement, pure), Sky draws each layer's bands far to near. Fixed after step 10's picture test: depth is measured **along the line of sight** (`alongSight`), because near and far are planes (flag U1-A2). M2 unit tests in `world/bands.test.ts`.
- Step 7 done: flights from the current pose along an arc (`arcHeight`, `flightPose` in `observer.ts`); M3 in `world/flight.test.ts`.
- Step 8 done: `state/publisher.ts`, one publisher; M4 in `state/publisher.test.ts`.
- Step 9 done: the clock gate in `world/clock.ts` (`writeClock`, `lockClock`, `unlockClock`, `clockLock`, `bindClock`), lint rule `khu/clock-gate`, property test in `world/clockgate.test.ts`. `CalculatorPanel.tsx` changed only in `pinClock` and one unmount effect that unlocks.
- Step 10 done: URL v2 in `url.ts`, `observerFromView` and `linkFields` in `observer.ts`; `url.v2.test.ts` checks every golden link through the Observer; `e2e/v2.spec.ts` has the M2 picture test (verified to fail without depth bands and pass with them, both switches).
- Checks after step 10: lint, typecheck, 512 unit tests, guard: pass. End to end: rig 38 passed, 2 skipped; observer 38 passed, 2 skipped (the skips are desktop-only tests on the phone project).
- Step 11 done: `world/pick.ts` (`pick`, `earthSurface`, `screenRay`, `tapTarget`; pure apart from reading the last frame), `world/menu.ts` (`menuFor`, `applyAction`), `ui/TapMenu.tsx`, `ui/format.ts`; tap detection in `render/controls.ts` (under 8 px and 600 ms). Orbit at zero distance now takes its view from the angles (only distance 0 changes, so parity holds). Tests: `world/pick.test.ts`, `world/menu.test.ts`, `render/tap.test.ts` (the ray agrees with three.js unprojecting), `ui/format.test.ts`, `e2e/tapmenu.spec.ts`.
- Checks after step 11: lint, typecheck, 561 unit tests, guard: pass. End to end: rig 40 passed, 12 skipped; observer 48 passed, 4 skipped (the tap menu tests run with the Observer only, flag U1-A7).
- Step 12 done: `world/hud.ts` (`whereAmI`, `whereFrom`, `threadHome`, `honestyItems`, `honestyTag`, `hudAt`), carried by the one publisher in `WorldView.hud`; `ui/Hud.tsx` and the computed tag in `TopBar.tsx`. Tests: `world/hud.test.ts` (with the Journey numbers `[J3-mars-earth-dist]` and `[J3-mars-lighttime]` read from `journeys-numbers.json`), `ui/format.test.ts`, `e2e/hud.spec.ts`.
- Step 13 done: `ARROWS` rows `sky`, `catalog`, and `sky` added to `ephemeris` (ARCHITECTURE 2, line 123). Tests: `tests/lint/arrows-u1.test.ts`.
- Gate: the default switched to `"observer"` in `observerSwitch` after CI was green on both switch values. The default's own test (`world/observer.test.ts`) and two end-to-end specs written in U1 (`switch.spec.ts`, `tapmenu.spec.ts`) were changed to read an unset switch as the Observer. None of them is on `main`, and `app.spec.ts` is untouched.
- Next: the Fable audit reads the branch. After it, the old rig is removed in its own commit (rule 7), and parity is then tested against the golden file.
- For a fresh session: the old rig and its switch are gone (see "U1 audit and fixes"). Local e2e: `PW_CHROMIUM_PATH=/opt/pw-browsers/chromium pnpm e2e`. `node tools/guard.js origin/main` is the CI guard.

## U1 flags (ARCHITECTURE against the code and the numbers)

- **U1-A1 (decided 8 Dec 2026: 1 m within 5,000 AU, 2 m within 15,000 AU; see "U1 audit and fixes"): the precision guarantee of ARCHITECTURE 4.8 (`docs/ARCHITECTURE.md:359`) does not quite hold at its edge.** "Within 15,000 AU … right to 1 metre." At 15,000 AU a 64-bit number holding metres (about 2.2×10¹⁵) steps by 0.25–0.5 m, and `relative()` makes several roundings, so the error reaches just over 1 m. T-F7 measured, over five seeds of 10,000 random pairs: worst 1.00–1.08 m with every position and origin within 15,000 AU of its own frame's origin; 0.71–1.03 m even with everything within 15,000 AU of the common ancestor; 0.28–0.50 m within 5,000 AU. Conservative reading taken: T-F7 keeps the 1 m bound and tests the radius 5,000 AU. Nothing in U1 places anything near the edge (Neptune is 30 AU). For the owner: either the guarantee's radius becomes 5,000 AU, or its bound becomes 2 m at 15,000 AU. This matters in U3, where the homing rule gives a star a `SYS` frame within 15,000 AU.
- **U1-A2: depth bands must measure depth along the line of sight (`docs/ARCHITECTURE.md:251`).** Section 4.3 step 1 says items are listed "as today: `{ distance, radius }` from the observer". Near and far are planes, so a body off the axis is shallower than it is distant; built from distances, a band's near plane can lie in front of a body 40° off the axis and cut it. The picture test found it. Taken: `distance` is depth along the line of sight (`alongSight`), and items wholly behind the eye are in no band. Nothing else in 4.3 changes.
- **U1-A3: the scale ladder's near rungs and "Take me home" (JOURNEYS 0.3, 2.2) are listed for U1 there, but not in ARCHITECTURE 12.5 or the U1 order of work.** ARCHITECTURE wins; they are not built in U1.
- **U1-A4: what a version 2 link opens that U1 cannot show yet.** `ctl=stand` without `site`, Stand on a world other than the Earth, and `ctl=fly` open as Orbit at `focus` (with `az`, `el`, `fov`). `pos` and `q` are parsed and kept. `dy` and `ov` are parsed; nothing uses them until deep time and overlays exist. The old rig honours `az` and `el` from a version 2 link (in `main.tsx`), so the M2 picture test runs under both switches.
- **U1-A5: the Calculator's pin when there is no evening to pin.** ARCHITECTURE 3.1 says `lockClock("calculator", pin.jd)`. For an out-of-range date there is no `pin.jd`; the clock is locked where it is (`world.clock.jd`), which is what version 1 did (it stopped the clock and left `jd`). F3's second test passes unedited.
- **U1-A6: standing on the Earth, the ground is black until Phase 3.** Layer 2 does not draw the globe while you stand (ARCHITECTURE 4.3); layer 1, the ground, is Phase 3.
- **U1-A7: the tap menu in U1.** (a) Its actions move the Observer, so with the switch on `"rig"` a tap opens nothing; the old rig keeps its focus bar. (b) JOURNEYS 2.3 and 2.5 offer "Look from here" for a point in empty space, but JOURNEYS 2.2 (`docs/JOURNEYS.md:92`) says "U1 for Earth sites, U2 elsewhere". Taken: a point offers only "Fly here" in U1, which ends at the point (Orbit at zero distance), the place "Look from here" would put you. (c) The ghost marker, drop-line and depth slider of JOURNEYS 2.5 are not built; ARCHITECTURE 12.5 does not list them for U1.
- **U1-A8: "where you are" needs thresholds that JOURNEYS 3.2 (`docs/JOURNEYS.md:199`) does not give.** It names the patterns ("above", "from ⟨planet⟩", "from the Sun") but not where one ends. Taken, in `world/hud.ts`: "above" while within 10 radii of the surface; "from ⟨planet⟩" while within 1% of the planet's distance from the Sun (about the Earth's Hill sphere); otherwise the nearest world that qualifies, or the Sun. The named site is Jerusalem, within 0.01°. On the hilltop, "Home" means within 1 km of the TOPO origin. These are display choices, not facts, so no Journey number depends on them.
- **U1-A9 (decided 8 Dec 2026: both stay for this merge; version 1's `quality-tag` goes by the Phase 3 gate): version 1's tags and the computed honesty tag disagree, and both are kept.** ARCHITECTURE 6.6 (`docs/ARCHITECTURE.md:597`) says one tag, the weakest on screen, and "anything enlarged" is an Illustration. Version 1's `quality-tag` says "Real data" with enlarged planets on screen, and `e2e/app.spec.ts` (not to be edited, rule 4) requires that, and requires the "Planets ×15" tag. Taken: version 1's two tags stay as they are, and the computed tag (`honesty-tag`) stands first beside them. For the owner: when may version 1's two tags go? Their tests would then move with them.
- **U1-A10 (decided 8 Dec 2026: accepted; the switch is gone with the rig): the default of `settings.observer`.** ARCHITECTURE 12.3 rule 3 (`docs/ARCHITECTURE.md:866`) says `"rig"` is the default. The owner's U1 prompt says to switch it to `"observer"` at the gate when every check passes. Done at the gate, after CI was green with both values. The old rig stays selectable (`VITE_KHU_OBSERVER=rig` or `localStorage["khu.observer"] = "rig"`) until rule 7 removes it.
- **U1-A11: a link to a free point writes no `dist`.** ARCHITECTURE 6.5 rule 4 says the writer always writes `dist` for Orbit. At a free point (where "Fly here" ends) the focus is the point itself (`focus=@EARTH:x,y,z`) and the eye is at it, so there is no distance from the focus; writing `dist=0` was the audit's S3. Taken: no `dist` with a point focus. A version 1 reader of such a link opens the default Earth view, as it does for any focus it does not know. In U1 a point may name only a spine frame (EARTH, SOLAR, LOCAL, GALAXY, COSMOS); `BODY` and `SYS` frames join in U2 and U3.
- Also not built, because ARCHITECTURE puts them later: the gold Thread drawn in the sky and its menu (the instruments of 6.3 are U2 hand-over item 9; U1 has the HUD values only), the scale ladder (U1-A3), and the "Rambam's calculation" tag of JOURNEYS 3.5.

## For Hebrew review

New or changed Hebrew strings in U1, for the owner to review. Key, Hebrew, English. **The 32 strings of this first table were approved by the owner on 8 December 2026.**

| Key | Hebrew | English |
|---|---|---|
| `menu.title` | מה לעשות כאן | What to do here |
| `menu.close` | סגירה | Close |
| `menu.point` | נקודה בחלל | Point in space |
| `menu.au` | {{n}} יח״א | {{n}} AU |
| `menu.light` | זמן האור | light takes |
| `menu.action.flyTo` | טוס לשם | Fly to |
| `menu.action.flyHere` | טוס לכאן | Fly here |
| `menu.action.orbit` | הקף | Orbit |
| `menu.action.lookFrom` | הבט מכאן | Look from here |
| `menu.kind.star` | כוכב | star |
| `menu.kind.planet` | כוכב לכת | planet |
| `menu.kind.moon` | ירח | moon |
| `menu.kind.point` | נקודה בחלל | point in space |
| `menu.why.sunNoGround` | לשמש אין קרקע. נסו את „הקף”. | The Sun has no ground. Try Orbit. |

| `tag.model` | מודל | Model |
| `hud.label` | איפה אתם | Where you are |
| `hud.millionKm` | {{n}} מיליון ק״מ | {{n}} million km |
| `hud.atHome` | בבית | Home |
| `hud.home` | הביתה: {{distance}} · אור {{light}} | Home: {{distance}} · light {{light}} |
| `hud.north` | {{v}}° צפון | {{v}}° N |
| `hud.south` | {{v}}° דרום | {{v}}° S |
| `hud.east` | {{v}}° מזרח | {{v}}° E |
| `hud.west` | {{v}}° מערב | {{v}}° W |
| `hud.nothing` | אין דבר על המסך | Nothing on screen |
| `hud.tagList` | מה קובע את התג | What sets the tag |
| `hud.where.site` | על {{world}}, {{site}} | On {{world}}, {{site}} |
| `hud.where.latLon` | על {{world}}, {{lat}} {{lon}} | On {{world}}, {{lat}} {{lon}} |
| `hud.where.above` | {{distance}} מעל {{world}} | {{distance}} above {{world}} |
| `hud.where.from` | במרחק {{distance}} מ{{world}} | {{distance}} from {{world}} |
| `hud.where.fromSun` | במרחק {{distance}} מהשמש | {{distance}} from the Sun |
| `hud.why.enlarged` | {{names}}, מצוירים גדולים מכפי שהם | {{names}}, drawn larger than life |
| `hud.why.ephemeris` | {{names}}, במקומם לפי לוח המיקומים (אפמריס) | {{names}}, placed by the ephemeris |

The five strings of the miles switch (added 8 December 2026), **approved by the owner on 8 December 2026**:

| Key | Hebrew | English |
|---|---|---|
| `units.km` | ק״מ | km |
| `units.mi` | מייל | mi |
| `units.switchTo.mi` | הצגת מרחקים במיילים | Show distances in miles |
| `units.switchTo.km` | הצגת מרחקים בקילומטרים | Show distances in kilometres |
| `hud.millionMi` | {{n}} מיליון מייל | {{n}} million mi |

Units in the menu (km, miles, feet, AU's number, minutes, hours) come from the browser's `Intl.NumberFormat` in Hebrew, not from these files. `hud.where.from` joins "מ" to the world's name ("מצדק", "מכדור הארץ"); please check that it reads well for every body.

## Where things stand

**U1 (Observer core), pull request 4, is merged to `main` (8 December 2026).** The Fable audit's findings are fixed and the old rig is removed (see "U1 audit and fixes" above); the owner has decided U1-A1, U1-A9 and U1-A10 and approved the Hebrew. Phases 1 and 2 and the design (pull request 3) are merged to `main`. The design documents stand as the owner approved them on 8 December 2026: ARCHITECTURE v2, SPEC-SKY v1 and JOURNEYS v1 as the working draft. What follows in this section is the Phase 2 record, kept as it was; its document table is out of date.

**Phase 2 (Calendar core) is built on branch `phase-2` and waiting at its gate.** Phase 1 was merged to `main` (PR #1). `packages/calendar` passes every golden vector and the @hebcal/core cross-check for years 1–6000. The Calculator shows each step of the spec. Fable's Phase 2 audit returned **PASS WITH FINDINGS**. It found no wrong number in `packages/calendar` and reproduced every vector independently. Per the owner, findings F1–F3 are fixed on `phase-2`, each with regression tests, and F4–F9 are carried as flags (see Flags). M2–M4 from the Phase 1 audit are still open and untouched, as the owner decided. The Phase 0 documents still wait for the owner's approval (below). Phase 2 was built against them as written.

| Document | State |
|---|---|
| docs/PLAN.md | Approved by use |
| docs/SPEC-RAMBAM.md v1.0 | Draft. Awaiting human review (its section 9) |
| docs/ARCHITECTURE.md v1.0 | Draft. Awaiting owner's approval |
| docs/STORYBOARDS.md v1.0 | Draft. Awaiting halachic review (its section 5) |

## Next step

- **Now:** U1 and Phase 3 are merged to `main` (8 December 2026). The re-audit's recommendations R1, R2, R3 and its two smaller notes are fixed in a follow-up pull request. Next is U2.
- **Then:** U2, U3, U4 (ARCHITECTURE 12.5).

The Phase 2 list, as it was:

1. ~~Fable audits the Phase 2 pull request.~~ Done: PASS WITH FINDINGS. F1–F3 fixed on `phase-2`. F4–F9 flagged.
2. Owner reviews the updated preview of `phase-2` and merges PR #2.
3. Then Phase 3, Moon and sky, on branch `phase-3`. M2–M4 stay flagged until the owner schedules them.

## Phase 2 gate (ARCHITECTURE 12)

| Hand-over item | State | Where |
|---|---|---|
| `calendar` passes every vector | Done. Every value of all five lists in `rambam-vectors.json` (21 calendar, 14 dates, 19 tekufot, 12 mean positions, 16 visibility with every step), plus the identities I1–I9 and the Rambam's own figures of SPEC 8.7 | `packages/calendar/src/vectors.test.ts`, `calendar.test.ts` |
| Cross-check | Done. Rosh Hashanah, leap years, year lengths and every month length agree with `@hebcal/core` 6.17.1 for years 1–6000, with zero mismatches. The molad of Tishrei agrees for years 2–6000 | `packages/calendar/src/crosscheck.test.ts` |
| Calculator shows each step of the spec | Done. Hebrew or civil date in. Out: the date and its evening, the month's molad, the year's structure (Rosh Hashanah, dechiyot, type, every month with its first day and molad), the tekufot of Shmuel and Rav Ada, tal u'matar, Birkat HaChamah, and all 34 values of SPEC 4.10 with their chapter and halacha. Hebrew and English. The sky is pinned to 20 minutes after sunset in Jerusalem that evening, and the clock controls are disabled in Calculator mode. If an evening cannot be pinned, the panel says so (fixed after audit finding F3). Views are links (`mode=calculator&hd=4938-2-2`) | `apps/web/src/modes/calculator/` |
| E2E: Calculator shows 11°11′ for 2 Iyar 4938 | Done, on desktop and phone | `apps/web/e2e/app.spec.ts` |
| Fable audit clean | PASS WITH FINDINGS. F1–F3 fixed with regression tests. F4–F9 carried as flags, per the owner | see Flags |

### Checks, as run on 8 Dec 2026 (Phase 2, after the F1–F3 fixes)

- `pnpm lint`, `pnpm typecheck` (TypeScript 7.0.2): clean.
- `pnpm test`: 363 tests in 16 files pass. 6 of them are new regression tests: 2 for F1, 2 for F2 and 2 for F3.
- `pnpm e2e`: 31 pass, 1 skipped (wheel zoom on the phone). That includes three new tests, each run on desktop and phone: F1 (`hd=1-7-1` opens), F3 (the clock controls are disabled while pinned and come back in Explore) and F3 (`hd=9999-1-1` says the sky cannot be shown).

### Checks, as first run on 8 Dec 2026 (Phase 2, before the audit)

- `pnpm lint`: clean. `packages/calendar` is under `khu/calendar-integers`: every division sits inside `Math.floor`, no float literals.
- `pnpm typecheck` (TypeScript 7.0.2): clean in all five workspaces.
- `pnpm test`: 357 tests in 15 files pass (224 before Phase 2). `packages/calendar` has 118 of them, and `apps/web` gained 15 (calculator model, formats, URL).
- `pnpm e2e`: 25 pass, 1 skipped (wheel zoom on the phone). Three new tests cover the Calculator: 2 Iyar 4938 by typing (arc 11°11′, first longitude 11°27′, "will be seen", the sky pinned to that evening), a Hebrew link with the year's structure, and a civil date.
- `pnpm build`: the JS bundle is 1.37 MB, 392 kB gzipped (was 1.3 MB and 377 kB). Splitting it is still Phase 7 work.

### Notes from Phase 2 (no spec conflict, recorded for the audit)

- **Field names.** `rambam-vectors.json` was written by `rambam_ref.py`, and seven of its field names differ from SPEC 4.10: `seasonAdj`, `meanAnom`, `circuitFrac`, `long4Adj`, `geoAdj`, `apogeeThirds`, `sunCourseThirds` and `n`. The code uses the spec's names (`seasonalAdj`, `meanCourse`, `circuitFraction`, `adj4`, `geo`, `apogee`, `sunCourse`, `N`). The vector test maps names only. No value is touched.
- **Units the spec leaves open.** SPEC 4.10 puts `apogee` in thirds but does not give a unit for `sunCourse`. Mean sun minus apogee is not a whole number of seconds, so `sunCourse` is in thirds too, as in the JSON. Fractions are `{ num, den }`. The result also carries the rounded forms that later steps use (`sunCourseDeg`, `trueSunMin`, `nodeMin`, …) and `fourthFraction`, which 4.10 does not list.
- **Stopped evenings.** When the procedure stops (`MOON_BEHIND_SUN`, `ELONGATION_TOO_LARGE`), values after the stop are left out, not zeroed. B16 still reports `dblElong`, as in the JSON.
- **D8 in the Calculator.** It shows the quick-rule verdict whenever the quick rule applies, as SPEC 4.9 says, and shows the full calculation beside it. SPEC 9 item 4 (which verdict to show in the two conflict cases) is still the reviewer's.
- **Civil dates before 1582 are Julian in the app** (ARCHITECTURE 3). SPEC 8.3 and 8.6 print proleptic Gregorian dates. So 2 Iyar 4938 appears as 21 April 1178 (Julian), and its evening as 20 April. These are the same days.
- **Hebcal's molad** cannot be built for year 1, because BaHaRaD falls on Hebcal's day 0. So the molad cross-check starts at year 2. Year 1's molad is golden vector A1. Rosh Hashanah and month lengths are cross-checked from year 1.
- **`JDN_OF_EDAY_0` lives in both `time` and `calendar`.** `calendar` may import only types from `time` (ARCHITECTURE 2).
- **Halacha numbers** in the Calculator follow SPEC's Sefaria division. Where the spec cites a chapter only, the Calculator does too (chapter 17 throughout, chapter 13 for the true sun).
- **Tal u'matar and Birkat HaChamah** follow SPEC 3.3. The Calculator says these rules come from the Gemara and are waiting for the reviewer.
- **On a phone**, Calculator mode hides the "Fly to" bar to make room for the panel.
- **Not in Phase 2:** the Rambam's positions drawn on the real sky and the bridge test (Phase 3, ARCHITECTURE 8 and 12).

## Phase 1 gate (ARCHITECTURE 12): merged

| Hand-over item | State | Where |
|---|---|---|
| Monorepo | Done. pnpm 10 workspaces, Node 22 | `package.json`, `pnpm-workspace.yaml` |
| Lint rules of section 2 | Done, and hardened after audit finding M1. Each rule has a test proving it fires | `eslint.config.js`, `tools/eslint-plugin-khu.js`, `tests/lint/boundaries.test.ts` |
| `packages/time` | Done | `packages/time/src/` |
| `packages/frames` | Done | `packages/frames/src/` |
| `ephemeris` wrapper | Done, except `crescent()` (Phase 3, see below) | `packages/ephemeris/src/` |
| Layers 2–3 drawing real positions | Done. Earth–Moon (km, true scale) and Solar System (AU, enlarged), one pass each, depth cleared between | `apps/web/src/render/` |
| Clock controls | Done. Play, pause, reverse, 8 speeds from real time to a century per second, typed date, Now | `apps/web/src/ui/ClockPanel.tsx` |
| A live link | Done for previews. Production follows on merge | see "Live link" |

### Checks, as run on 8 Dec 2026

- `pnpm lint`: clean.
- `pnpm typecheck` (TypeScript 7.0.2): clean in all four workspaces.
- `pnpm test`: 163 tests in 10 files passed at f55df25. After the M1 fix there are 224 (see the log). They are: time against the golden vectors (JDNs, proleptic Gregorian dates, molad parts, tekufot), Julian/Gregorian conversion, frames precision, ephemeris known events, the lint boundaries, app logic, and i18n completeness.
- `pnpm e2e` (Playwright, desktop and Pixel 7): 19 pass, 1 skipped (wheel zoom on the phone). They cover: both layers draw pixels and labels, the language switch flips `dir`, a shared link reopens the view, the clock jumps, plays, pauses and runs backwards, an impossible date is refused, the data-quality tag, fly-to, and wheel zoom.
- CI (`.github/workflows/ci.yml`) runs lint, typecheck, unit tests and build on every push, and Playwright after that.

### Test evidence for ARCHITECTURE 12

- **Ephemeris sanity:** the March equinox 2027 comes out at 20:24:43 UT on the 20th, inside the one-minute tolerance around the 20:25 in section 12. The new moons of 6 Jan 2000, 21 Aug 2017 and 8 Apr 2024 are within 2 minutes. On 8 April 2024 at 18:42 UT, seen from Dallas, the Sun and Moon are less than 0.05° apart. Jerusalem's sunset on 8 Dec 2026 is 14:35 UT.
- **Frames:** with the tree rooted in megaparsecs and the Sun 8 kpc from the root, `relative()` puts the Moon to within 1 m of an independent kilometre-scale calculation, seen from a camera on the ground. A second test shows that naive subtraction at the root would be off by more than 1 km, so the first test has teeth. Point round trips TOPO↔SOLAR are exact to 1 mm, which is the float64 spacing at 1 AU. Calendar time round-trips to the exact chelek for every molad and tekufah in the vectors.
- **Real frame tree vs. the sky:** the Moon, Sun and Jupiter seen from Jerusalem through the frame tree match `horizontal()` to within 0.02°.

### Live link

A Vercel project now exists and is connected to this repo (set up by the owner, 8 Dec 2026):

- **Team:** "Hersh Mittelman's projects"
- **Dashboard:** https://vercel.com/hersh-mittelman-s-projects/kiddush-hachodesh-universe
- **Phase-1 preview** for f55df25: Ready at https://kiddush-hachodesh-universe-g26lbi85u-hersh-mittelman-s-projects.vercel.app. PR #1 checks were 6/6, Vercel included. Each new push to `phase-1` gets its own preview.
- **Production** (`main`): PR #1 has merged, so `main` now holds the app. Production (https://kiddush-hachodesh-universe.vercel.app) was not re-checked during Phase 2. `vercel.json` sets the install command, the build command and `apps/web/dist`. Pushes to `phase-2` get their own previews.

## To verify before coding the affected part

- [x] **Yallop crescent constants against NAO Technical Note 69 (checked 8 December 2026, Phase 3).** Read in the paper itself (B.D. Yallop, NAO Technical Note 69, the copy linked in ARCHITECTURE's sources; its text layer drops decimal points, so each number was read as its digit string and placed by the paper's own checks). They agree with ARCHITECTURE 7.3 in every digit: equation 6.1, `q = (ARCV − (11.8371 − 6.3226 W′ + 0.7319 W′² − 0.1018 W′³)) / 10`; Table 5, A above +0.216, B above −0.014, C above −0.160, D above −0.232, E above −0.293, F at or below; equation 4.1, best time `(5 Ts + 4 Tm) / 9`. W′ is the topocentric width, equations 3.8–3.10: `SD = 0.27245 π`, `SD′ = SD (1 + sin h sin π)`, `W′ = SD′ (1 − cos ARCL)`, with h the Moon's geocentric altitude and π its horizontal parallax. Section 6 derives the limits +0.216, −0.232 and −0.293 from ARCL 12°, 8.5° and 8° with DAZ 0 and Bruin's width; `crescent.test.ts` repeats those derivations.
- [x] **TypeScript 7 with every tool in the stack (checked 8 Dec 2026).** TypeScript 7.0.2 (the native compiler) has no JavaScript compiler API. typescript-eslint 8.75 needs `typescript >=4.8.4 <6.1.0` and uses that API to parse. Resolution:
  - Type checking runs on TypeScript 7.0.2, installed as `typescript7` (`npm:typescript@7.0.2`) and called by each workspace's `typecheck` script.
  - The `typescript` package itself is pinned to **6.0.3**, the newest version typescript-eslint supports, and is used only by ESLint to parse.
  - Vite 8 and Vitest 5 do not use the TypeScript compiler, so they are unaffected.
  - Revisit when typescript-eslint supports TypeScript 7.

## Notes from Phase 1 (no spec conflict, recorded for the audit)

- **Hebrew numerals** use ASCII `'` and `"`, as in ARCHITECTURE 7.1's example (`תשפ"ז`), not the Hebrew geresh and gershayim (׳ ״). This is a one-line change if the reviewer prefers the Hebrew marks.
- **`formatMoladSign`** is read as the molad's siman, "weekday-hours-chalakim" (BaHaRaD = `2-5-204`), following STORYBOARDS 1.2 item 4. `moladParts` gives the same split as numbers.
- **Calendar time on the real timeline** follows ARCHITECTURE 3: Jerusalem mean time, UT + 35.2354°/360. SPEC-RAMBAM 1.2's `JD = 347996.25 + t/25920` is the same formula read as *local* JD. They agree. The molad's meridian is still an open question (ARCHITECTURE 14.4).
- **Default language** follows the browser (Hebrew if it is set to Hebrew, otherwise English) until the owner decides "Hebrew-first or English-first". A link's `lang=` overrides it.
- **The Earth** is a schematic latitude–longitude grid with Jerusalem marked. Real imagery waits for the NASA licence check. The Moon is plain grey.
- **The Sun's place in the galaxy** is fixed, 8,200 pc from the centre toward Sgr A* (a model, ARCHITECTURE 9). Its galactic orbit is ignored until Phase 5.
- **Depth ranges:** when a layer's contents span more than 100,000 : 1, the nearest object keeps its depth precision (`apps/web/src/world/camera.ts`, `depthRange`). *Corrected after the audit:* this file used to say farther bodies "still show as markers". They do not, because turning depth testing off does not stop far-plane clipping. See flag M2.
- **Solar System enlargement** grows with camera distance, up to ×60 for planets and ×15 for the Sun. The Moon's distance from the Earth is scaled with it as the Earth–Moon layer fades out (ARCHITECTURE 4.5). A "Planets ×N" tag shows whenever bodies are enlarged, and the "True scale" switch turns it off.
- **Real-data range:** the clock is limited to 3000 BCE – 3000 CE. The tag reads "Real data" for 1600–2200 and "Real data, approximate" outside that range (ARCHITECTURE 3).
- **Not in Phase 1** (later phases per ARCHITECTURE 12): ground view (layer 1), crescent, tap-for-info cards, packages `calendar`, `physics` and `lessons`, self-hosted fonts, loading the 3D code after first paint, and the performance tiers. The lint rules for `calendar`, `physics` and `lessons` already exist and are tested against virtual files at their future paths.
- The JS bundle is 1.3 MB, 377 kB gzipped. Splitting it for the 4-second first view is Phase 7 work (ARCHITECTURE 11).

## Phase 0 gate

- [ ] Owner approves SPEC-RAMBAM, ARCHITECTURE and STORYBOARDS
- [ ] Reviewer named for SPEC-RAMBAM section 9 and STORYBOARDS section 5
- [x] Licences checked for code libraries, star catalog, galaxy catalog, planet textures, Rambam translation
- [ ] Licences to confirm: NASA Blue Marble, NASA Moon kit, NASA SVS Deep Star Maps
- [ ] Public-domain Hebrew edition of the Rambam chosen and recorded

## Open decisions for the owner

- [ ] Project name
- [ ] Main audience
- [ ] Hebrew-first or English-first (interim: follow the browser)
- [ ] Free and public, or a paid or school version later (affects which texts and data may be used)
- [ ] Whether the site closes on Shabbat and Yom Tov
- [ ] Domain
- [x] Connect the repo to Vercel (done by the owner, 8 Dec 2026)

## Flags

No golden-vector expected value was changed. The earlier claim here that "no code disagrees with a spec" was wrong. Fable's Phase 1 audit found the mismatches below with ARCHITECTURE, recorded as found.

### Fixed

- **M1: lint import boundaries had holes (ARCHITECTURE 2).** Fixed on `phase-1`. No current code exploited any of them, and no app code was changed.
  - **What Fable found:**
    - Relative cross-package imports passed: `packages/frames` importing `../../ephemeris/src/index.ts`; `calendar` importing `../../frames/...` or a relative path into `node_modules/astronomy-engine`. The arrow rule at `eslint.config.js:51-54` matched only `@khu/...`, and the calendar rule at `:98` exempted anything starting with `..`.
    - Dynamic imports under `packages/` passed: `import("three")`, `import("react")`, `import("astronomy-engine")`, `import("@khu/ephemeris")`.
    - Non-.ts files passed: `.tsx`, `.mts`, `.js` (the glob at `:80` was `**/*.ts` only).
    - A new `packages/<anything>` got no drawing or DOM rule (`ALLOWED` at `:42-48`).
    - Hebcal subpaths such as `@hebcal/core/dist/...` passed in source files (`:23` matched the bare name only).
    - DOM APIs beyond the eight names at `:37` passed: `globalThis.document`, `self`, `fetch`, `Worker`, `history`, `HTMLCanvasElement`.
    - Calendar integers-only (`:107`, `:111`) let through `7/2`, `Math.PI`, `parseFloat("0.5")` and `2 ** -1`.
    - The test-file override (`:119-125`) dropped the arrow and astronomy-engine rules.
  - **The fix:** a local plugin, `tools/eslint-plugin-khu.js`, applied to every JS/TS file type.
    - `khu/boundaries` resolves each module reference to the zone it lands in before applying the arrows of ARCHITECTURE 2. Module references are static imports, re-exports, dynamic `import()`, `require()`, `import x = require()` and type-level `import("…")`. Relative paths, `node_modules` paths, `@khu/*` names and subpaths all resolve.
    - A package not in the arrow table gets no arrows. Non-literal module names are refused under `packages/`.
    - Test files keep every rule. They may additionally use Hebcal, Node built-ins and the reference data. A calendar test may also use `vitest`.
    - Package source may not use Node built-ins, because packages run in the browser.
    - `khu/no-dom` checks the global scope by scope analysis, so a local variable named `self` is not flagged. It also catches `globalThis.X` and `globalThis["X"]`.
    - `khu/calendar-integers`:
      - Division only directly inside `Math.floor`, `Math.trunc` or `Math.ceil`; no `/=`.
      - `**` only with a non-negative integer literal exponent.
      - `Math` limited to `floor`, `trunc`, `ceil`, `abs`, `sign`, `max`, `min` and `imul`.
      - No float literals, `parseFloat`, `Number()`, `Number.EPSILON` and friends, typed float arrays, or `toFixed`, `toPrecision` and `toExponential`.
  - **Tests:** `tests/lint/boundaries.test.ts` grew from 28 to 89 cases, one or more per hole.

- **F1: Hebrew year 1 blanked the whole app.** Fixed on `phase-2`.
  - **What Fable found:** tekufat Tishrei of year 1 falls before eday 0, so its time is negative, and the formatter threw "t must be non-negative, got -301320". Typing year 1 or opening `hd=1-7-1` left an empty page. The throw was at `apps/web/src/modes/calculator/model.ts:103` (the catch at `:116-117` covered only visibility), from `packages/time/src/index.ts:153`.
  - **The fix:**
    - The Calculator formats calendar moments with `calendar.splitChalakim`, which floors the day, so negative moments are valid (`formatChalakimTime`).
    - A tekufah before 1 Tishrei of year 1 shows "before 1 Tishrei of year 1" in place of a Hebrew date.
    - The panel also catches any failure to build its model and shows a message instead of unmounting the app.
    - `packages/time` is unchanged.
  - **Tests:** `model.test.ts` (2) and an end-to-end test.
- **F2: a caller could corrupt the engine's tables.** Fixed on `phase-2`.
  - **What Fable found:** `visibility()` returned `circuitFraction` and `fourthFraction` as the table objects themselves, and the tables were read-only in types only (`packages/calendar/src/rambam.ts:241`, `:245`; tables at `:77`, `:79`).
  - **The fix:**
    - Every table in `rambam.ts`, and each of its rows and fractions, is frozen.
    - `visibility()` returns copies of the two fractions.
  - **Tests:** `calendar.test.ts` (2). One mutates a result and recomputes. The other asserts every table is frozen.
- **F3: the sky was not pinned in Calculator mode (ARCHITECTURE 6.4).** Fixed on `phase-2`.
  - **What Fable found:**
    - The clock controls stayed live, so after pressing play the sky moved while the panel still showed the chosen date.
    - For dates outside the clock's range the pin was skipped silently: `hd=9999-1-1` showed today's sky, tagged "Real data".
    - Places: `apps/web/src/App.tsx:66-69` and `apps/web/src/modes/calculator/CalculatorPanel.tsx:23-27`.
  - **The fix:**
    - `modes/calculator/pin.ts` (`pinTarget`) gives 20 minutes after sunset in Jerusalem on the chosen evening, or says why it cannot.
    - The clock is stopped and set there.
    - In Calculator mode every clock control is disabled, with a note saying the sky is pinned. They come back in Explore.
    - When an evening cannot be pinned (outside 3000 BCE–3000 CE, or no sunset found), the panel says so and says that the sky behind it is not this evening.
  - **Tests:** `pin.test.ts` (2) and two end-to-end tests.

### Open, carried as found (owner: do not fix now)

Phase 2 changed none of the code named in M2–M4 and did not need to. M2–M4 stay open. F4–F9 are from Fable's Phase 2 audit, with the file and line references exactly as Fable gave them. The F1–F3 fixes may have moved those lines a little.

- **F4: Hebrew shows Rambam references reversed (missing LTR isolation).** `apps/web/src/modes/calculator/CalculatorPanel.tsx:95`, `:108`, `:115`, `:172`.
- **F5: wrong source tag on tal u'matar.** It says "Rambam 9:3, 10:3" for a rule whose source is the Gemara. The tekufot table and Birkat HaChamah carry no tag. `CalculatorPanel.tsx:172`, `:175`.
- **F6: a hardcoded "r" regaim suffix bypasses i18n.** `CalculatorPanel.tsx:162`.
- **F7: civil-date entry escapes the year cap and breaks the link.** The parser rejects `hd=13759-9-19`. `CalculatorPanel.tsx:284` vs `:259`; `apps/web/src/url.ts:23`.
- **F8: no upper bound or input checks on the year in the engine.** `isLeap(2.5)` returns false, and huge years lose exactness silently. `packages/calendar/src/fixed.ts:18`, `:23-31`; `tekufot.ts:23-34`; `arith.ts:26`.
- **F9: the package exports more than the SPEC 5 surface.** `packages/calendar/src/index.ts:5-8`.

- **M2: bodies vanish beyond the far plane when zoomed in.** `apps/web/src/world/camera.ts:43` sets far = near × 100,000. At `apps/web/src/render/layers/SolarLayer.ts:94-97`, turning depth testing off does not stop far-plane clipping. The Sun vanishes at Mars focus, and Saturn, Uranus and Neptune are clipped at Mercury distance. This contradicts the note under "Notes from Phase 1" that farther bodies still show as markers.
- **M3: `flyTo` during a flight jumps back to the old body.** `apps/web/src/world/world.ts:110` and `:88-90`.
- **M4: the React store is updated every frame while paused.** `apps/web/src/render/Sky.tsx:99`. ARCHITECTURE 3 says at most 10 times a second.

Any new mismatch between code and a spec goes here, with file and line, before any fix. *Corrected after the audit:* this file used to say Phase 2 found none. That no longer holds. Fable's Phase 2 audit found F1–F9 above. No expected value in `rambam-vectors.json` was changed, and every one passed the first time it was run against the implementation.

## Log

- 7 Dec 2026: PLAN, SPEC-RAMBAM, reference code and vectors committed. ARCHITECTURE, STORYBOARDS, this file and an updated CLAUDE.md written.
- 8 Dec 2026: Phase 1 built on `phase-1`, tests first: time, frames, ephemeris, lint boundaries, then apps/web with layers 2–3, clock controls, fly-to, labels, Hebrew/English and URL views. The TypeScript 7 check is resolved (above). Stopped at the Phase 1 gate.
- 8 Dec 2026: Fable's Phase 1 audit returned PASS WITH FINDINGS, with every reported check reproduced. Per the owner: M1 fixed (lint boundaries rebuilt as `tools/eslint-plugin-khu.js`, 89 lint tests) and M5 fixed (this file: live link and flags). M2–M4 carried as flags. Owner set up the Vercel project. Stopped again at the Phase 1 gate; Phase 2 not started, PR #1 not merged.
- 8 Dec 2026: Phase 2 built on `phase-2`, tests first: golden vectors, identities and the Hebcal cross-check were committed before `packages/calendar`. The Calculator's tests (model, formats, URL, end to end) were committed before its code. All checks pass. Stopped at the Phase 2 gate for the Fable audit.
- 8 Dec 2026: Fable's Phase 2 audit returned PASS WITH FINDINGS. The calendar engine is correct: no wrong number, and every vector reproduced. Per the owner, F1–F3 are fixed on `phase-2` with regression tests written first, and F4–F9 are carried as flags. Stopped again at the Phase 2 gate. PR #2 is not merged, and Phase 3 is not started.
- 8 Dec 2026: Phase 3 built on `claude/project-thread-i0uyer` (on top of `u1`), tests first, in ten steps: the crescent and Yallop, the bridge test, the home star file, the gradient sky with refraction, layer 1 and Stand in Jerusalem, the Hebrew-date jump, `packages/lessons`, Learn mode, the Prologue and Lessons 1–3, and version 1's quality tag retired (U1-A9). All checks pass. Stopped at the Phase 3 gate for the Fable audit.
- 8 Dec 2026: Fable's Phase 3 audit (`docs/audits/PHASE3-AUDIT.md`) returned NO-GO with two small blockers. B1, B2 and S1–S8 fixed on pull request 7, tests first. All checks pass.
- 8 Dec 2026: the owner approved the PR 4 merge and all Phase 3 Hebrew, chose "along the Sun's road" (P3-1) and accepted Lesson 3's heights as seen from Jerusalem. Applied on pull request 7.
- 8 Dec 2026: Fable's re-audit of pull request 7 returned GO; merged to `main` under the owner's standing instruction. R1, R2, R3 and two smaller notes fixed in a follow-up pull request.
