# Phase 4b audit (PR 15)

Auditor: Fable. Date: 10 December 2026. Head audited: `506fa5f` on `claude/project-thread-i51h7f`, against `main` at `1b0a48e`.
The audit changed no code, test or string.

## Verdict: NO-GO as it stands, one small blocker

The build is good. The Journey extras are there and work, the eye adapts to the computed sky without touching which stars
show, the leftovers of Phase 4 are closed, and nothing frozen was touched. One stated fact is wrong, with a check pinned to
the wrong value, so it does not merge as it is. The fix is a line of code, two check values and one test string.

## Blocker

**B1. Lesson 10's ribbon states "between 8 days before and 19 days after the spring equinox". The right figures are 7 and 20.**

- `apps/web/src/world/calendarRibbon.ts` turns a day of the fixed calendar into a Julian date with
  `e + JDN_OF_EDAY_0 - 1 - 0.25`. Its comment says it means 18:00 on the evening the day begins. That is `+ 0.25`
  after the noon of the day before, not `- 0.25`. As written, every month starts at 06:00 UT of the civil day before,
  about 9.65 hours before the app's own clock starts that day (`jdFromChalakim(eday * DAY)`: 1 Nisan 5787 begins
  7 April 2027 15:39 UT; the ribbon uses 06:00 UT).
- So `ribbonFacts()` gives 1 Nisan between 7.81 days before and 19.46 days after the equinox over the cycle 5777 to 5795.
  By the app's own clock it is 7.40 before and 19.86 after. My own calculation (an integer calendar written apart from
  the repository's, and PyEphem for the equinoxes) gives the same 7.40 and 19.86.
- The panel rounds to whole days: it shows 8 and 19, it should show 7 and 20. The lesson's checks pin −7.81 and 19.46,
  and `lessonsP4.spec.ts` asserts the sentence with 8 and 19, so CI is green on a wrong statement.
- The same slip puts every band of the ribbon about 10 hours of the Earth's road early. That cannot be seen at the
  ribbon's scale, but it goes away with the same fix.

To fix: take the month's start from the app's clock (`jdFromChalakim(eday * DAY)`, or the comment's own convention,
which rounds the same way); set the two checks to the new values (near −7.40 and 19.86); change the sentence in the
end-to-end test to 7 and 20. This corrects expected values that were wrong, in tests written in this pull request; it
loosens nothing.

## Should fix (none holds the merge on its own)

- **S1. Journey 3's lap counter after a reload or a link.** Opened by walking in from the beat before, it starts at
  zero and counts well (Io 4, Europa 2, Ganymede 1). Opened by a link to the beat, or after a reload on it, it reads
  "Days since the counter started: 2,461,299.0" and "Io: 1,391,242 laps". The counter takes its start from the
  published clock before the clock has been published (`useState(jd)` in `LapCounter`). The test presses
  "Start again" first, so it misses this. Picture: `audits/phase4b-lap-counter.png` in the project files.
- **S2. Journey 2's light meter beside its sentence.** The step says "The full Earth is 48.8 times as bright"; the
  meter under it says "49.3 times a full Moon's light". Both are computed honestly (the mean full Earth against the
  mean full Moon; this evening's earthlight against the full Moon), but side by side they read as one number given
  twice. Name the meter's line for what it is ("this evening"), or show the step's figure.
- **S3. Journey 1's stopwatch runs on after the landing.** With "Landed" showing and the distance held at
  149.7 million km, the stopwatch went on to 9:10 where the light took 8:19. Stop it at the landing.
- **S4. Journey 2's "Together".** The step says the two "always add up to a whole: 100%"; five days on, the panel
  shows 69.41% and 30.71%, "Together: 100.1%". The difference is real (the hilltop is not the Earth's centre). Either
  show whole percents in the sum or say "very nearly".

## Remarks

- **R1. The far-climb frame test (U4 R7, Phase 4 R1) is not resolved.** STATUS says so plainly, and no bound was
  changed, which is right. It still has one frame step of margin and it failed on GitHub for PR 14, a text-only change.
  It will go on failing at random until the cause is found. It deserves its own time box before Phase 5.
- **R2. PR 14 and PR 15 conflict in one file, `docs/STATUS.md`.** The locale files and Journey 3's files merge by
  themselves. Whichever merges second needs `main` merged in and that one file settled by hand.
- **R3. The ribbon is drawn but no test looks at it.** The tests read the key panel and the honesty list. A picture test
  at the height where the Earth's orbit fills the view (about 2 to 4 AU) would hold it. On the mid tier the bands show a
  moiré pattern at 1.8 AU. In Hebrew on the desktop the lesson panel lies over the Sun and a third of the ribbon.
- **R4. Journey 2, beat 7, shadow cones.** From the Moon in the middle of the eclipse the observer is inside the
  Earth's cone, and the picture shows a small ring by the Earth and a short line. It is correct and it says little.
- **R5. Hebrew, for the owner's review (not blocking).** The new panels say "ההר" for the hilltop where the Journeys
  say "הגבעה", and "ירח מלא" where the step beside it says "לבנה מלאה".
- **R6. The audit file for the tone pass and this file** are on `claude/project-thread-hlgtie`, which also carries
  PR 14's head. To bring only this file into the Phase 4b branch:
  `git checkout origin/claude/project-thread-hlgtie -- docs/audits/PHASE4B-AUDIT.md`.

## What holds

- Local, on `506fa5f`: lint, typecheck, 2,227 unit tests in 132 files, the guard (161 test files on `main`, 168 here;
  none deleted or loosened; frozen paths unchanged), the build. No change under `packages/calendar`, `docs/SPEC-RAMBAM.md`,
  `docs/reference` or `docs/SPEC-SKY.md`. `ladderFar.spec.ts` and every bound are unchanged.
- GitHub on `506fa5f`: guard, check, e2e and e2e-pictures all finished green.
- End to end here, without the far-climb frame test: 396 passed, 35 skipped, none failed, when I stopped the run at 431
  of 526 (it was slow beside my probes, and GitHub's full run had finished green by then).
- The far-climb frame test, run alone afterwards: failed here 4 times of 4 (66.7 ms on the desktop, 50 ms on the phone,
  bound 34.3). The code of `main` (with PR 14's text) failed the same way in the same hour, 66.7 ms twice, so this
  branch did not make it slower; the container was. On GitHub the test passed on this head. See R1.
- Numbers re-derived apart from the repository: the cycle 5777 to 5795 has 235 months and 7 leap years; in 7.2 days Io,
  Europa and Ganymede make 4, 2 and 1 laps; Pluto turns and Charon goes round in 6.387 days; the Sun is 0.81′ wide at
  Pluto; the light takes 499 s (8.32 minutes), Mercury's road at 3.07 and Venus's at 6.06 minutes on 4 October 2021;
  earthlight 15.31 lux against 0.31 lux. All right except B1.
- Drawn and read, desktop high in English, desktop mid and low in Hebrew, phone low in Hebrew, no page error anywhere:
  - Journey 1: the beam and its front, the stopwatch, both paces, the marks ticked at Mercury and Venus, the landing.
  - Journey 2: the two pictures change together day by day; the light meter; the eclipse beat.
  - Journey 3: the lap counter (walked into); after the guess at Neptune the view goes to Pluto facing Charon, the
    place line says "On Pluto".
  - Lesson 10: the ribbon winds round the orbit just outside the Earth's road, gold for Nisan where the Earth stands in
    April, orange for the added months; the honesty list names it a Model; the tag falls to Illustration while the
    planets are drawn enlarged, as the rule says (the weakest wins).
  - Eye adaptation (U2-A22), Jerusalem, 9 December 2026, mid and high tiers alike: midday 3,830 cd/m², 24 minutes
    after sunset 50, an hour after 0.39, moonless night dark-adapted with stars to 6.5. The star limit in each case is
    the one the low tier gives. Lesson 3's opening sky on the high tier is as before.
  - Phase 4 leftovers: Lesson 7's third sign writes "8 April 2027" and "22 April 2027" (and in Hebrew); Lessons 7 to 10
    open on a still sky; "Around the year 13,600"; the phone's top bar stays on one row.
- The owner's writing rule: the 31 new strings are plain and adult. No praise, no exclamation mark.

## Views on the flags

- **P4b-A1** (the beam leaves at sunset less 499 s): agreed. The ride stays an Illustration.
- **P4b-A2** (Pluto inside beat 8 by `afterChoice`): agreed. The schema refuses `afterChoice` without a choice, and no
  Journey test changed.
- **P4b-A3** (Journey 2's second picture is a panel): agreed; a second render pass would cost more than it shows.
- **P4b-A4** (the eye follows the computed sky; which stars show does not): agreed, and verified on three tiers.

## To reach GO

Fix B1 as above (S1 to S4 are welcome in the same pass), then one finished green GitHub run on the new head.

---

# Re-audit after the fix pass

Auditor: Fable. Date: 10 December 2026, about 09:45 UTC. Head audited: `ff17156` (one commit on `506fa5f`).

## Verdict: GO

The merge waits only for GitHub's e2e and e2e-pictures jobs to finish green on `ff17156`; guard and check are green.

## What was checked

- **B1, fixed.** Each month of the ribbon now starts on the app's own clock. `ribbonFacts()` gives −7.40 and 19.86,
  which are the figures my own calculation gave; the lesson's two checks and the unit test hold those values, and the
  unit test also pins 1 Nisan 5787 to 7 April 2027 15:39 UT. The panel reads "between 7 days before and 20 days after
  the spring equinox" in English and in Hebrew, on the desktop and on the phone. The values changed were wrong values
  written in this pull request; nothing was loosened, and the guard agrees.
- **S1, fixed.** Opened by a link and after a reload, the lap counter starts near zero and reaches Io 4, Europa 2,
  Ganymede 1. Walked into, it starts at zero as before. A test now opens it both ways without "Start again".
- **S2, fixed.** The meter's line reads "This moment's earthlight: 49.3 times a full Moon's light".
- **S3, fixed.** The stopwatch stops at 8:19.2 with "Landed" and stays there. A test holds it.
- **S4, fixed.** "Together: very nearly 100%".
- **R3, taken.** A picture test at 1.5 AU counts the ribbon's blue and Nisan's gold.
- **R5, taken.** The new Hebrew panels say הגבעה and לבנה מלאה. The changed strings are listed for the owner.
- Local on `ff17156`: lint, typecheck, 2,227 unit tests in 132 files, guard (161 test files on `main`, 168 here; none
  deleted or loosened; frozen paths unchanged), build. `journeyExtras.spec.ts` and `lessonsP4.spec.ts`: 72 passed,
  1 skipped, 1 failed once (N1 below). No page error in any probe.

## Notes, none blocking

- **N1. A race in a test, not in the app.** "Journey 2: the two pictures add up to a whole…" failed here once on the
  desktop with a sum of 106.46 and then passed 8 times of 8. It presses "A day on" three times, waits only for the
  date to differ from the first, then reads the Earth's percent and the Moon's percent in two separate reads; a press
  that lands between them gives two different days. The panel itself draws both from one moment. The test is as it was
  at `506fa5f`. It should wait for the third day's date before reading. It can fail a GitHub run at random until then.
- **N2. R1 stands.** The far-climb frame test is still unresolved; a red e2e run caused only by it, or by N1, says
  nothing about this change and wants a re-run, not a code change.
- **N3. R2 stands.** PR 14 and PR 15 conflict only in `docs/STATUS.md`; the second to merge takes `main` in first.
