# Hebrew review, phase R3 (Rambam section)

New or changed Hebrew strings in R3, for the owner. Approve each, or write the change beside it.

## Step 1: the Sun's eccentricity from the Rambam's table (owner's decision, 16 December 2026)

The size is now written in digits, 2;04,54 parts of 60, in both languages, so it cannot be read as minutes and seconds.

| key | Hebrew | English |
|---|---|---|
| `rambam.d.d3.say` (last two sentences) | הרמב״ם אינו נותן את שיעור ההרחקה, אבל הלוח שלו בהלכה יג, ד קובע אותו: הרחקה של 2;04,54 חלקים מתוך 60 מחזירה כל שורה בלוח בתוך {{fit}} של חלק, קרוב יותר מכל שיעור אחר, והמנה הגדולה שלה {{greatest}} מול {{table}} שלו. | The Rambam gives no size for the offset, but his table of 13:4 fixes it: an offset of 2;04,54 parts of 60 reproduces every entry of the table to within {{fit}} of a minute, closer than any other size, and its greatest equation is {{greatest}} against his {{table}}. |
| `rambam.card.eccentric.sizes` | ההרחקה 2;04,54 חלקים מתוך 60, לקוחה מן הלוח שבהלכה יג, ד, והיא מחזירה אותו בתוך חלק אחד. | Offset 2;04,54 parts of 60, taken from the Rambam's table of 13:4, which it reproduces to within 1′. |
| `rambam.card.centre.sizes` | מרחקו מן הארץ, 2;04,54 חלקים מתוך 60, לקוח מן הלוח שבהלכה יג, ד. הכיוון אליו הוא כיוון הגובה. | Its distance from the Earth, 2;04,54 parts of 60, is taken from the table of 13:4. The direction toward it is the govah's. |
| `rambam.why.eccentric` | גלגל השמש שאין הארץ באמצעו (הרמב״ם, יא, יג), וההרחקה מן הלוח שבהלכה יג, ד | the Sun's sphere off the Earth (the Rambam, 11:13), its offset from his table of 13:4 |

## Unit E, the Moon (chapters 14–16)

137 new Hebrew strings and 1 changed. Hebrew numbers in prose are written in letters with ׳ and ״; figures from the calendar are placeholders, shown in digits. Each beat's Hebrew follows the halacha's own words where it can (אמצע המסלול, המרחק הכפול, המסלול הנכון, מנת המסלול, מסלול הרוחב, הראש, הזנב).

### Changed

| key | Hebrew now | Hebrew before | English now |
|---|---|---|---|
| `rambam.player.done` | סוף היחידה. הראייה עצמה, פרקים י״ז עד י״ט, תבוא בשלב מאוחר יותר. | סוף היחידה. היחידות הבאות, הירח והראייה, יבואו בשלבים מאוחרים יותר. | End of the unit. The sighting itself, chapters 17 to 19, comes in a later phase. |

### New

| key | Hebrew | English |
|---|---|---|
| `rambam.clock.exampleMoon` | דוגמת הרמב״ם לירח: ב׳ באייר ד׳תתקל״ח | The Rambam's example for the Moon: 2 Iyar 4938 |
| `rambam.layers.full` | הבנייה המלאה (אלמגסט) | The full construction (Almagest) |
| `rambam.scale.enlargedNoteMoon` | הגלגל הקטן של הירח מצויר פי שניים מגודלו, והנטייה של העגולה שלו פי שלושה. הזוויות שבארץ מצוירות אל הירח המוגדל; התוויות שלהן עדיין נותנות את החשבון שלו. | The Moon's small circle is drawn twice its size and the tilt of its circle three times. Angles at the Earth are drawn to the enlarged Moon; their labels still give his figures. |
| `rambam.player.dragHintMoon` | אפשר לגרור את הירח סביב הארץ כדי לבחור ערב אחר. נגיעה בכל גלגל, נקודה, זווית או מספר פותחת את הכרטיס שלו. | Drag the Moon round the Earth to choose another evening. Tap any circle, point, angle or number for its card. |
| `rambam.line.moonRows` | הירח האמצעי בשקיעה: {{epoch}} + השורות של {{n}} ימים {{row}} = {{mean}} | Mean Moon at sunset: {{epoch}} + the rows for {{n}} days {{row}} = {{mean}} |
| `rambam.line.moonMean` | הירח האמצעי לשעת הראייה: {{sunset}} {{op}} {{adj}} = {{mean}} | Mean Moon at sighting: {{sunset}} {{op}} {{adj}} = {{mean}} |
| `rambam.line.elong` | המרחק: {{moon}} − {{sun}} = {{elong}}; הכפול {{dbl}} ← {{dblDeg}} | Elongation: {{moon}} − {{sun}} = {{elong}}; doubled {{dbl}} → {{dblDeg}} |
| `rambam.line.elongBehind` | המרחק: {{moon}} − {{sun}} = {{elong}}, יותר מחצי הגלגל | Elongation: {{moon}} − {{sun}} = {{elong}}, more than half the circle |
| `rambam.line.moonCourse` | המסלול הנכון: {{mean}} + {{add}} = {{correct}} ← {{deg}} ← מנה {{eq}} | Correct course: {{mean}} + {{add}} = {{correct}} → {{deg}} → equation {{eq}} |
| `rambam.line.moonTrue` | הירח האמיתי: {{mean}} {{op}} {{eq}} = {{true}} = {{sign}}, {{within}} בתוכו | True Moon: {{mean}} {{op}} {{eq}} = {{true}} = {{sign}}, {{within}} into it |
| `rambam.line.head` | הראש: 360° − {{mean}} = {{head}} = {{sign}}, {{within}} בתוכו; הזנב {{tailSign}}, {{tailWithin}} | Head: 360° − {{mean}} = {{head}} = {{sign}}, {{within}} into it; tail {{tailSign}}, {{tailWithin}} |
| `rambam.line.latitude` | מסלול הרוחב: {{moon}} − {{head}} = {{course}} ← {{deg}} ← רוחב {{lat}} {{dir}} | Latitude course: {{moon}} − {{head}} = {{course}} → {{deg}} → latitude {{lat}} {{dir}} |
| `rambam.line.notComputed` | {{line}}: הרמב״ם אינו מחשב אותו בערב הזה; החשבון שלו הוא לערבים שבתחילת החודש (טו, ב). | {{line}}: the Rambam does not compute it on this evening; his calculation is for evenings near the start of a month (15:2). |
| `rambam.line.name.moonCourse` | המסלול הנכון | Correct course |
| `rambam.line.name.moonTrue` | הירח האמיתי | True Moon |
| `rambam.line.name.latitude` | הרוחב | Latitude |
| `rambam.label.meanSunDir` | השמש האמצעית | Mean Sun |
| `rambam.label.meanMoon` | הירח האמצעי | Mean Moon |
| `rambam.label.trueMoon` | הירח האמיתי | True Moon |
| `rambam.label.moonModel` | הירח (לפי הבנייה) | Moon (construction) |
| `rambam.label.elong` | המרחק | Elongation |
| `rambam.label.dblElong` | המרחק הכפול | Double elongation |
| `rambam.label.carrier` | הגלגל הגדול | Large circle |
| `rambam.label.epicycle` | הגלגל הקטן | Small circle |
| `rambam.label.correctCourse` | המסלול הנכון | Correct course |
| `rambam.label.fullDeferent` | הבנייה המלאה | Full construction |
| `rambam.label.fullFarSide` | הנקודה שכנגד | Opposite point |
| `rambam.label.head` | הראש | Head |
| `rambam.label.tail` | הזנב | Tail |
| `rambam.label.latitude` | הרוחב | Latitude |
| `rambam.label.north` | צפוני | north |
| `rambam.label.south` | דרומי | south |
| `rambam.label.none` | אין רוחב | none |
| `rambam.label.inclined` | עגולת הירח | Moon's circle |
| `rambam.label.latitudeDir` | הרוחב, {{dir}} | Latitude, {{dir}} |
| `rambam.label.latitudeModelDir` | הרוחב לפי הבנייה, {{dir}} | Latitude by the construction, {{dir}} |
| `rambam.card.notComputed` | הרמב״ם אינו מחשב אותו בערב הזה | not computed by the Rambam on this evening |
| `rambam.card.meanSunDir.name` | השמש האמצעית | The mean Sun |
| `rambam.card.meanSunDir.text` | הכיוון של השמש האמצעית בערב הזה. ממנה מודדים את המרחק (טו, א). | The direction of the mean Sun this evening. The elongation is measured from it (15:1). |
| `rambam.card.meanSunDir.who` | הרמב״ם, יב, א–ב וטו, א | The Rambam, 12:1–2 and 15:1 |
| `rambam.card.meanMoon.name` | הירח האמצעי | The mean Moon |
| `rambam.card.meanMoon.text` | מקום המרכז של הגלגל הקטן, שהגלגל הגדול מסבב בשווה סביב העולם (יד, א). לשעת הראייה, כשליש שעה אחרי השקיעה, מתקנים אותו לפי הלוח שבהלכה יד, ה. | The place of the small circle's centre, carried evenly round the world on the large circle (14:1). For the time of sighting, about a third of an hour after sunset, it is adjusted by the table of 14:5. |
| `rambam.card.meanMoon.who` | הרמב״ם, יד, א–ו | The Rambam, 14:1–6 |
| `rambam.card.elong.name` | המרחק | The elongation |
| `rambam.card.elong.text` | הירח האמצעי לשעת הראייה פחות השמש האמצעית (טו, א). | The mean Moon at sighting less the mean Sun (15:1). |
| `rambam.card.elong.who` | הרמב״ם, טו, א | The Rambam, 15:1 |
| `rambam.card.dblElong.name` | המרחק הכפול | The double elongation |
| `rambam.card.dblElong.text` | המרחק כפול (טו, א). בליל הראייה הוא בין ה׳ מעלות לס״ב מעלות (טו, ב), ולפיו מוסיפים מעלות על אמצע המסלול (טו, ג). | The elongation doubled (15:1). On an evening of sighting it lies between 5° and 62° (15:2); it sets how many degrees are added to the mean course (15:3). |
| `rambam.card.dblElong.who` | הרמב״ם, טו, א–ג | The Rambam, 15:1–3 |
| `rambam.card.carrier.name` | הגלגל הגדול | The large circle |
| `rambam.card.carrier.text` | הגלגל המקיף את העולם, שמסבב את הגלגל הקטן סביבו (יד, א). | The circle that surrounds the world and carries the small circle round it (14:1). |
| `rambam.card.carrier.who` | הרמב״ם, יד, א | The Rambam, 14:1 |
| `rambam.card.carrier.sizes` | הרמב״ם אינו נותן גודל. מצויר במרחק ⁦58;36⁩ חלקים מתוך ⁦60⁩, המרחק היחיד שבו גלגל קטן של ⁦5;15⁩ מחזיר את הלוח שבהלכה טו, ו. | The Rambam gives no size. Drawn at 58;36 parts of 60, the one distance at which a small circle of 5;15 reproduces his table of 15:6. |
| `rambam.card.epicycle.name` | הגלגל הקטן | The small circle |
| `rambam.card.epicycle.text` | הגלגל שאינו מקיף את העולם. הירח נע בו באמצע המסלול (יד, א). | The circle that does not surround the world. The Moon moves on it by the mean course (14:1). |
| `rambam.card.epicycle.who` | הרמב״ם, יד, א | The Rambam, 14:1 |
| `rambam.card.epicycle.sizes` | חצי קוטר ⁦5;15⁩ חלקים, כמו באלמגסט (מאמר ה). במרחק ⁦58;36⁩ הוא מחזיר את הלוח שבהלכה טו, ו בתוך ⁦3′⁩. | Radius 5;15 parts, the Almagest's (book V). At the distance 58;36 it reproduces the table of 15:6 to within 3′. |
| `rambam.card.moonBody.name` | הירח בגלגל הקטן | The Moon on its small circle |
| `rambam.card.moonBody.text` | מצויר במקום שהבנייה נותנת לו, בגדלים שמתאימים ללוח. הערב הוא עומד {{closure}} מן הקו של המקום האמיתי שלו. | Drawn where the construction puts it, at the sizes that fit the table. Tonight it stands {{closure}} from the line of his true Moon. |
| `rambam.card.moonBody.textEnlarged` | מצויר בגלגל הקטן המוגדל, ולכן הוא רחוק מן הקו של המקום האמיתי שלו בכוונה. | Drawn on the enlarged small circle, so it stands away from the line of his true Moon on purpose. |
| `rambam.card.moonBody.textOutside` | הערב הרמב״ם אינו מחשב מקום אמיתי לירח. הירח מצויר במקום שהבנייה המלאה של האלמגסט נותנת לו: מודל, לא החשבון שלו. | Tonight the Rambam computes no true Moon. The Moon is drawn where the full construction of the Almagest puts it: a Model, not his figure. |
| `rambam.card.moonBody.who` | הרמב״ם, יד, א וטו, ד | The Rambam, 14:1 and 15:4 |
| `rambam.card.courseAdd.name` | התוספת על המסלול | Degrees added to the course |
| `rambam.card.courseAdd.text` | מעלות שמוסיפים על אמצע המסלול לפי המרחק הכפול, מן הלוח שבהלכה טו, ג. היוצא הוא המסלול הנכון. | Added to the mean course by the double elongation, from the table of 15:3. The result is the correct course. |
| `rambam.card.courseAdd.who` | הרמב״ם, טו, ג | The Rambam, 15:3 |
| `rambam.card.correctCourse.name` | המסלול הנכון | The correct course |
| `rambam.card.correctCourse.text` | אמצע המסלול עם התוספת (טו, ג), נמדד בגלגל הקטן מן הגובה שלו. מעוגל למעלות שלמות, ממנו יוצאת המנה (טו, ד). | The mean course with the added degrees (15:3), measured on the small circle from its far point. Rounded to a whole degree, it gives the equation (15:4). |
| `rambam.card.correctCourse.who` | הרמב״ם, טו, ג–ד | The Rambam, 15:3–4 |
| `rambam.card.moonEquation.name` | מנת המסלול | The Moon's equation |
| `rambam.card.moonEquation.text` | הזווית שבארץ בין הירח האמצעי לאמיתי. כשהמסלול הנכון פחות מק״פ גורעים אותה, ויותר על ק״פ מוסיפים; בק״פ ובש״ס אין לו מנה (טו, ד–ה). הערך הגדול ביותר בלוח הוא ה׳ מעלות וח׳ חלקים, במסלול ק׳ (טו, ו). | The angle at the Earth between the mean and the true Moon. Below a correct course of 180° it is subtracted, above it added; at 0° and 180° there is none (15:4–5). The table's greatest entry is 5°08′, at 100° (15:6). |
| `rambam.card.moonEquation.who` | הרמב״ם, טו, ד–ז | The Rambam, 15:4–7 |
| `rambam.card.trueMoon.name` | הירח האמיתי | The true Moon |
| `rambam.card.trueMoon.text` | הירח האמצעי לשעת הראייה, אחרי שגורעים ממנו את המנה או מוסיפים אותה: מקום הירח בגלגל המזלות (טו, ד). | The mean Moon at sighting with the equation subtracted or added: where the Moon is along the mazalot (15:4). |
| `rambam.card.trueMoon.who` | הרמב״ם, טו, ד וטו, ט | The Rambam, 15:4 and 15:9 |
| `rambam.card.fullDeferent.name` | הבנייה המלאה | The full construction |
| `rambam.card.fullDeferent.text` | מרכז הגלגל הגדול סובב סביב הארץ, רחוק מן הירח האמצעי לאחור כשיעור המרחק הכפול, והגובה של הגלגל הקטן נקבע מן הנקודה שכנגד המרכז. בבנייה הזאת אפשר לקבוע את מקום הירח בכל ערב, לא רק בתחילת החודש. | The centre of the large circle turns round the Earth, set off at twice the elongation behind the mean Moon, and the small circle's far point is set from the point opposite that centre. With it the Moon can be placed on any evening, not only near the start of a month. |
| `rambam.card.fullDeferent.who` | תלמי, האלמגסט, מאמר ה. אינה בדברי הרמב״ם. | Ptolemy, the Almagest, book V. Not in the Rambam's text. |
| `rambam.card.fullDeferent.sizes` | ההרחקה ⁦10;19⁩ חלקים, הגלגל הגדול ⁦49;41⁩, הגלגל הקטן ⁦5;15⁩ (האלמגסט, מאמר ה). | Offset 10;19 parts, large circle 49;41, small circle 5;15 (the Almagest, book V). |
| `rambam.card.fullFarSide.name` | הנקודה שכנגד | The opposite point |
| `rambam.card.fullFarSide.text` | הנקודה שכנגד מרכז הגלגל הגדול, באותו מרחק מן הארץ. הגובה של הגלגל הקטן נקבע על הקו שיוצא ממנה. | The point opposite the large circle's centre, as far from the Earth. The small circle's far point is set on the line from it. |
| `rambam.card.fullFarSide.who` | תלמי, האלמגסט, מאמר ה. אינה בדברי הרמב״ם. | Ptolemy, the Almagest, book V. Not in the Rambam's text. |
| `rambam.card.inclined.name` | העגולה הנוטה של הירח | The Moon's inclined circle |
| `rambam.card.inclined.text` | העגולה שהירח סובב בה תמיד נוטה מעל עגולת השמש: חציה לצפון וחציה לדרום (טז, א). שתיהן נפגשות בראש ובזנב. | The circle the Moon always moves on is tilted from the Sun's circle: half to the north, half to the south (16:1). The two cross at the head and the tail. |
| `rambam.card.inclined.who` | הרמב״ם, טז, א וטז, ט | The Rambam, 16:1 and 16:9 |
| `rambam.card.inclined.sizes` | נטייה של ה׳ מעלות, הרוחב הגדול ביותר אצל הרמב״ם (טז, ט). עגולה שנוטה ה׳ מעלות מחזירה את הלוח שבהלכה טז, יא בתוך חלק אחד. | Tilt 5°, the Rambam's greatest latitude (16:9). A circle tilted 5° reproduces his table of 16:11 to within 1′. |
| `rambam.card.head.name` | הראש | The head |
| `rambam.card.head.text` | הנקודה שממנה הירח מתחיל לנטות לצפון השמש (טז, א). הוא הולך במזלות אחורנית, ג׳ חלקים וי״א שניות ביום (טז, ב); מקומו הוא ש״ס פחות אמצע הראש (טז, ג). | The point from which the Moon begins to turn north of the Sun (16:1). It moves backward through the mazalot, 3′11″ a day (16:2); its place is 360° less the mean head (16:3). |
| `rambam.card.head.who` | הרמב״ם, טז, א–ה | The Rambam, 16:1–5 |
| `rambam.card.tail.name` | הזנב | The tail |
| `rambam.card.tail.text` | הנקודה שכנגד הראש, שממנה הירח מתחיל לנטות לדרום (טז, א). תמיד חצי הגלגל מן הראש, במזל השביעי ממנו (טז, ו). | The point opposite the head, from which the Moon begins to turn south (16:1). It is always half the circle from the head, in the seventh mazal from it (16:6). |
| `rambam.card.tail.who` | הרמב״ם, טז, ג וטז, ו | The Rambam, 16:3 and 16:6 |
| `rambam.card.latitude.name` | רוחב הירח | The Moon's latitude |
| `rambam.card.latitude.text` | כמה הירח נוטה לצפון עגולת השמש או לדרומה. מסלול הרוחב הוא מקום הירח האמיתי פחות מקום הראש: מא׳ עד ק״פ הרוחב צפוני, ויותר על ק״פ דרומי (טז, י); את הרוחב קוראים בלוח שבהלכה טז, יא. | How far the Moon is north or south of the Sun's circle. The latitude course is the true Moon less the head: north from 1° to 180°, south beyond (16:10); the latitude is read in the table of 16:11. |
| `rambam.card.latitude.who` | הרמב״ם, טז, ח–יט | The Rambam, 16:8–19 |
| `rambam.why.moonFigures` | החשבונות של הרמב״ם לירח, מן הלוח, והזוויות שמצוירות בדיוק בשיעורים האלה | the Rambam's figures for the Moon, from the calendar, and the angles drawn at exactly those figures |
| `rambam.why.moonFiguresEnlarged` | החשבונות של הרמב״ם, מן הלוח; בהגדלה המנה והמקום האמיתי מצוירים אל הירח המוזז, ולכן הזוויות האלה שונות משלו | the Rambam's figures, from the calendar; enlarged, the equation and the true Moon are drawn to the moved Moon, so those angles differ from his |
| `rambam.why.moonOutside` | הערב הרמב״ם אינו מחשב מקום אמיתי לירח, ולכן הירח מצויר לפי הבנייה המלאה | tonight the Rambam computes no true Moon, so the Moon is placed by the full construction |
| `rambam.why.moonCircles` | הגלגל הקטן בגלגל הגדול (הרמב״ם, יד, א), בגדלים שמתאימים ללוח שבהלכה טו, ו | the small circle on the large circle (the Rambam, 14:1), at sizes fitted to his table of 15:6 |
| `rambam.why.moonFull` | הבנייה המלאה של האלמגסט, מאמר ה, שאינה בדברי הרמב״ם | the full construction of the Almagest, book V, which is not in the Rambam's text |
| `rambam.why.inclined` | עגולת הירח נוטה ה׳ מעלות מעגולת השמש (הרמב״ם, טז, א וטז, ט) | the Moon's circle tilted 5° from the Sun's (the Rambam, 16:1 and 16:9) |
| `rambam.why.moonEnlarged` | הגלגל הקטן של הירח מצויר פי שניים והנטייה פי שלושה: לשם הבהירות, לא בקנה מידה | the Moon's small circle drawn twice its size and the tilt three times: drawn for clarity, not to scale |
| `rambam.why.circles3d` | העגולות שבתצוגה בתלת־ממד, במקומן בערב הזה | the circles of the 3D view, placed for this evening |
| `rambam.why.shells` | הגלגלים שבתצוגה בתלת־ממד, בגודל שהיישום בחר | the shells of the 3D view, at sizes of the app's choice |
| `rambam.moon.behind` | הרמב״ם מחשב את מקום הירח האמיתי רק לערבים שבתחילת החודש (טו, ב). הערב הירח האמצעי רחוק מן השמש האמצעית יותר מחצי הגלגל, ולכן הירח מצויר לפי הבנייה המלאה, מודל. | The Rambam computes the true Moon only for evenings near the start of a month (15:2). Tonight the mean Moon is more than half a circle past the mean Sun, so the Moon is placed by the full construction, a Model. |
| `rambam.moon.tooFar` | הרמב״ם מחשב את מקום הירח האמיתי רק לערבים שבתחילת החודש (טו, ב). הערב המרחק הכפול עובר את הלוח שבהלכה טו, ג, ולכן הירח מצויר לפי הבנייה המלאה, מודל. | The Rambam computes the true Moon only for evenings near the start of a month (15:2). Tonight the double elongation is past his table of 15:3, so the Moon is placed by the full construction, a Model. |
| `rambam.inclined.title` | העגולה הנוטה של הירח (טז, א) | The Moon's inclined circle (16:1) |
| `rambam.inclined.note` | מה שבצפון עגולת השמש מצויר מחוץ לה, ומה שבדרום בתוכה. מעלה של רוחב מצוירת באורך של מעלה לאורך העגולה. | North of the Sun's circle is drawn outside it, south inside. A degree of latitude is drawn as long as a degree along the circle. |
| `rambam.spheres3d.open` | הצגת הגלגלים בתלת־ממד | Show the spheres in 3D |
| `rambam.spheres3d.close` | הסתרת התצוגה בתלת־ממד | Hide the 3D view |
| `rambam.spheres3d.loading` | התצוגה בתלת־ממד נטענת. | Loading the 3D view. |
| `rambam.spheres3d.left` | סיבוב שמאלה | Turn left |
| `rambam.spheres3d.right` | סיבוב ימינה | Turn right |
| `rambam.spheres3d.in` | התקרבות | Zoom in |
| `rambam.spheres3d.out` | התרחקות | Zoom out |
| `rambam.spheres3d.circles` | העגולות, במקומן בערב הזה. | the circles, placed for this evening. |
| `rambam.spheres3d.shells` | הגלגלים שסביבן, בגודל שהיישום בחר. | the shells round them, at sizes of the app's choice. |
| `rambam.predictMoon.question` | בלוח שבהלכה טו, ו, באיזה מסלול נכון מנת הירח היא הגדולה ביותר? | In the table of 15:6, at what correct course is the Moon's equation greatest? |
| `rambam.predictMoon.choice.c90` | בצ׳ מעלות, רבע הגלגל | At 90°, a quarter of the circle |
| `rambam.predictMoon.choice.c100` | בק׳ מעלות | At 100° |
| `rambam.predictMoon.choice.c180` | בק״פ מעלות, כנגד הגובה של הגלגל הקטן | At 180°, opposite the far point |
| `rambam.predictMoon.reveal` | ב־{{maxAt}} מעלות, שבהן הלוח נותן {{max}}. במבט מן הארץ, גלגל קטן נותן את המנה הגדולה ביותר במקום שהקו מן הארץ נוגע בו, מעט אחרי רבע הגלגל מן הגובה שלו; בגדלים שבציור המנה הזאת היא {{greatest}}. | At {{maxAt}}°, where the table gives {{max}}. Seen from the Earth, a small circle shows its greatest equation where the line from the Earth touches it, a little past a quarter of the circle from the far point; with the drawing's sizes that equation is {{greatest}}. |
| `rambam.e.e1.title` | שני מהלכים אמצעיים | Two mean motions |
| `rambam.e.e1.say` | לירח שני מהלכים אמצעיים (יד, א). הוא סובב בגלגל קטן שאינו מקיף את העולם, ומהלכו שם הוא אמצע המסלול, {{course}} ביום. הגלגל הקטן סובב בגלגל גדול המקיף את העולם, ומהלך זה הוא אמצע הירח, {{moon}} ביום. הרמב״ם אינו נותן גדלים. בציור הגלגל הקטן הוא בן {{radius}} חלקים, במרחק {{distance}} חלקים מן הארץ, הגדלים שבהם הוא מחזיר את הלוח שבהלכה טו, ו. | The Moon has two mean motions (14:1). It moves on a small circle that does not surround the world; its motion there is the mean course, {{course}} a day. The small circle is carried on a large circle that surrounds the world; that motion is the mean Moon, {{moon}} a day. The Rambam gives no sizes. The drawing uses a small circle of {{radius}} parts at {{distance}} parts from the Earth, the sizes at which it reproduces his table of 15:6. |
| `rambam.e.e2.title` | השורות והעיקר | The rows and the epoch |
| `rambam.e.e2.say` | כמו בשמש, המהלכים נתונים בשורות. אמצע הירח הולך {{moon10}} בעשרה ימים, {{moon100}} במאה ו־{{moon29}} בכ״ט; אמצע המסלול הולך {{course10}} בעשרה ימים ו־{{course29}} בכ״ט. בעיקר היה אמצע הירח ב־{{epochMoon}}, שהם {{epochWithin}} במזל שור, ואמצע המסלול ב־{{epochCourse}}. מוסיפים על המקומות האלה את השורות של הימים. | As for the Sun, the motions are given in rows. The mean Moon moves {{moon10}} in ten days, {{moon100}} in 100 and {{moon29}} in 29; the mean course moves {{course10}} in ten days and {{course29}} in 29. At the epoch the mean Moon stood at {{epochMoon}}, which is {{epochWithin}} into Shor, and the mean course at {{epochCourse}}. Add the rows for the days to these places. |
| `rambam.e.e3.title` | שעת הראייה | The time of sighting |
| `rambam.e.e3.say` | השורות נותנות את אמצע הירח בשקיעה. לשעת הראייה, כשליש שעה אחר כך, מתקנים אותו לפי מקום השמש (יד, ה–ו): כלום ({{s0}}) מחצי דגים עד חצי טלה, {{s1}} משם עד תחילת תאומים, {{s2}} עד תחילת אריה, {{s3}} עד חצי בתולה, כלום עד חצי מאזניים, {{s5}} עד תחילת קשת, {{s6}} עד תחילת דלי ו־{{s7}} עד חצי דגים. בהעתקה כתוב ט״ו חלקים מתאומים עד אריה; התוספות עולות שם לל׳ ויורדות, כמו הגרעונות, ולכן הלוח קורא ל׳. בדוגמה שלו השמש האמצעית ב־{{meanSun}}, ולכן אמצע הירח בשקיעה, {{sunset}}, מקבל {{add}} ונעשה {{sighting}}. | The rows give the mean Moon at sunset. For the time of sighting, about a third of an hour later, adjust it by where the Sun is (14:5–6): nothing ({{s0}}) from the middle of Dagim to the middle of Taleh, {{s1}} from there to the start of Te'omim, {{s2}} to the start of Aryeh, {{s3}} to the middle of Betulah, none to the middle of Moznayim, {{s5}} to the start of Keshet, {{s6}} to the start of Deli and {{s7}} to the middle of Dagim. The transcription prints 15 minutes from Te'omim to Aryeh; the additions rise to 30 there and fall back, as the subtractions do, so the calendar reads 30. In his example the mean Sun is {{meanSun}}, so the mean Moon at sunset, {{sunset}}, takes {{add}} and becomes {{sighting}}. |
| `rambam.e.e4.title` | המרחק הכפול | The double elongation |
| `rambam.e.e4.say` | גורעים את אמצע השמש מאמצע הירח לשעת הראייה: זה המרחק, וכפלו הוא המרחק הכפול (טו, א). בליל שהירח נראה בו הוא בין ה׳ מעלות לס״ב מעלות (טו, ב). לפי הלוח שבהלכה טו, ג מוסיפים על אמצע המסלול: {{add5}} עד ה׳ מעלות, {{add6}} מו׳ מעלות, וכן הלאה עד {{add63}} בס״ג מעלות. בדוגמה שלו המרחק {{elong}} והמרחק הכפול {{dbl}}, ולכן מוסיפים {{add36}} מעלות. הבנייה המלאה של האלמגסט נותנת תיקון שרחוק מן הלוח הזה לכל היותר {{fit}} מעלות (הסבולת {{tol}}): קריאה של מודל, לא דבריו. | Subtract the mean Sun from the mean Moon at sighting: this is the elongation, and twice it is the double elongation (15:1). On an evening the Moon can be seen it lies between 5° and 62° (15:2). By the table of 15:3 add degrees to the mean course: {{add5}} up to 5°, {{add6}} from 6°, and so on up to {{add63}} at 63°. In his example the elongation is {{elong}} and the double elongation {{dbl}}, so {{add36}} degrees are added. The full construction of the Almagest gives a correction that differs from this table by at most {{fit}}° (the tolerance is {{tol}}°): a Model's reading, not his words. |
| `rambam.e.e5.title` | מנת הירח | The Moon's equation |
| `rambam.e.e5.say` | מעגלים את המסלול הנכון למעלות שלמות וקוראים את מנתו בלוח שבהלכה טו, ו: {{eq10}} בעשר מעלות, ובין שתי שורות לפי חלק מן ההפרש, כמו בשמש (טו, ז). פחות מק״פ גורעים אותה מאמצע הירח; יותר על ק״פ מוסיפים אותה, וקוראים את הלוח בש״ס פחות המסלול: ר׳ מעלות נותן {{eq200}} (טו, ד). שלושה ערכים בהעתקה אינם מתאימים לשכניהם: ד׳ מעלות וכ׳ חלקים בק״כ, ג׳ מעלות ומ״ח חלקים בק״נ, ומעלה אחת ונ״ט חלקים בק״ע. כשקוראים אותם {{c120}}, {{c150}} ו־{{c170}} הלוח יורד בסדר, והלוח של היישום משתמש בהם. גלגל קטן במרחק שבציור מחזיר את כל הלוח בתוך {{fit}} חלקים (הסבולת {{tol}}). | Round the correct course to a whole degree and read its equation in the table of 15:6: {{eq10}} at 10°, and between rows by a share of the difference, as for the Sun (15:7). Below 180° subtract it from the mean Moon; above 180° add it, reading the table at 360° less the course: 200° gives {{eq200}} (15:4). Three entries of the transcription do not fit their neighbours: 4°20′ at 120°, 3°48′ at 150° and 1°59′ at 170°. Read as {{c120}}, {{c150}} and {{c170}} they fall smoothly, and the calendar uses those. A small circle at the drawing's distance gives the whole table to within {{fit}}′ (the tolerance is {{tol}}′). |
| `rambam.e.e6.title` | הדוגמה שלו: ב׳ באייר ד׳תתקל״ח | His example: 2 Iyar 4938 |
| `rambam.e.e6.say` | לתחילת ליל ערב שבת, ב׳ באייר ד׳תתקל״ח, יום {{n}}: השמש האמצעית {{meanSun}}, הירח האמצעי לשעת הראייה {{meanMoon}} ואמצע המסלול {{meanCourse}}. המרחק {{elong}}, הכפול {{dbl}}, ולכן מוסיפים {{add}} מעלות והמסלול הנכון {{courseDeg}} מעלות. מנתו {{equation}}, וגורעים אותה כי המסלול פחות מק״פ, והירח האמיתי {{trueMoon}}: במזל שור, {{within}} בתוכו. בהעתקה יש כאן שתי טעויות: בהלכה טו, ח המסלול הנכון כתוב ק״פ ובהלכה טו, ט הוא ק״ח, ובהלכה טו, ט כתוב מ״ח מעלות ול״ג חלקים ול״ט שניות, והחיסור נותן ל״ה חלקים. מקומו במזל שור יוצא מן השני. | For the night that begins Friday, 2 Iyar 4938, which the Rambam calls the eve of Shabbat, day {{n}}: the mean Sun is {{meanSun}}, the mean Moon at sighting {{meanMoon}} and the mean course {{meanCourse}}. The elongation is {{elong}}, doubled {{dbl}}, so {{add}} degrees are added and the correct course is {{courseDeg}}°. Its equation is {{equation}}, subtracted because the course is under 180°, and the true Moon is {{trueMoon}}: in Shor, {{within}} into it. The transcription has two slips here: 15:8 prints the correct course as 180 where 15:9 has 108, and 15:9 prints 48°33′39″ where the subtraction gives 48°35′39″. His place in Shor follows from the second. |
| `rambam.e.e7.title` | הראש והזנב | The head and the tail |
| `rambam.e.e7.say` | עגולת הירח נוטה מעל עגולת השמש. הן נפגשות בראש, שממנו הירח נוטה לצפון, ובזנב שכנגדו (טז, א). הראש הולך במזלות אחורנית, בשווה: {{day}} ביום, {{hundred}} במאה יום ו־{{month}} בכ״ט. בעיקר היה אמצע הראש ב־{{epoch}}. מקום הראש הוא ש״ס פחות אמצע הראש (טז, ג). בדוגמה שלו אמצע הראש {{meanNode}} והראש {{head}}, שהם {{headWithin}} במזל בתולה; הזנב כנגדו, {{tailWithin}} במזל דגים (טז, ה–ו). | The Moon's circle is tilted from the Sun's. They cross at the head, where the Moon turns north, and at the tail opposite it (16:1). The head moves backward through the mazalot, evenly: {{day}} a day, {{hundred}} in 100 days and {{month}} in 29. At the epoch the mean head stood at {{epoch}}. The place of the head is 360° less the mean head (16:3). In his example the mean head is {{meanNode}} and the head {{head}}, which is {{headWithin}} into Betulah; the tail is opposite, {{tailWithin}} into Dagim (16:5–6). |
| `rambam.e.e8.title` | הרוחב | The latitude |
| `rambam.e.e8.say` | גורעים את מקום הראש ממקום הירח האמיתי: זה מסלול הרוחב (טז, י). מא׳ עד ק״פ הרוחב צפוני, יותר על ק״פ דרומי, ובק״פ ובש״ס אין רוחב. קוראים אותו בלוח שבהלכה טז, יא, שעולה עד {{greatest}} בצ׳: {{lat10}} בעשר. בין שתי שורות לוקחים חלק מן ההפרש: נ״ג נותן {{lat53}} (טז, יב). יותר על צ׳ גורעים את המסלול מק״פ; יותר על ק״פ גורעים ממנו ק״פ; יותר על ר״ע גורעים אותו מש״ס: ק״נ נותן {{lat150}}, ר׳ נותן {{lat200}} וש׳ נותן {{lat300}} (טז, יג–יח). בדוגמה שלו מסלול הרוחב {{latCourse}}, נקרא {{latCourseDeg}} מעלות, והרוחב {{latitude}}, דרומי (טז, יט). עגולה שנוטה ה׳ מעלות מחזירה את הלוח בתוך {{fit}} חלקים. | Subtract the head from the true Moon: this is the latitude course (16:10). From 1° to 180° the latitude is north, beyond 180° south, and at 180° or 360° there is none. Read it in the table of 16:11, which rises to {{greatest}} at 90°: {{lat10}} at 10°. Between rows, take a share of the difference: 53° gives {{lat53}} (16:12). Past 90°, subtract the course from 180°; past 180°, subtract 180° from it; past 270°, subtract it from 360°: 150° gives {{lat150}}, 200° gives {{lat200}} and 300° gives {{lat300}} (16:13–18). In his example the latitude course is {{latCourse}}, read as {{latCourseDeg}}°, and the latitude is {{latitude}}, south (16:19). A circle tilted 5° gives the table to within {{fit}}′. |

### Questions

1. `rambam.label.carrier` and `rambam.label.epicycle`: "הגלגל הגדול" and "הגלגל הקטן", the Rambam's own words in 14:1. The English says "large circle" and "small circle" (he says גלגל, sphere; the drawing is a circle). Keep, or write "sphere" in English?
2. `rambam.predictMoon.choice.c180`: "כנגד הגובה של הגלגל הקטן" for the far point of the small circle. The Rambam does not name that point in chapter 15. Keep, or another word?
3. `rambam.label.dblElong` is "המרחק הכפול" (15:1) and `rambam.label.elong` "המרחק". Approve.

## R3 audit fixes (16 December 2026)

After the R3 audit (`docs/audits/R3-AUDIT.md`): B1 and S1 (outside the Rambam's evenings the equation and the Moon are named as Ptolemy's construction's), S2 (the Almagest layer's own Moon and its gap), S3 (where the small circle's size comes from), S8 (the 3D view's key) and the remark on beat d3 ("by its worst entry"). 18 new strings and 3 changed, in both files. No figure changed.

### New

| Key | Hebrew | English |
|---|---|---|
| `rambam.label.fullEquation` | מנת המסלול לפי הבנייה של תלמי | Equation by Ptolemy's construction |
| `rambam.label.fullMoon` | הירח לפי תלמי, ההפרש מן הרמב״ם | Ptolemy's Moon, gap to his |
| `rambam.card.fullEquation.name` | מנת המסלול לפי הבנייה של תלמי | Equation by Ptolemy's construction |
| `rambam.card.fullEquation.text` | הערב הרמב״ם אינו נותן מנה: הכלל שלו הוא רק לערבים שבתחילת החודש (טו, ב). הזווית הזאת שבארץ, בין הירח האמצעי לירח של הבנייה של תלמי, שייכת לבנייה הזאת. היא מודל, לא החשבון שלו. | Tonight the Rambam gives no equation: his rule covers only evenings near the start of a month (15:2). This angle at the Earth, between the mean Moon and the Moon of Ptolemy's construction, belongs to that construction. It is a Model, not his figure. |
| `rambam.card.fullEquation.who` | הבנייה של תלמי, האלמגסט, מאמר ה. אינה בדברי הרמב״ם. | Ptolemy's construction, the Almagest, book V. Not in the Rambam's text. |
| `rambam.card.fullMoon.name` | הירח לפי תלמי | Ptolemy's Moon |
| `rambam.card.fullMoon.text` | המקום שהבנייה המלאה של האלמגסט נותנת לירח הערב. בערב שהרמב״ם מחשב הוא רחוק מעט מן הירח האמיתי שלו; המספר הוא המרחק הזה בגלגל המזלות. | Where the full construction of the Almagest puts the Moon tonight. On an evening the Rambam computes, it stands a little away from his true Moon; the figure is that distance along the mazalot. |
| `rambam.card.fullMoon.who` | תלמי, האלמגסט, מאמר ה. אינה בדברי הרמב״ם. | Ptolemy, the Almagest, book V. Not in the Rambam's text. |
| `rambam.card.moonBody.whoOutside` | תלמי, האלמגסט, מאמר ה. אינה בדברי הרמב״ם; הוא אינו נותן כלל לערב הזה (טו, ב). | Ptolemy, the Almagest, book V. Not in the Rambam's text; he gives no rule for this evening (15:2). |
| `rambam.why.moonFiguresOutside` | החשבונות של הרמב״ם לירח, מן הלוח; הערב אין לו מנה ולא מקום אמיתי, ולכן הזוויות שמצוירות להם הן של הבנייה של תלמי | the Rambam's figures for the Moon, from the calendar; tonight he gives no equation and no true Moon, so the angles drawn for those are Ptolemy's construction's |
| `rambam.spheres3d.keyTitle` | מקרא | Key |
| `rambam.spheres3d.key.earth` | הארץ | Earth |
| `rambam.spheres3d.key.sun` | השמש | Sun |
| `rambam.spheres3d.key.moon` | הירח | Moon |
| `rambam.spheres3d.key.head` | הראש | The head |
| `rambam.spheres3d.key.sunCircle` | גלגל השמש | The Sun's circle |
| `rambam.spheres3d.key.moonCircle` | עגולת הירח הנוטה | The Moon's inclined circle |
| `rambam.spheres3d.key.mazalot` | גלגל המזלות | The circle of the mazalot |

### Changed

| Key | Hebrew (new) | English (new) |
|---|---|---|
| `rambam.card.epicycle.sizes` | הלוח שבהלכה טו, ו קובע רק את היחס בין הגלגל הקטן למרחקו מן הארץ. מצויר בחצי קוטר ⁦5;15⁩ חלקים במרחק ⁦58;36⁩, מותאם ללוח הזה, ומחזיר אותו בתוך ⁦3′⁩. | His table of 15:6 fixes only the proportion of the small circle to its distance from the Earth. Drawn with radius 5;15 parts at the distance 58;36, fitted to that table, which it reproduces to within 3′. |
| `rambam.e.e1.say` | לירח שני מהלכים אמצעיים (יד, א). הוא סובב בגלגל קטן שאינו מקיף את העולם, ומהלכו שם הוא אמצע המסלול, {{course}} ביום. הגלגל הקטן סובב בגלגל גדול המקיף את העולם, ומהלך זה הוא אמצע הירח, {{moon}} ביום. הרמב״ם אינו נותן גדלים. הלוח שבהלכה טו, ו קובע רק את היחס בין הגלגל הקטן למרחקו מן הארץ; בציור הגלגל הקטן הוא בן {{radius}} חלקים, במרחק {{distance}} חלקים, מותאם ללוח הזה. | The Moon has two mean motions (14:1). It moves on a small circle that does not surround the world; its motion there is the mean course, {{course}} a day. The small circle is carried on a large circle that surrounds the world; that motion is the mean Moon, {{moon}} a day. The Rambam gives no sizes. His table of 15:6 fixes only the proportion of the small circle to its distance from the Earth; the drawing uses a small circle of {{radius}} parts at {{distance}} parts, fitted to that table. |
| `rambam.d.d3.say` | כל אחד נע בשווה בגלגל שלו, אבל הארץ אינה באמצע הגלגל הזה. כשמודדים אותו בגלגל המזלות, שהארץ באמצעו, אותו מהלך שווה פעמים יותר ופעמים פחות מיום ליום. המהלך השווה הוא המקום האמצעי; המקום בגלגל המזלות הוא המקום האמיתי. הרמב״ם אינו נותן את שיעור ההרחקה, אבל הלוח שלו בהלכה יג, ד קובע אותו: הרחקה של ⁦2;04,54⁩ חלקים מתוך ⁦60⁩ מחזירה כל שורה בלוח בתוך {{fit}} של חלק. לפי השורה הרחוקה ביותר אין שיעור אחר שמתקרב יותר, אף ששיעורים ששונים ממנו בשניות אחדות מתאימים ללוח כמעט כמוהו. המנה הגדולה שלה {{greatest}} מול {{table}} שלו. | Each body moves evenly on its own sphere, but the Earth is not at that sphere's centre. Measured against the circle of the mazalot, whose centre is the Earth, the same even motion is sometimes more and sometimes less from day to day. The even motion is the mean place; the place in the mazalot is the true place. The Rambam gives no size for the offset, but his table of 13:4 fixes it: an offset of 2;04,54 parts of 60 reproduces every entry of the table to within {{fit}} of a minute. By its worst entry no other size comes closer, though sizes a few seconds either side fit the table almost as well. Its greatest equation is {{greatest}} against his {{table}}. |

### Questions

4. `rambam.label.fullEquation` and the card's name: "מנת המסלול לפי הבנייה של תלמי". Approve, or a shorter label for the phone?
5. `rambam.d.d3.say`: "לפי השורה הרחוקה ביותר" for "by its worst entry". Approve, or another phrase?
