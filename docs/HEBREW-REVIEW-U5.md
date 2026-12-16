# New Hebrew in U5, for the owner's review

Every new user-facing string of U5, with its English, made from the difference between this branch and `main`. None is approved yet.

**209 new strings and 0 changed** (192 in the interface, 17 in Journey 8). Worth reading first: the planet card's energy lines (`pcard.line.*`, `pcard.note.*`), the comet panel (`comets.*`), and Journey 8's last beat, which quotes Shmuel in the Gemara's own words (Berachot 58b). Names: asteroids and comets keep their usual Hebrew transliteration where one is in use; NEOWISE and ATLAS stay in Latin letters, as the survey names are written.

## The planet card

| Key | Hebrew | English |
|---|---|---|
| `pcard.group.size` | גודל | Size |
| `pcard.group.motion` | תנועה | Motion |
| `pcard.group.energy` | אנרגיה | Energy |
| `pcard.group.more` | עוד | More |
| `pcard.line.diameter` | קוטר | Diameter |
| `pcard.line.mass` | מסה | Mass |
| `pcard.line.density` | צפיפות | Density |
| `pcard.line.gravity` | כוח הכבידה על פני השטח | Gravity at the surface |
| `pcard.line.escape` | מהירות מילוט | Escape speed |
| `pcard.line.flattening` | השטחה בקטבים | Flattening at the poles |
| `pcard.line.day` | אורך היום (מזריחה לזריחה) | Length of day (sunrise to sunrise) |
| `pcard.line.rotation` | סיבוב אחד ביחס לכוכבים | One turn against the stars |
| `pcard.line.tilt` | נטיית הציר | Axial tilt |
| `pcard.line.year` | שנה (הקפה אחת סביב השמש) | Year (once round the Sun) |
| `pcard.line.month` | הקפה אחת סביב כדור הארץ | Once round the Earth |
| `pcard.line.sunNow` | מרחק מהשמש עכשיו | From the Sun now |
| `pcard.line.speedNow` | מהירות סביב השמש עכשיו | Speed round the Sun now |
| `pcard.line.speedEarth` | מהירות סביב כדור הארץ עכשיו | Speed round the Earth now |
| `pcard.line.nearSun` | הקרוב ביותר לשמש | Nearest to the Sun |
| `pcard.line.farSun` | הרחוק ביותר מהשמש | Farthest from the Sun |
| `pcard.line.nearEarth` | הקרוב ביותר לכדור הארץ | Nearest to the Earth |
| `pcard.line.farEarth` | הרחוק ביותר מכדור הארץ | Farthest from the Earth |
| `pcard.line.moons` | ירחים ידועים | Known moons |
| `pcard.line.power` | הספק הנפלט | Power given off |
| `pcard.line.sunlight` | אור השמש על כל מטר רבוע הפונה אל השמש | Sunlight on each square metre facing the Sun |
| `pcard.line.intercepted` | כל אור השמש שהוא קולט | All the sunlight it intercepts |
| `pcard.line.absorbed` | מזה, נבלע | Of that, absorbed |
| `pcard.line.givesOff` | חום נפלט ÷ אור שמש נבלע | Heat given off ÷ sunlight absorbed |
| `pcard.line.temperature` | טמפרטורה | Temperature |
| `pcard.line.orbitEnergy` | אנרגיית התנועה סביב השמש | Energy of its motion round the Sun |
| `pcard.line.sunSeconds` | השמש פולטת כמות כזו בתוך | The Sun gives off as much in |
| `pcard.note.backwards` | מסתובב לאחור | turns backwards |
| `pcard.note.oneBar` | בגובה שבו הלחץ הוא בר אחד; אין לו פני שטח מוצקים | at the level where the pressure is one bar; it has no solid surface |
| `pcard.note.range` | מלילה ליום | from night to day |
| `pcard.note.effective` | בפני השטח הנראים | at the visible surface |
| `pcard.note.givesOff` | יותר מ־1 פירושו חום מבפנים, שנשאר מהיווצרותו ומהתכווצותו האיטית | More than 1 means heat from inside, left from its formation and slow contraction |
| `pcard.note.sunlight` | מהספק השמש ומהמרחק עכשיו | From the Sun's power and the distance now |
| `pcard.note.moonsDate` | מוכרים על ידי האיגוד האסטרונומי הבין־לאומי, כפי שפורסמו ב־JPL ב־16 בדצמבר 2026 | IAU-recognised, as listed by JPL on 16 December 2026 |
| `pcard.unit.km` | {{n}} ק״מ | {{n}} km |
| `pcard.unit.kg` | {{n}} ק״ג | {{n}} kg |
| `pcard.unit.kgm3` | {{n}} ק״ג/מ״ק | {{n}} kg/m³ |
| `pcard.unit.ms2` | {{n}} מ׳/שנ׳² | {{n}} m/s² |
| `pcard.unit.kms` | {{n}} ק״מ/שנ׳ | {{n}} km/s |
| `pcard.unit.ratio` | {{n}} | {{n}} |
| `pcard.unit.hours` | {{n}} שעות | {{n}} hours |
| `pcard.unit.days` | {{n}} ימים | {{n}} days |
| `pcard.unit.deg` | {{n}}° | {{n}}° |
| `pcard.unit.count` | {{n}} | {{n}} |
| `pcard.unit.wm2` | {{n}} ואט/מ״ר | {{n}} W/m² |
| `pcard.unit.watts` | {{n}} ואט | {{n}} W |
| `pcard.unit.kelvin` | {{n}} קלווין | {{n}} K |
| `pcard.unit.joules` | {{n}} ג׳אול | {{n}} J |
| `pcard.unit.seconds` | {{n}} שניות | {{n}} s |
| `pcard.unit.m` | {{n}} מ׳ | {{n}} m |
| `pcard.dur.hours` | {{n}} שעות | {{n}} hours |
| `pcard.dur.days` | {{n}} ימים | {{n}} days |
| `pcard.dur.years` | {{n}} שנים | {{n}} years |
| `pcard.times` | × כדור הארץ | × Earth |
| `pcard.timesValue` | {{n}} × כדור הארץ | {{n}} × Earth |
| `pcard.showTimes` | השוואה לכדור הארץ | Compare with the Earth |
| `pcard.scale` | משורטט בקנה מידה ליד כדור הארץ | Drawn to scale beside the Earth |
| `pcard.sunScale` | כדור הארץ ליד השמש, בקנה מידה | The Earth beside the Sun, to scale |
| `pcard.what.Sun` | כוכב: כדור של מימן והליום לוהטים, הפולט אור מהיתוך גרעיני במרכזו. | A star: a ball of hot hydrogen and helium that gives off light from nuclear fusion at its centre. |
| `pcard.what.Mercury` | כוכב הלכת הקטן ביותר והקרוב ביותר לשמש: סלע וליבת ברזל גדולה, כמעט בלי אוויר. | The smallest planet and the nearest to the Sun: rock and a large iron core, with almost no air. |
| `pcard.what.Venus` | כוכב לכת סלעי כמעט בגודל כדור הארץ, מתחת לעננים עבים של פחמן דו־חמצני; פני השטח החמים ביותר מכל כוכבי הלכת. | A rocky planet nearly the Earth's size, under thick carbon dioxide cloud; the hottest surface of any planet. |
| `pcard.what.Earth` | כוכב לכת סלעי עם מים נוזליים על פניו ואוויר של חנקן וחמצן. | A rocky planet with liquid water on its surface and air of nitrogen and oxygen. |
| `pcard.what.Moon` | הירח הטבעי היחיד של כדור הארץ, סלע בלי אוויר; הוא מפנה תמיד את אותם פנים אל כדור הארץ. | The Earth's one natural moon, rock with no air; it keeps the same face toward the Earth. |
| `pcard.what.Mars` | כוכב לכת סלעי קטן עם אוויר דליל של פחמן דו־חמצני; צבעו האדום הוא תחמוצת ברזל באבק. | A small rocky planet with thin carbon dioxide air; its red colour is iron oxide in the dust. |
| `pcard.what.Jupiter` | כוכב הלכת הגדול ביותר: ענק גזים, בעיקר מימן והליום, בלי פני שטח מוצקים. | The largest planet: a gas giant, mostly hydrogen and helium, with no solid surface. |
| `pcard.what.Saturn` | ענק גזים, בעיקר מימן והליום, פחות צפוף ממים, עם טבעות קרח רחבות. | A gas giant, mostly hydrogen and helium, less dense than water, with wide rings of ice. |
| `pcard.what.Uranus` | ענק קרח של מים, אמוניה ומתאן מתחת למימן והליום; הוא שוכב על צדו. | An ice giant of water, ammonia and methane under hydrogen and helium; it lies on its side. |
| `pcard.what.Neptune` | כוכב הלכת הרחוק ביותר: ענק קרח כמו אורנוס, עם הרוחות החזקות ביותר שנמדדו במערכת השמש. | The farthest planet: an ice giant like Uranus, with the strongest winds measured in the Solar System. |
| `pcard.what.Pluto` | כוכב לכת ננסי של סלע וקרח בחגורת קויפר, מעבר לנפטון, עם חמישה ירחים. | A dwarf planet of rock and ice in the Kuiper belt, beyond Neptune, with five moons. |
| `pcard.source` | מקורות: דפי העובדות של NASA NSSDC; הירחים מ־JPL; נקראו ב־16 בדצמבר 2026. | Sources: NASA NSSDC fact sheets; moons from JPL; read 16 December 2026. |
| `pcard.head.diameter` | קוטר | Diameter |
| `pcard.head.mass` | מסה | Mass |
| `pcard.head.day` | יום | Day |
| `pcard.head.year` | שנה | Year |

## The asteroids

| Key | Hebrew | English |
|---|---|---|
| `card.asteroid.designation` | כינוי (JPL) | Designation (JPL) |
| `card.asteroid.class` | היכן הוא מקיף | Where it orbits |
| `card.asteroid.diameter` | קוטר | Diameter |
| `card.asteroid.h` | בהירות מוחלטת H | Absolute magnitude H |
| `card.asteroid.a` | גודל המסלול (מרחק ממוצע מהשמש) | Orbit size (average distance from the Sun) |
| `card.asteroid.period` | הקפה אחת סביב השמש | Once round the Sun |
| `card.asteroid.e` | עד כמה המסלול מוארך (אקסצנטריות) | How stretched the orbit is (eccentricity) |
| `card.asteroid.i` | נטיית המסלול למישור כוכבי הלכת | Tilt of the orbit to the planets' plane |
| `card.asteroid.fromYou` | ממך | From you |
| `card.asteroid.fromSun` | מהשמש עכשיו | From the Sun now |
| `card.asteroid.years` | {{n}} שנים | {{n}} years |
| `belt.title` | חגורת האסטרואידים | The asteroid belt |
| `belt.what` | בין מאדים לצדק, כמיליון וחצי גופים סלעיים ידועים מקיפים את השמש, כל אחד במסלולו. זהו חומר שמעולם לא נוצר ממנו כוכב לכת: משיכת צדק המשיכה לטלטל אותו. כולם יחד שוקלים כ־3% מהירח, וקרס לבדו מחזיק כשתי חמישיות מזה. | Between Mars and Jupiter, about 1.5 million known rocky bodies go round the Sun, each on its own orbit. They are material that never formed a planet: Jupiter's pull kept stirring it. All of them together weigh about 3% of the Moon, and Ceres alone holds about two fifths of that. |
| `belt.drawn` | משורטטים: {{n}} מהבהירים ביותר, במסלוליהם לפי JPL | Drawn: {{n}} of the brightest, on their orbits from JPL |
| `belt.key.belt` | החגורה הראשית | Main belt |
| `belt.key.hilda` | קבוצת הילדה (3 הקפות על כל 2 של צדק) | Hildas (3 laps for every 2 of Jupiter's) |
| `belt.key.trojan` | הטרויאנים של צדק (60° לפני צדק ואחריו) | Jupiter's Trojans (60° ahead of and behind Jupiter) |
| `belt.key.kuiper` | חגורת קויפר (מעבר לנפטון) | Kuiper belt (beyond Neptune) |
| `belt.empty` | היא ברובה ריקה. בין {{count}} האסטרואידים הממוספרים של החגורה הראשית, המרחק החציוני לשכן הקרוב הוא {{km}} ק״מ. | It is mostly empty. Among the {{count}} numbered asteroids of the main belt, the median distance to the nearest neighbour is {{km}} km. |
| `belt.nearest` | האסטרואיד המשורטט הקרוב אליך: {{d}} | Nearest drawn asteroid to you: {{d}} |
| `belt.gaps` | הפערים | The gaps |
| `belt.gapsWhat` | כמה אסטרואידים ממוספרים יש לכל גודל מסלול. היכן שמסלול היה נמשך שבר מדויק של שנת צדק (1/3, 2/5, 3/7, 1/2), משיכות צדק חוזרות באותה נקודה ומרוקנות את המסלול. | How many numbered asteroids have each orbit size. Where an orbit would take an exact fraction of Jupiter's year (1/3, 2/5, 3/7, 1/2), Jupiter's pulls repeat at the same point and clear the orbit out. |
| `belt.gapsAxis` | גודל המסלול (מרחק מהשמש, יחידות אסטרונומיות) | Orbit size (distance from the Sun, AU) |
| `belt.close` | סגירה | Close |
| `belt.show` | על החגורה | About the belt |
| `asteroid.Pallas` | פאלאס | Pallas |
| `asteroid.Hygiea` | היגיאה | Hygiea |
| `asteroid.Juno` | יונו | Juno |
| `asteroid.Psyche` | פסיכה | Psyche |
| `asteroid.Hektor` | הקטור | Hektor |
| `asteroid.Patroclus` | פטרוקלוס | Patroclus |
| `asteroid.Hilda` | הילדה | Hilda |
| `asteroid.Eris` | אריס | Eris |
| `asteroid.Makemake` | מאקמאקה | Makemake |
| `asteroid.Haumea` | האומיאה | Haumea |
| `asteroid.Quaoar` | קוואואר | Quaoar |
| `asteroid.Gonggong` | גונגגונג | Gonggong |
| `asteroid.Orcus` | אורקוס | Orcus |
| `asteroid.Sedna` | סדנה | Sedna |

## The comets

| Key | Hebrew | English |
|---|---|---|
| `card.comet.designation` | כינוי | Designation |
| `card.comet.kind` | סוג | Kind |
| `card.comet.kindOf.short` | שביט בעל מחזור קצר (חוזר בתוך 200 שנה) | Short-period comet (returns within 200 years) |
| `card.comet.kindOf.long` | שביט בעל מחזור ארוך | Long-period comet |
| `card.comet.kindOf.open` | מסלול פתוח: לפי נתונים אלה הוא אינו חוזר | Open orbit: on these elements it does not return |
| `card.comet.nucleus` | גרעין | Nucleus |
| `card.comet.period` | הקפה אחת | One lap |
| `card.comet.q` | הקרוב ביותר לשמש | Closest to the Sun |
| `card.comet.aphelion` | הרחוק ביותר מן השמש | Farthest from the Sun |
| `card.comet.lastPerihelion` | הקרוב ביותר לשמש, במסלול של JPL | Closest to the Sun, in JPL's orbit |
| `card.comet.nextPerihelion` | הפעם הבאה שהוא הקרוב ביותר לשמש | Next time closest to the Sun |
| `card.comet.tooFar` | רשומים כאן רק המעברים שבין 1985 ל־2076; משיכת כוכבי הלכת מזיזה כל אחד מהם | Only returns from 1985 to 2076 are listed here; the planets' pull moves each one |
| `card.comet.fromYou` | ממך | From you |
| `card.comet.fromSun` | מן השמש | From the Sun |
| `card.comet.now` | עכשיו | Now |
| `card.comet.notDrawn` | יותר מ־50 שנה מתאריך המסלול; מקומו אינו מצויר | More than 50 years from the date of its orbit; its place is not drawn |
| `card.comet.shower` | האבק שלו יוצר את | Its dust gives |
| `card.comet.visited` | ביקרו אותו | Visited by |
| `cometName.Halley` | השביט של האלי | Halley's Comet |
| `cometName.Encke` | שביט אנקה | Comet Encke |
| `cometName.Tempel1` | שביט טמפל 1 | Comet Tempel 1 |
| `cometName.PonsBrooks` | שביט פונס–ברוקס | Comet Pons–Brooks |
| `cometName.GiacobiniZinner` | שביט ג'קוביני–צינר | Comet Giacobini–Zinner |
| `cometName.TempelTuttle` | שביט טמפל–טאטל | Comet Tempel–Tuttle |
| `cometName.ChuryumovGerasimenko` | שביט צ'וריומוב–גרסימנקו | Comet Churyumov–Gerasimenko |
| `cometName.Wild2` | שביט וילד 2 | Comet Wild 2 |
| `cometName.Hartley2` | שביט הרטלי 2 | Comet Hartley 2 |
| `cometName.SwiftTuttle` | שביט סוויפט–טאטל | Comet Swift–Tuttle |
| `cometName.HaleBopp` | שביט הייל–בופ | Comet Hale–Bopp |
| `cometName.Hyakutake` | שביט היאקוטאקה | Comet Hyakutake |
| `cometName.Neowise` | שביט NEOWISE | Comet NEOWISE |
| `cometName.TsuchinshanAtlas` | שביט צוצ'ינשאן–ATLAS | Comet Tsuchinshan–ATLAS |
| `shower.Orionids` | האוריונידים (אוקטובר) | the Orionids (October) |
| `shower.EtaAquariids` | האטא אקווארידים (מאי) | the Eta Aquariids (May) |
| `shower.Taurids` | הטאורידים (אוקטובר ונובמבר) | the Taurids (October and November) |
| `shower.Draconids` | הדרקונידים (אוקטובר) | the Draconids (October) |
| `shower.Leonids` | הלאונידים (נובמבר) | the Leonids (November) |
| `shower.Perseids` | הפרסאידים (אוגוסט) | the Perseids (August) |
| `visit.Giotto1986` | ג'וטו (סוכנות החלל האירופית), 1986 | Giotto (ESA), 1986 |
| `visit.Vega1986` | וגה 1 ו־וגה 2 (ברית המועצות), 1986 | Vega 1 and Vega 2 (Soviet Union), 1986 |
| `visit.DeepImpact2005` | דיפ אימפקט (נאס"א), 2005 | Deep Impact (NASA), 2005 |
| `visit.StardustNExT2011` | סטארדאסט־NExT (נאס"א), 2011 | Stardust-NExT (NASA), 2011 |
| `visit.ICE1985` | ICE (נאס"א), 1985 | ICE (NASA), 1985 |
| `visit.Rosetta2014` | רוזטה ונחתת פילה (סוכנות החלל האירופית), 2014 עד 2016 | Rosetta and its lander Philae (ESA), 2014 to 2016 |
| `visit.Stardust2004` | סטארדאסט (נאס"א), 2004; דגימת האבק שלה הגיעה לכדור הארץ ב־2006 | Stardust (NASA), 2004; its dust sample reached the Earth in 2006 |
| `visit.Epoxi2010` | EPOXI (נאס"א), 2010 | EPOXI (NASA), 2010 |
| `comets.title` | שביטים | Comets |
| `comets.close` | סגירת חלונית השביטים | Close the comet panel |
| `comets.show` | על השביטים | About comets |
| `comets.what` | שביט הוא גוש של קרח, אבק וסלע, בדרך כלל ברוחב של כמה קילומטרים. מסלולו ארוך ומתוח, ולכן ברוב כל הקפה הוא רחוק מן השמש, קפוא וחשוך. | A comet is a lump of ice, dust and rock, usually a few kilometres across. Its orbit is long and stretched, so for most of each lap it is far from the Sun, frozen and dark. |
| `comets.wake` | כשהוא מתקרב לשמש יותר מכ־5 יחידות אסטרונומיות (בערך המרחק של צדק), אור השמש מחמם אותו והקרח שבו הופך לגז ונושא איתו אבק. הגז והאבק יוצרים ענן סביב הגרעין, הקומה, שיכול להיות רחב מכדור הארץ, ושני זנבות. | When it comes closer to the Sun than about 5 AU (about Jupiter's distance), sunlight warms it and its ices turn to gas, carrying dust out with them. The gas and dust make a cloud round the nucleus, the coma, which can be wider than the Earth, and two tails. |
| `comets.key.head` | ראש (גרעין וקומה) | Head (nucleus and coma) |
| `comets.key.ion` | זנב הגז | Gas tail |
| `comets.key.dust` | זנב האבק | Dust tail |
| `comets.key.orbit` | מסלול | Orbit |
| `comets.notToScale` | הזנבות מצוירים כדי להראות את כיוונם; אורכם אינו בקנה מידה. | The tails are drawn to show their direction; their length is not to scale. |
| `comets.nearest` | הקרובים ביותר לשמש עכשיו: | Nearest the Sun now: |
| `comets.auUnit` | יח"א | AU |
| `comets.tailsTitle` | למה שני זנבות, ומאין באים מטרי מטאורים | Why two tails, and where meteor showers come from |
| `comets.tails` | זנב הגז נדחף על ידי רוח השמש, זרם החלקיקים הטעונים היוצא מן השמש, ופונה ישר הרחק מן השמש. זנב האבק נדחף בעדינות רבה יותר על ידי אור השמש עצמו; גרגריו שומרים על חלק מתנועת השביט, ולכן הוא מתעקל לאחור לאורך דרכו. שני הזנבות פונים הרחק מן השמש, ולכן שביט המתרחק מן השמש נע כשזנבו לפניו. | The gas tail is pushed by the solar wind, the stream of charged particles from the Sun, and points straight away from the Sun. The dust tail is pushed more gently by sunlight itself; its grains keep some of the comet's motion, so it curves back along the comet's path. Both point away from the Sun, so a comet moving away from the Sun travels tail first. |
| `comets.showers` | האבק שהשביט משיר נשאר פרוש לאורך מסלולו. כשכדור הארץ חוצה זרם כזה, הגרגרים נשרפים גבוה באוויר כמטאורים. הפרסאידים בכל אוגוסט באים משביט סוויפט–טאטל; האוריונידים באוקטובר והאטא אקווארידים במאי באים מהשביט של האלי. | The dust a comet sheds stays spread along its orbit. When the Earth crosses such a stream, the grains burn up high in the air as meteors. The Perseids each August come from Comet Swift–Tuttle; the Orionids in October and the Eta Aquariids in May come from Halley's Comet. |
| `comets.kinds` | שביטים שחוזרים בתוך 200 שנה הם שביטים בעלי מחזור קצר. אלה שחוזרים בתוך כ־20 שנה, משפחת צדק, באים רובם מהדיסקה המפוזרת, פיזור דליל של גופים קפואים מעט מעבר לחגורת קויפר; אלה של 20 עד 200 שנה, כמו השביט של האלי, כנראה מענן אורט. שביטים בעלי מחזור ארוך מקיפים את השמש באלפי שנים ויותר; משערים שהם באים מענן אורט, קליפה רחוקה של גופים קפואים שמעולם לא נצפתה ישירות. | Comets that return within 200 years are short-period comets. Those that return within about 20 years, the Jupiter family, mostly come from the scattered disc, a thinner spread of icy bodies just beyond the Kuiper belt; those of 20 to 200 years, like Halley's, probably from the Oort cloud. Long-period comets take thousands of years or more; they are thought to come from the Oort cloud, a far shell of icy bodies that has never been seen directly. |

## Switches, labels, honesty items and menus

| Key | Hebrew | English |
|---|---|---|
| `body.asteroids` | אסטרואידים | Asteroids |
| `body.comets` | שביטים | Comets |
| `body.cometTails` | זנבות השביטים | Comet tails |
| `body.meteorStream` | זרם הפרסאידים | The Perseids' stream |
| `settings.belt` | אסטרואידים וחגורת קויפר | Asteroids and the Kuiper belt |
| `settings.comets` | שביטים | Comets |
| `menu.kind.asteroid` | אסטרואיד | asteroid |
| `menu.kind.comet` | שביט | comet |
| `hud.why.twoBodyBelt` | {{names}}: מסלולים מהנתונים של JPL, בלי משיכת כוכבי הלכת | {{names}}: orbits from JPL's elements, without the pull of the planets |
| `hud.why.beltFarEpoch` | {{names}}: יותר מ־50 שנה מתאריך המסלולים; הטרויאנים וקבוצת הילדה אינם משורטטים | {{names}}: more than 50 years from the date of their orbits; the Trojans and Hildas are not drawn |
| `hud.why.twoBodyComets` | {{names}}: מסלולים מנתוני JPL, בלי משיכת כוכבי הלכת; מצוירים רק בתוך 50 שנה מתאריך כל מסלול | {{names}}: orbits from JPL's elements, without the pull of the planets; drawn only within 50 years of the date of each orbit |
| `hud.why.cometTails` | {{names}}: מצוירים כדי להראות את כיוונם הרחק מן השמש; אורכם אינו בקנה מידה | {{names}}: drawn to show their direction away from the Sun; their length is not to scale |
| `hud.why.meteorStream` | {{names}}: מסלול שביט סוויפט–טאטל מצויר כרצועת אבק; רוחבו של הזרם האמיתי אינו נמדד כאן | {{names}}: Comet Swift–Tuttle's orbit drawn as a band of dust; the real stream's width is not measured here |

## Journey 8, Rocks and ice (`content/journeys/j8-rocks-ice/he.json`)

| Key | Hebrew | English |
|---|---|---|
| `title` | סלעים וקרח | Rocks and ice |
| `hill.say` | על הגבעה בחצות, באמצע אוגוסט, בלילה של מטר הפרסאידים. הרחק מאורות העיר חוצים הלילה פסי אור את השמים, וכולם נראים כאילו יצאו מנקודה אחת, נמוך בצפון־מזרח. הם אינם מצוירים כאן. מהו כוכב נופל? | The hilltop at midnight, in mid-August, the night of the Perseids. Away from city lights, streaks of light cross the sky tonight, all seeming to start from one point low in the north-east. They are not drawn here. What is a shooting star? |
| `hill.star` | כוכב שנופל | A star that falls |
| `hill.rock` | סלע מן החלל | A rock from space |
| `hill.dust` | גרגר אבק | A grain of dust |
| `hill.reveal` | גרגר אבק הנשרף גבוה באוויר. כוכבים אינם נופלים. מאין בא האבק של הלילה, זה סוף המסע הזה. | A grain of dust burning up high in the air. Stars do not fall. Where tonight's dust comes from is the end of this Journey. |
| `belt.say` | למעלה מעל מערכת השמש, והאסטרואידים מצוירים. בין מאדים לצדק, טבעת של גופים סלעיים, כל אחד במסלול משלו סביב השמש. היא נראית צפופה. מה המרחק הרגיל בין שכנים? | Up above the Solar System, with the asteroids drawn. Between Mars and Jupiter, a ring of rocky bodies, each on its own orbit round the Sun. It looks crowded. How far apart are neighbours, typically? |
| `belt.km` | כמה קילומטרים | A few kilometres |
| `belt.thousands` | כמה אלפי קילומטרים | A few thousand kilometres |
| `belt.millions` | כמה מיליוני קילומטרים | A few million kilometres |
| `belt.reveal` | כמה מיליונים. בין 870,924 האסטרואידים הממוספרים של החגורה הראשית, המרחק החציוני לשכן הקרוב הוא 2,700,000 ק"מ, בערך פי שבעה ממרחק הירח. כולם יחד שוקלים כ־3% ממסת הירח. | A few million. Among the 870,924 numbered asteroids of the main belt, the median distance to the nearest neighbour is 2,700,000 km, about seven times the Moon's distance. All of them together weigh about 3% of the Moon. |
| `gaps.say` | התרשים סופר אסטרואידים לפי גודל המסלול. יש בו פערים. מסלול של שלוש הקפות לכל הקפה של צדק פוגש את משיכת צדק באותו מקום בכל פעם, ומתרוקן. ב־2.50 יח"א הספירה יורדת ל־2% משכנותיה. | The chart counts asteroids by orbit size. It has gaps. An orbit of three laps to Jupiter's one meets Jupiter's pull at the same place every time, and is cleared out. At 2.50 AU the count drops to 2% of its neighbours. |
| `trojans.say` | שני נחילים חולקים את מסלולו של צדק: הטרויאנים. הם מתקבצים היכן שהשמש, צדק והנחיל יוצרים משולש שווה צלעות, 60° לפני צדק ומאחוריו. בקובץ, 2,976 לפניו ו־2,024 מאחוריו, בחציון 62° מצדק. | Two swarms share Jupiter's orbit: the Trojans. They gather where the Sun, Jupiter and the swarm make a triangle with equal sides, 60° ahead of Jupiter and behind it. In the file, 2,976 are ahead and 2,024 behind, a median 62° from Jupiter. |
| `far.say` | השביט של האלי בפברואר 1948, בקצה הרחוק של מסלולו: 35.3 יח"א מן השמש, קפוא וחשוך. השעון רץ עכשיו שנה בכל שנייה. ראו אותו נופל לעבר השמש. | Halley's Comet in February 1948, at the far end of its orbit: 35.3 AU from the Sun, frozen and dark. The clock now runs a year each second. Watch it fall toward the Sun. |
| `near.say` | ליד השמש, והשעון יום בכל שנייה. הקרח שבו הופך לגז ונושא אבק החוצה: צומחים שני זנבות, ושניהם פונים הרחק מן השמש. הוא הקרוב ביותר בפברואר 1986, 0.57 יח"א מן השמש. הקפה אחת נמשכת כ־76 שנה. | Near the Sun, the clock at a day each second. Its ices turn to gas and carry dust out: two tails grow, both pointing away from the Sun. It is closest in February 1986, 0.57 AU from the Sun. One lap takes about 76 years. |
| `stream.say` | אוגוסט 2026, מעל כדור הארץ. שביט סוויפט–טאטל היה לאחרונה הקרוב ביותר לשמש בדצמבר 1992; הקפה אחת נמשכת כ־133 שנה. האבק שלו פרוש לאורך מסלולו. ב־12 באוגוסט כדור הארץ עובר דרכו, והגרגרים פוגשים את האוויר במהירות 59 ק"מ בשנייה. | August 2026, above the Earth. Comet Swift–Tuttle was last closest to the Sun in December 1992; one lap takes about 133 years. Its dust lies along its orbit. On 12 August the Earth runs through it, and the grains meet the air at 59 km/s. |
| `home.say` | שוב על הגבעה. רוב פסי האור הלילה הם גרגרים של שביט סוויפט–טאטל. בגמרא אמר שמואל: "נהירין לי שבילי דשמיא כשבילי דנהרדעא, לבר מכוכבא דשביט, דלא ידענא מאי ניהו". | The hilltop again. Most streaks tonight are grains of Comet Swift–Tuttle. The Talmud tells of Shmuel, who said he knew the paths of the sky as well as the streets of Nehardea, except the comet: what it is, he did not know. |

## Changed or added after Fable's audit (16 December 2026)

These replace or join the rows above (the rows above already show the new text). None is approved yet.

| Key | Where | Hebrew | English |
|---|---|---|---|
| `card.comet.tooFar` | interface | רשומים כאן רק המעברים שבין 1985 ל־2076; משיכת כוכבי הלכת מזיזה כל אחד מהם | Only returns from 1985 to 2076 are listed here; the planets' pull moves each one |
| `hud.why.staleCometOrbits` | interface | {{names}}: מצוירים רק קווי המסלול, ממסלולים שנמדדו יותר מ־50 שנה מתאריך זה; משיכת כוכבי הלכת שינתה את המסלולים מאז | {{names}}: only their orbit lines are drawn, from elements more than 50 years from this date; the planets' pull has changed the orbits since |
| `comets.kinds` | interface | שביטים שחוזרים בתוך 200 שנה הם שביטים בעלי מחזור קצר. אלה שחוזרים בתוך כ־20 שנה, משפחת צדק, באים רובם מהדיסקה המפוזרת, פיזור דליל של גופים קפואים מעט מעבר לחגורת קויפר; אלה של 20 עד 200 שנה, כמו השביט של האלי, כנראה מענן אורט. שביטים בעלי מחזור ארוך מקיפים את השמש באלפי שנים ויותר; משערים שהם באים מענן אורט, קליפה רחוקה של גופים קפואים שמעולם לא נצפתה ישירות. | Comets that return within 200 years are short-period comets. Those that return within about 20 years, the Jupiter family, mostly come from the scattered disc, a thinner spread of icy bodies just beyond the Kuiper belt; those of 20 to 200 years, like Halley's, probably from the Oort cloud. Long-period comets take thousands of years or more; they are thought to come from the Oort cloud, a far shell of icy bodies that has never been seen directly. |
| `belt.key.hilda` | interface | קבוצת הילדה (3 הקפות על כל 2 של צדק) | Hildas (3 laps for every 2 of Jupiter's) |
| `hud.why.beltFarEpoch` | interface | {{names}}: יותר מ־50 שנה מתאריך המסלולים; הטרויאנים וקבוצת הילדה אינם משורטטים | {{names}}: more than 50 years from the date of their orbits; the Trojans and Hildas are not drawn |
| `hill.say` | Journey 8 | על הגבעה בחצות, באמצע אוגוסט, בלילה של מטר הפרסאידים. הרחק מאורות העיר חוצים הלילה פסי אור את השמים, וכולם נראים כאילו יצאו מנקודה אחת, נמוך בצפון־מזרח. הם אינם מצוירים כאן. מהו כוכב נופל? | The hilltop at midnight, in mid-August, the night of the Perseids. Away from city lights, streaks of light cross the sky tonight, all seeming to start from one point low in the north-east. They are not drawn here. What is a shooting star? |
| `hill.reveal` | Journey 8 | גרגר אבק הנשרף גבוה באוויר. כוכבים אינם נופלים. מאין בא האבק של הלילה, זה סוף המסע הזה. | A grain of dust burning up high in the air. Stars do not fall. Where tonight's dust comes from is the end of this Journey. |
| `far.say` | Journey 8 | השביט של האלי בפברואר 1948, בקצה הרחוק של מסלולו: 35.3 יח"א מן השמש, קפוא וחשוך. השעון רץ עכשיו שנה בכל שנייה. ראו אותו נופל לעבר השמש. | Halley's Comet in February 1948, at the far end of its orbit: 35.3 AU from the Sun, frozen and dark. The clock now runs a year each second. Watch it fall toward the Sun. |
| `home.say` | Journey 8 | שוב על הגבעה. רוב פסי האור הלילה הם גרגרים של שביט סוויפט–טאטל. בגמרא אמר שמואל: "נהירין לי שבילי דשמיא כשבילי דנהרדעא, לבר מכוכבא דשביט, דלא ידענא מאי ניהו". | The hilltop again. Most streaks tonight are grains of Comet Swift–Tuttle. The Talmud tells of Shmuel, who said he knew the paths of the sky as well as the streets of Nehardea, except the comet: what it is, he did not know. |

A question for the owner (audit R6): Halley is "השביט של היילי" in `body.Halley` (approved with U2) and "השביט של האלי" in `cometName.Halley`, the comet panel and Journey 8. The U5 strings use "האלי"; say if `body.Halley` should change to match.
