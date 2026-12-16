# Audit of R3: the Sun's eccentricity from table 13:4, and Unit E, the Moon (chapters 14–16)

Auditor: Claude Fable 5.2, 16 December 2026. Pull request 23 at `c94b7f6` (36 files; base `main` at `a2e93b5`). I did not write any of it. This audit changes no other file.

## Verdict: NO-GO as it stands, on one small blocker. GO once B1 is fixed and GitHub's run is green.

The numbers are right. Every figure Unit E shows came out of `packages/calendar` in my own script, and the Rambam's example of 2 Iyar 4938 works out by hand from his own rows and tables. 2;04,54 is the size that fits table 13:4 best by its worst entry, as claimed. The 34 renderings follow the Hebrew. Nothing frozen was touched, the main bundle grew by 7 kB with none of the section's text in it, the 3D view loads only when asked for, and the Moon can be dragged from where it is drawn in both languages on both screens (the R2 lesson held).

The blocker is an honesty one. On an evening the Rambam does not compute (27 or 28 evenings of every month, so nearly every evening reached by Play or by dragging) the diagram still shows a label "Equation 5°08′" in the same style as his figures. That number is the full construction's own, a float. Its card is tagged "The Rambam's calculation, 15:4–7" and says in the same breath "not computed by the Rambam on this evening".

When this was written GitHub showed `guard` and Vercel green and `check` in progress on `c94b7f6`; `e2e` and `e2e-pictures` had not reported.

## What I ran

| Check | Result |
|---|---|
| GitHub CI on `c94b7f6`, looked at once | `guard`: success. Vercel: success. `check`: in progress. No `e2e` result yet |
| `pnpm lint` | exit 0 |
| `pnpm typecheck` | exit 0 |
| `pnpm test` | exit 0; 2,713 tests in 158 files |
| `pnpm -s guard` | exit 0; 202 test files on `main`, 204 here; no test deleted or loosened; frozen paths unchanged |
| `pnpm build` | exit 0 |
| `e2e/rambam.spec.ts` and `e2e/rambam-moon.spec.ts` | 52 of 52 (26 tests, desktop and phone) |
| `rambam_model_ref.py --check` | "rambam-model-vectors.json matches" |
| Frozen files | The diff touches nothing under `packages/calendar/`, `SPEC-RAMBAM.md`, `rambam_ref.py`, `rambam-vectors.json`, `sky-vectors.json`, `content/sources/` or `CLAUDE.md`. The regenerated file is `rambam-model-vectors.json`, the model's own; the changed keys are the Sun's (`eccentricity`, `geoLongitude`, `distance`, `closureArcsec`, `missParts`, the fit's residuals) |
| Main bundle, `pnpm build` on `main` and here | `index-*.js` 2,337.99 kB on `main`, 2,344.95 kB here: +6.96 kB (gzip 725.85 → 728.25 kB). It holds no halacha, no rendering, no beat words, no "Almagest". The section's chunk went 240.35 → 316.02 kB; `Spheres3D` is its own 24.83 kB chunk, fetched only when "Show the spheres in 3D" is pressed (I watched the request) |
| B1's figures, my own script on `packages/calendar` | 2 Iyar 4938 is day 29, a Friday. Mean Sun 35°38′33″; mean Moon at sunset 53°21′39″, seasonal +15′, at sighting 53°36′39″; mean course 103°21′46″; elongation 17°58′06″, doubled 35°56′12″ → 36°, add 5; correct course 108°21′46″ → 108; equation 5°01′, subtracted; true Moon 48°35′39″ (Shor 18°36′); mean head 182°29′37″, head 177°30′23″ (Betulah 27°30′), tail Dagim 27°30′; latitude course 231°06′ → 231; latitude 3°53′ south. Rows: mean Moon 13°10′35″ a day, 131°45′50″, 237°38′23″ and 22°06′56″ for 10, 100 and 29 days; mean course 13°03′54″, 130°39′00″, 18°53′04″; head 3′11″, 5°17′43″, 1°32′09″. Epoch 31°14′43″, 84°28′42″, 180°57′28″. All as shown |
| The same example by hand from the halachot | 31°14′43″ + 22°06′56″ = 53°21′39″; the Sun in Shor, so +15′ (14:5); 53°36′39″ − 35°38′33″ = 17°58′06″; doubled 35°56′12″, in the row 32–38, add 5 (15:3); 103 + 5 = 108; 5°08′ − 0.8 × 9′ = 5°00.8′ → 5°01′ (15:6–7); 53°36′39″ − 5°01′ = 48°35′39″; 360° − 182°29′37″ = 177°30′23″; 48°36′ − 177°30′ + 360° = 231°06′; 231 − 180 = 51, 3°50′ + 3′ = 3°53′, south (16:12, 16:14) |
| The tables | `MOON_EQ` and `LATITUDE` read entry by entry against the Hebrew of 15:6 and 16:11 in `content/sources`: they agree except at the three places of 15:6 the builder names. `COURSE_ADD` agrees with 15:3. `SEASONAL` agrees with 14:5 except at the one place the builder names |
| The eccentricity, my own Python | Every size from 2;00,00 to 2;10,00 by seconds: the least worst difference from table 13:4 is 0.5007′ at 2;04,54 (−0.50′ at 20°, +0.50′ at 60°). Next are 2;04,53 (0.5018′) and 2;04,52 (0.5069′); 2;04,45 gives 0.5426′. Greatest equation asin(2;04,54 / 60) = 1°59′18″ |
| The Moon's fits, my own Python | Small circle 5;15 at 58;36: worst 2.17′ at 90°; greatest equation 5°08′24″, where the line from the Earth touches the circle, at 95°. 5° × sine against 16:11: worst 0.44′. The full construction's correction against 15:3: worst 0.73° at 5° |
| The app, by Playwright (my own scripts, the built app) | Unit E, all eight beats and the guess, on desktop (1280 × 800) and phone (Pixel 7), English and Hebrew. Every label, the Moon and every arithmetic line tapped for its card. A drag of the Moon a quarter turn. Each layer off and on, the Almagest layer on. Enlarged. The 3D view opened, turned and zoomed by buttons, mouse drag and wheel, and stepped to the next evening. Step, Play at two speeds, a date in 5787, a date before the epoch. 66 evenings (days 0 to 60, then 100, 280, 1,000, 10,000 and 1,999,999) in all four cases for labels over the Moon, over each other and off the diagram. No page error |

Screenshots are in `/mnt/project-files/audits/` as `r3-*.png` (29 files). The ones cited below: `r3-en-desktop-outside-window-day14.png`, `r3-he-phone-outside-window-day14.png`, `r3-en-desktop-equation-card-outside-window-day14.png`, `r3-he-phone-equation-card-outside-window-day14.png`, `r3-he-phone-almagest-layer-day29.png`, `r3-he-desktop-3d-day29.png`, `r3-en-phone-3d-turned.png`, `r3-he-phone-tag-list-covers-its-tag.png`, `r3-en-desktop-unit-e6.png`.

## Blocker

### B1. Outside the Rambam's window a float from the construction is shown as his equation

Open `?mode=rambam&ru=e&rn=14&rs=4` (17 Nisan 4938). The arithmetic lines correctly say the Rambam computes no correct course and no true Moon. The diagram still carries the label "Equation 5°08′" ("מנת המסלול 5°08′"), white name and orange figure like his own (`r3-en-desktop-outside-window-day14.png`, `r3-he-phone-outside-window-day14.png`). Day 35 shows 0°09′, day 100 shows 3°58′.

- The figure is `full.equation`, the full construction's float, rounded to minutes (`MoonDiagram.tsx`, the `moonEquation` label: `view.ok ? … v.moonEq : … full.equation`).
- Its card is `moonEquation`: tag "◆ The Rambam's calculation", chip "The Rambam, 15:4–7", and the line "This evening: not computed by the Rambam on this evening" (`r3-en-desktop-equation-card-outside-window-day14.png`). The label and its own card contradict each other.
- The tag list on those evenings still says the Rambam's figures are "the angles drawn at exactly those figures".
- In days 0 to 60 the Rambam's rule covers days 0, 28, 29, 30, 58 and 59. Every other evening shows this.

SPEC-RAMBAM-MODEL 9.4: "No float is shown as his." 9.2 makes `moonFull.equation` a model arc. CLAUDE.md: the honesty tag is computed from what is on screen. The plan's gate for R3 is "outside the window the Model chip shows"; for the Moon's body it does ("Moon (construction)", Model), for this label it does not.

To clear it: outside the window either drop the equation's label and arc, or name it as the construction's ("Equation by the construction"), give it a Model card that names the Almagest, and keep his card for evenings he computes. Add a test that, on an evening with status other than `OK`, no label on the diagram carrying a number opens a card tagged "rambam" unless the calendar returned that number.

## Should fix

### S1. Outside the window the Moon's chip names the Rambam for a place he does not give

The body's card text is right ("drawn where the full construction of the Almagest puts it: a Model, not his figure"). Its chip still reads "Who states it: The Rambam, 14:1 and 15:4". SPEC 9.2's row for this case asks for the Almagest, "Not in the Rambam's text", and "The Rambam gives no rule for this evening (15:2)".

### S2. The Almagest layer inside the window does not show its own Moon or the gap

SPEC 4.1: when the full construction is shown "both are visible and the gap is labelled"; 9.2 gives the chip "Stands N′ from the Rambam's figure tonight". On day 29 the layer adds the offset circle, its centre and the opposite point (`r3-he-phone-almagest-layer-day29.png`) and nothing says that this construction puts the Moon 3′42″ from his 48°35′39″. Either add the line to the layer's card or change the spec's sentence.

### S3. Where 5;15 comes from is said two ways

The small circle's card says "Radius 5;15 parts, the Almagest's (book V)". Beat e1 says the drawing uses 5;15 at 58;36, "the sizes at which it reproduces his table of 15:6", and `HALACHIC-REVIEW-R3.md` point 7 says "both found from his own table". The table fixes only the proportion between the two (5;15 to 58;36); 5;15 itself is taken from the Almagest and 58;36 is fitted to it. One statement, in the beat, the card and the review list. See owner question 2.

### S4. Labels over labels, and two things that cover what opened them

The Moon itself is clear: in all four cases a press at its centre landed on the grip on all 66 evenings. The rest:

- **"Start of Taleh" under "Mean Sun".** While the mean Sun is near the start of Taleh (10 to 15 of the sample's first 20 days, by screen and language; it returns every Nisan), its label lies over more than half of "Start of Taleh": up to 82% in English and all of it in Hebrew. Some label's centre is under another on 31 to 37 of the 66 evenings.
- **"Equation" under "Small circle".** On days 20, 21 and 35 the centre of the equation's label is under another label in all four cases, and on day 35 a tap on it does not reach it; "Mean Moon" is 59 to 79% under "Small circle" on days 11 to 13.
- **The note for an evening outside the window** lies over the names Sartan and Te'omim at the top of the diagram.
- **On the phone the open tag list covers the Model tag that opened it** (`r3-he-phone-tag-list-covers-its-tag.png`). A second tap on that tag, and Escape, do not close it; a tap on the other tag does.

### S5. Tests the plan asks for that are not there

- **No picture test of the diagram.** RAMBAM-SECTION-PLAN 8, row R3: "a picture test of the diagram". `rambam-moon.spec.ts` has none, and STATUS does not say so.
- **Hebrew runs of the controls.** Plan 5.5 asks for each control on both screens in both languages (R2 audit S1). Unit E has Hebrew runs of the walk through the beats, the drag and the 3D view. Cards, layers, the Almagest layer, enlarged and the evening outside the window are English only.
- **Nothing tests the diagram's labels outside the window**, which is how B1 passed.

### S6. Figures typed into the cards with no check behind them

As R2 audit S3. All are right; none is held: "10;19", "49;41" and the second "5;15" (the full construction's card), "within 3′" and "within 1′" (the two fits), "5°08′, at 100°" (the equation's card), "3′11″ a day" (the head's card), "between 5° and 62°" (the double elongation's card), "about a third of an hour" (the mean Moon's card and beat e3). The beats' own figures are checked or held against the Hebrew: I counted 17 quoted phrases, each found in its halacha.

### S7. STATUS and the replaced-lines record

- **Ten pinned values changed, not seven.** `REPLACED_R3` lists the seven `expect` lines. Three more pinned values changed in table rows the guard does not read: `["model.sunEquationFit", 1, 20]` → `60` in `modelChecks.test.ts`, and `at: 20` → `60` and `measured: 0.54` → `0.50` in `fits.test.ts`. Each follows from the new size (the worst entry moved from 20° to 60°). They should be named in STATUS beside the seven.
- **`REPLACED_R3` is like for like.** Each line makes the same claim at the new size; no tolerance moved; the owner's decision of 15:25 UTC is recorded. The seventh, the chip's "al-Battani" → "table of 13:4", is the decision itself.
- **`REPLACED_R3_MOON` is like for like and needs the owner's line.** The list of built units grows from `["d"]` to `["d", "e"]` and "not yet built" moves from Unit E to Unit F: the pattern of U4-A6, U5-A7 and U6-A7. Each of those cites a numbered owner decision. This one cites the plan and "the owner's go" for R3. `guard-lib.js` says a replacement is "an owner's recorded decision, never a convenience". It is not among the six flags in STATUS. Make it flag 7 and have the owner approve it in so many words. See owner question 3.
- **Two test titles are now untrue** and cannot be renamed under the guard: "lists the seven units in order; R2 builds only Unit D" and "the cards' fixed claims hold: … 2;04,45 …". A comment at each would do.
- **"closer than any other size"** (beat d3, both languages) is true only by the worst entry, to a second of a part, and by a thousandth of a minute over 2;04,53. Say "by its worst entry". See the remark on least squares.

### S8. The 3D view names nothing

The view shows a blue, a white, a yellow and a green dot, three rings and a mesh (`r3-he-desktop-3d-day29.png`, `r3-en-phone-3d-turned.png`). Nothing says which is the Earth, the Moon, the Sun or the head, or which ring is which; the small circle is hard to find. The two tag lines under it are right. A short key in both languages would make it usable for learning. The four buttons are signs only, with spoken names.

## The builder's flags in STATUS

1. **The drag moves the Moon round the Earth, not round its small circle.** Reasonable, and it changes the evening as the Sun's drag does. It departs from plan 5.5 ("or the Moon round its small sphere"). Owner's call.
2. **Diagram 3 is a ring, not a band.** Plan 5.1 and SPEC 5 say a flat band. The ring keeps the head and tail at their mazalot and reads well. Owner's call; if kept, SPEC 5's sentence should say so.
3. **The 3D scene in `modes/rambam/spheres/`.** Sound. ARCHITECTURE 6.4 allows its own small scene; the new test holds that only that file imports three and only by dynamic import; the build confirms it.
4. **Main bundle +7 kB.** Confirmed: +6.96 kB, checks and logic only.
5. **The transcription points.** Each is real:
   - 14:5: the Hebrew in `content/sources` gives ט״ו for all three additions; the calendar's table has 30 from Te'omim to Aryeh, matching the subtraction of ל׳ opposite it. This one is not in SPEC-RAMBAM 7's list (which says a fuller comparison may find more). The beat's reason is the builder's own; it has not been read in a printed edition.
   - 15:6: 4°20′, 3°48′ and 1°59′ at 120°, 150° and 170° against the calendar's 4°40′, 2°48′ and 0°59′: SPEC-RAMBAM 7.
   - 15:8: ק״פ for the correct course where 15:9 has ק״ח: SPEC-RAMBAM 7.
   - 15:9: ל״ג חלקים where the subtraction gives 35′; his own "18°36′ of Shor" needs 35′39″: SPEC-RAMBAM 7.
   - 16:14: the transcription opens with the closing sentence of 16:19, which 16:19 also has. The English marks it. In the Hebrew interface nothing does: a reader of 16:14 in Hebrew sees the stray sentence with no note, and beat e8's words do not mention it.
6. **The commentary layer is not built.** Plan 8 puts it in R3. No passage of the Peirush or the Ralbach is transcribed (R0-3), so no chip may name them (SPEC 9.3), and none does. The Almagest stands in. The owner should know R3 closes without it.

## Remarks

- **Renderings.** I read all 34 against the Hebrew. They are complete and accurate, including the tables of 15:3, 15:6 and 16:11 and the three worked examples. The wording is the builder's own; I compared with Touger's from memory and recognised no sentence. The bracketed notes at 14:5, 15:6, 15:8, 15:9 and 16:14 stand inside the renderings, as the owner accepted for 13:9 in R2.
- **Tone.** No exclamation mark, no praise, nothing cute, nothing given feelings, in either language. A wrong guess at beat e5 gets the answer and the reason.
- **Authors named.** The Rambam and Ptolemy (the Almagest, book V). Al-Battani is gone from both locale files, and a test holds it. No author of the last hundred years.
- **Hebrew and English.** The two locale files have the same keys: 137 new and 5 changed in each. `HEBREW-REVIEW-R3.md` lists every one. The page is right to left; figures stay left to right; no text leaves the screen on the phone.
- **Real data.** The section has none. The drag, the slider and the date boxes change only the section's own day count; every figure is recomputed by the calendar.
- **Least squares gives a different size.** By the sum of squares the best size is 2;04,46, one second from al-Battani's 2;04,45. The table is rounded to whole minutes, and every size from 2;04,34 to 2;05,01 fits it with a worst entry under 0.6′. 2;04,54 is correct for the rule the owner chose (least worst entry). The table cannot tell these sizes apart; the words should not suggest that it can.
- **"to within 0.50 of a minute"** is 0.5007′.
- **Days of the week.** "The night that begins Friday, 2 Iyar 4938, which the Rambam calls the eve of Shabbat" is right (ליל ערב שבת). A code comment in `units.ts` says "the night of Shabbat".
- **The end-of-unit line is shared.** After Unit D it now reads "The sighting itself, chapters 17 to 19, comes in a later phase", with no word that the Moon is next.
- **"הלוח"** still means both the app's calendar ("מן הלוח", "ולכן הלוח קורא ל׳") and the Rambam's table ("הלוח שבהלכה"), now in one beat (e3). The owner let this stand in R2.
- **Halacha references in Hebrew** still use straight quotes in beat titles ("י"ד, א'") beside ״ and ׳ elsewhere (R2-6).
- **A slip in the transcription:** 16:9 has "מעט עמט". It is in `content/sources` from R0 and shown with "not yet proofread".
- **The beat panel's bar** (Back, Next) stays at the top as the words scroll under it, and they show faintly through it. It is R2's.
- **The double elongation outside the window** is shown as his figure (day 100: 327°31′22″). SPEC 4.3 allows it: 15:1 defines it for any evening.
- **STATUS.** Its test counts, bundle figures, the 0.50′ and the e2e result are as I measured.

## Questions for the owner

1. **The equation outside the Rambam's evenings (B1).** On most evenings the Rambam gives no equation. Should the diagram then show none, or show the Almagest construction's angle under a name that says so?
2. **The Moon's sizes.** For the Sun you chose to take the size from the Rambam's own table. For the Moon the app says 5;15 is "the Almagest's (book V)", with 10;19 and 49;41 for the full construction. These three have not yet been read in a printed Almagest (SPEC-RAMBAM-MODEL 13.1). Do you accept the citation as it stands, or should it wait for the reading? His table 15:6 alone fixes only the proportion of the small circle to its distance.
3. **Two replaced test lines for Unit E.** The tests that said "only Unit D is built" and "Unit E is not yet available" now say "D and E" and "Unit F is not yet available". Do you approve these two replacements, as you did for each new Journey?
4. **14:5.** The text we hold adds 15 minutes three times in a row; the calendar uses 30 for Te'omim to Aryeh, and the app says so in its own words. Can this be checked in the printed edition or a manuscript reading before the beat states it?
5. **The drag and the ring** (flags 1 and 2): the Moon is dragged round the Earth, and the inclined circle is drawn as a ring. Keep both?
6. **The commentary layer.** R3 was to include it. No commentary is transcribed. Is R3 closed without it, with the layer moved to R6?

## To reach merge

B1 fixed, with its test. A finished green GitHub run on the new head. The owner's word on questions 2 and 3. S1 to S8 may follow in R4's first commits; S1, S3 and the first two points of S4 are the ones a reader would notice.
