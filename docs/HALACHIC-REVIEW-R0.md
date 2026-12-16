# Halachic and textual review — phase R0 (Rambam section)

For the owner. Phase R0 adds no text to the app, so there is no Hebrew string list. These are the points of reading and of halacha that the later phases build on. Please mark each one approved, or write what should change.

## 1. What the Rambam himself says (RAMBAM-SECTION-PLAN 3.1)

Read from the Hebrew Wikisource text (`content/sources/rambam/`), still to be proofread against the Vilna scan.

| # | Place | Reading the section builds on |
|---|---|---|
| 1 | Yesodei HaTorah 3:1–5 | Nine spheres; each of the eight that carry stars is divided into many, "like onion skins"; small spheres that do not surround the Earth are fixed in the great ones; 18 surround it and 8 do not |
| 2 | KH 11:13–15 | Each of the seven moves evenly in its own sphere; that sphere surrounds the world but the Earth is not at its centre; so measured in the sphere of the mazalot the motion is uneven; the even motion is the mean, the motion in the mazalot the true place |
| 3 | KH 12:2 | A point in the Sun's sphere where it is farthest from the Earth, the govah, which moves about one degree in seventy years |
| 4 | KH 14:1 | The Moon goes round a small sphere that does not surround the world (its mean motion: emtza hamaslul); the small sphere goes round a great sphere that does (emtza hayare'ach) |
| 5 | KH 16:1 | The Moon's circle is inclined to the Sun's; they meet at two opposite points, the head and the tail; the head moves evenly backward through the mazalot |
| 6 | KH 17:24 | The reasons belong to the science of the Greek sages; the books of the sages of Israel of the sons of Yissachar did not reach us; what is proven clearly is relied on whoever wrote it |

## 2. Readings in the transcription to check against the Vilna print

| # | Place | What the transcription has | Why it matters |
|---|---|---|---|
| 7 | 14:5 | 15 parts for the Sun from the start of Te'omim to the start of Aryeh | The calendar (and the other Sefaria text) has 30. A slip in the Wikisource text; the section will show the print's own word. |
| 8 | 13:9 | The mean Sun's sign ק״ה ל״ז כ״ח | 12:2 and the other text have כ״ה |
| 9 | 17:15 | "תשע מעלות או פחות אז אפשר שיראה" | The rule needs "cannot be seen" here (compare 17:3) |
| 10 | 15:6, 17:5, 17:8, 15:8–9 | The printed values that SPEC-RAMBAM section 7 corrects | Shown as the printed word beside the corrected number |

## 3. Choices in the geometry (SPEC-RAMBAM-MODEL 13)

| # | Point | Recommendation |
|---|---|---|
| 11 | The default Moon drawing uses one fixed distance of the small sphere, fitted here (58;36 parts) with no source. Its chip says "fitted". | Accept for now; decide again after seeing R3 |
| 12 | Ptolemy's full construction (the moving centre and the far-side point) is the commentaries' layer, off by default, and the only Moon drawn outside the Rambam's window | Accept |
| 13 | Enlargement factors 6, 2 and 3 (Sun's offset, small sphere, tilt) | Decide after seeing R2 |

## 4. A note on the frozen spec (no change made)

SPEC-RAMBAM section 4.4 and comments in `packages/calendar` cite the Sun's table as 13:3 and the latitude table as 16:9; in the text they are 13:4 and 16:11. No value is affected. The files are frozen and were not touched.
