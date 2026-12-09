# New Hebrew in U3, for the owner's review

Every new user-facing string of U3, with its English, made from the difference between this branch and `main`. **All approved by the owner on 9 December 2026 (07:06 UTC).** The fix pass added none.

**152 new strings and 1 changed.** The Journeys write star names in Hebrew for the first time (בטלגז, ריגל, אלנילם, סיריוס, אלפא קנטאורי, דובהה, אלקאיד …); the star card still shows the catalogue's names in Latin letters.

## Changed: Journey 1, beat 7 (J1-AlphaCen is now checked, so the beat says it)

| Key | Hebrew before | Hebrew now | English |
|---|---|---|---|
| `voyager.say` | החוצה לאורך החוט אל וויאג'ר 1, ב־8 בדצמבר 2026: 24.03 שעות־אור מן הבית. הדבר הרחוק ביותר שבני אדם עשו נמצא במרחק יום של אור, ויום־אור הוא 173.14 יחידות אסטרונומיות. | החוצה לאורך החוט אל וויאג'ר 1, ב־8 בדצמבר 2026: 24.03 שעות־אור מן הבית. הדבר הרחוק ביותר שבני אדם עשו נמצא במרחק יום של אור, ויום־אור הוא 173.14 יחידות אסטרונומיות. הכוכב הקרוב ביותר רחוק 4.32 שנים של אור. | Out along the Thread to Voyager 1, on 8 December 2026: 24.03 light-hours from home. The farthest thing people have made is one day of light away, and one light-day is 173.14 AU. The nearest star is 4.32 years of light away. |

## The interface (stars, star card, deep time, constellation lines, exoplanets, HUD among the stars)

| Key | Hebrew | English |
|---|---|---|
| `clock.deep` | זמן עמוק (כוכבים בלבד) | Deep time (stars only) |
| `clock.deepToday` | היום | today |
| `clock.deepAhead` | בעוד {{n}} שנים | {{n}} years ahead |
| `clock.deepAgo` | לפני {{n}} שנים | {{n}} years ago |
| `clock.deepReset` | כוכבי היום | Today's stars |
| `settings.lines` | קווי קבוצות הכוכבים | Constellation lines |
| `hud.where.fromStar` | במרחק {{distance}} מהכוכב {{star}} | {{distance}} from {{star}} |
| `hud.where.toward` | במרחק {{distance}} מהשמש, בכיוון {{constellation}} | {{distance}} from the Sun, toward {{constellation}} |
| `hud.why.starTiles` | כוכבים מהקטלוגים HYG ו־Gaia, כפי שהם נראים ממקומכם | stars from the HYG and Gaia catalogues, seen from where you are |
| `hud.why.starRadius` | כוכב קרוב מצויר בגודלו: הרדיוס שלו מחושב מבהירותו ומצבעו | a nearby star drawn at its size: its radius from its brightness and colour |
| `hud.why.deepTime` | זמן עמוק: הכוכבים נעו בקווים ישרים והשמים סבו בנקיפה; כוכבי הלכת והירחים מוסתרים | deep time: the stars moved along straight lines and the sky turned by precession; planets and moons hidden |
| `hud.why.exoplanets` | כוכבי לכת של כוכב אחר: גודל מסלוליהם וצורתם נמדדו; כיוון המסלולים, מקום כל כוכב לכת במסלולו ומראהו מצוירים על פי הנחה | planets of another star: their orbits' size and shape are measured; how the orbits are turned, where each planet is along its orbit, and how it looks are drawn by assumption |
| `hud.noDistance` | {{n}} כוכבים מוסתרים: איש אינו יודע כמה הם רחוקים | {{n}} stars hidden: nobody knows how far they are |
| `card.star.distance` | מכם | From you |
| `card.star.light` | האור שלו יצא ממנו | Its light left it |
| `card.star.colour` | מדד צבע (B−V) | Colour index (B−V) |
| `card.star.temperature` | טמפרטורת פני השטח | Surface temperature |
| `card.star.magHere` | בהירות מכאן (גודל) | Brightness from here (magnitude) |
| `card.star.magHome` | בהירות מהבית (גודל) | Brightness from home (magnitude) |
| `card.star.radius` | גודל | Size |
| `card.star.ly` | {{n}} שנות אור | {{n}} light-years |
| `card.star.years` | לפני {{n}} שנים | {{n}} years ago |
| `card.star.kelvin` | כ־{{n}} K | about {{n}} K |
| `card.star.radiusValue` | פי {{n}} מרדיוס השמש | {{n}} times the Sun's radius |
| `card.star.planets` | כוכבי לכת ידועים | Known planets |
| `card.star.planetsValue` | {{n}}: {{names}} | {{n}}: {{names}} |
| `eye.what.star` | האור של כוכב קרוב | the light of a nearby star |
| `star.hip` | HIP {{n}} | HIP {{n}} |
| `star.gaia` | Gaia DR3 {{n}} | Gaia DR3 {{n}} |
| `star.hyg` | כוכב HYG {{n}} | HYG star {{n}} |

## The 88 constellation names

From d3-celestial's Hebrew list (BSD 3-Clause); the zodiac ones are the mazalot.

| Key | Hebrew | English |
|---|---|---|
| `constellation.And` | אנדרומדה | Andromeda |
| `constellation.Ant` | משאבה | Antlia |
| `constellation.Aps` | ציפור גן עדן | Apus |
| `constellation.Aqr` | דלי | Aquarius |
| `constellation.Aql` | נשר | Aquila |
| `constellation.Ara` | מזבח | Ara |
| `constellation.Ari` | טלה | Aries |
| `constellation.Aur` | עגלון | Auriga |
| `constellation.Boo` | רועה דובים | Boötes |
| `constellation.Cae` | מפסלת | Caelum |
| `constellation.Cam` | ג'ירף | Camelopardalis |
| `constellation.Cnc` | סרטן | Cancer |
| `constellation.CVn` | כלבי ציד | Canes Venatici |
| `constellation.CMa` | כלב גדול | Canis Major |
| `constellation.CMi` | כלב קטן | Canis Minor |
| `constellation.Cap` | גדי | Capricornus |
| `constellation.Car` | שדרית | Carina |
| `constellation.Cas` | קסיופאה | Cassiopeia |
| `constellation.Cen` | קנטאור | Centaurus |
| `constellation.Cep` | קפאוס | Cepheus |
| `constellation.Cet` | לווייתן | Cetus |
| `constellation.Cha` | זיקית | Chamaeleon |
| `constellation.Cir` | מחוגה | Circinus |
| `constellation.Col` | יונה | Columba |
| `constellation.Com` | שיערות ברניקי | Coma Berenices |
| `constellation.CrA` | כתר דרומי | Corona Austrina |
| `constellation.CrB` | כתר צפוני | Corona Borealis |
| `constellation.Crv` | עורב | Corvus |
| `constellation.Crt` | גביע | Crater |
| `constellation.Cru` | הצלב הדרומי | Crux |
| `constellation.Cyg` | ברבור | Cygnus |
| `constellation.Del` | דולפין | Delphinus |
| `constellation.Dor` | דג זהב | Dorado |
| `constellation.Dra` | דרקון | Draco |
| `constellation.Equ` | סוסון | Equuleus |
| `constellation.Eri` | ארידנוס | Eridanus |
| `constellation.For` | תנור | Fornax |
| `constellation.Gem` | תאומים | Gemini |
| `constellation.Gru` | עגור | Grus |
| `constellation.Her` | הרקולס | Hercules |
| `constellation.Hor` | שעון מטוטלת | Horologium |
| `constellation.Hya` | נחש מים/N | Hydra |
| `constellation.Hyi` | נחש מים קטן | Hydrus |
| `constellation.Ind` | אינדיאני | Indus |
| `constellation.Lac` | לטאה | Lacerta |
| `constellation.Leo` | אריה | Leo |
| `constellation.LMi` | אריה קטן | Leo Minor |
| `constellation.Lep` | ארנבת | Lepus |
| `constellation.Lib` | מאזניים | Libra |
| `constellation.Lup` | זאב | Lupus |
| `constellation.Lyn` | לינקס | Lynx |
| `constellation.Lyr` | נבל | Lyra |
| `constellation.Men` | הר השולחן | Mensa |
| `constellation.Mic` | מיקרוסקופ | Microscopium |
| `constellation.Mon` | חד קרן | Monoceros |
| `constellation.Mus` | זבוב | Musca |
| `constellation.Nor` | סרגל | Norma |
| `constellation.Oct` | אוקטנט | Octans |
| `constellation.Oph` | נושא הנחש | Ophiuchus |
| `constellation.Ori` | אוריון | Orion |
| `constellation.Pav` | טווס | Pavo |
| `constellation.Peg` | פגסוס | Pegasus |
| `constellation.Per` | פרסאוס | Perseus |
| `constellation.Phe` | עוף החול | Phoenix |
| `constellation.Pic` | כן ציור | Pictor |
| `constellation.Psc` | דגים | Pisces |
| `constellation.PsA` | דג דרומי | Piscis Austrinus |
| `constellation.Pup` | ירכתי הספינה | Puppis |
| `constellation.Pyx` | מצפן | Pyxis |
| `constellation.Ret` | רשת | Reticulum |
| `constellation.Sge` | חץ | Sagitta |
| `constellation.Sgr` | קשת | Sagittarius |
| `constellation.Sco` | עקרב | Scorpius |
| `constellation.Scl` | פסל | Sculptor |
| `constellation.Sct` | מגן | Scutum |
| `constellation.Ser` | נחש | Serpens Caput |
| `constellation.Sex` | סקסטנט | Sextans |
| `constellation.Tau` | שור | Taurus |
| `constellation.Tel` | טלסקופ | Telescopium |
| `constellation.Tri` | משולש | Triangulum |
| `constellation.TrA` | משולש צפוני | Triangulum Australe |
| `constellation.Tuc` | טוקאן | Tucana |
| `constellation.UMa` | הדובה הגדולה | Ursa Major |
| `constellation.UMi` | הדובה הקטנה | Ursa Minor |
| `constellation.Vel` | מפרש | Vela |
| `constellation.Vir` | בתולה | Virgo |
| `constellation.Vol` | דג מעופף | Volans |
| `constellation.Vul` | שועלון | Vulpecula |

## Journey 4: The Sun as a star

| Key | Hebrew | English |
|---|---|---|
| `title` | השמש ככוכב | The Sun as a star |
| `noon.say` | צהריים על הגבעה, א׳ בתשרי 5787. השמש זורחת בבהירות −26.74. כל כוכב הוא שמש. אז כמה רחוק צריך ללכת עד שהשמש שלנו תהיה עוד כוכב אחד? | Noon on the hilltop, 1 Tishrei 5787. The Sun shines at magnitude −26.74. Every star is a sun. So how far must we go before our Sun is just one more star? |
| `noon.neptune` | עד נפטון | Out to Neptune |
| `noon.thousand` | פי אלף מן המרחק של כדור הארץ | A thousand times as far as the Earth |
| `noon.years` | כמעט שתי שנות אור | Nearly two light-years |
| `noon.reveal` | כמעט שתי שנות אור. בואו נטוס החוצה ונראה את זה קורה. | Nearly two light-years. Let us fly out and watch it happen. |
| `out.say` | טסים ישר החוצה, והשמש דועכת: −19.35 במרחק של נפטון, −16.74 במרחק 100 יחידות אסטרונומיות, −11.74 ב־1,000, −6.74 ב־10,000. פי עשרה רחוק, חמש דרגות בהירות חלש יותר. בכל פעם. | Fly straight out and watch the Sun fade: −19.35 at Neptune's distance, −16.74 at 100 AU, −11.74 at 1,000 AU, −6.74 at 10,000 AU. Ten times as far, five magnitudes fainter. Every time. |
| `sirius.say` | עוצרים ב־1.82 שנות אור, 0.557 פרסק. כאן השמש בהירה בדיוק כמו סיריוס כפי שהוא נראה מן הבית, בהירות −1.44. עוד לא הגענו לחצי הדרך אל הכוכב הקרוב ביותר. מצאו את השמש. | Stop at 1.82 light-years, 0.557 parsecs. Here the Sun is exactly as bright as Sirius looks from home, magnitude −1.44. We are not yet halfway to the nearest star. Find the Sun. |
| `sirius.hint` | השמש היא הכוכב הבהיר שבאמצע התמונה. הקישו עליו. | The Sun is the bright star in the middle of the view. Tap it. |
| `sirius.alt` | הראו לי את השמש | Show me the Sun |
| `acen.say` | אלפא קנטאורי, 4.32 שנות אור מן הבית. הביטו לאחור: שם הבית. השמש זורחת בבהירות +0.44, עוד כוכב אחד בקסיופאה. שום דבר לא מסמן אותה כמיוחדת. תמצאו אותה? | Alpha Centauri, 4.32 light-years out. Look back: there is home. The Sun shines at +0.44, one more star in Cassiopeia. Nothing marks it as special. Can you find it? |
| `acen.hint` | השמש היא הכוכב הבהיר החדש שממש ליד ה־W של קסיופאה. הקישו עליו. | The Sun is the bright new star just beside Cassiopeia's W. Tap it. |
| `acen.alt` | הראו לי את השמש | Show me the Sun |
| `turn.say` | הסתובבו. סיריוס, בבהירות −1.22, זז 27.0° אל תוך אוריון ועומד 1.4° מבטלגז; מן הבית הם רחוקים זה מזה 27.1°. אוריון עצמו זז פחות מ־0.5°. הכוכבים הקרובים קופצים. הרחוקים נשארים. | Turn round. Sirius, at −1.22, has moved 27.0° into Orion and stands 1.4° from Betelgeuse; from home they are 27.1° apart. Orion itself has moved less than 0.5°. The near stars jump. The far ones stay. |
| `turn.hint` | הקישו על הכוכב הבהיר שממש ליד בטלגז. | Tap the bright star right beside Betelgeuse. |
| `turn.alt` | הראו לי את סיריוס | Show me Sirius |
| `time.say` | האור צריך 4.32 שנים כדי להגיע לכאן. הביטו הביתה בא׳ בתשרי 5787 ותראו את האור של אייר 5782. מכאן, הבית הוא תמיד בערך ארבע שנים וארבעה חודשים אחורה. | Light takes 4.32 years to get here. Look home on 1 Tishrei 5787 and you see the light of Iyar 5782. From here, home is always about four years and four months ago. |
| `sirius2.say` | הלאה אל סיריוס, 8.6 שנות אור מן הבית. הביטו לאחור: השמש היא כוכב חלש בבהירות +1.94, בהרקולס. | On to Sirius, 8.6 light-years from home. Look back: the Sun is a faint star of magnitude +1.94, in Hercules. |
| `fade.say` | החוצה עד 70.4 שנות אור, 21.6 פרסק. השמש דעכה לבהירות 6.5, החלשה ביותר שעין חדה יכולה למצוא. מעבר לזה שום עין לא תמצא את השמש. | Out to 70.4 light-years, 21.6 parsecs. The Sun has faded to magnitude 6.5, the faintest a keen eye can find. Beyond this no eye could find the Sun at all. |
| `home.say` | חזרה במורד החוט אל הגבעה בצהריים. שנת החמה היא סיבוב אחד סביב הכוכב הזה. משבעים שנות אור, איש לא יכול לראות שהכוכב בכלל שם. | Back down the Thread to the hilltop at noon. Shnat hachamah, the year of the Sun, is one lap round this one star. From seventy light-years away, nobody could see that the star is there. |

## Journey 5: Orion falls apart

| Key | Hebrew | English |
|---|---|---|
| `title` | אוריון מתפרק | Orion falls apart |
| `hill.say` | ליל חורף על הגבעה. אוריון עומד בדרום: 18.6° מבטלגז עד ריגל, 2.74° לאורך החגורה. שבעה כוכבים בהירים שאנחנו מחברים לצורה אחת. כמה רחוק צריך לנסוע עד שאוריון ייראה לא נכון? | A winter night on the hilltop. Orion stands in the south: 18.6° from Betelgeuse to Rigel, 2.74° along the belt. Seven bright stars that we join into one figure. How far must you travel before Orion looks wrong? |
| `hill.near` | עד הכוכב הקרוב ביותר | To the nearest star |
| `hill.twenty` | עשרים שנות אור | Twenty light-years |
| `hill.hundreds` | מאות שנות אור | Hundreds of light-years |
| `hill.reveal` | מאות שנות אור. בואו נצעד הצידה ונראה למה. | Hundreds of light-years. Let us step out sideways and see why. |
| `side.say` | צועדים הצידה, בזווית ישרה לאוריון. במרחק של הכוכב הקרוב ביותר הצורה משתנה ב־0.5°. בעשרים שנות אור, ב־2.2°. אוריון לא יישבר. למה לא? | Step sideways, at right angles to Orion. At the nearest star's distance the figure changes by 0.5°. At twenty light-years, by 2.2°. Orion will not break. Why not? |
| `gone.say` | ממשיכים. במרחק 100 שנות אור הצידה הצורה זזה ב־9.9°. ב־500, ב־40.8°. הכוכבים השאירו את הצורה מאחור. אוריון איננו. | Keep going. At 100 light-years sideways the figure is 9.9° out. At 500, it is 40.8° out. The stars have left the figure behind. Orion is gone. |
| `depth.say` | מרחוק מן הצד, העומק של אוריון נפרש לרוחב התמונה. בלטריקס רחוק 252 שנות אור מן הבית, בטלגז 498, סאיף 647, מינטקה 692, אלניטק 736, ריגל 863, אלנילם 1,977: פי 7.8 מבלטריקס. | From far to the side, Orion's depth lies across the view. Bellatrix is 252 light-years from home, Betelgeuse 498, Saiph 647, Mintaka 692, Alnitak 736, Rigel 863, Alnilam 1,977: 7.8 times as far as Bellatrix. |
| `depth.hint` | הקישו על אלנילם, הכוכב האמצעי של החגורה, הרחק מאחורי האחרים. | Tap Alnilam, the middle star of the belt, far behind the rest. |
| `depth.alt` | הראו לי את אלנילם | Show me Alnilam |
| `dipper.say` | העגלה הגדולה, 100 שנות אור הצידה, משתנה ב־11.2°. חמישה מכוכביה נמצאים בין 80 ל־86 שנות אור: מרק 80, מגרז 81, אליוט 83, פקדה 83, מיצר 86. אלקאיד ב־104, דובהה ב־123. | The Big Dipper, 100 light-years sideways, changes by 11.2°. Five of its stars sit between 80 and 86 light-years: Merak 80, Megrez 81, Alioth 83, Phecda 83, Mizar 86. Alkaid is at 104, Dubhe at 123. |
| `deep.say` | שוב בבית, ליל אביב. חוגת הזמן העמוק מסתובבת 100,000 שנה קדימה, וכוכבי הלכת מוסתרים. מדובהה עד אלקאיד 25.7° הלילה; אחר כך 27.2°. הישארו בבית וחכו, והעגלה נשברת בכל זאת. | Home again, a spring night. The deep-time dial turns 100,000 years forward, and the planets are hidden. From Dubhe to Alkaid is 25.7° tonight; then 27.2°. Stay home and wait, and the Dipper breaks anyway. |
| `mazalot.say` | הלילה על הגבעה: דרך השמש דרך המזלות. גם הם מבט, מן המקום הזה, בזמן הזה. הלוח נשמר על פי השמש והלבנה. הכוכבים הם הרקע, והרקע הוא שלנו בלבד. | Tonight on the hilltop: the Sun's road through the mazalot. They are a view too, from this place, in this age. The calendar is kept by the Sun and the Moon. The stars are the backdrop, and the backdrop is ours alone. |

