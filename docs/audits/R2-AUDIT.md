# Audit of R2: the Rambam section's mode, the Sun's diagram and Unit D

Auditor: Claude Fable 5.2, 16 December 2026. Pull request 19 at `969da85` (36 files; base `main` at `e8e0086`). I did not write any of it. This audit changes no other file.

## Verdict: NO-GO as it stands, on one small blocker. GO once B1 is fixed and GitHub's run is green.

The numbers are right. Every figure Unit D shows came out of `packages/calendar` in my own script, and 14 Tammuz 4938 gives 104°59′25″ both from the calendar and by hand from the Rambam's rows. The renderings follow the Hebrew. Nothing frozen was touched, no test was deleted or loosened, the Calculator is changed only by one added link, the section is really loaded on demand, and the `ladderFar` failure is not this pull request's.

The blocker is in the Hebrew interface: on the opening evening the label "השמש האמצעית" lies over the Sun, so pressing the Sun and dragging does nothing, on desktop and phone. Dragging is one of the controls the owner asked for, and the plan asks for a test of each control in both languages; the drag test is English only.

When this was written GitHub's `e2e` and `e2e-pictures` were still running on `969da85`. `guard`, `check` and Vercel were green.

## What I ran

| Check | Result |
|---|---|
| GitHub CI on `969da85` | `guard`, `check`, Vercel: success. `e2e`, `e2e-pictures`: in progress |
| `pnpm lint` | exit 0 |
| `pnpm typecheck` | exit 0 |
| `pnpm test` | exit 0; 2,447 tests in 143 files, as STATUS says |
| `pnpm -s guard` | exit 0; 174 test files on `main`, 180 here; no test deleted or loosened; frozen paths unchanged |
| `pnpm build` | exit 0 |
| `e2e/rambam.spec.ts` | 24 of 24 (12 tests, desktop and phone) |
| Frozen and reference files | The diff touches nothing under `packages/`, `docs/reference/`, `SPEC-RAMBAM.md`, `SPEC-RAMBAM-MODEL.md`, `CLAUDE.md` or `.github/`. The only changed test files are six new ones |
| The Calculator | `CalculatorPanel.tsx` gains one import line, one function and one button under the verdict. No Calculator test file changes. The section's code never reads or writes the app clock (no import of `clock.ts` or `world.ts` under `modes/rambam/`) |
| Unit D's figures, my own script on `packages/calendar` | Epoch day 1,803,407, a Thursday; 14 Tammuz 4938 is day 100, a Shabbat. Rows for 1, 10, 100, 1,000, 10,000 and 29 days: 0°59′08″, 9°51′23″, 98°33′53″, 265°38′50″, 136°28′20″, 28°35′01″. The govah: 9‴ a day exactly (tested to day 2,000,000), so 1″30‴, 15″, 2′30″, 25′; 24,000 days to a degree, 65.7 years. Epoch 7°03′32″ and 86°45′08″. Equations 65° → 1°46′, 67° → 1°48′, 200° → 42′, 300° → 1°41′, 19° → 38′; the table's greatest is 1°59′. Day 100: mean 105°37′25″, govah 86°45′23″, course 18°52′02″ → 19°, equation −38′, true Sun 104°59′25″, 14°59′25″ into Sartan. All as shown |
| The same example by hand from the halachot | 7°03′32″ + 98°33′53″ = 105°37′25″; 86°45′08″ + 15″ = 86°45′23″; 18°52′02″ → 19°; 20′ + 9 × 2′ = 38′; 104°59′25″ = 15° of Sartan less 35″ (13:10) |
| The app, by Playwright | Unit D, all eight beats, the enlarged view, the tag list, seven cards, the reader, layers off, see all, days 0, 29, 280, 1,999,999 and 2,000,000, on desktop (1280 × 800) and phone (Pixel 7), English and Hebrew. No page error |
| Lazy loading | Main bundle 2,207.07 kB on `main`, 2,215.87 kB here: +8.80 kB (gzip +3.58 kB), as R2-7 says. The section's chunk is 238.5 kB JS and 6.1 kB CSS. The halachot, the renderings, the beats' words and "al-Battani" are in the section's chunk and not in the main bundle |
| `ladderFar.spec.ts`, desktop, one worker, twice each | `main`: 2 of 2 pass, far climb median 33.4 ms. This branch: 2 of 2 pass, 33.3 and 33.4 ms. Bound 34.3 ms |

Screenshots are in `/mnt/project-files/audits/`: `r2-he-phone-label-over-sun.png`, `r2-he-desktop-unit-d8.png`, `r2-en-desktop-unit-d8.png`, `r2-he-degree-sign-wrong-side.png`, `r2-en-reader-title-11-13-2.png`.

## Blocker

### B1. In Hebrew the Sun cannot be dragged from where it is drawn on the opening evening

Open `?mode=rambam&ru=d&rn=100&lang=he`. The label "השמש האמצעית" is wider than "Mean Sun" and is centred at a fixed distance from the Sun, so it lies over the Sun's dot (`r2-he-phone-label-over-sun.png`).

- Pressing the centre of the Sun and dragging a quarter turn, the same gesture as the e2e test: English ends on day 193 on desktop and phone; Hebrew stays on day 100 on both.
- Tapping the Sun in Hebrew opens the mean Sun's card, not the Sun's.
- On the phone in Hebrew 21% of the dot is clear of the label (60% on desktop). The drag works only from that edge.
- Over a year of evenings (every sixth from day 100) the Sun's centre is under a label on 25 of 61 in Hebrew on desktop, 33 of 61 in Hebrew on the phone, 18 of 61 in English on the phone and 2 of 61 in English on desktop. The other label that does it is the true Sun's.

RAMBAM-SECTION-PLAN 5.5 says each control has an end-to-end test on desktop and phone in both languages. The drag, card, layers, see-all, scrub and refused-date tests are English only; Hebrew has the walk through the beats, the tag and one link.

To clear it: keep the labels off the Sun's handle (place them by their measured width, or let the handle take the press before the labels do), and run the drag test in Hebrew as well as English.

## Should fix

### S1. The other controls have no Hebrew test

With B1, add Hebrew runs for a card, the layers, see all and the scrub, so plan 5.5's sentence is true.

### S2. The guess beat's "fast" figure depends on which evenings are picked

The reveal says the true Sun moves 9°31′23″ in ten evenings around the govah and 10°10′23″ around the opposite point. Both are the calendar's. But `trueSunTenDays(180)` takes the first evening whose rounded course is 175°, day 258, and ten evenings later the course is 184°, not 185°. The next such evening, day 624, gives 10°13′23″. A stretch that is symmetric about the opposite point gives 10°12′23″ (the table's 21′ over the ten degrees). The direction of the answer is right either way. Either name the evenings in the words, or choose a stretch whose two ends are the same distance from 180°, and pin it in the check.

### S3. Figures typed into the words with no check behind them

The test called "every number in a beat's words is a placeholder filled by a checked value" checks that every placeholder has a value. It does not stop a typed number. Typed and unchecked today:

- "9‴" in the govah's arithmetic line (`rambam.line.apogee`). It is right (`apogeeRow(1)` is 9) and nothing asserts it.
- "about 32 degrees" and "six or seven days" (d4), "one degree in seventy years" (d6), "15 degrees less 35 seconds" and "28″ … 25″" (d8). All five match the Hebrew in `content/sources`. A check that reads them from the halacha's text would hold them.
- `calendar.cycleOf` and `calendar.apogeeDegreeYears` carry the calendar's name and are arithmetic done in the app (a division by 19; a division by 365.25). The results are right. Name them for what they are, or note it.

### S4. Small things on screen

- **Hebrew, the degree sign.** In the course line "19°" is drawn "°19": the sign is typed outside the isolated number (`rambam.line.course`, he). `r2-he-degree-sign-wrong-side.png`. The primes on the other figures are measured on the correct side.
- **The reader's title.** From the Sun's card "Read the halacha" is titled "Read 11:13–2": the list is 11:13, 13:1, 13:2 and the title joins the first to the last halacha number. The equation's card is titled "13:2–7" and shows 13:2, 13:4 and 13:7 only. `r2-en-reader-title-11-13-2.png`.
- **The tag list when enlarged** still says the Rambam's figures are "the angles drawn at exactly those figures". Enlarged, the equation and the true Sun are drawn to the moved body (SPEC-RAMBAM-MODEL 8 rule 3); the note under the switch says so, the list does not.
- **Hebrew dates in the day count** come out as "י"ד בתמוז תתקל"ח": no thousands and straight quotes, beside the section's own "י״ד בתמוז ד׳תתקל״ח" two lines below. At day 2,000,000 the year 10414 reads "תי"ד". Goes with R2-6.

### S5. Points for the two review lists

None changes a number. Add them to `HALACHIC-REVIEW-R2.md` and `HEBREW-REVIEW-R2.md`.

- **12:2, English.** "one and a half seconds, which is 30 thirds" reads as 1½″ = 30‴. The Hebrew is "שניה אחת וחצי שניה שהיא ל' שלישיות": the half second is 30 thirds. Also "כל מאורו" is left out of the first sentence.
- **11:2, English.** "ויש מי שדקדק הרבה ולא פגע" speaks of people who did so; "One may work with great care and still not reach" makes it a possibility. "as the saying goes" is not in the Hebrew.
- **13:9, English.** The bracketed note about 28″ stands inside the rendering. It is marked as a note and the review list has it; the owner should see that it is shown to readers.
- **Hebrew, "הלוח".** It is used for the app's calendar engine ("הלוח מונה בשניות", "החשבון של הלוח", "מקומה ומהירותה הם של הלוח") and for the Rambam's table ("הלוח שבהלכה יג, ד"), sometimes in one beat. A reader will take both for the table.
- **Hebrew, 2;04,45.** Beat d3 writes "ב׳ חלקים ד׳ שניות מ״ה שלישיות מתוך ס׳"; the cards write "ב׳ ד׳ מ״ה חלקים מתוך ס׳". In the Rambam's own usage חלקים are minutes, so the first reads as 2′04″45‴. One wording, chosen by the owner.

### S6. R0-4 is still open, and SPEC-RAMBAM-MODEL 13.1 now says "before R2 closes"

The chips and the cards name al-Battani for 2;04,45. The number has still been seen only in a search summary. STATUS states this plainly and asks the owner. The fit (0.54′ against the table of 13:4) holds the size to the Rambam whatever its source, so I do not hold the merge on it; the owner should either accept the citation in writing or have the entry read, and the spec's sentence should be changed to match.

## The flags in STATUS

- **R2-1, two tags.** Correct. ARCHITECTURE 6.6 already says "The Rambam's calculation" is shown beside the others and never merged, and SPEC-RAMBAM-MODEL 9.1 gives that tag alone when only calendar figures are on screen. I saw: Rambam and Model by default; Rambam and Illustration when enlarged; Rambam alone with the circles and the mazalot off. Cards: the calendar's figures carry the Rambam tag with chapter and halacha; the Sun's sphere, its centre and the Sun carry Model with the halacha, al-Battani and "within 1′", and Illustration when enlarged; the govah and the Earth stay Model. No commentary is named, as 9.3 requires. See S4 for the one line of the list.
- **R2-2, default scale.** The true-scale offset is visible on both screens. Owner's call.
- **R2-3, rule 6.** Sound. `ru`, `rn` and `rs` are read only when `mode=rambam`, a value no version 1 or version 2 link could carry before (it fell back to `explore`). They are written last and only in that mode. A bad field falls back alone. `url.test.ts` and the version 1 golden tests are unchanged and pass; `url.rambam.test.ts` covers the rest, including that the fields are ignored in other modes.
- **R2-4, `texts` in the manifest.** Fine; the credit names Hebrew Wikisource, CC BY-SA 4.0, and a test holds it.
- **R2-5, 13:9's 28″.** Handled correctly: the calendar's 25″ is shown, and 13:10's result needs it.
- **R2-6, Hebrew punctuation.** Real; see S4 for where the two styles meet on one screen.
- **R2-7, bundles.** Confirmed: +8.80 kB, and the lazy chunk is real.
- **R2-8, `ladderFar`.** Not caused by this pull request. It changes no file under `render/` or `world/`, and with nothing else running the test gives the same median on `main` and here, 33.3 to 33.4 ms against 34.3 ms. The margin is one millisecond, so it fails when the machine is busy, as in a full run with several workers. Not loosened. GitHub's `e2e` result on `969da85` was not in when this was written.

## Remarks

- **English renderings.** I read all 30 against the Hebrew. Apart from S5 they are complete and accurate, including the long 12:1 and 12:2 and the table of 13:4. The wording is the builder's own: I compared from memory, not side by side, and found no sentence I recognise from Touger. No exclamation mark, no praise, nothing cute, in either language; the guess beat gives the answer and the reason.
- **Authors named.** The Rambam and al-Battani only. The credits name Hebrew Wikisource and Sefaria as sources of the text.
- **Hebrew layout.** The page is right to left, the diagram keeps the seforim's orientation, the arrows in the arithmetic lines are turned, and the degree, minute and second figures stay left to right inside Hebrew sentences (measured, not judged by eye). The unit's letter is Latin in Hebrew ("D · השמש").
- **Labels cover each other** on 37 to 48 of 61 sampled evenings. They stay readable by turning layers off. The fix for B1 is the place to deal with it.
- **The govah's rows read "0°00′01″30‴ in 10 days, 0°00′15″ in 100".** Correct, and heavy with zeros.
- **"The calendar numbers it 1,803,407 from its own start"** (d4) is a fact about the app's code, not about the Rambam.
- **The section's chunk carries all 235 halachot**; Unit D shows 30.
- **354 days.** The rendering of 12:1 gives the Rambam's 348°55′15″; the calendar's row for 354 days is 348°55′06″. Unit D does not show this row. Whoever builds a beat on it should know.
- **STATUS.** Its counts, the bundle figure and the e2e result are as I measured.

## To reach merge

B1 fixed, with the drag test in Hebrew. A finished green GitHub run on the new head. The owner's word on R2-1, R2-3 and S6. S1 to S5 may follow in R3's first commits; S2 and the two rendering points of S5 are the ones a reader would notice.
