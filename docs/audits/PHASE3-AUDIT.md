# Phase 3 audit — pull request 7, "Phase 3: Moon and sky"

Auditor: Claude Fable 5.2 (independent of the build session) · 8 December 2026
Read: branch `claude/project-thread-i0uyer` at `7baaded`, against `u1` at `7696075` (32 commits, 89 files).
Measured against: CLAUDE.md, SPEC-RAMBAM (all of Part B, sections 6 to 8), SPEC-SKY 3.4, ARCHITECTURE v2 (most of all 3, 3.1, 5.6, 6.6, 7.3, 7.6, 8, 9, 12.1, 12.3, 12.5), STORYBOARDS 1 to 3 and 7, and the gate report in `docs/STATUS.md` ("Phase 3 gate").

This audit changes no code, no test and no Hebrew string. It adds this file only.

## Verdict: NO-GO for merge as the branch stands

Two blockers, both small:

- **B1.** The last press of a "press N times" step leaves the step at once. The ninth station of the Rambam's example and his verdict are never on screen.
- **B2.** One Hebrew number in Lesson 2 is wrong: the molad of Tishrei 5787 is written תתקס"ג (963) where 1,063 is meant.

The astronomy and the halachic arithmetic are right. Every number the gate report claims was reproduced, most of them by a second route. With B1 and B2 fixed, and B1 covered by a test, the verdict becomes GO for the merge. S1, S2 and S5 below should be settled before the first public release, because each is something a learner or a licence holder would see.

## What I reproduced

| Claim in the gate report | Result | How I checked |
|---|---|---|
| Lint and typecheck clean | Confirmed | `pnpm lint`, `pnpm typecheck` at `7baaded` |
| 817 unit tests in 52 files | Confirmed | `pnpm test`: 52 files, 817 passed |
| Guard passes against `main` and `u1` | Confirmed | `node tools/guard.js origin/main` (17 files against 59) and `origin/u1` (41 against 59): no violation |
| Frozen paths unchanged | Confirmed | `packages/calendar`, SPEC-RAMBAM, `rambam_ref.py`, `rambam-vectors.json` and `sky-vectors.json` do not differ from `main` |
| Build | Confirmed | `pnpm build` |
| End to end: 86 pass, 2 skipped | Confirmed | `pnpm e2e` locally, desktop and phone |
| CI on the head commit | Green | `check`, `guard`, `e2e` and the Vercel preview all succeeded on `7baaded` |
| The guard's one exception | Confirmed | `app.spec.ts` differs from `u1` in exactly the two `quality-tag` lines; `REPLACED` names exactly those two |
| No package imports three, react or the DOM; Hebcal in tests only | Confirmed | Lint passes; no such import under `packages/` or `content/`; no non-test file imports `@hebcal/core` |
| Bridge: Sun worst 0.78°, mean +0.56°; Moon worst 1.44°; latitude worst 16.7′ | Confirmed by a second route | Below |
| The Prologue's and Lesson 3's evenings | Confirmed by a second route | Below |
| Yallop's constants | Confirmed | The polynomial (11.8371, 6.3226, 0.7319, 0.1018) and the five limits (+0.216, −0.014, −0.160, −0.232, −0.293) are the published ones; the best time is sunset plus 4/9 of the lag |
| The home star file is built from the pinned HYG v4.1 | Confirmed | I ran `data/build/home-stars.ts`: the download matched the pinned hash and the output was byte-identical to the committed `home.bin` (8,920 stars, 206 without a distance) |
| The picture agrees with the numbers | Confirmed | In the Prologue's "find" step the Moon is drawn 8.9° above a horizon at 0.0°, 2.3° right of the Sun (expected 8.9° two minutes after sunset, and 2.3°) |
| Every value of vector B1 in Lesson 3 | Confirmed | Stations 1 to 8 on screen match SPEC-RAMBAM 8.6 and 8.7 digit for digit |

### The bridge, by a second route

I did not use the branch's code. The Rambam's side came from the frozen reference `docs/reference/rambam_ref.py` (not from `packages/calendar`), for all 7,854 evenings. The modern side came from `astronomy-engine` called directly, with my own sunset search.

| Years | Evenings | Moon evenings | Sun, worst | Sun, mean | Moon, worst | Latitude, worst |
|---|---|---|---|---|---|---|
| 4938–4948 | 3,838 | 337 | 0.740° | +0.567° | 1.143° | 16.7′ |
| 5780–5790 | 4,016 | 359 | 0.782° | +0.560° | 1.439° | 16.0′ |

These are the gate report's numbers, and they agree with ARCHITECTURE 8's table (44′ and 47′; 69′ and 86′). As a check on the library itself I also compared it with a short series of my own (Meeus's solar formula and the 27 largest lunar terms): the two agree within 0.01° for the Sun and 0.06° for the Moon on every one of those evenings, and that series gives the same bridge (Sun 0.738° and 0.779°, Moon 1.151° and 1.444°).

"Within a degree on most evenings" holds: 98% of the Moon evenings in 4938–4948 and 71% in 5780–5790.

### The two evenings, by a second route

| | 25 April 2028 | 30 October 2027 |
|---|---|---|
| Moon's age at sunset | 20.46 h | 25.24 h |
| Longitude from the Sun | 10.02° | 13.29° |
| Angle on the sky, from Jerusalem | 10.17° | 13.88° |
| Angle on the sky, from the Earth's centre | 11.07° | 14.14° |
| Height at sunset, with refraction | 9.23° | 2.84° |
| Sets after the Sun | 52.3 min | 18.6 min |
| Yallop: ARCV, W, q, band | 11.08°, 0.294′, +0.104, B | 4.54°, 0.479′, −0.442, F |
| The Rambam (reference): first longitude, arc, verdict | 10°36′, 13°19′, seen (limits) | 13°40′, 6°22′, not seen (arc) |

`ephemeris.crescent()` gives the same values to three decimals. The Rambam's own evening (20 April 1178, Julian) also holds up against the modern sky: longitude from the Sun 11.2° at sunset against his 11°27′ twenty minutes later, latitude −3.9° against his 3°53′ south.

## Blockers

### B1. The last press of a step leaves it at once: station 9 and the verdict are never shown

**Steps.** Open `/learn/03-seeing#stations` and press "Next station" nine times.

**What happens.** Within a tenth of a second of the ninth press the lesson is in the next step ("The quick rules"). Station 9 (the limits of sighting) and the line with the Rambam's verdict are never drawn. Pressing Back starts the stations again from none. The conclusion of the Rambam's worked example, "it will be seen", cannot be read anywhere in the lesson.

**Why.** `press()` in `apps/web/src/modes/learn/runtime.ts` calls `meet()` on the last press, and `meet()` moves on at once for every act except a choice. A choice waits for Next so its reveal can be read; a counted press does not.

**The same rule cuts two more steps.** In Lesson 1, the sixth "Next evening" and the second "One week on" each jump to the next step, so the last evening and the second week are never seen.

**The test hides it.** `e2e/learn.spec.ts` "the Rambam's nine stations light up one at a time, ending in his verdict" checks stations 1 to 8 only (`if (i < 9)`) and never looks for the verdict.

**What a fix needs.** After the last press the step waits for Next, as a choice does. The test should then see station 9 and the verdict.

### B2. Lesson 2, Hebrew: תתקס"ג is 963, not 1,063

`content/lessons/02-molad/he.json`, `add.say`: "מולד תשרי תשפ"ז: שבת, 2 שעות, 1,063 חלקים, ז' ב' תתקס"ג". The letters תתקס"ג add up to 963 (400 + 400 + 100 + 60 + 3). The digits beside them, the English, the check and SPEC-RAMBAM (vector M1) all say 1,063, which is תתרס"ג. The same string is in `docs/HEBREW-REVIEW-PHASE3.md`, row `add.say`.

I checked every other number written in Hebrew letters in the four lessons and in the new app strings (תשצ"ג, תשע"ו twice, תתנ"ו, ד'תתקל"ח, תשפ"ז, תש"ף, תשפ"ט, the chapter numbers). They are right.

No check can catch this kind of error: a `check` proves the engine's value, not the letters in the sentence. I did not change the string. It is for the owner to correct or approve.

## Should fix

### S1. Lesson 3, beats 3 and 4: the heights are for a point seen from the Earth's centre, not for a Moon seen by the witness

The narration says "A Moon 12° along it from the Sun stands 9° to 11° high", "only 6° to 9°", and "7° high on average; 5° north of the road, 11°; 5° south, only 3°". The checks behind them (`ephemeris.eclipticAltitude`, `eclipticPointAltitude` in `checks.ts`) take a direction on the ecliptic with no parallax and no refraction. The Moon is close enough that a witness in Jerusalem sees it about 0.9° lower. I reproduced the lesson's numbers exactly, and then redid them for a Moon at its mean distance, with refraction:

| | Lesson says | A Moon seen from Jerusalem |
|---|---|---|
| Capricorn to Gemini, on the road | 9° to 11° | 8.2° to 10.2° |
| Cancer to Sagittarius, on the road | 6° to 9° | 5.2° to 8.1° |
| Cancer to Sagittarius: mean; 5° north; 5° south | 7°, 11°, 3° | 6.3°, 10.0°, 2.7° |

Beat 2 of the same lesson gives heights as the witness sees them (9.2° and 2.8°), so the lesson mixes the two measures a degree apart. Station 6 then teaches that parallax lowers the Moon. The panel is worded honestly ("a point on the ecliptic 12° east of the Sun"); the narration and the panel's title ("A Moon 12° from the Sun") are not.

Two smaller points in the same beats:
- "Spring" and "autumn" in the checks are the two halves of the quick rules (the point in Capricorn to Gemini, or in Cancer to Sagittarius), so each covers half a year. In the three months of spring itself the range is narrower (10.3° to 11.1° for the point), and in autumn itself 6.0° to 7.5°. The numbers are true as bounds; the words name a season.
- Finding P3-2 is right: with the Moon on the road, autumn does not reach 2°. STORYBOARDS' "2° to 8°" is nearer to a Moon up to 5° south (1.3° to 5.2° seen from Jerusalem). The lesson's change of STORYBOARDS' numbers needs the owner's yes, whichever measure is kept.

### S2. The Rambam's quantities are not drawn on the sky, and the gate report does not say so

ARCHITECTURE 8 ("Drawing"): "Each of his quantities is drawn where it lives: mean and true Sun and Moon as dots on the ecliptic, the first longitude as an arc between them, the latitude as a short arc at right angles, the head as a marker. The real Sun and Moon are drawn too. The gap is visible and labelled." STORYBOARDS, Lesson 3, beat 5: "Nine stations light up on the sky, one at a time. *The Rambam's calculation.*" STATUS's own Phase 2 note puts "the Rambam's positions drawn on the real sky" in Phase 3.

What is built is a list of text in the panel. The sky behind it shows the real evening of 1178 and nothing of his. There is no "The Rambam's calculation" tag (STORYBOARDS 1.2, ARCHITECTURE 6.6); the tag on that step reads "Illustration", set by the sky and the Moon ×3. None of findings P3-1 to P3-9 mentions this.

The numbers in the list are right. This is a gap against two higher documents, so it should either be built or be recorded in STATUS as put off, with the owner's agreement, before the public release.

### S3. The Prologue: the Moon is labelled while the learner is asked to find it, and the Prologue does not open on a first visit

- In the "find" step ("Can you find it?") the sky shows the word "Moon" with a marker beside it. STORYBOARDS beat 1 says "No interface", and beat 2 gives help only after 20 seconds.
- STORYBOARDS 2: "It plays once on first visit and is skippable." A first visit to `/` opens Explore. The Prologue is reached only through Learn. Beat 6's menu ("Learn, Explore, Calculator, Mah Im") is the top bar that is always there.

Neither is in the gate report.

### S4. From the ground the young Moon reads as a pale full disc

At true size (field of view 2°) the Moon of 25 April 2028 is drawn as a whole disc a little lighter than the twilight sky, with the lit edge a broken line of dots about a pixel wide. In the ordinary ground view it is a pale ×3 disc with a 5-pixel dot. The geometry is real, and P3-6 reports the sub-pixel sliver and the dot honestly. But the Prologue's one picture is "the sliver you saw", and the screen shows a disc. The dark side should not be lighter than a sky two minutes after sunset; the ambient light and the additive blending in `EarthMoonLayer.ts` make it so. The owner should look at this picture on the preview before release.

### S5. The star catalogue's licence asks for credit in the app

HYG is CC BY-SA 4.0. The manifest records the credit correctly, and ARCHITECTURE 9 says "An attribution page in the app lists all of these. It is generated from one manifest file." There is no such page yet, and the stars are now drawn. The credit must be visible in the app before the public release.

### S6. A molad is shown on the real sky without its convention

ARCHITECTURE 3: calendar time is read as Jerusalem mean solar time, "and the app says so wherever it shows a molad on the real sky." Lesson 2 shows the molad's Moon beside the real Moon, and charts the true new Moon against the molad (−15.5 h to +12.1 h, which I did not re-derive), without that sentence. The Calculator already has it (`calc.…civil`). STORYBOARDS 5, point 1, asks the reviewer to confirm the same convention.

### S7. Wording and labels

- **"From the Sun" (P3-1).** See the next section.
- **"20 April 1178"** in `stations.say` has no "Julian". ARCHITECTURE 3: civil dates before 15 October 1582 are Julian, "labelled as such". STORYBOARDS writes "(20 April 1178, Julian)". The clock panel does say "Julian calendar".
- **"Rambam … 17:3–4"** under the quick rules. SPEC-RAMBAM section 0 cites chapter 17 by chapter only, because editions divide it differently.

### S8. Two facts on screen have no check

CLAUDE.md: every factual claim in a lesson has a `check`.
- The "Seen?" row of the two-evenings panel is "Yes" for the first column and "No" for the second by position (`panels.tsx`, `i === 0`), not from an engine. The lesson's steps do check both of the Rambam's verdicts, so the fact is right; the panel should read it from `visibility()` or from `crescent().band`.
- Lesson 2, `add.say`: "A month, with the whole weeks dropped, is 1-12-793" has no check in that lesson (it is SPEC-RAMBAM's I1).

## The wording question: "from the Sun", or "along the Sun's road"?

**My view: keep the numbers, and say "along the Sun's road" wherever a number is attached.**

- **The numbers are the Rambam's own quantity.** 10.0° and 13.3° are the Moon's longitude minus the Sun's. That is his first longitude, orech rishon: for these two evenings he gets 10°36′ and 13°40′, and station 5 of the same lesson defines it as "the arc along the ecliptic from Sun to Moon". Changing the numbers to the angle on the sky would cut the lesson loose from the quick rules and from the stations.
- **"From the Sun" alone says something else.** Read plainly it is the angle on the sky. From Jerusalem that is 10.2° and 13.9°; from the Earth's centre 11.1° and 14.1°. For the October evening the lesson's 13.3° is 0.6° away from what a learner would measure.
- **Beat 4 needs it.** "12° from the Sun; 5° north of the road" only makes sense if the 12° is measured along the road and the latitude is counted apart.
- **Where to change.** Only Lesson 3, beat 1 (`guess.say`) attaches the two numbers to plain "from the Sun". Beat 3 already says "12° along it from the Sun", and the later short forms lean on that. The panel already says "From the Sun in longitude". The Prologue's narration gives no number. "Older and farther from the Sun" in `autumn.say` is true in both measures.
- **STORYBOARDS** calls the Prologue's 10.0° "elongation". That word should become "longitude from the Sun" when the owner next edits the file; it is the owner's document to change.

The Hebrew is the owner's. The lesson already has "דרך השמש" for the Sun's road.

## Observations (no action needed before merge)

- **O1. "The younger Moon is the one that is seen."** By the Rambam it is seen. By Yallop it is band B (q = +0.10): "visible under perfect conditions", not "easily visible". The test accepts A or B. The lesson is right, and a learner who goes outside on 25 April 2028 under haze may not see it.
- **O2. The other findings.** P3-3 (26° in that month, 27° on average), P3-4 (12.9° to 14.5° a night), P3-5 (a choice in place of a typed division) and P3-7 (the Julian date and its day number) are right as reported. Each departs a little from STORYBOARDS' wording and is for the owner to accept.
- **O3. The guard's replaced lines** match a pattern (`/^\W*Real data$/`) where the old lines matched the exact text. It allows only a leading symbol, which is what the tag now has.
- **O4. Lesson 3, beat 1 on a 1280 × 800 desktop:** the panel covers the place where the Moon stands.
- **O5. Hebrew terms, for the owner's review:** the sky label and the tag say "ירח" where the lessons say "לבנה"; the oval's note says "איור" where the tag says "המחשה".
- **O6. The ecliptic line** is the J2000 ecliptic, not that of date. The difference is far below a pixel in these years.
- **O7. `rambam-compare`** compares his values, which are for 20 minutes after sunset, with the modern sky at whatever time the clock shows. In the lesson the clock is at that instant. If a later lesson shows the panel at another time, the Moon's gap will be wrong by half a degree an hour.
- **O8. The 155 Hebrew strings** were read for numbers and for agreement with the English only. Apart from B2 I found no disagreement. Their wording is the owner's review.

## Not checked

- NAO Technical Note 69 itself: I compared the constants with the published values, not with the paper's pages.
- The true new Moon minus the molad over 5780–5789 (Lesson 2), the sidereal and synodic means, and the nightly steps of Lesson 1: taken from the branch's own checks, which pass.
- Performance on a real phone, and the look of the sky on a real graphics card: the pictures here are from software rendering.

---

# Addendum — re-audit after the fixes

Auditor: Claude Fable 5.2 · 8 December 2026, about 19:45 UTC
Read: branch `claude/project-thread-i0uyer` at `eea8212` (the fixes, the owner's decisions, and `main` with U1 merged in), against the audit above at `7baaded`. Pull request 7 now targets `main` at `8e0ad89`.

This addendum changes no code, no test and no Hebrew string.

## Does the plan call for a second Fable review here? Yes.

- ARCHITECTURE 12.5 lists what Phase 3 hands over and ends the list with "**Fable audit clean**; first public release". The first audit was NO-GO, so the audit was not clean. Only a second reading of the fixes can make it so.
- ARCHITECTURE 12.2: "The Fable audit reviews the pull request against the specs. The owner merges." The pull request changed by 28 commits after the audit.
- The precedent is the owner's own workflow for U1: Opus builds, Fable audits, Opus fixes, the owner reviews, merge. Nothing in CLAUDE.md, PLAN or the migration rules (12.3) asks for more than this one re-reading.

## Verdict: GO for the merge to `main`

Both blockers are fixed and tested. All eight should-fix items are done. The audit is clean in the sense of 12.5. Three small points remain; R1 should be settled before the app is announced to the public, and none of them needs to hold the merge.

## What I re-ran

| Check | Result |
|---|---|
| `pnpm lint`, `pnpm typecheck` | Clean |
| `pnpm test` | 56 files, 842 passed (817 at the audit) |
| `node tools/guard.js origin/main` | 41 test files on `main`, 63 on the branch; no test deleted or loosened; frozen paths unchanged |
| `pnpm e2e`, desktop and phone | 98 passed, 2 skipped (86 at the audit) |
| CI on the head commit | `check`, `guard`, `e2e` and the Vercel preview all succeeded |
| `packages/calendar`, SPEC-RAMBAM, the reference files | No difference from the audit's commit |

## The findings, one by one

| Finding | Now | How I checked |
|---|---|---|
| **B1** last press left the step | Fixed. After the ninth press the lesson stays on the stations; station 9 reads "The limits of sighting: arc 11°11′ and first longitude 11°27′" and the verdict reads "It will be seen" (Hebrew: "ייראה"). The button is disabled and Next moves on. Lesson 1 keeps its sixth evening and its second week the same way. | In the built app, English and Hebrew, waiting 1.5 seconds after the last press. The e2e test now looks for station 9 and the verdict. |
| **B2** תתקס"ג | Fixed: ז' ב' תתרס"ג (400 + 400 + 200 + 60 + 3 = 1,063). A new test reads Hebrew-letter numbers back and compares them with the engine. | Read the string; STATUS records the owner's approval of it. |
| **S1** heights without parallax | Fixed. The narration says 8° to 10°, 5° to 8°, and 6°, 10°, under 3°, "seen from here", and names the halves by the Moon's signs, not by a season. These are my table's values (8.2 to 10.2; 5.2 to 8.1; 6.3, 10.0, 2.7). The panel reads 5.2° on 22 September 2027. | Read `moonSeenAltitude`; compared with my own figures from the first audit. |
| **S2** the Rambam's marks on the sky | Built. Mean and true Sun, mean and true Moon, the head, the latitude arc and the first-longitude arc light up with the stations, on the ecliptic, with a legend. A separate tag "The Rambam's calculation" stands beside the honesty tag and is not merged into it. His longitudes of date are carried to the drawn ecliptic by the precession of that year. | Looked at the picture for 1178: his Moon sits about 2° from the drawn Moon, which is what his 0.7° lead in longitude and the 0.9° of parallax should give. |
| **S3** the Prologue | Fixed. A bare first visit to `/` opens the Prologue once; a second visit, or a first visit through a link with a view in it, opens Explore. In the "find" step no body is named. | In the built app. See R2. |
| **S4** the pale disc | Fixed. At true size the Moon of 25 April 2028 is a clean thin crescent on the side of the Sun, and its dark side is the colour of the sky. | Picture at a 2° field of view. |
| **S5** credits | Fixed. A "Credits" button opens a page read from the manifest: HYG 4.1 under CC BY-SA 4.0 with its share-alike sentence, and astronomy-engine under MIT. | In the built app. |
| **S6** the molad's convention | Fixed. "Calendar time is read as Jerusalem mean solar time." stands under the molad's Moon and under the gap chart. | e2e test, and read. |
| **S7** labels | Fixed. "20 April 1178 in the Julian calendar"; the quick rules cite chapter 17. | In the built app. |
| **S8** two unchecked facts | Fixed. The "Seen?" row reads the Rambam's verdict from `visibility()`; `1-12-793` has its check. | Read; the panel shows Yes and No as before. |
| **P3-1** wording | Done as the owner decided: "10° from the Sun along the Sun's road … 13.3° along the road". STORYBOARDS now says "longitude from the Sun". | Read. |

## Recommendations (none blocks the merge)

- **R1. On a phone, the lesson panel covers the language switch, the units switch, Credits and the honesty tag.** On a Pixel 7 none of the four can be pressed while a lesson is open. I missed this in the first audit, and the first-visit Prologue now makes it matter: a Hebrew reader who arrives on a phone is put into the Prologue and cannot reach "עברית" without leaving the lesson. The honesty tag is also meant to be on screen always. Fix before the public is invited.
- **R2. The Prologue asks "Can you find it?" one step early.** The question is in the first step's narration, where the sky still names the Moon. The names go away only in the second step. Either hide the names in the first step too, or the owner may prefer to leave it.
- **R3. STATUS disagrees with itself about the Hebrew.** "All Phase 3 Hebrew is approved" stands beside an older paragraph, "None is approved yet". The four strings rewritten for "along the Sun's road" (לאורך דרך השמש) were written after the approval of 19:15 UTC; the owner should glance at those four.

Two smaller things, for whenever the files are next touched: on a 1280 × 800 desktop the verdict line under the stations sits at the bottom edge of the panel and needs a scroll to read whole; and observation O4 of the first audit (the panel covers the Moon in Lesson 3's first step) is unchanged, as STATUS says.

## Not checked

Still the same as in the first audit: NAO Technical Note 69's own pages, performance on a real phone, and the picture on a real graphics card.

---

# Second addendum — the follow-up pull request (PR 8)

Auditor: Claude Fable 5.2 · 8 December 2026, about 20:15 UTC
Read: branch `claude/phone-lesson-topbar-1796759315` at `1276fdf`, four commits on `main` at `8ab79cf`. Seven files, 78 lines added, 8 removed.

This addendum changes no code, no test and no Hebrew string.

## Verdict: GO for the merge to `main`

R1, R2 and R3 are fixed, and each fix has its test. Nothing frozen is touched. One of the two smaller fixes (O4) holds in English only; see N1. It does not hold the merge.

## What I re-ran

| Check | Result |
|---|---|
| `pnpm lint`, `pnpm typecheck` | Clean |
| `pnpm test` | 56 files, 842 passed |
| `node tools/guard.js origin/main` | 63 test files on `main`, 63 on the branch; no test deleted or loosened; frozen paths unchanged |
| `pnpm e2e`, desktop and phone | 105 passed, 3 skipped on purpose (two older phone skips and the new O4 test on a phone) |
| CI on `1276fdf` | `check`, `guard`, `e2e` and the Vercel preview all succeeded; GitHub reports the pull request mergeable and clean |

## The items, one by one

| Item | Now | How I checked |
|---|---|---|
| **R1** top bar reachable on a phone | Fixed. The panel starts 6 px under the bar at every size I tried: Pixel 7 in English (bar 118 px, three rows) and Hebrew (89 px), 320 × 568 (159 px), 640 × 360, and Pixel 7 with the "Rambam's calculation" tag added (165 px, so the measurement follows the bar as it grows). The language switch, units switch, Credits and honesty tag are each the element under their own centre in all of them, in the Prologue and in Lesson 3. The desktop is unchanged. | My own script in the built app, 24 combinations, not the branch's test. |
| **R2** the Prologue's first step | Fixed. No body is named on the sky in the first step, in English or Hebrew. | In the built app. |
| **R3** STATUS | Fixed. One statement: all approved at 19:15 UTC, the four later strings listed for the owner's glance. | Read. |
| The verdict needed a scroll | Fixed. After the ninth press "It will be seen" is whole on screen, desktop and phone. The page itself does not scroll. I scrolled the panel back to the top, waited four seconds and pressed a top-bar button: it stayed where I put it, so the reader is not pulled back to the verdict. | In the built app. |
| **O4** the Moon under the panel, Lesson 3 first step | Fixed in English only. See N1. | In the built app, both languages. |

## Notes (none blocks the merge)

- **N1. O4 moved from English to Hebrew.** The step now looks at azimuth 300°, which puts the Moon left of centre. In English the panel is on the right, so the Moon is clear. In Hebrew the panel is on the left (14 to 524 px on a 1280 × 800 screen) and the Moon's name sits at 450 to 475 px, under it. Before this pull request it was the other way round. The new test opens the lesson in English only. A fix would choose the side by the reading direction, or look high enough that the Moon stands below the panel, with the test run in both languages. On a phone the panel covers the Moon in this step in both languages, as before; the step is a question answered from the table, so nothing is lost that the lesson needs.
- **N2. On a short, wide phone (640 × 360) the lesson panel is 45 px tall.** This is not new: the panel's height limit on phones (`100% - 21rem`) was not changed here. A lesson cannot be read on a phone held sideways.
- **N3. Sky names draw over the top bar.** On a Pixel 7 in Lesson 3's stations, "Saturn" lies across the Learn button. Not new, and it does not block the press.

## Not checked

As before: NAO Technical Note 69's own pages, performance on a real phone, and the picture on a real graphics card.
