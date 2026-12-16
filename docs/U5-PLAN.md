# U5 and U6 — Small worlds, planet cards, and the calendar in motion

Draft of 16 December 2026, revised the same day after Fable's design review (section 7), for the owner's OK before the build. Written from the owner's request of 16 December 2026
(asteroid belt, comets, a card for each planet, and a Play mode that shows the whole calendar system in motion).
The Rambam module the owner also asked for is planned in its own thread and is not in this file.

Order of authority is unchanged (CLAUDE.md). Where this file asks for a change to ARCHITECTURE or JOURNEYS, it says so
as a flag, and the change is made only on the owner's word.

## 0. Where the project stands, and where this goes

U1–U4, Phase 3, Phase 4 and Phase 4b are merged. ARCHITECTURE 12.5 names Phase 6 (Sandbox: toy model, calendar lab,
presets) and Phase 7 (polish) as what is left. The four new features are all in the real sky (Explore and Learn,
real ephemeris), so they come before the Sandbox:

| Phase | What | Pull request and audit |
|---|---|---|
| **U5 Small worlds and cards** | The planet card first (U6 uses it); the asteroid belt, the Trojans and the Kuiper belt; comets with tails; Journey 8 "Rocks and ice" | Its own |
| **U6 The calendar in motion** | "Play the calendar": five scenes, live counters, step-to-the-next-event buttons; Journey 9 "Day, month, year" | Its own |
| 6 Sandbox | As ARCHITECTURE 12.5. The toy model can reuse U6's scenes with edited numbers | Its own |
| 7 Polish | As ARCHITECTURE 12.5, with U4-AUDIT R7 (far-climb frame margin) in its time box | Its own |

Each phase: plan in STATUS with flags, tests then code, every stated number a `check`, new Hebrew listed in
`docs/HEBREW-REVIEW-U5.md` / `-U6.md`, Fable audit, merge on the owner's GO and a green GitHub run.

## 1. U5 — the asteroid belt (חגורת האסטרואידים)

**What it is, for the learner.** Between Mars and Jupiter, about 2.1 to 3.3 AU from the Sun, more than a million
known rocky bodies (about 1.5 million in JPL's list, December 2026) go round the Sun in their own orbits. They are material that never formed a planet: Jupiter's pull
kept stirring it. All of it together weighs a few percent of the Moon, and Ceres alone holds about two fifths of that (sourced before it is said).
It is mostly empty: neighbouring known asteroids are typically one to two million kilometres apart (stated with its size cut-off; the full-count figure is computed at build and written into the manifest, since raw downloads are not committed), so spacecraft cross it without
steering round anything. (Every number here becomes a check from the data or a cited source before it is said.)

**Data.** JPL Small-Body Database Query API (`ssd-api.jpl.nasa.gov/sbdb_query.api`, US government data, already the
source of Ceres, Vesta and Halley; UNIVERSE-PLAN section 9 lists it). A build script `data/build/asteroids.ts` takes
the brightest numbered asteroids by absolute magnitude H, with a quota per class (brightest-first alone gives 50,000 down to H ≈ 14.4 and almost no Trojans or Kuiper belt): osculating elements (a, e, i, Ω, ω, M, epoch), H, diameter
where known, orbit class. Stored as a binary file under `apps/web/public/data/smallbodies/`, sorted brightest first,
so each tier reads a prefix. Classes kept: main belt, Hildas, Jupiter Trojans, and the trans-Neptunian objects (the Kuiper belt: about 3,200 with
well-determined orbits, condition code ≤ 4). Hungarias, centaurs and near-Earth objects are left out (cut for scope).
The Kirkwood histogram is precomputed at build from all numbered asteroids.

**Drawing.** One `Points` draw call in the Solar layer, as a depth-test-off sub-pass drawn before the bodies (50,000
points from 1,000 km to 50 AU cannot go into depth bands within 8 passes; the known flaw: a point in front of a planet
is hidden by it). Positions by two-body Kepler orbits in float64 in a Web Worker, sent as float32 offsets from a
float64 anchor; each frame the anchor minus the observer is set in float64, so flying never shows stale positions.
Near points are promoted to meshes. **The belt, the Kuiper belt and the comets are overlays, off by default**, with a
clear toggle (U5-A4), so the frozen U1 HUD tests and the honesty tag of ordinary views do not change; each overlay
registers its own honesty item. Colour by class (a quiet palette, keyed). Point size
by H, not enlarged as discs. Tagged **Real data (approximate)** (two-body, as Ceres and Vesta now, U2-A5). A new rule, built and tested here (it does
not exist yet): far from an orbit's epoch the tag drops to Illustration; the Trojans and Hildas, whose two-body clouds
smear within a century or two, are hidden beyond about ±50 years of their epoch.

**What the learner can do.**
- See the belt as a ring from above the Sun, and edge-on (it is thicker than the planets' plane: inclinations to 30°).
- **The gaps.** An overlay `kirkwood` draws a histogram of the semi-major axes of the drawn asteroids beside the
  belt, with the 3:1, 5:2, 7:3 and 2:1 resonances with Jupiter marked (2.50, 2.82, 2.96 and 3.28 AU, computed from Jupiter's
orbit in a check, not typed). The gaps are
  in the data, not drawn in.
- **The Trojans.** Two clouds 60° ahead of and behind Jupiter, which move with it when the clock plays.
- **How empty it is.** An instrument reading: "Nearest drawn asteroid to you: N million km". And **stand on Ceres**:
  how many asteroids could the eye see in its sky, computed from H (very few), which corrects the picture of a crowded
  ring.
- Tap any of the named bodies (the brightest 300 or so; names in Latin script as IAU writes them, about 30 well-known
  ones translated into Hebrew; which get CPU positions and a tap target) for a card:
  name, size where known, orbit (a, period, e, i), class, and the class in one sentence.
- Fly into the belt (existing Fly controller). Speed readout as now.

**The Kuiper belt** is the same layer beyond Neptune (30–50 AU), with Pluto in it. Included because it costs one
more class in the same file, and because the comet story needs it (short-period comets come from there).

## 2. U5 — comets (שביטים)

**What they are, for the learner.** A comet is a nucleus of ice and dust a few kilometres across. Far from the Sun it
is a dark, inactive body. Near the Sun (inside roughly 3–5 AU) the ice turns to gas and carries dust off; sunlight
pushes the dust and the solar wind pushes the gas, so the tails point away from the Sun, not behind the comet.
Jupiter-family comets (periods under about 20 years, low tilts) come from the scattered disc beyond Neptune; Halley-type
comets (20–200 years) and long-period ones from the far Oort cloud. Halley goes round backwards (its orbit tilted 162°),
which is one sign of where it came from. The dust a comet leaves along its orbit is what the Earth runs into as a meteor shower.

**Data.** About 15 comets from the JPL SBDB, chosen to teach: 1P/Halley (exists), 2P/Encke (3.3 years, the shortest of the long-known comets),
67P/Churyumov–Gerasimenko (Rosetta), 9P/Tempel 1 (Deep Impact), 81P/Wild 2 (Stardust), 103P/Hartley 2,
109P/Swift–Tuttle (Perseids), 55P/Tempel–Tuttle (Leonids), 21P/Giacobini–Zinner (Draconids), C/1995 O1 Hale–Bopp,
C/1996 B2 Hyakutake, C/2020 F3 NEOWISE, C/2023 A3 Tsuchinshan–ATLAS, and 12P/Pons–Brooks (2024). Each has its own
epoch; its tag follows the new epoch rule of section 1. Near-parabolic comets (Hyakutake, Tsuchinshan–ATLAS: e = 1 at
JPL's precision, no period) need a solver from perihelion distance, e and perihelion time; their "next approach"
reads "none".

**Drawing.** Nucleus as a small body (as Halley now). Two tails, a Model:
- the ion tail, straight, along the Sun–comet line, away from the Sun, blue;
- the dust tail, curved in the orbit's plane, lagging the motion, white-yellow;
- tail length and brightness grow as the comet nears the Sun, nothing beyond about 5 AU. No simple published law gives
  tail length, so the tails' direction is physics and their length and brightness are tagged **Illustration**.
- **The Perseids' stream** (overlay `meteor-stream`, one stream only): Swift–Tuttle's orbit drawn as a dusty band, so
  the learner sees the Earth cross it each August.

**Comet card:** period, closest and farthest distance from the Sun, last and next closest approach (from sourced
per-return dates, not from two-body sums: from 1968 elements Halley's 1910 return comes out five weeks off),
nucleus size where measured, the shower it feeds, and which spacecraft visited it.

## 3. U5 — the planet card (כרטיס כוכב לכת)

Tapping a planet shows four facts at once in the tap menu's header: diameter, mass, day, year, each also as ×Earth
(a change to JOURNEYS 2.4, flagged). The menu's **Card** on a planet, the Sun, Pluto, or a major moon grows from five
lines (radius and distances) to a full card in three groups, with a drawing of the Earth beside the body to scale, each value with its tag, and a switch "compared with the Earth" (×Earth):

| Group | Lines | Source |
|---|---|---|
| Size | Diameter, mass, density, surface gravity, escape speed, flattening | NASA NSSDC planetary fact sheets (read once, stored with the date) |
| Motion | Length of day (sunrise to sunrise), turn against the stars, axial tilt, year, distance from the Sun (now, nearest, farthest), orbital speed (now, from the ephemeris), number of known moons (JPL SSD, with the date counted) | NSSDC, JPL SSD; "now" values from the ephemeris |
| Energy | Sunlight arriving on each square metre (W/m², now); all the sunlight the planet intercepts (W); the heat it gives off from inside, where sourced (Jupiter, Saturn and Neptune give off more than they receive); temperature (mean surface, or at the 1-bar level for the giants, which have no surface). Under "More": the energy of its motion round the Sun (½mv²), stated also as how long the Sun takes to emit that much | Computed from the lines above; IAU 2015 nominal solar luminosity; internal heat from a cited source |

**How "energy" is read.** The owner asked for "its energy". A planet does not produce energy as the Sun does, so the
card shows the energy flowing through it: the sunlight it receives, the heat it gives off from inside, and its
temperature; the energy of its orbit is behind "More". Each has a one-line note on what it means. For the **Sun** the card shows its power (luminosity, 3.828 × 10²⁶ W),
surface temperature, mass, and how long its light takes to reach the place you stand.

**Each card ends with one plain sentence** on what the body is ("A gas giant, mostly hydrogen and helium, with no
solid surface"), and a link "Months and years here" (the existing panel, JOURNEYS 5).

## 4. U5 — Journey 8 "Rocks and ice" (סלעים וקרח)

Seven beats, hilltop to hilltop, by the rules of JOURNEYS 1.2 (guess first, one surprise, every number a check):
1. On the hilltop on the night of 12 August (the Perseids' peak): a "shooting star". Guess: a falling star, a piece of rock, or a piece of a comet?
2. Up above the Solar System: the belt appears. Guess how far apart its neighbours are. (Surprise: millions of km.)
3. The gaps: the histogram, and Jupiter's laps against the asteroids' laps.
4. The Trojans: two clouds that keep pace with Jupiter.
5. Halley's comet: the clock runs from 1948 to 1986; the tails grow and turn away from the Sun.
6. The Earth crosses Swift–Tuttle's stream in August: the Perseids.
7. Home: the shooting star of beat 1 was a grain of Swift–Tuttle. One sentence for the calendar: Shmuel, whose year of
   365¼ days Lesson 9 uses, said he knew the paths of the heavens but not the nature of the comet (Berakhot 58b).
   Wording for the text reviewer.

## 5. U6 — "Play the calendar" (הלוח בתנועה)

**The idea.** The calendar is three clocks (JOURNEYS 5.1): the Earth's spin, the Moon's phases, the Earth's orbit.
Play mode shows the three clocks turning together in one synchronised view, then shows that they do not divide evenly,
then shows the Hebrew calendar making them meet. Everything moving is the real ephemeris; the counters count real
events. Lessons 1, 5, 6, 7 and 10 and the "Months and years here" panel already teach parts of this; U6 reuses their
overlays (`star-flag`, the ribbon, the jar of Lesson 7) and the calendar lab rather than telling it a third time.

**Where.** A "Play the calendar" button in Explore (top bar) and in the Earth's tap menu. It opens a panel with a
large Play/Pause, the three counters always visible (days, months, years), five scenes, the existing clock rates
(hour, day, week, month, year per second), and **Next event** buttons that run the clock to the next event and stop
there (next sunset in Jerusalem, next new Moon, next molad, next equinox, next Rosh Hashanah). In Calculator mode Play
and Next event are greyed with the existing sentence, and Next event joins the clock lock's property test.

| Scene | View | Pace | What the learner sees | The point |
|---|---|---|---|---|
| 1 **A day** (יום) | Above the north pole, a gold flag on Jerusalem, the `star-flag` toward a star | 1 hour per second | After one turn the star is back over the flag but the Sun is about 1° short; four more minutes bring the Sun. "Run one year" then counts 365 sunsets against 366 turns | A day is Sun to Sun, 24 hours on average; one turn against the stars is 23 h 56 m |
| 2 **A month** (חודש) | Above the Earth–Moon system; a fixed line to a star and a moving line to the Sun; an inset of the Moon as Jerusalem sees it | 1 day per second | The Moon crosses the star line at 27.3 days and the Sun line at 29.5. A strip lists the real months (29.27 to 29.83 days) beside the molad's fixed 29 d 12 h 793 p | A month is new Moon to new Moon. The molad is the average; real months vary around it |
| 3 **A solar year** (שנת החמה) | Above the inner Solar System; the tilted axis keeps its direction; the four tekufot marked | 1 week per second | Equinox to equinox; the seasons from the tilt, not the distance (perihelion in January) | A year is 365.24 days |
| 4 **Twelve months against the year** (שנת הלבנה מול שנת החמה) | Stepped a year at a time: 19 rows stacked, one per year of the machzor, each a ribbon of its months ending with its shortfall; Lesson 7's jar fills with the leftover days | One year per tap, or Play | 12 months end 10.9 days short; the jar fills; in years 3, 6, 8, 11, 14, 17, 19 a thirteenth month is added and the jar empties; after 19 rows the two meet within about two hours. A line shows Pesach's date against the spring equinox, with and without the added months | Twelve months are 354 days; the year is 365. Seven added months in 19 years keep Pesach in spring |
| 5 **All the planets** (כל כוכבי הלכת) | The whole Solar System from above, bodies enlarged (tagged) | 1 month to 1 year per second | Every planet with its lap counter and year; the belt and comets if their overlays are on; each planet's card and "Months and years here" one tap away | Every world has its own day, month and year; ours are one case |

**Make it plain.** One line under the view says what is happening now ("The Moon has passed the Sun: a new month
begins"). When a counted event happens its counter marks it, and the clock pauses there if "Stop at each event" is on.
Each scene opens with one guess (JOURNEYS rule 2), for example scene 2: "After one trip round the Earth, is the Moon
new again?"

**Honesty.** The motion and the counters are Real data. The Hebrew months and the molad come from `packages/calendar`
and carry the tag "The Rambam's calculation", shown beside the real new Moon, never merged with it (ARCHITECTURE 6.6),
with the meridian note of ARCHITECTURE 3 where a molad is shown on the real sky. Enlarged bodies are Illustration.
Scene 4 says "a thirteenth month is added"; which Adar is the added one is worded by the halachic reviewer.

**Journey 9 "Day, month, year" (יום, חודש, שנה)** walks through the five scenes in seven beats for a learner who
wants a guided route; the free panel is for anyone who wants to play.

## 6. Flags for the owner

- **U5-A1: small bodies drawn per tier.** ARCHITECTURE 11 says 0 / 2,000 / 20,000 (low / mid / high). Proposed
  5,000 / 20,000 / 50,000, as points in one draw call and an off-by-default overlay, so a phone shows the belt too.
- **U5-A2: the Kuiper belt and the Jupiter Trojans** are included (Trojans within their epoch window). Not in the
  owner's list; cheap, and the comets' story needs the Kuiper belt. This reopens U2-A3 (dwarf planets) for Eris,
  Haumea and Makemake as points only.
- **U5-A3: "energy" on the planet card** is read as the sunlight it receives, the heat it gives off, and its
  temperature, with the energy of its orbit under "More" (section 3).
- **U5-A4: the belt, the Kuiper belt and the comets are off by default**, one tap to turn on (Fable's recommendation,
  so ordinary views and the frozen tests do not change), or on by default.
- **U5-A5: four facts in the tap menu's header** for planets (a change to JOURNEYS 2.4).
- **U6-A1: where Play lives.** A free panel in Explore plus Journey 9 that walks through it (recommended).
- **U6-A2: two pull requests**, U5 then U6, each with its own audit (recommended).

## 7. Fable's design review (16 December 2026)

Fable reviewed the first draft. Taken into this draft: comet origins corrected (Jupiter-family from the scattered disc,
Halley-type from the Oort cloud); Encke "shortest of the long-known"; Ceres about two fifths of the belt; Kirkwood
positions computed, not typed; counts from JPL (1.5 million main belt, about 3,200 well-determined Kuiper belt
orbits); spacing stated with its cut-off; per-class quotas; per-return comet dates; a solver for near-parabolic comets;
tails' length tagged Illustration; giants' temperature at 1 bar; moon counts from JPL SSD; the epoch rule built new;
Trojans limited to their epoch window; small bodies as an off-by-default overlay in a depth-off sub-pass with a float64
anchor; existing clock rates; Calculator lock covers Play; 30 asteroid names in Hebrew; scenes 1, 2 and 4 redesigned
(star-flag, star line and Sun line, 19 stacked rows with the jar); U6 reuses the lessons' overlays; "stand on Ceres";
Journey 8 pinned to 12 August and ending on Shmuel and the comet; four facts in the menu header; Hungarias, centaurs,
near-Earth objects and all but one meteor stream cut; the planet card first. Fable's view: if only one phase ships
before a pause, U6, since it is the app's subject.
