# Halachic and textual review, phase R2 (the Rambam section, Unit D)

For the owner. Please mark each point approved, or write what should change. The Hebrew below is the Wikisource transcription in `content/sources/`, shown in the app with the mark "not yet proofread". The English is written fresh for this app (not Touger, not any CC BY-NC text) and is shown only in the English interface.

## 1. The header line

Shown at the top of every screen of the section.

- English: This is the Rambam's astronomy as he teaches it in Hilchot Kiddush HaChodesh, not today's. Nothing in this section is a modern measurement.
- Hebrew: זו התכונה של הרמב״ם כפי שהוא מלמד אותה בהלכות קידוש החודש, ולא התכונה של ימינו. שום דבר בחלק הזה אינו מדידה מודרנית.

Approved / change:

## 2. Which beat cites which halacha

Each beat shows the Hebrew of every halacha in its range, the English rendering in the English interface, the quantity on the diagram and the arithmetic line from `packages/calendar`.

| Beat | Title | Halachot | Approved / change |
|---|---|---|---|
| d1 | Why he teaches the calculation | 11:1–6 | |
| d2 | The circle and its divisions | 11:7–12 | |
| d3 | Even motion on a circle the Earth is not at the centre of | 11:13–15 | |
| d4 | The epoch and the place | 11:16–17 | |
| d5 | The mean Sun's rows | 12:1 | |
| d6 | The govah | 12:2 | |
| d7 | The course, its equation and the true Sun | 13:1–8 (the predict-first beat) | |
| d8 | His example: 14 Tammuz 4938 | 13:9–11 (the worked example) | |

## 3. Points of reading

| # | Place | Point | Approved / change |
|---|---|---|---|
| 1 | 13:9 | The transcription prints the mean Sun's sign as ק"ה ל"ז כ"ח (28″); 12:2 and the calendar give 25″ (105°37′25″), and the result in 13:10, 104°59′25″, needs 25″. The English renders the text as printed and adds a bracketed note. The beat's numbers come from the calendar (25″). Same slip as R0-2; to check against the Vilna scan. | |
| 2 | 12:1 | "אין פחות מכ"ט יום לא יותר" is rendered "not fewer than 29 days and not more": from one night of sighting to the next there are 29 whole days, the count of days he tabulates, not the length of the month. The app's narration does not draw anything further from it. | |
| 3 | 11:8 | The example star at 70°30′40″ is rendered "in mazal Te'omim, halfway through its eleventh degree ... and 40 seconds past the half of the last degree". | |
| 4 | 11:13–15, 13:4 | The section says the Rambam gives no size for the Sun's offset and names al-Battani's 2;04,45 as the size that reproduces the table of 13:4 (within 0.54′). Only the halacha and al-Battani are named; no commentary is named because none is transcribed in `content/sources/` (R0-3). | |
| 5 | 13:1–8 | The predict-first beat asks where on its circle the Sun, seen from the Earth, moves fastest along the mazalot. The answer shown is "opposite the govah", with the calendar's ten-evening true motions near the govah and opposite it (from the table of 13:4). This is drawn from the construction of 11:13–15 and the table, not stated in so many words by the Rambam. No praise and no score. | |
| 6 | 13:10 | "15 degrees less 35 seconds" in Sartan (104°59′25″) is shown as the calendar's value; the minute rounding of 13:10 is described, not applied to the displayed figure. | |

## 4. The English renderings (30 halachot, 11:1–13:11)

### 11:1

<div dir="rtl">לפי שאמרנו בהלכות אלו שבית דין היו מחשבין בדקדוק ויודעים אם יראה הירח או לא יראה. ידענו שכל מי שרוחו נכונה ולבו תאב לדברי החכמות ולעמוד על הסודות יתאוה לידע אותן הדרכים שמחשבין בהם עד שידע אדם אם יראה הירח בליל זה או לא יראה.</div>

We have said in these laws that the court used to calculate precisely and know whether the Moon would be seen or not. We know that anyone whose mind is settled and whose heart longs for the sciences and for their inner matters will want to know the methods of this calculation, so as to know whether the Moon will be seen on a given night or not.

Approved / change: 

### 11:2

<div dir="rtl">ודרכי החשבון יש בהן מחלוקות גדולות בין חכמי הגוים הקדמונים שחקרו על חשבון התקופות והגימטריאות. ואנשים חכמים גדולים נשתבשו בהן ונתעלמו מהן דברים ונולדו להן ספיקות. ויש מי שדקדק הרבה ולא פגע בדרך הנכונה בחשבון ראית הירח אלא צלל במים אדירים והעלה חרס בידו.</div>

The methods of the calculation are the subject of great disagreements among the ancient sages of the nations who studied the reckoning of the seasons and geometry. Great and wise men went astray in them; things were hidden from them and doubts arose. Some have worked with great care and did not reach the right method for calculating the sighting of the Moon; they dived into mighty waters and brought up a potsherd in their hand.

Approved / change: 

### 11:3

<div dir="rtl">ולפי אורך הימים ורוב הבדיקות והחקירות נודעו למקצת החכמים דרכי חשבון זה. ועוד שיש לנו בעיקרים אלו קבלות מפי החכמים וראיות שלא נכתבו בספרים הידועים לכל. ומפני כל אלו הדברים כשר בעיני לבאר דרכי חשבון זה כדי שיהיה נכון למי שמלאו לבו לקרבה אל המלאכה לעשות אותה.</div>

Through long ages and many observations and inquiries the methods of this calculation became known to some of the sages. We also have, on these principles, traditions received from the sages, and proofs that were not written in the books known to everyone. For all these reasons I thought it right to explain the methods of this calculation, so that they are ready for anyone whose heart moves him to approach the work and do it.

Approved / change: 

### 11:4

<div dir="rtl">ואל יהיו דרכים אלו קלים בעיניך מפני שאין אנו צריכין להם בזמן הזה. שאלו הדרכים דרכים רחוקים ועמוקים הן. והוא סוד העיבור שהיו החכמים הגדולים יודעים אותו ואין מוסרין אותו לכל אדם אלא לסמוכים נבונים. אבל זה החשבון בזמן הזה שאין בית דין לקבוע על פי הראיה שאנו מחשבין בו היום אפילו תינוקות של בית רבן מגיעין עד סופו בשלשה וארבעה ימים.</div>

Do not take these methods lightly because we do not need them at present. They are far-reaching and deep. This is the secret of intercalation that the great sages knew and passed on only to ordained and understanding men. But the calculation we use in our time, when there is no court to fix the month by sighting, even schoolchildren can finish in three or four days.

Approved / change: 

### 11:5

<div dir="rtl">שמא יתבונן חכם מחכמי האומות או מחכמי ישראל שלמדו חכמת יון בדרכים אלו שאני מחשב בהן לראיית הירח ויראה קירוב מעט במקצת הדרכים. ויעלה על דעתו שנתעלם ממנו דבר זה ולא ידענו שיש באותו הדרך קירוב. אל יעלה זה על דעתו אלא כל דבר שלא דקדקנו בו מפני שידענו בעיקר הגימטריאות בראיות ברורות שאין דבר זה מפסיד בידיעת הראיה ואין חוששין לו. לפיכך לא דקדקנו בו.</div>

A sage of the nations, or a sage of Israel who has studied Greek science, may look into the methods by which I calculate the sighting of the Moon and notice a small approximation in some of them, and suppose that it escaped us and that we did not know the method approximates. Let him not suppose so. Wherever we were not exact, it is because we knew, from clear proofs in the principles of geometry, that the matter does not affect the knowledge of the sighting and need not concern us. Therefore we were not exact in it.

Approved / change: 

### 11:6

<div dir="rtl">וכן כשיראה בדרך מן הדרכים חסרון מעט מחשבון הראוי לאותה הדרך. בכוונה עשינו זה לפי שיש כנגדו יתרון בדרך אחרת עד שיצא הדבר לאמיתו בדרכים קרובים בלא חשבון ארוך. כדי שלא יבהל האדם שאינו רגיל בדברים אלו ברוב החשבונות שאין מועילין בראיית הירח</div>

Likewise, where one sees in one of the methods a small shortfall from the reckoning proper to that method, we did it on purpose, because an excess in another method stands against it, so that the result comes out true by close methods without a long calculation. This is so that a person not used to these matters is not confused by many calculations that do not help with the sighting of the Moon.

Approved / change: 

### 11:7

<div dir="rtl">העיקרים שצריך אדם לידע תחלה לכל חשבונות האיצטגנינות. בין לדרכי חשבון הראיה בין לשאר דברים, אלו הן. הגלגל מוחלק בש"ס מעלות. כל מזל ומזל שלשים מעלות. ומתחיל מתחילת מזל טלה. וכל מעלה ומעלה ס' חלקים. וכל חלק וחלק ס' שניות. וכל שניה ושניה ששים שלישיות. וכן תדקדק החשבון ותחלק כל זמן שתרצה.</div>

These are the principles one must know first, for every astronomical calculation, both for the methods of calculating the sighting and for other matters. The circle is divided into 360 degrees. Each mazal is 30 degrees, and the count starts from the beginning of mazal Taleh. Each degree is 60 minutes, each minute 60 seconds and each second 60 thirds; and so you may divide the reckoning as finely as you wish.

Approved / change: 

### 11:8

<div dir="rtl">לפיכך אם יצא לך בחשבון שכוכב פלוני מקומו בגלגל בע' מעלות ול' חלקים ומ' שניות. תדע שכוכב זה הוא מזל תאומים בחצי מעלה אחת עשרה ממזל זה. לפי שמזל טלה ל' מעלות ומזל שור ל' מעלות נשאר עשר מעלות ומחצה ממזל תאומים ומ' שניות מחצי המעלה האחרון.</div>

So if your calculation finds that a certain star's place on the circle is 70 degrees, 30 minutes and 40 seconds, know that this star is in mazal Te'omim, halfway through its eleventh degree. For mazal Taleh is 30 degrees and mazal Shor is 30 degrees; ten and a half degrees of mazal Te'omim remain, and 40 seconds past the half of the last degree.

Approved / change: 

### 11:9

<div dir="rtl">וכן אם יצא מקומו בגלגל בש"כ מעלות. תדע שכוכב זה במזל דלי בכ' מעלות בו. ועל דרך זו בכל המניינות. וסדר המזלות כך הוא. טלה שור תאומים סרטן אריה בתולה מאזנים עקרב קשת גדי דלי דגים.</div>

Likewise, if its place on the circle comes out at 320 degrees, know that this star is in mazal Deli, at its 20th degree. So in every count. The order of the mazalot is: Taleh, Shor, Te'omim, Sartan, Aryeh, Betulah, Moznayim, Akrav, Keshet, Gedi, Deli, Dagim.

Approved / change: 

### 11:10

<div dir="rtl">החשבונות כולם כשתקבץ שארית לשארית או כשתוסיף מנין על מנין. תקבץ כל מין עם מינו. השניות עם השניות והחלקים עם החלקים והמעלות עם המעלות. וכל זמן שיתקבץ מן השניות ס' תשים חלק אחד ותוסיף על החלקים. וכל שיתקבץ מן החלקים ס' תשים אותו מעלה ותוסיף אותה על המעלות. וכשתקבץ המעלות תשליך אותן ש"ס והנשאר מש"ס ולמטה הוא שתופסין אותו לחשבון.</div>

In all calculations, when you add one remainder to another or one count to another, add each kind to its own kind: seconds to seconds, minutes to minutes and degrees to degrees. Whenever 60 seconds collect, make them one minute and add it to the minutes; whenever 60 minutes collect, make them a degree and add it to the degrees. When you add up the degrees, drop 360, and what remains below 360 is what is taken for the calculation.

Approved / change: 

### 11:11

<div dir="rtl">בכל החשבונות כולן כשתרצה לגרוע מנין ממנין. אם יהיה זה שגורעין אותו יתר על זה שגורעין ממנו אפילו בחלק אחד תוסיף על זה שגורעין ממנו ש"ס מעלות כדי שיהא אפשר לגרוע זה המנין ממנו.</div>

In all calculations, when you wish to subtract one count from another, if the one being subtracted is greater than the one it is subtracted from, even by a single minute, add 360 degrees to the one it is subtracted from, so that the subtraction can be made.

Approved / change: 

### 11:12

<div dir="rtl">כיצד הרי שהצריכך החשבון לגרוע מאתים מעלות ונ' חלקים ומ' שניות. סימן רנ"ם. מק' מעלות וכ' חלקים ול' שניות. סימנן קכ"ל. תוסיף על הק' ש"ס יהיו המעלות ת"ס ותתחיל לגרוע השניות מן השניות תבא לגרוע ארבעים משלשים אי אפשר תרים חלק אחד מן העשרים חלקים ותעשה אותו ששים שניות ותוסיף על השלשים ונמצאו השניות תשעים. תגרע מהם המ' ישאר חמשים שניות. ותחזור לגרוע חמשים חלקים מי"ט חלקים שכבר הרימות מהם חלק אחד ועשיתו שניות. ואי אפשר לגרוע חמשים מתשעה עשר. לפיכך תרים מעלה אחת מן המעלות ותעשה אותה ששים חלקים ותוסיף על התשעה עשר ונמצאו החלקים ע"ט. תגרע מהן החמשים ישאר תשעה ועשרים חלקים. ותחזור לגרוע המאתים מעלות מן ארבע מאות ונ"ט מעלות שכבר הרימות מעלה אחת ועשית חלקים. ישאר מאתים ותשע וחמשים מעלות ונמצא השאר סימנו רנ"ט כ"ט נ'. ועל דרך זו בכל גרעון וגרעון.</div>

How? Suppose the calculation requires you to subtract 200 degrees, 50 minutes and 40 seconds (sign רנ"ם) from 100 degrees, 20 minutes and 30 seconds (sign קכ"ל). Add 360 to the 100, making 460 degrees, and begin by subtracting seconds from seconds. Forty cannot be taken from thirty, so take one minute from the twenty minutes, make it sixty seconds and add it to the thirty: the seconds are ninety. Take away the forty and fifty seconds remain. Then subtract fifty minutes from nineteen, since one minute was already taken and made into seconds. Fifty cannot be taken from nineteen, so take one degree from the degrees, make it sixty minutes and add it to the nineteen: the minutes are 79. Take away the fifty and twenty-nine minutes remain. Then subtract the 200 degrees from 459, since one degree was already taken and made into minutes: 259 degrees remain. The remainder is, by its sign, רנ"ט כ"ט נ' (259°29′50″). So in every subtraction.

Approved / change: 

### 11:13

<div dir="rtl">השמש והירח וכן שאר השבעה כוכבים מהלך כל אחד ואחד מהן בגלגל שלו מהלך שוה. אין בו לא קלות ולא כבדות אלא כמו מהלכו היום כמו מהלכו אמש כמו מהלכו למחר כמו מהלכו בכל יום ויום. וגלגל של כל אחד מהם אע"פ שהוא מקיף את העולם אין הארץ באמצעו.</div>

The Sun and the Moon, and likewise the rest of the seven stars, each move in their own sphere with an even motion. It is neither quicker nor slower: as its motion today, so its motion yesterday, so its motion tomorrow, so its motion every day. The sphere of each of them, although it surrounds the world, does not have the Earth at its centre.

Approved / change: 

### 11:14

<div dir="rtl">לפיכך אם תערוך מהלך כל אחד מהן לגלגל המקיף את העולם שהארץ באמצעו שהוא גלגל המזלות. ישתנה הלכו ונמצא מהלכו ביום זה בגלגל המזלות פחות או יותר על מהלכו אמש או על מהלכו למחר.</div>

Therefore, if you measure the motion of each of them against the sphere that surrounds the world with the Earth at its centre, which is the sphere of the mazalot, its motion varies: its motion on a given day in the sphere of the mazalot is found to be less or more than its motion yesterday or tomorrow.

Approved / change: 

### 11:15

<div dir="rtl">המהלך השוה שמהלך הכוכב או השמש או הירח בגלגלו הוא הנקרא אמצע המהלך. והמהלך שיהיה בגלגל המזלות שהוא פעמים יותר ופעמים חסר הוא המהלך האמיתי. ובו יהיה מקום השמש או מקום הירח האמיתי.</div>

The even motion with which the star, the Sun or the Moon moves in its own sphere is called the mean motion. The motion in the sphere of the mazalot, which is sometimes more and sometimes less, is the true motion, and by it is the true place of the Sun or of the Moon.

Approved / change: 

### 11:16

<div dir="rtl">כבר אמרנו שאלו הדרכים שאנו מבארים בהלכות אלו אינן אלא לחשבון ראיית הירח בלבד. לפיכך עשינו העיקר שממנו מתחילין לעולם לחשבון זה מתחילת ליל חמישי שיומו יום שלישי לחדש ניסן משנה זו שהיא שנת י"ז ממחזור ר"ס. שהיא שנת תתקל"ח וארבעת אלפים ליצירה. שהיא שנת תפ"ט ואלף לשטרות. שהיא שנת ק"ט ואלף לחרבן בית שני. וזו היא שאנו קוראים אותה שנת העיקר בחשבון זה.</div>

We have already said that the methods we explain in these laws are only for calculating the sighting of the Moon. Therefore we have made the starting point from which this calculation always begins the start of the night of Thursday whose day is the third of Nisan of this year, which is the 17th year of the 260th cycle, the year 4938 from Creation, the year 1489 of the Era of Contracts, and the year 1109 from the destruction of the Second Temple. This is the year we call the year of the epoch in this calculation.

Approved / change: 

### 11:17

<div dir="rtl">ולפי שהראיה לא תהיה אלא בארץ ישראל כמו שביארנו. עשינו כל דרכי חשבון הזה בנויים על עיר ירושלים ולשאר המקומות הסובבין אותה בכמו ששה או שבעה ימים שבהן רואין את הירח תמיד ובאים ומעידים בבית דין. ומקום זה הוא נוטה מתחת הקו השוה המסבב באמצע העולם כנגד רוח צפונית בכמו ל"ב מעלות עד ל"ה ועד כ"ט. וכן הוא נוטה מאמצע הישוב כנגד רוח מערב בכמו כ"ד מעלות עד כ"ז ועד כ"א</div>

Since the sighting takes place only in the Land of Israel, as we have explained, we have built all the methods of this calculation on the city of Jerusalem and the places around it within about six or seven days' journey, where the Moon is always seen and from which witnesses come to testify before the court. This place lies north of the equator, the line that runs round the middle of the world, by about 32 degrees, up to 35 and down to 29. It also lies west of the middle of the inhabited world by about 24 degrees, up to 27 and down to 21.

Approved / change: 

### 12:1

<div dir="rtl">מהלך השמש האמצעי ביום אחד שהוא כ"ד שעות נ"ט חלקים ושמנה שניות. סימנם כ"ד נט"ח. נמצא מהלכה בעשרה ימים תשע מעלות ונ"א חלקים וכ"ג שניות. סימנם טנ"א כ"ג. ונמצא מהלכה במאה יום צ"ח מעלות ושלשה ושלשים חלקים ונ"ג שניות, סימנם צ"ח ל"ג נ"ג. ונמצא שארית מהלכה באלף יום אחר שתשליך כל ש"ס מעלות כמו שביארנו. רס"ה מעלות ול"ח חלקים ונ' שניות. סימנם רס"ה לח"ן. ונמצא שארית מהלכה בעשרת אלפים יום. קל"ו מעלות וכ"ח חלקים וכ' שניות. סימנם קל"ו כ"ח כ'. ועל הדרך הזה תכפול ותוציא מהלכה לכל מנין שתרצה. וכן אם תרצה לעשות סימנין ידועים אצלך למהלכה לשני ימים ולשלשה ולארבעה עד עשרה תעשה. וכן אם תרצה להיות לך סימנין ידועים מוכנין למהלכה לכ' יום ולל' ולמ' עד מאה תעשה. ודבר גלוי הוא וידוע מאחר שידעת מהלך יום אחד. וראוי הוא להיות מוכן וידוע אצלך מהלך אמצע השמש לכ"ט יום ולשנ"ד יום שהן ימי שנת הלבנה בזמן שחדשיה כסדרן. והיא הנקראת שנה סדורה.שבזמן שיהיו לך אמצעיות אלו מוכנין יהיה החשבון הזה קל עליך לראיית החדש. לפי שכ"ט יום גמורים מליל הראיה עד ליל הראיה של חדש הבא וכן בכל חדש וחדש אין פחות מכ"ט יום לא יותר. שאין חפצנו בכל אלו החשבונות אלא לדעת הראיה בלבד. וכן מליל הראיה של חדש זה עד ליל הראיה לאותו החדש לשנה הבאה שנה סדורה או שנה ויום אחד. וכן בכל שנה ושנה. ומהלך השמש האמצעי לכ"ט יום כ"ח מעלות ול"ה חלקים ושניה אחת. סימנן כ"ח ל"ה א'. ומהלכה לשנה סדורה שמ"ח מעלות ונ"ה חלקים וט"ו שניות סימנן שמ"ח נ"ה ט"ו.</div>

The Sun's mean motion in one day, that is 24 hours, is 59 minutes and 8 seconds (sign כ"ד נט"ח). So its motion in ten days is 9 degrees, 51 minutes and 23 seconds (sign ט' נ"א כ"ג); in 100 days, 98 degrees, 33 minutes and 53 seconds (sign צ"ח ל"ג נ"ג). The remainder of its motion in 1,000 days, after you drop every 360 degrees as we explained, is 265 degrees, 38 minutes and 50 seconds (sign רס"ה לח"ן); the remainder in 10,000 days is 136 degrees, 28 minutes and 20 seconds (sign קל"ו כ"ח כ'). In this way you multiply and find its motion for any count you wish. Likewise, if you wish to make yourself known signs for its motion in two days, three, four and so on up to ten, you may; and if you wish to have known signs ready for 20 days, 30, 40 and so on up to 100, you may. This is plain and known once you know the motion of one day. It is fitting to have ready and known the mean Sun's motion for 29 days and for 354 days, which are the days of a lunar year whose months are in order, called an ordered year. When these mean motions are ready for you, this calculation for the sighting of the new month becomes easy, because there are 29 whole days from the night of sighting to the night of sighting of the next month, and so in every month: not fewer than 29 days and not more, for our only aim in all these calculations is to know the sighting. Likewise, from the night of sighting of one month to the night of sighting of that month in the next year there is an ordered year, or an ordered year and one day; and so every year. The mean Sun's motion in 29 days is 28 degrees, 35 minutes and 1 second (sign כ"ח ל"ה א'), and in an ordered year 348 degrees, 55 minutes and 15 seconds (sign שמ"ח נ"ה ט"ו).

Approved / change: 

### 12:2

<div dir="rtl">נקודה אחת יש בגלגל השמש וכן בשאר גלגלי השבעה כוכבים. בעת שיהיה הכוכב בה יהיה גבוה מעל הארץ כל מאורו. ואותה הנקודה של גלגל השמש ושאר הכוכבים חוץ מן הירח סובבת בשוה. ומהלכה בכל שבעים שנה בקירוב מעלה אחת. ונקודה זו היא הנקראת גובה השמש. מהלכו בכל עשרה ימים שניה אחת וחצי שניה שהיא ל' שלישיות. נמצא מהלכו בק' יום ט"ו שניות. ומהלכו באלף יום שני חלקים ושלשים שניות.ומהלכו בעשרת אלפים יום כ"ה חלקים. ונמצא מהלכו לתשעה ועשרים יום ארבע שניות ועוד. ומהלכו בשנה סדורה נ"ג שניות. כבר אמרנו שהעיקר שממנו התחלת חשבון זה הוא מתחלת ליל חמישי שיומו שלישי לחדש ניסן משנת תתקל"ח וארבעת אלפים ליצירה. ומקום השמש במהלכה האמצעי היה בעיקר הזה בשבע מעלות ושלשה חלקים ול"ב שניות ממזל טלה. סימנן ז"ג ל"ב. ומקום גובה השמש היה בעיקר זה בכ"ו מעלות מ"ה חלקים ושמנה שניות ממזל תאומים. סימנם כ"ו מ"ה ח'. כשתרצה לידע מקום השמש במהלכה האמצעי בכל זמן שתרצה. תקח מנין הימים שמתחלת יום העיקר עד היום שתרצה. ותוציא מהלכה האמצעי באותן הימים מן הסימנין שהודענו. והוסיף הכל על העיקר ותקבץ כל מין עם מינו. והיוצא הוא מקום השמש במהלכה האמצעי לאותו היום. כיצד הרי שרצינו לידע מקום השמש האמצעי בתחלת ליל השבת שיומו ארבעה עשר לחדש תמוז משנה זו שהיא שנת העיקר. מצאנו מנין הימים מיום העיקר עד תחלת היום זה שאנו רוצים לידע מקום השמש בו מאה יום. לקחנו אמצע מהלכה לק' יום שהוא צ"ח ל"ג נ"ג והוספנו על העיקר שהוא ז"ג ל"ב. יצא מן החשבון מאה וחמש מעלות ול"ז חלקים וכ"ה שניות. סימנן ק"ה ל"ז כ"ה. ונמצא מקומה במהלך אמצעי בתחלת ליל זה במזל סרטן בט"ו מעלות בו ול"ז חלקים ממעלה ט"ז. והאמצעי שיצא בחשבון זה פעמים יהיה בתחלת הלילה בשוה. או קודם שקיעת החמה בשעה. או אחר שקיעת החמה בשעה. ודבר זה לא תחוש לו בשמש בחשבון הראיה. שהרי אנו משלימים קירוב זה כשנחשוב לאמצע הירח. ועל הדרך הזאת תעשה תמיד לכל עת שתרצה ואפילו אחר אלף שנים. שתקבץ כל השארית ותוסיף על העיקר יצא לך המקום האמצעי. וכן תעשה באמצע הירח ובאמצע כל כוכב וכוכב. מאחר שתדע מהלכו ביום אחד כמה הוא ותדע העיקר שממנו תתחיל. ותקבץ מהלכו לכל השנים והימים שתרצה ותוסיף על העיקר ויצא לך מקומו במהלך אמצעי. וכן תעשה בגובה השמש תוסיף מהלכו באותם הימים או השנים על העיקר יצא לך מקום גובה השמש לאותו היום שתרצה. וכן אם תרצה לעשות עיקר אחר שתתחיל ממנו חוץ מעיקר זה שהתחלנו ממנו בשנה זו. כדי שיהיה אותו עיקר בתחלת שנת מחזור ידוע. או בתחלת מאה מן המאות. הרשות בידך. ואם תרצה להיות העיקר שתתחיל ממנו משנים שעברו קודם עיקר זה לאחר כמה שנים מעיקר זה הדרך ידועה. כיצד היא הדרך. כבר ידעת מהלך השמש לשנה סדורה ומהלכה לכ"ט יום ומהלכה ליום אחד. ודבר ידוע שהשנה שחדשיה שלמים היא יתרה על הסדורה יום אחד. והשנה שחדשיה חסרין היא חסרה מן הסדורה יום אחד. והשנה המעוברת אם יהיו חדשיה כסדרן תהיה יתרה על השנה הסדורה שלשים יום. ואם יהיו חדשיה שלמים היא יתרה על הסדורה ל"א יום. ואם יהיו חדשיה חסרין היא יתרה על הסדורה כ"ט יום. ומאחר שכל הדברים האלו ידועים תוציא מהלך אמצע השמש לכל השנים והימים שתרצה ותוסיף על העיקר שעשינו. יצא לך אמצעה ליום שתרצה משנים הבאות. ותעשה אותו היום עיקר. או תגרע האמצע שהוצאת מן העיקר שעשינו ויצא לך העיקר ליום שתרצה משנים שעברו. ותעשה אותו אמצע העיקר. וכזה תעשה באמצע הירח ושאר הכוכבים אם יהיו ידועים לך. וכבר נתבאר לך מכלל דברינו שכשם שתדע אמצע השמש לכל יום שתרצה מימים הבאים כך תדע אמצעה לכל יום שתרצה מימים שעברו</div>

There is a point in the Sun's sphere, and likewise in the spheres of the other seven stars, such that when the star is at it, it is at its highest above the Earth. That point of the sphere of the Sun and of the other stars, apart from the Moon, turns evenly, and its motion is about one degree in every seventy years. This point is called the govah of the Sun. Its motion in every ten days is one second and half a second, the half being 30 thirds. So its motion in 100 days is 15 seconds; in 1,000 days, two minutes and 30 seconds; in 10,000 days, 25 minutes. Its motion in 29 days is four seconds and a little more, and in an ordered year 53 seconds. We have already said that the epoch from which this calculation begins is the start of the night of Thursday whose day is the third of Nisan of the year 4938 from Creation. The Sun's place by its mean motion at this epoch was 7 degrees, 3 minutes and 32 seconds of mazal Taleh (sign ז' ג' ל"ב). The govah of the Sun at this epoch was at 26 degrees, 45 minutes and 8 seconds of mazal Te'omim (sign כ"ו מ"ה ח'). When you wish to know the Sun's place by its mean motion at any time you wish, take the number of days from the start of the day of the epoch to the day you want, find its mean motion in those days from the signs we have given, and add it all to the epoch, adding each kind to its kind. The result is the Sun's place by its mean motion for that day. How? Suppose we wanted to know the mean Sun at the start of the night of Shabbat whose day is the fourteenth of Tammuz of this year, the year of the epoch. We found the number of days from the day of the epoch to the start of the day we want to be 100 days. We took its mean motion for 100 days, which is 98°33′53″, and added it to the epoch, which is 7°3′32″. The calculation gave 105 degrees, 37 minutes and 25 seconds (sign ק"ה ל"ז כ"ה). So its place by its mean motion at the start of this night is in mazal Sartan, 15 degrees into it and 37 minutes of the 16th degree. The mean place found by this calculation is sometimes at the start of the night exactly, or an hour before sunset, or an hour after sunset. Do not be concerned about this for the Sun in the calculation of the sighting, because we make up this approximation when we calculate the mean Moon. In this way always do for any time you wish, even after a thousand years: gather all the remainders and add them to the epoch, and you have the mean place. Do the same for the mean Moon and for the mean of every star, once you know how much it moves in one day and know the epoch you start from: gather its motion for all the years and days you wish and add it to the epoch, and you have its place by its mean motion. Do the same for the govah of the Sun: add its motion in those days or years to the epoch, and you have the place of the govah of the Sun for the day you want. Likewise, if you wish to make yourself another epoch to start from, other than the epoch we started from in this year, so that the epoch stands at the start of a known cycle or at the start of one of the centuries, you may. And if you wish the epoch you start from to be in years that passed before this epoch, or some years after it, the way is known. What is the way? You already know the Sun's motion for an ordered year, for 29 days and for one day. It is known that a year whose months are full is one day more than an ordered year, a year whose months are lacking is one day less than an ordered year, and a leap year whose months are in order is thirty days more than an ordered year; if its months are full it is 31 days more, and if its months are lacking, 29 days more. Since all these things are known, find the mean Sun's motion for all the years and days you wish and add it to the epoch we made, and you have its mean for the day you want in years to come; make that day an epoch. Or subtract the mean you found from the epoch we made, and you have the epoch for the day you want in years past; make that the mean of the epoch. Do likewise for the mean Moon and the other stars, if they are known to you. And it is already clear from all we have said that just as you know the mean Sun for any day you wish in days to come, so you know its mean for any day you wish in days past.

Approved / change: 

### 13:1

<div dir="rtl">אם תרצה לידע מקום השמש האמתי בכל יום שתרצה. תוציא תחלה מקומה האמצעי לאותו היום על הדרך שביארנו. ותוציא מקום גובה השמש. ותגרע מקום גובה השמש ממקום השמש האמצעי והנשאר הוא הנקרא מסלול השמש.</div>

If you wish to know the Sun's true place on any day you wish, first find its mean place for that day in the way we explained, and find the place of the govah of the Sun. Subtract the place of the govah of the Sun from the Sun's mean place; what remains is called the course of the Sun.

Approved / change: 

### 13:2

<div dir="rtl">ותראה כמה מעלות הוא מסלול השמש. אם היה המסלול פחות מק"פ מעלות. תגרע מנת המסלול ממקום השמש האמצעי. ואם היה המסלול יותר על ק"פ מעלות עד ש"ס תוסיף מנת המסלול על מקום השמש האמצעי. ומה שיהיה אחר שתוסיף עליו או תגרע ממנו הוא המקום האמתי.</div>

See how many degrees the course of the Sun is. If the course is less than 180 degrees, subtract the equation of the course from the Sun's mean place. If the course is more than 180 degrees, up to 360, add the equation of the course to the Sun's mean place. What results after you add to it or subtract from it is the true place.

Approved / change: 

### 13:3

<div dir="rtl">ודע שאם יהיה המסלול מאה ושמונים בשוה או ש"ס בשוה. אין לו מנה אלא יהיה המקום האמצעי הוא המקום האמתי.</div>

Know that if the course is exactly 180 or exactly 360, it has no equation, and the mean place is the true place.

Approved / change: 

### 13:4

<div dir="rtl">וכמה היא מנת המסלול. אם יהיה המסלול עשר מעלות. תהיה מנתו כ' חלקים. ואם יהיה כ' מעלות תהיה מנתו מ' חלקים. ואם יהיה ל' מעלות תהיה מנתו נ"ח חלקים. ואם יהיה מ' מעלות תהיה מנתו מעלה אחת וט"ו חלקים. ואם יהיה נ' מעלות תהיה מנתו מעלה אחת וכ"ט חלקים. ואם יהיה ס' מעלות תהיה מנתו מעלה אחת ומ"א חלקים. ואם יהיה ע' מעלות תהיה מנתו מעלה אחת ונ"א חלקים. ואם יהיה פ' מעלות תהיה מנתו מעלה ונ"ז חלקים. ואם יהיה צ' מעלות תהיה מנתו מעלה אחת ונ"ט חלקים. ואם יהיה ק' מעלות תהיה מנתו מעלה אחת ונ"ח חלקים. ואם יהיה ק"י תהיה מנתו מעלה אחת ונ"ג חלקים. ואם יהיה ק"כ תהיה מנתו מעלה אחת ומ"ה חלקים. ואם יהיה ק"ל תהיה מנתו מעלה אחת ול"ג חלקים. ואם יהיה ק"מ תהיה מנתו מעלה אחת וי"ט חלקים. ואם יהיה ק"נ תהיה מנתו מעלה אחת וחלק אחד. ואם יהיה ק"ס תהיה מנתו מ"ב חלקים. ואם יהיה ק"ע תהיה מנתו כ"א חלקים. ואם יהיה ק"פ בשוה אין לו מנה כמו שביארנו אלא מקום השמש האמצעי הוא מקומה האמתי.</div>

How much is the equation of the course? If the course is 10 degrees, its equation is 20 minutes. If 20 degrees, its equation is 40 minutes. If 30 degrees, 58 minutes. If 40 degrees, one degree and 15 minutes. If 50 degrees, one degree and 29 minutes. If 60 degrees, one degree and 41 minutes. If 70 degrees, one degree and 51 minutes. If 80 degrees, one degree and 57 minutes. If 90 degrees, one degree and 59 minutes. If 100 degrees, one degree and 58 minutes. If 110, one degree and 53 minutes. If 120, one degree and 45 minutes. If 130, one degree and 33 minutes. If 140, one degree and 19 minutes. If 150, one degree and one minute. If 160, 42 minutes. If 170, 21 minutes. If it is exactly 180, it has no equation, as we explained, and the Sun's mean place is its true place.

Approved / change: 

### 13:5

<div dir="rtl">היה המסלול יותר על ק"פ מעלות. תגרע אותו מש"ס מעלות ותדע מנתו. כיצד הרי שהיה המסלול ר' מעלות. תגרע אותו מש"ס תשאר ק"ס מעלות. וכבר הודענו שמנת ק"ס מעלות מ"ב חלקים. וכן מנת המאתים מ"ב חלקים.</div>

If the course is more than 180 degrees, subtract it from 360 degrees and find its equation. How? Suppose the course is 200 degrees. Subtract it from 360 and 160 degrees remain. We have already given the equation of 160 degrees as 42 minutes; so the equation of 200 is also 42 minutes.

Approved / change: 

### 13:6

<div dir="rtl">וכן אם היה המסלול ש' מעלות. תגרע אותו מש"ס ישאר ס'. וכבר ידעת שמנת ס' מעלות מעלה אחת ומ"א חלקים. וכן היא מנת הש' מעלות. ועל דרך זו בכל מנין ומנין.</div>

Likewise, if the course is 300 degrees, subtract it from 360 and 60 remain. You already know that the equation of 60 degrees is one degree and 41 minutes; that is also the equation of 300 degrees. And so for every number.

Approved / change: 

### 13:7

<div dir="rtl">הרי שהיה המסלול ס"ה מעלות. וכבר ידענו שמנת הששים היא מעלה אחת ומ"א חלקים. ומנת הע' היא מעלה אחת ונ"א חלקים. נמצא בין שתי המנות י' חלקים. ולפי חשבון המעלות יהיה לכל מעלה חלק אחד. ויהיה מנת המסלול שהוא ס"ה מעלה אחת ומ"ו חלקים.</div>

Suppose the course is 65 degrees. We already know that the equation of 60 is one degree and 41 minutes and the equation of 70 is one degree and 51 minutes. The two equations differ by 10 minutes, so by the count of the degrees each degree has one minute, and the equation of a course of 65 is one degree and 46 minutes.

Approved / change: 

### 13:8

<div dir="rtl">וכן אילו היה המסלול ס"ז היתה מנתו מעלה אחת ומ"ח חלקים. ועל דרך זו תעשה בכל מסלול שיהיה במניינו אחדים עם העשרות. בין בחשבון השמש בין בחשבון הירח.</div>

Likewise, if the course were 67, its equation would be one degree and 48 minutes. In this way do for every course whose number has units with the tens, both in the calculation of the Sun and in the calculation of the Moon.

Approved / change: 

### 13:9

<div dir="rtl">כיצד הרי שרצינו לידע מקום השמש האמתי בתחלת ליל השבת י"ד יום לחדש תמוז משנה זו. תוציא אמצע השמש תחלה לעת הזאת. וסימנו ק"ה ל"ז כ"ח כמו שביארנו. ותוציא מקום גובה השמש לעת הזאת. יצא לך סימנו פ"ו מ"ה כ"ג. ותגרע מקום הגובה מן האמצעי. יצא לך המסלול י"ח מעלות ונ"ב חלקים ושתי שניות. סימנם י"ח נ"ב ב'. ואל תקפיד בכל מסלול על החלקים אלא אם יהיו פחות משלשים אל תפנה אליהם. ואם היו שלשים או יותר תחשב אותם מעלה אחת ותוסיף אותה על מנין מעלות המסלול. לפיכך יהיה מסלול זה י"ט מעלות ותהיה מנתו על הדרך שביארנו ל"ח חלקים.</div>

How? Suppose we wanted to know the Sun's true place at the start of the night of Shabbat, the fourteenth day of Tammuz of this year. First find the mean Sun for this time; its sign is ק"ה ל"ז כ"ח, as we explained [the transcription prints 28 seconds here; 12:2 has 25]. Find the place of the govah of the Sun for this time; its sign comes out פ"ו מ"ה כ"ג (86°45′23″). Subtract the place of the govah from the mean: the course comes out 18 degrees, 52 minutes and 2 seconds (sign י"ח נ"ב ב'). Do not insist on the minutes in any course: if they are fewer than thirty, ignore them; if they are thirty or more, count them as one degree and add it to the degrees of the course. So this course is 19 degrees, and its equation, in the way we explained, is 38 minutes.

Approved / change: 

### 13:10

<div dir="rtl">ולפי שהמסלול הזה היה פחות מק"פ. תגרע המנה שהיא ל"ח חלקים מאמצע השמש ישאר ק"ד מעלות ונ"ט חלקים וכ"ה שניות. סימנם ק"ד נ"ט כ"ה. ונמצא מקום השמש האמתי בתחלת ליל זה במזל סרטן בט"ו מעלות בו פחות ל"ה שניות. ואל תפנה אל השניות כלל לא במקום השמש ולא במקום הירח ולא בשאר חשבונות הראיה. אלא חקור על החלקים בלבד. ואם יהיו השניות קרוב לשלשים עשה אותם חלק אחד והוסיפו על החלקים.</div>

Since this course was less than 180, subtract the equation, which is 38 minutes, from the mean Sun; 104 degrees, 59 minutes and 25 seconds remain (sign ק"ד נ"ט כ"ה). So the Sun's true place at the start of this night is in mazal Sartan, at 15 degrees less 35 seconds. Pay no attention to the seconds at all, neither in the place of the Sun nor in the place of the Moon nor in the other calculations of the sighting; examine the minutes alone. If the seconds are near thirty, make them one minute and add it to the minutes.

Approved / change: 

### 13:11

<div dir="rtl">ומאחר שתדע מקום השמש בכל עת שתרצה. תדע יום התקופה האמיתי כל תקופה שתרצה. בין תקופות הבאות אחר עיקר זה שממנו התחלנו. בין תקופות שעברו משנים קדמוניות</div>

Once you know the Sun's place at any time you wish, you know the true day of the tekufah, any tekufah you wish, both the tekufot that come after this epoch from which we began and the tekufot of earlier years.

Approved / change: 


## Points from the R2 audit (16 December 2026)

None of these changes a number.

1. **12:2, English, changed.** It read "one and a half seconds, which is 30 thirds", as if 1½″ were 30‴. The Hebrew "שניה אחת וחצי שניה שהיא ל' שלישיות" says the half second is 30 thirds. Now: "one second and half a second, the half being 30 thirds".
2. **12:2, English, a question.** The first sentence has "גבוה מעל הארץ כל מאורו", rendered "at its highest above the Earth". The words "כל מאורו" are not rendered. How should they read?
3. **11:2, English, changed.** "ויש מי שדקדק הרבה ולא פגע" speaks of people who did so, and "as the saying goes" was not in the Hebrew. Now: "Some have worked with great care and did not reach the right method...; they dived into mighty waters and brought up a potsherd in their hand."
4. **13:9, the bracketed note.** The note about 28″ ("[the transcription prints 28 seconds here; 12:2 has 25]") stands inside the English rendering that readers see, marked as a note. Keep it there, or move it out of the rendering?
5. **The guess beat (d7).** It now names one stretch for each answer: ten evenings in which the course runs from 355° to 5° (the true Sun moves 9°31′23″) and from 175° to 185° (10°13′23″), by the table of 13:4. Before, it took the first matching evening, and the figure changed with the evening chosen.
