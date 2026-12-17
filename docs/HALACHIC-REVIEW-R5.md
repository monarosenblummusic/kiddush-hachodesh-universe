# Halachic and textual review, phase R5 (the Rambam section, Units B and C: the fixed calendar and the tekufot)

For the owner. Please mark each point approved, or write what should change. The Hebrew is the Wikisource transcription in `content/sources/`, shown in the app with the mark "not yet proofread". The English is written fresh for this app (not Touger, not any CC BY-NC text), in `apps/web/src/modes/rambam/locales/renderings.cal.en.json` (48 renderings, 6:1 to 10:7), shown only in the English interface. `packages/calendar`, `docs/SPEC-RAMBAM.md` and `docs/reference/rambam-vectors.json` are unchanged; every figure in the two units comes from them through the check runner.

## 1. Which beat cites which halacha

| Beat | Title | Halachot | Vectors held as checks | Approved / change |
|---|---|---|---|---|
| b1 | The hour, its parts, and the month | 6:1–3 | I1 | |
| b2 | The years of the Moon and their remainders | 6:4–5 | I1, I2, I3, I5 | |
| b3 | From one molad to the next | 6:6–7 | I9 (1-17-107 + a month = 3-5-900) | |
| b4 | BaHaRaD, the first molad | 6:8–9 | A1, A2 | |
| b5 | The cycle of nineteen years | 6:10–13 | I4, I6 | |
| b6 | The molad of any year and month | 6:14–15 | M1–M5 | |
| b7 | The four gates of Rosh Hashanah (predict: year 3) | 7:1–8 | A2, A3, A7, A9, A11; near misses A4, A5 | |
| b8 | Full, short and in order | 8:1–10 | A1 (length) | |
| c1 | Shmuel's year of the Sun | 9:1–2 | I5, I6 | |
| c2 | The tekufot and the first tekufah of Nisan | 9:3–4 | S1, M5 | |
| c3 | The tekufah of Nisan in a given year (predict: 4930) | 9:5–8 | S2–S6 | |
| c4 | Rav Ada's year | 10:1–2 | I7, I8 | |
| c5 | Rav Ada's tekufah of Nisan | 10:3–5 | R1, R2 | |
| c6 | Which tekufah is nearer the truth | 10:6–7 | | |

M1–M4 are years of this century; they are checks only, and the words keep to the first year and to his own year 4930 (plan 5.4).

## 2. Points of reading

| # | Place | Point | Approved / change |
|---|---|---|---|
| 1 | 9:5 | The transcription prints the tekufah of Tevet 4930 "בד' שעות ומחצה מליל ז'" (the night of the seventh day). The arithmetic of the same halacha gives the night of the sixth: Tishrei at 9 hours of the day of Thursday (5-21-0) plus 7½ hours is 4½ hours into the night that begins Friday (6-4-540, vector S5), and the next Nisan at "the start of the day of Friday" (6-12-0, S6) agrees only with ליל ו'. The beat's guess reveal says so; the quote held by the test is the transcription's own text; the check holds S5's weekday 6. To check against a printed edition. | |
| 2 | 10:2 | The sign is printed "צ"א ת"ק י"ט ל"א", with no ז' for the seven hours, though the halacha itself says "צ"א יום וז' שעות ותקי"ט חלקים ול"א רגע". The beat quotes the full words only. Perhaps "צ"א ז' תקי"ט ל"א" was intended. | |
| 3 | 6:7 | "באחד בשבת בחמש שעות ביום" is read as 17 hours from the evening (the hours of the day follow the twelve of the night), so the sign אהק"ז is 1-17-107 in the calendar's count and the result ג"ה תת"ק is 3-5-900, the night of Tuesday (vector I9). | |
| 4 | 9:6–8 | His rule for the day of the month: eleven days a year, add seven "in these times", cast out thirties, count from Rosh Chodesh Nisan, "or Adar II in a leap year", then add days to reach the weekday of the tekufah. 9:8 says one, two or three days are added, and four would be "a great wonder". Read as "count from Adar II in every leap year", the rule needs four days in years 6, 14 and 17 of the cycle. In those years casting out thirties has already removed the year's added month (remainders 2, 0 and 3), so counting from Adar II goes a month too early. The app now reads "count from Adar II" as applying only where the tekufah falls in Adar II: years 3, 8, 11 and 19 of the cycle (remainders 29, 24, 27 and 25), and from Nisan in every other year. Stated as a rule: count from Adar II when the thirties cast out are no more than the leap years before this one in the cycle. Over 4800–5100 every year then lands on the calendar's day, with 0, 1, 2 or 3 days added and never four, as 9:8 says; 4930 gives 8 Nisan (9:7). A unit test holds this sweep (R5 audit S1). For the owner: is this reading of "Adar II in a leap year" acceptable? The beat still states only his example. | |
| 5 | 10:3 | "So it is always, in every first year of every cycle": checked for the cycles that begin in 1901 and 4922 (the cycle of 4930); the leftover is 9 hours 642 parts each time, as Rav Ada's cycle has no excess (I7). | |
| 6 | 10:7 | "About two days before" both tekufot by the true Sun: the ring marks exactly two days before the earlier of the two, and the card and the tag say it is his approximate figure. **The ring marks it only in the years 4884–4978** (cycles 258–262, about his example year 4930), the app's reading of "בזמנים אלו", his own time; in other years it marks nothing and says so. The owner rules on the range (R5 re-check N4). | |
| 7 | 9:7 | "שנת תתק"ל" (930, the thousands dropped) is 4930, the ninth year of cycle 260, as the halacha says. | |

## 3. The tags

Everything drawn in Units B and C is placed at exactly the calendar's figure (a molad at its weekday, hour and part; a tekufah at its moment in Shmuel's year), so both units carry only "The Rambam's calculation". No Model and no Illustration tag appears.
