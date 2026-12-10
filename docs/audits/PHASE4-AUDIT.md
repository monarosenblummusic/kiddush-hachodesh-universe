# Audit of Phase 4: Lessons 4–10

Auditor: Claude Fable 5.2, 10 December 2026. Pull request 13 at `47c5075` (53 files against `main` at `b770b44`, no conflicts). The audit began at `845918a`; the three commits since are a typecheck fix (`c5cf812`, types only) and two that change documents only, so everything run on the earlier builds holds for the head. This audit changes no code, no test and no Hebrew string.

## Verdict: NO-GO as it stands. One small blocker.

The lessons are sound where it matters most. Every number they state holds against a calendar I wrote from scratch for this audit and against a second astronomy library. Nothing frozen was touched, no test was deleted or loosened, and all 52 steps of the seven lessons drew without a page error on the high tier, on the mid tier in Hebrew, and on a low-tier phone in Hebrew.

What blocks is one input. Lesson 8 asks the learner to "enter a year, your birth year perhaps". A year typed the way a person types it, on a phone or a desktop, becomes 9999, and the lesson then shows the wrong calendar for it. The tests do not see this because they set the field's value in one step.

Not merged. The fix is a few lines; with it and one finished green GitHub run on the new head, this is a GO, and the items under "Should fix" can ride with the fix or go to Phase 4b.

## What I ran

| Check | Result |
| --- | --- |
| GitHub CI on `845918a`, the head the gate was declared on (run 48460412096) | **`check` failed**: typecheck, three errors in `calendarChecks.ts` and `lessonPanels.tsx`. Reproduced here. STATUS had listed typecheck as passing (see S9) |
| GitHub CI on `c5cf812` (the fix) | `guard`, `check` and `e2e` green; the picture job was cancelled by the next push |
| GitHub CI on `47c5075` (the head) | `guard` and `check` green; `e2e` and `e2e-pictures` still running when this was written |
| lint, typecheck, build here on the head | clean |
| unit tests | 2,185 pass in 126 files, as the builder reports |
| `tools/guard.js` | passes: 155 test files on main, 160 here; no test deleted or loosened; frozen paths unchanged |
| e2e here | 428 pass, 57 skipped, 1 failed, 45.4 minutes. The builder reports 429 and 57. The one failure is U4's far-climb frame test, and it is not Phase 4's doing (R1 below) |
| Frozen and pinned files | `packages/calendar`, SPEC-RAMBAM, `rambam_ref.py`, `rambam-vectors.json` and `sky-vectors.json` untouched |
| Limits | nothing under `packages/` imports three, react or the DOM; `@hebcal/core` appears in test files only. The two package changes are `sunrise`, `sunNoon`, `dayLengthHours` and `perihelion` in `packages/ephemeris` (thin calls to astronomy-engine, with tests) and the export of `REF_STARS` from `packages/sky` |
| The old test lines that changed | exactly two, both in the one test that pins the lesson list (ids and numbers), recorded as `REPLACED_P4` with a guard test |
| Every stated number, independently | below |
| The lessons in a browser | every step of Lessons 4–10 opened by its link and pressed through: desktop high tier in English, desktop mid tier in Hebrew, Pixel 7 low tier in Hebrew (156 steps). No page error, no failed request, no panel outside the screen. By hand on the low tier: the lesson list (Prologue and Lessons 1–10, then the seven Journeys), the year fields, the thirteenth-month game, the last pull-back up to the web of galaxies and home again, and the Journey offers at the ends of Lessons 7 and 10 |

## The numbers

I wrote the fixed calendar again in Python from the Rambam's rules (molad, the four dechiyot, year lengths, Shmuel's tekufot from "7 days 9 hours 642 chalakim before the molad of Nisan"), sharing no code with `packages/calendar` or `rambam_ref.py`, and used PyEphem (its own VSOP87 and lunar theory, not astronomy-engine) for the sky. Everything the lessons say came out the same.

| Claim | Lesson | My result |
| --- | --- | --- |
| Molad Tishrei 5787 Shabbat 2 h 1,063; no gate; Rosh Hashanah Shabbat 12 September 2026 | 8 | same |
| 5788 Friday 0 h 572, lo ADU; 5786 Monday 18 h 187, molad zaken; 5789 Tuesday 9 h 368, GaTRaD then ADU, Thursday; 5766 Monday 16 h 876, BeTU TaKPaT | 8 | same; BeTU TaKPaT in 5700–6100 only in 5766 and 6013 |
| 5001–6000 without lo ADU: Yom Kippur on Friday 177 times, Sunday 140, Hoshana Rabbah on Shabbat 146 | 8 | 177, 140, 146 |
| Without GaTRaD 34 years of 356 days; without BeTU TaKPaT 6 of 382; with all four none | 8 | 34; 6; none |
| Year lengths 353, 354, 355, 383, 384, 385 only; fourteen keviyot | 8 | same over years 1–6000; the fourteen are the Tur's (OC 428): בחג בשה גכה הכז השא זחא זשג and בחה בשז גכז החא השג זחג זשה |
| Twelve months 354 d 8 h 876; Shmuel's year longer by 10 d 21 h 204 | 6 | same |
| Rav Ada's year 365 d 5 h 997 ch 48 r; 235 months are exactly 19 of them; 19 of Shmuel's leave 1 h 485 | 5, 7 | same |
| The jar from one nineteenth: 3, 6, 8, 11, 14, 17, 19, ending at one nineteenth | 7 | same, and the same as the calendar's own rule |
| Tekufot of 4930: Thursday 6 h, Thursday 13½ h, Thursday 21 h, Friday 4½ h | 5 | same |
| Tekufat Nisan of year 1 at the start of Wednesday night; Birkat HaChamah 5741, 5769, 5797 on 8 April 1981, 2009, 2037; 8 April 2009 erev Pesach | 9 | same (Pesach 5769 on 9 April 2009) |
| Tal u'matar: evenings of 4 December 2026, 5 December 2027, 4 December 2028, 5 December 2100, 6 December 2103 | 9 | same |
| Pesach 26 March–25 April (5761–5860), 31 March–30 April (6761–6860), 9 April–8 May (8761–8860) | 10 | same |
| Pair C: the evening after 29 Kislev 5787 is 9 December 2026 | 4 | same; the Moon was 13¾ hours old at sunset, 6.3° ahead of the Sun in longitude by PyEphem, against the Rambam's 6°51′ |
| Noon Sun 34.8° on 21 December 2026 and 81.7° on 21 June 2027; days of about 10 and 14 hours | 5 | 34.81°, 81.66°; 10.1 h and 14.3 h |
| Perihelion 3 January 2027; March equinox 20 March 2037 | 5, 9 | same |
| Shmuel's tekufah 18.4 days after the 2037 equinox, a day more every 128 years | 9 | 18.37 days; 0.0078 days a year is a day in 128 years |
| The sky's year 365 d 5 h 48¾ min; Shmuel's 11¼ minutes longer, Rav Ada's 6⅔ (a day in 216 years), the civil year 0.45 | 5, 10 | same by hand from 365.242188 days |
| Twelve-month years lap the seasons in 33.6 years | 6 | 33.59 |
| Cycles 12/1, 25/2, 37/3, 99/8, 136/11, 235/19, then 334 years; 19 years miss by 2.1 hours | 7 | the same continued fraction; 2.08 h |
| 1,461 days in 4 years, 46,751 in 128 | 9 | same |
| Mars and Deimos 3,259 months in 6 years; the Moon's year 12.3683 of its days | 7 | 3,259.0; 12.3683 |
| The molad's month 0.46 s longer than the sky's | 10 | 0.456 s |
| True new Moon before the molad by about ¾ hour in 4938–4947 and about 2 hours in 5780–5789 | 10 | −0.64 h and −2.09 h (the app has −0.69 and −2.08; the 3 minutes for the Rambam's day are the two libraries' different ΔT eight centuries back, and "about ¾ of an hour" covers both) |
| Polaris 2102 at 0.46°, Thuban, Vega | 10 | not recomputed: they are vectors PRE-11…13 as frozen, and the lesson's checks use the vectors' own tolerances. Polaris 2102 at 27′31″ agrees with Meeus |

## Blocker

### B1. Lesson 8: a typed year turns into 9999

The fourteen keviyot ("Enter a year, your birth year perhaps, and see which one lights up") and the last beat ("choose any year and run it") share one year field. It refuses any value below 2 and snaps back to the last accepted one, so the field can never be emptied, and it clamps anything above 9999.

On a Pixel 7, in both beats: tap the field, delete everything (a "5" stays behind), type 5750. The field shows 9999 and the wall lights בחג for it. On a desktop: select all and type 1990. The "1" is refused, the rest is added to the old number, and the field shows 9999. Picture: `audits/phase4-lesson8-typed-year-phone.png` in the project files.

So the one thing these two beats ask of the learner gives a wrong answer for the ordinary way of doing it, and says nothing. `lessonsP4.spec.ts` passes because Playwright's `fill` replaces the value in one step.

What a fix has to do: let the field hold what is being typed (empty and part-typed numbers included) and act only on a whole year in range; say that the year is a Hebrew year, since "your birth year" invites a civil one (or take a civil year and convert it, saying so); and add a test that types with the keyboard after deleting, on the phone project too.

## Should fix

- **S1. Lesson 7, "Three ribbons over a hundred years".** The Moon-alone line is drawn as steep strokes that run out of the chart, across the panel's heading and the legend. Clip it to the chart. Picture: `audits/phase4-lesson7-ribbons-overflow.png`.
- **S2. Lesson 10, "The molad and the true new Moon" and "Four rulers".** The rows use a grid made for a short label and a bar (`.ruler-row`, 5 rem and 200 px). Whole sentences are squeezed into the 5 rem column, one or two words a line, in both languages and on the phone, and on the desktop the panel's Back and Next fall below its edge. Picture: `audits/phase4-lesson10-molad-panel.png`.
- **S3. Lesson 8, the wall, in English.** "5787: 385 ,זשה days, shalem": the Hebrew siman reorders the sentence round it. Isolate it, as the sources' references already are.
- **S4. Dates in the panels are raw ISO strings.** "Rosh Hashanah: Tuesday, 2005-10-04", "5769: 2009-04-08", "the evening of 2026-12-04", and for early years "Shabbat, -3759-09-27" with no word that this is a year before the common era on the Julian calendar. The Pesach panel already formats its dates for the language; the others should, and a date before 1582 should say which calendar it is in.
- **S5. "A gate taken out, 5001 to 6000" carries the tag Real data.** It is a calendar that never ran. Lesson 6's Moon-alone calendar is tagged Model for the same reason ("calendars that are not the real one" in `hud.ts`); this panel should be too.
- **S6. Lesson 4's court in Hebrew** names the pairs "זוג A", "זוג B", "זוג C" (the code puts a Latin letter into the Hebrew string), while the narration beside it says זוג א׳, ב׳, ג׳.
- **S7. Hebrew has no run-through test of its own for Lessons 4–10** (the builder's known gap). My Hebrew passes found nothing broken, so this is cover for later changes, not a fault now.
- **S8. Lesson 9's gap panel** says Shmuel's tekufah is "the start of the night of Wednesday 8 April". That moment is Tuesday evening, 7 April. A learner can read it as Wednesday evening. Wording for the owner.
- **S9. The gate was declared with a red check.** STATUS listed typecheck as passing; it had been failing since step 5 and GitHub said so within a minute. The builder found and corrected it and wrote that into STATUS, which is the right way. For the next gate: read each command's exit status, and take the finished GitHub run on the head as the evidence, not the local list.

## Remarks

- **R1. U4's far-climb frame test fails here more often than it passes.** It failed in the full run (my probes were running beside it), then alone on this branch three times, passed on `main` twice, then passed on this branch twice. I measured both builds side by side: each lands at either 33.4 or 50.0 ms a frame from one run to the next, with the same script time (about 230 ms a second) and three quarters of the time in drawing. So Phase 4 did not slow the climb. This is R7 of the U4 re-audit (one frame step of margin, 33.4 against a bound of 34.3) showing itself. GitHub's run on `c5cf812` passed it. It will fail a gate sooner or later, and Phase 4b, which touches pictures, is the place to take the drawing cost down; change no bound.
- **R2. Lessons 7 to 10 open on whatever the sky is doing.** Their first beats set no time and no place, so behind the jar, the machine and the wheel the Earth and Moon drift at an hour a second from today's date. Nothing is wrong on screen. A still, chosen view would be calmer.
- **R3. "Near 13,594 Vega comes closest."** A year to four figures for a turn of 26,000 years reads as more exact than a Model is. The vector is right; "around the year 13,600" would say it better. STORYBOARDS has the same words, so this is the owner's.
- **R4. On the phone the language button drops to a second row** when two tags show (Lesson 6). Small.

## The builder's flags and notes

- **P4-A1, the pole's circle as a panel instead of the deep-time dial.** Agreed. ARCHITECTURE 7.6 outranks STORYBOARDS 7.3, the schema refuses deep time in a lesson, and the panel is computed by the same precession as the vectors and tagged Model. Using the vectors' own star rows for the three checks, because the app's float32 star file puts Polaris 0.00014° off, is the honest choice and is written down.
- **P4-A2, two lines for the owner's "one line".** Agreed. The two lines are the two halves of one pinned list in one test, ids and numbers; the second cannot stay as it was once the first changes. Both are recorded and guarded. Nothing else in the old tests moved. Widening `CHECKS` so the Phase 3 lesson tests run over Lessons 4–10 unchanged adds cover and loosens nothing.
- **P4-A3, Phase 4b.** Agreed, and the owner has since chosen it.
- **P4-A4, the tilt slider and the calendar designer as Model panels.** Agreed until the toy model of Phase 6.
- **"2796 BCE" in STORYBOARDS.** The builder is right: the vector's year is the astronomical −2796, which is 2797 BCE. The lesson says 2797 BCE. STORYBOARDS should be corrected when it is next opened.
- **Lesson 10 beat 6 without "the calendar ribbon wound round the Earth's orbit".** Acceptable for this gate: the narration does not mention it, the pull-back itself works from the hilltop to the galaxies and home, and the gap is recorded. It belongs on Phase 4b's list or struck from STORYBOARDS, the owner's choice.
- **Hebrew and the halachic review.** The owner approved both on 10 December (03:26 UTC), during this audit. S6 is code, not a string from the list; S8 and R3 are wording the owner may want to see again.

## To reach GO

1. Fix B1, with a test that types.
2. One finished green GitHub run on the new head, `e2e` included.

S1 to S6 are each a few lines and would be best in the same pass; none of them holds the merge.

---

## Re-audit, 10 December 2026 (~04:40 UTC), at `28a1380`

### Verdict: GO, to be merged on a finished green GitHub run on this head.

One commit since the audit (`28a1380`), 14 files. Nothing frozen touched; the guard passes (155 test files on main, 161 here).

| Check | Result |
| --- | --- |
| lint, typecheck, build | clean |
| unit tests | 2,192 pass in 127 files |
| `lessonsP4.spec.ts` and `learn.spec.ts` here, desktop and phone | 85 pass, 3 skipped |
| GitHub CI on `28a1380` | `guard` and `check` green; `e2e` and `e2e-pictures` running when this was written. The merge waits for them |

**B1 is fixed.** I typed into both year fields by hand again, on a Pixel 7 and on a desktop. Deleting everything now leaves the field empty, and 5750 typed after it gives 5750 (זשג, 355 days; Rosh Hashanah on Shabbat 30 September 1989). Select-all and 1990 gives the Hebrew year 1990. A short year counts on Enter; 0, letters and part-typed numbers change nothing and the panel keeps its last good year; a fifth digit is not taken. A line under the field says it is a Hebrew year and that 5787 began in September 2026, and the narration now says "a Hebrew year". Two new tests type with the keyboard after deleting, on both projects.

**The should-fixes.** S1: the Moon-alone calendar is one dot a year inside its chart. S2: the rows of Lesson 10 read as sentences in both languages, and Back and Next are inside the panel. S3: the siman sits in its place in the English line. S4: dates read "4 October 2005" and "4 באוקטובר 2005"; year 2 gives "27 September 3760 BCE (Julian calendar)", which is right. S5: "A gate taken out" is tagged Model. S6: the Hebrew court says זוג א׳, ב׳, ג׳. S7: one Hebrew run-through per lesson, passing. S8: "the evening of Tuesday 7 April 2037, as the night of Wednesday begins", with its own check.

**Left over, none blocking**

- S4 missed one panel: Lesson 7's third sign still reads "Shmuel's tekufat Nisan falls on 2027-04-08, Pesach on 2027-04-22", in both languages. For Phase 4b.
- R1 to R4 as before, for Phase 4b; R1 (the far-climb frame test's thin margin) first.
- The fix pass added 8 Hebrew strings and changed 2 after the owner's approval; they are listed at the end of `docs/HEBREW-REVIEW-PHASE4.md` for the owner. As before, that does not hold the merge.
