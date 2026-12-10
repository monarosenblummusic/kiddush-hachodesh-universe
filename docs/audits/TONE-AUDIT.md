# Audit of the tone pass (app text written for adults)

Auditor: Claude Fable 5.2, 10 December 2026. Pull request 14 at `f9ba395` (14 files against `main` at `1b0a48e`, one commit). This audit changes no code, no test and no string.

## Verdict: GO, to be merged on a finished green GitHub run on this head.

The change is what it says: seven lines of app text reworded, the rule written into CLAUDE.md and PLAN.md, and the two design documents that quote those lines brought into step. Nothing else moved.

## What I checked

| Check | Result |
| --- | --- |
| The diff, line by line | 7 English strings and 6 Hebrew strings changed; no key added or removed. Every number in the seven lines is as it was (3.07 and 6.06 minutes; 1.26 seconds; 42.6 thousandths; 8 minutes 19 seconds; 0.531° and 0.525°; 3.34′, 29.45, 672.98; 28 years, 35 days, five weeks) |
| Code, tests, checks, tags | no file under `packages/`, `tools/`, no `.ts` or `.tsx`, no test and no `check` changed; the honesty table (`hud.ts`) is untouched |
| Frozen files | untouched; the guard passes (161 test files on main and here) |
| lint, typecheck, unit tests here | clean; 2,192 pass in 127 files. The 45-word limit on a narration line is among them and holds |
| GitHub CI on `f9ba395` | `guard` and `check` green; `e2e` and `e2e-pictures` running when this was written. The merge waits for them |
| The new lines on screen | each of the six beats and the wheel panel opened on a Pixel 7 in English and in Hebrew: every line fits its panel, no page error |
| The rest of the app's text | all 1,132 English strings (the interface, the Prologue, Lessons 1–10, Journeys 1–7) scanned for exclamation marks, praise or scolding of the reader, things given wishes or feelings, and childish words, and the hits read one by one. The Hebrew files scanned for exclamation marks |

## The seven lines

All seven read as plain statements now, and each still says what the old line said.

- "Most of the trip crosses empty space." and "The sunset you see is this light, 8 minutes and 19 seconds old." Both are truer than the lines they replace, not only plainer.
- "Keep that in mind. Now compare the other worlds." Good. The Hebrew keeps "זכור זאת", which is fine.
- "The Earth's Moon gives no such fit." Good, and it matches the panel's own "Titan nearly has what the Earth lacks".
- "On their own, they do not stay." Correct and within the rule. It is a little bare as the last line of a lesson; "Left alone, they drift away from it" would say why. Wording only, the owner's choice.
- "The tekufah is back where it began." Good.
- "A large moon that orbits against its planet's turn (retrograde)." Correct: Triton goes round against Neptune's spin. The Hebrew, left as it was, says the same in fewer words.

## Does anything else read as aimed at children?

No. The survey in the pull request holds. The only exclamation marks in either language are the Mishnah's "Mekudash!" (three strings in English, three in Hebrew), which the rule allows. There is no praise for the reader anywhere; a guess is answered with the fact, not with "Correct". No line talks down.

A few lines sit near the edge of the new rule. None of them is childish and none holds the merge; they are listed so the owner can decide once.

- **R1. "Let us fly out and watch it happen", "Let us step out sideways and see why", "Let us rise and see how small"** (Journeys 4, 5, 6). The pass removed "Now let us see…" from Journey 3 and left these three. They are a lecturer's "let us", which is an adult register; the point is only that the four were treated differently.
- **R2. "Where the galaxies hide"** (Journey 7's title) gives the galaxies a purpose, which the rule's second point speaks against. The Journey's own last line says it properly: "Our own Galaxy hides whatever lies behind it." A title such as "What the Milky Way hides" would agree with it.
- **R3. "You are the judge."** (Lesson 4) and **"You saw it. Remember exactly where. Beit Din will ask."** (Prologue) put the reader in a role. That is the lessons' method and reads well for adults; noted only because it is the nearest thing to play left in the text.
- **R4. Hebrew addresses the reader in two ways.** The Journeys say אתה, ראה, זכור, מדוד (one man); the lessons say הריצו, הקלידו, הוסיפו (plural). For adult readers of both sexes the plural is the safer form throughout. This is older than the tone pass and belongs to the owner's Hebrew review.

## The rule itself

The new "Writing" section of CLAUDE.md is clear and can be followed: plain sentences, no praise, no exclamation marks outside a quotation, nothing given wishes, questions allowed where a beat asks for a guess, and tone edits may not touch a fact, a number or a tag. PLAN.md points to it. One gap: nothing in CI holds it. A unit test over the locale and content files that refuses an exclamation mark outside the three "Mekudash" strings, and a short list of praise words, would keep later phases to it at no cost. Suggested for Phase 4b, not for this pull request.

## For the owner

Six changed Hebrew strings are listed in `docs/HEBREW-REVIEW-TONE.md`. They read correctly to me and say what the English says. They are the owner's to approve and do not hold the merge.
