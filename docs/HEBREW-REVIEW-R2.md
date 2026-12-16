# New Hebrew in phase R2 (the Rambam section, Unit D), for the owner's review

Every new user-facing Hebrew string of R2: 173 new, 0 changed (3 in the app's own locale files, 170 in the section's lazily loaded locale, `apps/web/src/modes/rambam/locales/he.json`). Key, Hebrew, English. The English is written fresh. Placeholders in braces are filled at run time with values computed by `packages/calendar` or `packages/rambam-model`.

Points to look at first:
- Punctuation: these strings use the Hebrew geresh and gershayim (׳ ״), as in רמב״ם, where some older app strings use ASCII quotes. Halacha references are written in letters by the code (for example י״ג, ב׳–ח׳).
- `rambam.header`, the line that says this is the Rambam's astronomy and not today's (also on the halachic list).
- `rambam.d.*.say`, the narration of the eight beats of Unit D.
- `rambam.label.*` and `rambam.card.*`, the names on the diagram: הגובה, השמש האמצעית, המקום האמיתי, המסלול, מנת המסלול.

| Where | Key | Hebrew | English |
|---|---|---|---|
| app | `calc.rambamFrame` | הערב הזה במסגרת של הרמב״ם עצמו | This evening in the Rambam's own frame |
| app | `mode.rambamLoading` | החלק של הרמב״ם נטען… | Loading the Rambam section… |
| app | `mode.rambam` | רמב״ם | Rambam |
| section | `rambam.title` | הלכות קידוש החודש, כפי שהרמב״ם מלמד אותן | Hilchot Kiddush HaChodesh, as the Rambam teaches it |
| section | `rambam.header` | זו התכונה של הרמב״ם כפי שהוא מלמד אותה בהלכות קידוש החודש, ולא התכונה של ימינו. שום דבר בחלק הזה אינו מדידה מודרנית. | This is the Rambam's astronomy as he teaches it in Hilchot Kiddush HaChodesh, not today's. Nothing in this section is a modern measurement. |
| section | `rambam.compare` | השוואת הערב הזה עם השמים הנמדדים (מחשבון) | Compare this evening with the measured sky (Calculator) |
| section | `rambam.home` | דף הבית של החלק | Section home |
| section | `rambam.units.title` | יחידות | Units |
| section | `rambam.units.chapters` | פרקים {{range}} | Chapters {{range}} |
| section | `rambam.units.coming` | בקרוב | coming |
| section | `rambam.units.beats` | {{count}} שלבים | {{count}} beats |
| section | `rambam.units.name.a` | על פי הראיה | By sight |
| section | `rambam.units.name.b` | הלוח הקבוע | The fixed calendar |
| section | `rambam.units.name.c` | התקופות | The tekufot |
| section | `rambam.units.name.d` | השמש | The Sun |
| section | `rambam.units.name.e` | הירח | The Moon |
| section | `rambam.units.name.f` | האם ייראה | Will it be seen |
| section | `rambam.units.name.g` | אחרי החשבון | After the calculation |
| section | `rambam.clock.title` | מניין הימים של החלק | The section's day count |
| section | `rambam.clock.explain` | החלק מונה ימים שלמים מן העיקר, תחילת ליל חמישי שיומו ג׳ בניסן ד׳תתקל״ח (יא, טז). הוא אינו משתמש בשעון של שאר היישום. | The section keeps its own count of whole days from the epoch, the evening that begins Thursday, 3 Nisan 4938 (11:16). It does not use the clock of the rest of the app. |
| section | `rambam.clock.n` | יום {{n}} מן העיקר | Day {{n}} from the epoch |
| section | `rambam.clock.evening` | תחילת ליל {{weekday}}, {{date}} | The evening that begins {{weekday}}, {{date}} |
| section | `rambam.clock.year` | שנה | Year |
| section | `rambam.clock.month` | חודש | Month |
| section | `rambam.clock.day` | יום | Day |
| section | `rambam.clock.go` | הצגת הערב הזה | Show this evening |
| section | `rambam.clock.bad` | אין תאריך עברי כזה. | There is no such Hebrew date. |
| section | `rambam.clock.before` | המניין של הרמב״ם מתחיל בג׳ בניסן ד׳תתקל״ח. יש לבחור בערב הזה או בערב מאוחר ממנו. | The Rambam's count starts on 3 Nisan 4938. Choose that evening or a later one. |
| section | `rambam.clock.prev` | ערב אחד אחורה | One evening back |
| section | `rambam.clock.next` | ערב אחד קדימה | One evening on |
| section | `rambam.clock.example` | דוגמת הרמב״ם לשמש: י״ד בתמוז ד׳תתקל״ח | The Rambam's example for the Sun: 14 Tammuz 4938 |
| section | `rambam.clock.weekday.0` | ראשון | Sunday |
| section | `rambam.clock.weekday.1` | שני | Monday |
| section | `rambam.clock.weekday.2` | שלישי | Tuesday |
| section | `rambam.clock.weekday.3` | רביעי | Wednesday |
| section | `rambam.clock.weekday.4` | חמישי | Thursday |
| section | `rambam.clock.weekday.5` | שישי | Friday |
| section | `rambam.clock.weekday.6` | שבת | Shabbat |
| section | `rambam.play.slider` | ערב בתוך השנה הזו | Evening within this year |
| section | `rambam.play.play` | הפעלה | Play |
| section | `rambam.play.pause` | עצירה | Pause |
| section | `rambam.play.rate` | מהירות | Speed |
| section | `rambam.play.rates.day` | ערב אחד בשנייה | one evening a second |
| section | `rambam.play.rates.month` | חודש בשנייה | a month a second |
| section | `rambam.play.rates.year` | שנה בשנייה | a year a second |
| section | `rambam.layers.title` | שכבות | Layers |
| section | `rambam.layers.mazalot` | גלגל המזלות | Circle of the mazalot |
| section | `rambam.layers.circles` | הגלגלים של הרמב״ם | The Rambam's circles |
| section | `rambam.layers.arcs` | החשבונות שלו כזוויות | His figures as angles |
| section | `rambam.layers.labels` | תוויות | Labels |
| section | `rambam.scale.true` | יחסים אמיתיים | True proportions |
| section | `rambam.scale.enlarged` | מוגדל | Enlarged |
| section | `rambam.scale.enlargedNote` | גלגל השמש מצויר רחוק מן המרכז פי שישה מן הגודל שמתאים ללוח של הרמב״ם. הזוויות שבארץ מצוירות אל השמש המוגדלת; התוויות שלהן עדיין נותנות את החשבון שלו. | The Sun's circle is drawn six times further off-centre than the size that fits the Rambam's table. Angles at the Earth are drawn to the enlarged Sun; their labels still give his figures. |
| section | `rambam.player.next` | הבא | Next |
| section | `rambam.player.back` | הקודם | Back |
| section | `rambam.player.step` | שלב {{i}} מתוך {{n}} | Beat {{i}} of {{n}} |
| section | `rambam.player.seeAll` | כל השלבים | See all beats |
| section | `rambam.player.stepByStep` | שלב אחר שלב | One beat at a time |
| section | `rambam.player.done` | סוף היחידה. היחידות הבאות, הירח והראייה, יבואו בשלבים מאוחרים יותר. | End of the unit. The next units, the Moon and the sighting, come in later phases. |
| section | `rambam.player.again` | להתחיל את היחידה מחדש | Start the unit again |
| section | `rambam.player.toHome` | חזרה לדף הבית של החלק | Back to the section home |
| section | `rambam.player.halacha` | לשון הרמב״ם | The Rambam's words |
| section | `rambam.player.notProofread` | עדיין לא הוגה מול הדפוס | Not yet proofread against the printed edition |
| section | `rambam.player.rendering` | באנגלית (תרגום חדש ליישום הזה) | In English (a fresh rendering for this app) |
| section | `rambam.player.thisEvening` | הערב הזה, לפי החשבון של הרמב״ם | This evening, by the Rambam's figures |
| section | `rambam.player.dragHint` | אפשר לגרור את השמש סביב הגלגל שלה כדי לבחור ערב אחר. נגיעה בכל גלגל, נקודה, זווית או מספר פותחת את הכרטיס שלו. | Drag the Sun round its circle to choose another evening. Tap any circle, point, angle or number for its card. |
| section | `rambam.player.attribution` | הנוסח העברי: העתקת משנה תורה בוויקיטקסט העברי (CC BY-SA 4.0), דרך הייצוא של ספריא; נוסח היסוד הוא דפוס ורשה–וילנא. | Hebrew text: Hebrew Wikisource transcription of the Mishneh Torah (CC BY-SA 4.0), via the Sefaria export; edition of record the Warsaw–Vilna print. |
| section | `rambam.player.read` | לקרוא את {{ref}} | Read {{ref}} |
| section | `rambam.predict.question` | במבט מן הארץ, היכן בגלגל שלה השמש נעה מהר ביותר בגלגל המזלות? | Seen from the Earth, where on its circle does the Sun move fastest along the mazalot? |
| section | `rambam.predict.prompt` | יש לבחור תשובה קודם; אחר כך החשבון מראה מה קורה. | Choose an answer first; then the calculation shows what happens. |
| section | `rambam.predict.choice.govah` | בגובה | At the govah |
| section | `rambam.predict.choice.opposite` | מול הגובה | Opposite the govah |
| section | `rambam.predict.choice.same` | בכל מקום באותה מהירות | The same everywhere |
| section | `rambam.predict.your` | התשובה שנבחרה: {{choice}}. | Your answer: {{choice}}. |
| section | `rambam.predict.reveal` | מול הגובה. השמש נעה בשווה סביב מרכז הגלגל שלה, ואותה קשת נראית גדולה יותר ממקום קרוב. לפי החשבון של הרמב״ם השמש האמיתית עוברת {{slow}} בעשרה ערבים סביב הגובה, ו־{{fast}} בעשרה ערבים סביב הנקודה שמולו; השמש האמצעית עוברת {{ten}} בשניהם. | Opposite the govah. The Sun moves evenly about the centre of its circle, and the same arc looks larger from nearer. By the Rambam's figures the true Sun moves {{slow}} in ten evenings around the govah and {{fast}} in ten evenings around the opposite point; the mean Sun moves {{ten}} in both. |
| section | `rambam.d.d1.title` | למה הוא מלמד את החשבון | Why he teaches the calculation |
| section | `rambam.d.d1.say` | הרמב״ם פותח בטעמיו. בית הדין היה מחשב אם יראה הירח החדש, וראוי לדעת את הדרך גם בזמן שאין בית דין קובע על פי הראייה. הוא גם אומר שבמקום שהקירוב אינו משנה אם יראה הירח, קירב בכוונה, כדי לקצר את החשבון. | The Rambam opens with his reasons. The court once calculated whether the new Moon could be seen, and the method deserves to be known even when no court fixes the month by sighting. He also says that where an approximation does not change whether the Moon is seen, he approximated on purpose, to keep the work short. |
| section | `rambam.d.d2.title` | הגלגל וחלוקתו | The circle and its divisions |
| section | `rambam.d.d2.say` | כל מקום נמנה בגלגל של {{circle}} מעלות, מתחילת מזל טלה, דרך שנים עשר המזלות, שלושים מעלות כל אחד. המעלה שישים חלקים והחלק שישים שניות; הלוח מונה בשניות, {{degree}} למעלה. בדוגמה שלו, ע׳ מעלות ל׳ חלקים מ׳ שניות הן במזל תאומים, {{example}} בתוכו; ש״כ מעלות הן במזל דלי, {{deli}} בתוכו. חיבור שעובר ש״ס משליך גלגל שלם; גרעון שהיה יורד מתחת לאפס מוסיף קודם ש״ס: ק׳ כ׳ ל׳ פחות ר׳ נ׳ מ׳ הם {{subtract}}. | Every place is counted round a circle of {{circle}} degrees, from the start of mazal Taleh, through the twelve mazalot of 30 degrees each. A degree has 60 minutes and a minute 60 seconds; the calendar counts in seconds, {{degree}} to a degree. His example, 70°30′40″, is in Te'omim, {{example}} into it; 320° is in Deli, {{deli}} into it. A sum that passes 360° drops a whole circle; a subtraction that would fall below zero first adds one: 100°20′30″ less 200°50′40″ is {{subtract}}. |
| section | `rambam.d.d3.title` | מהלך שווה בגלגל שאין הארץ באמצעו | Even motion on a circle the Earth is not at the centre of |
| section | `rambam.d.d3.say` | כל אחד נע בשווה בגלגל שלו, אבל הארץ אינה באמצע הגלגל הזה. כשמודדים אותו בגלגל המזלות, שהארץ באמצעו, אותו מהלך שווה פעמים יותר ופעמים פחות מיום ליום. המהלך השווה הוא המקום האמצעי; המקום בגלגל המזלות הוא המקום האמיתי. הרמב״ם אינו נותן את שיעור ההרחקה. הרחקה של ב׳ חלקים ד׳ שניות מ״ה שלישיות מתוך ס׳, של אל־בתאני, מחזירה את הלוח שלו בהלכה יג, ד בתוך {{fit}} של חלק, והמנה הגדולה שלה {{greatest}} מול {{table}} שלו. | Each body moves evenly on its own sphere, but the Earth is not at that sphere's centre. Measured against the circle of the mazalot, whose centre is the Earth, the same even motion is sometimes more and sometimes less from day to day. The even motion is the mean place; the place in the mazalot is the true place. The Rambam gives no size for the offset. An offset of 2;04,45 parts of 60, al-Battani's, reproduces his table of 13:4 to within {{fit}} of a minute, and its greatest equation is {{greatest}} against his {{table}}. |
| section | `rambam.d.d4.title` | העיקר והמקום | The epoch and the place |
| section | `rambam.d.d4.say` | המניין מתחיל בתחילת ליל חמישי שיומו ג׳ בניסן ד׳תתקל״ח, שנה {{cycleYear}} במחזור {{cycle}}. הערב הזה הוא יום {{epochN}} במניין של החלק; הלוח מונה אותו {{eday}} מתחילתו. החשבון בנוי על ירושלים ועל המקומות שסביבה עד ששה או שבעה ימים, בכמו ל״ב מעלות מצפון לקו השווה. הדוגמה שלו לשמש, תחילת ליל שבת י״ד בתמוז באותה שנה, היא יום {{exampleN}}. | The count starts at the beginning of the night of Thursday whose day is 3 Nisan 4938, year {{cycleYear}} of cycle {{cycle}}. That evening is day {{epochN}} of the section's count; the calendar numbers it {{eday}} from its own start. The calculation is built for Jerusalem and the places within six or seven days of it, about 32 degrees north of the equator. His example for the Sun, the night of Shabbat, 14 Tammuz of the same year, is day {{exampleN}}. |
| section | `rambam.d.d5.title` | סימני מהלך השמש האמצעי | The mean Sun's rows |
| section | `rambam.d.d5.say` | השמש האמצעית עוברת {{day}} ביום. הרמב״ם נותן סימנים לעשרה ימים ({{ten}}), למאה יום ({{hundred}}), לאלף יום ({{thousand}}) ולעשרת אלפים יום ({{tenThousand}}), אחרי השלכת הגלגלים השלמים, ולכ״ט יום ({{month}}), הימים מליל הראייה עד ליל הראייה הבא. כל מניין ימים מורכב מן הסימנים האלה; השורה שלמטה מחברת אותם לערב שעל החוגה. | The mean Sun moves {{day}} in a day. The Rambam gives rows for 10 days ({{ten}}), 100 days ({{hundred}}), 1,000 days ({{thousand}}) and 10,000 days ({{tenThousand}}), with whole circles removed, and one for 29 days ({{month}}), the days from one night of sighting to the next. Any count of days is made up of these rows; the line below adds them for the evening on the dial. |
| section | `rambam.d.d6.title` | גובה השמש | The govah |
| section | `rambam.d.d6.say` | נקודה אחת בגלגל השמש היא המקום שבו השמש רחוקה ביותר מן הארץ: הגובה. גם היא נעה קדימה לאט: {{ten}} בעשרה ימים, {{hundred}} במאה, {{thousand}} באלף ו־{{tenThousand}} בעשרת אלפים. הרמב״ם אומר בכל שבעים שנה בקירוב מעלה אחת; לפי הסימנים שלו זו מעלה אחת בכ־{{years}} שנים. בעיקר הייתה השמש האמצעית ב־{{sunEpoch}} ממזל טלה והגובה ב־{{apogeeEpoch}}, שהם {{apogeeWithin}} במזל תאומים. הוספת סימן מאה הימים על העיקר נותנת את השמש האמצעית שלו לי״ד בתמוז, {{exampleMean}}. | One point of the Sun's sphere is where the Sun is farthest from the Earth: the govah. It moves forward slowly: {{ten}} in 10 days, {{hundred}} in 100, {{thousand}} in 1,000 and {{tenThousand}} in 10,000. The Rambam says about one degree in seventy years; at the rate of his rows it is one degree in about {{years}} years. At the epoch the mean Sun stood at {{sunEpoch}} of Taleh and the govah at {{apogeeEpoch}}, which is {{apogeeWithin}} into Te'omim. Adding the 100 days' row to the epoch gives his mean Sun for 14 Tammuz, {{exampleMean}}. |
| section | `rambam.d.d7.title` | המסלול, מנת המסלול והמקום האמיתי | The course, its equation and the true Sun |
| section | `rambam.d.d7.say` | המסלול הוא מקום השמש האמצעי פחות מקום הגובה. מעגלים אותו למעלות שלמות וקוראים את מנתו בלוח שבהלכה יג, ד. בין שתי שורות מחלקים את ההפרש לפי המעלות: מסלול של ס״ה מעלות נותן {{eq65}} ושל ס״ז נותן {{eq67}}. פחות מק״פ גורעים את המנה מן האמצעי; יותר על ק״פ מוסיפים אותה, וקוראים את הלוח בש״ס פחות המסלול: ר׳ מעלות נותן {{eq200}} וש׳ מעלות נותן {{eq300}}. היוצא הוא המקום האמיתי. | The course is the mean Sun less the govah. Round it to a whole degree and read its equation in the table of 13:4. Between two rows, share the difference by degrees: a course of 65° gives {{eq65}} and 67° gives {{eq67}}. Below 180° subtract the equation from the mean Sun; above 180°, add it, reading the table at 360° less the course: 200° gives {{eq200}} and 300° gives {{eq300}}. The result is the true Sun. |
| section | `rambam.d.d8.title` | הדוגמה שלו: י״ד בתמוז ד׳תתקל״ח | His example: 14 Tammuz 4938 |
| section | `rambam.d.d8.say` | לתחילת ליל שבת י״ד בתמוז ד׳תתקל״ח, יום {{n}}: השמש האמצעית {{meanSun}} והגובה {{apogee}}, ולכן המסלול {{course}}, ובעיגול {{courseDeg}} מעלות. מנתו {{equation}}, וגורעים אותה כי המסלול פחות מק״פ, והמקום האמיתי {{trueSun}}: במזל סרטן, {{within}} בתוכו, מה שהרמב״ם כותב בט״ו מעלות בו פחות ל״ה שניות. בהלכה יג, ט ההעתקה מדפיסה כ״ח שניות בשמש האמצעית; בהלכה יב, ב ובלוח הן כ״ה. | For the night of Shabbat, 14 Tammuz 4938, day {{n}}: the mean Sun is {{meanSun}} and the govah {{apogee}}, so the course is {{course}}, rounded to {{courseDeg}}°. Its equation is {{equation}}, subtracted because the course is under 180°, and the true Sun is {{trueSun}}: in Sartan, {{within}} into it, which the Rambam writes as 15 degrees less 35 seconds. In 13:9 the transcription prints 28″ for the mean Sun's seconds; 12:2 and the calendar have 25″. |
| section | `rambam.line.mazal` | המקום האמיתי {{trueSun}} = {{sign}}, {{within}} בתוכו | True Sun {{trueSun}} = {{sign}}, {{within}} into it |
| section | `rambam.line.meanTrue` | השמש האמצעית {{mean}} · המקום האמיתי {{true}} · ההפרש {{eq}} | Mean Sun {{mean}} · true Sun {{true}} · they differ by {{eq}} |
| section | `rambam.line.dayCount` | יום {{n}} = תחילת ליל {{weekday}}, {{date}} | Day {{n}} = the evening that begins {{weekday}}, {{date}} |
| section | `rambam.line.rows` | השמש האמצעית: {{sum}} = {{mean}} | Mean Sun: {{sum}} = {{mean}} |
| section | `rambam.line.rowPart` | {{count}} × {{period}} ימים | {{count}} × {{period}} days |
| section | `rambam.line.epochPart` | העיקר {{epoch}} | epoch {{epoch}} |
| section | `rambam.line.apogee` | הגובה: {{epoch}} + {{n}} × 9‴ = {{apogee}} | Govah: {{epoch}} + {{n}} × 9‴ = {{apogee}} |
| section | `rambam.line.course` | המסלול: {{mean}} − {{apogee}} = {{course}} ← {{courseDeg}}° ← מנה {{eq}} | Course: {{mean}} − {{apogee}} = {{course}} → {{courseDeg}}° → equation {{eq}} |
| section | `rambam.line.true` | המקום האמיתי: {{mean}} {{op}} {{eq}} = {{true}} | True Sun: {{mean}} {{op}} {{eq}} = {{true}} |
| section | `rambam.mazal.0` | טלה | Taleh |
| section | `rambam.mazal.1` | שור | Shor |
| section | `rambam.mazal.2` | תאומים | Te'omim |
| section | `rambam.mazal.3` | סרטן | Sartan |
| section | `rambam.mazal.4` | אריה | Aryeh |
| section | `rambam.mazal.5` | בתולה | Betulah |
| section | `rambam.mazal.6` | מאזנים | Moznayim |
| section | `rambam.mazal.7` | עקרב | Akrav |
| section | `rambam.mazal.8` | קשת | Keshet |
| section | `rambam.mazal.9` | גדי | Gedi |
| section | `rambam.mazal.10` | דלי | Deli |
| section | `rambam.mazal.11` | דגים | Dagim |
| section | `rambam.label.earth` | הארץ | Earth |
| section | `rambam.label.taleh` | תחילת טלה | Start of Taleh |
| section | `rambam.label.centre` | המרכז | Centre |
| section | `rambam.label.govah` | הגובה | Govah |
| section | `rambam.label.meanSun` | השמש האמצעית | Mean Sun |
| section | `rambam.label.trueSun` | המקום האמיתי | True Sun |
| section | `rambam.label.course` | המסלול | Course |
| section | `rambam.label.equation` | מנת המסלול | Equation |
| section | `rambam.card.close` | סגירה | Close |
| section | `rambam.card.halacha` | הלכה {{ref}} | Halacha {{ref}} |
| section | `rambam.card.who` | מי אומר את זה | Who states it |
| section | `rambam.card.sizes` | שיעורים וגבולות | Sizes and limits |
| section | `rambam.card.value` | בערב הזה: {{value}} | This evening: {{value}} |
| section | `rambam.card.readHalacha` | לקרוא את ההלכה | Read the halacha |
| section | `rambam.card.earth.name` | הארץ | The Earth |
| section | `rambam.card.earth.text` | באמצע גלגל המזלות. מקום אמיתי הוא הכיוון מכאן. | At the centre of the circle of the mazalot. A true place is the direction from here. |
| section | `rambam.card.earth.who` | הרמב״ם, יא, יד | The Rambam, 11:14 |
| section | `rambam.card.mazalot.name` | גלגל המזלות | The circle of the mazalot |
| section | `rambam.card.mazalot.text` | הגלגל שסביב הארץ שבו נמנה כל מקום: ש״ס מעלות מתחילת טלה, שנים עשר מזלות של שלושים מעלות. | The circle round the Earth on which every place is counted: 360 degrees from the start of Taleh, twelve mazalot of 30 degrees. |
| section | `rambam.card.mazalot.who` | הרמב״ם, יא, ז–ט ויא, יד | The Rambam, 11:7–9 and 11:14 |
| section | `rambam.card.mazalot.sizes` | לגודל שבו הוא מצויר אין משמעות. | Its drawn size carries no meaning. |
| section | `rambam.card.eccentric.name` | גלגל השמש | The Sun's sphere |
| section | `rambam.card.eccentric.text` | השמש נעה בשווה בגלגל הזה. הוא מקיף את העולם, אבל הארץ אינה באמצעו. | The Sun moves evenly on this circle. It surrounds the world, but the Earth is not at its centre. |
| section | `rambam.card.eccentric.who` | הרמב״ם, יא, יג–טו | The Rambam, 11:13–15 |
| section | `rambam.card.eccentric.sizes` | ההרחקה ב׳ ד׳ מ״ה חלקים מתוך ס׳, מאל־בתאני; היא מחזירה את הלוח שבהלכה יג, ד בתוך חלק אחד. | Offset 2;04,45 parts of 60, from al-Battani; it reproduces the table of 13:4 to within 1′. |
| section | `rambam.card.centre.name` | מרכז גלגל השמש | The centre of the Sun's sphere |
| section | `rambam.card.centre.text` | הנקודה שסביבה מהלך השמש שווה. השמש האמצעית היא הכיוון מכאן. הרמב״ם אומר רק שאין זו הארץ. | The point about which the Sun's motion is even. The mean Sun is the direction from here. The Rambam says only that it is not the Earth. |
| section | `rambam.card.centre.who` | שהוא אינו בארץ: הרמב״ם, יא, יג | That it is off the Earth: the Rambam, 11:13 |
| section | `rambam.card.centre.sizes` | מרחקו מן הארץ, ב׳ ד׳ מ״ה חלקים מתוך ס׳: אל־בתאני. הכיוון אליו הוא כיוון הגובה. | Its distance from the Earth, 2;04,45 parts of 60: al-Battani. The direction toward it is the govah's. |
| section | `rambam.card.govah.name` | הגובה | The govah |
| section | `rambam.card.govah.text` | הנקודה בגלגל השמש שהיא הרחוקה ביותר מן הארץ. היא נעה קדימה שנייה וחצי בעשרה ימים. | The point of the Sun's sphere farthest from the Earth. It moves forward 1½″ in ten days. |
| section | `rambam.card.govah.who` | הרמב״ם, יב, ב | The Rambam, 12:2 |
| section | `rambam.card.govah.sizes` | מקומה ומהירותה הם של הלוח. | Its place and its rate are the calendar's. |
| section | `rambam.card.sunBody.name` | השמש בגלגל שלה | The Sun on its circle |
| section | `rambam.card.sunBody.text` | מצוירת במקום שהבנייה נותנת לה, מן המקום האמצעי, בגודל שמתאים ללוח. הערב היא עומדת {{closure}} מן הקו של המקום האמיתי שלו. | Drawn where the construction puts it, from the mean place, at the size that fits the table. Tonight it stands {{closure}} from the line of his true Sun. |
| section | `rambam.card.sunBody.textEnlarged` | מצוירת בגלגל המוגדל, ולכן היא רחוקה מן הקו של המקום האמיתי שלו בכוונה. | Drawn on the enlarged circle, so it stands away from the line of his true Sun on purpose. |
| section | `rambam.card.sunBody.who` | הרמב״ם, יא, יג–טו ויג, א–ב | The Rambam, 11:13–15 and 13:1–2 |
| section | `rambam.card.sunBody.sizes` | השיעורים כמו בגלגל השמש. | Sizes as for the Sun's sphere. |
| section | `rambam.card.meanSun.name` | השמש האמצעית | The mean Sun |
| section | `rambam.card.meanSun.text` | הכיוון של המהלך השווה: הקו מן המרכז אל השמש, ואותו כיוון מן הארץ. | The direction of the even motion: the radius from the centre to the Sun, and the same direction from the Earth. |
| section | `rambam.card.meanSun.who` | החשבון של הלוח, יב, א–ב | The calendar's figure, 12:1–2 |
| section | `rambam.card.trueSun.name` | המקום האמיתי | The true Sun |
| section | `rambam.card.trueSun.text` | השמש האמצעית אחרי תיקון המנה: המקום שבו השמש נמצאת בגלגל המזלות. | The mean Sun corrected by the equation: where the Sun is in the mazalot. |
| section | `rambam.card.trueSun.who` | החשבון של הלוח, יג, ב | The calendar's figure, 13:2 |
| section | `rambam.card.course.name` | מסלול השמש | The course |
| section | `rambam.card.course.text` | מקום השמש האמצעי פחות מקום הגובה: הזווית שבמרכז מן הגובה אל השמש. מעגלים אותו למעלות שלמות לפני שקוראים את הלוח. | The mean Sun less the govah: the angle at the centre from the govah to the Sun. It is rounded to a whole degree before the table is read. |
| section | `rambam.card.course.who` | החשבון של הלוח, יג, א | The calendar's figure, 13:1 |
| section | `rambam.card.equation.name` | מנת המסלול | The equation of the course |
| section | `rambam.card.equation.text` | הזווית שבארץ בין השמש האמצעית למקום האמיתי, מן הלוח שבהלכה יג, ד. היא לעולם אינה יותר ממעלה אחת ונ״ט חלקים. | The angle at the Earth between the mean and the true Sun, read from the table of 13:4. It is never more than 1°59′. |
| section | `rambam.card.equation.textEnlarged` | מצוירת אל השמש המוגדלת, ולכן הזווית המצוירת גדולה משלו. התווית שלה עדיין החשבון שלו. | Drawn to the enlarged Sun, so the angle drawn is larger than his. Its label is still his figure. |
| section | `rambam.card.equation.who` | החשבון של הלוח, יג, ב–ח | The calendar's figure, 13:2–8 |
| section | `rambam.tag.rambam` | חשבון הרמב״ם | The Rambam's calculation |
| section | `rambam.tag.model` | מודל | Model |
| section | `rambam.tag.illustration` | המחשה | Illustration |
| section | `rambam.tag.list` | מה קובע את התגים | What sets the tags |
| section | `rambam.why.figures` | החשבונות של הרמב״ם, מן הלוח, והזוויות שמצוירות בדיוק בשיעורים האלה | the Rambam's figures, from the calendar, and the angles drawn at exactly those figures |
| section | `rambam.why.mazalot` | גלגל המזלות, מצויר בגודל שהיישום בחר | the circle of the mazalot, drawn at a size of the app's choice |
| section | `rambam.why.eccentric` | גלגל השמש שאין הארץ באמצעו (הרמב״ם, יא, יג), וההרחקה מאל־בתאני | the Sun's sphere off the Earth (the Rambam, 11:13), its offset from al-Battani |
| section | `rambam.why.govah` | הגובה כנקודה בגלגל הזה (הרמב״ם, יב, ב) | the govah as a point of that sphere (the Rambam, 12:2) |
| section | `rambam.why.sunBody` | השמש מצוירת בגלגל שלה לפי הבנייה | the Sun drawn on its circle by the construction |
| section | `rambam.why.enlarged` | גלגל השמש מצויר רחוק מן המרכז פי שישה: לשם הבהירות, לא בקנה מידה | the Sun's circle drawn six times off-centre: drawn for clarity, not to scale |


## Changed or new after the R2 audit (16 December 2026)

| where | key | Hebrew | English |
|---|---|---|---|
| section | `rambam.predict.reveal` | מול הגובה. השמש נעה בשווה סביב מרכז הגלגל שלה, ואותה קשת נראית גדולה יותר ממקום קרוב. לפי החשבון של הרמב״ם, בעשרה ערבים שבהם המסלול עובר משנ״ה מעלות עד ה׳ מעלות, סביב הגובה, השמש האמיתית עוברת {{slow}}; בעשרה ערבים שבהם הוא עובר מקע״ה מעלות עד קפ״ה מעלות, סביב הנקודה שמולו, היא עוברת {{fast}}. השמש האמצעית עוברת {{ten}} בשניהם. | Opposite the govah. ... By the Rambam's figures, over ten evenings in which the course runs from 355° to 5°, around the govah, the true Sun moves {{slow}}; over ten in which it runs from 175° to 185°, around the opposite point, it moves {{fast}}. The mean Sun moves {{ten}} in both. |
| section | `rambam.line.course` | המסלול: {{mean}} − {{apogee}} = {{course}} ← {{courseDeg}} ← מנה {{eq}} | The degree sign now comes with the number, so it is drawn on the correct side in Hebrew ("19°", not "°19"). |
| section | `rambam.why.figuresEnlarged` | החשבונות של הרמב״ם, מן הלוח; בהגדלה המנה והמקום האמיתי מצוירים אל השמש המוזזת, ולכן הזוויות האלה גדולות משלו | the Rambam's figures, from the calendar; enlarged, the equation and the true Sun are drawn to the moved Sun, so those angles are larger than his |
| section | dates in the day count | י״ד בתמוז ד׳תתקל״ח (was י"ד בתמוז תתקל"ח) | The year now carries its thousands and the section's geresh and gershayim. Day 2,000,000 reads י׳תי״ד. |

Two questions from the audit:

1. **"הלוח".** The section uses it for the app's calendar engine ("הלוח מונה בשניות", "החשבון של הלוח", "מקומה ומהירותה הם של הלוח") and for the Rambam's table ("הלוח שבהלכה יג, ד"), sometimes in one beat. A reader will take both for the table. Suggested: "החשבון" or "חשבון היישום" for the engine, and keep "הלוח" for his table. Your choice.
2. **2;04,45.** Beat d3 writes "ב׳ חלקים ד׳ שניות מ״ה שלישיות מתוך ס׳"; the cards write "ב׳ ד׳ מ״ה חלקים מתוך ס׳". In the Rambam's usage חלקים are minutes, so the first reads as 2′04″45‴. Which one wording should both use?
