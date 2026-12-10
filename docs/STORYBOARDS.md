# STORYBOARDS — Prologue, ten lessons and the Sandbox

Version 1.0 · 7 December 2026 · Written in Phase 0. The lesson scripts in `content/lessons/` are built from this file. The schema is in `docs/ARCHITECTURE.md` section 7.6.

Version 1.1 · 8 December 2026 · Section 7 was added for the universe upgrade (`docs/UNIVERSE-PLAN.md`). Sections 1 to 6 are unchanged. The Journeys, the tap menu, the HUD and "a calendar anywhere" are in `docs/JOURNEYS.md`.

Every number here was computed with the reference implementation (`docs/reference/rambam_ref.py`) or an ephemeris on 7 December 2026, unless it is a quotation of the Rambam. Each one becomes a `check` in its lesson, so CI will catch it if an engine ever disagrees.

**Status: draft.** The teaching text of Lessons 2–8 needs review by someone fluent in Hilchot Kiddush HaChodesh. Section 5 lists the specific points.

## 1. Creative direction

### 1.1 The one idea

Every scale of the universe answers the same question: how do the Sun and the Moon set the months and years of the Torah? The learner never leaves that question. Galaxies are scenery on the way back to a hilltop near Jerusalem.

### 1.2 Five devices used everywhere

1. **The Thread.** A thin gold line from the witness's eye to the Moon. It appears in the Prologue and stays on screen at every scale. However far the camera pulls back, the Thread shows where "home" is.
2. **The Pull-back.** One unbroken camera move from the horizon out to whatever the lesson needs, and back along the Thread. No cuts, no loading screens.
3. **See, do, name.** A lesson shows the thing in the sky first, lets the learner do it by hand second, and only then gives it its Hebrew name and its source. Terms arrive as labels for something already understood.
4. **The chalakim clock.** A clock face whose hour has 1,080 parts. Every molad, tekufah and dechiyah is read on it. Learners should finish able to read "2-5-204" at a glance.
5. **Honesty tags.** Every scene carries one small tag: *Real data*, *The Rambam's calculation*, *Model*, or *Illustration*. Where the Rambam and the modern sky differ, both are drawn and the gap is labelled.

### 1.3 Shape of a lesson

- 5 to 8 minutes, 6 to 9 beats.
- One surprise (the "aha") that the learner discovers by acting, not by reading.
- Narration of at most 45 words per beat. Hebrew terms in Hebrew letters.
- A source on every beat that states a rule.
- The last beat hands a question to the next lesson.
- Every drag has a tap alternative.

## 2. Prologue — The Witness (העד)

About 90 seconds. It plays once on first visit and is skippable.

**The evening:** 25 April 2028, the night after 29 Nisan 5788. *Real data.*

| Beat | Camera and time | The learner | Narration, in outline |
|---|---|---|---|
| 1 | A hilltop in the Judean hills, facing west. The Sun has just set. No interface. | Looks around by dragging. | "It is the 29th of Nisan. If the new Moon is seen tonight, tomorrow is Rosh Chodesh. Can you find it?" |
| 2 | The crescent is 9° above the horizon, 10° from where the Sun went down, 20½ hours old. It sets 52 minutes after the Sun. | Finds it and taps it. After 20 seconds a faint pulse helps. | "You saw it. Remember exactly where. Beit Din will ask." |
| 3 | The Thread appears from eye to Moon. The camera rises along it. The horizon curves. Earth falls away. | Watches. | Silence. |
| 4 | Earth–Moon view, true scale. The Moon is a ball lit from one side, sitting just past the line from Earth to Sun. | Can drag to look around. | "The sliver you saw is this: the Moon, one day past the Sun." |
| 5 | Twelve seconds of pull-back: the Solar System, the nearby stars, the Milky Way, the web of galaxies. The Thread shrinks to a point of gold. | Watches. | "Everything out here keeps time. The months of the Torah follow this one small Moon." |
| 6 | Back down the Thread to the hilltop. The menu fades in: Learn, Explore, Calculator, Mah Im. | Chooses. | |

**Checks:** longitude from the Sun 10.0° (measured along the Sun's road, not the angle on the sky), altitude at sunset 9.2°, lag 52 minutes, age 20.5 hours (ephemeris). The Rambam's verdict for that evening: first longitude 10°36′, arc of vision 13°19′, will be seen.

## 3. The lessons

### Lesson 1 — The month is the Moon (החודש הוא הלבנה)

**Aha:** A month is not one trip of the Moon around the Earth. It is one trip plus a two-day chase, because the Earth has moved and the Sun's direction has moved with it.

| Beat | Camera and time | The learner | Narration, in outline |
|---|---|---|---|
| 1 | Hilltop. Fourteen evenings, each at 20 minutes after sunset. | Scrubs through the evenings. | The Moon steps about 13° east each night and grows fatter. |
| 2 | Pull-back to Earth–Moon, true scale. An inset shows the view from Jerusalem. | Drags the Moon around the Earth. | Half the Moon is always lit. We see more or less of the lit half. |
| 3 | New Moon. Two flags are planted: a star flag (toward a distant star) and a Sun flag (toward the Sun). | Taps to plant them. | Two ways to mark "the Moon came back". |
| 4 | Time runs. | Stops the clock when the Moon reaches the star flag: 27.3 days. | Look at the inset. It is not new Moon yet. |
| 5 | Pull-back to the Solar System. Earth has moved about 27° along its orbit, and the Sun flag moved with it. | Presses play again. | The Moon needs 2.2 more days to catch the Sun's line: 29.5 days. |
| 6 | Back to Earth–Moon. A counter shows the Rambam's daily motions. | Divides: 360 ÷ (13°10′35″ − 59′8″). | The Moon gains about 12°11′ on the Sun each day, so a full lap takes about 29½ days. |
| 7 | The chalakim clock appears for the first time. | Reads it. | From one meeting of Moon and Sun to the next: 29 days, 12 hours, 793 chalakim. |

**Sources:** Rambam 6:1, 6:3 (the month); 12:1 and 14:1 (daily motions). **Hands on:** "29½ and a bit. That bit builds the whole calendar."

**Checks:** sidereal month 27.32 days and synodic month 29.53 days (ephemeris, averaged over a year); `MONTH = 765433` chalakim.

### Lesson 2 — The molad (המולד)

**Aha:** The molad is a metronome. The real Moon speeds up and slows down, so the true meeting with the Sun can come many hours before or after it.

| Beat | Camera and time | The learner | Narration, in outline |
|---|---|---|---|
| 1 | The chalakim clock, large. | Spins the hand. | An hour has 1,080 chalakim. One chelek is 3⅓ seconds. The number divides evenly by 2, 3, 4, 5, 6, 8, 9 and 10. |
| 2 | Molad of Tishrei 5787: Shabbat, 2 hours, 1,063 chalakim (7-2-1063). | Adds 1-12-793 with three dials to get Cheshvan. | The answer is 1-15-776: Sunday, 15 hours, 776 chalakim. One addition gives every molad that will ever be. |
| 3 | A ribbon of months runs backward: 71,563 months to the starting point. | Scrubs. | The count begins at BaHaRaD: day 2, 5 hours, 204 chalakim. |
| 4 | Earth–Moon view. A silver marker shows the molad's Moon, moving evenly. A gold marker shows the real Moon. | Plays twelve months. | They drift apart and come back. A chart of the gaps builds beside them. |
| 5 | The Moon's orbit, its oval shape exaggerated and coloured by speed. *Illustration.* | Drags the Moon and feels it speed up near the Earth. | The Moon runs fast when near and slow when far. The Sun's pace changes too. |
| 6 | The chart, complete. | Reads the extremes. | In the ten years 5780–5789 the true new Moon fell between 15½ hours before the molad and 12 hours after it. |
| 7 | Split screen: chapters 6–10 on one side, 11–17 on the other. | Taps each. | The fixed calendar counts with the average (emtza'i). To predict sighting, the Rambam computes the true place (amiti). |

**Sources:** Rambam 6:2 (the hour), 6:3, 6:7–8, 6:13–15; 7:7 (mean and true). **Hands on:** "The molad tells you when Moon and Sun meet on average. It does not tell you when anyone will see the Moon."

**Checks:** `molad(5787, 0)` = 7-2-1063; `molad(5787, 1)` = 1-15-776; `monthsBefore(5787)` = 71563; spread of true new Moon minus molad over 5780–5789: −15.5 h to +12.1 h, in Jerusalem mean time.

### Lesson 3 — Seeing the crescent (ראיית הלבנה)

**Aha:** The Moon's age does not decide whether it is seen. What decides is how steeply the Moon's road stands above the horizon. That is why the Rambam's rules depend on the mazal.

| Beat | Camera and time | The learner | Narration, in outline |
|---|---|---|---|
| 1 | Two hilltop evenings side by side. Left: 25 April 2028, Moon 20½ hours old, 10.0° from the Sun. Right: 30 October 2027, Moon 25 hours old, 13.3° from the Sun. | Predicts which one will be seen. | Most people choose the older, wider Moon on the right. |
| 2 | Sunset on both. Left Moon is 9.2° high. Right Moon is 2.8° high and sets 19 minutes after the Sun. | Watches both set. | The younger Moon is seen. The older one is lost in the glow. |
| 3 | The ecliptic is drawn on both skies. Steep in spring. Lying along the horizon in autumn. | Drags a season slider with the Moon held 12° from the Sun. | In spring the Moon stands 9° to 11° high at sunset. In autumn, 2° to 8°. Same distance from the Sun, very different height. |
| 4 | The Moon's own path, tilted 5° to the ecliptic. | Toggles the Moon 5° north, then 5° south. | North of the ecliptic helps. South hurts. This is the rochav. |
| 5 | The Rambam's own example: the evening before 2 Iyar 4938 (20 April 1178, Julian). Nine stations light up on the sky, one at a time. *The Rambam's calculation.* | Taps through them. | See the station list below. |
| 6 | The quick rules: Moon in Capricorn through Gemini, the window is 9° to 15°. In Cancer through Sagittarius, 10° to 24°. | Matches each window to the steep or shallow sky from beat 3. | The same idea, written as a rule. |
| 7 | Panel: the Rambam's Sun and Moon beside the modern ones for tonight. | Compares. | His Sun stands about half a degree ahead of the modern position. His Moon is usually within a degree. He says himself that he simplified where it does not change the answer. |
| 8 | The Calculator opens on tonight's date. | Tries any evening. | |

**The nine stations of beat 5** (values from SPEC-RAMBAM, vector B1):

1. Mean Sun 35°38′33″ → true Sun 37°09′ (7°09′ of Taurus).
2. Mean Moon at the time of sighting 53°36′39″; double elongation 35°56′; course corrected to 108°.
3. True Moon 48°36′ (18°36′ of Taurus).
4. The head (rosh) at 177°30′; latitude 3°53′ south.
5. First longitude (orech rishon) 11°27′: the arc along the ecliptic from Sun to Moon.
6. Parallax (shinui hamar'eh): the observer stands on the Earth's surface, not at its centre, so the Moon appears lower. Second longitude 10°27′, second latitude 4°03′.
7. The Moon's circuit (ma'gal hayareach) 1°01′ → third longitude 11°28′. The mazal's share, one fifth in Taurus, 2°18′ → fourth longitude 13°46′.
8. The share of the land's latitude (menat govah hamedinah), two thirds of the first latitude, 2°35′ → arc of vision (keshet hare'iyah) 11°11′.
9. The limits (kitzei hare'iyah): arc between 11° and 12°, first longitude at least 11° → it will certainly be seen.

**Sources:** Rambam chapters 12–17; chapter 11 on approximation. **Hands on:** "The calculation told Beit Din what to expect. But the month was not sanctified by arithmetic. It was sanctified by people who saw."

**Checks:** both evenings' ephemeris values; the Rambam's verdicts (25 April 2028 visible, arc 13°19′; 30 October 2027 not visible, arc 6°22′); every value of vector B1; the bridge bounds of ARCHITECTURE section 8.

### Lesson 4 — Beit Din and the witnesses (בית דין והעדים)

**Aha:** The calendar was made by people: witnesses who walked to Jerusalem, judges who questioned them, and a court that declared "Mekudash!" The calculation was the court's way of testing the testimony. And distance from Jerusalem is why the diaspora keeps two days.

| Beat | Camera and time | The learner | Narration, in outline |
|---|---|---|---|
| 1 | Map of Eretz Yisrael at dusk on the 29th. Pairs of witnesses on hilltops. | Sends a pair on the road to Jerusalem. | They travel even on Shabbat. A large courtyard, Beit Ya'azek, receives them with meals so that people will want to come. |
| 2 | Inside the court. The learner is the judge. Tonight's calculated sky is on a panel. | Hears three pairs. Each describes the Moon with a small sketch. | The questions of the Mishnah: before the Sun or after it? To its north or south? How high? Which way was it leaning? How wide? |
| 3 | Pair A's sketch matches the panel. Pair B drew the horns pointing toward the Sun. Pair C saw it on an evening when the Moon was 6° from the Sun. | Accepts or rejects each, using the panel. | The bright edge always faces the Sun, so B is impossible. On C's evening the calculation says no one could have seen it. Rabban Gamliel kept pictures of the Moon's shapes on his wall for this. |
| 4 | The court. | Taps to declare. | The head of the court says "Mekudash", and all the people answer "Mekudash, mekudash". |
| 5 | Night map. Har HaMishchah, Sartava, Grofina, Chavran, Beit Baltin. *Illustration: site locations are approximate.* | Lights the first torch. The chain runs east. | Torch answered torch until the whole diaspora looked like a field of fire. |
| 6 | The same map. False fires appear. Then riders leave Jerusalem. A circle grows by a day's travel each day. | Scrubs days 1 to 15. | After the signal was sabotaged, messengers went out. Wherever they could not arrive before the festival, people kept two days out of doubt. |
| 7 | The courtroom empties and fades. | | When the court could no longer sit, the calculation the sages had always held became the calendar. |

**Sources:** Mishnah Rosh Hashanah 1:3–4 (messengers, Shabbat), 2:2–4 (beacons), 2:5 (Beit Ya'azek), 2:6 (the questions), 2:7 (Mekudash), 2:8 (Rabban Gamliel's pictures); Rambam chapters 2–3 and 5:1–3. **Hands on:** "If no one is there to see and declare, how is the day of Rosh Chodesh known? By counting."

**Checks:** Pair C's evening is a real one with first longitude at or below 9° (the engine picks it); the bright limb's direction for Pair B comes from `ephemeris.crescent`.

### Lesson 5 — The year of the Sun (שנת החמה)

**Aha:** The seasons come from the Earth's tilt, not from its distance to the Sun. The four tekufot are four places on the Earth's orbit.

| Beat | Camera and time | The learner | Narration, in outline |
|---|---|---|---|
| 1 | Jerusalem at noon, every day for a year. A stick and its shadow. | Scrubs the year. | The noon Sun climbs from 35° in Tevet to 82° in Tammuz. Daylight runs from about 10 hours to about 14. |
| 2 | Pull-back to the Solar System. The Earth's axis keeps pointing the same way all year. | Follows the Earth around. | Four marks on the orbit: tekufat Nisan, Tammuz, Tishrei, Tevet. The Sun enters Aries, Cancer, Libra, Capricorn. |
| 3 | A distance read-out beside the Earth. | Finds the closest point. | The Earth is nearest the Sun in early January, in the middle of the Jerusalem winter. Distance is not the cause. |
| 4 | *Model.* A tilt slider. | Sets the tilt to 0°, then 45°, then back to 23.4°. | At 0° there are no seasons: day equals night all year and the shadow never changes. |
| 5 | Three rulers laid along one orbit. | Compares them. | Shmuel: 365 days and 6 hours. Rav Ada: 365 days, 5 hours, 997 chalakim, 48 regaim. The sky today: 365 days, 5 hours, 48¾ minutes. |
| 6 | The chalakim clock. The Rambam's example for the year 4930. | Steps through the four tekufot, adding 91 days 7½ hours each time. | Nisan at midnight entering Thursday; Tammuz on Thursday, 1½ hours into the day; Tishrei on Thursday, 9 hours into the day; Tevet on the eve of Friday at 4½ hours. |

**Sources:** Rambam 9:1–8, chapter 10. **Hands on:** "The Torah says to keep Pesach in the month of spring. So the months of the Moon must stay tied to this year of the Sun. On their own, they do not stay."

**Checks:** noon altitudes 34.8° and 81.7°; day lengths 10.1 h and 14.2 h; perihelion 3 January 2027; vectors S2–S6; Shmuel's year exceeds the modern one by 11¼ minutes, Rav Ada's by 6⅔ minutes.

### Lesson 6 — The year of the Moon (שנת הלבנה)

**Aha:** Twelve months fall about 11 days short of the Sun's year. Left alone, Pesach would wander through all four seasons and come back after about 33 years.

| Beat | Camera and time | The learner | Narration, in outline |
|---|---|---|---|
| 1 | Solar System. Twelve new Moons are counted off along the Earth's orbit. | Counts them. | After twelve months the Earth is not back where it began. It is short by almost 11 days. |
| 2 | A calendar ribbon: a band of seasons with the months sliding along it. | Presses "next year" again and again. | 15 Nisan slides from spring into winter, then autumn, then summer. |
| 3 | The ribbon speeds up. | Counts the years until it returns. | About 33 years for a full circuit. A calendar that follows the Moon alone works this way. |
| 4 | The verse appears over the spring part of the band. | | "Guard the month of spring" (Devarim 16:1). The Rambam: a month is added so that Pesach falls in spring. |
| 5 | The ribbon resets. One new button: "add a thirteenth month". | Tries to keep 15 Nisan in spring for 19 years with as few presses as possible. | Most learners find that seven presses do it. |

**Sources:** Rambam 1:1–2, 4:1, 6:4. **Hands on:** "Seven times in nineteen years. Is there a rule for which years?"

**Checks:** 12 × `MONTH` = 354 d 8 h 876 p; Shmuel's year minus that = 10 d 21 h 204 p; modern year ÷ shortfall = 33.6 years.

### Lesson 7 — The secret of the leap year (סוד העיבור)

**Aha:** Nineteen years of the Sun equal 235 months of the Moon almost exactly. A jar that fills by 7/19 of a month each year tells you which seven years get the extra month.

| Beat | Camera and time | The learner | Narration, in outline |
|---|---|---|---|
| 1 | A glass jar marked in nineteenths of a month. It starts holding one nineteenth. | Presses "year". Each year pours in seven nineteenths. | When the jar is full, pour out one month: that year has an Adar Sheni. |
| 2 | Nineteen years played through. | Notes the full years. | Years 3, 6, 8, 11, 14, 17 and 19: גו״ח אדז״ט. Then the jar is exactly where it began. |
| 3 | Tally: 12 years of 12 months, 7 years of 13. | Adds them. | 235 months. |
| 4 | Three rulers again. | Reads the leftovers after one cycle. | By Rav Ada's year: nothing left over. By Shmuel's: 1 hour 485 chalakim. Against the sky: about 2 hours. |
| 5 | *Model.* The calendar designer: a dial of cycle lengths. | Tries cycles of 2, 3, 8, 11 and 19 years and sees the error of each. | Nineteen is the first cycle that is good to a couple of hours. The next better one is 334 years long. |
| 6 | A field of barley, a fruit tree, a marker on the orbit. | Taps each. | When the court sat, it added the month by three signs: the ripening grain, the fruit of the trees, and the tekufah. |
| 7 | Three ribbons over 100 years: Moon only, Sun only, and the Hebrew calendar. | Scrubs. | The Hebrew ribbon swings by a few weeks and always comes back. |

**Sources:** Rambam 6:10–11, 9:2, chapter 10, 4:1–3; Sanhedrin 11b. **Hands on:** "We know which years have thirteen months. On which day does a year begin?"

**Checks:** jar rule with a 1/19 start reproduces `isLeap` for years 1–19 (with an empty start it gives 9 in place of 8); identities I6 and I7 of the spec; 235 modern months minus 19 modern years = 2.1 hours; continued-fraction cycles 2, 3, 8, 11, 19, 334.

### Lesson 8 — The fixed calendar (הלוח הקבוע)

**Aha:** Four small rules decide the day of Rosh Hashanah, and everything else follows. There are only fourteen possible shapes of year.

| Beat | Camera and time | The learner | Narration, in outline |
|---|---|---|---|
| 1 | The Rosh Hashanah machine: a molad enters, passes four gates, and a day comes out. Year 5787. | Feeds in 7-2-1063. | Shabbat is allowed, and the molad is before noon. No gate closes. Rosh Hashanah is Shabbat, 12 September 2026. |
| 2 | Four more years, one per gate. | Runs each. | 5788, molad on Friday: lo ADU, moved to Shabbat. 5786, Monday at 18 hours: molad zaken, moved to Tuesday. 5789, Tuesday at 9 hours 368 in a plain year: GaTRaD, moved to Thursday. 5766, Monday at 16 hours 876 after a leap year: BeTUTaKPaT, moved to Tuesday. |
| 3 | The machine with a gate removed. | Removes each gate in turn and runs a thousand years. | Without lo ADU, Yom Kippur lands on Friday or Sunday and Hoshana Rabbah on Shabbat. Without GaTRaD, years of 356 days appear. Without BeTUTaKPaT, years of 382 days. |
| 4 | Two years side by side. | Counts the days between two Rosh Hashanahs. | 353, 354 or 355 days, or 383, 384 or 385 with the extra month. Cheshvan and Kislev stretch or shrink to fit: chaser, kesidran, shalem. |
| 5 | A wall of fourteen small calendars. | Enters a birth year. One lights up. | Every year that ever was or will be is one of these fourteen. |
| 6 | The machine, empty. | Computes a year of their own choice with the dials. The engine checks the answer. | |

**Sources:** Rambam 7:1–8, 8:5–10; Rosh Hashanah 20a and Sukkah 43b on the reasons for lo ADU. **Hands on:** "This calendar runs on averages. How well does it follow the sky over thousands of years? First, one cycle that runs on Shmuel's year."

**Checks:** vectors A9, A11, A12, A13, A14; BeTUTaKPaT years 5766 and then 6013; removing GaTRaD gives 34 years of 356 days per thousand, removing BeTUTaKPaT gives 6 years of 382 days per thousand; exactly 14 keviyot occur in years 1–6000.

### Lesson 9 — Birkat HaChamah (ברכת החמה)

**Aha:** Shmuel's year is 52 weeks and 1¼ days. So the tekufah slips 1¼ days through the week every year, and takes 28 years to return to the moment it began: the start of the night of Wednesday.

| Beat | Camera and time | The learner | Narration, in outline |
|---|---|---|---|
| 1 | The fourth day of Creation, told in one line. | | The lights were set in the sky on the fourth day. By tradition, tekufat Nisan stood at the very start of that night. |
| 2 | A wheel of the week: seven days, each with four quarter marks. A pointer shows tekufat Nisan. | Presses "next year": the pointer moves 1 day and 6 hours. | After 4 years the hour is right but the day is wrong. After 28 years, 35 days have passed: five whole weeks. The tekufah is back where it began. |
| 3 | The Gemara's line. | | One who sees the Sun at its turning point says a blessing. Abaye: every 28 years, when tekufat Nisan falls on the evening that begins Wednesday. |
| 4 | Timeline: 8 April 1981, 8 April 2009 (erev Pesach 5769), 8 April 2037. Then sunrise over Jerusalem on that Wednesday in 2037. | Jumps between them. | The blessing is said that morning. |
| 5 | The orbit, with two marks: Shmuel's tekufah and the real equinox. | Measures the gap. | In 2037 the real equinox is on 20 March. Shmuel's count runs about 18 days after it, and the gap grows by a day every 128 years. The blessing follows Shmuel's count. |
| 6 | The same wheel, turned to autumn. | | The same count sets the day for asking for rain outside Israel: the 60th day from tekufat Tishrei, the evening of 4 December, or 5 December before a civil leap year. From 2100 it moves a day later. |

**Sources:** Berachot 59b; Rambam 9:3–5; Taanit 10a. **Hands on:** "Shmuel's year runs slow against the sky. What about the calendar itself?"

**Checks:** `(y − 1) mod 28 = 0` for 5741, 5769, 5797; vectors S7, S8, T1–T3; equinox 20 March 2037; gap 18.4 days.

### Lesson 10 — The long view (מבט לדורות)

**Aha:** Every calendar is an average laid over a sky that does not use round numbers. Ours holds very well and drifts slowly: about one day in 216 years.

| Beat | Camera and time | The learner | Narration, in outline |
|---|---|---|---|
| 1 | Four rulers against the sky's year. | Reads the gaps. | Shmuel's year is 11¼ minutes long. Rav Ada's is 6⅔ minutes long. The civil year is about half a minute long. |
| 2 | A chart of the civil date of the first day of Pesach, one dot per year. | Drags time forward 3,000 years. | Today Pesach begins between 26 March and 25 April. In a thousand years, 31 March to 30 April. In three thousand, 9 April to 8 May. |
| 3 | The silver and gold Moons of Lesson 2. | Compares the Rambam's time with ours. | The molad's month is a fraction of a second longer than the sky's. In the Rambam's day the true new Moon came about ¾ of an hour before the molad on average. Today it is about 2 hours. |
| 4 | The Rambam's closing words to these chapters, paraphrased. | | When a thing is proven by clear evidence, we rely on the proof, whoever first wrote it down. |
| 5 | One plain statement, no animation. | | The fixed calendar is the calendar in force. This app shows how it sits against the sky. It decides nothing. |
| 6 | The Pull-back one last time, from the hilltop to the web of galaxies, the calendar ribbon wound around the Earth's orbit. Then back down the Thread. | | "A small Moon, a tilted Earth, and people who looked up." |

**Sources:** Rambam 5:2–3, 17:24, chapters 9–10. **Hands on:** the Sandbox.

**Checks:** Pesach date ranges for 5761–5860, 6761–6860 and 8761–8860; mean of true new Moon minus molad: −0.7 h for 4938–4947 and −2.1 h for 5780–5789; Rav Ada's year against 365.2422 days gives one day in 216 years.

## 4. Sandbox — Mah Im (מה אם)

Six presets ship in Phase 6. Each opens with one sentence and one thing to try. All are tagged *Model*.

| # | What if | What the learner sees | What it teaches |
|---|---|---|---|
| 1 | The Earth had no tilt | No seasons. Day equals night all year. | "The month of spring" would have no meaning. The year exists because of the tilt. |
| 2 | The Moon were twice as far | A month of about 98 days. Fewer than four months in a year. | The length of the month is set by the Moon's distance. |
| 3 | A year were exactly 360 days and a month exactly 30 | Twelve months fit perfectly, for ever. | No leap years, no dechiyot. The whole calendar exists because the real numbers do not fit. |
| 4 | The Moon's orbit were not tilted | An eclipse of the Sun at every new Moon and of the Moon at every full Moon. | Why eclipses are rare, and what the "head" and "tail" of chapter 16 are. |
| 5 | No month were ever added | Pesach circles the seasons in about 33 years. | Lesson 6, with the controls unlocked. |
| 6 | Design your own | Sliders for year and month. The lab finds the best leap cycles and plays the calendar forward. | Why 19 is special for our sky and would not be for another. |

**Stretch, if N-body ships:** drag any planet, change the Sun's mass, add a second moon. Tagged *Model* and kept apart from everything above.

**Checks:** preset 2: 27.32 × 2^1.5 = 77.3 days around the Earth, 98.0 days from new Moon to new Moon.

## 5. Points for the reviewer

1. **Lesson 2, beat 6, and Lesson 10, beat 3.** The spread between molad and true new Moon assumes the molad is in Jerusalem mean time. Confirm or correct the convention.
2. **Lesson 3, beat 7.** Wording about the Rambam's approximations.
3. **Lesson 4.** Pair C's rejection: confirm the court's use of the calculation as described in Rambam chapter 2. The beacon sites are placed approximately; their identifications are debated.
4. **Lesson 4, beat 7.** How to phrase the move to the fixed calendar, and whether to name Hillel II.
5. **Lesson 8, beat 3.** The reasons given for each dechiyah.
6. **Lesson 9.** The tal u'matar rule and its dates.
7. **Lesson 10, beats 4 and 5.** Tone. This is the most sensitive screen in the app.
8. **Throughout:** spelling of Hebrew terms, and whether English should transliterate in the Ashkenazi or Sephardi manner.

## 6. What changed from PLAN.md

- A Prologue was added. It carries the opening idea so Lesson 1 can start teaching at once.
- The lesson list and order are unchanged.
- "Two models, one sky" became beat 7 of Lesson 3 and a switch in Explore, instead of an animated geocentric machine (see ARCHITECTURE section 1).
- The six Sandbox presets are now defined.

## 7. Additions for the universe upgrade

Version 1.1. Nothing above is rewritten. This section adds to it. The numbers here were computed on 8 December 2026 by `docs/reference/journeys_numbers.py` and are in `docs/reference/journeys-numbers.json`; an id in square brackets names the entry. Ids such as `PRE-11` name a vector of `docs/reference/sky-vectors.json`. Each one becomes a `check`.

### 7.1 What changes and what does not

- The Prologue, the ten lessons, their order and their beats stay as written.
- Seven **Journeys** are added beside the lessons. They are storyboarded in `docs/JOURNEYS.md` section 6, in the same beat tables.
- Some lessons gain one **bridge beat**: an extra beat that steps outside the lesson's usual view and comes straight back. Section 7.3 lists them.
- A bridge beat is shown only when the phase that builds what it needs has shipped. Until then the lesson plays as written above. No lesson waits for a universe phase.
- A bridge beat can be skipped with one tap, like every flight.

### 7.2 The devices of section 1.2, widened

| Device | In the lessons (unchanged) | Added by the upgrade |
|---|---|---|
| **The Thread** | A gold line from the witness's eye to the Moon | Outside a lesson the same line runs from the witness's eye to **you**, wherever you are, with its length and light-time. Tap it to go home. It is one device: it ties the hilltop to what you are attending to. (JOURNEYS 3.3) |
| **The Pull-back** | One unbroken camera move, driven by the lesson | The learner can drive it: hold the scale ladder to climb, let go to stop. (JOURNEYS 3.4) |
| **See, do, name** | Unchanged | Unchanged |
| **The chalakim clock** | Unchanged | Unchanged. It is not used on other worlds. |
| **Honesty tags** | One tag per scene, set by the lesson | The tag is now **computed** from what is on screen, and the weakest thing wins. A lesson no longer sets it; a lesson **asserts** the tag it expects, and the build fails if the engine disagrees. (ARCHITECTURE 6.6) |

Two devices are new.

6. **Guess first.** Before a reveal, the learner taps one of two or three answers. Lesson 3, beat 1, already does this ("Predicts which one will be seen"). The Journeys do it once each.
7. **Stand here.** Any place the camera visits, the learner may stand on and look up from. In a lesson this is offered only inside a bridge beat.

### 7.3 Bridge beats

Same columns as the lesson tables. The beat number says where it sits: "3a" comes after beat 3.

**Lesson 1 — The month is the Moon**

| Beat | Camera and time | The learner | Narration, in outline |
|---|---|---|---|
| 3a (U2) | The new Moon of beat 3. "Look from here" on the Moon: stand on it, facing the Earth. The example instant is the molad of Tishrei 5787. | **Guess first:** what will the Earth look like? Then drags the day and watches both discs. | Half the Earth is always lit too. When the Moon is new for us, the Earth is full for the Moon. The two always add up to a whole. |

**Checks:** the Earth 99.47% lit and the Moon 0.53% lit at that instant; together 100.0% `[J2-earth-lit]` `[J2-moon-lit]` `[J2-sum]`. **Leads to:** the Journey "The molad seen from the Moon".

**Lesson 2 — The molad**

| Beat | Camera and time | The learner | Narration, in outline |
|---|---|---|---|
| 6a (U2) | The same silver and gold markers, seen from the Moon, for Tishrei 5787. Gold: the true new Moon, 11 September 2026, 03:27 UT. Silver: the molad, 18:38 UT. | Steps from gold to silver. | From here the true new Moon is when the Earth is at its fullest. This month it came 15.18 hours before the molad. |

**Checks:** `[J2-true-new]` `[J2-molad-civil]` `[J2-molad-minus-new]`; the Earth 99.98% lit at the true new Moon `[J2-new-earth-lit]`. The 15.18 hours lie inside the spread that beat 6 states for 5780–5789.

**Lesson 3 — Seeing the crescent**

| Beat | Camera and time | The learner | Narration, in outline |
|---|---|---|---|
| 7a (U2) | "Same motion, other eyes". Hilltop, from 12 September 2026. Mars leaves a trail across the mazalot for 400 days. Then **Swap eyes**: the same days, seen from the Sun. | Plays the trail. Presses "Swap eyes". | From here Mars stops on 10 January 2027, runs backward 19.5° for 81 days, and goes on. From the Sun it never runs backward. The loop is ours: we overtake Mars on 19 February. |

**Checks:** `[F6-mars-loop]` `[F6-mars-loop-size]` `[F6-mars-opposition]` `[F6-mars-helio]`. This is the Explore switch that section 6 calls "Two models, one sky", shown once inside the lesson.

**Lesson 5 — The year of the Sun**

| Beat | Camera and time | The learner | Narration, in outline |
|---|---|---|---|
| 4a (U2) | After the tilt slider. Stand on Mars; a year runs. The tilt read-out shows 25.19° beside the Earth's 23.44°. | Runs a Mars year with the stick and its shadow. | The real sky has run this experiment. Mars is tilted almost as we are, so it has seasons as we have. Its year is 1.88 of ours, so each season is nearly twice as long. |

**Checks:** `[J3-tilt-earth-mars]` `[J3-year-Mars]`. **Leads to:** the Journey "Grand tour of the planets".

**Lesson 7 — The secret of the leap year**

| Beat | Camera and time | The learner | Narration, in outline |
|---|---|---|---|
| 5a (U2) | *Model.* The calendar designer of beat 5, with a new button: **Try another world**. It loads the year and the month of Mars with Deimos, Saturn with Titan, and the Moon as a world. | Loads each and slides the cycle length. | Mars with Deimos: 3,259 months in 6 Mars years. Saturn with Titan: 673 months in one Saturn year, almost exactly. Nineteen is not a law of nature. It is the answer for this Sun and this Moon. |
| 5b (U2) | The designer, loaded for a watcher standing on the Moon and counting its days. | Slides to 19. | On the Moon a day lasts one of our months. A year holds 12.3683 of them. So the Moon's own calendar has our problem and our answer: 235 days in 19 years. |

**Checks:** `[CA-Mars-Deimos-cycles]` `[CA-Saturn-Titan-cycles]` `[CA-Moon]` `[CA-Earth-Moon-cycles]`; the designer's answer for the Earth equals vector `CYC-02`. **Leads to:** "A calendar anywhere", JOURNEYS section 5.

**Lesson 9 — Birkat HaChamah**

| Beat | Camera and time | The learner | Narration, in outline |
|---|---|---|---|
| 5a (U2) | *Model.* The calendar designer, set to count days in years. | Steps through the best cycles. | The second step is 1,461 days in 4 years: Shmuel's year. A later step is 46,751 days in 128 years: Shmuel's count with one day taken out. That is the day in 128 years of beat 5. |

**Checks:** `[CA-Earth-days-cycles]`: 1,461 in 4 leaves −0.0312 of a day; 46,751 in 128 leaves +0.0016. Note that 128 × 1,461 ÷ 4 = 46,752, one more than 46,751.

**Lesson 10 — The long view**

| Beat | Camera and time | The learner | Narration, in outline |
|---|---|---|---|
| 2a (U3) | *Model.* Hilltop at night, facing north. The deep-time dial turns. The pole of the sky draws its slow circle among the stars. The planets are hidden. | Turns the dial far back, then far forward. | The sky's pole moves. Polaris is nearest to it in 2102, at 0.46°. In 2797 BCE Thuban stood at 0.10°. Around the year 13,600 Vega comes as close as it ever does. This slow turn is why the tekufot slide against the stars. |
| 6 (U4) | Beat 6 as written. From U4 the learner may hold the scale ladder and make the pull-back themselves, from the hilltop to the web of galaxies and back down the Thread. | Holds to climb. | Unchanged. |

**Checks:** vectors `PRE-11` (Polaris, 2102, 0.4603° from the pole), `PRE-12` (Thuban, astronomical year −2796, that is 2797 BCE, 0.0977°), `PRE-13` (Vega's greatest declination, +84.324°, in 13,594). The tag asserted for beat 2a is Model. **Leads to:** the Journeys "Orion falls apart", "Inside the Milky Way" and "Where the galaxies hide".

### 7.4 The Sandbox

Preset 6, "Design your own", gains one control: **Load a real world**. It fills the two sliders with the year and the month of any world in the table of JOURNEYS 5.4. Everything else in section 4 is unchanged.

**Checks:** loading the Earth gives the cycles of vector `CYC-02`; loading Saturn with Titan gives 673 months in one year as the second step `[CA-Saturn-Titan-cycles]`.

### 7.5 Which Journey each lesson offers at its end

A lesson's last beat still hands a question to the next lesson. Beside it, one Journey is offered, once its phase has shipped.

| After | The Journey offered | Why this one |
|---|---|---|
| Lesson 1 | The molad seen from the Moon | The lesson has just dragged the Moon round the Earth |
| Lesson 2 | The molad seen from the Moon | The molad against the true new Moon, from the other end |
| Lesson 3 | Ride a beam of light | The lesson is about seeing; the Journey is about what seeing is |
| Lesson 5 | Grand tour of the planets | Other years, other tilts |
| Lesson 6 | The Sun as a star | The year of one star |
| Lesson 7 | "A calendar anywhere" (a panel, not a Journey) | Other answers to the same problem |
| Lesson 10 | Orion falls apart; Inside the Milky Way; Where the galaxies hide | The long view, made longer |

Lessons 4, 8 and 9 offer none. They are about the court, the fixed calendar and a blessing, and a flight would only take away from them.

### 7.6 Added points for the reviewer

9. **Bridge beat 5a of Lesson 7** ("Nineteen is not a law of nature"). Wording.
10. **Bridge beat 2a of Lesson 10** ("why the tekufot slide against the stars"). Is this the right place to mention it, given the care asked for in point 7?
11. The points of `docs/JOURNEYS.md` section 8.
