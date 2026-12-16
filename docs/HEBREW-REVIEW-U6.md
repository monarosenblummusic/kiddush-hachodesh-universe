# New Hebrew in U6, for the owner's review

Every new user-facing string of U6 (Play the calendar, the Next event buttons, Journey 9), with its English, made from the difference between this branch and `main`. None is approved yet.

**112 new strings and 0 changed** (99 in the interface, 13 in Journey 9). Worth reading first: the five scenes' guesses and answers (`play.scene.*`), scene 4's rows and the Pesach line (`play.cycle.*`), and the molad's month written in Hebrew numerals (`play.strip.molad`). Scene 4 says only that "a thirteenth month is added"; which Adar is the added one is left to the halachic reviewer (docs/U5-PLAN.md section 5).

## The interface

| Key | Hebrew | English |
|---|---|---|
| `clock.next` | הבא | Next |
| `clock.nextGo` | מעבר לבא | Go to the next |
| `clock.nextHint` | מריץ את השעון לאירוע הבא מסוג זה ועוצר בו | Runs the clock to the next event of this kind and stops there |
| `event.sunset` | שקיעה בירושלים | Sunset in Jerusalem |
| `event.newMoon` | מולד אמיתי (ירח חדש) | New Moon |
| `event.molad` | מולד | Molad |
| `event.season` | תקופה (שוויון או היפוך) | Equinox or solstice |
| `event.roshHashanah` | ראש השנה | Rosh Hashanah |
| `event.march` | שוויון מרץ | March equinox |
| `event.june` | היפוך יוני | June solstice |
| `event.september` | שוויון ספטמבר | September equinox |
| `event.december` | היפוך דצמבר | December solstice |
| `event.reachedSunset` | שקיעה בירושלים: מתחיל יום עברי חדש | Sunset in Jerusalem: a new Hebrew day begins |
| `event.reachedNewMoon` | ירח חדש: השמש והירח באותו אורך | New Moon: the Sun and the Moon at the same longitude |
| `event.reachedMolad` | מולד לפי חשבון הרמב"ם, בזמן הממוצע של ירושלים | Molad by the Rambam's calculation, in Jerusalem mean time |
| `event.reachedRoshHashanah` | השקיעה בירושלים שמתחילה את א' בתשרי {{year}} | Sunset in Jerusalem that begins 1 Tishrei {{year}} |
| `play.title` | הלוח בתנועה | Play the calendar |
| `play.open` | הלוח בתנועה | Play the calendar |
| `play.close` | סגירת הלוח בתנועה | Close Play the calendar |
| `play.stop` | עצירה בכל אירוע | Stop at each event |
| `play.days` | ימים (שקיעות בירושלים) | Days (sunsets in Jerusalem) |
| `play.months` | חודשים (מולדות אמיתיים) | Months (new Moons) |
| `play.years` | שנים (שוויוני מרץ) | Years (March equinoxes) |
| `play.from` | נספר מ־{{date}}. | Counted from {{date}}. |
| `play.reset` | איפוס המונים | Counters to zero |
| `play.scenes` | תמונות | Scenes |
| `play.choose` | בחרו תמונה, או לחצו הפעלה ועקבו אחרי המונים. | Choose a scene, or press Play and watch the counters. |
| `play.watch` | לחצו הפעלה ועקבו. | Press Play and watch. |
| `play.yourGuess` | הניחוש שלכם: {{g}}. | Your guess: {{g}}. |
| `play.pressPlay` | לחצו הפעלה ועקבו עד התשובה. | Press Play and watch for the answer. |
| `play.dhm` | {{d}} ימים {{h}} שעות {{m}} דקות | {{d}} d {{h}} h {{m}} min |
| `play.lapsPlanet` | כוכב לכת | Planet |
| `play.laps` | הקפות | Laps |
| `play.lapYear` | הקפה אחת | One lap |
| `play.lapDays` | {{n}} ימים | {{n}} days |
| `play.lapYears` | {{n}} שנים | {{n}} years |
| `play.season.march` | שוויון מרץ: השמש חוצה את קו המשווה צפונה; היום והלילה שווים בקירוב | March equinox: the Sun crosses the equator northward; day and night are about equal |
| `play.season.june` | היפוך יוני: הצפון נוטה ביותר אל השמש; היום הארוך בירושלים | June solstice: the north is tilted most toward the Sun; Jerusalem's longest day |
| `play.season.september` | שוויון ספטמבר: השמש חוצה את קו המשווה דרומה | September equinox: the Sun crosses the equator southward |
| `play.season.december` | היפוך דצמבר: הצפון נוטה ביותר הרחק מהשמש; היום הקצר בירושלים | December solstice: the north is tilted most away from the Sun; Jerusalem's shortest day |
| `play.event.turn` | ירושלים חזרה לקו הכוכב: סיבוב אחד של כדור הארץ ביחס לכוכבים | Jerusalem is back on the star line: one turn of the Earth against the stars |
| `play.event.noon` | ירושלים מתחת לשמש: צהריים | Jerusalem is under the Sun: noon |
| `play.event.lap` | הירח חזר לקו הכוכב: הקפה אחת סביב כדור הארץ ביחס לכוכבים | The Moon is back at the star line: one lap round the Earth against the stars |
| `play.event.perihelion` | כדור הארץ בנקודה הקרובה ביותר לשמש | The Earth is at its nearest to the Sun |
| `play.strip.title` | שנים עשר חודשים אמיתיים, ממולד למולד | Twelve real months, new Moon to new Moon |
| `play.strip.molad` | חודש המולד, בכל חודש: 29 ימים, 12 שעות ותשצ"ג חלקים (29 ימים 12 שעות 44 דקות 3⅓ שניות), הסימן הלבן | The molad's month, every month: 29 days, 12 hours and 793 chalakim (29 d 12 h 44 min 3⅓ s), the white mark |
| `play.strip.real` | החודשים למעלה נמדדו מהמולדות האמיתיים; הסימן הכחול הוא אורך כל חודש | The months above are measured from the real new Moons; the blue mark is each month's length |
| `play.cycle.next` | השנה הבאה | Next year |
| `play.cycle.run` | הרצת המחזור | Run the cycle |
| `play.cycle.reset` | מההתחלה | Start again |
| `play.cycle.row` | שנה {{place}} ({{year}}): 12 חודשים, {{days}} ימים | Year {{place}} ({{year}}): 12 months, {{days}} days |
| `play.cycle.rowLeap` | שנה {{place}} ({{year}}): 13 חודשים, {{days}} ימים | Year {{place}} ({{year}}): 13 months, {{days}} days |
| `play.cycle.short` | חסרים {{n}} ימים לשנת החמה | {{n}} days short of the solar year |
| `play.cycle.over` | עודפים {{n}} ימים על שנת החמה | {{n}} days over the solar year |
| `play.cycle.jar` | הכד: הימים שהשנים חסרו, מצטברים | The jar: the days the years have fallen short, added up |
| `play.cycle.jarLevel` | בכד: {{n}} ימים | In the jar: {{n}} days |
| `play.cycle.pesachAfter` | ט"ו בניסן {{year}} חל {{n}} ימים אחרי שוויון מרץ. | 15 Nisan {{year}} falls {{n}} days after the March equinox. |
| `play.cycle.pesachBefore` | ט"ו בניסן {{year}} חל {{n}} ימים לפני שוויון מרץ. | 15 Nisan {{year}} falls {{n}} days before the March equinox. |
| `play.cycle.noLeapAfter` | בלי החודשים שנוספו מתחילת המחזור, היה חל {{n}} ימים אחריו. | Without the months added since the cycle began, it would fall {{n}} days after it. |
| `play.cycle.noLeapBefore` | בלי החודשים שנוספו מתחילת המחזור, היה חל {{n}} ימים לפניו. | Without the months added since the cycle began, it would fall {{n}} days before it. |
| `play.cycle.foot` | החודשים, השנים וט"ו בניסן מהלוח הקבוע; שנת החמה היא של רב אדא (שס"ה ימים ה' שעות תתקצ"ז חלקים מ"ח רגעים); השוויון אמיתי | Months, years and 15 Nisan from the fixed calendar; the solar year is Rav Ada's (365 d 5 h 997 p 48 r); the equinox is real |
| `play.scene.1.title` | יום | A day |
| `play.scene.1.intro` | מבט מעל הקוטב הצפוני של כדור הארץ. הקו הירוק יוצא ממרכז כדור הארץ דרך ירושלים. הקו הצהוב מצביע אל השמש. הקו הלבן מצביע אל הכוכב שהשמש עמדה מולו בצהריים בירושלים, כשהתמונה התחילה. | Seen from above the Earth's north pole. The green line runs from the Earth's centre through Jerusalem. The yellow line points to the Sun. The white line points to the star the Sun stood against at noon in Jerusalem, when the scene began. |
| `play.scene.1.guess.q` | אחרי סיבוב שלם אחד של כדור הארץ ביחס לכוכבים, היכן השמש? | After one full turn of the Earth against the stars, where is the Sun? |
| `play.scene.1.guess.short` | עדיין לא מעל ירושלים | Not yet over Jerusalem |
| `play.scene.1.guess.same` | שוב מעל ירושלים | Over Jerusalem again |
| `play.scene.1.guess.past` | כבר עברה את ירושלים | Already past Jerusalem |
| `play.scene.1.answer` | סיבוב אחד ביחס לכוכבים נמשך 23 שעות ו־56 דקות. בזמן הזה כדור הארץ מתקדם כמעלה אחת במסלולו, ולכן הוא מסתובב עוד כ־4 דקות עד שהשמש חוזרת מעל ירושלים. יום, משמש לשמש, הוא 24 שעות בממוצע. | One turn against the stars takes 23 hours 56 minutes. In that time the Earth moves about 1° along its orbit, so it turns about 4 minutes more before the Sun is back over Jerusalem. A day, Sun to Sun, is 24 hours on average. |
| `play.scene.1.key` | ירוק: ירושלים. צהוב: השמש עכשיו. לבן: קו הכוכב, קבוע. זהב: החוט הביתה. | Green: Jerusalem. Yellow: the Sun now. White: the star line, fixed. Gold: the Thread home. |
| `play.scene.2.title` | חודש | A month |
| `play.scene.2.intro` | מבט מעל כדור הארץ והירח. הקו הצהוב מצביע אל השמש. הקו הלבן מצביע אל הכוכב שהירח עמד מולו במולד שבו התמונה התחילה. הנקודה האפורה נעה בקצב השווה של המולד. | Seen from above the Earth and the Moon. The yellow line points to the Sun. The white line points to the star the Moon stood against at the new Moon the scene began with. The grey dot moves at the molad's even pace. |
| `play.scene.2.guess.q` | כשהירח הקיף את כדור הארץ פעם אחת וחזר לאותו כוכב, האם הוא שוב במולד? | When the Moon has gone once round the Earth, back to the same star, is it new again? |
| `play.scene.2.guess.no` | לא, עדיין לא | No, not yet |
| `play.scene.2.guess.yes` | כן | Yes |
| `play.scene.2.answer` | הירח מגיע לקו הכוכב אחרי כ־27.3 ימים. עד אז קו השמש זז כ־27 מעלות, והירח צריך עוד כיומיים כדי להשיג אותו. ממולד למולד עוברים כ־29.5 ימים: זה החודש. | The Moon reaches the star line after about 27.3 days. By then the Sun's line has moved on about 27°, and the Moon needs about two more days to reach it. New Moon to new Moon is about 29.5 days: that is the month. |
| `play.scene.3.title` | שנת החמה | A solar year |
| `play.scene.3.intro` | מבט מעל כוכבי הלכת הפנימיים. הקו הכחול הוא ציר כדור הארץ, מצויר ארוך: כיוונו נשמר כל השנה. נקודות כחולות: השוויונות וההיפוכים של השנה. נקודה כתומה: המקום שבו כדור הארץ הכי קרוב לשמש. | Seen from above the inner planets. The blue line is the Earth's axis, drawn long: it keeps its direction all year. Blue dots: this year's equinoxes and solstices. Orange dot: where the Earth is nearest the Sun. |
| `play.scene.3.guess.q` | האם כדור הארץ הכי קרוב לשמש בקיץ של הצפון או בחורף של הצפון? | Is the Earth nearest the Sun in the northern summer or in the northern winter? |
| `play.scene.3.guess.winter` | בחורף | In the winter |
| `play.scene.3.guess.summer` | בקיץ | In the summer |
| `play.scene.3.answer` | כדור הארץ הכי קרוב לשמש בתחילת ינואר, בחורף של הצפון. עונות השנה באות מנטיית הציר, לא מהמרחק. משוויון לשוויון עוברים 365.24 ימים: זו שנת החמה. | The Earth is nearest the Sun in early January, in the northern winter. The seasons come from the tilt of the axis, not from the distance. Equinox to equinox takes 365.24 days: that is the solar year. |
| `play.scene.3.key` | קו כחול: ציר כדור הארץ, מצויר באורך 75 מיליון ק"מ. נקודות כחולות: התקופות. כתום: הכי קרוב לשמש. | Blue line: the Earth's axis, drawn 75 million km long. Blue dots: the tekufot. Orange: nearest the Sun. |
| `play.scene.4.title` | שנים עשר חודשים מול השנה | Twelve months against the year |
| `play.scene.4.intro` | כל שורה היא שנה אחת במחזור של תשע עשרה השנים שבו נמצאת השנה העברית של השעון: חודשיה, ימיה, וכמה היא חסרה לשנת החמה. הכד אוסף את החוסר. | Each row is one year of the nineteen-year cycle that holds the clock's Hebrew year: its months, its days, and how far it falls short of the solar year. The jar holds the shortfall, added up. |
| `play.scene.4.guess.q` | שנים עשר חודשי ירח מול שנת חמה אחת: כמה ימים נשארים? | Twelve months of the Moon against one solar year: how many days are left over? |
| `play.scene.4.guess.eleven` | כ־11 | About 11 |
| `play.scene.4.guess.thirty` | כ־30 | About 30 |
| `play.scene.4.guess.none` | אף לא אחד | None |
| `play.scene.4.answer` | שנים עשר חודשים הם כ־354 ימים ושנת החמה כ־365, ולכן נשארים כ־11 ימים בכל שנה. בשנים ג, ו, ח, יא, יד, יז ו־יט של המחזור מוסיפים חודש שלושה עשר, והכד מתרוקן. אחרי 19 שנים השתיים נפגשות בהפרש של כשעתיים. | Twelve months come to about 354 days and the solar year to about 365, so about 11 days are left over each year. In years 3, 6, 8, 11, 14, 17 and 19 of the cycle a thirteenth month is added and the jar empties. After 19 years the two meet within about 2 hours. |
| `play.scene.5.title` | כל כוכבי הלכת | All the planets |
| `play.scene.5.intro` | מערכת השמש כולה מלמעלה, כוכבי הלכת מצוירים גדולים מהמציאות. ההקפות של כל כוכב לכת סביב השמש נספרות מהרגע שבו התמונה התחילה. | The whole Solar System from above, the planets drawn larger than life. Each planet's laps round the Sun are counted from the moment the scene began. |
| `play.scene.5.guess.q` | איזה כוכב לכת משלים את שנתו ראשון? | Which planet finishes its year first? |
| `play.scene.5.guess.mercury` | כוכב חמה | Mercury |
| `play.scene.5.guess.earth` | כדור הארץ | The Earth |
| `play.scene.5.guess.neptune` | נפטון | Neptune |
| `play.scene.5.answer` | כוכב חמה מקיף את השמש ב־88 ימים, כדור הארץ ב־365, נפטון בכ־165 שנים. לכל עולם יום, חודש ושנה משלו; שלנו הם מקרה אחד. | Mercury goes round in 88 days, the Earth in 365, Neptune in about 165 years. Each world has its own day, month and year; ours are one case. |
| `play.scene.5.key` | ההקפות נספרות מהמקומות האמיתיים של כוכבי הלכת. | Laps are counted from the planets' real places. |
| `play.more` | תמונות ופרטים | Scenes and details |
| `play.less` | פחות פרטים | Fewer details |

## Journey 9, "Day, month, year" (`content/journeys/j9-day-month-year`)

| Key | Hebrew | English |
|---|---|---|
| `title` | יום, חודש, שנה | Day, month, year |
| `hill.say` | הגבעה בירושלים בשקיעה, כשמתחיל יום עברי. הלוח בנוי על שלושה שעונים: סיבוב כדור הארץ, סיבוב הירח ושנת כדור הארץ. מהשקיעה הזאת עד הבאה, כמה מסתובב כדור הארץ? | The hilltop in Jerusalem at sunset, where a Hebrew day begins. The calendar is built on three clocks: the Earth's turn, the Moon's round and the Earth's year. From this sunset to the next, how far does the Earth turn? |
| `hill.once` | בדיוק פעם אחת | Exactly once |
| `hill.more` | קצת יותר מפעם אחת | A little more than once |
| `hill.less` | קצת פחות מפעם אחת | A little less than once |
| `hill.reveal` | קצת יותר. סיבוב אחד ביחס לכוכבים נמשך 23 שעות ו־56 דקות. בינתיים כדור הארץ מתקדם במסלולו, ולכן השמש חוזרת כ־4 דקות מאוחר יותר. | A little more. One turn against the stars takes 23 hours 56 minutes. The Earth moves along its orbit meanwhile, so the Sun comes back about 4 minutes later. |
| `day.say` | מעל הקוטב הצפוני, שעה בכל שנייה, מהצהריים בירושלים. ירוק: ירושלים. צהוב: השמש. לבן: הכוכב שמאחורי השמש בצהריים. ירושלים מגיעה לקו הלבן אחרי 23 שעות ו־56 דקות, ולצהוב כ־4 דקות אחר כך. | Above the north pole, an hour each second, from noon in Jerusalem. Green: Jerusalem. Yellow: the Sun. White: the star behind the Sun at noon. Jerusalem reaches the white line after 23 h 56 min, the yellow one about 4 minutes later. |
| `month.say` | מעל כדור הארץ והירח, יום בכל שנייה, ממולד. הירח חוזר לקו הכוכב הלבן אחרי 27.3 ימים, אבל מגיע לקו הצהוב אל השמש רק אחרי 29.8. ממולד למולד: זה החודש, 29.53 ימים בממוצע. | Above the Earth and the Moon, a day each second, from a new Moon. The Moon reaches the white star line after 27.3 days, the Sun's yellow line only after 29.8. New Moon to new Moon is the month: 29.53 days on average. |
| `molad.say` | החודשים האמיתיים שונים זה מזה. 13 החודשים שמתחילים השנה נמשכים בין 29.29 ל־29.81 ימים. חודש המולד הוא תמיד 29 ימים, 12 שעות ו־793 חלקים, הממוצע שלהם. הנקודה האפורה נעה בקצבו השווה. | Real months differ. The 13 that begin this year run from 29.29 to 29.81 days. The molad's month is always 29 days, 12 hours and 793 chalakim, their average. The grey dot moves at its even pace. |
| `year.say` | מעל כוכבי הלכת הפנימיים, שבוע בכל שנייה. ציר כדור הארץ שומר על כיוונו כל השנה. כדור הארץ הכי קרוב לשמש בינואר, בחורף של הצפון: העונות באות מהנטייה. משוויון לשוויון עוברים 365.24 ימים. | Above the inner planets, a week each second. The Earth's axis keeps its direction all year. The Earth is nearest the Sun in January, in the northern winter: the seasons come from the tilt. Equinox to equinox takes 365.24 days. |
| `cycle.say` | שנים עשר חודשי מולד הם 354 ימים; לשנת החמה 365. כל שנה של שנים עשר חודשים חסרה 11 ימים. ב־19 שנים הלוח מוסיף 7 חודשים, 235 בסך הכול, וההפרש בינם ובין 19 שנות חמה הוא כ־2 שעות. | Twelve molad months make 354 days; the solar year has 365. Each year of twelve months falls 11 days short. In 19 years the calendar adds 7 months, 235 in all, and these differ from 19 solar years by about 2 hours. |
| `planets.say` | מערכת השמש כולה, חודש בכל שנייה, כוכבי הלכת מצוירים גדולים מהמציאות. כוכב חמה מקיף את השמש ב־88 ימים, נפטון ב־165 שנים. לכל עולם יום, חודש ושנה משלו. הלוח בתנועה סופר אותם. | The whole Solar System, a month each second, the planets drawn larger than life. Mercury goes round the Sun in 88 days, Neptune in 165 years. Each world has its own day, month and year. Play the calendar counts them. |
| `home.say` | שוב הגבעה בשקיעה. הלוח העברי מחבר את שלושת השעונים: היום משקיעה לשקיעה, החודש מהמולד, והשנה מתואמת עם השמש בחודשים שנוספו. | The hilltop again at sunset. The Hebrew calendar joins the three clocks: the day from sunset to sunset, the month from the molad, and the year kept with the Sun by the added months. |

## After Fable's audit (U6-AUDIT S2, S3): 2 changed, 1 new

| Key | Hebrew | English |
|---|---|---|
| `play.scene.3.answer` (changed) | בזמננו כדור הארץ הכי קרוב לשמש בתחילת ינואר, בחורף של הצפון; התאריך זז לאט במשך המאות. עונות השנה באות מנטיית הציר, לא מהמרחק. משוויון לשוויון עוברים 365.24 ימים: זו שנת החמה. | In our time the Earth is nearest the Sun in early January, in the northern winter; the date moves slowly over the centuries. The seasons come from the tilt of the axis, not from the distance. Equinox to equinox takes 365.24 days: that is the solar year. |
| `play.scene.4.answer` (changed; re-audit N2) | שנים עשר חודשים הם כ־354 ימים ושנת החמה כ־365, ולכן נשארים כ־11 ימים בכל שנה. בשנים ג, ו, ח, יא, יד, יז ו־יט של המחזור מוסיפים חודש שלושה עשר: השנה ההיא עוברת את שנת החמה בכ־19 ימים, והכד יורד. תשע עשרה שנים של רב אדא הן בדיוק 235 חודשים, ולכן בסוף המחזור הכד ריק בהפרש של כיומיים לכל היותר; ההפרש בא מספירת ימים שלמים ומדחיות ראש השנה. מול שנת החמה האמיתית, 235 חודשים ארוכים מ־19 שנים בכשעתיים. | Twelve months come to about 354 days and the solar year to about 365, so about 11 days are left over each year. In years 3, 6, 8, 11, 14, 17 and 19 of the cycle a thirteenth month is added: that year runs about 19 days over the solar year, and the jar drops. Nineteen of Rav Ada's years are exactly 235 months, so the jar ends the cycle within about two days of empty; what remains comes from counting whole days and from the postponements of Rosh Hashanah. Against the real solar year, 235 months run about 2 hours longer than 19 years. |
| `play.cycle.jarOver` (new) | בכד: אין; השנים עברו ב־{{n}} ימים | In the jar: none; the years have run {{n}} days over |
