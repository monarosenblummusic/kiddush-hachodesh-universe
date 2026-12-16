# R0 — Source texts: report

16 December 2026 · Phase R0 of docs/RAMBAM-SECTION-PLAN.md (sections 2, 7, 10).
Data in `content/sources/` (see its README). No app code, no package and no frozen
file was touched. Committed with the R0 pull request (16).

## 1. What was fetched

| Text | Got | Where from | Licence | File |
|---|---|---|---|---|
| Hilchot Kiddush HaChodesh 1–19, Hebrew, 235 halachot | Yes, whole | Hebrew Wikisource, via Sefaria's export on storage.googleapis.com (version "Wikisource Mishneh Torah", marked CC-BY-SA, `versionSource` he.wikisource.org) | CC BY-SA 4.0; the Rambam's words are public domain | `content/sources/rambam/kiddush-hachodesh.he.json` |
| Hilchot Yesodei HaTorah 3 (3:1–11), Hebrew | Yes | Same export, Sefer Madda | Same | `content/sources/rambam/yesodei-hatorah-3.he.json` |
| The Peirush, the Ralbach, Sefer HaTechunah, Yesod Olam, Yeshuah BeYisrael | Catalogue only, no text | See section 3 | Public domain (all pre-1926 prints) | `content/sources/commentaries.json` |

Every halacha has `proofread: false`, a source key, and the attribution line. HTML
stripping found no tags. Halacha counts per chapter, 1 to 19:
8, 10, 19, 17, 13, 15, 8, 10, 8, 7, 17, 2, 11, 6, 9, 19, 24, 16, 16. These match
Sefaria's Torat Emet version, so the numbering agrees with SPEC-RAMBAM's.

**Wikisource edition note** (read from its project page "ויקיטקסט:רמב"ם"): the
chapter text was taken "according to the old editions", whose text it calls
"very defective"; it is the "דפוס" (print) layer. No "מוגה" (corrected) text
exists for Kiddush HaChodesh. The halacha division is "the division accepted in the
prints". Which print is not named. So the transcription must be checked against the
Warsaw–Vilna scan before any passage is shown as that edition.

**Torat Emet 363** is marked CC-BY-NC in the export (`/tmp/src_dl/kh_te.json`). It
was not copied. It was used only to compare: 26 of the 88 halachot in chapters
11–17 differ, mostly in spelling (רחב/רוחב), with a few typing slips in the
Wikisource text (16:9 "מעט עמט").

**Readings to check against the scan** (no change was made):
- The SPEC-RAMBAM section 7 values appear in the printed form: 15:6 has 4°20′ (120°),
  3°48′ (150°), 1°59′ (170°); 17:5 has 43′ for Cancer with no bracketed correction;
  17:8 has 24′ for Aquarius; 15:8 ends with ק"פ for the course, and 15:9 has 48°33′39″ (15:9 itself reads ק"ח, rightly). The misprint SPEC-RAMBAM 7 notes in the last example of chapter 17 (10°27′ as the first longitude) is not in this transcription, which has 11°27′ at 17:22.
- 17:15 reads "תשע מעלות או פחות אז אפשר שיראה" in both Wikisource and Torat Emet.
  The rule needs "cannot be seen" here (compare 17:3). Check the Vilna page. If the
  print reads the same way, show the printed words and the reading side by side, as
  plan 2.4 already does for numbers.

## 2. Why no commentary passage was transcribed

The aim was 5–15 short passages. None was transcribed, because no machine-readable
copy of any of these works could be reached, and the owner's rule forbids writing
Hebrew from memory or guessing from images.

- **hebrewbooks.org and download.hebrewbooks.org** answer every request from this
  session with a Cloudflare challenge page ("Just a moment…", HTTP 403), including
  the PDF handler. `www.hebrewbooks.org` is refused by the session proxy. WebFetch
  cannot resolve hebrewbooks.org. So no scan was opened, no page number was read and
  no text layer was tested. The HebrewBooks ids below come from search-engine results
  of HebrewBooks' own catalogue pages.
- **he.wikisource.org** (fetched, with pauses for its rate limit): the per-halacha
  pages list only Kessef Mishneh, Maggid Mishneh, Mishneh LaMelech and Lechem Mishneh;
  the site says only the Kessef Mishneh is complete. It has the Ralbach's responsa
  1–147 (147 = Kuntres HaSemichah) but not his Kiddush HaChodesh commentary. Full-text
  searches for Sefer HaTechunah, Yesod Olam and Yeshuah BeYisrael found nothing.
- **sefaria.org** (fetched): the related-texts API for KH 14:1 shows only Steinsaltz;
  the name API has no title for any of these works; "Ralbach" is an author page with
  no text.
- **github.com/Sivan22/otzaria-library** (GitHub code search): about 30 commentaries
  on KH, none of these works. Not used as a source (its own licences vary).
- **Not reachable:** hamichlol.org.il, he.wikipedia.org, nli.org.il, ochjs.ac.uk,
  commons.wikimedia.org were not tried further once the proxy rejected outside hosts.

**To unblock:** either the owner (or a person with a browser) downloads the PDFs by
id below into a local folder, or the session is allowed to reach HebrewBooks through
its challenge, or `upload.wikimedia.org` is allowed for the Warsaw–Vilna scans on
Commons. Then: test the text layer (`pdftotext`), and where it is images, transcribe
by hand at the places in section 4.

## 3. The works: status

| Work | Online? | Where (HebrewBooks id) | Print and year | Text layer | Passages |
|---|---|---|---|---|---|
| Peirush (attributed to R. Ovadiah) | Scan only, not opened | 14278 (Mishneh Torah, Zemanim, Warsaw 1881, 460 pp.); Commons holds Warsaw–Vilna PDFs | Completed 25 Adar 5102 (1342) and first printed Constantinople 1509 without diagrams, both from search summaries of Hamichlol / Hebrew Wikipedia; diagrams Venice 1574 not confirmed | Unknown | 0 |
| Ralbach on KH | Scan only, not opened | 42573 (Responsa, Venice 1565, 651 pp.; catalogue says it includes the KH commentary and Kuntres HaSemichah) | Venice 1565 (confirmed: Wikisource reproduces the first-print title page, "דפוס ראשון ויניציאה שנת חמשת אלפים ושלש מאות ועשרים וחמשה"); separately Venice 1574–76 (English Wikipedia) | Unknown | 0 |
| Sefer HaTechunah (R. Chaim Vital) | Scan only, not opened | 22193 (Jerusalem 1866, 137 pp.); 46686 (Jerusalem 1866, 108 pp.); 35912 ("HaTechunah", 110 pp., edition unknown) | Jerusalem 1866 (5626), press of R. Yisrael Bak, first edition with diagrams (four independent records agree). Only the first part was printed then | Unknown | 0 |
| Yesod Olam | Scan only, not opened | 23867 (Berlin 1777, 202 pp.); 32673 (part 1, Berlin 1848, 192 pp.); 32674 (part 2, catalogued 1846, 150 pp.) | Berlin 1777 (ed. Jacob Shklover); Berlin 1846–48 (Goldberg and Rosenkranz, preface by D. Cassel) | Unknown | 0 |
| Yeshuah BeYisrael | Scan only, not opened | 7490 (1720, 127 pp.) | Frankfurt am Main 1720, printed by Johann Kellner, with diagrams (Encyclopaedia Judaica, two auction catalogues, HebrewBooks); Google Books says 1719 | Unknown | 0 |

Not checked in R0: Tzurat HaAretz, the Sefer HaIbbur works, Nechmad VeNa'im, the
other shelf works, and Zacuto (section 2.3 of the plan stands as written).

## 4. Where to transcribe, once the scans are open

Page numbers could not be read. The Peirush and Yeshuah BeYisrael comment halacha by
halacha, so the places are given as the Rambam's halachot (numbering of
`content/sources/rambam`); `commentaries.json` → `lookupPlaces` holds the same list.

| Topic | Halachot |
|---|---|
| Sun's eccentric; mean and true | 11:13–15 |
| Sun's apogee | 12:2 |
| Sun's equation | 13:1–4 |
| Moon's small sphere and great sphere | 14:1 |
| Adjustment to the time of sighting | 14:5–6 |
| Double elongation; the degrees added to the course | 15:1–3 |
| Moon's equation | 15:4–6 |
| Inclined circle, head and tail, latitude | 16:1–2, 16:6, 16:8–11 |
| Parallax in longitude and latitude | 17:5–8 |
| The Moon's circuit (מעגל הירח), third longitude | 17:10–11 |
| Fourth longitude; the share of the place's latitude; arc of vision | 17:12 |
| Limits of vision | 17:15–21 |
| Whose science this is | 17:23–24 |

For the Ralbach and Sefer HaTechunah the order of their own chapters is not yet known;
the first task with each scan is a table of contents against this list.

## 5. Corrections and additions for RAMBAM-SECTION-PLAN (not made; for the plan's author)

Section 2:
1. **2.4, Torat Emet 363**: it is marked **CC-BY-NC**, not public domain. It cannot
   be copied. It may serve as a reading to compare against, never as text.
2. **2.4, Wikisource**: its edition note is found (section 1 above): old prints,
   unnamed, not proofread, print halacha division. Licence CC BY-SA 4.0 confirmed by
   the export's `license` field.
3. **2.4, edition of record**: "with the Peirush and the Ralbach on the page" is not
   verified for the Ralbach. The Ralbach's commentary is certainly in the Venice 1565
   responsa volume (HebrewBooks 42573). Name that as its source unless the
   Warsaw–Vilna page is seen to carry it.
4. **2.2, Peirush**: the 1342 date and the Constantinople 1509 first print still rest
   on search summaries only; keep "to confirm". Add: the 1720 title of Yeshuah
   BeYisrael already names "Rabbeinu Ovadiah" as its author, an early witness for the
   attribution.
5. **2.2, Ralbach**: Venice 1565 confirmed. Dates: Wikisource gives 1480–1541,
   Sefaria c. 1485–c. 1545; write "c. 1480–c. 1545". Chapters covered: still unknown.
6. **2.2, Sefer HaTechunah**: Jerusalem 1866 is confirmed; drop "to confirm". Add the
   printer (Yisrael Bak) and that only its first part was printed in 1866.
7. **2.2, Yeshuah BeYisrael**: Frankfurt am Main 1720 (Kellner) is confirmed by
   several sources. Add that it comments on both the Peirush and the Ralbach, which
   makes it a natural third voice for a later phase.

Section 6 (halacha ranges, checked against this numbering):
8. F2 "17:5–6" → **17:5–9** (longitude parallax 17:5, reason 17:6, latitude parallax
   17:7–8, second latitude 17:9).
9. F3 "17:7–9" → **17:10–11** (the Moon's circuit 17:10, third longitude 17:11).
10. F4 "17:10–11" → **17:12, first part** (fourth longitude).
11. F5 "17:12–14" → **17:12, second part** (two-thirds of the first latitude, the arc
    of vision); **17:13–14** are the worked example up to the arc of 11°11′.
12. G2 "18:5–14" → **18:5–12** (the court from month to month); 18:13–16 are a
    separate topic (if seen in the Land of Israel, where else it is seen). Add a beat
    or extend G1/G2.
13. 13:11 (the true tekufah from the true Sun) and 1:4 (full and lacking months) are
    in no beat.
All other ranges in Units A–F match.

Section 10:
14. The wording and numbering of 11:13–15, 12:2, 14:1, 16:1 and 17:24 are now read
    from the transcription (still to proofread against the print).
15. Add a risk: **HebrewBooks is not reachable from the build sessions** (Cloudflare
    challenge). The commentary work depends on a person fetching the scans.
16. Add the 17:15 reading (section 1) to the list for the reviewer.

## 6. Sources used in R0

- Sefaria export, KH and YHT Wikisource versions (URLs in content/sources/README.md), fetched 16 Dec 2026.
- he.wikisource.org: "רמב"ם הלכות קידוש החודש יד א"; "ויקיטקסט:רמב"ם"; "שו"ת מהרלב"ח"; "מחבר:לוי בן חביב"; full-text searches. Fetched.
- sefaria.org API: `/api/related/Mishneh_Torah,_Sanctification_of_the_New_Month.14.1`, `/api/name/…`, `/api/v2/topics/levi-ibn-habib`. Fetched.
- en.wikipedia.org: Levi ibn Habib; Isaac Israeli ben Joseph. Fetched.
- Search-engine results only (pages not opened): HebrewBooks catalogue pages 14278, 42573, 22193, 46686, 35912, 23867, 32673, 32674, 7490; NLI record of Yeshuah BeYisrael (NNL_ALEPH990018075530205171); encyclopedia.com entries on Hayyim Vital and Jonathan ben Joseph of Ruzhany; Hamichlol and Hebrew Wikipedia on R. Ovadiah ben David; Kedem, Genazym and Winners auction pages; Wikimedia Commons Warsaw–Vilna file page.
