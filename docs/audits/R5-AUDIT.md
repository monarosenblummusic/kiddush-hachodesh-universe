# Audit of R5: Units B and C, the fixed calendar and the tekufot (chapters 6–10)

Auditor: Claude Opus 5.5, standing in for Fable (away until 22 December), 17 December 2026. Pull request 28, branch `claude/project-thread-umx8jk` at `d4d7711` (base `main` at `e434336`). I did not write any of it. This audit changes no other file.

## Verdict: NO-GO as it stands, on two blockers. GO once B1 and B2 are fixed and GitHub's run is green.

The arithmetic is right. Every vector the plan names (I1–I9; A1–A5, A7, A9, A11; M1–M5; S1–S6; R1, R2) is a check of some beat. Its expected value is the frozen one, and I recomputed each with `docs/reference/rambam_ref.py`. Nothing frozen was touched, `REPLACED_R5` replaces one line with the same claim one phase on, and lesson 8's tests pass unedited with the extracted `GatesList`.

The two blockers are both things on screen that are false while every check passes:

- **B1.** Beat b3 says his example molad 1-17-107 is "on Sunday in the afternoon". 17 hours from the evening is 11 in the morning: the Rambam's "בחמש שעות ביום".
- **B2.** The layer "The true Sun's tekufah (10:7)" draws a point two days before the earlier tekufah in every year from 1 to 9998, tagged as the Rambam's calculation. He said this only "בזמנים אלו", in his own time.

## What I ran

| Check | Result |
|---|---|
| `pnpm lint` | exit 0 |
| `pnpm typecheck` | exit 0 |
| `pnpm test` | exit 0; 2,856 tests in 169 files |
| `pnpm -s guard` | exit 0; 219 test files at `e434336`, 221 here; no test deleted or loosened; frozen paths unchanged |
| `pnpm build` | exit 0; `index-*.js` 2,372.84 kB, `RambamMode-*.js` 460.24 kB, as STATUS says |
| e2e (`rambam*.spec.ts`, `app.spec.ts`, `lesson*.spec.ts`; desktop and phone) | 250 passed, 12 skipped (the phone's wheel-zoom test and the tier and ribbon tests that skip on the phone, as before), none failed |
| Frozen paths | The diff touches nothing under `packages/`, `content/`, `docs/SPEC-RAMBAM.md` or `docs/reference/` |
| `REPLACED_R5` | One line in `units.test.ts`: `["d", "e", "f"]` → `["b", "c", "d", "e", "f"]`. Like for like; `guard.test.ts` holds that it replaces R4's line |
| `GatesList.tsx` | The same `<ol className="gates">` markup, strings and `data-closed` behaviour as lesson 8 had inline. `testId` is undefined there, so lesson 8 renders no new attribute. No lesson test changed; `lessonsP4.spec.ts` and `lessonTiers.spec.ts` pass |
| `packages/` | No new import of three, React or the DOM. `calLogic.ts` and `calChecks.ts` import only `@khu/calendar` and a type from `logic.ts` |
| `sources.ts` | Not imported by `checks.ts`, `calChecks.ts` or `calLogic.ts`, so no halacha text reaches the main bundle through the check runner |
| Tone, Touger, names | No exclamation mark, praise, feelings or Touger in the new strings. No present-day astronomer is named |
| Screenshots | `/mnt/project-files/audits/r5-*.png`: 28 pictures, desktop (1280×800) and Pixel 7, English and Hebrew, of beats b3, b7 (guess), c3 (guess, and with a card open), c6 with the true-Sun layer in 4930 and 5787, and the ring in 2203 |

## The figures, checked independently

I checked these with my own script against `rambam_ref.py` and by hand against the Hebrew in `content/sources`.

- **Chapter 6.** 29-12-793 = 765,433 parts. 12 months = 354-8-876. 13 months = 383-21-589. Shmuel's year less 12 months = 10-21-204. The remainders 1-12-793, 4-8-876 and 5-21-589 match the signs אי"ב תשצ"ג, ד"ח תתע"ו and הכ"א תקפ"ט. The cycle leaves 2-16-595 (בי"ו תקצ"ה). Shmuel's excess over 19 years is 0-1-485 (אתפ"ה). BaHaRaD is 2-5-204 = 31,524. The second year's molad is 2-5-204 + 4-8-876 = 6-14-0. In year 1 the molad of Cheshvan is 3-17-997 and the molad of Nisan is 4-9-642. 6:7: 1-17-107 + 1-12-793 = 3-5-900 (ג"ה תת"ק).
- **Chapter 7.** Year 3: molad 3-22-876, ZAKEN then ADU, Thursday (the guess's answer is right). A2: ADU, Shabbat. A7: GATRAD then ADU. A9: BETUTAKPAT. A11: ZAKEN. The near misses: A4 is 2-15-587, two parts short of 15-589; A5 is 3-9-136, before 9-204. Rosh Hashanah falls only on days 2, 3, 5 and 7 over years 1–6000.
- **Chapter 8.** The gaps between one Rosh Hashanah and the next are 2/3/4 and 4/5/6. Tishrei is always 30 and Tevet always 29; only Cheshvan and Kislev vary. All the signs of 8:10 hold over 6000 years.
- **Chapter 9.** The first tekufah is 7-9-642 before the molad of Nisan, at 4-0-0 ("בתחלת ליל רביעי"). The quarter is 91-7-540. The hours, mod 12, are 0/6, 1½/7½, 3/9 and 4½/10½, as in 9:4. The tekufah returns after 28 years. For 4930: 4929 mod 28 = 1, so 1-6 + 3 = 5-6-0, then 5-13-540, 5-21-0, **6-4-540** and 6-12-0 (S2–S6). The day-of-month rule gives 8 Nisan.
- **Chapter 10.** The year is 365-5-997-48. Less 12 months it is 10-21-121-48 (יכ"א קכ"א מ"ח). The cycle closes exactly (I7). The quarter is 91-7-519-31. The first tekufah is 0-9-642 before the molad, which is 7 days after Shmuel's, at the same 4-0-0. In 4930 Rav Ada's tekufah is 3-14-86 and 4 moments, on 28 Adar. Shmuel's is later by 8-15-993-72 (8.66 days). Rav Ada's year is shorter by 82 parts 28 moments.

## The owner's flags

1. **`REPLACED_R5`.** It is like for like and the guard holds it. I recommend the owner approve it in so many words.
2. **9:5, "ליל ז'".** The builder is right. Tishrei falls at 5-21-0. Adding 7½ hours gives 4½ hours into the night that begins Friday: ליל ו'. Only that agrees with "בתחלת יום ו'" 7½ hours later. Recommend: keep it as built, check a printed edition, and fix the wording of the reveal (S5).
3. **10:2, the sign without ז'.** I agree that the sign as transcribed, "צ"א ת"ק י"ט ל"א", looks like a broken "צ"א ז' תקי"ט ל"א". Quoting the full words only is right. But the English rendering silently writes "91-7-519-31" as "their sign" (S6). Recommend a print check.
4. **9:6–8, "four days about once in 17 years".** **The builder's reading is not right, and another reading fits the text.** The "four days" are not four days. The `dayRule` used for the flag (`calChecks.ts:192`) counts from Adar II in every leap year. In years 6, 14 and 17 of the cycle, casting out thirties has already removed that year's added month: the remainder is small (2, 0 and 3), and the tekufah falls in Nisan, not in Adar II. Counting from Adar II there lands a whole month early, 30–32 days before the tekufah, and the weekday step taken mod 7 then reads 2, 3 or 4. Over 4800–5100 this reading misses the tekufah's real day in 48 of 301 years (`agrees` is false in every one of them). The 18 "fours" are all among those 48.

   Under this reading every year in 4800–5100 lands on the right day, with 0, 1, 2 or 3 days added (18, 97, 127 and 59 years), and four never occurs:
   - count from Rosh Chodesh Adar II in leap years 3, 8, 11 and 19 of the cycle, where the remainder is large (29, 24, 27 and 25) and the tekufah falls in Adar II;
   - count from Rosh Chodesh Nisan in every other year.

   That is exactly 9:8: one, two or three days, and four would be "a great wonder". Put another way: "if the year is leap, count from Adar II" applies when the count would otherwise pass the tekufah. Further from his time the "add seven" drifts, which "בזמנים אלו" already says.

   The app's words state only the 4930 example, so nothing on screen is wrong. But `HALACHIC-REVIEW-R5.md` point 4 and STATUS flag 4 tell the owner the Rambam's bound fails, and it does not. Fix them (S1).
5. **The rings' year is not kept in the link.** I accept this for now. A link to c6 opens 4930, which is the year the words use.
6. **M1–M4, A7, A9 and A11 as checks only.** I accept this; it is plan 5.4.

## Blockers

**B1. b3 says 1-17-107 is "on Sunday in the afternoon".**
- Where: `apps/web/src/modes/rambam/locales/en.json:726` ("on Sunday in the afternoon") and `he.json:726` ("ביום ראשון אחר הצהריים").
- Why it is wrong: hours run from 6 in the evening, so hour 17 is 11 in the morning. That is the Rambam's own "בחמש שעות ביום", and the rendering on the same screen says "5 hours into the day … sign 1-5-107".
- Fix: say "on Sunday, five hours into the day (11 in the morning), which the calendar writes 1-17-107". Explain that his sign אהק"ז counts the hours of the day while the calendar counts from the evening.
- Test gap: no test reads the weekday or time-of-day words of a beat. Add a check that 1-17-107 is before noon (hours < 18), and one for "Tuesday in the afternoon" in the b7 question (22 ≥ 18).

**B2. The true Sun's tekufah is drawn as the Rambam's in every year.**
- Where: `calLogic.ts:184` places it at two days before the earlier tekufah for any year, and `calItems` and `cards.ts:183` tag it `rambam`.
- What I saw: in 5787 the ring shows "True Sun, about" two days before Rav Ada's tekufah (`r5-c6-true-5787-*.png`). The Rambam said nothing about 5787, and the true equinox is then far earlier. The card's "in the Rambam's time" does not reach the dot or the label.
- Fix: draw the layer only for years near his time, for example the cycles around 4930 (the plan's own example years). Outside them, show a line saying he gives this "in these times" only, and draw nothing tagged as his.
- Test: a unit test that `trueTekufah` adds no item outside that range, and an e2e test in 5787.

## Should fix

**S1. Fix the 9:6–8 reading in the documents.**
- `docs/HALACHIC-REVIEW-R5.md:33` (point 4) and STATUS flag 4: replace them with the finding above, so the owner rules on the right question.
- Add a unit test that sweeps `calendar.tekufahDayRule` over 4800–5100 with the Nisan/Adar II choice above: it agrees with the calendar every year and adds at most 3.
- In `calChecks.ts:192`, either adopt that reading or name the current one as the plain reading that fails in years 6, 14 and 17.

**S2. Guess c3: the card reveals the answer.**
- During the guess the ring hides the sign ("?"), but a tap on Shmuel's tick opens the card with "5-6-0", weekday 5, Thursday. All four runs show it.
- The e2e test at `rambam-calendar.spec.ts:168` does exactly this at `rs=2`.
- Fix: pass `blocked` to `Card` (`RambamMode.tsx`) and hide `tShmuel`/`tAda` values, as the labels do.

**S3. Calendar cards say "This evening:".**
- `card-value` uses `rambam.card.value` = "This evening: {{value}}" (`en.json:251`; Hebrew "בערב הזה"). Units B and C show a molad, a tekufah or a gap in days, none of which is an evening.
- Fix: give the calendar cards their own value string ("This year:", "In the year {{y}}:").

**S4. Cards that show another part's figure.**
- The Tammuz, Tishrei and Tevet ticks and labels open `tShmuel`, whose value is always Nisan's sign (`cards.ts:180`). A tap on Tevet shows "5-6-0", Nisan's moment, with nothing to say so. Rav Ada's quarters do the same.
- The "Previous molad" label (`CalendarDiagrams.tsx:101`) opens the `molad` card, which shows the current molad.
- Fix: give each quarter its own value (the `signs[i]` are already computed), or name what the value is.

**S5. The 9:5 reveal says "the printed text".**
- `predictTekufah.reveal` says "The printed text of 9:5 puts the tekufah of Tevet on the night of the seventh day". What the app has is the Wikisource transcription, not yet checked against a print.
- Fix: say "the transcription", as R4 did for 17:5 and 17:8, in both languages.

**S6. The 10:2 rendering corrects the sign silently.**
- `renderings.cal.en.json:44` gives "their sign is 91-7-519-31", while the Hebrew above it reads "צ"א ת"ק י"ט ל"א".
- Fix: render what is printed, or mark the ז' as supplied (in brackets, with a note), until the owner's print check.

**S7. Labels leave the drawing.**
- On the phone in Hebrew, "המולד הקודם" is cut off at the right edge of the screen (`r5-b7-guess-phone-he.png`).
- In a sweep of 40 months from year 1, the molad or previous-molad label lay outside the week ring's box in 18–37 of them, on every screen and language.
- On the tekufah ring in English, "Tammuz" lies outside the box in every year I tried, on both screens.
- `labelClashes` checks only overlap and reachability at a few fixed years, never containment, the true-Sun layer or the wheel.
- Fix: keep labels inside the diagram (as `useLabelsApart` does for Diagrams 2 and 4), and extend the e2e test to a sweep of months and years with all layers on.

**S8. Beat words that no test reads.**
- The "every number is a placeholder" test cannot see figures written as words. These are untested:
  - b3 "Sunday in the afternoon" (wrong, B1) and "night of Tuesday"
  - b4 "night of Monday"
  - c2 "the start of the night of Wednesday"
  - the reveal's "six hours into the night" and "seven and a half hours"
  - c5 "the same moment of the week as Shmuel's but a week later" (held only indirectly by two `t` values)
  - b8 "from Tevet on the months alternate" (Nisan to Elul and a regular Adar are not checked)
- Fix: add checks for the weekday and part of day of each named moment, the R1 − S1 difference of exactly 7 days, and the full alternation.

**S9. Beat b3's ring does not show his example.**
- The beat's words are about a molad of Nisan at 1-17-107, but the ring opens at year 1, Cheshvan (3-17-997, with BaHaRaD as the previous molad). See `units.ts:735` and `r5-b3-*.png`.
- Fix: draw his example, from 1-17-107 to 3-5-900 (a fixed pair of points is enough), or say in the words that the ring shows year 1.

## Remarks

- Plan B7 asks for "the reason he gives (7:7)". The halacha is shown, but b7's words do not mention it. One sentence would do.
- The `moladStep` hit band shows as a faint outline on the week ring (`r5-b3-desktop-en.png`).
- The tGap label rounds to two decimals ("8.66"). The card gives the same. The beat gives 8-15-993-72. Showing both forms together, once, would connect them.
- c6 says "The Rambam holds"; 10:6 says "ונראין לי". "It seems to him" is closer.
- The beat bar reads "B · הלוח הקבוע" with a Latin B in Hebrew. This is the pre-existing pattern, not new in R5.

## For the record

Things I could not do or did not do:
- I did not see GitHub's run on `d4d7711`.
- I did not rebuild `main` to measure the bundle difference.
- I started one preview server (port 4190) for the screenshots and stopped it by its pid. Playwright ran and stopped its own.

## Re-check (independent Opus reviewer)

Reviewer: Claude Opus 5.5, independent of the auditor and the builder, 17 December 2026. Branch `claude/project-thread-umx8jk` at `368d489` (fix tests `d085416`, fixes `cc114a8`). I read the code, tests and strings, recomputed the figures with `docs/reference/rambam_ref.py` and against the Hebrew in `content/sources/rambam/kiddush-hachodesh.he.json`, and ran the new tests at `4aaf6b6`. This addendum is the only file I change.

### Verdict: NO-GO, on two new items (N1, N2) that put false figures on screen in Unit B, tagged as the Rambam's. Every audit item B1, B2 and S1–S9 is fixed. GO once N1 and N2 are fixed and GitHub's run is green.

N1 is older than the fixes (it was in `d4d7711` and the audit missed it); N2 comes from the S9 fix. Both meet the audit's own test for a blocker: something on screen is false while every check passes. Each is a few lines to fix.

### What I ran

| Check | Result |
|---|---|
| `pnpm lint` | exit 0 |
| `pnpm typecheck` | exit 0 |
| `pnpm test` | exit 0; 2,876 tests in 170 files |
| `pnpm -s guard` | exit 0; 219 test files at `e434336`, 223 here; no test deleted or loosened; frozen paths unchanged |
| `pnpm build` | exit 0; `index-*.js` 2,373.18 kB, `RambamMode-*.js` 463.44 kB |
| e2e (`rambam*`, `app`, `lesson*`; desktop and phone) | 270 passed, 12 skipped (the same phone skips as before), none failed |
| New tests at `4aaf6b6` (worktree in `/tmp`, since removed) | `r5audit.test.ts`: 14 of 20 fail, the 6 that pass hold figures that were already right (b3's night of Tuesday, b4, b7's question, c2, c3's reveal, c5). `rambam-calendar-audit.spec.ts`: 18 of 20 runs fail; the two that pass are the Hebrew year-ring S7 runs. `rambam-calendar.spec.ts` with the two added clicks passes there too, so the clicks loosen nothing |
| Frozen paths | `git diff 4aaf6b6 368d489` touches nothing under `packages/`, `content/`, `docs/SPEC-RAMBAM.md` or `docs/reference/` |
| `sources.ts` | Imported only by `RambamMode.tsx` (and tests); not by `checks.ts`, `calChecks.ts` or `calLogic.ts` |
| `calLogic.ts` imports | `@khu/calendar` and a type from `logic.ts` only |

To probe what is on screen I started one preview server (port 4191) and stopped it by its pid. Playwright ran and stopped its own.

### The audit's items

| Item | Verified | How |
|---|---|---|
| B1 | Yes | `en.json:726` and `he.json:726` now say "on Sunday, five hours into the day" / "ביום ראשון, חמש שעות ביום", and explain that his sign counts the hours from the morning. 6:7 reads "באחד בשבת בחמש שעות ביום … אהק"ז", so 1-17-107 in the calendar's count; hour 17 is 11 in the morning. 1-17-107 + 1-12-793 = 3-5-900, the night of Tuesday ("ג"ה תת"ק"). The test reads the weekday and the part of the day from `splitChalakim` and fails at `4aaf6b6` |
| B2 | Yes | `tekufahView` gives `trueAngle: null` outside `TRUE_TEKUFAH_YEARS` (4884–4978 = cycles 258–262; 4930 is year 9 of cycle 260, as 9:7 says). The ring draws nothing there, `calItems` drops the item from the tag list, and the line "for his own time only" shows in both languages. Seen on screen in 5787. The default `year` of `calItems` keeps the old `unitBC.test.ts:326` call unedited; only `RambamMode.tsx:390` calls it, and with the ring's year |
| S1 | Yes | Independent sweep with `rambam_ref.py`: counting from Adar II only in cycle years 3, 8, 11 and 19 and from Nisan otherwise, every year of 4800–5100 lands on Shmuel's tekufah's day, with 0/1/2/3 days added in 18/97/127/59 years, never 4. The rule as coded ("thirties cast out ≤ leap years before this one in the cycle") picks exactly 3, 8, 11 and 19 and gives the same result as that reading in every year 1–6000. The plain reading (Adar II in every leap year) misses 48 years and needs four days in 18, as the audit said. 4930: 5 remain, counted from 1 Nisan (Thursday) to Monday, 3 days added, 8 Nisan (9:7). HALACHIC point 4 and STATUS flag 4 now put this reading to the owner. Further from his time the rule drifts (over 1–6000 it misses most years), which "בזמנים אלו" in 9:6 allows |
| S2 | Yes | During c3's guess, Shmuel's and Rav Ada's cards show "?" for every quarter, from ticks and labels, in both languages; the gap card shows only 8.66 days, which does not give the weekday away. The two `predict-thu` clicks in `rambam-calendar.spec.ts` are additions before the same assertions (5-6-0, 3-14-86); nothing was removed or weakened |
| S3 | Yes | Calendar cards use `rambam.cal.cardValue` and name their figure; no "evening" |
| S4 | Yes | Each quarter's tick and label opens its own quarter's figure (Tevet 4931 = 6-4-540, Tammuz = 5-13-540, as S5 and S3 of the spec); "Previous molad" opens 2-5-204 in year 1, Cheshvan |
| S5 | Yes | "The transcription" / "ההעתקה" in both languages |
| S6 | Yes | `kh.10.2` renders "91-[7]-519-31" and says the transcription's sign leaves out the seven; the Hebrew reads "צ"א ת"ק י"ט ל"א" |
| S7 | Yes | Both rings use `useLabelsApart`; the e2e sweep (48 months, 10 years with every layer on, both languages and screens) passes, and fails at `4aaf6b6` |
| S8 | Yes | Tests for b3, b4, b7's question, c2, c3's reveal, c5's seven days (exactly 7 × 24 hours, no moments), and b8's alternation over years 1–6000. b8's new words on Adar I (30) and Adar II (29) are 8:5's "ובשנה המעוברת אדר ראשון מלא ואדר שני חסר", held by `calendar.fixedMonths` |
| S9 | Yes, but see N2 and N3 | b3 opens the week ring on 1-17-107 → 3-5-900 |

Labels and tags, i18n and tone: the eight new and three changed Hebrew strings are in `HEBREW-REVIEW-R5.md`. No exclamation mark, praise or feelings in the new strings. Figures stay left to right (`iso`, `bdi`).

### New items

**N1 (blocker). The gates panel calls the current month's molad "Molad of Tishrei".**
- Where: `apps/web/src/modes/rambam/CalendarDiagrams.tsx:220` (`const w = view.molad`), shown with `rambam.cal.tishreiMolad` at line 224. `view.molad` is the molad of the ring's month, not Tishrei's.
- What is on screen: b3 opens with "Molad of Tishrei: Tuesday, 5 hours from the evening and 900 parts" under "Rosh Hashanah of the year 1" (his example's Iyar; Tishrei of year 1 is BaHaRaD, 2-5-204). b6 opens on year 1, Nisan, and shows Nisan's molad, 4-9-642, as Tishrei's. Any "Next month" does the same: 5787, Cheshvan shows 1-15-776 as the molad of Tishrei (it is 7-2-1063). The gates and Rosh Hashanah below it are the year's own, so the panel contradicts itself.
- It was already in `d4d7711` (b3 then opened on Cheshvan and showed 3-17-997 as Tishrei's). The fix for S9 made it show the example's figure.
- Fix: take the panel's molad from Tishrei of `view.year` (`weekPoint(molad(view.year, 0))`, or a `tishrei` field in `CalView`), never from the ring's month or example.
- Test: e2e that the panel's molad is the year's molad of Tishrei at b3, b6 and after Next month; a unit test on the value the panel reads.

**N2 (blocker). b3's molad card names his example as year 1's molad of Iyar.**
- Where: `RambamMode.tsx:815-818` (`calWhat`, case `molad`) with `exampleView` (`calLogic.ts`), which keeps the base view's `year`.
- What is on screen: "Molad of Iyar, year 1: 3-5-900" (Hebrew "מולד אייר, שנת 1: 3-5-900"). Year 1's molad of Iyar is 5-22-355. The previous-molad card says "(the ring is at year 1): 1-17-107", which also suggests year 1. The 6:7 example is a supposed molad, not a year's.
- Fix: when the ring shows an example, name it as his example of 6:7 ("His example (6:7), molad of Iyar: 3-5-900"; "His example, molad of Nisan: 1-17-107") and drop the year. Carry `example` into `CalState` or `CalView` so the card can tell.
- Test: e2e at b3 that both cards name the example and not "year 1".

**N3 (should fix). "Next month then steps it the same way" (b3) does not.**
- Where: `en.json:726`, `he.json:726`; `useCalPos.set` (`CalendarDiagrams.tsx:31`) clears the example.
- What happens: from 1-17-107 → 3-5-900, Next month goes to year 1's Iyar → Sivan, 5-22-355 → 7-11-68, not to 3-5-900 + 1-12-793 = 4-18-613.
- Fix: step from the example (previous = 3-5-900), or say the ring returns to year 1.

**N4 (should fix). The years of the true Sun's tekufah are the app's choice and are not put to the owner.**
- `TRUE_TEKUFAH_YEARS` (4884–4978) is a reasonable reading of "בזמנים אלו", but it is the app's, and the item is still tagged as the Rambam's calculation. `HALACHIC-REVIEW-R5.md` point 6 still says only "the ring marks exactly two days before the earlier of the two"; STATUS has no flag for it.
- Fix: add the range to point 6 and to the STATUS flags.

### Remarks

- With the true-Sun card open, moving the ring to a year outside 4884–4978 leaves the card open while the point disappears. The card carries no figure and says "in the Rambam's time", so nothing false shows. Closing it, or the line below the ring, would be tidier.
- `calItems(layers, unit, year = TRUE_TEKUFAH_YEARS.from)`: a caller that leaves out the year gets the true-Sun item as if in his time. Only `RambamMode` calls it, with the year. A required parameter would be safer, but that means editing an existing test call, which ARCHITECTURE 12.3 leaves to the owner.
- The audit's remarks (7:7's reason in b7, the `moladStep` outline, tGap in two forms, "It seems to him" in c6) are still open, as STATUS says.

## Final check (independent Opus reviewer)

Reviewer: Claude Opus 5.5, independent of the auditor, the re-checker and the builder, 17 December 2026. Branch `claude/project-thread-umx8jk` at `8f1bb96` (tests `dcc56bb`, fixes `ea021bf`). I recomputed every figure below with `docs/reference/rambam_ref.py` and read the code against `packages/calendar`. This addendum is the only file I change.

### Verdict: NO-GO, because CI is red. `pnpm typecheck` fails at `8f1bb96`, locally and on GitHub (run 50131126106: `check` failed at "Typecheck (TypeScript 7)", so e2e was skipped). STATUS says "typecheck 0"; it is not. N1–N4 themselves are fixed and their figures are right. GO once typecheck passes and GitHub's run is green.

### What I ran

| Check | Result |
|---|---|
| `pnpm lint` | exit 0 |
| `pnpm typecheck` | **exit 1**: three errors in `apps/web` (F1 below) |
| `pnpm test` | exit 0; 2,891 tests in 171 files |
| `pnpm -s guard` | exit 0; 219 test files at `e434336`, 225 here; no test deleted or loosened; frozen paths unchanged |
| `pnpm build` | exit 0; `index-*.js` 2,373.46 kB, `RambamMode-*.js` 464.63 kB (Vite does not type-check) |
| e2e (`rambam*`, `app`, `lesson*`; desktop and phone) | 284 passed, 12 skipped (the same phone skips), none failed |
| GitHub CI at `8f1bb96` | `guard` passed, `check` failed (typecheck), `e2e` skipped |
| Frozen paths | `git diff e434336..8f1bb96` touches nothing under `packages/`, `content/`, `docs/SPEC-RAMBAM.md` or `docs/reference/` |

A first e2e run hit my own 10-minute limit and left Playwright's preview server running; I stopped it by its pids and ran the suite again to the end. No server of mine is left.

### The re-check's items

| Item | Verified | How |
|---|---|---|
| N1 | Yes | `Gates` reads `view.tishrei = weekPoint(molad(year, 0))` (`CalendarDiagrams.tsx:222`); `view.molad` no longer appears in it. `rambam_ref.py`: Tishrei of year 1 is 2-5-204 (b3 now shows it under "Rosh Hashanah of the year 1"); Tishrei 5787 is 7-2-1063, Cheshvan 5787 is 1-15-776, and the panel shows 7-2-1063 after Next month. e2e N1 passes in both languages |
| N2 | Yes | `calName` (`cards.ts:211-212`) names the example "His example (6:7), molad of Iyar" and "… the molad before it, of Nisan", with no year. Year 1's Iyar is 5-22-355 and Nisan 4-9-642, so "year 1" would have been false; the example's 1-17-107 → 3-5-900 is right. e2e N2 passes in both languages |
| N3 | Yes, see F2 | `stepExample` adds `dk` × 1-12-793 mod the week: 3-5-900 → 4-18-613 (`rambam_ref.py`: 17h 107p + 2 months = 4-18-613), and back to 1-17-107; Previous from Nisan gives 7-4-394 (Adar). Unit test over 30 steps and e2e N3 pass |
| N4 | Yes | HALACHIC-REVIEW-R5 point 6 and STATUS R5 flag 7 name 4884–4978 (= `257·19+1` to `262·19`, cycles 258–262) as the app's reading of "בזמנים אלו" and put it to the owner |
| Sweep, tekufah year | Yes | `rambam_ref.py` says `tekufa_shmuel(y, q)` is the quarter "of Hebrew year y" (0 Tishrei, 1 Tevet, 2 Nisan, 3 Tammuz). The ring from Nisan y holds (y, Nisan), (y, Tammuz), (y+1, Tishrei), (y+1, Tevet); `TekHand.years` is `y + dy` from `QUARTERS`, the same pairs. Recounted independently: cards whose date falls in another Hebrew year than the quarter's own, over years 1–9997, both hands: 4,129 of 79,976, exactly the figure in STATUS. All are tekufot of Tishrei falling in Elul |
| Sweep, molad cards | Yes | For 18 years, every month: the molad card's figure is `molad(year, k)` of the month and year it names, and the previous molad's is `molad` of `stepMonth(-1)`, with Adar I / Adar II right in leap years |
| `calItems` | Not loosened | `year` is now required (`calLogic.ts:250`). `unitBC.test.ts` is new in this PR (not on `main`, so the guard compares nothing), and the two edited calls pass `TRUE_TEKUFAH_YEARS.from`, the value the old default gave, so they assert exactly what they did. The only app call passes the ring's year (`RambamMode.tsx:390`) |
| True-Sun card closes outside 4884–4978 | Yes | `RambamMode.tsx:402-404`; e2e passes |
| Hebrew | Yes | Two new and one changed string, in `HEBREW-REVIEW-R5.md`; `<html dir="rtl">` in Hebrew (e2e); figures in `iso`/`bdi`. No exclamation marks, praise or feelings |

### What the sweep covers, and what it does not

Covered by the sweep or by the N-tests: the molad card (every month of 18 years), the previous-molad card, both tekufah cards in all four quarters (264 years), the gap card's year, the gates panel's molad (every month of 18 years), and his example's two cards (at b3 and after stepping).

Not in the sweep, checked here by reading: the week ring's label "Molad of {month}" takes `view.month`/`view.leap`, the same fields the swept card names, so it agrees; "Shmuel, Nisan" / "Rav Ada, Nisan" show `signs[0]`, Nisan of the ring's year; the month names on the year ring use `isLeap(m.y)` of each month's own year; "Cycle c, year n" is `cycleOf(year)`; the gates title and the Rosh Hashanah line read `roshHashanah(view.year)`, `yearLength` and `yearType` of the same year. I found no figure under a wrong name, apart from F2 and F3, which are names of spans, not of single figures.

### New items

**F1 (blocker). `pnpm typecheck` fails; CI is red.**
- `apps/web/src/modes/rambam/calLogic.ts:144`: `order.indexOf(month)`, where `month` is a `number` and `order` is `Month[]` (TS2345).
- `apps/web/src/modes/rambam/r5recheck.test.ts:67`: `L.rambam.cal as Record<string, string>`; `rambam.cal.type` is an object (TS2352).
- `apps/web/src/modes/rambam/r5recheck.test.ts:123`: `monthOrder(n.year).indexOf(n.month)` (TS2345).
- Vitest and Vite strip types, so tests and build pass; only `tsc` catches it. STATUS ("typecheck 0") is wrong for `8f1bb96`.
- Fix: type `CalExample.month` and `CalName`'s `month` as `Month` (or cast at the `indexOf`), and cast through `unknown` in the test (or read the two keys without the cast). No assertion needs to change.

**F2 (should fix). After Next month, a figure his example does not give is named as his example.**
- `RambamMode.tsx:826` with `en.json:843` / `he.json:843`: after one Next month from b3 the card reads "His example (6:7), molad of Sivan: 4-18-613". 6:7 gives only 1-17-107 → 3-5-900. The figure is right and is his method, but the name attributes it to 6:7.
- Fix: name the stepped molad "From his example (6:7), molad of Sivan" (and the Hebrew to match), or use the "His example" name only when the example is the one the beat opened with.

**F3 (remark). The year ring's title names one year, its Tishrei and Tevet cards the next.**
- `RambamMode.tsx:452` / `en.json:797`: "The tekufot of the year 5787" above a ring whose Tishrei and Tevet cards now say "year 5788" (correctly, since the ring runs from Nisan 5787). Each figure is named right; the title reads as if all four were 5787's. "The tekufot from Nisan of the year 5787" would agree with the cards.

**Remark.** With his example on the ring, Play in Unit B steps the example forever: `CalendarDiagrams.tsx:378` never reaches `CAL_MAX_YEAR`, so Play stops only by a tap. Nothing false shows.
