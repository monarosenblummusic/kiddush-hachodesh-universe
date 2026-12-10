# Halachic review of Phase 4 (Lessons 4–10)

For the owner's halachic reviewer. The points are STORYBOARDS section 5 (points 1 and 3–8) and section 7.6 (points 9 and 10), each with the words the app now says, in English and Hebrew. Below them: findings from the build, and every source the lessons cite, to be checked against the text. **The owner approved this review, as written, on 10 December 2026 at 03:26 UTC.** The app decides nothing (Lesson 10, beat 5); every number in these lessons is computed and checked by CI (`docs/STATUS.md`, Phase 4).

## The points

**1. The molad in Jerusalem mean time (Lesson 10, beat 3; also Lesson 2, beat 6).** The spread between the molad and the true new Moon assumes the molad is reckoned in Jerusalem mean time (ARCHITECTURE 3). With it: −0.69 hours on average for 4938–4947 (the Rambam's day), −2.08 hours for 5780–5789.

> **10-long-view `molad.say`**
>
> The silver and gold Moons of Lesson 2. The molad's month is under half a second longer than the sky's. In the Rambam's day the true new Moon came on average about ¾ of an hour before the molad. Today it is about 2 hours.
>
> הירחים של כסף ושל זהב משיעור 2. חודש המולד ארוך מחודש השמים בפחות מחצי שנייה. בימי הרמב״ם הירח החדש האמיתי הקדים את המולד בממוצע בערך בשלושה רבעי שעה. היום בערך בשעתיים.

**3. Lesson 4: the court's use of the calculation (Rambam chapter 2), Pair C, and the beacon sites.** Pair C says it saw the Moon on the evening of 9 December 2026 (30 Kislev 5787); the calculation gives a first longitude of 6°51′ and "not seen". The beacon hills are drawn at approximate places (Illustration); their identifications are debated.

> **04-witnesses `judge.say`**
>
> Pair A's Moon matches the panel. Pair B drew the horns pointing toward the Sun. Pair C came in another month, on the evening of 9 December 2026, when the Moon stood 7° from the Sun along its road. Whom does the court accept?
>
> הירח של זוג א׳ תואם את הלוח. זוג ב׳ צייר את הקרניים פונות אל השמש. זוג ג׳ בא בחודש אחר, בערב 9 בדצמבר 2026, כשהירח עמד 7° מהשמש לאורך דרכה. את מי מקבל בית הדין?

> **04-witnesses `beacons.say`**
>
> Now the news must travel. On the Mount of Olives a torch is waved, and the next hilltop answers: Sartava, Grofina, Chavran, Beit Baltin. Torch answered torch, until the whole diaspora looked like a field of fire.
>
> עכשיו הבשורה צריכה לצאת לדרך. בהר המשחה מניפים משואה, וההר הבא עונה: סרטבא, גרופינא, חורן, בית בלתין. משואה ענתה למשואה, עד שכל הגולה נראתה כמדורה אחת.

**4. Lesson 4, beat 7: the move to the fixed calendar, and whether to name Hillel II.**

> **04-witnesses `counting.say`**
>
> When the court could no longer sit, the calculation the sages had always held became the calendar. If no one is there to see and to declare, how is the day of Rosh Chodesh known? By counting.
>
> כשבית הדין כבר לא יכול היה לשבת, החשבון שהחכמים החזיקו בו תמיד נעשה ללוח. אם אין מי שיראה ויקדש, איך יודעים מתי ראש חודש? בחשבון.

**5. Lesson 8, beat 3: the reasons for each dechiyah.** The narration gives no reasons; it shows what happens when a gate is taken out (5001–6000) and cites Rosh Hashanah 20a and Sukkah 43b. The reviewer may want the reasons said.

> **08-fixed-calendar `removed.say`**
>
> Now take one gate out and run a thousand years, 5001 to 6000. Without lo ADU, Yom Kippur falls on Friday or Sunday, and Hoshana Rabbah on Shabbat. Without GaTRaD, 34 years of 356 days. Without BeTU TaKPaT, 6 years of 382.
>
> עכשיו הוציאו שער אחד והריצו אלף שנים, מ־5001 עד 6000. בלי לא אד״ו, יום הכיפורים חל ביום שישי או ביום ראשון, והושענא רבה בשבת. בלי גטר״ד, מופיעות 34 שנים של 356 ימים. בלי בט״ו תקפ״ט, 6 שנים של 382 ימים.

**6. Lesson 9: tal u'matar outside Israel, and its dates.** The 60th day from Shmuel's tekufat Tishrei, counting the tekufah's day as day 1; asked from Maariv of the evening that begins it (SPEC-RAMBAM 3.3). Computed: evening of 4 December 2026, 5 December 2027, 4 December 2028, 5 December 2100, 6 December 2103.

> **09-birkat-hachamah `rain.say`**
>
> The same count sets the day for asking for rain outside Israel: the 60th day from tekufat Tishrei. That is the evening of 4 December, or of 5 December before a civil leap year. From 2100 it moves a day later.
>
> אותו חשבון קובע את היום לשאלת גשמים בחוץ לארץ: היום ה־60 מתקופת תשרי. זה ערב 4 בדצמבר, או ערב 5 בדצמבר לפני שנה אזרחית מעוברת. משנת 2100 הוא זז ביום אחד.

**7. Lesson 10, beats 4 and 5: tone.** STORYBOARDS calls this the most sensitive screen in the app. Beat 4 paraphrases the Rambam's closing words to these chapters (cited as chapter 17, by chapter only, as SPEC-RAMBAM section 0 does).

> **10-long-view `proof.say`**
>
> The Rambam closes these chapters: when a thing is proven by clear evidence, we rely on the proof, whoever first wrote it down.
>
> הרמב״ם חותם את הפרקים האלה: דבר שנתברר בראיות ברורות, סומכים על הראיה, יהיה מי שיהיה מי שכתב אותו ראשון.

> **10-long-view `statement.say`**
>
> The fixed calendar is the calendar in force. This app shows how it sits against the sky. It decides nothing.
>
> הלוח הקבוע הוא הלוח שנוהגים לפיו. היישום הזה מראה איך הוא עומד מול השמים. הוא אינו פוסק דבר.

**8. Throughout: Hebrew terms and transliteration.** English transliterates in the Sephardi manner as STORYBOARDS writes it (Birkat HaChamah, tekufat Nisan, molad zaken, GaTRaD, BeTU TaKPaT, lo ADU, chaser, kesidran, shalem, Adar Sheni). The Hebrew list is `docs/HEBREW-REVIEW-PHASE4.md`.

**9. Lesson 7, bridge beat 5a: "Nineteen is not a law of nature."**

> **07-leap-year `worlds.say`**
>
> Try another world. Mars with its moon Deimos: 3,259 months in 6 Mars years. Saturn with Titan: 673 months in one Saturn year, almost exactly. Nineteen is not a law of nature. It is the answer for this Sun and this Moon.
>
> נסו עולם אחר. מאדים עם הירח שלו דימוס: 3,259 חודשים ב־6 שנות מאדים. שבתאי עם טיטאן: 673 חודשים בשנת שבתאי אחת, כמעט בדיוק. תשע עשרה אינו חוק טבע. זו התשובה לשמש הזאת ולירח הזה.

**10. Lesson 10, bridge beat 2a: "why the tekufot slide against the stars."** Built as a panel (a Model), not with the deep-time dial (P4-A1).

> **10-long-view `pole.say`**
>
> A model: the sky's pole draws a slow circle among the stars. Polaris is nearest it in 2102, at 0.46°. In 2797 BCE Thuban stood at 0.10°. Near 13,594 Vega comes closest. This slow turn is why the tekufot slide against the stars.
>
> מודל: קוטב השמים משרטט מעגל איטי בין הכוכבים. כוכב הצפון הכי קרוב אליו בשנת 2102, ב־0.46°. בשנת 2797 לפני הספירה עמד תובן ב־0.10°. סביב שנת 13,594 וגה מתקרב ככל שהוא יכול. הסיבוב האיטי הזה הוא הסיבה שהתקופות זזות מול הכוכבים.

## Also for the reviewer: findings from the build

- **Lesson 9, beat 1.** "By the tradition the count follows, tekufat Nisan stood at the very start of that night" is checked as Shmuel's count gives it for year 1 (Wednesday, 0 hours: the evening that begins Wednesday). The wording of the tradition is the reviewer's.
- **Lesson 9, beat 4.** The app moves the clock to a quarter of an hour after sunrise in Jerusalem on each of the three mornings; the narration says "once the Sun is up". The time of the blessing is the reviewer's.
- **Lesson 7, beat 6 (the three signs).** "Two signs together were enough to add a month" is in the panel (Rambam 4:2–3, Sanhedrin 11b). Please check the wording against the sources.
- **Lesson 10, beat 2a.** STORYBOARDS writes "2796 BCE"; that is the astronomical year −2796, which is 2797 BCE. The app says 2797 BCE.
- **Lesson 8, beat 5.** The fourteen keviyot are shown by their simanim as the Tur gives them (Orach Chaim 428); the engine's set for years 1–6000 is exactly that list.

## Every source the lessons cite

| Lesson | Beat | Work | Reference |
|---|---|---|---|
| 04-witnesses | `road` | Mishnah, Rosh Hashanah | 1:4 |
| 04-witnesses | `road` | Mishnah, Rosh Hashanah | 2:5 |
| 04-witnesses | `road` | Rambam, Hilchot Kiddush HaChodesh | 3 |
| 04-witnesses | `court` | Mishnah, Rosh Hashanah | 2:6 |
| 04-witnesses | `judge` | Mishnah, Rosh Hashanah | 2:8 |
| 04-witnesses | `judge` | Rambam, Hilchot Kiddush HaChodesh | 2 |
| 04-witnesses | `mekudash` | Mishnah, Rosh Hashanah | 2:7 |
| 04-witnesses | `beacons` | Mishnah, Rosh Hashanah | 2:2–4 |
| 04-witnesses | `riders` | Mishnah, Rosh Hashanah | 2:2 |
| 04-witnesses | `riders` | Mishnah, Rosh Hashanah | 1:3–4 |
| 04-witnesses | `counting` | Rambam, Hilchot Kiddush HaChodesh | 5:1–3 |
| 05-sun-year | `orbit` | Rambam, Hilchot Kiddush HaChodesh | 9:1–2 |
| 05-sun-year | `rulers` | Rambam, Hilchot Kiddush HaChodesh | 9:1 |
| 05-sun-year | `rulers` | Rambam, Hilchot Kiddush HaChodesh | 10:1 |
| 05-sun-year | `tekufot` | Rambam, Hilchot Kiddush HaChodesh | 9:1–8 |
| 05-sun-year | `spring` | Devarim (Deuteronomy) | 16:1 |
| 06-moon-year | `twelve` | Rambam, Hilchot Kiddush HaChodesh | 6:4 |
| 06-moon-year | `verse` | Devarim (Deuteronomy) | 16:1 |
| 06-moon-year | `verse` | Rambam, Hilchot Kiddush HaChodesh | 4:1 |
| 07-leap-year | `jar` | Rambam, Hilchot Kiddush HaChodesh | 6:10–11 |
| 07-leap-year | `cycle` | Rambam, Hilchot Kiddush HaChodesh | 6:11 |
| 07-leap-year | `leftovers` | Rambam, Hilchot Kiddush HaChodesh | 10:1 |
| 07-leap-year | `signs` | Rambam, Hilchot Kiddush HaChodesh | 4:2–3 |
| 07-leap-year | `signs` | Talmud Bavli, Sanhedrin | 11b |
| 08-fixed-calendar | `machine` | Rambam, Hilchot Kiddush HaChodesh | 7:1 |
| 08-fixed-calendar | `gates` | Rambam, Hilchot Kiddush HaChodesh | 7:1–6 |
| 08-fixed-calendar | `removed` | Talmud Bavli, Rosh Hashanah | 20a |
| 08-fixed-calendar | `removed` | Talmud Bavli, Sukkah | 43b |
| 08-fixed-calendar | `lengths` | Rambam, Hilchot Kiddush HaChodesh | 8:5–8 |
| 08-fixed-calendar | `wall` | Rambam, Hilchot Kiddush HaChodesh | 8:9–10 |
| 09-birkat-hachamah | `fourth` | Talmud Bavli, Berachot | 59b |
| 09-birkat-hachamah | `wheel` | Rambam, Hilchot Kiddush HaChodesh | 9:3 |
| 09-birkat-hachamah | `gemara` | Talmud Bavli, Berachot | 59b |
| 09-birkat-hachamah | `gap` | Rambam, Hilchot Kiddush HaChodesh | 9:3–5 |
| 09-birkat-hachamah | `rain` | Talmud Bavli, Taanit | 10a |
| 10-long-view | `rulers` | Rambam, Hilchot Kiddush HaChodesh | 9:1 |
| 10-long-view | `rulers` | Rambam, Hilchot Kiddush HaChodesh | 10:1 |
| 10-long-view | `molad` | Rambam, Hilchot Kiddush HaChodesh | 6:3 |
| 10-long-view | `proof` | Rambam, Hilchot Kiddush HaChodesh | 17 |
| 10-long-view | `statement` | Rambam, Hilchot Kiddush HaChodesh | 5:2–3 |
