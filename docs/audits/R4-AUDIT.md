# Audit of R4: Unit F, will the Moon be seen (chapter 17), Diagram 4 and the Calculator link

Auditor: Claude Fable 5.2, 17 December 2026. Pull request 26 at `15ea895` (26 files; base `main` at `ec5e329`). I did not write any of it. This audit changes no other file.

## Verdict: NO-GO as it stands, on two small blockers. GO once B1 and B2 are fixed and GitHub's run is green.

The Rambam's example is right. Every figure Unit F shows for 2 Iyar 4938 came out of `packages/calendar` in my own script and works out by hand from chapter 17: 11°27′, 10°27′, 4°03′, 1°01′, 11°28′, 2°18′, 13°46′, 2°35′, 11°11′, seen by the third limit. The tables of 17:5, 17:8, 17:10 and 17:12, the quick rules and the five limits agree with the Hebrew, apart from the two corrected readings, which are shown beside the printed ones. The limits chart is the calendar's rule on every evening the Rambam computes in 400,000 days (my own full sweep). The gate holds: the Calculator's 11°11′ test passes unedited, its sky stays pinned, and the link opens the same evening in both directions (I also ran it for 1 Adar 5781). Nothing frozen was touched, `REPLACED_R4` is like for like, and N1 and N2 of the R3 re-check are fixed and tested.

The two blockers are both sentences that state something false while every check passes:

- **B1.** Beat f6 says of 1 Adar 5781 that an arc of 10°03′ is "above 9° but below 10°". It is above 10°.
- **B2.** On about 3% of the evenings the Rambam computes, the line "Second latitude" shows a change of sight that is not his figure (0°08′ in Dagim, where 17:8 gives 12′).

I did not look at GitHub's run on `15ea895`.

## What I ran

| Check | Result |
|---|---|
| `pnpm lint` | exit 0 |
| `pnpm typecheck` | exit 0 |
| `pnpm test` | exit 0; 2,775 tests in 161 files |
| `pnpm -s guard` | exit 0; 208 test files at `ec5e329`, 210 here; no test deleted or loosened; frozen paths unchanged |
| `pnpm build` | exit 0; `index-*.js` 2,355.48 kB (gzip 731.90), `RambamMode-*.js` 382.50 kB, as STATUS says. I did not rebuild `main` to measure the difference. The main bundle holds no halacha of chapter 17 and no rendering ("Sartan, subtract" occurs only in the section's chunk) |
| e2e as asked (`rambam*.spec.ts`, `app.spec.ts`, desktop and phone) | 139 passed, 1 skipped (the wheel-zoom test on the phone, as before) |
| Frozen files | The diff touches nothing under `packages/`, `content/`, `docs/SPEC-RAMBAM.md`, `docs/reference/`, `CLAUDE.md` or `e2e/app.spec.ts` |
| `REPLACED_R4` | Two lines, each replacing the line `REPLACED_R3_MOON` left: `["d", "e"]` → `["d", "e", "f"]` and `rambam-unit-f` → `rambam-unit-g` disabled. Like for like; a guard test holds it |
| The example, my own script on `packages/calendar` | Day 29: true Sun 37°09′, true Moon 48°36′, first longitude 11°27′, first latitude 3°53′ south, Moon in Shor; second longitude 10°27′, second latitude 4°03′ south; circuit 1/4, 1°01′; third longitude 11°28′; +1/5, 2°18′; fourth longitude 13°46′; share of the land's latitude 2°35′; arc 11°11′; `LIMITS`, `VISIBLE`. Day 307855 (1 Adar 5781): first longitude 10°41′, arc 10°03′, `LIMITS`, `NOT_VISIBLE` |
| The same by hand from the halachot | 48°36′ − 37°09′ = 11°27′; Shor, so −1° (17:5): 10°27′; south, so +10′ (17:8): 4°03′; 18° of Shor, a quarter (17:10): 1°00′45″ → 1°01′; south and Gedi to Te'omim, added (17:11): 11°28′; Shor, a fifth added (17:12): 2°17′36″ → 2°18′, 13°46′; two thirds of 3°53′ = 2°35′, south, subtracted: 11°11′; above 11° with a first longitude of 11° or more (17:19): seen |
| The tables against the Hebrew in `content/sources` | `LONGITUDE_PARALLAX` 59, 60, 58, 52, 43, 37, 34, 34, 36, 44, 53, 58: agrees with 17:5 except Sartan (print מ"ג). `LATITUDE_PARALLAX` 9, 10, 16, 27, 38, 44, 46, 45, 44, 36, 27, 12: agrees with 17:8 except Deli (print כ"ד). `CIRCUIT_FRACTION` agrees with all fifteen bands of 17:10. `FOURTH_FRACTION` agrees with 17:12. `LIMITS` (9, 13), (10, 12), (11, 11), (12, 10), (13, 9) agree with 17:17–21; the quick rules 9/15 and 10/24 with 17:3–4 |
| The chart's rule, my own full sweep | `verdictAt` against the calendar on every day from 0 to 399,999: 35,282 evenings with status OK, no difference in stage or verdict. All six outcomes occur |
| The 24 renderings | Read against the Hebrew. They follow it; three notes under Remarks |
| The app, by Playwright (my own scripts, the built app) | Unit F, all eight beats and the guess, desktop (1280 × 800) and phone (Pixel 7), English and Hebrew. Every label tapped for its card. Days 0, 28, 30, 58, 100, 324, 1209 and 307855 read line by line. 44 computed evenings in all four cases for labels over points, over ticks, over each other and outside the drawing; 20 evenings for which parts a tap can reach. The Calculator link both ways for 2 Iyar 4938 and 1 Adar 5781. No page error, no sideways scroll |

Screenshots are in `/mnt/project-files/audits/` as `r4-*.png` (12 files).

## Blockers

### B1. Beat f6 says 10°03′ is below 10°

`locales/en.json:605` and `locales/he.json:605`. On screen, in both languages:

> On 1 Adar 5781 the arc is 10°03′ and the first longitude 10°41′: the arc is above 9° but below 10°, the longitude short of 13°, so the Moon is not seen.

The arc is above 10°. The limit that applies is the second (17:18): an arc above 10° needs a first longitude of 12° or more, and 10°41′ is short of it. The verdict is right; the reason given is false. Each number is a checked value, which is why the check runner passes: nothing checks the relation the words state.

To clear it: "the arc is above {{l1arc}}° but not above {{l2arc}}°, and the longitude is short of {{l1}}°" (17:18), in both languages, and a check that B10's arc lies between those two bounds.

### B2. The line "Second latitude" shows a change of sight that is not the Rambam's

`RambamMode.tsx:621–622`. The line works the change of sight backwards from the two latitudes' sizes. When a small north latitude turns south after the change of sight (SPEC-RAMBAM decision D5, vector B13), the result is neither his figure nor his rule:

- Day 324 (the Moon in Dagim): the line reads "second latitude: 0°10′ − 0°08′ = 0°02′ south". 17:8 gives 12 minutes for Dagim: 0°10′ north less 0°12′ is 0°02′ south.
- Day 1209 (Sartan): "0°21′ − 0°15′ = 0°06′ south". The calculation uses 27 minutes.
- For B13 (+0°10′, then −0°36′) the same code gives "0°10′ + 0°26′ = 0°36′ south": the wrong figure, and "added" for a north latitude, where 17:7 says subtract.

This happens on 1,006 of the 35,282 evenings he computes in 400,000 days (2.9%). The line is tagged as the Rambam's calculation, and the figure is not in his table. The calendar's own result is right; only the line is wrong.

To clear it: take the change of sight from `LATITUDE_PARALLAX[moonSign]` and write the line with directions ("0°10′ north − 0°12′ = 0°02′ south"). Add a test over a sweep that the figure in the line is the table's on every computed evening, and one at B13.

## Should fix

### S1. Beat f7's "first longitude above 10°" is held by the wrong limit

`units.ts:613`, `en.json:609`, `he.json:609`. The beat says "The arc is above 11° and the first longitude above 10°, so by the limits the Moon will certainly be seen". The 10 is filled from `calendar.limit(3)`, the limit for an arc above 12°. For an arc above 11° the limit is 11° (17:19), as beat f6 and the guess's answer say. The beat follows the transcription's words ("יתר על עשרה"), but it reads as the rule, and the check behind the number holds something else. Say that 17:22 as transcribed reads "more than ten", that the limit in play is the third, 11° or more, and that 11°27′ meets it. Hold the "ten" by the quote only.

### S2. The card "The change of sight in longitude" shows the second longitude as its figure

`cards.ts:146`. The label "Second 10°27′" opens a card titled "The change of sight in longitude" with "This evening: 10°27′". The change of sight this evening is 1°00′. Show "1°00′ → 10°27′", as the circuit's card does, or name the card for the second longitude.

### S3. "Seen from the Earth it stands lower" is cited to 17:6

`en.json:589` and `:432`, `he.json:589` and `:432`. 17:6 says only that the true place is not the place where the Moon is seen, and that there is a difference in longitude and latitude. That the Moon stands lower is the explanation of the commentaries, not his words. The beat gives it with "(17:6)" and the card's chip says "The Rambam, 17:5–6". Either drop the clause or mark it as an explanation that is not in the halacha.

### S4. The third and fourth longitudes and the arc of vision are drawn as marks on the Sun's road

`VisibilityDiagram.tsx`. The Rambam gives these as numbers; he does not say they are places on the Sun's road, and the fourth longitude and the arc are not distances along it. The horizon card's "Sizes and limits" names only the road's slope and the Sun's depth as the app's choice, and the tag list says his figures are "each placed at its figure". Add to the card and to the tag's reason that these three marks are set out along the road only to compare their lengths. See owner flag 6.

### S5. Layout of the horizon sketch

At 3 units to a degree the whole calculation occupies a small corner of the drawing, and four marks of the example (10°27′, 11°11′, 11°27′, 11°28′) nearly coincide (`r4-en-desktop-f5-day29.png`, `r4-he-phone-f5-day29.png`).

- **Labels do not point at what they name.** "First longitude", "Second", "Third", "Fourth" and "Arc of vision" stand in a column beside the road with no line to their marks, and the column's order is not the marks' order. On the Hebrew phone "הירח, כפי שנראה" stands under the horizon beside the Sun, far from the green Moon.
- **"The Sun's road" lies over the Sun** in English on the desktop, on all 44 evenings I looked at.
- **Labels over marks.** Over 44 evenings on four screens (176 views) I counted a label lying over a mark 172 times: "Second" 58, "Moon, as seen" 45, "Sun" 24, "Third" 18, "The Sun's road" 15, "Arc of vision" 7, "Fourth" 5. A view can count more than once.
- **Labels past the drawing's edge**: "Arc of vision" in 25 cases (days 28, 176, 382, 441 and others, all four screens), "Fourth" 11, "Third" 9, "Second" 4.
- **Parts under the Moon's grip.** A tap cannot reach the seen Moon's dot on any of 20 evenings, the second longitude's mark on 18, the first latitude's line on 18, the third longitude's mark on 11, on both screens. With the labels on, the labels open the same cards. With the labels layer off, those cards cannot be opened from the drawing.

A larger scale for the sketch (the road needs only about 30°), leader lines, and the grip no larger than the Moon would settle most of it.

### S6. The card for the share of the land's latitude cannot be opened

`cards.ts:151`. `geo` is in `VIS_CARDS` and beats f4 and f5 light a part "geo", but nothing in the drawing and no line opens it.

### S7. Tests that do not hold what their names say

- `e2e/rambam-visibility.spec.ts:114`, "every part of Diagram 4 opens its card": it opens seven. No test opens the cards `quickRules`, `parallax`, `lat1`, `lat2`, `long3`, `circuit`, `visSun` or `geo`.
- `unitF.test.ts:221` steps by 13 days (about 2,700 evenings). STATUS says "every evening of a sweep of 400,000 days". The full sweep takes under a second; step by 1, or change the words.
- No test reads an arithmetic line on any evening but the example, which is how B2 passed.
- No test holds a relation stated in a beat's words (B1, S1). One check per stated comparison would.
- The label test covers seven evenings and does not look for labels over the Sun, over marks or past the edge (S5).

### S8. The chart on evenings outside its range or outside his window

- On 11,554 of the 35,282 computed evenings the first longitude is above 30° or the arc above 20°, and on about 2,700 one of them is negative. The point is then drawn at the chart's edge with the note "Tonight's point lies beyond the chart". It stays in the right region, but about four evenings in ten are off the chart. Axes to 35° and 35° would hold nearly all of them.
- On an evening he does not compute, the chart shows the bounds 9° and 15° without saying they are those of Gedi to Te'omim.

## Remarks

- 17:2: the transcription reads "תדע מקום הירח כמה הוא"; the rendering says "the Moon's latitude" with no bracket. The sense requires latitude; a bracket as in 17:5 would keep the practice.
- 17:22: the transcription's "בין עשר עד ארבע עשרה" and "יתר על עשרה" should join the list of places to check in a printed edition (owner flag 2).
- Beat f4 lists five of the six pairs of 17:12 as if complete; Gedi and Te'omim (+1/6) are missing.
- Day 1209's line reads "Fourth longitude: 0°17′ + 0 of it (0°00′) = 0°17′"; "left as it is" would be his words.
- The layer checkboxes are 13 px on the phone; their words are part of the same label and take the tap.
- No picture test of Diagram 4. The plan's row for R4 does not ask for one.
- Hebrew, tone and names: no exclamation mark and no praise in the new strings; no present-day author is named; the renderings are not Touger's wording; `checks.ts` and `logic.ts` do not import `sources.ts`; nothing under `packages/` changed.
- N1 and N2 of the R3 re-check: `useLabelsApart` now moves a label inside the drawing and the screen first and treats the mazalot's names as fixed; both e2e tests pass on both screens.

## The owner's flags in STATUS

| Flag | View |
|---|---|
| 1. `REPLACED_R4` | Approve. It is the same two lines as R3, moved one unit on, and nothing else is replaced. |
| 2. 17:5 and 17:8 printed against corrected | Right as shown. Check a printed edition, and add 17:15, 17:2 and 17:22 to the same check. |
| 3. 17:15 "אפשר שיראה" | Agree with the builder: the chapter requires "cannot be seen", and the beat and the rendering say what the transcription has. |
| 4. 17:3 "מ"ט" as "from 9" | Agree. 17:4's parallel "מעשר מעלות ועד עשרים וארבע" settles it. |
| 5. Decision D6 stated in beat f4 | Agree; it is stated plainly in both languages. |
| 6. The sketch's slope and depth are the app's choice | Agree with the tags, with S4: the marks for the third and fourth longitudes and the arc are also the app's placement and the card should say so. |
| 7. "End of the unit." | Agree. |
| 8. A second Calculator link | Agree. It works for both evenings I tried, and the sky stays pinned. |
| 9. No enlarged view | Agree in principle, but the sketch is too small as drawn (S5); a larger scale is needed whatever it is called. |
