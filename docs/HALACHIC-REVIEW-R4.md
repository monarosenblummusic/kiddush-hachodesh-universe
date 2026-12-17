# Halachic and textual review, phase R4 (the Rambam section, Unit F: will the Moon be seen)

For the owner. Please mark each point approved, or write what should change. The Hebrew is the Wikisource transcription in `content/sources/`, shown in the app with the mark "not yet proofread". The English is written fresh for this app (not Touger, not any CC BY-NC text), in `apps/web/src/modes/rambam/locales/renderings.vis.en.json`, and is shown only in the English interface. `packages/calendar` and `docs/SPEC-RAMBAM.md` are unchanged; every figure in the unit comes from them through the check runner.

## 1. Which beat cites which halacha

The unit opens on day 29, the Rambam's own example (the night that begins Friday, 2 Iyar 4938). Every halacha of chapter 17 is shown once, in order.

| Beat | Title | Halachot | Approved / change |
|---|---|---|---|
| f1 | The first longitude, the first latitude and the quick rules | 17:1–4 | |
| f2 | The change of sight | 17:5–9 | |
| f3 | The Moon's circuit and the third longitude | 17:10–11 | |
| f4 | The fourth longitude and the share of the land's latitude | 17:12 | |
| f5 | His example: 2 Iyar 4938 | 17:13–14 (the worked example) | |
| f6 | The limits of sighting | 17:15–21 (the predict-first beat) | |
| f7 | His example completed | 17:22 | |
| f8 | Whose science this is | 17:23–24 (text only) | |

The worked example, from the calendar (SPEC-RAMBAM 8.7, vector B1): first longitude 11°27′, first latitude 3°53′ south; change of sight in Shor 1°00′ and 0°10′, so second longitude 10°27′ and second latitude 4°03′ south; circuit a quarter, 1°01′, added, third longitude 11°28′; a fifth added, 2°18′, fourth longitude 13°46′; two thirds of the first latitude, 2°35′, subtracted; arc of vision 11°11′. The limits decide: seen. The Rambam's own figures in 17:13, 17:14 and 17:22 are held against his Hebrew by each beat's quotes.

## 2. Points of reading

| # | Place | Point | Approved / change |
|---|---|---|---|
| 1 | 17:5 | The transcription prints 43 minutes (מ"ג) for the longitude's change of sight in Sartan, the same as Aryeh. SPEC-RAMBAM section 7 uses 52, which keeps the table smooth (Te'omim 58, Sartan 52, Aryeh 43). Beat f2 shows both: "it prints 0°43′ … the corrected reading is 0°52′". The rendering keeps 43 with a bracket. To check against a printed edition, as was done for 14:5. | |
| 2 | 17:8 | The transcription prints 24 minutes (כ"ד) for the latitude's change of sight in Deli. SPEC-RAMBAM section 7 uses 27. Beat f2 shows both, as in point 1. To check against a printed edition. | |
| 3 | 17:15 | The transcription reads "אז אפשר שיראה" ("it is possible that it will be seen") for an arc of nine degrees or less. The rest of the chapter (an arc above nine degrees is compared with the limits, 17:16–21) requires that it cannot be seen, and SPEC-RAMBAM counts it as not seen. Beat f6 says this, and the rendering keeps the transcription's words with a bracket. The quote held by the test is the transcription's own text. | |
| 4 | 17:3 | "מ"ט מעלות ועד ט"ו" is read as "from nine degrees to fifteen" (מ־ט׳), not as the number 49. The rendering says "from nine degrees to 15". | |
| 5 | 17:12 | Decision D6 of SPEC-RAMBAM: the halacha names the mazal "of the third longitude", but the third longitude is a distance, not a place; the share is chosen by the Moon's mazal, as the worked example does (Shor, a fifth). Beat f4 says so in so many words. | |
| 6 | 17:11 | Decision D5 of SPEC-RAMBAM: the circuit's direction follows the sign of the second latitude. In the example the latitude is south and the Moon in the half from Gedi to Te'omim, so the circuit is added (17:11). | |
| 7 | 17:22 | The Rambam writes "between ten and fourteen" (בין עשר עד ארבע עשרה) and "the first longitude more than ten". Beat f7 follows his words. By the limits as he lists them, an arc above 11° needs a first longitude of 11° or more (the third limit, 17:19); 11°27′ meets it. The predict-first reveal names the third limit. | |
| 8 | 17:23–24 | Rendered in full. 17:24 speaks of the sages of Greece and of the books of the tribe of Issachar; the beat restates it and names no person. | |
| 9 | Diagram 4 | The western horizon is a sketch (honesty tag "illustration"): the slope of the Sun's road and the Sun's depth are the app's choice, not the Rambam's. The figures on it and the limits chart are his, from the calendar (tag "rambam"). | |
| 10 | 17:2 | Added after the R4 audit (owner flag 2). The transcription reads "תדע מקום הירח כמה הוא"; the rendering says "the Moon's latitude" with no bracket. The sense requires latitude. To check "מקום" against a printed edition; if it stands, a bracket as in 17:5 would keep the practice. | |
| 11 | 17:15 | Added after the R4 audit (owner flag 2). "אז אפשר שיראה" (point 3) is to be checked against a printed edition, with 17:5 and 17:8. | |
| 12 | 17:22 | Added after the R4 audit (owner flag 2). "בין עשר עד ארבע עשרה" and "יתר על עשרה" are to be checked against a printed edition. Beat f7 now quotes them as the transcription's words and names the limit that applies: an arc above 11° and not above 12° needs a first longitude of 11° or more (17:19); 11°27′ meets it. | |
| 13 | 17:12 | Added after the R4 audit. Beat f4 now lists all six pairs, with Te'omim or Gedi (a sixth, added). | |
| 14 | 17:5–6 | Changed after the R4 audit (S3). Beat f2 and the card for the change of sight no longer say that the Moon is seen lower than its true place: that is the commentators' explanation, not the Rambam's words. They say only what 17:6 says: the true place is not where it is seen, with a difference in longitude and in latitude. | |

## 3. Renderings

24 new renderings, one per halacha of chapter 17. Please read them for meaning; the English avoids the Touger wording. Figures are as the transcription has them, with a bracket where the calculation uses another reading (points 1–3).
