# Audit of R0: the Rambam section's sources, geometry specification and amendment

Auditor: Claude Fable 5.2, 16 December 2026. Pull request 16 at `b6b905a` (12 files, documents and data only; base `main` at `0a89ea4`). I did not write any of it. This audit changes no other file.

## Verdict: NO-GO as it stands. One blocker, small and mechanical.

The numbers are sound. Every fit, every closure and every example in SPEC-RAMBAM-MODEL came out of my own computation to the last printed digit, from the tables that `packages/calendar` exports. The Hebrew in `content/sources/` is the Sefaria export of the Wikisource text, byte for byte, all 246 halachot. Nothing frozen was touched and no test changed.

What blocks is one disagreement between the specification and its own vectors, on three of the eleven evenings, about which numbers count as the calendar's. The vectors file is declared unchangeable once tests exist, so it has to be right before it merges. The fix is a few lines in the reference script and one sentence in the spec.

## What I ran

| Check | Result |
| --- | --- |
| GitHub CI on `b6b905a` | `guard`, `check` and Vercel green. `e2e` and `e2e-pictures` were still running when this was written |
| `pnpm -s guard` here | passes: 168 test files on main, 168 here; no test deleted or loosened; frozen paths unchanged |
| `pnpm lint`, `pnpm typecheck` | clean |
| `pnpm test` | 2,227 pass in 132 files |
| Frozen files | `git diff origin/main...HEAD` shows nothing under `packages/`, `apps/`, `SPEC-RAMBAM.md`, `rambam_ref.py` or `rambam-vectors.json` |
| `python3 -I docs/reference/rambam_model_ref.py --check` | "ok: rambam-model-vectors.json matches" |
| The four fits, my own code, tables read from `packages/calendar/src/rambam.ts` | Sun 13:4: 0.5426′ at 20°. Latitude 16:11: 0.4423′ at 80° (circle form 0.4649′). Added degrees 15:3: 0.7335° at 5°; 0.6376° at 18° over 6° to 63°. Moon 15:6 at 58;36: 2.1692′ at 90°. All nineteen, ten and nineteen residuals as printed |
| Side claims of section 10 | Ptolemy's 2;30 gives a worst residual of 24.2′; the best eccentricity is 2.0815 = 2;04,53.5; the best single distance is 58.608 at 2.127′; 58;36 is the full construction's distance at 27°33′; greatest equations 1°59′09″ and 5°08.4′; p(5°) 0.73°, p(36°) 5.25°, p(62°) 8.85°; distances 59.95 and 53.68 |
| The two examples, calendar run from the TypeScript (`visibilityForN(29)`, `(100)`) | Every figure of spec 3.3, 4.4 and 5: centres, bodies, distances, directions, closures +43.7″, +42.1″, +58.1″, −28.4″, the full construction's −3′42″ and 273.3445° |
| The sweep of 10.5 and 10.6, 80,000 evenings from the TypeScript | 7,059 with status OK. Sun 1.860′ at N 311,843; Moon 3.611′ at 39,274; latitude 3.086′ at 20,611; full construction against the rule: median 4.42′, greatest 31.57′ at 10,484 |
| The horizon layer for N = 29, by unit vectors and rotations, not the spec's formulas | Sun −4.036° at 289.193°; Moon 5.967° at 282.407°, as seen 4.962° at 282.518°; `arcSpherical` 11.0329°, −9.03′ from the calendar's arc |
| The enlarged example | True Sun at 43.789°, Moon at 43.394°: the Moon does fall behind the Sun, as spec 8 rule 4 says |
| Drawn arcs against the calendar | For all eleven evenings every field of the JSON's `calendar` block equals `visibilityForN(N)` from the TypeScript. All 156 arcs of kind `calendar` carry the calendar's own integer and turn by it to 1e-8°. For N = 29 and N = 100 I also checked the integer identities the spec relies on (course = mean − apogee in thirds, true = mean + equation, correct course = mean course + added degrees, head = 360° − mean, latitude course = true Moon − head) |
| The Hebrew | Both exports fetched again: sha256 `17bb1974…b74d` and `1b33baaf…79e5`, as recorded. Halachot per chapter 8, 10, 19, 17, 13, 15, 8, 10, 8, 7, 17, 2, 11, 6, 9, 19, 24, 16, 16. All 235 halachot of Kiddush HaChodesh and all 11 of Yesodei HaTorah 3 are identical to the export, before and after stripping (the export has no tags). Every entry has `proofread: false` and the source key |
| Licences | The export marks the Wikisource version `CC-BY-SA` and Torat Emet 363 `CC-BY-NC`. No Torat Emet text is in the repository. No English translation is in the pull request |
| Citations | Every halacha number in spec 2.1, 3 to 6 and 12, plan 3.1, 6 and 11, the review list and `lookupPlaces`, read against the Hebrew |

## Blocker

### B1. The vectors give two answers to "is this double elongation the calendar's"

Spec 2.3 rule 4: an arc of kind `model` has `value: null` and is never labelled with a figure of the Rambam's. Spec 4.3: `moonFull.dblElong` is `calendar` when the status is `OK`, otherwise `model`. Spec 1.3 lists `dblElong` among the fields present only when the status is `OK`.

The vectors and the code say otherwise:

| Evening | Status | The calendar returns `dblElong`? | JSON `kind` | JSON `value` |
| --- | --- | --- | --- | --- |
| E-T1 (N 100), E-B16 (N 309,895) | elongation too large | Yes (1,179,082 and 263,944) | `calendar` | the calendar's integer |
| E-B15 (N 309,907) | Moon behind the Sun | No | `model` | **21,220**, with `field: "dblElong"` |

So on E-B15 the vectors carry an integer under the name of a calendar field that the calendar did not produce. It was made by the reference script (`2 × elong mod 360°`, line 227). That is the one thing the spec's governing rule forbids, and the test promised in section 14 ("no export returns a value whose name is a field of `VisibilityResult` unless it is the calendar's own integer") would fail on it. On E-T1 and E-B16 the vectors say `calendar` where the spec's table says `model`.

An R1 builder who follows the spec cannot match the JSON, and may not edit the JSON.

What a fix has to do: choose one rule and make the three places agree. The simplest: the arc is `calendar` exactly when `visibilityForN` returns `dblElong` (status `OK` or elongation too large), and otherwise `model` with `value: null` and `field: null`. Correct spec 1.3 and the table of 4.3 to say so, change the script, regenerate, and run `--check`. The spec should also say what the chip reads on an evening past the window, where the number is the calendar's and the Rambam gives no rule for it (15:2).

## Should fix

**S1. The misprint in the Moon's example is cited to the wrong halacha.** `content/sources/README.md`, R0-SOURCES-REPORT section 1 and review point 10 say 15:9 prints the course as ק"פ. In this transcription 15:9 reads "המסלול הנכון שהוא ק"ח", which is right. The ק"פ is at the end of 15:8 ("ויצא לך המסלול הנכון ק"פ מעלות וכ"א חלקים"). The 48°33′39″ is in 15:9, as stated. Also for the proofreader's list: frozen SPEC-RAMBAM section 7 says the last example of chapter 17 calls 10°27′ the first longitude; this transcription has 11°27′ at 17:22, so that misprint is not in the working text.

**S2. The plan still lets living and recent authors be "cited" in the app.** Section 2 defines cite as "named with a reference". Under that word section 2.1 lists the Kapach and Schwarz translations of the Moreh, 2.4 lists Mechon Mamre, Frankel and Kapach, and 2.3 has the Zacuto shelf page "cited to the studies above" (Chabás and Goldstein 2000, Cantera Burgos 1931). The owner's rule in 2.0 allows none of these on screen. Section 11 should say in one line that they are builders' references only.

**S3. ARCHITECTURE section 9 now misstates the licence of the Hebrew in the repository.** Its row reads "Rambam, Hebrew: a public-domain Hebrew edition, public domain, record the edition". The bytes in `content/sources/` are the Wikisource transcription under CC BY-SA, which asks for credit and share-alike, and section 9 says the attribution page is built from one manifest. The amendment should add that row and the manifest entry should follow in R2. A smaller point: the export's field reads `CC-BY-SA` with no version. "4.0" is Wikisource's own current terms, so the report's "confirmed by the export's `license` field" claims a little too much.

**S4. The amendment stops short of three places it affects.** Section 6.5 lists the values of `mode` and has no `rambam` (the plan gives the address as `?mode=rambam` with its own parameters). Section 13 lists the modes, the packages, `content/` and `docs/` without the new entries. The version note says "Nothing else in this file changes" and Appendix A says "it removes nothing", yet section 14 item 3 was replaced and is not in the note's list. None contradicts a frozen spec; they leave the file inconsistent with itself.

**S5. "Closed" overstates section 14 item 3.** The edition of record is named as "the Warsaw–Vilna print", but no scan was opened, the volume and year are not identified (the catalogue has Warsaw 1881; the Commons volume with Zemanim was not found), and the Wikisource note does not say which print its text follows. "Chosen; the working text is not yet compared with it" is what is true.

**S6. Plan citations that section 11 missed.** 3.1 "14:1–2": both spheres and both mean motions are in 14:1; 14:2 is the rows. C2 "9:3–4" for 91 days 7½ hours: that figure is in 9:2. A1 "1:1–3" for a month of 29 or 30 days: that is 1:3–4 (the sources report notes 1:4 is in no beat). No value depends on any of them.

## Remarks

- **Citations that hold.** 11:7 (the count starts at Taleh), 11:9 (order of the mazalot), 11:13–15, 11:17 (32°), 12:2 (the govah, "בכל שבעים שנה בקירוב מעלה אחת"), 13:1–4 with the table in 13:4, 13:9–10, 14:1, 14:5–6, 15:1–3 (the quoted words of 15:3 are exact), 15:4–6, 16:1 (circle, head, tail and backward motion, all in one halacha), 16:2–3, 16:9, 16:10, the table in 16:11, 17:1–4, 17:5–9, 17:10–11, 17:12 in two halves, 17:13–14, 17:15–21, 17:22, 17:24, 18:5–12 and 18:13–16, 19:6, and Yesodei HaTorah 3:1, 3:2, 3:4 and 3:5. Spec section 12 and plan section 11 correct the plan rightly. The three readings flagged for the Vilna scan are as described: 14:5 has ט"ו where Torat Emet has ל, 13:9 has כ"ח, and 17:15 reads "אז אפשר שיראה" in both versions.
- **R0-1 confirmed.** The Sun's table is 13:4 and the latitude table 16:11 in this division; the frozen spec and the comments in `packages/calendar` say 13:3 and 16:9. No value is affected and the frozen files were rightly left alone.
- **Sizes.** 2;04,45 with a greatest equation of 1°59′10″ is al-Battani's; 5;15, 10;19 and 49;41 are the Almagest's; Ptolemy's solar equation peaks at 2°23′; the Sun's apogee at one degree in 66 years is al-Battani's rate. I know these as the standard values and the fits bear them out, but I did not open a source either. R0-4 stays open as written.
- **Print dates and names.** Those I can vouch for from general knowledge: Venice 1565 for the Ralbach's responsa, Jerusalem 1866 (Yisrael Bak) for Sefer HaTechunah, Frankfurt am Main 1720 for Yeshuah BeYisrael, Berlin 1777 and 1846–48 for Yesod Olam, Basel 1546 for Tzurat HaAretz, London 1851 and Lyck 1874 for the two Sifrei HaIbbur, Jessnitz 1743, Amsterdam 1756, Prague 1784, Leiria 1496, HUCA 22 (1949), Yale Judaica 11 (1956). Not verified by me and rightly marked "to confirm" in the files: the Peirush's date of 1342, its first print at Constantinople 1509, the diagrams at Venice 1574, the Ralbach "with the Mishneh Torah, Venice 1574–76", and the shelf mark JTS MS 2602.
- **"26 of the 88 halachot differ" from Torat Emet** (sources report). I could not reproduce the count; with vowels and punctuation stripped I get 81. It depends on what is normalised and nothing rests on it.
- **The mermaid block.** Read, not rendered. The new node and its two edges use ids that exist (`web`, `cal`) and the same label syntax as the nodes above them.
- **The Calculator's lock.** The Rambam mode reads and writes no clock, so section 3.1 is untouched. Nothing in the amendment or the spec contradicts SPEC-RAMBAM or SPEC-SKY.
- **Adult tone, fresh English.** No exclamation mark and no praise in the new files. The English summaries of halachot are paraphrase written for these documents. No Touger text and no CC BY-NC text is present.
- **For the owner, with R0-5.** CLAUDE.md's reading list and its "never change an expected value" line do not yet name SPEC-RAMBAM-MODEL or `rambam-model-vectors.json`. Once B1 is fixed and R1 starts, the vectors file deserves the same protection in CLAUDE.md and in `tools/guard.js`.
- **A stale line.** R0-SOURCES-REPORT's header says "Nothing was committed".
- **The margin at 5°.** The added-degrees fit passes its 0.75° tolerance by 0.016°. The spec says so and says not to tighten it. Agreed.

## To reach GO

Fix B1 (script, spec 1.3 and 4.3, regenerated vectors, `--check` green). S1 to S6 are text edits and are welcome in the same pass. Then a finished green GitHub run on the new head. The owner's review of `docs/HALACHIC-REVIEW-R0.md` is separate and does not hold the GO.

---

## Re-audit, 16 December 2026

Auditor: Claude Fable 5.2. Head `0fd65ed` (the fixes; nine files, documents and data only). This re-audit changes no other file.

### Verdict: NO-GO, by one line. B1 is fixed for the arc and not for the number beside it.

The arc rule is now right in the script, the spec and the vectors, and S1 to S6 are all fixed correctly. What remains is the same defect as B1, on the same evening, one level up in the same object. I should have listed it the first time and did not.

### What I ran

| Check | Result |
| --- | --- |
| `python3 -I docs/reference/rambam_model_ref.py --check` | "ok: rambam-model-vectors.json matches" |
| The vectors against `visibilityForN` from the TypeScript, my own code | All eleven `calendar` blocks equal the calendar's result. 179 arcs, 156 of kind `calendar`: each carries the calendar's own integer under its field and turns by it to 1e-8°. All 23 arcs of kind `model` have `value: null` and `field: null` |
| `moonFull.dblElong`, the arc, evening by evening | `calendar` with the calendar's integer on the ten evenings where `visibilityForN` returns `dblElong` (eight with status OK; E-T1 1,179,082 and E-B16 263,944, elongation too large). `model`, `value: null`, `field: null` on E-B15 (Moon behind the Sun), where the calendar returns none. As the rule says |
| The vectors diff | Two lines, both in that one arc of E-B15. No other value moved |
| `pnpm lint` | clean |
| `pnpm -s guard` | 168 test files on main, 168 here; no test deleted or loosened; frozen paths unchanged |
| Frozen files, `6bbc590..0fd65ed` | nothing under `packages/`, `apps/`, `SPEC-RAMBAM.md`, `rambam_ref.py` or `rambam-vectors.json` |
| GitHub CI on `0fd65ed` | `guard`, `check` and Vercel green. `e2e` and `e2e-pictures` were still running when this was written, so the run is not confirmed finished |

### The earlier items

| Item | State |
| --- | --- |
| B1, the arc | Fixed. Script lines 227–231, spec 1.3 and the table of 4.3 agree with the vectors. The spec now says what the chip reads past the window (15:2) |
| S1 | Fixed in `content/sources/README.md`, R0-SOURCES-REPORT and review point 10: ק"פ at the end of 15:8, 48°33′39″ in 15:9. The note on 17:22 (11°27′) is added |
| S2 | Fixed. Plan section 11 reads "builders' reference only" for the recent works of 2.1, 2.3 and 2.4 |
| S3 | Fixed. ARCHITECTURE 9 has the row for the Wikisource transcription, CC BY-SA, version not claimed |
| S4 | Fixed. `rambam` in the `mode` row of 6.5, the new folders and files in 13, the version note lists 6.5, 9, 13 and the rewritten 14 item 3. Appendix A says ARCHITECTURE as applied is the text |
| S5 | Fixed. 14 item 3 reads "chosen, not yet closed" |
| S6 | Fixed. Plan section 11 gives 14:1, 9:2 and 1:3–4 |
| Stale line in the sources report | Fixed |

### Remaining

**R1 (blocks). `moonFull.dblElong`, the plain field, on E-B15.** The `moonFull` object of every evening has a field named `dblElong` beside its arcs (script line 212, `"dblElong": dbl`, where `dbl = 2 × elong mod 360°`). On ten evenings it equals the calendar's integer. On E-B15 it is 21,220, and the calendar returns no `dblElong` there. Spec 14 says the package's result objects have the JSON's fields "by the same names", and promises a test "that no export of this package returns a value whose name is a field of `VisibilityResult` unless it is the calendar's own integer". A builder who matches the JSON fails that test on E-B15, and may not edit the JSON once tests exist. It is what B1 said about the arc, and the fix to the arc left it in place.

What a fix has to do, either of:
- In the script, give the construction's input its own name on every evening (for example `doubleElongation`, in degrees or arcseconds; not `dblElongDeg`, which is also a calendar field), and emit `dblElong` in `moonFull` only when `visibilityForN` returns it, or not at all, since the `calendar` block already has it. Regenerate; `--check`. This is the cleaner one.
- Or keep the name and write `null` for it when the calendar returns none, in the script, the vectors and spec 14.

Either way the vectors change on E-B15, so it has to be done before R1's tests exist.

**R2 (text, with R1).** The comment in spec 4.3, "equals dblElong when status is OK", should read "whenever the calendar returns it", to match 1.3 and the table below it.

**R3.** A finished green GitHub run on the head that carries R1.

Unchanged from the first audit and not holding the verdict: R0-4 (sizes not yet read in a printed source), R0-5 (CLAUDE.md and `tools/guard.js` do not yet name SPEC-RAMBAM-MODEL or protect `rambam-model-vectors.json`; the owner's call), and the owner's review of `docs/HALACHIC-REVIEW-R0.md`.

---

## Second re-audit, 16 December 2026

Auditor: Claude Fable 5.2. Head `4ac57b7` (four files: the script, the spec, the vectors, STATUS.md). This re-audit changes no other file.

### Verdict: GO, on condition of a finished green GitHub run on `4ac57b7`.

R1 and R2 are fixed. R3 was not finished when this was written: `guard` and Vercel were green and `check` was still running, and no `e2e` run was listed yet. If that run ends green, the GO stands with no further audit. If any job fails, it is NO-GO until the head is green.

### What I ran

| Check | Result |
| --- | --- |
| `python3 -I docs/reference/rambam_model_ref.py --check` | "ok: rambam-model-vectors.json matches" |
| Every key named `dblElong` in the vectors, my own code walking the whole file | Ten, all at `evenings[i].calendar.dblElong`. None anywhere else. The text of the file has ten occurrences of `"dblElong":`, the same ten |
| Those ten against `visibilityForN` from the TypeScript | Each is identical to the calendar's result (eight with status OK; E-T1 1,179,082 and E-B16 263,944). E-B15: the calendar returns none, and the `calendar` block has none. All eleven `calendar` blocks equal the calendar's whole result |
| `moonFull.twiceElongArcsec` | Present on all eleven evenings. Equal to the calendar's `dblElong` on the ten where it exists; 21,220 on E-B15, under its own name |
| The arc `moonFull.dblElong` (an arc id, not a field) | Unchanged: `calendar` with the calendar's integer and `field: "dblElong"` on ten evenings; `model`, `value: null`, `field: null` on E-B15 |
| Every other `VisibilityResult` field name used as a key outside the `calendar` blocks | Three, none a defect. `meanNode` on each evening: identical to `meanPositions(N).meanNode` on all eleven, which is the calendar's own integer and what spec 1.3 says to use where the result omits it. `N` in `enlarged`: the calendar's day number. `fits.courseAdd`: the residuals of a fit, not a result object of section 14 |
| The diff `fa437e6..4ac57b7` | Script: one line, the key's name. Vectors: eleven lines, the key's name only; no number moved. Spec 4.3: the comment now reads "whenever the calendar returns it" and names `twiceElongArcsec`. STATUS.md: the report |
| `pnpm lint` | clean |
| `pnpm -s guard` | 168 test files on main, 168 here; no test deleted or loosened; frozen paths unchanged |
| Frozen files, `6bbc590..4ac57b7` | nothing under `packages/`, `apps/`, `SPEC-RAMBAM.md`, `rambam_ref.py`, `rambam-vectors.json` or `sky-vectors.json` |
| GitHub CI on `4ac57b7` | `guard` success, Vercel success, `check` in progress. Not confirmed finished |

### The remaining items

| Item | State |
| --- | --- |
| R1, the plain field on E-B15 | Fixed, by the cleaner of the two ways: the construction's input has its own name on every evening, and `dblElong` appears only in the calendar's own block. A builder who matches the JSON now passes the test promised in spec 14 |
| R2, the comment in spec 4.3 | Fixed. It agrees with 1.3 and the table below it |
| R3, a finished green run | Open. The one condition on this verdict |

### Notes, not holding the verdict

- Spec 14 gives `rhoFull(dblElongDeg: number)` and `courseAddGeo(dblElongDeg: number)`. `dblElongDeg` is a calendar field name used here as a parameter, not as a returned value, so the promised test does not reach it. R1's builder may prefer another parameter name for the same reason the field was renamed.
- Unchanged from the earlier audits: R0-4 (sizes not yet read in a printed source), R0-5 (CLAUDE.md and `tools/guard.js` do not yet name SPEC-RAMBAM-MODEL or protect `rambam-model-vectors.json`; the owner's call, and due before R1's tests exist), and the owner's review of `docs/HALACHIC-REVIEW-R0.md`.
