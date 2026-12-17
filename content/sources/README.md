# content/sources — source texts for the Rambam section

Plain data. Nothing here imports three, React or the DOM. Phase R0 of
docs/RAMBAM-SECTION-PLAN.md. The full R0 findings are in docs/R0-SOURCES-REPORT.md.

## Files

| File | What | Entries |
|---|---|---|
| `rambam/kiddush-hachodesh.he.json` | Mishneh Torah, Hilchot Kiddush HaChodesh, chapters 1–19, Hebrew | 235 halachot, ids `kh.<chapter>.<halacha>` |
| `rambam/yesodei-hatorah-3.he.json` | Mishneh Torah, Hilchot Yesodei HaTorah, chapter 3 (the spheres), Hebrew. The section uses 3:1–5. | 11 halachot, ids `yht.3.<halacha>` |
| `commentaries.json` | Catalogue of the Peirush, the Ralbach, Sefer HaTechunah, Yesod Olam and Yeshuah BeYisrael: printings, scans, what was searched, where to look. No passages yet. | 5 works |

Each halacha has `id`, `chapter`, `halacha`, `text`, `source` (a key into the file's
`sources` object, which holds the edition, URLs, licence and attribution line) and
`proofread: false`.

## Edition and licence

- **Edition of record:** the Warsaw–Vilna printed Mishneh Torah. Every halacha here is
  still `proofread: false` until it is checked against a scan of that print.
- **Working transcription:** Hebrew Wikisource (he.wikisource.org), the "דפוס" (print)
  text of each chapter. Wikisource's Rambam project page says this text was taken from
  the old printed editions and is not yet proofread against manuscripts. No "מוגה"
  (corrected) text exists there for Kiddush HaChodesh. The halacha division is the
  one of the common prints.
- **Taken from:** Sefaria's public export of that Wikisource text (version title
  "Wikisource Mishneh Torah", `license: CC-BY-SA`, `versionSource` pointing to
  he.wikisource.org):
  - KH: https://storage.googleapis.com/sefaria-export/json/Halakhah/Mishneh%20Torah/Sefer%20Zemanim/Mishneh%20Torah,%20Sanctification%20of%20the%20New%20Month/Hebrew/Wikisource%20Mishneh%20Torah.json
    (sha256 `17bb1974…b74d`)
  - YHT: https://storage.googleapis.com/sefaria-export/json/Halakhah/Mishneh%20Torah/Sefer%20Madda/Mishneh%20Torah,%20Foundations%20of%20the%20Torah/Hebrew/Wikisource%20Mishneh%20Torah.json
    (sha256 `1b33baaf…79e5`)
- **Fetched:** 16 December 2026.
- **Licence:** CC BY-SA 4.0 (Wikisource). The Rambam's words are in the public domain;
  the attribution and share-alike apply to the transcription. Attribution line, shown
  wherever the text is shown: *Text: Hebrew Wikisource (he.wikisource.org), Mishneh
  Torah, CC BY-SA 4.0, via the Sefaria export.*
- **Not used:** Sefaria's "Torat Emet 363" version is marked CC-BY-NC. It is not
  copied here. Mechon Mamre, Frankel and Kapach are cite-only (plan 2.4).

## Processing

HTML tags stripped (none were present), entities decoded, runs of white space
collapsed. Nothing else was changed: no spelling, punctuation or numbers, except the
one number at 14:5 checked against print (below).

## Known points for the proofreader

- The text carries the **printed** values that SPEC-RAMBAM section 7 corrects:
  15:6 gives 4°20′ at 120°, 3°48′ at 150° and 1°59′ at 170°; 17:5 gives 43′ for Cancer
  (no bracketed correction in this transcription); 17:8 gives 24′ for Aquarius. The
  worked example has the course as ק"פ (180) at the end of 15:8 and the result 48°33′39″ in 15:9. The app
  shows the printed word and the corrected number side by side (plan 2.4).
- 17:15 reads "תשע מעלות או פחות אז אפשר שיראה". Check this word against the scan;
  the sense of the rule requires that the Moon cannot be seen at 9° or less.
- 14:5, Te'omim to Aryeh: the transcription had ט"ו (15). The owner checked a printed
  edition on 17 December 2026: it reads ל' (30). The text here now carries ל'; this is
  the one number changed from the export.
- Typing slips exist, e.g. 16:9 "מעט עמט". Fix only against the scan.
