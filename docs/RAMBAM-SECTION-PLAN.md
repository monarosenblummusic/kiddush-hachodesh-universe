# RAMBAM-SECTION-PLAN — Hilchot Kiddush HaChodesh as the Rambam teaches it

Version 0.2 · 16 December 2026 · Research and design only. No app code is written by this plan. Version 0.2: approved by the owner (16 December 2026, 01:28 UTC, all six choices of section 9); corrections found in R0 are in section 11.

**Status: approved by the owner on 16 December 2026 (decisions R1–R6 as recommended; section 5.5 added at the owner's ask).** Where section 11 corrects a line, section 11 wins. Section 9 lists the decisions the owner is asked to make. Section 10 lists what could not be verified in the session that wrote this file.

Scope: this plan covers one new part of the app. It does not touch the asteroid belt, comets, planet cards or planet motion, which another thread is planning for the modern 3D universe.

## 1. Summary

**What it is.** A separate section of the app for a person who wants to learn Hilchot Kiddush HaChodesh from the Rambam and understand what he says, in his own frame: the Earth at the centre, the spheres (galgalim), the mean and true Sun and Moon, the apogee (govah), the course (maslul) and its equation (menat hamaslul), the Moon's two mean motions, the double elongation (merchak kaful), the head (rosh) and the latitude (rochav), the four longitudes, the arc of vision (keshet hare'iyah), the limits of vision (kitzei hare'iyah), the molad, the dechiyot, the 19-year cycle and the tekufot of Shmuel and Rav Ada. It is explained through the classic Jewish seforim on these chapters.

**Why it is separate.** The app today teaches the modern sky and puts the Rambam's result beside it (Lessons 1–10, the Calculator). The learner of this section is asking a different question: not "how close was he" but "what does he say and why does each step exist". Modern positions on the same screen change the subject. In this section no modern data is drawn. One fixed line in the section's header says so and links to the Calculator, where the two are compared.

**What it rests on.** Every number comes from `packages/calendar`, unchanged. The package is frozen and stays frozen. A new, separate package draws the geometry behind the numbers. Its sizes are taken from the Rambam's own tables and from the sources his tables follow, and CI checks that the drawn geometry reproduces his printed tables to a stated tolerance.

**The main finding of the research.** ARCHITECTURE 1.1 row 2 says that chapters 11–17 "give a calculation, not a mechanical model" and that drawing circles "the text does not describe would be invention". That is too strong. The Rambam himself states the eccentric spheres (11:13–15), the Sun's apogee as a point on its sphere (12:2), the Moon's small sphere carried on a great sphere (14:1), and the Moon's inclined circle with its two crossing points that move backward (16:1–3). What he does not give is the sizes, the mechanism behind the double elongation, and the geometry behind chapter 17. Section 3 separates the two, line by line. The architecture needs an amendment (section 3.4), not a reversal.

## 2. Sources

Quote = the Hebrew words appear in the app. Cite = named with a reference; the app's wording is its own. English is written fresh in every case.

### 2.0 The owner's rule on sources (16 December 2026)

The section quotes and explains the Rambam's own words and the classic Jewish astronomers and seforim where they help: R. Avraham Zacuto, R. Chaim Vital, the commentaries on the Rambam, and the others in 2.2. **Only authors who lived more than 100 years ago (before 1926) appear in the app.** No present-day astronomer or scholar is quoted, cited or named on screen. Later works (section 2.5) may be consulted by the builders to check a reading or a number, and are named in this plan and in the review files only.

### 2.1 The Rambam's own text

| Source | Used for | Quote or cite | Status |
|---|---|---|---|
| Mishneh Torah, Hilchot Kiddush HaChodesh 1–19 | The section's text | Quote | The text is public domain. Edition: section 2.4. |
| Mishneh Torah, Hilchot Yesodei HaTorah 3 | The spheres: nine spheres, their division into many spheres "like the layers of an onion" (3:2), small spheres that do not surround the Earth (3:4), eighteen surrounding and eight small (3:5) | Quote | Same |
| Moreh Nevuchim 2:24 (also 1:72, 2:9–11) | The Rambam's own reservation: eccentric and epicycle fit the observations and conflict with the natural philosophy of his day; the astronomer's task is a scheme that matches what is seen | Quote in Ibn Tibbon's Hebrew (medieval, public domain); cite Kapach and Schwarz translations | Ibn Tibbon's text is public domain; the printed edition used must be recorded |
| Peirush HaMishnah, Rosh Hashanah 2 | His remarks on the sighting and the court | Cite | Hebrew translations vary in status; cite only |

### 2.2 Classic commentaries and works (public domain)

| Work | Author and date | What it gives this section | First print; later prints | Plan |
|---|---|---|---|---|
| **The Peirush** on Hilchot Kiddush HaChodesh, printed beside the text in the standard editions | Attributed to R. Ovadiah ben David. Hamichlol's entry dates its completion to 25 Adar 5102 (1342) and quotes its stated purpose: to supply the explanations and proofs that the Rambam left out | The reasons for each step, with geometric diagrams: why the Sun's motion looks uneven, what the small sphere does, why the course is corrected by the double elongation, where the parallax comes from | Constantinople 1509 without the diagrams; diagrams first in Venice 1574 | **Primary commentary. Quote.** Transcribe from a pre-1900 print. |
| **Peirush of the Ralbach** (R. Levi ibn Chaviv, c. 1483–1545) on Kiddush HaChodesh | Chief rabbi of Jerusalem, trained in mathematics and astronomy | A second, independent explanation; discusses difficulties in the Peirush | With his responsa, Venice 1565; with the Mishneh Torah, Venice 1574–76 | **Second commentary. Quote.** The chapters it covers must be confirmed from the print. |
| **Yesod Olam** | R. Yitzchak Yisraeli of Toledo, 1310, written at the request of the Rosh | A full Hebrew course: geometry, the spheres, the motions of Sun and Moon, the tekufot, the new moons, eclipses and the leap years | Berlin 1777; fuller edition Berlin 1846–48 (Goldberg and Rosenkranz, preface by D. Cassel) | Background shelf. Quote short passages; cite by ma'amar and chapter. |
| **Tzurat HaAretz** | R. Avraham bar Chiya, 12th century | The earliest Hebrew account of the spheres' arrangement | Basel 1546; Offenbach 1720 | Background shelf. Cite; quote a sentence where it names a term. |
| **Sefer HaIbbur** | R. Avraham bar Chiya, c. 1122 | The oldest Hebrew work on the calendar's calculation: molad, tekufot, cycles | London 1851 (Filipowski) | Background for chapters 6–10. Cite. |
| **Sefer HaIbbur** | R. Avraham ibn Ezra | The calendar's foundations and disputes | Lyck 1874 | Cite. |
| **Yeshuah BeYisrael** | R. Yehonatan of Ruzhany | A commentary on these chapters | Frankfurt am Main 1720 (to confirm) | Cite; consider for a later phase. |
| **Nechmad VeNa'im** | R. David Gans, written c. 1613 | A Hebrew astronomy by a rabbi who knew Tycho Brahe and Kepler and kept the Earth at the centre | Jessnitz 1743 | Cite. |
| **Tekhunat HaShamayim**; **Luchot HaIbbur** | R. Raphael HaLevi of Hannover | Astronomy and calendar-making with the Talmudic passages; tables | Amsterdam 1756; Leiden–Hannover 1756 | Cite. |
| **Sefer HaTechunah** | R. Chaim Vital (1542–1620), Tzfat and Damascus | A Hebrew astronomy of the spheres, the Sun's and Moon's motions and the calendar, by the Arizal's student; the owner asked for it by name (16 Dec 2026) | Jerusalem 1866 (to confirm in R0) | **Shelf, and quoted on the beats where it explains a step** (Units D–F). Which passages bear on which halacha is found in R0. |
| **Shevilei DeRakia** | R. Eliyahu Hochheim | An introduction to the astronomy of these chapters | Prague 1784 | Cite. |
| **Yir'at Shamayim** | R. Meir Fürth | On the Rambam's Kiddush HaChodesh | Dessau 1820–21 | Cite. |

### 2.3 R. Avraham Zacuto

The owner named R. Avraham Zacuto. What was found:

- **HaChibbur HaGadol** is his astronomical work, written in Hebrew in Salamanca and finished in 1478: canons (instructions) and tables for the Sun, Moon and planets. Its tables stand in the tradition of the Alfonsine Tables, with their own starting year (1473) and the meridian of Salamanca.
- **It is not a commentary on the Rambam, and its numbers are not his.** The Rambam's tables follow al-Battani and Ptolemy (section 3.3) and start from 3 Nisan 4938 for Jerusalem. Zacuto's tables cannot be used to explain or check the Rambam's figures.
- **The Hebrew original was never printed as a sefer.** It survives in manuscripts (one is Jewish Theological Seminary MS 2602). What was printed is the *Almanach Perpetuum* (Leiria, 1496), in Latin and in Castilian, prepared by his pupil José Vizinho. Chabás and Goldstein (2000) show the Almanach's canons differ from the Hebrew ones while the tables were largely taken over. F. Cantera Burgos (1931) published the Castilian translation of Juan de Salaya. No printed Hebrew edition was found. A manuscript image belongs to the library that holds it; its terms would have to be obtained.
- **Sefer Yuchasin**, his history (Constantinople 1566; London 1857), is public domain and can be quoted for who he was.

**Proposal:** Zacuto appears in the section's "Shelf of seforim" as the great Jewish table-maker three centuries after the Rambam, with what his work is and how it differs, cited to the studies above. He is not used as a commentator on the Rambam's steps. If the owner knows of a passage where Zacuto, or the Ralbach quoting him, explains these chapters, the plan will add it. This is decision R3.

### 2.4 Hebrew text edition

| Candidate | Status | Plan |
|---|---|---|
| The Warsaw–Vilna printed Mishneh Torah (19th century), with the Peirush and the Ralbach on the page | Public domain | **The edition of record.** Every quotation names it. |
| Hebrew Wikisource's Mishneh Torah text | Wikisource publishes under CC BY-SA 4.0; the Rambam's words themselves are public domain. Which printed edition its text follows must be read from its own edition note | Use as the working transcription, proofread against scans of the printed edition, with the attribution Wikisource asks for |
| Sefaria's Hebrew version "Torat Emet 363" | Sefaria marks a licence on each version; this one is believed to be marked public domain. Not confirmed in this session | Second witness for proofreading |
| Mechon Mamre's text | Its own edited text from Yemenite manuscripts; the site's stated terms have restricted republication | **Cite only** |
| Frankel edition (Hotza'at Shabse Frankel) | In copyright: text, apparatus and its collected commentaries | **Cite only**, for variant readings |
| R. Yosef Kapach's edition and commentary | In copyright | **Cite only** |
| The Touger English translation | CC BY-NC | **Not used** (CLAUDE.md) |

**Numbers that differ between editions.** SPEC-RAMBAM section 7 already lists five table values where the common print is wrong and the corrected reading is used. The section shows the printed word, the corrected number, and one line saying why, at each of the five. It never silently prints a number the quoted Hebrew does not contain.

### 2.5 Later works: for checking only, not shown in the app

| Work | Use |
|---|---|
| O. Neugebauer, "The Astronomy of Maimonides and Its Sources", Hebrew Union College Annual 22 (1949) | The standard study of where each table comes from |
| S. Gandz, J. Obermann, O. Neugebauer, *Sanctification of the New Moon*, Yale Judaica Series 11 (1956) | English translation with astronomical commentary. Not copied. |
| R. Chaim Kanievsky, *Shekel HaKodesh* on Hilchot Kiddush HaChodesh | Halachic commentary. In copyright (the author died in 2022). |
| Chazon Ish, Orach Chaim, the simanim on Kiddush HaChodesh | Cite. The author died in 1953; the copyright position differs by country, so no quotation without advice. |
| R. N. E. Rabinovitch, *Yad Peshutah*; J. J. Ajdler, *Hilchot Kiddush HaChodesh al pi HaRambam* (1996); R. Rahamim Sar-Shalom, *She'arim LaLuach HaIvri* (1984); R. Y. Loewinger's studies; W. M. Feldman, *Rabbinical Mathematics and Astronomy* (1931) | Cite where a reading or an explanation is taken from them |
| J. Chabás and B. R. Goldstein, *Astronomy in the Iberian Peninsula: Abraham Zacut and the Transition from Manuscript to Print* (2000) | Cite for Zacuto |

Under the owner's rule of 2.0 none of these is named in the app. A fact (a number, a date, which table follows which source) may still be stated in the app's own words, with the reason given from a pre-1926 source where one exists. An explanation's wording is, so the app's wording is always its own.

## 3. What the Rambam says, and what the commentaries supply

Halacha numbers follow the common printed division. The Hebrew wording of the Rambam's statements below was written from memory and confirmed only in part (section 10); phase R0 checks each against the edition of record before anything is built on it.

### 3.1 Stated by the Rambam himself

| Place | What he says | What may be drawn on its strength |
|---|---|---|
| Yesodei HaTorah 3:1–5 | Nine spheres; each of the eight that carry stars is divided into many spheres; some small spheres do not surround the Earth; 18 surround it and 8 do not | The ordered spheres; the existence of small spheres |
| KH 11:13–15 | The Sun, the Moon and each planet moves evenly in its own sphere. Each such sphere surrounds the world, but the Earth is not at its centre. Measured against the sphere of the mazalot, whose centre is the Earth, the motion is therefore uneven. The even motion is the mean (emtza); the motion in the mazalot is the true place | **The eccentric circle** for the Sun, and for the sphere that carries the Moon's small sphere |
| KH 11:5–6, 11:17 | He approximates on purpose where it does not change the sighting; everything is reckoned for Jerusalem and its surroundings | The header line that the method is for the evening of sighting near Jerusalem |
| KH 12:1–2 | The Sun's mean daily motion; a point on the Sun's sphere at which the Sun is farthest from the Earth, the govah, which itself moves, in his words about one degree in seventy years (his row of 1½″ in ten days comes to one degree in about 66 years) | The apogee on the eccentric, and its slow motion |
| KH 13:1–4 | Course = mean Sun less apogee; under 180° subtract the equation, over 180° add it | The angle of the course; the equation as the angle between the two directions |
| KH 14:1–2 | The Moon itself goes round a small sphere that does not surround the world; its mean motion there is emtza hamaslul. The small sphere goes round a great sphere that surrounds the world; that mean motion is emtza hayare'ach | **The epicycle on a carrying circle**, and the two mean motions |
| KH 14:5–6 | The mean Moon is adjusted by up to 30′ for the season, to reach the time of sighting | The adjustment as a shift of the hour |
| KH 15:1–3 | Double the distance between the mean Moon and the mean Sun; according to it, add degrees to the course to get the correct course (maslul hanachon). On the night of sighting the double distance lies between 5° and 62° | The quantity and the rule. **No mechanism is given.** |
| KH 16:1–3 | The circle the Moon moves on is inclined to the Sun's circle, half north and half south; the two cross at two opposite points, the head and the tail; the head moves evenly backward through the mazalot | **The inclined circle and its nodes**, moving backward |
| KH 16:9–10 | The greatest latitude is 5° | The tilt |
| KH 17 | The first longitude and latitude; the change of sight (shinui hamar'eh) for each mazal; the Moon's circuit; the fourth longitude; the share of the land's latitude; the arc of vision; the limits | Each quantity as a named arc. **No geometric derivation is given.** |
| KH 17:24 | The reasons for all these calculations belong to the science of astronomy and geometry, on which the Greek sages wrote many books; the books of the sages of Israel of the sons of Yissachar did not reach us; since these things rest on clear proofs, one does not ask who the author was | The section's framing sentence, quoted in full |
| KH 18, 19 | What the court does with the calculation; the direction the crescent leans | Unit D |

### 3.2 Supplied by the commentaries and by the Rambam's sources

| Item | Who supplies it | Notes |
|---|---|---|
| The size of the Sun's eccentricity | The Almagest gives the construction; al-Battani gives the value the Rambam's table follows | A plain eccentric with al-Battani's eccentricity (2;04,45 parts of 60) reproduces all nineteen entries of the Rambam's 13:4 table to within 0.6′. Computed for this plan. |
| The sizes of the Moon's small sphere and carrying circle | Almagest IV–V; explained in the Peirush | Ptolemy's values: radius of the small sphere 5;15, of the carrying circle 49;41, offset 10;19, in parts of 60 |
| **Why the double elongation changes the course** | The Peirush and the Ralbach, from Almagest V | In Ptolemy's model the centre of the Moon's carrying circle itself goes round the Earth, opposite to the Moon, so the small sphere is nearest the Earth at the half-moons; and the point of the small sphere from which the course is counted faces a point on the far side of the Earth, not the Earth. The second effect is the Rambam's "add to the course". Ptolemy's geometry gives 0.9° to 9.0° over double elongations of 6° to 63°; the Rambam's 15:3 rule gives 1° to 9° and agrees with it to within 0.75° throughout. Computed for this plan. |
| Why the Moon's equation table (15:6) peaks at 5°08′ and not at Ptolemy's 5°01′ | Neugebauer's analysis; implicit in the commentaries | The table is the small sphere's equation taken at one fixed distance of the small sphere from the Earth, the distance that fits the evenings of first sighting. A fit made for this plan puts that at a double elongation near 27°, with the table reproduced to about 2′. The entries at 80° and 90° sit 2′ off a smooth curve; this is noted for the reviewer and changes nothing. |
| The latitude table (16:11) | Almagest; al-Battani | 5° × sine of the distance from the head reproduces all ten entries to within 0.5′. Computed for this plan. |
| What the four longitudes of chapter 17 are | The Peirush; the Ralbach; Neugebauer | Parallax in longitude and latitude for Jerusalem; then the passage from the ecliptic to the equator and to the horizon of latitude 32°, so that the arc of vision is the arc of the equator that sets between sunset and moonset |
| The solid spheres as nested shells with thickness | Yesodei HaTorah 3 names them; the full arrangement is from the Hebrew astronomy books (Tzurat HaAretz, Yesod Olam) | Any picture of shells, colours or thickness is a drawing |

### 3.3 How the Rambam's quantities map to the classical model

| The Rambam's term | Classical name | Device |
|---|---|---|
| emtza hashemesh | mean longitude of the Sun | Even motion round the centre of the eccentric |
| govah hashemesh | solar apogee | The point of the eccentric farthest from the Earth; moves 1° in about 66 years, al-Battani's rate |
| maslul hashemesh | mean anomaly | Angle from the apogee to the mean Sun |
| menat hamaslul (Sun), at most 1°59′ | equation of centre | Angle at the Sun between the lines to the Earth and to the centre. 1°59′ is al-Battani's maximum; Ptolemy's is 2°23′. |
| emtza hayare'ach | mean longitude of the Moon | The centre of the small sphere on the carrying circle |
| emtza hamaslul | mean anomaly | The Moon on the small sphere |
| merchak kaful | double elongation | Sets the place of the carrying circle's centre |
| the degrees added to the course | Ptolemy's correction for the direction of the small sphere's starting point | Section 3.2 |
| maslul hanachon | true anomaly | |
| menat hamaslul (Moon), at most 5°08′ | equation of anomaly | Angle at the Earth between the small sphere's centre and the Moon |
| rosh, zanav | ascending and descending node | Where the inclined circle crosses the Sun's circle; moves 3′11″ a day backward |
| maslul harochav; rochav | argument of latitude; latitude | 5° at most |
| shinui hamar'eh | parallax | The observer stands on the Earth's surface, not at its centre |
| keshet hare'iyah | arc of vision | Section 3.2 |
| molad | mean conjunction | 29 d 12 h 793 p, the month of the Almagest and of the Babylonian tradition behind it |

Neugebauer's conclusion, in outline: the mean motions and the Sun follow al-Battani; the Moon's corrections are Ptolemy's model, simplified for the days around first sighting; the parallax and the chapter 17 fractions were computed for Jerusalem's latitude; the origin of the limits of vision is not known. The plan cites him for this and does not reproduce his text.

### 3.4 Honesty tags, and the amendment the owner would approve

The app's tag order is Real data, Real data (approximate), Model, Illustration, with "The Rambam's calculation" shown beside them and never merged. This section has no Real data on screen. Proposed treatment:

| What is on screen | Tag | Source chip beside it |
|---|---|---|
| Any number from `packages/calendar`: a mean place, an equation, a longitude, a verdict, a molad, a tekufah | The Rambam's calculation | Chapter and halacha |
| A circle or point the Rambam names (eccentric, apogee, small sphere, carrying circle, inclined circle, head and tail), drawn at sizes that reproduce his tables | Model | "Stated by the Rambam (11:13, 14:1 …). Sizes from al-Battani and the Almagest; they reproduce his table to within N′." |
| A mechanism he does not state (the moving centre and the far-side point behind the double elongation; the parallax triangle; the arcs behind longitudes two to four) | Model | "From the Peirush / the Ralbach / the Almagest. Not in the Rambam's text." |
| The Moon's place by the full classical model on evenings outside the Rambam's 5°–62° window | Model | "The Rambam gives no rule for this evening (15:2)." |
| Any enlarged eccentricity or small sphere; nested shells with thickness; colours; the 3D spheres | Illustration | "Drawn for clarity; not to scale." |

The weakest item on screen still sets the tag. The source chip is new: it says **who** says the thing, which the tag alone does not.

**Amendment to ARCHITECTURE (new version note, owner's approval needed):**

1. Section 1.1 row 2 gains a sentence: "In the Rambam section (RAMBAM-SECTION-PLAN) the eccentric, the small sphere and the inclined circle, which the Rambam states in 11:13–15, 14:1 and 16:1, are drawn, and so are the mechanisms the classic commentaries supply, each tagged Model with a source chip. Outside that section this row stands."
2. Section 6.4 gains a mode row: Rambam · world: none (its own diagram, no ephemeris) · time: its own whole-day count from the epoch · place: Jerusalem, fixed · user cannot move bodies.
3. Section 6.6 gains the rows of the table above.
4. Section 2 gains the import arrows of the new package: it may import `calendar` and nothing else.
5. Section 8 gains one line: the Calculator and the Rambam section link to each other and share no screen.

## 4. Product shape

| Option | For | Against |
|---|---|---|
| **(a) A separate mode in the same app**, "The Rambam's Kiddush HaChodesh" / הלכות קידוש החודש לרמב״ם, with its own diagram scene and no modern data | One shell, one language switch, one credits page, one deployment. Reuses the lesson player, the check runner, i18n and the chalakim clock. Direct links to and from the Calculator. | The 3D universe still loads unless the mode is split off at build time. The top bar gains a fifth entry. |
| (b) A separate app in the monorepo (`apps/rambam`) sharing packages | Small and fast; its own address; no risk to the 3D app's tests | A second shell, second i18n setup, second set of end-to-end tests and a second deployment to keep in step |
| (c) A track of lessons inside Learn | Least work | Not separate. The learner stays inside the modern sky, which is what the owner asked to avoid. The pinned list of lessons (STATUS, P4-A2) would have to change. |

**Recommendation: (a), built so that (b) stays cheap.** The mode's code lives in `apps/web/src/modes/rambam/`, is loaded on demand, draws in SVG and DOM, and imports nothing from the 3D renderer. While it is open the 3D canvas is paused. Its address is `?mode=rambam` plus its own parameters, so a link opens the section directly. If the owner later wants a separate site, the folder moves to its own app with its imports intact.

**How it meets the rest of the app.**

- Lessons 1–10 and the Calculator do not change. No test is edited.
- The Calculator gains one link per evening: "This evening in the Rambam's own frame". The section gains the reverse link: "Compare with the measured sky (Calculator)".
- Lesson 3's last beat and Lesson 8's last beat each gain one offer to open the matching unit. These are additions to the offers table, not edits to the lessons.
- The section's units are held in their own registry, not in `LESSONS`.

## 5. The visual

Diagrams are flat, as in the seforim: the construction lies in the plane of the Sun's circle. They are SVG with DOM labels, so Hebrew is sharp and right-to-left. Each diagram has a "true proportions / enlarged" switch; enlarged raises the tag to Illustration.

### 5.1 Four diagrams

1. **The Sun's sphere (chapters 12–13).** The Earth at the centre of the circle of the mazalot. The Sun's circle with its centre set off toward the govah. The mean Sun, the true Sun, the course as an angle at the circle's centre, the equation as the small angle between the two directions. At true proportions the offset is about one thirtieth of the radius.
2. **The Moon's spheres (chapters 14–15).** The carrying circle, the small sphere, the Moon on it. The mean Sun's direction. The double elongation as an angle. The correct course. The equation. A second layer, off by default and tagged as the commentaries' mechanism, shows the moving centre of the carrying circle and the far-side point.
3. **The inclined circle (chapter 16).** A band view along the Sun's circle: the Moon's circle crossing it at the head and tail, the latitude as a short arc north or south. In play, the head moves backward.
4. **The western horizon at Jerusalem (chapter 17).** A schematic, not a sky: the horizon, the Sun's circle meeting it at the slope that belongs to the Moon's mazal, the Sun below, the Moon above. The first longitude and latitude, then each change in turn to the fourth longitude, the share of the land's latitude, and the arc of vision. Beside it, the limits chart: arc of vision against first longitude, with the region "will be seen" shaded and tonight's point on it.

### 5.2 Stepping through an evening

The default evening is the Rambam's own example: the evening that begins 2 Iyar 4938, the night of Friday, 29 days after the epoch (SPEC-RAMBAM vector B1; the spec gives 2 Iyar, not 3). The learner presses Next. Each press does three things together: the halacha's words appear (Hebrew, with fresh English under them in the English interface); the quantity appears on the diagram; the arithmetic line appears with the Rambam's figures. The steps are the fields of `visibility()` in order, from the day count to the verdict. Any other evening can be entered as a Hebrew date from 3 Nisan 4938 on.

A second worked example, the Sun on 14 Tammuz 4938 (end of chapter 13), opens the Sun unit.

### 5.3 Play and scrub

The section has its own clock: a whole number of days from the epoch. It does not use or move the app's clock, so the Calculator's lock is untouched.

- **Days.** One press, one evening. The mean Sun moves 59′08″, the mean Moon 13°10′35″, the course 13°03′54″, the head 3′11″ backward. Counters show each total as it grows, as the Rambam builds them from his rows for 10, 100, 1,000 and 10,000 days.
- **A month.** 29 or 30 evenings in a row. The Moon laps the Sun; the small sphere turns once in a little under a month; on each evening that falls inside the Rambam's window the verdict lights. Outside it, the Moon's true place is drawn by the full classical model and tagged as such (section 3.4).
- **Years.** The govah creeps; the head goes once round backward in about 18.6 years.

### 5.5 Hands on: what the learner can do (owner's ask, 16 December 2026)

The owner asked that this section be interactive, so that the Rambam can be understood by handling it, not only by reading. It need not be the full 3D universe; it must be easy to play with. Every control below changes only this section's own copy of the inputs; the numbers shown are always the calendar's, recomputed.

- **Scrub the date.** A slider and a play button (one evening a second, a week, a month, a year). The circles turn, the counters run, the verdict lights and goes out as the evenings pass.
- **Drag the bodies.** Drag the mean Sun round its circle, or the Moon round its small sphere. The course, the equation and the true place update at once. Release, and the section shows which evening that would be.
- **Tap anything.** Every circle, point, arc and number opens a card: its Hebrew name, what it is in plain words, the halacha that gives it, and the commentary that explains it, with its source chip.
- **Layers on and off.** The Rambam's circles; the commentaries' mechanism; the arcs of chapter 17; labels. Turning layers on one at a time is the easiest way to see what each one adds.
- **True size or enlarged.** One switch; the tag follows (section 3.4).
- **Step or see all.** Press Next to build one evening's calculation line by line, or see every step at once and tap any line to light its part of the diagram.
- **Try a guess.** At chosen beats the learner predicts first (will the Moon be seen tonight? which way does the head move?), then the section shows the answer from the calculation. No praise, no score: the answer and the reason.
- **Turn the spheres in 3D.** A simple 3D view of the same geometry (Earth, the Sun's sphere, the Moon's great and small spheres, the tilted circle) that the learner can rotate and zoom, tied to the same clock. Tagged Illustration for the shells, Model for the circles. Moved forward from R7 into R3 so it is there from the Moon chapters on. It uses its own small scene, not the universe's renderer, and stays light enough for a phone.
- **Two evenings side by side.** Pick two dates and compare every quantity; useful for seeing why one month the crescent is seen and the next not.

Each control has an end-to-end test that drives it by taps alone on desktop and phone, in both languages.

### 5.4 The fixed calendar (chapters 6–10) as its own visual

No circles here: these chapters are arithmetic, and the picture is a number line and a clock.

- **The molad line.** A week as a ring of 7 days × 24 hours × 1,080 parts. Each molad lands 1 day 12 hours 793 parts further round. The learner adds months and years and sees the Rambam's remainders (6:5) appear.
- **The 19-year wheel.** 235 months, the seven leap years, and what is left over against 19 years of Shmuel (1 hour 485 parts) and of Rav Ada (nothing).
- **The four gates.** The existing Rosh Hashanah machine panel, reused in this section's frame.
- **The tekufot.** Two hands on one year-ring, Shmuel's and Rav Ada's, starting 7 days apart in year 1 and drifting apart; the Rambam's own example year 4930 (chapter 9) as the default.

The modern year and month do not appear in this section. They are in Lessons 5–10.

## 6. Curriculum

Each unit is 5 to 8 beats. Each beat names its halacha and carries checks. `calendar.*` names below are existing exports of `packages/calendar` or existing check functions; `model.*` are new checks from the new package (phase R1). The vector IDs are those of SPEC-RAMBAM section 8. The halacha ranges in these tables were written from memory of the common division and are checked against the edition of record in R0.

### Unit A — By sight (chapters 1–5)

| Beat | Halacha | Content | Checks |
|---|---|---|---|
| A1 | 1:1–3 | Months are the Moon's, years are the Sun's; a month is 29 or 30 days | `calendar.monthLength` returns only 29 or 30 for a sample of years |
| A2 | 1:5–8 | The commandment rests on the court; sighting and calculation together | Text only; no numeric claim |
| A3 | 2:1–10 | Witnesses and how they are examined; the court knows by calculation whether sighting was possible | `calendar.visibility` verdicts for one evening where it is not possible |
| A4 | 3:1–19 | Travel, messengers, when the month is made full | Text only |
| A5 | 4:1–17 | Adding a month to the year: the three signs | `calendar.isLeap` for the cycle years, as the later fixed rule |
| A6 | 5:1–3 | Without the Sanhedrin the calendar is by calculation; when that began | Text only |
| A7 | 5:4–13 | Two days in the diaspora | Text only |

Lesson 4 already tells this as a story. Unit A is the text itself, halacha by halacha, and offers Lesson 4.

### Unit B — By calculation: the fixed calendar (chapters 6–8)

| Beat | Halacha | Content | Checks |
|---|---|---|---|
| B1 | 6:1–3 | The molad is the mean meeting; hour = 1,080 parts; month = 29-12-793 | `MONTH` = 765,433; vector I1 |
| B2 | 6:4–5 | 12 and 13 months; the remainders after whole weeks | I2, I3, and the remainders 4-8-876 and 5-21-589 |
| B3 | 6:7 | His example: a molad plus one month | I9 |
| B4 | 6:8 | Molad BaHaRaD | `BAHARAD` = 31,524; A1 |
| B5 | 6:10–11 | The cycle of 19 years, 235 months, leap years 3, 6, 8, 11, 14, 17, 19 | `calendar.isLeap`; I4 |
| B6 | 6:12–15 | Finding any molad | M1–M5 |
| B7 | 7:1–8 | The four dechiyot and the reason he gives (7:7) | A2, A3, A7, A9, A11; near misses A4, A5 |
| B8 | 8:1–10 | Full and lacking months; the three kinds of year | `calendar.yearLength`, `calendar.yearType`; A-vectors' lengths |

### Unit C — The tekufot (chapters 9–10)

| Beat | Halacha | Content | Checks |
|---|---|---|---|
| C1 | 9:1–2 | Shmuel's year, 365¼ days; 19 such years exceed 235 months | I5, I6 |
| C2 | 9:3–4 | The first tekufah; 91 days 7½ hours between tekufot | S1; `SHMUEL_QUARTER` |
| C3 | 9:5–8 | His example for the year 4930 | S2–S6 |
| C4 | 10:1–2 | Rav Ada's year; the cycle closes exactly | I7, I8; `ADA_YEAR_REGAIM` |
| C5 | 10:3–5 | His first tekufah and the rule | R1, R2 |
| C6 | 10:6–7 | His judgment of the two reckonings, in his words, and where he says the true tekufah stands | The gap between `tekufaShmuel` and `tekufaAda` for 4930 |

### Unit D — The Sun (chapters 11–13)

| Beat | Halacha | Content | Checks |
|---|---|---|---|
| D1 | 11:1–6 | Why he teaches the calculation; that he approximates | Text only |
| D2 | 11:7–12 | The circle of 360°, the twelve mazalot, minutes and seconds, adding and removing whole circles | `DEG`, `FULL` |
| D3 | 11:13–15 | Even motion in a sphere whose centre is not the Earth; mean and true | `model.sunEquationFit` ≤ 1′ |
| D4 | 11:16–17 | The epoch, the start of Thursday night, 3 Nisan 4938; Jerusalem | `EPOCH_EDAY` = 1,803,407; vector D1 |
| D5 | 12:1 | The Sun's rows for 1, 10, 100, 1,000, 10,000 and 29 days | P1–P5, mean Sun column |
| D6 | 12:2 | The govah and its motion | P-vectors, apogee column |
| D7 | 13:1–8 | Course, equation, true Sun; rounding to degrees | `SUN_EQ`; `equation` |
| D8 | 13:9–10 | His example, 14 Tammuz 4938 | Section 8.7 figures; P7 |

### Unit E — The Moon (chapters 14–16)

| Beat | Halacha | Content | Checks |
|---|---|---|---|
| E1 | 14:1 | Two mean motions: the small sphere and the great one | `model.moonGeometry` sizes are the cited ones |
| E2 | 14:2–4 | The rows for the mean Moon and the mean course | P1–P5 |
| E3 | 14:5–6 | The adjustment to the time of sighting | `SEASONAL`; B1 "seasonal" = +15′ |
| E4 | 15:1–3 | The double elongation and what is added to the course | `COURSE_ADD`; B1 = 35°56′12″, add 5; `model.courseAddFit` ≤ 0.75° |
| E5 | 15:4–7 | The equation and the true Moon | `MOON_EQ`; `model.moonEquationFit`; the three corrected values of SPEC 7 named on screen |
| E6 | 15:8–9 | His example for 2 Iyar 4938 | B1: correct course 108, equation 5°01′, true Moon 48°35′39″; the two misprints of SPEC 7 named |
| E7 | 16:1–6 | The inclined circle, head and tail, the head's motion backward | P-vectors, node column; B1 head 177°30′23″ |
| E8 | 16:7–19 | The latitude course and the latitude; his example | `LATITUDE`; B1 = 3°53′ south; `model.latitudeFit` ≤ 1′ |

### Unit F — Will it be seen (chapter 17)

| Beat | Halacha | Content | Checks |
|---|---|---|---|
| F1 | 17:1–4 | First longitude and the two quick rules | `calendar.quickWindow`; B4, B3 |
| F2 | 17:5–6 | The change of sight in longitude and latitude, by mazal | `LONGITUDE_PARALLAX`, `LATITUDE_PARALLAX`; B1 second longitude 10°27′, second latitude 4°03′; the two corrected values named |
| F3 | 17:7–9 | The Moon's circuit and the third longitude | `CIRCUIT_FRACTION`; B1 = 1°01′, 11°28′ |
| F4 | 17:10–11 | The fourth longitude | `FOURTH_FRACTION`; B1 = 2°18′, 13°46′ |
| F5 | 17:12–14 | The share of the land's latitude; the arc of vision | B1 = 2°35′, 11°11′ |
| F6 | 17:15–21 | The limits of vision | `LIMITS`; B1 verdict; B10, B12 |
| F7 | 17:22 | His example completed | Every field of B1 |
| F8 | 17:23–24 | Whose science this is | Text only (quoted) |

### Unit G — After the calculation (chapters 18–19)

| Beat | Halacha | Content | Checks |
|---|---|---|---|
| G1 | 18:1–4 | The calculation says the Moon can be seen; cloud, place and season decide whether it is | Text only |
| G2 | 18:5–14 | How the court proceeds from month to month | Text only |
| G3 | 19 | Which way the crescent leans; the Sun's circle is inclined to the equator by about 23½°; the table of inclinations | **No numeric claim until a spec exists.** SPEC-RAMBAM section 10 leaves chapter 19 out. A beat with numbers needs a new spec and vectors (phase R7). |

Unit order for the learner is A to G. Build order is different (section 8).

## 7. Which mefarshim appear in the app

| Choice | What the learner sees | Cost |
|---|---|---|
| 1. The Rambam alone | His words and the diagrams | Lowest. But the diagrams' mechanisms would have no Jewish source on screen. |
| **2. The Rambam, the Peirush and the Ralbach; a shelf for Yesod Olam and bar Chiya** | On each beat of Units D–F, a "Peirush" tab with the passage that explains that step and, where they differ, the Ralbach. The shelf is a page that describes each work, with a few quoted lines. | Transcribing and proofreading perhaps 40 passages from the print; the owner's review of each |
| 3. A full reader: every commentary on every halacha | A study edition | A project of its own; not recommended now |

**Recommendation: 2.** The Peirush is the commentary printed on the page of every standard Rambam, it was written to give exactly the reasons this section needs, and it is in the public domain. The Ralbach is the natural second voice. Later commentaries (Shekel HaKodesh, the Chazon Ish) are not shown, under the owner's rule of 2.0. R. Chaim Vital's Sefer HaTechunah joins the Peirush and the Ralbach on the beats it explains.

In the English interface the Rambam's quoted halachot get a fresh, plain translation. The commentaries are quoted in Hebrew and explained in English in the app's own words; they are not translated line by line.

## 8. Build phases

Each phase is one branch (`r0`, `r1` …), one pull request, a Fable audit, and the owner's Hebrew and halachic review. Tests come first in their own commit, as in earlier phases. New Hebrew is listed in `docs/HEBREW-REVIEW-R<n>.md`; points of halacha and of reading in `docs/HALACHIC-REVIEW-R<n>.md`.

| Phase | Builds | Hands over | Tests and gate |
|---|---|---|---|
| **R0 Sources and specification** (documents only) | The edition of record chosen and recorded (closes ARCHITECTURE 14 item 3). `content/sources/`: each quoted halacha and commentary passage as data, with edition, page and a proofreading mark. `docs/SPEC-RAMBAM-MODEL.md`: the geometry, every size with its source, the fit of each of the Rambam's tables, test vectors from a Python reference. The ARCHITECTURE amendment of section 3.4. | Texts and spec the later phases build from | Owner approves the amendment and the decisions of section 9. Section 3.1 checked word by word against the edition. Fable audits the spec's numbers. |
| **R1 The model package** | `packages/rambam-model`: pure TypeScript, imports `calendar` only. Takes the calendar's integer results and returns the points and circles to draw. Floating point is allowed here; it is a drawing aid, and it never feeds back into a number shown as the Rambam's. Check functions `model.*` added to the check runner. | Geometry for every diagram, with no screen | Vector tests; fit tests (Sun ≤ 1′, latitude ≤ 1′, course addition ≤ 0.75°, Moon equation ≤ 3′); a test that every angle the model draws for B1 equals the calendar's figure; import lint row. |
| **R2 The mode and the Sun** | Mode `rambam`: address parameter, top bar entry, section home with the unit list, the header line of section 1, the source reader, the source chip, the section's day clock. Diagram 1. Unit D. | The first usable slice | End to end: Unit D by taps alone in both languages; 14 Tammuz 4938 shows 104°59′25″; the tag reads "The Rambam's calculation" until the diagram is enlarged; existing suites pass unedited. |
| **R3 The Moon** | Diagrams 2 and 3; play by days and by a month; the commentary layer; the rotatable 3D spheres view (section 5.5); Unit E. | Chapters 14–16 | End to end on B1's values; a picture test of the diagram; outside the window the Model chip shows. |
| **R4 Visibility** | Diagram 4 and the limits chart; Unit F; links both ways with the Calculator. | Chapters 11–17 complete | The Calculator's 11°11′ test passes unedited; the section shows the same 11°11′; a link from one opens the same evening in the other. |
| **R5 The fixed calendar and tekufot** | The molad line, the 19-year wheel, the tekufah ring; the gates panel reused; Units B and C. | Chapters 6–10 | Every I, A, M, S and R vector named in section 6 is a check. |
| **R6 The text units and the shelf** | Units A and G (chapter 18; chapter 19 in outline); the shelf of seforim with the Zacuto page; the commentary tabs filled for Units D–F. | The whole of chapters 1–18 | Schema and language tests; the owner's halachic review of Units A and G. |
| **R7 Optional** | A spec and vectors for chapter 19 and its beat; the nested shells of Yesodei HaTorah 3 (all nine spheres) added to the 3D view, tagged Illustration. | | Owner decides after R6. |

R2 to R4 are the heart. If the owner wants the fixed calendar first, R5 can go before R2; it does not need R1.

## 9. Decisions for the owner

| # | Decision | Options | Recommendation |
|---|---|---|---|
| R1 | Where the section lives | (a) a mode in the same app; (b) a separate app in the monorepo; (c) a track inside Learn | **(a)**, built so it can become (b) |
| R2 | Whether to draw the mechanism | (a) numbers and text only, as ARCHITECTURE says today; (b) only the circles the Rambam names; (c) those, plus the commentaries' mechanism as a separate layer, each tagged and sourced | **(c)**, with the ARCHITECTURE amendment of section 3.4 |
| R3 | Which seforim | (1) the Rambam alone; (2) the Peirush, the Ralbach and R. Chaim Vital's Sefer HaTechunah on the page, Yesod Olam and bar Chiya on a shelf, Zacuto as a page about his work (all older than 100 years, per the owner); (3) a full reader. And: does the owner have a specific Zacuto passage in mind? | **(2)** |
| R4 | The Hebrew text | (a) the Warsaw–Vilna print as the edition of record, transcription proofread against scans, the five corrected numbers shown beside the printed words; (b) a manuscript-based text (would need permission from its publisher) | **(a)** |
| R5 | Languages | (a) Hebrew and English together from the first phase, sources always in Hebrew, the Rambam translated fresh, commentaries explained and not translated; (b) Hebrew first, English a phase later | **(a)**; CLAUDE.md already requires both |
| R6 | Chapters 1–5 and 18–19 | (a) full units from the start; (b) text units in R6, after the calculation chapters, with chapter 19's numbers waiting for a spec; (c) leave them to Lesson 4 | **(b)** |

## 10. Risks and open questions

**Not verified in the session that wrote this plan.** The session's network could not open sefaria.org, he.wikisource.org, mechon-mamre.org, chabad.org or hamichlol.org.il. What follows was written from memory or from search summaries and must be checked in R0:

- The exact Hebrew wording and the halacha numbers of the passages in section 3.1. Confirmed by search summaries: the wording of 14:1 on the small sphere and the great sphere, the opening of 12:2 on the point in the Sun's sphere, 16:1 on the head and tail, and that 17:24 names the Greek astronomers. The wording of 11:13–15 was not confirmed.
- The licence marked on Sefaria's "Torat Emet 363" version, the edition note of Hebrew Wikisource's text, and Mechon Mamre's current terms.
- The Peirush: the date 1342 and the first printings come from a search summary of Hamichlol. Which chapters the Ralbach's commentary covers was not found.
- Zacuto: no printed Hebrew edition of HaChibbur HaGadol was found, and no passage in which he explains the Rambam's chapters. Absence in a search is not proof.
- Yeshuah BeYisrael's place and year of printing; the full list of what Yesod Olam covers chapter by chapter.
- Neugebauer's conclusions are given from memory of the 1949 paper; the paper itself was not opened. The four fits in section 3.2 were computed for this plan and do not depend on it.

**Halachic and textual review.** The owner reviews: the table of section 3.1 (what the Rambam says); every fresh English rendering of a halacha; every choice of which commentary passage explains which step; and the wording of the header line that this is the Rambam's astronomy and not today's.

**Edition differences.** Halacha numbering in chapters 11–17 differs between editions (SPEC-RAMBAM section 0). The section shows the numbering of the edition of record and cites chapter 17 by chapter where the spec does. More variant numbers may surface when the Frankel and Kapach apparatus are compared (SPEC-RAMBAM section 9, still open); if one touches a value the calendar uses, the rule of CLAUDE.md applies: stop and flag it, change nothing.

**The model can mislead.** A drawn mechanism looks more certain than a table. Three guards: the source chip on every item; the CI fit tests, whose tolerances are printed in the app; and the Rambam's own words from Moreh 2:24 and KH 17:24 quoted in Unit D and Unit F.

**The Moon outside the window.** The Rambam gives a rule only for evenings of sighting. A month-long animation needs the Moon's place on the other evenings. The plan draws it from the full classical model, tagged Model and "not the Rambam's rule". The owner may prefer to hide the true Moon outside the window and show only the mean motions.

**True proportions are hard to see.** The Sun's offset is 3.5% of its circle. Enlarging helps the eye and costs the tag. Both views are offered; the default is for the owner to choose after seeing R2.

**Guard and frozen paths.** No file under `packages/calendar`, no frozen document and no existing test changes. The new mode adds a value to the address parameter `mode`; version 1 links and the golden file are unaffected, and the version 2 tests gain cases.

**Size of the text work.** Transcribing the Peirush with its diagrams' letters is slow and error-prone. R0 should time-box it to the passages the units use.

## Sources

- [Mishneh Torah, Sanctification of the New Month (Sefaria)](https://www.sefaria.org/Mishneh_Torah,_Sanctification_of_the_New_Month)
- [Hebrew Wikisource, Rambam, Hilchot Kiddush HaChodesh 12](https://he.wikisource.org/wiki/%D7%A8%D7%9E%D7%91%22%D7%9D_%D7%94%D7%9C%D7%9B%D7%95%D7%AA_%D7%A7%D7%99%D7%93%D7%95%D7%A9_%D7%94%D7%97%D7%95%D7%93%D7%A9_%D7%99%D7%91)
- [Hamichlol, R. Ovadiah ben David](https://www.hamichlol.org.il/%D7%A8%D7%91%D7%99_%D7%A2%D7%95%D7%91%D7%93%D7%99%D7%94_%D7%91%D7%9F_%D7%93%D7%95%D7%93)
- [Wikipedia, Levi ibn Habib](https://en.wikipedia.org/wiki/Levi_ibn_Habib) · [Isaac Israeli ben Joseph](https://en.wikipedia.org/wiki/Isaac_Israeli_ben_Joseph) · [Abraham bar Hiyya](https://en.wikipedia.org/wiki/Abraham_bar_Hiyya) · [Raphael Levi Hannover](https://en.wikipedia.org/wiki/Raphael_Levi_Hannover) · [Abraham Zacuto](https://en.wikipedia.org/wiki/Abraham_Zacuto)
- [Jewish Theological Seminary, ha-Hibbur ha-Gadol, MS 2602](https://jheritage.jtsa.edu/items/ha-hibbur-ha-gadol-the-great-composition)
- [Biographical Encyclopedia of Astronomers, Zacut](https://islamsci.mcgill.ca/RASI/BEA/Zacut_BEA.pdf) · [al-Battani](https://islamsci.mcgill.ca/RASI/BEA/Battani_BEA.pdf)
- [Review of Chabás and Goldstein, Astronomy in the Iberian Peninsula](https://muse.jhu.edu/article/423512/pdf)
- [Neugebauer, The Astronomy of Maimonides and Its Sources (catalogue record)](https://preview.wellcomecollection.org/works/rmw67ygr)
- [Gandz, Obermann and Neugebauer, Sanctification of the New Moon (catalogue record)](https://libcat.library.tamu.edu/Record/in00000311853)
- [Yesodei HaTorah 3, summaries of the spheres (OU Torah)](https://outorah.org/p/25620)
- [Mechon Mamre, about](https://mechon-mamre.org/about.htm)
- The four fits of section 3.2 were computed in this session from the tables exported by `packages/calendar` (`SUN_EQ`, `MOON_EQ`, `LATITUDE`, `COURSE_ADD`) against Ptolemy's and al-Battani's published sizes.

## 11. Corrections found in R0 (16 December 2026)

Phase R0 read the Rambam's text and searched for the commentaries. Details: `docs/R0-SOURCES-REPORT.md` (sources) and `docs/SPEC-RAMBAM-MODEL.md` section 12 (halacha numbers). Where these disagree with sections 2–10 above, these win.

- **2.4.** Sefaria's "Torat Emet 363" Hebrew is marked **CC BY-NC**, not public domain. It is used only as a second reading to compare against, never copied. The working text is Hebrew Wikisource (CC BY-SA 4.0, via the Sefaria export), whose own note says it follows unnamed old prints and is not proofread. Every quoted halacha is proofread against the Warsaw–Vilna scan before it ships.
- **2.4.** That the Ralbach is printed beside the text in the Warsaw–Vilna edition is not verified. His commentary is in the Venice 1565 volume of his responsa (HebrewBooks 42573); that is its source until the Vilna page is seen.
- **2.2.** Sefer HaTechunah: Jerusalem 1866, printer Yisrael Bak, first part only (confirmed). Yeshuah BeYisrael: Frankfurt am Main 1720; it comments on both the Peirush ("Rabbeinu Ovadiah") and the Ralbach. Ralbach: c. 1480–c. 1545, Venice 1565 confirmed; which chapters he covers is still unknown. The Peirush's 1342 date and Constantinople 1509 print remain "to confirm".
- **2.2, 7.** No commentary passage was transcribed in R0. The Peirush, the Ralbach, Sefer HaTechunah and Yesod Olam exist online only as scans on HebrewBooks, which refuses automated access (a browser check). The passages are needed from R3 on (commentary layer) and in R6 (commentary tabs). Until a passage is in `content/sources/`, no chip names that sefer (SPEC-RAMBAM-MODEL section 9); the Almagest is named instead.
- **3.1.** 16:1 alone holds the inclined circle, the head and tail and their backward motion; the greatest latitude is 16:9. Sun's table 13:4; latitude table 16:11.
- **6, Unit F.** F2 = 17:5–9; F3 = 17:10–11; F4 = 17:12 (first part); F5 = 17:12 (second part); the worked example to 11°11′ is 17:13–14; 17:22 applies the limits to it.
- **6, Unit G.** G2 = 18:5–12; 18:13–16 (seen in the Land of Israel, and elsewhere) gets its own beat. 13:11 and 1:4 join Units D and A.
- **2.1, 2.3, 2.4 (owner's rule of 2.0).** Wherever sections 2.1, 2.3 and 2.4 say "cite" for a work by an author of the last 100 years (the Kapach and Schwarz translations of the Moreh, Mechon Mamre's text, the Frankel and Kapach editions, Chabás and Goldstein, Cantera Burgos), read "builders' reference only": it is not named in the app. The Zacuto page states facts in the app's own words without naming these studies.
- **3.1, 6.** Both spheres and both mean motions are in 14:1 (14:2 is the rows). C2's 91 days 7½ hours is 9:2. A1's month of 29 or 30 days is 1:3–4.
- **10.** The Rambam's own statements of 11:13–15, 12:2, 14:1, 16:1 and 17:24 are confirmed in the transcription.
