# Hebrew review, phase R5 (Rambam section)

New Hebrew strings in R5, Units B and C (chapters 6–10: the fixed calendar and the tekufot), for the owner. Approve each, or write the change beside it.

Every figure that comes from the calendar is a placeholder, shown in digits as the Rambam's signs are read (days-hours-parts, or weekday-hours-parts for a molad or a tekufah). The renderings of chapters 6–10 are English only; the Hebrew interface shows the Rambam's own text.

Points to look at first:
1. Where the English says "a quarter day over 365 days", the Hebrew says "ימים שלמים ורביע": the beats type no figure, and the year itself is shown from the calendar (`rambam.b.b2.say`, `b5`, `c1`, `card.tShmuel.text`).
2. `rambam.predictTekufah.reveal` says the printed text of ט, ה has the tekufah of Tevet in ליל ז׳ and the arithmetic gives ליל ו׳ (HALACHIC-REVIEW-R5 point 1).
3. Year types: חסרים, כסדרן, שלמים (`rambam.cal.type.*`), as 8:6.
4. Gate names are the main app's own (`calc.dechiyah.*`, lesson 8), reused unchanged by the gates panel.
5. `rambam.cal.go` is "הצגת השנה" for the year field (the section's day field keeps "הצגת הערב").

### New (121)

| key | Hebrew | English |
|---|---|---|
| `rambam.layers.months` | ראשי חודשים | New months |
| `rambam.layers.ada` | התקופות של רב אדא | Rav Ada's tekufot |
| `rambam.layers.trueTekufah` | תקופת השמש האמיתית (י, ז) | The true Sun's tekufah (10:7) |
| `rambam.card.weekRing.name` | השבוע | The week |
| `rambam.card.weekRing.text` | שבעת ימי השבוע כמעגל, כל יום מתחיל בערב, ראשון למעלה, וסימן כל שש שעות. מולד עומד ביומו, בשעתו ובחלקו. | The seven days of the week as a circle, each beginning at evening, Sunday at the top, with a tick every six hours. A molad stands at its weekday, hour and part. |
| `rambam.card.weekRing.who` | הרמב״ם, ו, ב ו־ו, ט | The Rambam, 6:2 and 6:9 |
| `rambam.card.molad.name` | המולד | The molad |
| `rambam.card.molad.text` | קיבוץ הירח והחמה במהלכם האמצעי (ו, א), ביום בשבוע, בשעות מן הערב ובחלקים. | The meeting of the Moon and the Sun by their mean motion (6:1), at its weekday, hours from the evening and parts. |
| `rambam.card.molad.who` | הרמב״ם, ו, ג ו־ו, ו | The Rambam, 6:3 and 6:6 |
| `rambam.card.moladStep.name` | שארית חודש | A month's remainder |
| `rambam.card.moladStep.text` | מה שחודש אחד מוסיף על המולד אחרי שמשליכים שבועות שלמים: הצעד ממולד למולד. | What one month adds to the molad once whole weeks are cast out: the step from one molad to the next. |
| `rambam.card.moladStep.who` | הרמב״ם, ו, ה–ו | The Rambam, 6:5–6 |
| `rambam.card.baharad.name` | בהר״ד | BaHaRaD |
| `rambam.card.baharad.text` | המולד הראשון, של שנת היצירה, בליל שני. ממנו מתחיל כל חשבון המולד. | The first molad, of the year of the creation, on the night of Monday. Every reckoning of the molad begins from it. |
| `rambam.card.baharad.who` | הרמב״ם, ו, ח ו־ו, יג | The Rambam, 6:8 and 6:13 |
| `rambam.card.cycleWheel.name` | מחזור של תשע עשרה שנה | The cycle of nineteen years |
| `rambam.card.cycleWheel.text` | תשע עשרה שנה, שבע מהן מעוברות. במרכז שם המחזור והשנה שעל הגלגל. | Nineteen years, seven of them leap years. The centre names the cycle and the year on the ring. |
| `rambam.card.cycleWheel.who` | הרמב״ם, ו, י–יג | The Rambam, 6:10–13 |
| `rambam.card.leapYear.name` | שנה מעוברת | A leap year |
| `rambam.card.leapYear.text` | שנה של שלושה עשר חודשים. הגלגל מסמן את שבע השנים המעוברות של המחזור. | A year of thirteen months. The wheel shades the seven leap years of the cycle. |
| `rambam.card.leapYear.who` | הרמב״ם, ו, יא | The Rambam, 6:11 |
| `rambam.card.gates.name` | הדחיות | The gates |
| `rambam.card.gates.text` | ארבעת הכללים שמזיזים את ראש השנה מיום מולד תשרי. | The four rules that move Rosh Hashanah from the day of the molad of Tishrei. |
| `rambam.card.gates.who` | הרמב״ם, ז, א–ו | The Rambam, 7:1–6 |
| `rambam.card.monthTicks.name` | ראשי החודשים | The new months |
| `rambam.card.monthTicks.text` | היום הראשון של כל חודש עברי בשנה שמתקופת ניסן של שמואל, על אותו גלגל. | The first day of each Hebrew month in the year from Shmuel's tekufah of Nisan, on the same ring. |
| `rambam.card.monthTicks.who` | הלוח הקבוע, ח, ד–ו | The fixed calendar, 8:4–6 |
| `rambam.card.tShmuel.name` | תקופת שמואל | Shmuel's tekufah |
| `rambam.card.tShmuel.text` | התקופות לפי שנה של ימים שלמים ורביע: ניסן בראש הגלגל, ואחריה תמוז, תשרי וטבת ברביע שנה זו מזו. | The tekufot by a year of a quarter day over its whole days: Nisan at the top of the ring, then Tammuz, Tishrei and Tevet a quarter of the year apart. |
| `rambam.card.tShmuel.who` | שמואל, כפי שהרמב״ם מביא, ט, א–ד | Shmuel, as the Rambam gives it, 9:1–4 |
| `rambam.card.tAda.name` | תקופת רב אדא | Rav Ada's tekufah |
| `rambam.card.tAda.text` | התקופות לפי השנה הקצרה של י, א, מצוירות על הגלגל של שמואל ברגעים שלהן. | The tekufot by the shorter year of 10:1, drawn on Shmuel's ring at their own moments. |
| `rambam.card.tAda.who` | רב אדא, כפי שהרמב״ם מביא, י, א–ה | Rav Ada, as the Rambam gives it, 10:1–5 |
| `rambam.card.tGap.name` | בין שתי התקופות | Between the two tekufot |
| `rambam.card.tGap.text` | הימים שבין תקופת ניסן של שמואל לזו של רב אדא בשנה הזאת. שנתו של רב אדא קצרה יותר, ולכן תקופתו מקדימה מול של שמואל בכל שנה. | The days between Shmuel's tekufah of Nisan and Rav Ada's in this year. Rav Ada's year is the shorter, so his tekufah moves earlier against Shmuel's each year. |
| `rambam.card.tGap.who` | הרמב״ם, י, ו | The Rambam, 10:6 |
| `rambam.card.tTrue.name` | תקופת השמש האמיתית | The true Sun's tekufah |
| `rambam.card.tTrue.text` | היכן נופלת תקופת ניסן לפי מקום השמש האמיתי: כשני ימים קודם שתי התקופות המחושבות, בזמנו של הרמב״ם. מסומנת שני ימים קודם המוקדמת; הוא אינו נותן שיעור מדויק יותר. | Where the tekufah of Nisan falls by the Sun's true place: about two days before both reckoned tekufot, in the Rambam's time. Marked at two days before the earlier one; he gives no closer figure. |
| `rambam.card.tTrue.who` | הרמב״ם, י, ז | The Rambam, 10:7 |
| `rambam.why.calFigures` | המולד, השאריות וראש השנה של הלוח הקבוע, מן הלוח, וכל מולד מצויר בדיוק ביומו, בשעתו ובחלקו | the molad, the remainders and Rosh Hashanah of the fixed calendar, from the calendar, each molad placed at exactly its weekday, hour and part |
| `rambam.why.tekFigures` | התקופות של שמואל ושל רב אדא, מן הלוח, וכל אחת מצוירת בדיוק ברגעה בשנה | the tekufot of Shmuel and Rav Ada, from the calendar, each placed at exactly its moment in the year |
| `rambam.why.monthTicks` | ראשי החודשים של הלוח הקבוע, על אותו גלגל | the new months of the fixed calendar, on the same ring |
| `rambam.why.trueTekufah` | תקופת השמש האמיתית, שהרמב״ם שם כשני ימים קודם שתיהן (י, ז), מסומנת בשני ימים | the true Sun's tekufah, which the Rambam puts about two days before both (10:7), marked at two days |
| `rambam.b.b1.title` | השעה, חלקיה והחודש | The hour, its parts, and the month |
| `rambam.b.b1.say` | ביום {{hours}} שעות, ובכל שעה {{parts}} חלקים. מקיבוץ אמצעי אחד של הירח והחמה עד הבא, המולד, יש {{month}}: ימים, שעות וחלקים, בדרך שהרמב״ם כותב שיעור כזה. הלוח הקבוע הולך אחר החודש האמצעי הזה, לא אחר הקיבוץ האמיתי. | The day has {{hours}} hours, and each hour {{parts}} parts. From one mean meeting of the Moon and the Sun to the next, the molad, is {{month}}: days, hours and parts, written as the Rambam writes such a span. The fixed calendar follows this mean month, not the true meeting. |
| `rambam.b.b2.title` | שנות הלבנה ושאריותיהן | The years of the Moon and their remainders |
| `rambam.b.b2.say` | שנים עשר חודשים הם {{twelve}} ושלושה עשר הם {{thirteen}}. שנת החמה של ימים שלמים ורביע היא {{sunYear}}, ארוכה משנים עשר חודשים ב־{{over}}. כשמשליכים שבועות שלמים, החודש משאיר {{monthRem}}, שנה פשוטה {{regular}} ושנה מעוברת {{leap}}. רק השאריות האלה צריך כדי להעביר מולד סביב השבוע. | Twelve months are {{twelve}} and thirteen are {{thirteen}}. A year of the Sun of a quarter day over its whole days is {{sunYear}}, longer than twelve months by {{over}}. With whole weeks cast out, a month leaves {{monthRem}}, an ordinary year {{regular}} and a leap year {{leap}}. Only these remainders are needed to move a molad round the week. |
| `rambam.b.b3.title` | ממולד למולד | From one molad to the next |
| `rambam.b.b3.say` | מוסיפים על מולד את שארית החודש, {{step}}, ויוצא המולד שאחריו. בדוגמה שלו, מולד ניסן ב־{{given}}, ביום ראשון אחר הצהריים, שהשעות נמנות מן הערב, נותן מולד אייר ב־{{next}}, בליל שלישי. ״חודש הבא״ מזיז את הגלגל באותה דרך. | Add the month's remainder, {{step}}, to a molad and the next molad follows. In his example a molad of Nisan at {{given}}, on Sunday in the afternoon, since hours are counted from the evening, gives a molad of Iyar at {{next}}, on the night of Tuesday. Next month steps the ring the same way. |
| `rambam.b.b4.title` | בהר״ד, המולד הראשון | BaHaRaD, the first molad |
| `rambam.b.b4.say` | המולד הראשון, של שנת היצירה, היה ב־{{baharad}}, בליל שני; ממנו מתחיל כל חשבון. מוסיפים שארית שנה פשוטה, {{regular}}, ומולד השנה השנייה הוא {{next}}. כשהחלקים משלימים שעה או השעות יום, מעבירים אותם, ומשליכים את הימים שבעה שבעה. | The first molad, of the year of the creation, was at {{baharad}}, on the night of Monday; every reckoning starts there. Add an ordinary year's remainder, {{regular}}, and the molad of the second year is {{next}}. When parts make an hour or hours a day, carry them, and cast the days out in sevens. |
| `rambam.b.b5.title` | מחזור של תשע עשרה שנה | The cycle of nineteen years |
| `rambam.b.b5.say` | תשע עשרה שנה ששבע מהן מעוברות מכילות {{months}} חודשים. השנים המעוברות הן שנים {{leaps}} בכל מחזור. חודשי המחזור עולים אז לתשע עשרה שנות חמה של ימים שלמים ורביע, חסר רק {{excess}}. כשמשליכים שבועות שלמים, מחזור מזיז את המולד ב־{{cycleRem}}. הגלגל מסמן את השנים המעוברות; לחיצה על שנה מעבירה אליה את הגלגל. | Nineteen years of which seven are leap years hold {{months}} months. The leap years are years {{leaps}} of each cycle. The cycle's months then come to nineteen years of the Sun of a quarter day over whole days, less only {{excess}}. With whole weeks cast out, a cycle moves the molad by {{cycleRem}}. The wheel shades the leap years; a tap on a year moves the ring to it. |
| `rambam.b.b6.title` | מולד כל שנה וכל חודש | The molad of any year and month |
| `rambam.b.b6.say` | כדי למצוא מולד, מונים את המחזורים והשנים שעברו מן היצירה, מוסיפים על בהר״ד את שארית כל אחד ומשליכים את השבועות. כך יוצא מולד תשרי; כל חודש אחריו מוסיף שארית חודש. בשנה הראשונה מולד מרחשון הוא {{cheshvan}} ומולד ניסן {{nisan}}. הלוח מריץ את אותו הכלל לכל שנה. | To find a molad, count the completed cycles and years since the creation, add the remainder of each to BaHaRaD and cast out the weeks. That gives the molad of Tishrei; each month after it adds one month's remainder. In the first year the molad of Marcheshvan is {{cheshvan}} and the molad of Nisan {{nisan}}. The calendar runs the same rule for every year. |
| `rambam.b.b7.title` | ארבע הדחיות של ראש השנה | The four gates of Rosh Hashanah |
| `rambam.b.b7.say` | ראש השנה ביום מולד תשרי, אלא אם כן אחת מארבע דחיות מזיזה אותו. לעולם אינו בראשון, ברביעי או בשישי (אד״ו). מולד בחצות היום או אחריו מזיז אותו יום, ואם אותו יום מימי אד״ו, עוד יום. גטר״ד ובט״ו תקפ״ט מזיזים אותו בשני המקרים הצרים של ז, ד–ה. הלוח שבצד מראה כל דחייה לשנה שעל הגלגל. | Rosh Hashanah is on the day of the molad of Tishrei unless one of four gates moves it. It is never on Sunday, Wednesday or Friday (ADU). A molad at noon or later moves it a day, and if that day is one of ADU, a day more. GaTRaD and BeTU TaKPaT move it in the two narrower cases of 7:4–5. The panel shows each gate for the year on the ring. |
| `rambam.b.b8.title` | שלמים, חסרים וכסדרן | Full, short and in order |
| `rambam.b.b8.say` | חודש הוא מספר שלם של ימים. תשרי לעולם {{tishrei}} יום וטבת לעולם {{tevet}}; מטבת ואילך החודשים מתחלפים, ורק מרחשון וכסליו משתנים. מונים את הימים שבין ראש השנה לראש השנה שאחריו, חוץ משניהם. בשנה פשוטה {{g2}}, {{g3}} או {{g4}} ימים פירושם חסרים, כסדרן או שלמים; בשנה מעוברת {{l4}}, {{l5}} או {{l6}}. שנה שראש השנה שלה בשלישי לעולם כסדרן. | A month is a whole number of days. Tishrei is always {{tishrei}} days and Tevet always {{tevet}}; from Tevet on the months alternate, and only Marcheshvan and Kislev vary. Count the days between one Rosh Hashanah and the next, counting neither. In an ordinary year {{g2}}, {{g3}} or {{g4}} days mean short, in order or complete; in a leap year {{l4}}, {{l5}} or {{l6}}. A year whose Rosh Hashanah is on Tuesday is always in order. |
| `rambam.c.c1.title` | שנת החמה של שמואל | Shmuel's year of the Sun |
| `rambam.c.c1.say` | יש חכמים שאומרים ששנת החמה היא {{year}}, ימים שלמים ורביע יום; זו שנתו של שמואל. היא ארוכה משנים עשר חודשי לבנה ב־{{over}}. תשע עשרה שנים כאלה עודפות על חודשי המחזור ב־{{excess}}, ותקופה, רביע השנה, היא {{quarter}}. | Some sages hold the year of the Sun to be {{year}}, a quarter day over its whole days; this is the year of Shmuel. It is longer than twelve months of the Moon by {{over}}. Nineteen such years exceed the cycle's months by {{excess}}, and a tekufah, a quarter of the year, is {{quarter}}. |
| `rambam.c.c2.title` | התקופות ותקופת ניסן הראשונה | The tekufot and the first tekufah of Nisan |
| `rambam.c.c2.say` | תקופת ניסן היא הרגע שהשמש נכנסת לראש מזל טלה; תמוז, תשרי וטבת באות אחריה ברביע שנה זו מזו. לפי שנתו של שמואל, תקופת ניסן הראשונה הייתה {{before}} קודם מולד ניסן של השנה הראשונה, שהיה ב־{{nisanMolad}}; לכן היא נפלה ב־{{first}}, בתחילת ליל רביעי. כל {{repeat}} שנה היא חוזרת לאותו יום ולאותה שעה. | The tekufah of Nisan is the moment the Sun enters Taleh; Tammuz, Tishrei and Tevet follow a quarter of the year apart. By Shmuel's year the first tekufah of Nisan came {{before}} before the molad of Nisan of the first year, which was at {{nisanMolad}}; so it fell at {{first}}, the start of the night of Wednesday. Every {{repeat}} years it returns to the same weekday and hour. |
| `rambam.c.c3.title` | תקופת ניסן בשנה נתונה | The tekufah of Nisan in a given year |
| `rambam.c.c3.say` | הדוגמה שלו היא שנת {{year}}, שנה {{cycleYear}} של מחזור {{cycle}}. ליום ולשעה: משליכים את השנים הגמורות כ״ח כ״ח, לוקחים יום ושש שעות לכל שנה שנשארה, מוסיפים שלושה ימים ומונים מתחילת ליל ראשון. ליום בחודש: לוקחים אחד עשר יום לכל אחת מ־{{done}} השנים הגמורות של המחזור ומוסיפים שבעה, {{total}} בסך הכול; משליכים שלושים שלושים, ונשארים {{rem}}; מונים אותם מראש חודש ניסן, ומוסיפים ימים, כאן {{added}}, עד שהמניין מגיע ליום התקופה. | His example is the year {{year}}, year {{cycleYear}} of cycle {{cycle}}. For the weekday and hour: cast the completed years out in twenty-eights, take a day and six hours for each year left, add three days and count from the start of Sunday night. For the day of the month: take eleven days for each of the {{done}} completed years of the cycle and add seven, {{total}} in all; cast out thirties, leaving {{rem}}; count that from the new month of Nisan, then add days, here {{added}}, until the count reaches the tekufah's weekday. |
| `rambam.c.c4.title` | שנתו של רב אדא | Rav Ada's year |
| `rambam.c.c4.say` | דעה אחרת, של רב אדא, עושה את השנה {{year}}: ימים, שעות, חלקים ורגעים, {{regaim}} רגעים בחלק. היא ארוכה משנים עשר חודשים ב־{{over}}, ותשע עשרה שנים כאלה שוות בדיוק לחודשי המחזור: העודף הוא {{excess}}. רביע שלה הוא {{quarter}}. היא קצרה משנתו של שמואל ב־{{diff}}. | Another view, Rav Ada's, makes the year {{year}}: days, hours, parts and moments, with {{regaim}} moments to a part. It is longer than twelve months by {{over}}, and nineteen such years equal the cycle's months exactly: the leftover is {{excess}}. A quarter of it is {{quarter}}. It is shorter than Shmuel's year by {{diff}}. |
| `rambam.c.c5.title` | תקופת ניסן של רב אדא | Rav Ada's tekufah of Nisan |
| `rambam.c.c5.say` | לפי שנתו של רב אדא, תקופת ניסן של השנה הראשונה בכל מחזור היא {{before}} קודם מולד ניסן. בשנה הראשונה ליצירה היא נפלה ב־{{first}}, באותו רגע בשבוע כשל שמואל אבל שבוע אחריו. בשנת {{year}} היא נופלת ב־{{ada4930}} ו־{{r}} רגעים, ב־{{day}} באדר. | By Rav Ada's year the tekufah of Nisan of the first year of every cycle is {{before}} before the molad of Nisan. In the first year of the creation it fell at {{first}}, the same moment of the week as Shmuel's but a week later. In {{year}} it falls at {{ada4930}} and {{r}} moments, on {{day}} Adar. |
| `rambam.c.c6.title` | איזו תקופה קרובה יותר לאמת | Which tekufah is nearer the truth |
| `rambam.c.c6.say` | שתי התקופות מתרחקות זו מזו. בשנה הראשונה תקופת ניסן של שמואל מוקדמת, ב־{{gap1}}; בשנת {{year}} של רב אדא מוקדמת, ב־{{gap}}. הרמב״ם סובר שחשבונו של רב אדא קרוב יותר לאמת, ועליו סמכו לעיבור השנה כשבית דין הגדול היה מצוי. שתיהן לפי השמש האמצעית; לפי השמש האמיתית, הוא אומר, תקופת ניסן בזמנו הייתה כשני ימים קודם שתיהן. | The two tekufot drift apart. In the first year Shmuel's tekufah of Nisan is the earlier, by {{gap1}}; in {{year}} Rav Ada's is the earlier, by {{gap}}. The Rambam holds Rav Ada's reckoning nearer the truth, and the one used for intercalation when the great court sat. Both follow the mean Sun; by the true Sun, he says, the tekufah of Nisan in his time came about two days before both. |
| `rambam.predictRh.question` | בשנה {{year}} מולד תשרי ב־{{molad}}, ביום שלישי אחר הצהריים. באיזה יום ראש השנה? | In year {{year}} the molad of Tishrei is at {{molad}}, on Tuesday in the afternoon. On which day is Rosh Hashanah? |
| `rambam.predictRh.choice.tue` | יום שלישי | Tuesday |
| `rambam.predictRh.choice.wed` | יום רביעי | Wednesday |
| `rambam.predictRh.choice.thu` | יום חמישי | Thursday |
| `rambam.predictRh.reveal` | יום חמישי. המולד אחר חצות היום, ולכן ראש השנה נדחה לרביעי; רביעי מימי אד״ו, ולכן נדחה שוב, לחמישי (ז, ג). | Thursday. The molad is past noon, so Rosh Hashanah moves to Wednesday; Wednesday is one of ADU, so it moves again, to Thursday (7:3). |
| `rambam.predictTekufah.question` | באיזה יום בשבוע נופלת תקופת ניסן של שמואל בשנת {{year}}? | On which weekday does Shmuel's tekufah of Nisan fall in the year {{year}}? |
| `rambam.predictTekufah.choice.wed` | יום רביעי | Wednesday |
| `rambam.predictTekufah.choice.thu` | יום חמישי | Thursday |
| `rambam.predictTekufah.choice.fri` | יום שישי | Friday |
| `rambam.predictTekufah.reveal` | יום חמישי. תקופת ניסן ב־{{nisan}}, שש שעות בלילה, ב־{{day}} בניסן. כל רביע מוסיף שבע שעות ומחצה: תמוז ב־{{tammuz}}, תשרי ב־{{tishrei}}, טבת ב־{{tevet}}, וניסן הבא ב־{{next}}. בנוסח המודפס של ט, ה תקופת טבת בליל ז׳; לפי החשבון היא בליל ו׳. | Thursday. The tekufah of Nisan is at {{nisan}}, six hours into the night, on {{day}} Nisan. Each quarter adds seven and a half hours: Tammuz at {{tammuz}}, Tishrei at {{tishrei}}, Tevet at {{tevet}}, and the next Nisan at {{next}}. The printed text of 9:5 puts the tekufah of Tevet on the night of the seventh day; by the arithmetic it is the night of the sixth. |
| `rambam.cal.weekTitle` | המולד על השבוע | The molad on the week |
| `rambam.cal.wheelTitle` | מחזור של תשע עשרה שנה | The cycle of nineteen years |
| `rambam.cal.gatesTitle` | ראש השנה של שנת {{year}} | Rosh Hashanah of the year {{year}} |
| `rambam.cal.tekTitle` | התקופות של שנת {{year}} | The tekufot of the year {{year}} |
| `rambam.cal.year` | שנה | Year |
| `rambam.cal.prevYear` | שנה קודמת | Previous year |
| `rambam.cal.nextYear` | שנה הבאה | Next year |
| `rambam.cal.prevMonth` | חודש קודם | Previous month |
| `rambam.cal.nextMonth` | חודש הבא | Next month |
| `rambam.cal.playMonths` | הפעלה לפי חודשים | Play by months |
| `rambam.cal.playYears` | הפעלה לפי שנים | Play by years |
| `rambam.cal.hintB` | הגלגל הוא השבוע, מליל ראשון למעלה. אפשר לעבור לפי חודשים או שנים, או ללחוץ על שנה בגלגל המחזור. | The ring is the week, from Sunday evening at the top. Step by months or years, or tap a year on the wheel. |
| `rambam.cal.hintC` | הגלגל הוא שנתו של שמואל, מתקופת ניסן שלו למעלה. שינוי השנה מראה את תקופת רב אדא נעה מולה. | The ring is Shmuel's year, from his tekufah of Nisan at the top. Change the year to see Rav Ada's tekufah move against it. |
| `rambam.cal.baharad` | בהר״ד | BaHaRaD |
| `rambam.cal.moladOf` | מולד {{month}} | Molad of {{month}} |
| `rambam.cal.prev` | המולד הקודם | Previous molad |
| `rambam.cal.step` | צעד של חודש | A month's step |
| `rambam.cal.cycleYear` | מחזור {{cycle}}, שנה {{year}} | Cycle {{cycle}}, year {{year}} |
| `rambam.cal.wheelYear` | שנה {{year}} במחזור, {{kind}} | Year {{year}} of the cycle, {{kind}} |
| `rambam.cal.leap` | מעוברת | leap |
| `rambam.cal.regular` | פשוטה | ordinary |
| `rambam.cal.tishreiMolad` | מולד תשרי: {{weekday}}, {{h}} שעות מן הערב ו־{{p}} חלקים | Molad of Tishrei: {{weekday}}, {{h}} hours from the evening and {{p}} parts |
| `rambam.cal.rh` | ראש השנה: {{weekday}}. בשנה {{length}} ימים; חודשיה {{type}}. | Rosh Hashanah: {{weekday}}. The year has {{length}} days; its months are {{type}}. |
| `rambam.cal.type.chaser` | חסרים | short |
| `rambam.cal.type.kesidran` | כסדרן | in order |
| `rambam.cal.type.shalem` | שלמים | complete |
| `rambam.cal.guessFirst` | יש לבחור תשובה קודם; אחר כך הדחיות מראות מה קורה. | Make a guess first; then the gates show what happens. |
| `rambam.cal.shmuelNisan` | שמואל, ניסן | Shmuel, Nisan |
| `rambam.cal.adaNisan` | רב אדא, ניסן | Rav Ada, Nisan |
| `rambam.cal.q.nisan` | ניסן | Nisan |
| `rambam.cal.q.tammuz` | תמוז | Tammuz |
| `rambam.cal.q.tishrei` | תשרי | Tishrei |
| `rambam.cal.q.tevet` | טבת | Tevet |
| `rambam.cal.gap` | ביניהן, ימים | Between them, days |
| `rambam.cal.trueTekufah` | השמש האמיתית, בקירוב | True Sun, about |
| `rambam.cal.gapValue` | {{days}} ימים; של {{earlier}} מוקדמת | {{days}} days; {{earlier}} is the earlier |
| `rambam.cal.earlier.shmuel` | שמואל | Shmuel's |
| `rambam.cal.earlier.ada` | רב אדא | Rav Ada's |
| `rambam.cal.earlier.none` | אף אחת | neither |
| `rambam.cal.go` | הצגת השנה | Show this year |

### Changed (0)

None. No existing Hebrew string is changed.

## R5 audit fixes (17 December 2026)

### New (8)

| Key | Hebrew | English |
|---|---|---|
| `rambam.cal.cardValue` | {{what}}: {{value}} | {{what}}: {{value}} |
| `rambam.cal.cardMolad` | מולד {{month}}, שנת {{year}} | Molad of {{month}}, year {{year}} |
| `rambam.cal.cardPrevMolad` | המולד הקודם (הגלגל בשנת {{year}}) | The previous molad (the ring is at year {{year}}) |
| `rambam.cal.cardTekufah` | {{who}}, תקופת {{q}}, שנת {{year}} | {{who}}, tekufah of {{q}}, year {{year}} |
| `rambam.cal.cardShmuel` | שמואל | Shmuel |
| `rambam.cal.cardAda` | רב אדא | Rav Ada |
| `rambam.cal.cardGap` | בין תקופות ניסן, שנת {{year}} | Between the tekufot of Nisan, year {{year}} |
| `rambam.cal.trueNone` | הרמב״ם נותן את תקופת השמש האמיתית לזמנו בלבד (י, ז); הגלגל מסמן אותה בשנים {{from}}–{{to}}. | The Rambam gives the true Sun's tekufah for his own time only (10:7); the ring marks it in the years {{from}}–{{to}}. |

### Changed (3)

| Key | Was | Now | English now |
|---|---|---|---|
| `rambam.b.b3.say` | מוסיפים על מולד את שארית החודש, {{step}}, ויוצא המולד שאחריו. בדוגמה שלו, מולד ניסן ב־{{given}}, ביום ראשון אחר הצהריים, שהשעות נמנות מן הערב, נותן מולד אייר ב־{{next}}, בליל שלישי. ״חודש הבא״ מזיז את הגלגל באותה דרך. | מוסיפים על מולד את שארית החודש, {{step}}, ויוצא המולד שאחריו. בדוגמה שלו, מולד ניסן ב־{{given}}, ביום ראשון, חמש שעות ביום (השעות נמנות מן הערב; הסימן שלו מונה אותן מן הבוקר), נותן מולד אייר ב־{{next}}, בליל שלישי. הגלגל מראה את הדוגמה שלו; ״חודש הבא״ מזיז אותו באותה דרך. | Add the month's remainder, {{step}}, to a molad and the next molad follows. In his example a molad of Nisan at {{given}}, on Sunday, five hours into the day (the hours are counted from the evening; his own sign counts them from the morning), gives a molad of Iyar at {{next}}, on the night of Tuesday. The ring shows his example; Next month then steps it the same way. |
| `rambam.b.b8.say` | חודש הוא מספר שלם של ימים. תשרי לעולם {{tishrei}} יום וטבת לעולם {{tevet}}; מטבת ואילך החודשים מתחלפים, ורק מרחשון וכסליו משתנים. מונים את הימים שבין ראש השנה לראש השנה שאחריו, חוץ משניהם. בשנה פשוטה {{g2}}, {{g3}} או {{g4}} ימים פירושם חסרים, כסדרן או שלמים; בשנה מעוברת {{l4}}, {{l5}} או {{l6}}. שנה שראש השנה שלה בשלישי לעולם כסדרן. | חודש הוא מספר שלם של ימים. תשרי לעולם {{tishrei}} יום וטבת לעולם {{tevet}}; מטבת ואילך החודשים מתחלפים, ובשנה מעוברת אדר ראשון {{adarI}} יום ואדר שני {{adarII}}; רק מרחשון וכסליו משתנים. מונים את הימים שבין ראש השנה לראש השנה שאחריו, חוץ משניהם. בשנה פשוטה {{g2}}, {{g3}} או {{g4}} ימים פירושם חסרים, כסדרן או שלמים; בשנה מעוברת {{l4}}, {{l5}} או {{l6}}. שנה שראש השנה שלה בשלישי לעולם כסדרן. | A month is a whole number of days. Tishrei is always {{tishrei}} days and Tevet always {{tevet}}; from Tevet on the months alternate, and in a leap year Adar I is {{adarI}} days and Adar II {{adarII}}; only Marcheshvan and Kislev vary. Count the days between one Rosh Hashanah and the next, counting neither. In an ordinary year {{g2}}, {{g3}} or {{g4}} days mean short, in order or complete; in a leap year {{l4}}, {{l5}} or {{l6}}. A year whose Rosh Hashanah is on Tuesday is always in order. |
| `rambam.predictTekufah.reveal` | יום חמישי. תקופת ניסן ב־{{nisan}}, שש שעות בלילה, ב־{{day}} בניסן. כל רביע מוסיף שבע שעות ומחצה: תמוז ב־{{tammuz}}, תשרי ב־{{tishrei}}, טבת ב־{{tevet}}, וניסן הבא ב־{{next}}. בנוסח המודפס של ט, ה תקופת טבת בליל ז׳; לפי החשבון היא בליל ו׳. | יום חמישי. תקופת ניסן ב־{{nisan}}, שש שעות בלילה, ב־{{day}} בניסן. כל רביע מוסיף שבע שעות ומחצה: תמוז ב־{{tammuz}}, תשרי ב־{{tishrei}}, טבת ב־{{tevet}}, וניסן הבא ב־{{next}}. בהלכה ט, ה ההעתקה שמה את תקופת טבת בליל ז׳; לפי החשבון היא בליל ו׳. | Thursday. The tekufah of Nisan is at {{nisan}}, six hours into the night, on {{day}} Nisan. Each quarter adds seven and a half hours: Tammuz at {{tammuz}}, Tishrei at {{tishrei}}, Tevet at {{tevet}}, and the next Nisan at {{next}}. The transcription of 9:5 puts the tekufah of Tevet on the night of the seventh day; by the arithmetic it is the night of the sixth. |

## R5 re-check (N1–N4): new and changed strings

### New (2)

| Key | Hebrew | English |
|---|---|---|
| `rambam.cal.cardExampleMolad` | דוגמתו (ו, ז), מולד {{month}} | His example (6:7), molad of {{month}} |
| `rambam.cal.cardExamplePrev` | דוגמתו (ו, ז), המולד שלפניו, מולד {{month}} | His example (6:7), the molad before it, of {{month}} |

### Changed (1)

| Key | Was | Now | English now |
|---|---|---|---|
| `rambam.cal.cardPrevMolad` | המולד הקודם (הגלגל בשנת {{year}}) | המולד הקודם, מולד {{month}}, שנת {{year}} | The previous molad, of {{month}}, year {{year}} |

### Final check follow-ups (17 December 2026)

| Key | Before | Now |
|---|---|---|
| `rambam.cal.tekTitle` | התקופות של שנת {{year}} | התקופות מניסן של שנת {{year}} |
| `rambam.cal.cardExampleMolad` | דוגמתו (ו, ז), מולד {{month}} | מדוגמתו (ו, ז), מולד {{month}} |
| `rambam.cal.cardExamplePrev` | דוגמתו (ו, ז), המולד שלפניו, מולד {{month}} | מדוגמתו (ו, ז), המולד שלפניו, מולד {{month}} |
