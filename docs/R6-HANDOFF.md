# R6 hand-off package — prepared by Yossi (piping), for the R6 build session

Date: 2026-12-18. Project: Kiddush HaChodesh Universe (repo: monarosenblummusic/kiddush-hachodesh-universe).

## Why this package exists

Phase R6 ("The text units and the shelf", docs/RAMBAM-SECTION-PLAN.md) was blocked on the
commentary passages: until a passage is in `content/sources/`, no chip may name the Peirush,
the Ralbach, or Sefer HaTechunah (plan 2.2/7). Claude's scan map (attached, R6-SCAN-MAP.md)
located every passage in the HebrewBooks scans. This package carries the first tranche of
transcriptions made from the page images, so the build session can start from data, not scans.

## Contents

- `R6-SCAN-MAP.md` — Claude's map: which scan page holds which halacha's text, Peirush and
  Ralbach. Note: this file was NOT in the repo's docs/ on main as of 2026-12-18; it belongs
  beside docs/R0-SOURCES-REPORT.md.
- `r6-transcriptions.json` — 35 passages from the Warsaw 1881 cut (file pages 24–31):
  30 Peirush, 5 Ralbach, refs as read from the page (chapters 11–16 topics: the Sun's
  eccentric, apogee and equation; the Moon's epicycle; the seasonal adjustment; the start of
  chapters 15–16). Plus 2 passages from Sefer HaTechunah, Jerusalem 1866 first print
  (HebrewBooks 46686), chapter 18: the Zacuto parallax-table passage (p. 101 — the line the
  scan map quotes) and its continuation on deriving other horizons (p. 103).

## Rules that bind the build

- Every transcription is a first pass from the page image (API Opus vision, 2026-12-18).
  Unreadable words are marked [?] in place. Status is `proofread: false` for all of them,
  the same status the Rambam text itself carries.
- Confirm each passage on the page image before the app quotes it (scan map, head note).
  The scan PDFs are in the owner's project folder (hebrewbooks-r6/); page images used here
  are reproducible from them at 200 dpi.
- Refs were read off the printed page layout; a few may be mislabelled (e.g. a kh.6.2 and
  kh.13.10/13.11 appear) — verify each ref against its page before filing it in
  content/sources/.

## Tranche 2 (added 2026-12-18, same day)

- `r6-transcriptions-tranche2.json` — 43 more passages from the Warsaw cut, file pages
  32–41: 29 Peirush, 14 Ralbach. Covers the rest of chapter 16, chapter 17 in depth
  (parallax 17:5–8 among them), chapter 18, and the start of the chapter 19 worked
  example. Same status: proofread: false, [?] kept, refs as read — verify against the page.

## Not in these tranches (still to do for R6)

- Units A and G themselves (chapters 1–5 and 18 as text units; chapter 19 in outline).
- The shelf of seforim UI, with the Zacuto page.
- The commentary tabs UI for Units D–F, wired to the passages once filed.
- Yesod Olam part 1 shelf material (scan map section 3).

## Provenance / cost

Transcription calls: 16, API Opus (claude-opus-5-5), ~37k input + ~22k output tokens,
about $2.30 against the Anthropic promotional API credit (spend log: via "r6-transcribe").
