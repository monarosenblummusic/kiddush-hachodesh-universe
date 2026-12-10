# New Hebrew in Phase 4b, for the owner's review

Every user-facing string that Phase 4b adds or changes, with its English, made from the difference between this branch and `main` at `1b0a48e`. **Not yet approved.**

**31 new strings and 1 changed.** The changed one is Lesson 10's `pole.say` (Fable's Phase 4 re-audit R3: "around the year 13,600" for Vega, and 2797 BCE for Thuban). 7 of the new strings were reworded in the audit fix pass (marked "audit pass"): the light meter names this moment's earthlight (PHASE4B-AUDIT S2), "Together" says "very nearly" (S4), and the panels now say הגבעה for the hilltop and לבנה מלאה for the full Moon, as the Journeys do (R5). Terms used: שעון העצר, מד אור, לוקס, מונה הקפות, כארון, הסליל, נקודת השוויון האביבית, השנים המעוברות. Strings the adult-tone thread is rewording are not touched here.

## The interface and the panels

| Key | | Hebrew | English |
|---|---|---|---|
| `hud.why.orbitRibbon` | new | סרט הלוח סביב המסלול: תאריכים אמיתיים, הסליל הורחב כדי להראות את השנים, מודל | a calendar ribbon round the orbit: real dates, the coil widened to show the years, a model |
| `overlay.beam.distance` | new | {{km}} מיליון ק״מ מהשמש | {{km}} million km from the Sun |
| `overlay.beam.fast` | new | פי 60 מהר יותר | 60 times faster |
| `overlay.beam.home` | new, audit pass | הגבעה אחרי {{min}} דקות | The hilltop at {{min}} minutes |
| `overlay.beam.landed` | new, audit pass | הגיע: האור הזה מגיע אל הגבעה בשקיעה. | Landed: this light reaches the hilltop at sunset. |
| `overlay.beam.mark` | new | מסלול {{body}} אחרי {{min}} דקות | {{body}}'s road at {{min}} minutes |
| `overlay.beam.pace` | new | קצב: | Pace: |
| `overlay.beam.real` | new | זמן אמת | Real time |
| `overlay.beam.since` | new | דקות ושניות מאז שהאור הזה יצא מהשמש | minutes and seconds since this light left the Sun |
| `overlay.beam.title` | new | שעון העצר | The stopwatch |
| `overlay.laps.reset` | new | להתחיל מחדש | Start again |
| `overlay.laps.row` | new | {{body}}: {{n}} הקפות | {{body}}: {{n}} laps |
| `overlay.laps.since` | new | ימים מאז שהמונה התחיל: {{days}} | Days since the counter started: {{days}} |
| `overlay.laps.title` | new | מונה הקפות | Lap counter |
| `overlay.lightMeter.home` | new, audit pass | תחת לבנה מלאה בבית: {{lux}} לוקס | Under a full Moon at home: {{lux}} lux |
| `overlay.lightMeter.lux` | new | {{lux}} לוקס | {{lux}} lux |
| `overlay.lightMeter.ratio` | new, audit pass | אור הארץ ברגע זה: פי {{n}} מאור לבנה מלאה | This moment's earthlight: {{n}} times a full Moon's light |
| `overlay.lightMeter.title` | new | מד אור | Light meter |
| `overlay.orbitRibbon.added` | new | כתום: החודש הנוסף של {{n}} השנים המעוברות. | Orange: the added month of the {{n}} leap years. |
| `overlay.orbitRibbon.body` | new | מחזור אחד של הלוח הקבוע, השנים {{from}} עד {{to}}: {{years}} שנים ו־{{months}} חודשים, כל חודש רצועה במקום שבו היה כדור הארץ במהלכו. הסליל מתרחב מעט בכל שנה, כדי שההקפות יונחו זו לצד זו. | One cycle of the fixed calendar, the years {{from}} to {{to}}: {{years}} years and {{months}} months, each month a band where the Earth was through it. The coil widens a little each year so the laps lie side by side. |
| `overlay.orbitRibbon.nisan` | new | זהב: ניסן. כל א׳ בניסן של המחזור חל בין {{before}} ימים לפני נקודת השוויון האביבית ל־{{after}} ימים אחריה. | Gold: Nisan. Every 1 Nisan of the cycle falls between {{before}} days before and {{after}} days after the spring equinox. |
| `overlay.orbitRibbon.title` | new | הלוח סביב המסלול | The calendar round the orbit |
| `overlay.twoPictures.back` | new | יום אחורה | A day back |
| `overlay.twoPictures.earth` | new | כדור הארץ, במבט מהלבנה | The Earth, seen from the Moon |
| `overlay.twoPictures.earthLit` | new | כדור הארץ מהלבנה: {{pct}}% מואר | The Earth from the Moon: {{pct}}% lit |
| `overlay.twoPictures.moon` | new, audit pass | הלבנה, במבט מהגבעה | The Moon, seen from the hilltop |
| `overlay.twoPictures.moonLit` | new, audit pass | הלבנה מהגבעה: {{pct}}% מוארת | The Moon from the hilltop: {{pct}}% lit |
| `overlay.twoPictures.on` | new | יום קדימה | A day on |
| `overlay.twoPictures.sum` | new, audit pass | יחד: כמעט בדיוק {{pct}}% | Together: very nearly {{pct}}% |
| `overlay.twoPictures.title` | new | שתי תמונות | Two pictures |

## Lesson 10 and Journey 3

| Key | | Hebrew | English |
|---|---|---|---|
| Lesson 10 `pole.say` | changed | מודל: קוטב השמים משרטט מעגל איטי בין הכוכבים. כוכב הצפון הכי קרוב אליו בשנת 2102, ב־0.46°. בשנת 2797 לפני הספירה עמד תובן ב־0.10°. בסביבות שנת 13,600 וגה מתקרב ככל שהוא יכול. הסיבוב האיטי הזה הוא הסיבה שהתקופות זזות מול הכוכבים. | A model: the sky's pole draws a slow circle among the stars. Polaris is nearest it in 2102, at 0.46°. In 2797 BCE Thuban stood at 0.10°. Around the year 13,600 Vega comes closest. This slow turn is why the tekufot slide against the stars. |
| Journey 3 `neptune.pluto` | new | ומשם לפלוטו. השמש ברוחב ‎0.81′‎. כארון תלוי במקום אחד ברקיע: פלוטו מסתובב פעם אחת ב־6.387 ימים, וכארון מקיף אותו פעם אחת באותם 6.387 ימים. כאן החודש והיום אחד הם. | Then on to Pluto. The Sun is 0.81′ wide. Charon hangs still in the sky: Pluto turns once in 6.387 days, and Charon goes round once in the same 6.387 days. Here the month and the day are one. |
