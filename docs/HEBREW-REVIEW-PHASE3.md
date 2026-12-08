# Phase 3 Hebrew strings, for the owner's review

Every Hebrew string that Phase 3 adds or changes. Key, Hebrew, English. The English is written fresh (no Touger text). **All of it was approved by the owner on 8 December 2026 (19:15 UTC).** Four strings changed afterwards for the owner's P3-1 decision ("along the Sun's road"); they are listed in STATUS under "Owner decisions", and the tables below show them as they now read.

## Changed or added after the Fable audit (23)

**B2, a correction:** in Lesson 2, `add.say`, the molad of Tishrei 5787 was written ז' ב' תתקס"ג, which is 963 chalakim. It now reads ז' ב' תתרס"ג (1,063), as the digits beside it, the English and SPEC-RAMBAM say. A new test reads the letters back and compares them with the engine. Please confirm the letters.

The others come from the audit's should-fix items: S1 (Lesson 3's heights are now a Moon seen from Jerusalem, and its seasons are named by the halves of the quick rules), S2 (the Rambam's marks on the sky, and their tag), S5 (the credits page), S6 (the molad's time convention) and S7 ("in the Julian calendar").

| Where | Key | Hebrew | English | |
|---|---|---|---|---|
| app | `tag.rambam` | חשבון הרמב"ם | The Rambam's calculation | new |
| app | `learn.moladConvention` | זמן הלוח נקרא כזמן שמש ממוצע של ירושלים. | Calendar time is read as Jerusalem mean solar time. | new |
| app | `overlay.season.text` | הערב, לבנה 12° ממזרח לשמש לאורך דרכה, במרחקה הממוצע, עומדת בשקיעה בגובה {{alt}}°, כפי שנראית מירושלים. | Tonight, a Moon 12° east of the Sun along its road, at its mean distance, stands {{alt}}° high at sunset, seen from Jerusalem. | changed |
| app | `overlay.season.north` | הלבנה הזאת במזלות גדי עד תאומים. | That Moon is in Capricorn through Gemini. | changed |
| app | `overlay.season.south` | הלבנה הזאת במזלות סרטן עד קשת. | That Moon is in Cancer through Sagittarius. | changed |
| app | `overlay.stations.legend` | מה הסימנים בשמים | What the marks on the sky are | new |
| app | `overlay.stations.mark.meanSun` | השמש האמצעית שלו | His mean Sun | new |
| app | `overlay.stations.mark.trueSun` | השמש האמיתית שלו | His true Sun | new |
| app | `overlay.stations.mark.meanMoon` | הלבנה האמצעית שלו | His mean Moon | new |
| app | `overlay.stations.mark.trueMoon` | הלבנה האמיתית שלו | His true Moon | new |
| app | `overlay.stations.mark.head` | הראש | The head (rosh) | new |
| app | `overlay.stations.mark.moonLat` | הלבנה שלו, ברוחבה; הקשת הכתומה היא האורך הראשון שלו | His Moon, at its latitude; the orange arc is his first longitude | new |
| app | `credits.open` | קרדיטים | Credits | new |
| app | `credits.title` | קרדיטים ורישיונות | Credits and licences | new |
| app | `credits.close` | סגירה | Close | new |
| app | `credits.intro` | הנתונים והתוכנה שהיישום בנוי מהם, כל אחד עם הרישיון שלו. כל קרדיט מובא בלשונו המקורית. | The data and software this app is built from, each with its licence. Each credit is given in its original words. | new |
| app | `credits.licence` | רישיון | licence | new |
| 02-molad | `add.say` | מולד תשרי תשפ"ז: שבת, 2 שעות, 1,063 חלקים, ז' ב' תתרס"ג. חודש, בלי השבועות השלמים, הוא א' י"ב תשצ"ג. הוסיפו אותו. מהו מולד חשוון? | The molad of Tishrei 5787 is Shabbat, 2 hours, 1,063 chalakim: 7-2-1063. A month, with the whole weeks dropped, is 1-12-793. Add it. What is the molad of Cheshvan? | changed |
| 03-seeing | `steep.say` | הקו הזהוב הוא גלגל המזלות, דרך השמש; הלבנה הולכת סמוך לו. כשהלבנה מגדי עד תאומים, הדרך עולה בתלילות מן האופק המערבי. לבנה 12° מן השמש לאורכו גבוהה 8° עד 10°, כפי שנראה מכאן. | The gold line is the ecliptic, the Sun's road; the Moon keeps near it. With the Moon in Capricorn through Gemini, the road rises steeply from the western horizon. A Moon 12° along it from the Sun stands 8° to 10° high, seen from here. | changed |
| 03-seeing | `shallow.say` | כשהלבנה מסרטן עד קשת, הדרך שוכבת נמוך לאורך האופק. אותן 12° לאורך הדרך נותנות רק 5° עד 8° גובה. אותו מרחק מן השמש, גובה שונה מאוד. | With the Moon in Cancer through Sagittarius, the road lies low along the horizon. The same 12° along the road gives only 5° to 8° of height. Same distance from the Sun, very different height. | changed |
| 03-seeing | `latitude.say` | מסלול הלבנה עצמו נוטה 5° מגלגל המזלות. כשהלבנה מסרטן עד קשת, לבנה 12° לאורך הדרך גבוהה בממוצע 6°; 5° צפונה מן הדרך, 10°; 5° דרומה, פחות מ־3°. זהו הרוחב. | The Moon's own path tilts 5° to the ecliptic. With the Moon in Cancer through Sagittarius, a Moon 12° along the road stands 6° high on average; 5° north of the road, 10°; 5° south, under 3°. This is the latitude, the rochav. | changed |
| 03-seeing | `stations.say` | הדוגמה של הרמב"ם עצמו: הערב שבו מתחיל ב' באייר ד'תתקל"ח, 20 באפריל 1178 לפי הלוח היוליאני. עקבו אחרי חשבונו, תחנה אחר תחנה. | The Rambam's own example: the evening that begins 2 Iyar 4938, 20 April 1178 in the Julian calendar. Follow his calculation station by station. | changed |
| 03-seeing | `rules.say` | הכללים המהירים: כשהלבנה מגדי עד תאומים, אורך ראשון עד 9° לעולם אינו נראה, ומעל 15° תמיד נראה. מסרטן עד קשת החלון הוא 10° עד 24°. איזה חלון שייך לדרך התלולה? | The quick rules: with the Moon in Capricorn through Gemini, a first longitude up to 9° is never seen and over 15° always is. In Cancer through Sagittarius the window is 10° to 24°. Which window belongs to the steep road? | changed |

## App strings (110)

| Key | Hebrew | English |
|---|---|---|
| `clock.hebrewDate` | תאריך עברי | Hebrew date |
| `clock.hebrewHint` | עוברים לערב שבו התאריך מתחיל: 20 דקות אחרי השקיעה בירושלים | Goes to the evening the date begins: 20 minutes after sunset in Jerusalem |
| `clock.hebrewOutOfRange` | הערב הזה מחוץ לטווח הנתונים האמיתיים של השמים | That evening is outside the real sky's range |
| `body.sky` | השמים | The sky |
| `body.stars` | הכוכבים | Stars |
| `body.molad-marker` | לבנת המולד | The molad's Moon |
| `body.orbit-oval` | סגלגל מסלול הלבנה | The Moon's oval |
| `focus.standJerusalem` | לעמוד בירושלים | Stand in Jerusalem |
| `tag.moonGround` | ירח ×3 | Moon ×3 |
| `tag.rambam` | חשבון הרמב"ם | The Rambam's calculation |
| `mode.learn` | לימוד | Learn |
| `hud.why.moonGround` | {{names}}, מצוירת גדולה פי 3 מכפי שהיא נראית | {{names}}, drawn 3 times larger than it looks |
| `hud.why.gradient` | {{names}}: השמים מצוירים בצבעים לפי גובה השמש, לא מחושבים מן האוויר | {{names}}: the sky is painted by the Sun's height, not computed from the air |
| `hud.why.catalogue` | {{names}}: מקומם וזוהרם לפי קטלוג הכוכבים | {{names}}: placed and brightened by the star catalogue |
| `hud.why.moladMarker` | {{names}}: נעה בקצב שווה, כמו המולד, לא כמו הלבנה האמיתית | {{names}}: moves at the molad's even pace, not as the real Moon does |
| `hud.why.orbitOval` | {{names}}: צורתו מוגזמת כדי שייראה | {{names}}: its shape is exaggerated so it can be seen |
| `compass.N` | צ | N |
| `compass.E` | מז | E |
| `compass.S` | ד | S |
| `compass.W` | מע | W |
| `learn.title` | שיעורים | Lessons |
| `learn.prologue` | פתיחה | Prologue |
| `learn.number` | שיעור {{n}} | Lesson {{n}} |
| `learn.minutes` | {{n}} דקות | {{n}} min |
| `learn.step` | צעד {{i}} מתוך {{n}} | Step {{i}} of {{n}} |
| `learn.exit` | לכל השיעורים | All lessons |
| `learn.all` | לכל השיעורים | All lessons |
| `learn.done` | סיימתם את השיעור. | You have finished this lesson. |
| `learn.following` | הבא: {{title}} | Next: {{title}} |
| `learn.back` | אחורה | Back |
| `learn.next` | הלאה | Next |
| `learn.finish` | סיום | Finish |
| `learn.nav` | ניווט בשיעור | Lesson navigation |
| `learn.guess` | נחשו קודם | Guess first |
| `learn.presses` | {{i}} מתוך {{n}} | {{i}} of {{n}} |
| `learn.source` | {{work}} {{ref}} | {{work}} {{ref}} |
| `learn.work.rambam` | רמב"ם, הלכות קידוש החודש | Rambam, Hilchot Kiddush HaChodesh |
| `learn.moladConvention` | זמן הלוח נקרא כזמן שמש ממוצע של ירושלים. | Calendar time is read as Jerusalem mean solar time. |
| `overlay.clock.title` | שעון החלקים | The chalakim clock |
| `overlay.clock.sign` | מולד החודש: יום {{day}}, {{h}} שעות, {{p}} חלקים | This month's molad: {{day}}, {{h}} hours, {{p}} chalakim |
| `overlay.clock.hands` | המחוג הזהוב: השעה מתוך 24. המחוג הדק: החלקים מתוך 1,080. | Gold hand: the hour of 24. Thin hand: the chalakim of 1,080. |
| `overlay.clock.month` | חודש אחד: 29 ימים, 12 שעות ו־793 חלקים | One month: 29 days, 12 hours and 793 chalakim |
| `overlay.daily.title` | מהלכים אמצעיים ביום אחד | Mean motion in one day |
| `overlay.daily.moon` | הלבנה | The Moon |
| `overlay.daily.sun` | השמש | The Sun |
| `overlay.daily.gain` | הלבנה מרוויחה | The Moon gains |
| `overlay.daily.lap` | ימים למעגל שלם | Days for a full lap |
| `overlay.oval.title` | מסלול הלבנה, בהגזמה | The Moon's path, exaggerated |
| `overlay.oval.fast` | מהר | fast |
| `overlay.oval.slow` | לאט | slow |
| `overlay.oval.note` | איור: הסגלגל האמיתי כמעט עגול. הצבע מראה את המהירות. | Illustration: the real oval is nearly round. The colour shows the speed. |
| `overlay.gaps.title` | המולד האמיתי פחות המולד, תש"ף–תשפ"ט | True new Moon minus molad, 5780–5789 |
| `overlay.gaps.axis` | כל עמודה חודש אחד. למטה: לפני המולד. למעלה: אחריו. | Each bar is one month. Down: before the molad. Up: after it. |
| `overlay.gaps.extremes` | עד {{before}} שעות לפני, ועד {{after}} שעות אחרי | Up to {{before}} hours before, and up to {{after}} hours after |
| `overlay.two.meanTitle` | פרקים ו'–י': האמצעי | Chapters 6–10: the mean |
| `overlay.two.mean` | הלוח הקבוע: המולד, הדחיות, שנים מעוברות. קצב שווה, אותו בכל חודש. | The fixed calendar: the molad, the dechiyot, the leap years. An even pace, the same every month. |
| `overlay.two.trueTitle` | פרקים י"א–י"ז: האמיתי | Chapters 11–17: the true |
| `overlay.two.true` | ראיית הלבנה: מקום השמש האמיתי, מקום הלבנה האמיתי, הרוחב, קשת הראייה. | Seeing the Moon: the true Sun, the true Moon, the latitude, the arc of vision. |
| `overlay.evenings.title` | שני ערבים | Two evenings |
| `overlay.evenings.age` | גיל הלבנה בשקיעה | Moon's age at sunset |
| `overlay.evenings.hours` | {{n}} שעות | {{n}} hours |
| `overlay.evenings.fromSun` | מרחק מן השמש באורך | From the Sun in longitude |
| `overlay.evenings.alt` | גובה בשקיעה | Height at sunset |
| `overlay.evenings.lag` | שוקעת אחרי השמש | Sets after the Sun |
| `overlay.evenings.minutes` | {{n}} דקות | {{n}} minutes |
| `overlay.evenings.seen` | נראית? | Seen? |
| `overlay.evenings.yes` | כן | Yes |
| `overlay.evenings.no` | לא | No |
| `overlay.season.title` | לבנה 12° לאורך דרך השמש | A Moon 12° along the Sun's road |
| `overlay.season.text` | הערב, לבנה 12° ממזרח לשמש לאורך דרכה, במרחקה הממוצע, עומדת בשקיעה בגובה {{alt}}°, כפי שנראית מירושלים. | Tonight, a Moon 12° east of the Sun along its road, at its mean distance, stands {{alt}}° high at sunset, seen from Jerusalem. |
| `overlay.season.north` | הלבנה הזאת במזלות גדי עד תאומים. | That Moon is in Capricorn through Gemini. |
| `overlay.season.south` | הלבנה הזאת במזלות סרטן עד קשת. | That Moon is in Cancer through Sagittarius. |
| `overlay.stations.title` | תחנות החשבון: ב' באייר ד'תתקל"ח | The stations of the calculation: 2 Iyar 4938 |
| `overlay.stations.north` | {{v}} צפון | {{v}} north |
| `overlay.stations.south` | {{v}} דרום | {{v}} south |
| `overlay.stations.s1` | אמצע השמש {{mean}}, ומקומה האמיתי {{true}}. | Mean Sun {{mean}}; true Sun {{true}}. |
| `overlay.stations.s2` | אמצע הלבנה בשעת הראייה {{mean}}; המרחק הכפול {{dbl}}; המסלול הנכון {{course}}°. | Mean Moon at the time of sighting {{mean}}; double elongation {{dbl}}; corrected course {{course}}°. |
| `overlay.stations.s3` | מקום הלבנה האמיתי {{true}}. | True Moon {{true}}. |
| `overlay.stations.s4` | הראש ב־{{node}}; רוחב הלבנה {{lat}}. | The head at {{node}}; the Moon's latitude {{lat}}. |
| `overlay.stations.s5` | אורך ראשון {{long1}}: הקשת שבין השמש ללבנה לאורך גלגל המזלות. | First longitude {{long1}}: the arc along the ecliptic from Sun to Moon. |
| `overlay.stations.s6` | שינוי המראה: העומד על פני הארץ רואה את הלבנה נמוכה יותר. אורך שני {{long2}}, רוחב שני {{lat2}}. | Parallax: standing on the Earth's surface, you see the Moon lower. Second longitude {{long2}}, second latitude {{lat2}}. |
| `overlay.stations.s7` | מעגל הלבנה {{circuit}}: אורך שלישי {{long3}}. מנת המזל {{adj4}}: אורך רביעי {{long4}}. | The Moon's circuit {{circuit}}: third longitude {{long3}}. The mazal's share {{adj4}}: fourth longitude {{long4}}. |
| `overlay.stations.s8` | מנת גובה המדינה, שני שלישים מן הרוחב הראשון, {{geo}}: קשת הראייה {{arc}}. | The share of the land's latitude, two thirds of the first latitude, {{geo}}: arc of vision {{arc}}. |
| `overlay.stations.s9` | קיצי הראייה: קשת {{arc}} ואורך ראשון {{long1}}. | The limits of sighting: arc {{arc}} and first longitude {{long1}}. |
| `overlay.stations.legend` | מה הסימנים בשמים | What the marks on the sky are |
| `overlay.stations.mark.meanSun` | השמש האמצעית שלו | His mean Sun |
| `overlay.stations.mark.trueSun` | השמש האמיתית שלו | His true Sun |
| `overlay.stations.mark.meanMoon` | הלבנה האמצעית שלו | His mean Moon |
| `overlay.stations.mark.trueMoon` | הלבנה האמיתית שלו | His true Moon |
| `overlay.stations.mark.head` | הראש | The head (rosh) |
| `overlay.stations.mark.moonLat` | הלבנה שלו, ברוחבה; הקשת הכתומה היא האורך הראשון שלו | His Moon, at its latitude; the orange arc is his first longitude |
| `overlay.rules.title` | הכללים המהירים | The quick rules |
| `overlay.rules.moonIn` | הלבנה במזלות | Moon in |
| `overlay.rules.never` | לא תיראה | Never seen |
| `overlay.rules.always` | תיראה בוודאי | Surely seen |
| `overlay.rules.north` | גדי עד תאומים | Capricorn to Gemini |
| `overlay.rules.south` | סרטן עד קשת | Cancer to Sagittarius |
| `overlay.rules.between` | האורך הראשון קובע. בין שני הגבולות יש להמשיך בחשבון. | The first longitude decides. Between the two limits, the calculation goes on. |
| `overlay.compare.title` | הרמב"ם והשמים של ימינו, הערב | The Rambam and the modern sky, tonight |
| `overlay.compare.rambam` | הרמב"ם | Rambam |
| `overlay.compare.modern` | היום | Modern |
| `overlay.compare.gap` | הפרש | Gap |
| `overlay.compare.sun` | השמש האמיתית | True Sun |
| `overlay.compare.moon` | הלבנה האמיתית | True Moon |
| `overlay.compare.note` | אורך על גלגל המזלות של התאריך, 20 דקות אחרי השקיעה בירושלים. | Longitude on the ecliptic of date, 20 minutes after sunset in Jerusalem. |
| `credits.open` | קרדיטים | Credits |
| `credits.title` | קרדיטים ורישיונות | Credits and licences |
| `credits.close` | סגירה | Close |
| `credits.intro` | הנתונים והתוכנה שהיישום בנוי מהם, כל אחד עם הרישיון שלו. כל קרדיט מובא בלשונו המקורית. | The data and software this app is built from, each with its licence. Each credit is given in its original words. |
| `credits.licence` | רישיון | licence |

## Lesson `00-prologue` (9)

| Key | Hebrew | English |
|---|---|---|
| `title` | העד | The Witness |
| `hilltop.say` | גבעה ליד ירושלים, בערב שאחרי כ"ט בניסן. השמש שקעה זה עתה. אם הלבנה החדשה תיראה הלילה, מחר ראש חודש. האם תמצאו אותה? | A hilltop near Jerusalem, on the evening after the 29th of Nisan. The Sun has just set. If the new Moon is seen tonight, tomorrow is Rosh Chodesh. Can you find it? |
| `find.say` | הביטו מערבה, נמוך מעל המקום שבו שקעה השמש. הקישו על הלבנה כשתמצאו אותה. | Look west, low over the place where the Sun went down. Tap the Moon when you find it. |
| `find.hint` | מעט מימין לזוהר הבהיר ביותר, כרוחב כף יד מעליו. | A little to the right of the brightest glow, about a hand's width up. |
| `find.alt` | הראו לי | Show me |
| `rise.say` | ראיתם אותה. זכרו בדיוק היכן. בית הדין ישאל. | You saw it. Remember exactly where. Beit Din will ask. |
| `ball.say` | הפס הדק שראיתם הוא זה: הלבנה, פחות מיום אחרי השמש. רק שפה דקה מחציה המואר פונה אלינו. | The sliver you saw is this: the Moon, less than a day past the Sun. Only a thin edge of its lit half faces us. |
| `out.say` | כל מה שכאן מונה זמן. חודשי התורה הולכים אחרי הלבנה הקטנה הזאת. | Everything out here keeps time. The months of the Torah follow this one small Moon. |
| `home.say` | חשבון הרמב"ם מסכים הלילה: אורך ראשון 10°36′, קשת הראייה 13°19′. הלבנה תיראה. לאן תרצו ללכת עכשיו? | The Rambam's reckoning agrees tonight: first longitude 10°36′, arc of vision 13°19′. The Moon will be seen. Where would you like to go next? |

## Lesson `01-month` (19)

| Key | Hebrew | English |
|---|---|---|
| `title` | החודש הוא הלבנה | The month is the Moon |
| `evenings.say` | בכל ערב, באותה שעה, הלבנה עומדת רחוק יותר במזרח ומתמלאת. בחודש הזה היא מתקדמת בין 13° ל־14½° בכל לילה. עברו מערב לערב. | Each evening at the same time, the Moon stands farther east and grows fuller. This month it steps between 13° and 14½° a night. Step through the evenings. |
| `evenings.button` | הערב הבא | Next evening |
| `half.say` | חצי הלבנה מואר תמיד בידי השמש. מן הארץ אנו רואים חלק גדול או קטן מן החצי המואר. זה כל סוד המופע. קדמו את הלבנה שבוע בכל פעם. | Half the Moon is always lit by the Sun. From the Earth we see more or less of that lit half. That is all a phase is. Move the Moon on a week at a time. |
| `half.button` | שבוע קדימה | One week on |
| `flags.say` | מולד: הלבנה עומדת על הקו שבין הארץ לשמש. נעצו שני דגלים, אחד אל כוכב רחוק ואחד אל השמש. כל אחד מהם הוא דרך לומר שהלבנה חזרה. | New Moon: the Moon sits on the line from the Earth to the Sun. Plant two flags, one toward a far star and one toward the Sun. Each is a way to say the Moon came back. |
| `flags.button` | נעצו את הדגלים | Plant the flags |
| `sidereal.say` | תנו לימים לרוץ. עצרו את השעון כשהלבנה חוזרת אל דגל הכוכב. ועכשיו הביטו: האם זה מולד? | Let the days run. Stop the clock when the Moon is back at the star flag. Then look: is it new Moon? |
| `sidereal.hint` | חכו שהלבנה תגיע אל דגל הכוכב הלבן, ואז לחצו על השהיה. | Watch the Moon reach the white star flag, then press pause. |
| `sidereal.alt` | עצרו בשבילי | Stop it for me |
| `synodic.say` | ב־27⅓ הימים האלה הארץ התקדמה כ־26° סביב השמש, ודגל השמש סב עמה. הלבנה צריכה עוד כ־2.2 ימים כדי להשיג את קו השמש: 29.53 ימים. | In those 27⅓ days the Earth went about 26° around the Sun, and the Sun flag turned with it. The Moon needs about 2.2 days more to catch the Sun's line: 29.53 days. |
| `synodic.hint` | תנו לשעון לרוץ עד שהלבנה שבה אל הקו שאל השמש, ואז עצרו. | Let the clock run until the Moon is back on the line to the Sun, then pause. |
| `synodic.alt` | קחו אותי אל המולד | Take it to new Moon |
| `daily.say` | הרמב"ם נותן את המהלכים היומיים: הלבנה 13°10′35″, השמש 59′8″. כך בכל יום הלבנה מרוויחה על השמש 12°11′27″. כמה ימים עד שתרוויח מעגל שלם? | The Rambam gives the daily motions: the Moon 13°10′35″, the Sun 59′8″. So each day the Moon gains 12°11′27″ on the Sun. How many days to gain a whole circle? |
| `daily.a` | כ־27⅓ ימים | About 27⅓ days |
| `daily.b` | כ־29½ ימים | About 29½ days |
| `daily.c` | כ־30½ ימים | About 30½ days |
| `daily.reveal` | 360° חלקי 12°11′27″ הם 29.53 ימים: כ־29½, בדיוק כמו שהראו השמים. | 360° divided by 12°11′27″ is 29.53 days: about 29½, just as the sky showed. |
| `chalakim.say` | מפגישה אחת של הלבנה והשמש עד הבאה: 29 ימים, 12 שעות ו־793 חלקים. עשרים ותשעה וחצי, ועוד מעט. המעט הזה בונה את כל הלוח. | From one meeting of the Moon and the Sun to the next: 29 days, 12 hours and 793 chalakim. Twenty-nine and a half, and a bit. That bit builds the whole calendar. |

## Lesson `02-molad` (12)

| Key | Hebrew | English |
|---|---|---|
| `title` | המולד | The molad |
| `hour.say` | בשעה 1,080 חלקים, ולכן חלק אחד הוא 3⅓ שניות. המספר 1,080 מתחלק בלי שארית ב־2, 3, 4, 5, 6, 8, 9 ו־10: חצי, שליש, רבע, כולם חלקים שלמים. | An hour has 1,080 chalakim, so one chelek is 3⅓ seconds. The number 1,080 divides evenly by 2, 3, 4, 5, 6, 8, 9 and 10: halves, thirds, quarters, all whole chalakim. |
| `add.say` | מולד תשרי תשפ"ז: שבת, 2 שעות, 1,063 חלקים, ז' ב' תתרס"ג. חודש, בלי השבועות השלמים, הוא א' י"ב תשצ"ג. הוסיפו אותו. מהו מולד חשוון? | The molad of Tishrei 5787 is Shabbat, 2 hours, 1,063 chalakim: 7-2-1063. A month, with the whole weeks dropped, is 1-12-793. Add it. What is the molad of Cheshvan? |
| `add.a` | א' ט"ו תשע"ו | 1-15-776 |
| `add.b` | ז' י"ד תשע"ו | 7-14-776 |
| `add.c` | א' י"ד תתנ"ו | 1-14-856 |
| `add.reveal` | א' ט"ו תשע"ו: יום ראשון, 15 שעות, 776 חלקים. אותו חיבור, שוב ושוב, נותן כל מולד שיהיה אי פעם. | 1-15-776: Sunday, 15 hours, 776 chalakim. The same addition, again and again, gives every molad there will ever be. |
| `baharad.say` | ספרו 71,563 חודשים אחורה מתשרי תשפ"ז ותגיעו לראש המניין: בהר"ד, יום שני, 5 שעות, 204 חלקים. | Count back 71,563 months from Tishrei 5787 and you reach the start of the count: BaHaRaD, day 2, 5 hours, 204 chalakim. |
| `drift.say` | הסמן הכסוף נע בקצב השווה של המולד. הלבנה האמיתית מקדימה אותו, מאחרת אחריו, וחוזרת. | The silver marker moves at the molad's even pace. The real Moon runs ahead of it, falls behind, and comes back. |
| `oval.say` | מסלול הלבנה סגלגל. קרוב לארץ היא רצה מהר, ורחוק ממנה לאט. גם קצב השמש משתנה במשך השנה. לכן הפגישה האמיתית נודדת סביב המולד. | The Moon's path is an oval. Near the Earth it runs fast, far away it runs slow. The Sun's pace changes through the year too. So the true meeting wanders around the molad. |
| `gaps.say` | בעשר השנים תש"ף עד תשפ"ט בא המולד האמיתי עד 15½ שעות לפני המולד, ועד 12 שעות אחריו. | In the ten years 5780 to 5789, the true new Moon came as much as 15½ hours before the molad, and as much as 12 hours after it. |
| `two.say` | לכן לרמב"ם שני חשבונות. פרקים ו' עד י' מונים את הלוח הקבוע לפי האמצעי. פרקים י"א עד י"ז מחשבים את המקום האמיתי, כדי לדעת אם הלבנה תיראה. | So the Rambam keeps two reckonings. Chapters 6 to 10 count the fixed calendar with the average, the emtza'i. Chapters 11 to 17 compute the true place, the amiti, to know whether the Moon will be seen. |

## Lesson `03-seeing` (19)

| Key | Hebrew | English |
|---|---|---|
| `title` | ראיית הלבנה | Seeing the crescent |
| `guess.say` | שני ערבים. 25 באפריל 2028: הלבנה בת 20½ שעות, 10° מן השמש לאורך דרך השמש. 30 באוקטובר 2027: בת 25 שעות, 13.3° לאורך הדרך. איזו לבנה תיראה? | Two evenings. 25 April 2028: the Moon is 20½ hours old, 10° from the Sun along the Sun's road. 30 October 2027: 25 hours old, 13.3° along the road. Which Moon will be seen? |
| `guess.spring` | 25 באפריל 2028 | 25 April 2028 |
| `guess.autumn` | 30 באוקטובר 2027 | 30 October 2027 |
| `guess.reveal` | רוב האנשים בוחרים בלבנה של אוקטובר, הבוגרת והרחבה. אבל הלבנה הצעירה של אפריל היא זו שנראית. | Most people choose the older, wider Moon of October. But the younger Moon of April is the one that is seen. |
| `spring.say` | 25 באפריל: בשקיעה הלבנה גבוהה 9.2° ושוקעת 52 דקות אחרי השמש. יש זמן לשמים להחשיך סביבה. | 25 April: at sunset the Moon stands 9.2° high and sets 52 minutes after the Sun. There is time for the sky to darken around it. |
| `autumn.say` | 30 באוקטובר: בוגרת ורחוקה יותר מן השמש, ובכל זאת גבוהה רק 2.8° בשקיעה. היא שוקעת 19 דקות אחרי השמש, עדיין בתוך הזוהר. | 30 October: older and farther from the Sun, yet only 2.8° high at sunset. It sets 19 minutes after the Sun, still inside the bright glow. |
| `steep.say` | הקו הזהוב הוא גלגל המזלות, דרך השמש; הלבנה הולכת סמוך לו. כשהלבנה מגדי עד תאומים, הדרך עולה בתלילות מן האופק המערבי. לבנה 12° מן השמש לאורכו גבוהה 8° עד 10°, כפי שנראה מכאן. | The gold line is the ecliptic, the Sun's road; the Moon keeps near it. With the Moon in Capricorn through Gemini, the road rises steeply from the western horizon. A Moon 12° along it from the Sun stands 8° to 10° high, seen from here. |
| `shallow.say` | כשהלבנה מסרטן עד קשת, הדרך שוכבת נמוך לאורך האופק. אותן 12° לאורך הדרך נותנות רק 5° עד 8° גובה. אותו מרחק מן השמש, גובה שונה מאוד. | With the Moon in Cancer through Sagittarius, the road lies low along the horizon. The same 12° along the road gives only 5° to 8° of height. Same distance from the Sun, very different height. |
| `latitude.say` | מסלול הלבנה עצמו נוטה 5° מגלגל המזלות. כשהלבנה מסרטן עד קשת, לבנה 12° לאורך הדרך גבוהה בממוצע 6°; 5° צפונה מן הדרך, 10°; 5° דרומה, פחות מ־3°. זהו הרוחב. | The Moon's own path tilts 5° to the ecliptic. With the Moon in Cancer through Sagittarius, a Moon 12° along the road stands 6° high on average; 5° north of the road, 10°; 5° south, under 3°. This is the latitude, the rochav. |
| `stations.say` | הדוגמה של הרמב"ם עצמו: הערב שבו מתחיל ב' באייר ד'תתקל"ח, 20 באפריל 1178 לפי הלוח היוליאני. עקבו אחרי חשבונו, תחנה אחר תחנה. | The Rambam's own example: the evening that begins 2 Iyar 4938, 20 April 1178 in the Julian calendar. Follow his calculation station by station. |
| `stations.button` | התחנה הבאה | Next station |
| `rules.say` | הכללים המהירים: כשהלבנה מגדי עד תאומים, אורך ראשון עד 9° לעולם אינו נראה, ומעל 15° תמיד נראה. מסרטן עד קשת החלון הוא 10° עד 24°. איזה חלון שייך לדרך התלולה? | The quick rules: with the Moon in Capricorn through Gemini, a first longitude up to 9° is never seen and over 15° always is. In Cancer through Sagittarius the window is 10° to 24°. Which window belongs to the steep road? |
| `rules.narrow` | 9° עד 15° | 9° to 15° |
| `rules.wide` | 10° עד 24° | 10° to 24° |
| `rules.reveal` | 9° עד 15°. כשהדרך תלולה, מרחק קטן יותר מן השמש כבר מרים את הלבנה מעל הזוהר. | 9° to 15°. Where the road is steep, a smaller distance from the Sun already lifts the Moon clear of the glow. |
| `compare.say` | השמש שלו עומדת כחצי מעלה לפני השמש של ימינו. הלבנה שלו בתוך מעלה אחת ברוב הערבים. הוא עצמו אומר שקירב במקום שאין בו כדי לשנות את התשובה. | His Sun stands about half a degree ahead of the modern Sun. His Moon is within a degree on most evenings. He says himself that he simplified where it does not change the answer. |
| `people.say` | החשבון אמר לבית הדין למה לצפות. אבל החודש לא התקדש בחשבון. הוא התקדש בידי אנשים שראו. נסו כל ערב במחשבון. | The calculation told Beit Din what to expect. But the month was not sanctified by arithmetic. It was sanctified by people who saw. Try any evening in the Calculator. |
| `people.button` | פתחו את המחשבון | Open the Calculator |
