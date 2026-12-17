# Hebrew review, phase R4 (Rambam section)

New or changed Hebrew strings in R4, Unit F (chapter 17, the sighting), for the owner. Approve each, or write the change beside it.

Hebrew numbers in prose are written in letters with ׳ and ״; every figure that comes from the calendar is a placeholder, shown in digits. Each beat's Hebrew follows the halacha's own words where it can (האורך הראשון, הרוחב הראשון, שינוי המראה, מעגל הירח, מנת גובה המדינה, קשת הראייה, קיצי הראייה). The renderings of chapter 17 are English only; the Hebrew interface shows the Rambam's own text.

Points to look at first:
1. `rambam.player.done` is shortened to "סוף היחידה." It used to promise the sighting for a later phase, which this phase builds.
2. `rambam.f.f2.say` gives both readings of 17:5 and 17:8, the transcription's and the corrected one (see `HALACHIC-REVIEW-R4.md` points 1 and 2).
3. `rambam.f.f6.say` notes the wording of 17:15, "אפשר שיראה" (point 3 there).
4. `rambam.vis.half.*` writes the bounds as placeholders ({{lo}}°, {{hi}}°) filled from the calendar's quick rules.
5. `calc.rambamVisibility` is the Calculator's second link, to Unit F.

### Changed

| key | Hebrew now | Hebrew before | English now |
|---|---|---|---|
| `rambam.player.done` | סוף היחידה. | סוף היחידה. הראייה עצמה, פרקים י״ז עד י״ט, תבוא בשלב מאוחר יותר. | End of the unit. |

### New

| key | Hebrew | English |
|---|---|---|
| `rambam.clock.exampleVis` | הדוגמה של הרמב״ם לראייה: ב׳ באייר ד׳תתקל״ח | The Rambam's example for the sighting: 2 Iyar 4938 |
| `rambam.layers.steps` | כל שלב בתורו | Each step in turn |
| `rambam.layers.region` | האזור שבו נראה | The region where it is seen |
| `rambam.player.dragHintVis` | גררו את הירח לאורך דרך השמש כדי לבחור ערב אחר, כמה ימים לפני או אחרי. הקישו על כל נקודה, סימן או אזור כדי לראות את הכרטיס שלו. | Drag the Moon along the Sun's road to choose another evening a few days away. Tap any point, mark or region for its card. |
| `rambam.line.long1` | האורך הראשון: הירח האמיתי {{moon}} − השמש האמיתית {{sun}} = {{long1}}; הרוחב הראשון {{lat1}} {{dir}}; הירח במזל {{sign}}, {{half}} | First longitude: true Moon {{moon}} − true Sun {{sun}} = {{long1}}; first latitude {{lat1}} {{dir}}; the Moon in {{sign}}, {{half}} |
| `rambam.line.parallax` | האורך השני: {{long1}} − {{lp}} = {{long2}}; הרוחב השני: {{lat1}} {{op}} {{latp}} = {{lat2}} {{dir}} | Second longitude: {{long1}} − {{lp}} = {{long2}}; second latitude: {{lat1}} {{op}} {{latp}} = {{lat2}} {{dir}} |
| `rambam.line.circuit` | מעגל הירח: {{fraction}} מן {{lat2}} = {{circuit}}; האורך השלישי: {{long2}} {{op}} {{circuit}} = {{long3}} | Circuit: {{fraction}} of {{lat2}} = {{circuit}}; third longitude: {{long2}} {{op}} {{circuit}} = {{long3}} |
| `rambam.line.long4` | האורך הרביעי: {{long3}} {{op}} {{fraction}} ממנו ({{adj}}) = {{long4}} | Fourth longitude: {{long3}} {{op}} {{fraction}} of it ({{adj}}) = {{long4}} |
| `rambam.line.arc` | מנת גובה המדינה: שני שלישי {{lat1}} = {{geo}}; קשת הראייה: {{long4}} {{op}} {{geo}} = {{arc}} | Share of the land's latitude: two thirds of {{lat1}} = {{geo}}; arc of vision: {{long4}} {{op}} {{geo}} = {{arc}} |
| `rambam.line.verdict` | ההכרעה: {{verdict}}, {{stage}} | Verdict: {{verdict}}, {{stage}} |
| `rambam.line.notComputedVis` | {{line}}: הרמב״ם אינו מגיע לשלב הזה בערב הזה; החשבון שלו הוא לערבים שבתחילת החודש (טו, ב). | {{line}}: the Rambam does not reach this step on this evening; his calculation is for evenings near the start of a month (15:2). |
| `rambam.line.nameVis.long1` | האורך הראשון | First longitude |
| `rambam.line.nameVis.parallax` | האורך השני | Second longitude |
| `rambam.line.nameVis.circuit` | מעגל הירח | Circuit |
| `rambam.line.nameVis.long4` | האורך הרביעי | Fourth longitude |
| `rambam.line.nameVis.arc` | קשת הראייה | Arc of vision |
| `rambam.line.nameVis.verdict` | ההכרעה | Verdict |
| `rambam.label.horizon` | האופק | Horizon |
| `rambam.label.visSun` | השמש | Sun |
| `rambam.label.moonTrue` | הירח, מקומו האמיתי | Moon, true place |
| `rambam.label.moonSeen` | הירח, כפי שנראה | Moon, as seen |
| `rambam.label.long1` | האורך הראשון | First longitude |
| `rambam.label.long2` | השני | Second |
| `rambam.label.long3` | השלישי | Third |
| `rambam.label.long4` | הרביעי | Fourth |
| `rambam.label.arc` | קשת הראייה | Arc of vision |
| `rambam.label.lat1` | הרוחב הראשון | First latitude |
| `rambam.label.lat2` | הרוחב השני | Second latitude |
| `rambam.label.chartX` | האורך הראשון | First longitude |
| `rambam.label.chartY` | קשת הראייה | Arc of vision |
| `rambam.label.seen` | נראה | Seen |
| `rambam.label.notSeen` | אינו נראה | Not seen |
| `rambam.label.tonight` | הערב | Tonight |
| `rambam.label.road` | דרך השמש | The Sun's road |
| `rambam.card.horizon.name` | האופק המערבי | The western horizon |
| `rambam.card.horizon.text` | סקיצה של השמיים במערב אחרי השקיעה בירושלים: האופק, השמש מתחתיו ודרך השמש העולה ממנו. הרמב״ם אינו מצייר ציור; הסקיצה רק מעמידה את המספרים שלו במקומם. | A sketch of the western sky after sunset at Jerusalem: the horizon, the Sun below it and the Sun's road rising from it. The Rambam draws no figure; the sketch only places his quantities. |
| `rambam.card.horizon.who` | הסקיצה של היישום; המספרים של הרמב״ם (יז, א–יד) | The app's sketch; the quantities are the Rambam's (17:1–14) |
| `rambam.card.horizon.sizes` | שיפוע דרך השמש ועומק השמש מתחת לאופק נבחרו לבהירות. מרחקים לאורך הדרך ולרוחבה מצוירים באותו קנה מידה. | The slope of the Sun's road and the Sun's depth below the horizon are chosen for clarity. Distances along the road and across it are drawn at one scale. |
| `rambam.card.visSun.name` | השמש האמיתית | The true Sun |
| `rambam.card.visSun.text` | מקום השמש האמיתי לשעת הראייה, בחלקים שלמים (יז, א). | The true place of the Sun at the time of sighting, to whole minutes (17:1). |
| `rambam.card.visSun.who` | הרמב״ם, יג, ב ויז, א | The Rambam, 13:2 and 17:1 |
| `rambam.card.long1.name` | האורך הראשון | The first longitude |
| `rambam.card.long1.text` | מקום הירח האמיתי פחות מקום השמש האמיתי: כמה הירח רחוק מן השמש לאורך דרך השמש (יז, א). | The true Moon less the true Sun: how far the Moon stands from the Sun along the Sun's road (17:1). |
| `rambam.card.long1.who` | הרמב״ם, יז, א | The Rambam, 17:1 |
| `rambam.card.lat1.name` | הרוחב הראשון | The first latitude |
| `rambam.card.lat1.text` | רוחב הירח, צפונה או דרומה מדרך השמש, מפרק טז (יז, ב). | The Moon's latitude, north or south of the Sun's road, from chapter 16 (17:2). |
| `rambam.card.lat1.who` | הרמב״ם, טז, יט ויז, ב | The Rambam, 16:19 and 17:2 |
| `rambam.card.parallax.name` | שינוי מראה האורך | The change of sight in longitude |
| `rambam.card.parallax.text` | במבט מן הארץ הירח נמוך ממקומו האמיתי. חלק ההפרש שבאורך, לפי מזל הירח, גורעים מן האורך הראשון, ויוצא האורך השני (יז, ה–ו). בסרטן ההעתקה כותבת מ״ג חלקים; הנוסח המתוקן נ״ב. | Seen from the Earth the Moon stands lower than its true place. The longitude's part of the difference, by the Moon's mazal, is subtracted from the first longitude, giving the second longitude (17:5–6). In Sartan the transcription prints 43 minutes; the corrected reading is 52. |
| `rambam.card.parallax.who` | הרמב״ם, יז, ה–ו; הנוסח בסרטן מתוקן כמו ב־SPEC-RAMBAM סעיף 7 | The Rambam, 17:5–6; the reading for Sartan corrected as in SPEC-RAMBAM section 7 |
| `rambam.card.lat2.name` | הרוחב השני | The second latitude |
| `rambam.card.lat2.text` | הרוחב הראשון, שגורעים ממנו את שינוי מראה הרוחב כשהוא צפוני ומוסיפים אותו כשהוא דרומי (יז, ז–ט). בדלי ההעתקה כותבת כ״ד חלקים; הנוסח המתוקן כ״ז. | The first latitude with the latitude's change of sight subtracted when it is north and added when it is south (17:7–9). In Deli the transcription prints 24 minutes; the corrected reading is 27. |
| `rambam.card.lat2.who` | הרמב״ם, יז, ז–ט; הנוסח בדלי מתוקן כמו ב־SPEC-RAMBAM סעיף 7 | The Rambam, 17:7–9; the reading for Deli corrected as in SPEC-RAMBAM section 7 |
| `rambam.card.circuit.name` | מעגל הירח | The Moon's circuit |
| `rambam.card.circuit.text` | מקצת מן הרוחב השני, לפי מקום הירח, מפני שגלגלו נלוז (יז, י). מוסיפים אותו על האורך השני או גורעים אותו ממנו, ויוצא האורך השלישי (יז, יא). | A share of the second latitude, by where the Moon is, because its circle is inclined (17:10). It is added to the second longitude or subtracted from it, giving the third longitude (17:11). |
| `rambam.card.circuit.who` | הרמב״ם, יז, י–יא | The Rambam, 17:10–11 |
| `rambam.card.long3.name` | האורך השלישי | The third longitude |
| `rambam.card.long3.text` | האורך השני, אחרי שמוסיפים עליו את מעגל הירח או גורעים אותו ממנו (יז, יא). | The second longitude with the circuit added or subtracted (17:11). |
| `rambam.card.long3.who` | הרמב״ם, יז, יא | The Rambam, 17:11 |
| `rambam.card.long4.name` | האורך הרביעי | The fourth longitude |
| `rambam.card.long4.text` | האורך השלישי, אחרי שמוסיפים עליו מקצת ממנו או גורעים, לפי המזל (יז, יב). | The third longitude with a share of itself added or subtracted, by the mazal (17:12). |
| `rambam.card.long4.who` | הרמב״ם, יז, יב; המזל נקרא כמו בדוגמה שלו (SPEC-RAMBAM, הכרעה D6) | The Rambam, 17:12; the mazal read as in his example (SPEC-RAMBAM decision D6) |
| `rambam.card.geo.name` | מנת גובה המדינה | The share of the land's latitude |
| `rambam.card.geo.text` | שני שלישי הרוחב הראשון, לעולם: מוסיפים אותה על האורך הרביעי ברוחב צפוני וגורעים אותה ברוחב דרומי (יז, יב). | Two thirds of the first latitude, always: added to the fourth longitude for a north latitude and subtracted for a south one (17:12). |
| `rambam.card.geo.who` | הרמב״ם, יז, יב | The Rambam, 17:12 |
| `rambam.card.arc.name` | קשת הראייה | The arc of vision |
| `rambam.card.arc.text` | האורך הרביעי, אחרי שמוסיפים עליו את מנת גובה המדינה או גורעים אותה (יז, יב). בליל ב׳ באייר ד׳תתקל״ח היא י״א מעלות וי״א חלקים (יז, יד). | The fourth longitude with the share of the land's latitude added or subtracted (17:12). On 2 Iyar 4938 it is 11°11′ (17:14). |
| `rambam.card.arc.who` | הרמב״ם, יז, יב ויז, יד | The Rambam, 17:12 and 17:14 |
| `rambam.card.quickRules.name` | הכללים הקצרים | The quick rules |
| `rambam.card.quickRules.text` | לפני כל החשבון: כשהירח מגדי עד תאומים, אורך ראשון של ט׳ מעלות או פחות אינו נראה לעולם, ויתר על ט״ו נראה תמיד; מסרטן עד קשת הגבולות הם י׳ וכ״ד מעלות (יז, ג–ד). | Before the full calculation: with the Moon from Gedi to Te'omim a first longitude of 9° or less is never seen and one above 15° always; from Sartan to Keshet the bounds are 10° and 24° (17:3–4). |
| `rambam.card.quickRules.who` | הרמב״ם, יז, ג–ד | The Rambam, 17:3–4 |
| `rambam.card.limits.name` | קיצי הראייה | The limits of sighting |
| `rambam.card.limits.text` | קשת של ט׳ מעלות או פחות אינה נראית, ויתר על י״ד נראית; ביניהן כל מעלה של קשת צריכה אורך ראשון של י״ג, י״ב, י״א, י׳ או ט׳ מעלות לפחות (יז, טו–כא). התרשים מסמן את האזור שבו הירח נראה. | An arc of 9° or less is not seen and one above 14° is seen; between, each degree of arc needs a first longitude of at least 13°, 12°, 11°, 10° or 9° (17:15–21). The chart shades where the Moon is seen. |
| `rambam.card.limits.who` | הרמב״ם, יז, טו–כא | The Rambam, 17:15–21 |
| `rambam.card.verdict.name` | האם יראה | Will it be seen |
| `rambam.card.verdict.text` | ההכרעה של הרמב״ם לערב הזה, לפי הכללים הקצרים, לפי הקשת לבדה או לפי הקיצין (יז, כב). | The Rambam's verdict for this evening, by the quick rules, the arc alone or the limits (17:22). |
| `rambam.card.verdict.who` | הרמב״ם, יז, כב | The Rambam, 17:22 |
| `rambam.why.visFigures` | המספרים של הרמב״ם לראייה, מן הלוח, כל אחד במקום המספר שלו | the Rambam's figures for the sighting, from the calendar, each placed at its figure |
| `rambam.why.visOutside` | המספרים של הרמב״ם; הערב החשבון שלו אינו מגיע למקום הירח | the Rambam's figures; tonight his calculation does not reach the Moon's place |
| `rambam.why.limitsChart` | האזור שבתרשים הקיצין, מצויר מן הכללים הקצרים ומן הקיצין שביז, ג–ד וביז, טו–כא | the region of the limits chart, drawn from the quick rules and limits of 17:3–4 and 17:15–21 |
| `rambam.why.horizonSketch` | האופק המערבי, שיפוע דרך השמש ועומק השמש הם סקיצה, לא תמונה של השמיים | the western horizon, the slope of the Sun's road and the Sun's depth are a sketch, not a picture of the sky |
| `rambam.f.f1.title` | האורך הראשון, הרוחב הראשון והכללים הקצרים | The first longitude, the first latitude and the quick rules |
| `rambam.f.f1.say` | גורעים את מקום השמש האמיתי ממקום הירח האמיתי, והנשאר הוא האורך הראשון (יז, א). רוחב הירח שנמצא בפרק טז הוא הרוחב הראשון (יז, ב). שני כללים קצרים באים תחילה. כשהירח מתחילת גדי עד סוף תאומים, אורך ראשון של {{north9}}° או פחות אינו נראה לעולם, ויתר על {{north15}}° נראה בוודאי (יז, ג). כשהירח מתחילת סרטן עד סוף קשת, הגבולות הם {{south10}}° ו־{{south24}}° (יז, ד). רק בין הגבולות צריך את שאר החשבון. בליל ב׳ באייר ד׳תתקל״ח השמש האמיתית ב־{{sun}} והירח האמיתי ב־{{moon}}, ולכן האורך הראשון {{long1}} והרוחב הראשון {{lat1}} דרומי. הירח במזל שור, ולכן הגבולות הם {{north9}}° ו־{{north15}}°, והחשבון נמשך. | Subtract the true Sun from the true Moon: what remains is the first longitude (17:1). The Moon's latitude, found in chapter 16, is the first latitude (17:2). Two quick rules come first. With the Moon from the start of Gedi to the end of Te'omim, a first longitude of {{north9}}° or less is never seen, and one above {{north15}}° is always seen (17:3). With the Moon from the start of Sartan to the end of Keshet the bounds are {{south10}}° and {{south24}}° (17:4). Only between the bounds is the rest of the calculation needed. On 2 Iyar 4938 the true Sun is {{sun}} and the true Moon {{moon}}, so the first longitude is {{long1}} and the first latitude {{lat1}} south. The Moon is in Shor, so the bounds are {{north9}}° and {{north15}}°, and the calculation goes on. |
| `rambam.f.f2.title` | שינוי המראה | The change of sight |
| `rambam.f.f2.say` | הירח אינו נראה במקומו האמיתי: במבט מן הארץ הוא נמוך ממנו, וההפרש הזה הוא שינוי המראה (יז, ו). חלקו שבאורך גורעים תמיד מן האורך הראשון, לפי מזל הירח: {{taleh}} בטלה, {{shor}} בשור, {{sartan}} בסרטן, וכן הלאה (יז, ה); היוצא הוא האורך השני. חלקו שברוחב גורעים מרוחב צפוני ומוסיפים על רוחב דרומי (יז, ז): {{shorLat}} בשור, {{deliLat}} בדלי (יז, ח); היוצא הוא הרוחב השני. שני מספרים בהעתקה שונים מן הנוסח שהחשבון משתמש בו: בסרטן כתוב {{sartanPrinted}} לאורך, והנוסח המתוקן {{sartan}}, ובדלי כתוב {{deliPrinted}} לרוחב, והנוסח המתוקן {{deliLat}}. בדוגמה שלו הירח במזל שור ורוחבו דרומי: האורך השני {{long2}} והרוחב השני {{lat2}}. | The Moon is not seen where its true place is: seen from the Earth it stands lower, and this difference is the change of sight (17:6). Its part in longitude is always subtracted from the first longitude, by the Moon's mazal: {{taleh}} in Taleh, {{shor}} in Shor, {{sartan}} in Sartan, and so on (17:5); the result is the second longitude. Its part in latitude is subtracted from a north latitude and added to a south one (17:7): {{shorLat}} in Shor, {{deliLat}} in Deli (17:8); the result is the second latitude. Two figures of the transcription differ from the reading the calculation uses: in Sartan it prints {{sartanPrinted}} for the longitude, where the corrected reading is {{sartan}}, and in Deli {{deliPrinted}} for the latitude, where the corrected reading is {{deliLat}}. In his example the Moon is in Shor and its latitude is south: the second longitude is {{long2}} and the second latitude {{lat2}}. |
| `rambam.f.f3.title` | מעגל הירח והאורך השלישי | The Moon's circuit and the third longitude |
| `rambam.f.f3.say` | מפני שגלגל הירח נלוז, לוקחים מקצת מן הרוחב השני, לפי מקום הירח (יז, י): {{fr10}} סמוך לתחילת טלה או מאזנים, {{fr48}} מעשר מעלות עד עשרים בשור או בעקרב, {{fr90}} סמוך לתחילת סרטן או גדי, ששם אין נליזת מעגל. המקצת הזה הוא מעגל הירח. גורעים אותו מן האורך השני או מוסיפים אותו עליו, לפי כיוון הרוחב ולפי חצי גלגל המזלות שהירח בו (יז, יא); היוצא הוא האורך השלישי. בדוגמה שלו הירח {{moonIn}} בתוך מזל שור, ולכן המקצת {{fraction}}: מעגל הירח {{circuit}}, ומוסיפים אותו כי הרוחב דרומי והירח בין ראש גדי לראש סרטן, והאורך השלישי {{long3}}. | Because the Moon's circle is inclined, a part of the second latitude is taken, by where the Moon is (17:10): {{fr10}} near the start of Taleh or Moznayim, {{fr48}} from 10° to 20° of Shor or Akrav, {{fr90}} near the start of Sartan or Gedi, where the circle has no inclination. This part is the Moon's circuit. It is subtracted from the second longitude or added to it, by the latitude's direction and the Moon's half of the mazalot (17:11); the result is the third longitude. In his example the Moon is {{moonIn}} into Shor, so the share is {{fraction}}: the circuit is {{circuit}}, added because the latitude is south and the Moon between the head of Gedi and the head of Sartan, and the third longitude is {{long3}}. |
| `rambam.f.f4.title` | האורך הרביעי ומנת גובה המדינה | The fourth longitude and the share of the land's latitude |
| `rambam.f.f4.say` | את האורך השלישי משנים במקצת ממנו, לפי המזל (יז, יב): {{taleh}} בטלה או בדגים, {{shor}} בשור או בדלי, {{sartan}} בסרטן או בקשת, {{aryeh}} באריה או בעקרב, {{betulah}} בבתולה או במאזנים. היוצא הוא האורך הרביעי. שני שלישי הרוחב הראשון, לעולם, הם מנת גובה המדינה: מוסיפים אותה על האורך הרביעי כשהרוחב צפוני, וגורעים אותה כשהוא דרומי. היוצא הוא קשת הראייה. ההלכה מזכירה את מזל האורך השלישי; החשבון כאן קורא את מזל הירח, כמו בדוגמה (SPEC-RAMBAM, הכרעה D6). | The third longitude is changed by a share of itself, by the mazal (17:12): {{taleh}} in Taleh or Dagim, {{shor}} in Shor or Deli, {{sartan}} in Sartan or Keshet, {{aryeh}} in Aryeh or Akrav, {{betulah}} in Betulah or Moznayim. The result is the fourth longitude. Two thirds of the first latitude, always, is the share of the land's latitude: added to the fourth longitude when the latitude is north, subtracted when it is south. The result is the arc of vision. The halacha names the mazal of the third longitude; the calculation here reads the mazal of the Moon, as the worked example does (SPEC-RAMBAM decision D6). |
| `rambam.f.f5.title` | הדוגמה שלו: ב׳ באייר ד׳תתקל״ח | His example: 2 Iyar 4938 |
| `rambam.f.f5.say` | בליל ערב שבת, ב׳ באייר ד׳תתקל״ח, האורך הראשון {{long1}}. שינוי המראה במזל שור נותן אורך שני {{long2}} ורוחב שני {{lat2}} דרומי. רביעיתו היא מעגל הירח, {{circuit}}, ומוסיפים אותו: האורך השלישי {{long3}}. חמישיתו, {{adj4}}, מוסיפים: האורך הרביעי {{long4}}. שני שלישי הרוחב הראשון הם {{geo}}, וגורעים אותם כי הרוחב דרומי. קשת הראייה בלילה הזה {{arc}}. הרמב״ם אינו מדקדק כאן בשניות (יז, יג). | On the night that begins Friday, 2 Iyar 4938, the first longitude is {{long1}}. The change of sight in Shor gives a second longitude of {{long2}} and a second latitude of {{lat2}} south. A quarter of that is the circuit, {{circuit}}, added: the third longitude is {{long3}}. A fifth of it, {{adj4}}, is added: the fourth longitude is {{long4}}. Two thirds of the first latitude is {{geo}}, subtracted because the latitude is south. The arc of vision on this night is {{arc}}. The Rambam does not count seconds here (17:13). |
| `rambam.f.f6.title` | קיצי הראייה | The limits of sighting |
| `rambam.f.f6.say` | קשת ראייה של {{never}}° או פחות אינה נראית, ויתר על {{always}}° נראית (יז, טו). ביניהם עורכים את הקשת אל האורך הראשון (יז, טז): יתר על {{l0arc}}° צריך אורך ראשון של {{l0}}° או יותר, יתר על {{l1arc}}° {{l1}}°, יתר על {{l2arc}}° {{l2}}°, יתר על {{l3arc}}° {{l3}}°, ויתר על {{l4arc}}° {{l4}}° (יז, יז–כא). בא׳ באדר ה׳תשפ״א הקשת {{b10arc}} והאורך הראשון {{b10long1}}: הקשת יתר על {{l0arc}}° ופחות מ־{{l1arc}}°, והאורך חסר מ־{{l0}}°, ולכן הירח אינו נראה. בהלכה יז, טו כתוב בהעתקה "אפשר שיראה" לקשת של {{never}}° או פחות; הכלל, והחשבון, מונים אותה כאינה נראית. | An arc of vision of {{never}}° or less is not seen, and one above {{always}}° is seen (17:15). Between them the arc is compared with the first longitude (17:16): above {{l0arc}}° it needs a first longitude of {{l0}}° or more, above {{l1arc}}° {{l1}}°, above {{l2arc}}° {{l2}}°, above {{l3arc}}° {{l3}}°, and above {{l4arc}}° {{l4}}° (17:17–21). On 1 Adar 5781 the arc is {{b10arc}} and the first longitude {{b10long1}}: the arc is above {{l0arc}}° but below {{l1arc}}°, the longitude short of {{l0}}°, so the Moon is not seen. In 17:15 the transcription reads "it is possible that it will be seen" for an arc of {{never}}° or less; the rule, and the calculation, count it as not seen. |
| `rambam.f.f7.title` | הדוגמה שלו נשלמת | His example completed |
| `rambam.f.f7.say` | קשת הראייה שלו {{arc}}, בין עשר לארבע עשרה, ולכן עורכים אותה אל האורך הראשון, {{long1}}. הקשת יתר על {{l2arc}}° והאורך הראשון יתר על {{l3}}°, ולכן לפי הקיצין הירח ודאי יראה בלילה הזה (יז, כב). התרשים מראה את הנקודה בין הקיצין. | His arc of vision is {{arc}}, between ten and fourteen, so it is compared with the first longitude, {{long1}}. The arc is above {{l2arc}}° and the first longitude above {{l3}}°, so by the limits the Moon will certainly be seen on this night (17:22). The chart shows the point among the limits. |
| `rambam.f.f8.title` | של מי החכמה הזאת | Whose science this is |
| `rambam.f.f8.say` | הרמב״ם חותם את החשבון בשני דברים. לירח עקלקלות גדולות במעגלותיו, ולכן הכללים פעמים מוסיפים ופעמים גורעים, וקשת הראייה פעמים ארוכה ופעמים קצרה (יז, כג). טעמי הכללים האלה הם מחכמת התקופות והגימטריות שחיברו בה חכמי יון; ספרי חכמי ישראל מבני יששכר לא הגיעו אלינו. מאחר שהראיות ברורות, הוא סומך עליהן, מי שלא יהיה המחבר (יז, כד). | The Rambam closes the calculation with two remarks. The Moon's path has great windings, so the rules add here and subtract there, and the arc of vision is sometimes long and sometimes short (17:23). The reasons for these rules belong to the science of astronomy and geometry, written down by the sages of Greece; the books of the sages of Issachar have not come down. Since the proofs are clear, he relies on them, whoever wrote them (17:24). |
| `rambam.predictVis.question` | בליל ב׳ באייר ד׳תתקל״ח קשת הראייה שלו {{arc}} והאורך הראשון {{long1}}. האם הירח יראה? | On 2 Iyar 4938 his arc of vision is {{arc}} and his first longitude {{long1}}. Will the Moon be seen? |
| `rambam.predictVis.choice.seen` | יראה | It will be seen |
| `rambam.predictVis.choice.notSeen` | לא יראה | It will not be seen |
| `rambam.predictVis.reveal` | יראה. הקשת יתר על {{l2arc}}° והאורך הראשון {{l2}}° או יותר, ולכן הקץ השלישי מתקיים (יז, יט). | It will be seen. The arc is above {{l2arc}}° and the first longitude is {{l2}}° or more, so the third limit is met (17:19). |
| `rambam.vis.title` | קיצי הראייה | The limits of sighting |
| `rambam.vis.horizonTitle` | האופק המערבי בירושלים, כסקיצה | The western horizon at Jerusalem, as a sketch |
| `rambam.vis.outside` | הרמב״ם מחשב את הראייה רק לערבים שבתחילת החודש (טו, ב). הערב החשבון שלו אינו מגיע למקום הירח, ולכן אין מה לצייר. | The Rambam calculates the sighting only for evenings near the start of a month (15:2). He does not reach the Moon's place tonight, so there is nothing to draw. |
| `rambam.vis.beyond` | הנקודה של הערב מחוץ לתרשים. | Tonight's point lies beyond the chart. |
| `rambam.vis.verdict.VISIBLE` | יראה | will be seen |
| `rambam.vis.verdict.NOT_VISIBLE` | לא יראה | will not be seen |
| `rambam.vis.stage.QUICK_RULE` | לפי הכללים הקצרים (יז, ג–ד) | by the quick rules (17:3–4) |
| `rambam.vis.stage.ARC` | לפי קשת הראייה לבדה (יז, טו) | by the arc of vision alone (17:15) |
| `rambam.vis.stage.LIMITS` | לפי הקיצין (יז, יז–כא) | by the limits (17:17–21) |
| `rambam.vis.half.north` | הירח מגדי עד תאומים: הגבולות {{lo}}° ו־{{hi}}° | the Moon from Gedi to Te'omim: bounds {{lo}}° and {{hi}}° |
| `rambam.vis.half.south` | הירח מסרטן עד קשת: הגבולות {{lo}}° ו־{{hi}}° | the Moon from Sartan to Keshet: bounds {{lo}}° and {{hi}}° |
| `calc.rambamVisibility` | חשבון הראייה שלב אחר שלב, בחלק של הרמב״ם | The sighting step by step in the Rambam section |

## R4 audit fixes (17 December 2026)

Strings changed or added by the fixes for the R4 audit. Facts, numbers and tags are as the audit asks; please read the Hebrew.

### Changed

| Key | Why | Hebrew | English |
|---|---|---|---|
| `rambam.f.f2.say` | S3: the clause that the Moon stands lower is dropped | הירח אינו נראה במקומו האמיתי; ההפרש הוא שינוי המראה, ויש לו חלק באורך וחלק ברוחב (יז, ו). חלקו שבאורך גורעים תמיד מן האורך הראשון, לפי מזל הירח: {{taleh}} בטלה, {{shor}} בשור, {{sartan}} בסרטן, וכן הלאה (יז, ה); היוצא הוא האורך השני. חלקו שברוחב גורעים מרוחב צפוני ומוסיפים על רוחב דרומי (יז, ז): {{shorLat}} בשור, {{deliLat}} בדלי (יז, ח); היוצא הוא הרוחב השני. שני מספרים בהעתקה שונים מן הנוסח שהחשבון משתמש בו: בסרטן כתוב {{sartanPrinted}} לאורך, והנוסח המתוקן {{sartan}}, ובדלי כתוב {{deliPrinted}} לרוחב, והנוסח המתוקן {{deliLat}}. בדוגמה שלו הירח במזל שור ורוחבו דרומי: האורך השני {{long2}} והרוחב השני {{lat2}}. | The Moon is not seen at its true place; the difference is the change of sight, which has a part in longitude and a part in latitude (17:6). Its part in longitude is always subtracted from the first longitude, by the Moon's mazal: {{taleh}} in Taleh, {{shor}} in Shor, {{sartan}} in Sartan, and so on (17:5); the result is the second longitude. Its part in latitude is subtracted from a north latitude and added to a south one (17:7): {{shorLat}} in Shor, {{deliLat}} in Deli (17:8); the result is the second latitude. Two figures of the transcription differ from the reading the calculation uses: in Sartan it prints {{sartanPrinted}} for the longitude, where the corrected reading is {{sartan}}, and in Deli {{deliPrinted}} for the latitude, where the corrected reading is {{deliLat}}. In his example the Moon is in Shor and its latitude is south: the second longitude is {{long2}} and the second latitude {{lat2}}. |
| `rambam.card.parallax.text` | S3: the same | מקום הירח כפי שנראה שונה ממקומו האמיתי (יז, ו). חלק ההפרש שבאורך, לפי מזל הירח, גורעים מן האורך הראשון, ויוצא האורך השני (יז, ה–ו). בסרטן ההעתקה כותבת מ״ג חלקים; הנוסח המתוקן נ״ב. | The place where the Moon is seen differs from its true place (17:6). The longitude's part of the difference, by the Moon's mazal, is subtracted from the first longitude, giving the second longitude (17:5–6). In Sartan the transcription prints 43 minutes; the corrected reading is 52. |
| `rambam.card.horizon.sizes` | S4: one sentence added | שיפוע דרך השמש ועומק השמש מתחת לאופק נבחרו לבהירות. מרחקים לאורך הדרך ולרוחבה מצוירים באותו קנה מידה. האורך השלישי והרביעי וקשת הראייה הם מספרים אצל הרמב״ם ולא מקומות; האפליקציה מסמנת אותם לאורך הדרך רק כדי להשוות את אורכם. | The slope of the Sun's road and the Sun's depth below the horizon are chosen for clarity. Distances along the road and across it are drawn at one scale. The third and fourth longitudes and the arc of vision are numbers in the Rambam, not places; the app marks them along the road only so that their lengths can be compared. |
| `rambam.why.visFigures` | S4: rewritten | המספרים של הרמב״ם לראייה, מן הלוח; האורך השלישי והרביעי וקשת הראייה מסומנים לאורך דרך השמש בידי האפליקציה, כדי להשוות את אורכם | the Rambam's figures for the sighting, from the calendar; the third and fourth longitudes and the arc of vision are marked along the Sun's road by the app, to compare their lengths |
| `rambam.f.f4.say` | Remark: the pair Te'omim and Gedi added | את האורך השלישי משנים במקצת ממנו, לפי המזל (יז, יב): {{taleh}} בטלה או בדגים, {{shor}} בשור או בדלי, {{teomim}} בתאומים או בגדי, {{sartan}} בסרטן או בקשת, {{aryeh}} באריה או בעקרב, {{betulah}} בבתולה או במאזנים. היוצא הוא האורך הרביעי. שני שלישי הרוחב הראשון, לעולם, הם מנת גובה המדינה: מוסיפים אותה על האורך הרביעי כשהרוחב צפוני, וגורעים אותה כשהוא דרומי. היוצא הוא קשת הראייה. ההלכה מזכירה את מזל האורך השלישי; החשבון כאן קורא את מזל הירח, כמו בדוגמה (SPEC-RAMBAM, הכרעה D6). | The third longitude is changed by a share of itself, by the mazal (17:12): {{taleh}} in Taleh or Dagim, {{shor}} in Shor or Deli, {{teomim}} in Te'omim or Gedi, {{sartan}} in Sartan or Keshet, {{aryeh}} in Aryeh or Akrav, {{betulah}} in Betulah or Moznayim. The result is the fourth longitude. Two thirds of the first latitude, always, is the share of the land's latitude: added to the fourth longitude when the latitude is north, subtracted when it is south. The result is the arc of vision. The halacha names the mazal of the third longitude; the calculation here reads the mazal of the Moon, as the worked example does (SPEC-RAMBAM decision D6). |
| `rambam.f.f6.say` | B1: the bounds of 1 Adar 5781 | קשת ראייה של {{never}}° או פחות אינה נראית, ויתר על {{always}}° נראית (יז, טו). ביניהם עורכים את הקשת אל האורך הראשון (יז, טז): יתר על {{l0arc}}° צריך אורך ראשון של {{l0}}° או יותר, יתר על {{l1arc}}° {{l1}}°, יתר על {{l2arc}}° {{l2}}°, יתר על {{l3arc}}° {{l3}}°, ויתר על {{l4arc}}° {{l4}}° (יז, יז–כא). בא׳ באדר ה׳תשפ״א הקשת {{b10arc}} והאורך הראשון {{b10long1}}: הקשת יתר על {{l1arc}}° ואינה יתר על {{l2arc}}°, ולכן לפי הקץ השני (יז, יח) צריך אורך ראשון של {{l1}}° או יותר; האורך חסר מזה, ולכן הירח אינו נראה. בהלכה יז, טו כתוב בהעתקה "אפשר שיראה" לקשת של {{never}}° או פחות; הכלל, והחשבון, מונים אותה כאינה נראית. | An arc of vision of {{never}}° or less is not seen, and one above {{always}}° is seen (17:15). Between them the arc is compared with the first longitude (17:16): above {{l0arc}}° it needs a first longitude of {{l0}}° or more, above {{l1arc}}° {{l1}}°, above {{l2arc}}° {{l2}}°, above {{l3arc}}° {{l3}}°, and above {{l4arc}}° {{l4}}° (17:17–21). On 1 Adar 5781 the arc is {{b10arc}} and the first longitude {{b10long1}}: the arc is above {{l1arc}}° but not above {{l2arc}}°, so by the second limit (17:18) the first longitude must be {{l1}}° or more; it is short of that, so the Moon is not seen. In 17:15 the transcription reads "it is possible that it will be seen" for an arc of {{never}}° or less; the rule, and the calculation, count it as not seen. |
| `rambam.f.f7.say` | S1: rewritten | קשת הראייה שלו {{arc}}. בהעתקה של יז, כב כתוב שהיא "בין עשר עד ארבע עשרה" ושהאורך הראשון "יתר על עשרה". לפי הקיצין של יז, יז–כא הקשת יתר על {{l2arc}}° ואינה יתר על {{l3arc}}°, ולכן הקץ השלישי חל (יז, יט): אורך ראשון של {{l2}}° או יותר. האורך הראשון שלו {{long1}}, ולכן הירח ודאי יראה בלילה הזה (יז, כב). התרשים מראה את הנקודה בין הקיצין. | His arc of vision is {{arc}}. The transcription of 17:22 says it lies "between ten and fourteen" and that the first longitude is "more than ten". By the limits of 17:17–21 the arc is above {{l2arc}}° but not above {{l3arc}}°, so the third limit applies (17:19): a first longitude of {{l2}}° or more. His first longitude is {{long1}}, so the Moon will certainly be seen on this night (17:22). The chart shows the point among the limits. |
| `rambam.line.parallax` | B2: the first latitude's direction added | האורך השני: {{long1}} − {{lp}} = {{long2}}; הרוחב השני: {{lat1}} {{dir1}} {{op}} {{latp}} = {{lat2}} {{dir}} | Second longitude: {{long1}} − {{lp}} = {{long2}}; second latitude: {{lat1}} {{dir1}} {{op}} {{latp}} = {{lat2}} {{dir}} |

### New

| Key | Why | Hebrew | English |
|---|---|---|---|
| `rambam.vis.chartHalf.north` | S8 | הכללים הקצרים מצוירים לירח מגדי עד תאומים: {{lo}}° ו־{{hi}}° (יז, ג) | Quick rules drawn for the Moon from Gedi to Te'omim: {{lo}}° and {{hi}}° (17:3) |
| `rambam.vis.chartHalf.south` | S8 | הכללים הקצרים מצוירים לירח מסרטן עד קשת: {{lo}}° ו־{{hi}}° (יז, ד) | Quick rules drawn for the Moon from Sartan to Keshet: {{lo}}° and {{hi}}° (17:4) |
| `rambam.line.long4None` | Remark: "left as it is" (day 1209) | האורך הרביעי: במזל {{sign}} האורך השלישי נשאר כמות שהוא: {{long4}} | Fourth longitude: in {{sign}} the third longitude is left as it is: {{long4}} |

### Changed after the re-check (17 December 2026)

| Key | Why | Hebrew | English |
|---|---|---|---|
| `rambam.card.horizon.sizes` | N3: the share of the land's latitude named as placed by the app | שיפוע דרך השמש ועומק השמש מתחת לאופק נבחרו לבהירות. מרחקים לאורך הדרך ולרוחבה מצוירים באותו קנה מידה. האורך השלישי והרביעי וקשת הראייה הם מספרים אצל הרמב״ם ולא מקומות; האפליקציה מסמנת אותם לאורך הדרך רק כדי להשוות את אורכם. מנת גובה המדינה מצוירת לצד הדרך, מן האורך הרביעי עד הקשת, מאותו טעם. | The slope of the Sun's road and the Sun's depth below the horizon are chosen for clarity. Distances along the road and across it are drawn at one scale. The third and fourth longitudes and the arc of vision are numbers in the Rambam, not places; the app marks them along the road only so that their lengths can be compared. The share of the land's latitude is drawn beside the road, from the fourth longitude to the arc, for the same reason. |
| `rambam.why.visFigures` | N3: the same | המספרים של הרמב״ם לראייה, מן הלוח; האורך השלישי והרביעי וקשת הראייה מסומנים לאורך דרך השמש בידי האפליקציה, כדי להשוות את אורכם, וכך גם מנת גובה המדינה | the Rambam's figures for the sighting, from the calendar; the third and fourth longitudes and the arc of vision are marked along the Sun's road by the app, to compare their lengths, and so is the share of the land's latitude |
