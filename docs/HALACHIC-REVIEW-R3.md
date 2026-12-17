# Halachic and textual review, phase R3 (the Rambam section, Unit E: the Moon)

For the owner. Please mark each point approved, or write what should change. The Hebrew is the Wikisource transcription in `content/sources/`, shown in the app with the mark "not yet proofread". The English is written fresh for this app (not Touger, not any CC BY-NC text) and is shown only in the English interface. The header line is unchanged from R2.

## 1. Which beat cites which halacha

Each beat shows the Hebrew of every halacha in its range, the English rendering in the English interface, the quantity on the diagram and the arithmetic line from `packages/calendar`. The unit opens on day 29, the Rambam's own example (2 Iyar 4938).

| Beat | Title | Halachot | Approved / change |
|---|---|---|---|
| e1 | Two mean motions | 14:1 | |
| e2 | The rows and the epoch | 14:2–4 | |
| e3 | The time of sighting | 14:5–6 | |
| e4 | The double elongation | 15:1–3 | |
| e5 | The Moon's equation | 15:4–7 (the predict-first beat) | |
| e6 | His example: 2 Iyar 4938 | 15:8–9 (the worked example) | |
| e7 | The head and the tail | 16:1–6 | |
| e8 | The latitude | 16:7–19 | |

## 2. Points of reading

| # | Place | Point | Approved / change |
|---|---|---|---|
| 1 | 14:5 | The transcription gives 15 minutes for the seasonal adjustment in one pair of mazalot (Te'omim to Aryeh) where the order of the list and the matching subtractions give 30. The English renders the text as printed with a bracketed note; the calendar and the beat use 30 (shown as "+30′" / "−30′"). | |
| 2 | 15:6 | The table of the Moon's equation prints 4°20′ at 120, 3°48′ at 150 and 1°59′ at 170. The neighbouring entries require 4°40′, 2°48′ and 0°59′, and the calendar uses those. The English renders the text as printed with bracketed notes. Same as R0-2; to check against the Vilna scan. | |
| 3 | 15:8 | The worked example prints 180 for the correct course where 103 plus 5 gives 108, which 15:9 itself uses. | |
| 4 | 15:9 | The transcription gives the true Moon as 48°33′39″; the subtraction 53°36′39″ − 5°01′ gives 48°35′39″, and the place that follows (Shor, 18°36′) agrees with that. The beat shows the calendar's 48°35′39″. | |
| 5 | 16:14 | The transcription opens 16:14 with a sentence that belongs to the end of 16:19 ("This is the Moon's latitude at the start of this night..."). The rendering keeps it in brackets as a note and does not translate it as part of 16:14. | |
| 6 | 15:8 | The Rambam calls the night "ליל ערב שבת", the night that begins Friday, 2 Iyar 4938. A check holds that 2 Iyar 4938 is a Friday (day 5 counted from Sunday as 0). | |
| 7 | 14:1 | The Rambam names a large sphere carrying a small one and gives no sizes. His table of 15:6 fixes only the proportion of the small circle to its distance from the Earth. The drawing uses radius 5;15 parts at the distance 58;36, fitted to that table (worst difference 2.17′ at 90). The beat and the small circle's card now say exactly this and name no outside author; the Almagest is named only in the optional "full construction" layer (R3 audit S3, owner's question 2, recommended reading). The honesty tag is "model". | |
| 8 | 15:3 | The addition to the course (15:3) is read from his table. The beat adds that the full construction of the Almagest gives a correction within 0.73° of this table, marked as a model's reading, not his words. | |
| 9 | 16 | The inclined circle uses his 5 degrees; the latitude table of 16:11 is reproduced within 0.44′ by 5·sin(course). The "full construction" layer (the far side point and deferent centre) is labelled Almagest, "Not in the Rambam's text", and is off by default. | |
| 10 | 15:4–7 | The predict-first beat asks at which correct course the equation is greatest. The answer shown is about 100 (his table peaks at 5°08′ near there, not at 90). No praise and no score. | |
| 11 | all | No commentary is named because none is transcribed in `content/sources/` for chapters 14–16 (R0-3). | |
| 12 | 15:2 | On an evening the Rambam's rule does not cover, he gives no equation and no true Moon. The diagram then labels the angle at the Earth "Equation by Ptolemy's construction", tagged Model, and its card names the Almagest, book V, "Not in the Rambam's text". The Moon's own chip on such an evening reads "Ptolemy, the Almagest, book V. Not in the Rambam's text; he gives no rule for this evening (15:2)." (R3 audit B1, S1; owner's question 1, recommended reading.) | |
| 13 | 15:4 | With the "full construction" layer on, on an evening he computes, the Almagest's own Moon is drawn and labelled with its distance from his true Moon (2 Iyar 4938: 3′42″), tagged Model (R3 audit S2; SPEC-RAMBAM-MODEL 4.1). | |
| 14 | 13:4 | Beat d3 now says the offset 2;04,54 is the closest size by its worst entry, and that sizes a few seconds either side fit the table almost as well (R3 audit remark on least squares). | |

## 3. The English renderings (34 halachot, 14:1–16:19)

### 14:1

<div dir="rtl">הירח שני מהלכים אמצעיים יש לו. הירח עצמו מסבב בגלגל קטן שאינו מקיף את העולם כולו. ומהלכו האמצעי באותו הגלגל הקטן נקרא אמצעי המסלול. והגלגל הקטן עצמו מסבב בגלגל גדול המקיף את העולם. ובמהלך אמצעי זה של גלגל הקטן באותו הגלגל הגדול המקיף את העולם הוא הנקרא אמצע הירח. מהלך אמצע הירח ביום אחד י"ג מעלות וי' חלקים ול"ה שניות. סימנם י"ג יל"ה.</div>

The Moon has two mean motions. The Moon itself turns in a small sphere that does not surround the whole world, and its mean motion in that small sphere is called the mean course. The small sphere itself turns in a large sphere that surrounds the world, and this mean motion of the small sphere within the large sphere that surrounds the world is what is called the mean Moon. The mean Moon's motion in one day is 13 degrees, 10 minutes and 35 seconds (sign י"ג יל"ה).

Approved / change: 

### 14:2

<div dir="rtl">נמצא מהלכו בעשרה ימים קל"א מעלות ומ"ה חלקים וחמשים שניות. סימנם קל"א מה"נ. ונמצא שארית מהלכו בק' יום רל"ז מעלות ול"ח חלקים וכ"ג שניות. סימנם רל"ז ל"ח כ"ג. ונמצאת שארית מהלכו באלף יום רי"ו מעלות וכ"ג חלקים ונ' שניות. סימנם רי"ו כג"ן. ונמצא שארית מהלכו בי' אלפים יום ג' מעלות ונ"ח חלקים וכ' שניות. סימנם ג' נ"ח כ'. ונמצא שארית מהלכו בכ"ט יום כ"ב מעלות וששה חלקים ונ"ו שניות. סימנם כ"ב ונ"ו. ונמצא שארית מהלכו בשנה סדורה שמ"ד מעלות וכ"ו חלקים ומ"ג שניות. סימן להם שד"ם כ"ו מ"ג. ועל דרך זו תכפול לכל מנין ימים או שנים שתרצה.</div>

So its motion in ten days is 131 degrees, 45 minutes and 50 seconds (sign קל"א מה"נ). The remainder of its motion in 100 days is 237 degrees, 38 minutes and 23 seconds (sign רל"ז ל"ח כ"ג); in 1,000 days, 216 degrees, 23 minutes and 50 seconds (sign רי"ו כג"ן); in 10,000 days, 3 degrees, 58 minutes and 20 seconds (sign ג' נ"ח כ'). The remainder of its motion in 29 days is 22 degrees, 6 minutes and 56 seconds (sign כ"ב ונ"ו), and in an ordered year 344 degrees, 26 minutes and 43 seconds (sign שד"ם כ"ו מ"ג). In this way you multiply for any count of days or years you wish.

Approved / change: 

### 14:3

<div dir="rtl">ומהלך אמצע המסלול ביום אחד י"ג מעלות ושלשה חלקים ונ"ד שניות. סימנם י"ג גנ"ד. נמצא מהלכו בעשרה ימים ק"ל מעלות ל"ט חלקים בלא שניות. סימנם ק"ל ל"ט. ונמצא שארית מהלכו במאה יום רכ"ו מעלות וכ"ט חלקים ונ"ג שניות. סימנם רכ"ו כ"ט נ"ג. ונמצא שארית מהלכו באלף יום ק"ד מעלות ונ"ח חלקים וחמשים שניות. סימנם ק"ד נח"ן. ונמצא שארית מהלכו בעשרת אלפים יום שכ"ט מעלות ומ"ח חלקים ועשרים שניות. סימנם שכ"ט מח"כ. ונמצא שארית מהלכו בכ"ט יום י"ח מעלות ונ"ג חלקים וד' שניות. סימנם י"ח נג"ד.</div>

The motion of the mean course in one day is 13 degrees, 3 minutes and 54 seconds (sign י"ג גנ"ד). So its motion in ten days is 130 degrees and 39 minutes, with no seconds (sign ק"ל ל"ט). The remainder of its motion in 100 days is 226 degrees, 29 minutes and 53 seconds (sign רכ"ו כ"ט נ"ג); in 1,000 days, 104 degrees, 58 minutes and 50 seconds (sign ק"ד נח"ן); in 10,000 days, 329 degrees, 48 minutes and 20 seconds (sign שכ"ט מח"כ); and in 29 days, 18 degrees, 53 minutes and 4 seconds (sign י"ח נג"ד).

Approved / change: 

### 14:4

<div dir="rtl">ונמצא שארית מהלכו בשנה סדורה ש"ה מעלות וי"ג שניות בלא חלקים. סימנם ש"ה י"ג. מקום אמצע הירח היה בתחלת ליל חמישי שהוא העיקר לחשבונות אלו במזל שור מעלה אחת וי"ד חלקים ומ"ג שניות. סימנם א' י"ד מ"ג. ואמצע המסלול היה בעיקר זה פ"ד מעלות וכ"ח חלקים ומ"ב שניות. סימנם פ"ד כ"ח מ"ב. מאחר שתדע מהלך אמצע הירח והאמצע שהוא העיקר שעליו תוסיף. תדע מקום אמצע הירח בכל יום שתרצה על דרך שעשית באמצע השמש. ואחר שתוציא אמצע הירח לתחלת הלילה שתרצה התבונן בשמש ודע באי זה מזל הוא.</div>

The remainder of its motion in an ordered year is 305 degrees and 13 seconds, with no minutes (sign ש"ה י"ג). The place of the mean Moon at the start of the night of Thursday, which is the epoch of these calculations, was in mazal Shor, one degree, 14 minutes and 43 seconds (sign א' י"ד מ"ג). The mean course at this epoch was 84 degrees, 28 minutes and 42 seconds (sign פ"ד כ"ח מ"ב). Once you know the motion of the mean Moon and the mean that is the epoch to which you add, you know the place of the mean Moon on any day you wish, in the way you did for the mean Sun. After you find the mean Moon for the start of the night you wish, look at the Sun and know in which mazal it is.

Approved / change: 

### 14:5

<div dir="rtl">אם היתה השמש מחצי מזל דגים עד חצי מזל טלה. תניח אמצע הירח כמות שהוא. ואם תהיה השמש מחצי מזל טלה עד תחלת מזל תאומים. תוסיף על אמצע הירח ט"ו חלקים. ואם תהיה השמש מתחלת מזל תאומים עד תחלת מזל אריה. תוסיף על אמצע הירח ט"ו חלקים. ואם תהיה השמש מתחלת מזל אריה עד חצי מזל בתולה תוסיף על אמצע הירח ט"ו חלקים. ואם תהיה השמש מחצי מזל בתולה עד חצי מזל מאזנים. הנח אמצע הירח כמות שהוא. ואם תהיה השמש מחצי מזל מאזנים עד תחלת מזל קשת. תגרע מאמצע הירח ט"ו חלקים. ואם תהיה השמש מתחלת מזל קשת עד תחלת מזל דלי. תגרע מאמצע הירח ל' חלקים. ואם תהיה השמש מתחלת מזל דלי עד חצי מזל דגים. תגרע מאמצע הירח ט"ו חלקים.</div>

If the Sun is from the middle of mazal Dagim to the middle of mazal Taleh, leave the mean Moon as it is. If the Sun is from the middle of mazal Taleh to the start of mazal Te'omim, add 15 minutes to the mean Moon. If the Sun is from the start of mazal Te'omim to the start of mazal Aryeh, add 15 minutes to the mean Moon [so the transcription; the order of the list and the matching subtractions give 30 minutes here, and the calendar uses 30]. If the Sun is from the start of mazal Aryeh to the middle of mazal Betulah, add 15 minutes to the mean Moon. If the Sun is from the middle of mazal Betulah to the middle of mazal Moznayim, leave the mean Moon as it is. If the Sun is from the middle of mazal Moznayim to the start of mazal Keshet, subtract 15 minutes from the mean Moon. If the Sun is from the start of mazal Keshet to the start of mazal Deli, subtract 30 minutes from the mean Moon. If the Sun is from the start of mazal Deli to the middle of mazal Dagim, subtract 15 minutes from the mean Moon.

Approved / change: 

### 14:6

<div dir="rtl">ומה שיהיה האמצע אחר שתוסיף עליו או תגרע ממנו או תניח אותו כמות שהוא. הוא אמצע הירח לאחר שקיעת החמה בכמו שליש שעה באותו הזמן שתוציא האמצע לו. וזה הוא הנקרא אמצע הירח לשעת הראיה</div>

The mean, after you add to it, subtract from it or leave it as it is, is the mean Moon about a third of an hour after sunset at the time for which you find the mean. This is what is called the mean Moon at the time of sighting.

Approved / change: 

### 15:1

<div dir="rtl">אם תרצה לידע מקום הירח האמתי בכל יום שתרצה. תוציא תחלה אמצע הירח לשעת הראייה לאותו הלילה שתרצה. וכן תוציא אמצע המסלול ואמצע השמש לאותו העת. ותגרע אמצע השמש מאמצע הירח. והנשאר תכפול אותו. וזהו הנקרא מרחק הכפול.</div>

If you wish to know the Moon's true place on any day you wish, first find the mean Moon at the time of sighting for the night you wish. Likewise find the mean course and the mean Sun for that time. Subtract the mean Sun from the mean Moon and double the remainder. This is what is called the double elongation.

Approved / change: 

### 15:2

<div dir="rtl">וכבר הודענו שלא באנו בכל אלו החשבונות שעשינו בפרקים אלו אלא לדעת ראיית הירח. ולעולם אי אפשר שיהיה מרחק זה הכפול בליל הראייה שיראה בה הירח אלא מחמש מעלות עד ס"ב מעלות. ואי אפשר שיוסיף על זה ולא יגרע ממנו.</div>

We have already made known that in all the calculations we have made in these chapters our only aim is to know the sighting of the Moon. On a night of sighting on which the Moon is seen, this double elongation can only be from five degrees to 62 degrees; it cannot be more than this, nor less.

Approved / change: 

### 15:3

<div dir="rtl">והואיל והדבר כן. התבונן במרחק זה הכפול. אם יהיה המרחק הכפול חמש מעלות או קרוב לחמש אין חוששין לתוספת ולא תוסיף כלום. ואם יהיה המרחק הכפול משש מעלות עד אחד עשר מעלות תוסיף על אמצע המסלול מעלה אחת. ואם יהיה מרחק הכפול משתים עשר מעלות עד י"ח מעלות תוסיף על אמצע המסלול שתי מעלות. ואם יהיה המרחק הכפול מי"ט מעלות עד כ"ד מעלות תוסיף על אמצע המסלול שלש מעלות. ואם יהיה המרחק הכפול מכ"ה מעלות עד ל"א מעלות תוסיף על אמצע המסלול ד' מעלות. ואם יהיה המרחק הכפול מל"ב מעלות עד ל"ח מעלות תוסיף על אמצע המסלול ה' מעלות. ואם יהיה המרחק הכפול מל"ט מעלות עד מ"ה מעלות תוסיף על אמצע המסלול שש מעלות. ואם יהיה המרחק הכפול ממ"ו מעלות עד נ"א מעלות תוסיף על אמצע המסלול שבע מעלות. ואם יהיה המרחק הכפול מנ"ב מעלות עד נ"ט מעלות תוסיף על אמצע המסלול ח' מעלות. ואם יהיה המרחק הכפול מס' מעלות עד ס"ג מעלות תוסיף על אמצע המסלול ט' מעלות. ומה שיהיה אמצע המסלול אחר שתוסיף עליו מעלות אלו הוא הנקרא מסלול הנכון.</div>

Since this is so, look at the double elongation. If the double elongation is five degrees or near five, there is no concern with an addition, and add nothing. If the double elongation is from six degrees to eleven degrees, add one degree to the mean course. From twelve degrees to 18 degrees, add two degrees to the mean course. From 19 degrees to 24 degrees, add three degrees. From 25 degrees to 31 degrees, add four degrees. From 32 degrees to 38 degrees, add five degrees. From 39 degrees to 45 degrees, add six degrees. From 46 degrees to 51 degrees, add seven degrees. From 52 degrees to 59 degrees, add eight degrees. From 60 degrees to 63 degrees, add nine degrees to the mean course. The mean course after you add these degrees to it is what is called the correct course.

Approved / change: 

### 15:4

<div dir="rtl">ואחר כך תראה כמה מעלות הוא המסלול הנכון. אם היה פחות מק"פ מעלות תגרע מנת המסלול הזה הנכון מאמצע הירח לשעת הראייה. ואם היה המסלול הנכון יותר על ק"פ מעלות עד ש"ס תוסיף מנת זה המסלול הנכון על אמצע הירח לשעת הראייה. ומה שיהיה האמצע אחר שתוסיף עליו או תגרע ממנו הוא מקום הירח האמיתי לשעת הראייה.</div>

Then see how many degrees the correct course is. If it is less than 180 degrees, subtract the equation of this correct course from the mean Moon at the time of sighting. If the correct course is more than 180 degrees, up to 360, add the equation of this correct course to the mean Moon at the time of sighting. The mean, after you add to it or subtract from it, is the Moon's true place at the time of sighting.

Approved / change: 

### 15:5

<div dir="rtl">ודע שאם יהיה המסלול הנכון ק"פ בשוה או ש"ס בשוה אין לו מנה. אלא יהיה מקום הירח האמצעי לשעת הראייה הוא מקום האמיתי.</div>

Know that if the correct course is exactly 180 or exactly 360, it has no equation; the Moon's mean place at the time of sighting is its true place.

Approved / change: 

### 15:6

<div dir="rtl">וכמה הוא מנת המסלול. אם יהיה המסלול הנכון עשר מעלות תהיה מנתו נ' חלקים. ואם יהיה המסלול הנכון כ' מעלות תהיה מנתו מעלה אחת ול"ח חלקים. ואם יהיה שלשים תהיה מנתו שתי מעלות וכ"ד חלקים. ואם יהיה מ' תהיה מנתו שלש מעלות וששה חלקים. ואם יהיה נ' תהיה מנתו שלש מעלות ומ"ד חלקים. ואם יהיה ס' תהיה מנתו ארבע מעלות וט"ז חלקים. ואם יהיה ע' תהיה מנתו ארבע מעלות ומ"א חלקים. ואם יהיה פ' תהיה מנתו חמש מעלות. ואם יהיה צ' תהיה מנתו חמש מעלות וה' חלקים. ואם יהיה ק' תהיה מנתו ה' מעלות וח' חלקים. ואם יהיה ק"י תהיה מנתו ד' מעלות ונ"ט חלקים. ואם יהיה ק"כ תהיה מנתו ד' מעלות וכ' חלקים. ואם יהיה ק"ל תהיה מנתו ד' מעלות וי"א חלקים. ואם יהיה ק"מ תהיה מנתו ג' מעלות ול"ג חלקים. ואם יהיה ק"נ תהיה מנתו שלש מעלות ומ"ח חלקים. ואם יהיה ק"ס תהיה מנתו מעלה אחת ונ"ו חלקים. ואם יהיה ק"ע תהיה מנתו מעלה אחת ונ"ט חלקים. ואם יהיה ק"פ בשוה אין לו מנה כמו שאמרנו אלא מקום הירח האמצעי הוא מקום האמיתי.</div>

How much is the equation of the course? If the correct course is ten degrees, its equation is 50 minutes. If the correct course is 20 degrees, its equation is one degree and 38 minutes. If it is 30, its equation is two degrees and 24 minutes. If 40, three degrees and 6 minutes. If 50, three degrees and 44 minutes. If 60, four degrees and 16 minutes. If 70, four degrees and 41 minutes. If 80, five degrees. If 90, five degrees and 5 minutes. If 100, five degrees and 8 minutes. If 110, four degrees and 59 minutes. If 120, four degrees and 20 minutes [so the transcription; the neighbouring entries require 4 degrees and 40 minutes, which the calendar uses]. If 130, four degrees and 11 minutes. If 140, three degrees and 33 minutes. If 150, three degrees and 48 minutes [so the transcription; it must lie between 3°33′ and 1°56′, and the calendar uses 2 degrees and 48 minutes]. If 160, one degree and 56 minutes. If 170, one degree and 59 minutes [so the transcription; it must lie between 1°56′ and nothing, and the calendar uses 59 minutes]. If it is exactly 180, it has no equation, as we said, and the Moon's mean place is its true place.

Approved / change: 

### 15:7

<div dir="rtl">ואם יהיה המסלול הנכון יותר על ק"פ מעלות. תגרע אותו מש"ס ותדע מנתו כדרך שעשית במסלול השמש. וכן אם יהיו במנין המסלול אחדים עם העשרות תקח מן היותר שבין שתי המנות האחדים. כדרך שביארנו במסלול השמש במנות שלו כך תעשה במסלול הנכון במנות שלו.</div>

If the correct course is more than 180 degrees, subtract it from 360 and find its equation, as you did with the Sun's course. Likewise, if the number of the course has units with the tens, take for the units from the difference between the two equations, as we explained for the equations of the Sun's course; so do with the correct course and its equations.

Approved / change: 

### 15:8

<div dir="rtl">כיצד הרי שרצינו לידע מקום הירח האמיתי בתחלת ליל ערב שבת שיומו שני לחדש אייר משנה זו שהיא שנת העיקר. ומנין הימים הגמורים מתחלת ליל העיקר עד תחילת ליל זה שאנו רוצים לידע מקום הירח האמיתי בו כ"ט יום. תוציא אמצע השמש תחלת ליל זה. יצא לך אמצעו ל"ה מעלות ול"ח חלקים ול"ג שניות. סימנם ל"ה ל"ח ל"ג. ותוציא אמצע הירח לשעת הראייה לעת זו. יצא לך אמצעו נ"ג מעלות ול"ו חלקים ול"ט שניות. סימנם נ"ג ל"ו ל"ט. ותוציא אמצע המסלול לעת זו יצא לך אמצעו ק"ג מעלות וכ"א חלקים ומ"ו שניות. סימנם ק"ג כ"א מ"ו. תגרע אמצע השמש מאמצע הירח ישאר י"ז מעלות ונ"ח חלקים ושש שניות. וזה הוא המרחק. תכפול אותו יצא לך המרחק הכפול ל"ה מעלות ונ"ו חלקים וי"ב שניות. סימנם ל"ה נ"ו י"ב. לפיכך תוסיף על אמצע המסלול חמש מעלות כמו שהודענו ויצא לך המסלול הנכון ק"פ מעלות וכ"א חלקים. ואין מקפידין על החלקים במסלול כדרך שביארנו בשמש.</div>

How? Suppose we wanted to know the Moon's true place at the start of the night of Shabbat eve whose day is the second of the month of Iyar of this year, the year of the epoch. The number of whole days from the start of the night of the epoch to the start of this night for which we want the Moon's true place is 29 days. Find the mean Sun at the start of this night: its mean comes out 35 degrees, 38 minutes and 33 seconds (sign ל"ה ל"ח ל"ג). Find the mean Moon at the time of sighting for this time: its mean comes out 53 degrees, 36 minutes and 39 seconds (sign נ"ג ל"ו ל"ט). Find the mean course for this time: its mean comes out 103 degrees, 21 minutes and 46 seconds (sign ק"ג כ"א מ"ו). Subtract the mean Sun from the mean Moon; 17 degrees, 58 minutes and 6 seconds remain, and this is the elongation. Double it: the double elongation comes out 35 degrees, 56 minutes and 12 seconds (sign ל"ה נ"ו י"ב). Therefore add five degrees to the mean course, as we made known, and the correct course comes out 180 degrees and 21 minutes [so the transcription; 103 and 5 give 108, which 15:9 has]. We do not insist on the minutes in the course, as we explained for the Sun.

Approved / change: 

### 15:9

<div dir="rtl">ובאנו לחקור על מנת זה המסלול הנכון שהוא ק"ח נמצאת מנה שלו חמש מעלות וחלק אחד. ולפי שהמסלול הנכון היה פחות מק"פ תגרע המנה שהוא חמש מעלות וחלק אחד מן אמצע הירח. ישאר מ"ח מעלות ול"ג חלקים ול"ט שניות. תעשה השניות חלק ותוסיף על החלקים. ונמצא מקום הירח האמיתי בשעה זו במזל שור בי"ח מעלות ול"ו חלקים ממעלת י"ט. סימנם י"ח ל"ו. ועל הדרך הזה תדע מקום הירח האמיתי בכל עת ראיה שתרצה מתחלת שנה זו שהיא העיקר עד סוף העולם</div>

We came to look up the equation of this correct course, which is 108, and found its equation five degrees and one minute. Since the correct course was less than 180, subtract the equation, five degrees and one minute, from the mean Moon; 48 degrees, 33 minutes and 39 seconds remain [so the transcription; the subtraction gives 48 degrees, 35 minutes and 39 seconds, and the place that follows agrees with that]. Make the seconds a minute and add it to the minutes. So the Moon's true place at this hour is in mazal Shor, 18 degrees and 36 minutes, in the 19th degree (sign י"ח ל"ו). In this way you know the Moon's true place at any time of sighting you wish, from the start of this year, which is the epoch, to the end of the world.

Approved / change: 

### 16:1

<div dir="rtl">העגולה שסובבת בה הירח תמיד היא נוטה מעל העגולה שסובבת בה השמש תמיד. חציה נוטה לצפון וחציה נוטה לדרום. ושתי נקודות יש בה זו כנגד זו שבהן פוגעות שתי העגולות זו בזו. לפיכך כשיהיה הירח באחת משתיהן נמצא סובב בעגולה של שמש כנגד השמש בשוה. ואם יצא הירח מאחת משתי הנקודות נמצא מהלך לצפון השמש או לדרומה. הנקודה שממנה יתחיל הירח לנטות לצפון השמש היא הנקראת ראש. והנקודה שממנה יתחיל הירח לנטות לדרום השמש היא הנקראת זנב. ומהלך שוה יש לזה הראש שאין בו לא תוספת ולא גרעון. והוא הולך במזלות אחרונית מטלה לדגים ומדגים לדלי וכן הוא סובב תמיד.</div>

The circle in which the Moon always turns is inclined from the circle in which the Sun always turns: half of it inclines to the north and half to the south. It has two points opposite each other at which the two circles meet. Therefore, when the Moon is at one of the two, it turns in the Sun's circle exactly in line with the Sun. When the Moon leaves one of the two points, it moves to the north of the Sun or to its south. The point from which the Moon begins to incline to the north of the Sun is called the head, and the point from which it begins to incline to the south of the Sun is called the tail. This head has an even motion, with neither increase nor decrease, and it moves backward through the mazalot, from Taleh to Dagim and from Dagim to Deli, and so it always turns.

Approved / change: 

### 16:2

<div dir="rtl">מהלך הראש האמצעי ביום אחד ג' חלקים וי"א שניות. נמצא מהלכו בי' ימים ל"א חלקים ומ"ז שניות. ונמצא מהלכו בק' יום ה' מעלות י"ז חלקים ומ"ג שניות. סימנם הי"ז מ"ג. ונמצא מהלכו באלף יום נ"ב מעלות ונ"ז חלקים וי' שניות. סימנם נ"ב נז"י. ונמצא שארית מהלכו בעשרת אלפים יום קס"ט מעלות ול"א חלקים ומ' שניות. סימנם קס"ט לא"מ. ונמצא מהלכו לכ"ט יום מעלה אחת ול"ב חלקים וט' שניות. וסימנם א' לב"ט. ונמצא מהלכו לשנה סדורה י"ח מעלות ומ"ד חלקים ומ"ב שניות. סימנם י"ח מ"ד מ"ב. ואמצע הראש בתחלת ליל ה' שהוא העיקר היה ק"פ מעלות ונ"ז חלקים וכ"ח שניות. סימנם ק"פ נ"ז כ"ח.</div>

The motion of the mean head in one day is 3 minutes and 11 seconds. So its motion in ten days is 31 minutes and 47 seconds; in 100 days, 5 degrees, 17 minutes and 43 seconds (sign הי"ז מ"ג); in 1,000 days, 52 degrees, 57 minutes and 10 seconds (sign נ"ב נז"י). The remainder of its motion in 10,000 days is 169 degrees, 31 minutes and 40 seconds (sign קס"ט לא"מ). Its motion in 29 days is one degree, 32 minutes and 9 seconds (sign א' לב"ט), and in an ordered year 18 degrees, 44 minutes and 42 seconds (sign י"ח מ"ד מ"ב). The mean head at the start of the night of Thursday, which is the epoch, was 180 degrees, 57 minutes and 28 seconds (sign ק"פ נ"ז כ"ח).

Approved / change: 

### 16:3

<div dir="rtl">אם תרצה לידע מקום הראש בכל עת שתרצה. תוציא אמצעם לאותו העת כדרך שתוציא אמצע השמש ואמצע הירח. ותגרע האמצע מש"ס מעלות. והנשאר הוא מקום הראש באותו העת. וכנגדו לעולם יהיה מקום הזנב.</div>

If you wish to know the place of the head at any time you wish, find its mean for that time, as you find the mean Sun and the mean Moon, and subtract the mean from 360 degrees. The remainder is the place of the head at that time, and the place of the tail is always opposite it.

Approved / change: 

### 16:4

<div dir="rtl">כיצד הרי שרצינו לידע מקום הראש לתחלת ליל ערב שבת שיומו שני לחדש אייר משנה זו שהיא שנת העיקר. ומנין הימים הגמורים מתחלת ליל העיקר עד תחלת ליל זו שאנו רוצים לידע מקום הראש בו כ"ט יום.</div>

How? Suppose we wanted to know the place of the head at the start of the night of Shabbat eve whose day is the second of the month of Iyar of this year, the year of the epoch. The number of whole days from the start of the night of the epoch to the start of this night for which we want the place of the head is 29 days.

Approved / change: 

### 16:5

<div dir="rtl">תוציא אמצע הראש לעת הזאת על הדרך שידעת. והוא שתוסיף מהלכו לכ"ט על העיקר. יצא לך אמצע הראש קפ"ב מעלות וכ"ט חלקים ול"ז שניות. סימנם קפ"ב כ"ט ל"ז. תגרע אמצע זה מש"ס ישאר לך קע"ז מעלות ול' חלקים וכ"ג שניות. סימנם קע"ז לכ"ג. וזה הוא מקום הראש. ואל תפנה אל השניות. נמצא מקום הראש במזל בתולה כ"ז מעלות ול' חלקים. ומקום הזנב כנגדו במזל דגים בכ"ז מעלות ול' חלקים.</div>

Find the mean head for this time in the way you know, that is, add its motion for 29 days to the epoch. The mean head comes out 182 degrees, 29 minutes and 37 seconds (sign קפ"ב כ"ט ל"ז). Subtract this mean from 360; 177 degrees, 30 minutes and 23 seconds remain (sign קע"ז לכ"ג), and this is the place of the head. Pay no attention to the seconds. So the place of the head is in mazal Betulah, 27 degrees and 30 minutes, and the place of the tail opposite it is in mazal Dagim, at 27 degrees and 30 minutes.

Approved / change: 

### 16:6

<div dir="rtl">לעולם יהיה בין הראש ובין הזנב חצי הגלגל בשוה. לפיכך כל מזל שתמצא בו מקום הראש יהיה הזנב במזל ז' ממנו בכמו מנין המעלות והחלקים בשוה. אם יהיה הראש בי' מעלות במזל פלוני יהיה הזנב בי' מעלות ממזל ז' ממנו.</div>

There is always exactly half the circle between the head and the tail. Therefore, whatever mazal you find the place of the head in, the tail is in the seventh mazal from it, at exactly the same number of degrees and minutes. If the head is at 10 degrees of a certain mazal, the tail is at 10 degrees of the seventh mazal from it.

Approved / change: 

### 16:7

<div dir="rtl">ומאחר שתדע מקום הראש ומקום הזנב ומקום הירח האמיתי. התבונן בשלשתן. אם מצאת הירח עם הראש או עם הזנב במעלה אחת בחלק אחד. תדע שאין הירח נוטה לא לצפון השמש ולא לדרומה. ואם ראית מקום הירח לפני מקום הראש והוא הולך כנגד הזנב. תדע שהירח נוטה לצפון השמש. ואם היה הירח לפני מקום הזנב והרי הוא הולך כנגד הראש. תדע שהירח נוטה לדרום השמש.</div>

Once you know the place of the head, the place of the tail and the Moon's true place, look at all three. If you find the Moon with the head or with the tail in the same degree and the same minute, know that the Moon inclines neither to the north of the Sun nor to its south. If you see the Moon's place ahead of the place of the head as it goes toward the tail, know that the Moon inclines to the north of the Sun. If the Moon is ahead of the place of the tail as it goes toward the head, know that the Moon inclines to the south of the Sun.

Approved / change: 

### 16:8

<div dir="rtl">הנטיה שנוטה הירח לצפון השמש או לדרומה. היא הנקראת רוחב הירח. אם היה נוטה לצפון נקרא רוחב צפוני. ואם היה נוטה לדרום נקרא רוחב דרומי. ואם היה הירח באחת משתי הנקודות לא יהיה לו רוחב כמו שביארנו.</div>

The inclination by which the Moon inclines to the north of the Sun or to its south is called the Moon's latitude. If it inclines to the north it is called north latitude, and if it inclines to the south, south latitude. If the Moon is at one of the two points, it has no latitude, as we explained.

Approved / change: 

### 16:9

<div dir="rtl">לעולם לא יהיה רוחב הירח יתר על ה' מעלות בין בצפון בין בדרום. אלא כך הוא דרכו יתחיל מן הראש ויתרחק מעט מעט. והמרחק הולך ונוסף עד שיגיע לחמש מעלות. ויחזור ויתקרב מעט מעט עד שלא יהיה לו רוחב כשיגיע לזנבו. ויחזור ויתרחק מעט עמט והמרחק נוסף עד שיגיע לחמש מעלות. ויחזור ויתקרב מעט מעט עד שלא יהיה לו רוחב.</div>

The Moon's latitude is never more than five degrees, whether north or south. Rather, this is its way: it begins from the head and moves away little by little, and the distance keeps growing until it reaches five degrees. Then it comes back closer little by little until it has no latitude when it reaches its tail. Then it moves away again little by little, and the distance grows until it reaches five degrees, and comes back closer little by little until it has no latitude.

Approved / change: 

### 16:10

<div dir="rtl">אם תרצה לידע רוחב הירח כמה הוא בכל עת שתרצה. ואם צפוני הוא או דרומי. תוציא מקום הראש ומקום הירח האמיתי לאותה העת. ותגרע מקום הראש ממקום הירח האמיתי. והנשאר הוא הנקרא מסלול הרוחב. ואם יהיה מסלול הרוחב ממעלה אחת עד ק"פ. תדע שרוחב הירח צפוני. ואם היה המסלול יתר על ק"פ תדע שרוחב הירח דרומי. ואם היה מאה ושמונים בשוה או ש"ס בשוה אין לירח רוחב כלל. ותחזור ותראה מנת מסלול הרוחב כמה היא. והוא שיעור נטייתו לצפון או לדרום. והוא הנקרא רוחב הירח הדרומי או הצפוני כמו שביארנו.</div>

If you wish to know how much the Moon's latitude is at any time you wish, and whether it is north or south, find the place of the head and the Moon's true place for that time, and subtract the place of the head from the Moon's true place. The remainder is what is called the course of the latitude. If the course of the latitude is from one degree to 180, know that the Moon's latitude is north. If the course is more than 180, know that the Moon's latitude is south. If it is exactly 180 or exactly 360, the Moon has no latitude at all. Then look again at how much the equation of the course of the latitude is. That is the measure of its inclination to the north or to the south, and it is what is called the Moon's south or north latitude, as we explained.

Approved / change: 

### 16:11

<div dir="rtl">וכמה היא מנת מסלול הרוחב. אם יהיה מסלול הרוחב עשר מעלות תהיה מנתו נ"ב חלקים. ואם יהיה המסלול הזה כ' מעלות תהיה מנתו מעלה אחת ומ"ג חלקים. ואם יהיה המסלול ל' תהיה מנתו שתי מעלות ול' חלקים. ואם יהיה המסלול מ' תהיה מנתו שלש מעלות וי"ג חלקים. ואם יהיה המסלול נ' מעלות תהיה מנתו שלש מעלות ונ' חלקים. ואם יהיה המסלול ס' תהיה מנתו ארבע מעלות וכ' חלקים. ואם יהיה המסלול ע' תהיה מנתו ד' מעלות ומ"ב חלקים. ואם יהיה המסלול פ' תהיה מנתו ד' מעלות ונ"ה חלקים. ואם יהיה המסלול צ' תהיה מנתו ה' מעלות.</div>

How much is the equation of the course of the latitude? If the course of the latitude is ten degrees, its equation is 52 minutes. If this course is 20 degrees, its equation is one degree and 43 minutes. If the course is 30, two degrees and 30 minutes. If 40, three degrees and 13 minutes. If 50 degrees, three degrees and 50 minutes. If 60, four degrees and 20 minutes. If 70, four degrees and 42 minutes. If 80, four degrees and 55 minutes. If the course is 90, its equation is five degrees.

Approved / change: 

### 16:12

<div dir="rtl">ואם יהיו אחדים עם העשרות תקח הראוי להם לפי היתר שבין שתי המנות כמו שעשית במסלול השמש ובמסלול הירח. כיצד הרי שהיה מסלול הרוחב נ"ג מעלות. וכבר ידעת שאילו היה המסלול נ' היתה מנתו שלש מעלות ונ' חלקים. ואילו היה המסלול ס' היתה מנתו ד' מעלות וכ' חלקים. נמצא היתר בין שתי המנות ל' חלקים ג' חלקים לכל מעלה. ונמצא לפי חשבון מסלול זה שהוא נ"ג שלש מעלות ונ"ט חלקים. ועל דרך זו תעשה בכל מנין ומנין.</div>

If there are units with the tens, take what is due to them by the difference between the two equations, as you did with the course of the Sun and the course of the Moon. How? Suppose the course of the latitude was 53 degrees. You already know that had the course been 50, its equation would be three degrees and 50 minutes, and had the course been 60, its equation would be four degrees and 20 minutes. So the difference between the two equations is 30 minutes, three minutes for each degree, and by the reckoning of this course, which is 53, it comes to three degrees and 59 minutes. Do this way for every number.

Approved / change: 

### 16:13

<div dir="rtl">מאחר שתדע מנתו של מסלול הרוחב עד צ' כמו שהודענוך. תדע מנות של כל מניינות המסלול. שאם יהיה המסלול יתר על צ' עד ק"פ תגרע המסלול מק"פ והנשאר תדע בו המנה.</div>

Once you know the equation of the course of the latitude up to 90, as we have made known to you, you know the equations of every number of the course: if the course is more than 90, up to 180, subtract the course from 180 and find the equation by the remainder.

Approved / change: 

### 16:14

<div dir="rtl">וזה הוא רוחב הירח בתחלת ליל זה. והוא דרומי שהרי המסלול יתר על ק"פ. וכן אם היה המסלול יתר מק"פ עד ר"ע תגרע ממנו ק"פ והנשאר תדע בו המנה.</div>

[The transcription opens this halacha with a sentence that belongs to the end of 16:19: "This is the Moon's latitude at the start of this night, and it is south, since the course is more than 180."] Likewise, if the course is more than 180, up to 270, subtract 180 from it and find the equation by the remainder.

Approved / change: 

### 16:15

<div dir="rtl">ואם היה המסלול יותר על ר"ע עד ש"ס. תגרע אותו מש"ס והנשאר תדע בו המנה.</div>

If the course is more than 270, up to 360, subtract it from 360 and find the equation by the remainder.

Approved / change: 

### 16:16

<div dir="rtl">כיצד הרי שהיה המסלול ק"נ תגרע אותו מק"פ נשאר ל'. וכבר ידעת שמנת שלשים שתי מעלות ושלשים חלקים וכך תהיה מנת ק"נ שתי מעלות ושלשים חלקים.</div>

How? Suppose the course was 150. Subtract it from 180; 30 remain. You already know that the equation of 30 is two degrees and 30 minutes, and so the equation of 150 is two degrees and 30 minutes.

Approved / change: 

### 16:17

<div dir="rtl">הרי שהיה המסלול ר'. תגרע ממנו ק"פ ישאר כ'. וכבר ידעת שמנת כ' היא מעלה אחת ומ"ג חלקים. וכן אם תהיה מנת ר' תהיה מעלה אחת ומ"ג חלקים.</div>

Suppose the course was 200. Subtract 180 from it; 20 remain. You already know that the equation of 20 is one degree and 43 minutes, and so the equation of 200 is one degree and 43 minutes.

Approved / change: 

### 16:18

<div dir="rtl">הרי שהיה המסלול ש' תגרע אותו מש"ס נשאר ס'. וכבר ידעת שמנת ששים ארבע מעלות וכ' חלקים. וכך היא מנת ש' ד' מעלות וכ' חלקים. ועל דרך זו בכל המניינות.</div>

Suppose the course was 300. Subtract it from 360; 60 remain. You already know that the equation of 60 is four degrees and 20 minutes, and so the equation of 300 is four degrees and 20 minutes. So for every number.

Approved / change: 

### 16:19

<div dir="rtl">הרי שרצינו לידע רוחב הירח כמה הוא ובאיזו רוח הוא אם צפוני ואם דרומי בתחלת ליל ערב שבת שני לחדש אייר משנה זו. וכבר ידעת שמקום הירח האמיתי היה בליל זה בי"ח מעלות ול"ו חלקים ממזל שור. סימנו י"ח ל"ו. ומקום הראש היה באותה העת בכ"ז מעלות ול' חלקים ממזל בתולה. סימנו כז"ל. תגרע מקום הראש ממקום הירח. יצא לך מסלול הרוחב רל"א מעלות ו' חלקים. סימנו רל"א ו'. לפי שאין משגיחין על החלקים בכל המסלול. ונמצאת המנה של מסלול זה בדרכים שביארנו בפרק זה שלש מעלות ונ"ג חלקים. וזהו רוחב הירח בתחלת ליל זה. והוא דרומי שהרי המסלול יתר על ק"פ</div>

Suppose we wanted to know how much the Moon's latitude is, and in which direction, north or south, at the start of the night of Shabbat eve, the second of the month of Iyar of this year. You already know that the Moon's true place on this night was at 18 degrees and 36 minutes of mazal Shor (sign י"ח ל"ו), and the place of the head at that time was at 27 degrees and 30 minutes of mazal Betulah (sign כז"ל). Subtract the place of the head from the place of the Moon: the course of the latitude comes out 231 degrees and 6 minutes (sign רל"א ו'). Since no attention is paid to the minutes in any course, the equation of this course, by the ways we explained in this chapter, comes out 3 degrees and 53 minutes. This is the Moon's latitude at the start of this night, and it is south, since the course is more than 180.

Approved / change: 
