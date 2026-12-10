# New Hebrew in U4, for the owner's review

Every new user-facing string of U4, with its English, made from the difference between this branch and `main`. None is approved yet.

**56 new strings and 0 changed** (28 in the interface, 28 in Journeys 6 and 7). After Fable's audit (fix pass): `hud.why.sunLap` is new (S2); Journey 6 `hill.say` lost "the night after the new Moon" (S4); Journey 7 `out.reveal` says "of the galaxies in the map" (S5). Those three are worth reading first. Galaxy names are written in Hebrew where Hebrew has one (גלקסיית אנדרומדה, גלקסיית המשולש, הענן המגלני הגדול והקטן); a galaxy without a Hebrew name shows its catalogue name in Latin letters. Constellations in the Journeys: קשת (Sagittarius), שׂער ברניקי (Coma Berenices), ברבור (Cygnus).

## The interface (Galaxy, galaxies, ladder, HUD, cards, labels)

| Key | Hebrew | English |
|---|---|---|
| `menu.kind.galaxy` | גלקסיה | galaxy |
| `menu.galaxy` | גלקסיה | A galaxy |
| `hud.where.galaxyAbove` | במרחק {{distance}} מהשמש, {{height}} מעל מישור שביל החלב | {{distance}} from the Sun, {{height}} above the plane of the Milky Way |
| `hud.where.galaxyBelow` | במרחק {{distance}} מהשמש, {{height}} מתחת למישור שביל החלב | {{distance}} from the Sun, {{height}} below the plane of the Milky Way |
| `hud.why.milkyWay` | שביל החלב: מודל שנבנה ממדידות שנעשו מתוכו (דסקה, מוט וארבע זרועות); איש לא ראה אותו מבחוץ | the Milky Way: a model built from measurements made inside it (a disc, a bar and four arms); nobody has seen it from outside |
| `hud.why.galaxyCatalogues` | הגלקסיות: כיוון ובהירות מסקר ההסחה לאדום של 2MASS, מרחקים מ־Cosmicflows-4 ומטבלת הקבוצה המקומית היכן שנמדדו | the galaxies: directions and brightness from the 2MASS redshift survey, distances from Cosmicflows-4 and the Local Group table where measured |
| `hud.why.sunLap` | מקום השמש במסלולה סביב מרכז הגלקסיה, בזמן עמוק: מודל | the Sun's place on its path round the centre of the Galaxy, in deep time: a model |
| `hud.why.redshiftPlaces` | גלקסיה שמרחקה לא נמדד ממוקמת לפי ההסחה לאדום שלה (קבוע האבל 70 ק"מ לשנייה למגה־פרסק), ולכן מקומה הוא מודל | where a galaxy has no measured distance, it is placed by its redshift (Hubble constant 70 km/s per megaparsec), so its place is a model |
| `hud.why.universeEdge` | קצה היקום הנצפה: עד כמה רחוק הגיע אלינו אור מאז ההתחלה, 46 מיליארד שנות אור לפי מדידות הלוויין פלאנק, ולכן זהו מודל | the edge of the observable universe: how far light has come to us since the beginning, 46 billion light-years by the Planck satellite's measurements, so it is a model |
| `ladder.rung.andromeda` | מהשמש אל גלקסיית אנדרומדה | Sun to the Andromeda Galaxy |
| `ladder.rung.web` | תשע מכל עשר גלקסיות ממופות נמצאות קרוב מזה | Nine in ten mapped galaxies are nearer than this |
| `ladder.rung.universe` | קצה היקום הנצפה | The edge of the observable universe |
| `card.galaxy.distance` | מכם | From you |
| `card.galaxy.fromSun` | מהשמש | From the Sun |
| `card.galaxy.how.localGroup` | נמדד (טבלת הקבוצה המקומית) | measured (Local Group table) |
| `card.galaxy.how.cf4` | נמדד (Cosmicflows-4) | measured (Cosmicflows-4) |
| `card.galaxy.how.redshift` | לפי ההסחה לאדום שלה, קבוע האבל 70 ק"מ לשנייה למגה־פרסק | from its redshift, Hubble constant 70 km/s per megaparsec |
| `card.galaxy.kmag` | בהירות מהבית באינפרא־אדום (גודל Ks) | Brightness from home in infrared (Ks magnitude) |
| `card.galaxy.mly` | {{n}} מיליון שנות אור | {{n}} million light-years |
| `card.galaxy.known` | איך המרחק ידוע | How the distance is known |
| `zone.notMapped` | לא ממופה כאן (מוסתר מאחורי שביל החלב) | Not mapped here (hidden behind the Milky Way) |
| `zone.edge` | קצה מה שאפשר לראות מכדור הארץ | The edge of what can be seen from the Earth |
| `zone.galacticCentre` | מרכז שביל החלב | The centre of the Milky Way |
| `zone.eyeBubble` | תשעה מכל עשרה כוכבים שאנו רואים נמצאים בתוך זה | Nine in ten of the stars we see are inside this |
| `galaxy.Andromeda` | גלקסיית אנדרומדה | Andromeda Galaxy |
| `galaxy.Triangulum` | גלקסיית המשולש | Triangulum Galaxy |
| `galaxy.LMC` | הענן המגלני הגדול | Large Magellanic Cloud |
| `galaxy.SMC` | הענן המגלני הקטן | Small Magellanic Cloud |

## Journey 6, Inside the Milky Way (`content/journeys/j6-milky-way`)

| Key | Hebrew | English |
|---|---|---|
| `title` | בתוך שביל החלב | Inside the Milky Way |
| `hill.say` | לילה קיצי חשוך על ראש הגבעה. שביל החלב חוצה את השמים. בלילה כזה אפשר לראות כמה אלפי כוכבים. כמה מן הגלקסיה הם מכסים? | A dark summer night on the hilltop. The Milky Way crosses the sky. On a night like this you can see a few thousand stars. How much of the Galaxy do they reach across? |
| `hill.across` | את כל הגלקסיה | Across the whole Galaxy |
| `hill.half` | חצי הדרך למרכזה | Halfway to its centre |
| `hill.little` | חלק קטן מן הדרך | A small part of the way |
| `hill.reveal` | חלק קטן מן הדרך. נעלה ונראה כמה קטן. | A small part of the way. Let us rise and see how small. |
| `bubble.say` | מן הכוכבים שהעין רואה, ל־8,714 יש מרחק מדוד. מחציתם בתוך 396 שנות אור מן הבית. תשעה מכל עשרה בתוך 1,069, בתוך הבועה המצוירת סביב הבית. כמעט כולם בתוך 2,434. | Of the stars the eye can see, 8,714 have a measured distance. Half of them are within 396 light-years of home. Nine in ten are within 1,069, inside the bubble drawn round home. Almost all are within 2,434. |
| `centre.say` | עכשיו נתרחק עד שמרכז הגלקסיה ייראה. הוא במרחק 26,700 שנות אור. הבועה מגיעה ל־4.0% מן הדרך. כל כוכב שראית אי פעם בעיניך נמצא בכתם הקטן הזה. | Now pull back until the centre of the Galaxy is in view. It is 26,700 light-years away. The bubble reaches 4.0% of the way. Every star you have ever seen with your own eyes is in that small patch. |
| `sun.say` | חזרה אל קרבת הבית. מרכז הגלקסיה מסומן: בקשת, 5.54° דרומית לדרך השמש. השנה רצה. עצרו את השעון כשהשמש עוברת את הסימן. | Back near home. The centre of the Galaxy is marked: in Sagittarius, 5.54° south of the Sun's road. The year is running. Stop the clock when the Sun passes the mark. |
| `sun.hint` | הביטו בשמש נעה בדרכה אל הסימן שמתחתיה, ועצרו את השעון כשהם בקו אחד. | Watch the Sun move along its road toward the mark below it, and stop the clock when they line up. |
| `sun.alt` | קחו אותי אל הרגע | Take me to the moment |
| `date.say` | פעם בשנה עוברת השמש בשמינו את מרכז הגלקסיה. בשנת 2026 זה ביום 19 בדצמבר בשעה 03:15 UT, ט׳ בטבת תשפ״ז. | Once a year the Sun passes the centre of the Galaxy in our sky. In 2026 that is on 19 December at 03:15 UT, 9 Tevet 5787. |
| `above.say` | למעלה, אל מחוץ לדיסקה, רחוק די הצורך לראות את כולה. הבית מסומן, וגם דרך השמש סביב המרכז. איש לא ראה את זה. שום חללית לא יצאה מן הדיסקה. התמונה בנויה ממדידות שנעשו מבפנים, ולכן התווית אומרת מודל. | Up out of the disc, far enough to see all of it. Home is marked, with the Sun's path round the centre. No one has seen this; no ship has left the disc. It is built from measurements made inside, so the tag says Model. |
| `lap.say` | גם לשמש יש שנה. סובבו את חוגת הזמן העמוק עד סופה, והשמש זזה רק 0.35° בדרכה. הקפה אחת נמשכת כ־200 מיליון שנה. | The Sun has a year too. Turn the deep-time dial to its end, and the Sun moves only 0.35° along its path. One lap takes about 200 million years. |
| `home.say` | במורד החוט, הביתה אל ראש הגבעה באותו לילה חשוך. השנה היא הקפת הארץ סביב השמש. לשמש הקפה משלה. ראש הגבעה רוכב על שתיהן, וסופר לפי הקרובה. | Down the Thread, home to the hilltop on the same dark night. The year is the Earth's lap round the Sun. The Sun has its own lap. The hilltop rides on both, and counts by the nearer one. |
## Journey 7, Where the galaxies hide (`content/journeys/j7-galaxies-hide`)

| Key | Hebrew | English |
|---|---|---|
| `title` | היכן מסתתרות הגלקסיות | Where the galaxies hide |
| `hill.say` | ראש הגבעה בלילה חשוך. שני קווים מצוירים על השמים: דרך השמש, ואמצע שביל החלב. הם נוטים זה לזה ב־60.19°. הם נחתכים במקום שבו עומדת השמש באמצע הקיץ ובאמצע החורף, באורך 90.02° ו־270.02°. | The hilltop on a dark night. Two lines are drawn on the sky: the Sun's road, and the middle of the Milky Way. They are tilted 60.19° to each other, and cross where the Sun stands at midsummer and midwinter, at longitudes 90.02° and 270.02°. |
| `out.say` | מחוץ לגלקסיה, ושביל החלב כבוי. גלקסיות בכל כיוון, חוץ מרצועה אחת. מדוע הרצועה ריקה? | Out past the Galaxy, with the Milky Way switched off. Galaxies in every direction, except one stripe. Why is the stripe empty? |
| `out.none` | אין שם גלקסיות | There are no galaxies there |
| `out.way` | משהו מסתיר | Something is in the way |
| `out.looked` | איש לא הסתכל שם | Nobody has looked |
| `out.reveal` | משהו מסתיר. רצועה לאורך אמצע שביל החלב היא 17.4% מן השמים, ובכל זאת רק 2,927 מן הגלקסיות שבמפה נמצאות בה: 3.3% מהן. | Something is in the way. A stripe along the Milky Way's middle is 17.4% of the sky, yet only 2,927 of the galaxies in the map lie in it: 3.3% of them. |
| `us.say` | שוב בבית, ושביל החלב דלוק. הוא שוכב בדיוק על הרצועה. משהו מסתיר, וזה אנחנו. הגלקסיה שלנו מסתירה את כל מה שמאחוריה. | Home again, with the Milky Way back on. It lies exactly on the stripe. Something is in the way, and it is us. Our own Galaxy hides whatever lies behind it. |
| `wedges.say` | נעוף אל מעבר למפה כולה ונסתובב. בעומק, החלק החסר הוא דיסקה, דקה ליד הבית ועבה יותר הרחק ממנו. מן הצד הוא נראה כשני טריזים שחודיהם בבית. החור מצביע עלינו מכל צד: זה הצל של הבית על המפה שלנו. | Fly out past the whole map and turn round. The missing part is a disc, thin at home and thicker further out. Edge-on it is two wedges with their points at home. The hole points at us: the shadow of home on our own map. |
| `pole.say` | בבית, מביטים ישר אל מחוץ לדיסקה, אל קוטב הגלקסיה, בקבוצת שׂער ברניקי, שם המבט צלול ביותר. בשדה קטן סביב הקוטב רשומות במפה 717 גלקסיות. | Home, looking straight out of the disc toward the Galaxy's pole, in Coma Berenices, where the view is clearest. In a small field round the pole the map lists 717 galaxies. |
| `plane.say` | עכשיו שדה באותו גודל על שביל החלב, בברבור. במפה רשומה בו 1. הביטו היכן ששביל החלב איננו, והיקום נפתח. | Now a field of the same size on the Milky Way, in Cygnus. The map lists 1. Look where the Milky Way is not, and the universe opens. |
| `stripe.say` | הרצועה מקרוב. התווית שלה אומרת "לא ממופה כאן". היישום מצייר רק את הגלקסיות שהקטלוגים שלו רושמים. הוא לא ימלא את אלה שאיש לא רשם. | The stripe, close up. Its label reads "Not mapped here". The app draws only the galaxies its catalogues list. It will not paint in the ones nobody has listed. |
| `home.say` | ראש הגבעה, בערב. דרך הירח מצטרפת לקווים. האופק עושה את היום. דרך השמש עושה את השנה. דרך הירח עושה את החודש. שביל החלב אינו מודד כאן דבר. הוא רק מראה היכן הבית. | The hilltop, at evening. The Moon's road joins the lines. The horizon makes the day. The Sun's road makes the year. The Moon's road makes the month. The Milky Way measures nothing here. It only shows where home is. |
