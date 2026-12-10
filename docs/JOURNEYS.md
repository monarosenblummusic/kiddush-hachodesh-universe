# JOURNEYS — the tap menu, the HUD, eight features, seven Journeys and a calendar anywhere

Version 1.0 · 8 December 2026 · Written with ARCHITECTURE v2 and SPEC-SKY v1. It designs what `docs/UNIVERSE-PLAN.md` section 2 asks for. The engine behind it is in `docs/ARCHITECTURE.md`; the formulas are in `docs/SPEC-SKY.md`; the lesson format is in `docs/STORYBOARDS.md`.

**Status: draft.** Nothing here is built. The Hebrew names need review by a native speaker. Section 8 lists the points for the owner and the reviewer.

## 0. How to read this file

### 0.1 Every number has an id

Every number in this file was computed on 8 December 2026 by `docs/reference/journeys_numbers.py`. Nothing was written from memory. The script uses the reference code of the two specifications (`sky_ref.py`, `rambam_ref.py`), the `astronomy-engine` library that `packages/ephemeris` wraps, the HYG v4.1 star catalogue, and values read from the NSSDC planetary fact sheets.

Its output is `docs/reference/journeys-numbers.json`: 176 entries, each `{ id, what, value, unit, how, tolerance }`.

In this file an id stands in square brackets after the number it belongs to, like this: the full Earth is 48.8 times as bright as the full Moon `[J2-ratio]`.

| Prefix | Belongs to |
|---|---|
| `J1-` … `J7-` | The seven Journeys |
| `CA-` | "A calendar anywhere" (section 5) |
| `LAD-` | The scale ladder |
| `F6-`, `F7-` | Features 6 and 7 of section 4 |
| Ids without these prefixes, such as `LT-05` or `PRE-11` | A vector of `docs/reference/sky-vectors.json` |

A star in an id, as in `[J3-sun-*]`, stands for the whole family of ids that begin that way. Values are quoted here as the JSON holds them, or rounded from it; the JSON is the authority.

### 0.2 How a number becomes a check

1. A Journey or panel that states a number carries a `check` (ARCHITECTURE 7.6). The check calls the engine function named in the entry's `how` field and compares with `value` inside `tolerance`.
2. A CI test, `journeys-numbers.test.ts`, reads this file and the JSON. It fails if an id cited here is missing from the JSON, or if an id in the JSON is cited nowhere.
3. A second CI test fails if a cited id has no `check` in any lesson, Journey or HUD test.
4. The rule of the calendar vectors applies. **Nobody edits a value to make a test pass.** If the engine disagrees with the JSON, stop and flag it in STATUS.md.
5. To change a number, change the script or its inputs and run it with `--write`. Run without `--write` it re-computes everything and compares.

### 0.3 What ships when

| Part | Phase |
|---|---|
| Tap menu with Fly to, Orbit, Look from here (Earth sites); HUD with where you are, the thread home, the honesty tag; the ladder's near rungs | U1 |
| The rest of the tap menu; Fly; Stand on other worlds; light-time; instruments; "a calendar anywhere"; Journeys 1 to 3 | U2 |
| Stars from anywhere; star card; deep time; Journeys 4 and 5 | U3 |
| The Galaxy and beyond; the ladder's far rungs; Journeys 6 and 7 | U4 |

This is the order of ARCHITECTURE section 12.5.

## 1. Creative direction

### 1.1 The one idea

STORYBOARDS says: every scale of the universe answers one question, how the Sun and the Moon set the months and years of the Torah.

The universe upgrade adds one sentence to it:

> **Every place has a sky. Only one place has this calendar.**

The learner may go anywhere. Wherever they stand, the app can show the sky of that place and the days, months and years of that place. Then it brings them home, and the hilltop looks different, because now they know what is special about it.

### 1.2 Six rules for everything in this file

1. **Home is one tap away.** The gold Thread is on screen at every scale. Tapping it flies home.
2. **Guess first.** Before each reveal the learner picks one of two or three answers by tapping. Then the sky answers. A wrong guess is never marked wrong; the narration says what the sky did.
3. **See, do, name.** As in the lessons. The thing first, the hand second, the word and the source last.
4. **One surprise per Journey**, found by acting.
5. **Leave with a question, return with an answer.** Every Journey starts on the hilltop and ends on the hilltop. The last beat says one sentence about the calendar.
6. **Nothing unlabelled.** The honesty tag is computed from what is on screen (ARCHITECTURE 6.6). No scene sets it by hand.

Rule 2 is new. The rest are the devices of STORYBOARDS 1.2, widened.

### 1.3 Shape of a Journey

- 4 to 7 minutes, 6 to 8 beats.
- Narration of at most 45 words per beat. Hebrew terms in Hebrew letters.
- Every drag has a tap alternative. Every flight can be skipped.
- With "reduce motion" on, flights become cross-fades and the ride on a beam becomes a row of stills.
- A Journey may be left at any beat. The learner stays where they are, in Explore, with the Thread showing the way home.
- A Journey is a lesson with `kind: "journey"`: same file format, same player, same checks.

## 2. The tap menu

### 2.1 The principle

Tap anything. One menu opens. It says what the thing is and what you can do with it. There is no second gesture to learn: no long press, no right click, no double tap.

Picking is defined in ARCHITECTURE 4.9. A tap always returns something: a body, a place on a body, a star, a galaxy, or a point in empty space.

### 2.2 The actions

| Action | Hebrew (draft) | What it does | Controller after it | Phase |
|---|---|---|---|---|
| **Fly to** | טוס לשם | An arc flight from where you are to a good viewing distance | Orbit | U1 |
| **Orbit** | הקף | Makes the thing the anchor without moving closer | Orbit | U1 |
| **Look from here** | הבט מכאן | Puts your eye at that place: on the ground if it has ground, at that point if it is a point | Stand, or Orbit at zero distance for a point | U1 for Earth sites, U2 elsewhere |
| **Land here** | נחת כאן | Like "Look from here" at the exact spot you tapped on a globe, with the descent shown | Stand | U2 |
| **Ride along** | סע איתו | Your eye travels with the thing and looks where it is going | Orbit, locked to the direction of travel | U2 |
| **Measure from here** | מדוד מכאן | Starts the ruler at this thing; the next tap ends it | unchanged | U2 |
| **Trail** | שובל | Draws the thing's path as seen from your present anchor | unchanged | U2 |
| **Card** | כרטיס | The facts of the thing, each with its tag | unchanged | U2 bodies, U3 stars |
| **Months and years here** | חודשים ושנים כאן | Opens the calendar panel of section 5 for this world | unchanged | U2 |
| **Take me home** | קח אותי הביתה | Flies back along the Thread to the hilltop | Stand in Jerusalem | U1 |

"Controller after it" uses the words of ARCHITECTURE 4.4.

### 2.3 What the menu offers, by what you tapped

A dot means the action is offered. A dash means it is not shown. "why" means it is shown greyed, and tapping it says why not in one sentence.

| You tapped | Fly to | Orbit | Look from here | Land here | Ride along | Measure | Trail | Card | Months and years |
|---|---|---|---|---|---|---|---|---|---|
| A world with ground (Mercury, Venus, Earth, Moon, Mars, Pluto, the larger moons) | ● | ● | ● | ● | ● | ● | ● | ● | ● |
| A world without ground (Jupiter, Saturn, Uranus, Neptune) | ● | ● | ● as "Float at the cloud tops" | why | ● | ● | ● | ● | ● |
| The Sun | ● | ● | why | why | — | ● | ● | ● | — |
| A small body or a spacecraft | ● | ● | — | — | ● | ● | ● | ● | — |
| A star | ● | ● | ● | — | — | ● | ● under deep time | ● | — |
| A galaxy | ● | ● | ● | — | — | ● | — | ● | — |
| A point in empty space | ● as "Fly here" | — | ● | — | — | ● | — | — | — |
| The Thread | — | — | — | — | — | — | — | — | — (it offers **Take me home** and **What time is it at home?**) |
| The ground under you, in Stand | — | — | — | — | — | ● | — | ● for the site | ● |

Notes.

- **"Float at the cloud tops"** stands in for landing on a gas giant. The eye rides at the level the body table gives as the planet's radius, turning with the planet. Tag: Illustration, because no such platform exists.
- **Greyed actions explain themselves.** "The Sun has no ground. Try Orbit." A greyed action teaches more than a missing one.
- **A world's menu is the same from any distance.** Tapping Mars as a dot from the hilltop offers the same actions as tapping it from its orbit.
- **"What time is it at home?"** on the Thread shows two lines: the time at home now, and the time at home that you would see from here, earlier by the light-time. On Mars on 12 September 2026 the two differ by 14.9 minutes `[J3-mars-lighttime]`.

### 2.4 Layout

- **Header:** the name in the current language; its kind ("planet", "star", "point in space"); how far it is from you, and the light-time.
- **Actions:** large buttons, at least 44 CSS pixels high. At most five show; the rest are behind "More".
- **Order:** the action that continues what you are doing comes first. In Stand, "Look from here" leads. In Orbit, "Fly to" leads.
- **Place:** a sheet from the bottom edge on a phone; a small panel beside the tap on a wide screen. It never covers the thing you tapped.
- **Right to left:** in Hebrew the sheet mirrors. Numbers and units stay left to right inside it.
- **Dismiss:** tap outside, or Esc.

### 2.5 Empty space

A tap on nothing still opens the menu, for a **point**. ARCHITECTURE 4.9 chooses the point's depth: on the plane of the planets when you are inside a star system, on the plane of the Galaxy at galaxy scale, otherwise as far from you as your anchor is.

- A ghost marker shows the point. A drop-line ties it to the plane, so its depth can be read.
- A slider in the menu pushes the point nearer or farther before you go. The header shows its distance from you and from home while you slide.
- The menu offers "Fly here", "Look from here" and "Measure from here".

### 2.6 Without a precise tap

- **Search** opens the same menu for anything with a name or a catalogue number.
- **Keyboard:** Tab walks the labelled things on screen, nearest first. Enter opens the menu. Arrow keys move inside it.
- **Screen reader:** the menu is a dialog with a title; each action is a button with its Hebrew or English name.

### 2.7 The menu in each mode

| Mode | What changes |
|---|---|
| Explore | Everything above |
| Calculator | **Time is locked. Place is free.** Actions that move you work. Actions that would run the clock ("Ride along" on a beam of light, "Trail" over a span that needs the clock) are greyed and say: "The Calculator holds the clock at 20 minutes after sunset." The Thread is hidden (ARCHITECTURE 6.3). |
| Lesson or Journey | Only the actions the current step allows. The others are hidden, not greyed, so a beat stays simple. |
| Sandbox | The menu acts on the Sandbox's own copy. "Card" marks every edited value. |

The Calculator row keeps the pin of ARCHITECTURE 3.1 intact: nothing in the menu can write the clock while the Calculator holds it.

### 2.8 Tests

`menuFor(target, mode, controller)` is a pure function. It returns the ordered list of actions, each `offered`, `greyed` with a reason key, or absent. A table-driven test holds the two tables above. A second test checks that every reason key exists in Hebrew and English.

## 3. The HUD

### 3.1 What is on screen, always

```
┌──────────────────────────────────────────────────────────────┐
│ [where you are]                                 [honesty tag] │
│ [home: distance · light-time]                                 │
│                                                             ┃ │
│                                                             ┃ │  scale
│                      the sky                                ┃ │  ladder
│                                                             ┃ │
│ [your eyes are set for …]                                   ┃ │
│ [time · rate]                              [speed, in Fly]    │
└──────────────────────────────────────────────────────────────┘
```

The sketch is for English. In Hebrew it mirrors: the ladder stands on the left.

| Part | Says | Source of the value |
|---|---|---|
| Where you are | One line of plain words | `whereAmI(observer, jd)`, ARCHITECTURE 6.6 |
| Home | Distance to the hilltop and its light-time | Overlay `thread-home`, ARCHITECTURE 6.3 |
| Scale ladder | The size of your view, and how far you are from home | Section 3.4 |
| Honesty tag | The weakest kind of thing on screen | ARCHITECTURE 6.6 |
| Eyes | What your eye has adapted to, and which stars that hides | ARCHITECTURE 5.5 |
| Time | Date in both calendars, and the rate | The clock; the rates offered follow the scale (ARCHITECTURE 3.2) |
| Speed | In Fly only: your speed as a multiple of the speed of light | ARCHITECTURE 6.6 |

The store behind the HUD is written at most ten times a second (ARCHITECTURE 6.1). The HUD never causes a frame to be drawn.

### 3.2 Where you are

One line. It is built from the anchor, by fixed patterns. Each pattern is an i18n key with slots.

| You are | Pattern | Example |
|---|---|---|
| Standing at a named site | "On ⟨world⟩, ⟨site⟩" | "On Mars, Jezero crater" (the example of UNIVERSE-PLAN) |
| Standing at an unnamed place | "On ⟨world⟩, ⟨latitude⟩ ⟨longitude⟩" | "On the Moon, 0° N 0° E" |
| Orbiting a body, close | "⟨distance⟩ above ⟨world⟩" | "400 km above the Earth" |
| Inside a planet's system | "⟨distance⟩ from ⟨planet⟩" | "1.2 million km from Jupiter" |
| Inside the Solar System, near nothing | "⟨distance in AU⟩ from the Sun" | "100 AU from the Sun" |
| Among the stars | "⟨light-years⟩ from the Sun, toward ⟨constellation⟩" | "4.32 light-years from the Sun, toward ⟨constellation⟩" |
| Outside the Galaxy's disc | "⟨light-years⟩ above the plane of the Milky Way" | "3,000 light-years above the plane of the Milky Way" |
| Riding a beam | "On a beam of light, ⟨time⟩ after leaving ⟨source⟩" | "On a beam of light, 3.07 minutes after leaving the Sun" |

The examples show the pattern. Only two of their numbers are facts, and both are computed: Alpha Centauri at 4.32 light-years `[J4-acen-ly]`, and sunlight reaching Mercury's distance after 3.07 minutes on the date of Journey 1 `[J1-Mercury]`. The constellation in "toward ⟨constellation⟩" is the one the direction from the Sun to you falls in, by the constellation boundaries the ephemeris already uses.

Units follow the distance, so the number stays between 1 and 1,000 where it can: metres, kilometres, AU, light-years. Hebrew and English use the same units.

### 3.3 The thread home

**What it is.** A thin gold line from the hilltop near Jerusalem to you. Beside the HUD's "Home" it shows two numbers: how far, and how long light takes.

**One device, two uses.** In the lessons the Thread runs from the witness's eye to the Moon (STORYBOARDS 1.2). Outside the lessons it runs from the same eye to you. It is the same gold, the same width, the same idea: it ties the hilltop to whatever you are attending to. When a lesson ends on the Moon and the learner stays there, the Thread they followed up is the Thread that leads home.

**What it reads.** All computed:

| Where you are | The Thread says | Id |
|---|---|---|
| On the Moon | 1.26 light-seconds | `[J1-Moon]` |
| On Mars, 12 September 2026 | 1.787 AU · 14.9 light-minutes | `[J3-mars-earth-dist]` `[J3-mars-lighttime]` |
| Beside Voyager 1, 8 December 2026 | 24.03 light-hours | `[J1-Voyager]` |
| At Alpha Centauri | 4.32 light-years | `[J1-AlphaCen]` |
| At the centre of the Galaxy | 26,700 light-years (the app's model value) | `[J6-centre-ly]` |

**Behaviour.**

- When home is in view, the line ends on it with a small gold ring.
- When home is behind you, a gold arrow sits on the edge of the screen and points the short way round.
- On the hilltop itself the Thread has no length. The HUD says "Home".
- Tapping the Thread or the "Home" line opens its menu (section 2.3).
- The Thread is drawn at the same instant as everything else. With light-time set to "as you would see it", it ends where you see the Earth, not where the Earth is, and the label adds "as seen".
- It is hidden in the Calculator.

### 3.4 The scale ladder

**What it is.** A vertical strip of rungs along the edge. Each rung is a size, named by a thing the learner has met. It is "Powers of ten" made into a control.

**Two markers.**

- A **bright bar** shows the scale of your view: the power of ten of your distance to your anchor, in metres. This is the "Scale" value of ARCHITECTURE 6.6.
- A **gold tick** shows how far you are from home: the power of ten of the Thread's length.

Standing on Mars the bright bar is at the bottom, beside "a person". The gold tick is high, beside "Earth to Sun". The gap between them is the feeling of being a person a long way from home.

**The rungs.** All computed.

| Rung | Size | Power of ten | Id | Lights up in |
|---|---|---|---|---|
| A person | 1.7 m | 0.2 | `[LAD-person]` | U1 |
| The Earth's width | 1.28 × 10⁷ m | 7.1 | `[LAD-earth]` | U1 |
| Earth to Moon | 3.85 × 10⁸ m | 8.6 | `[LAD-moon-orbit]` | U1 |
| Earth to Sun | 1.5 × 10¹¹ m | 11.2 | `[LAD-au]` | U1 |
| Sun to Neptune | 4.51 × 10¹² m | 12.7 | `[LAD-neptune]` | U1 |
| One light-day | 2.59 × 10¹³ m | 13.4 | `[LAD-lightday]` | U2 |
| Sun to Alpha Centauri | 4.09 × 10¹⁶ m | 16.6 | `[LAD-acen]` | U3 |
| Nine in ten naked-eye stars are nearer than this | 1.01 × 10¹⁹ m | 19.0 | `[LAD-eye]` | U3 |
| Sun to the centre of the Galaxy | 2.53 × 10²⁰ m | 20.4 | `[LAD-centre]` | U4 |
| The nearest large galaxy; the cosmic web; the observable universe | not computed yet | — | section 7 | U4 |

**Behaviour.**

- A rung is lit only when the layer behind it is drawn. A rung with nothing behind it would be a promise the app cannot keep (ARCHITECTURE 1.2, row 1).
- Tapping a lit rung flies to that scale, keeping your anchor where it can.
- **Hold to climb.** Pressing and holding the top or bottom of the ladder moves you up or down it in one unbroken flight. Letting go stops you where you are. This is the Pull-back of STORYBOARDS 1.2, in the learner's hand.
- The offered clock rates follow the bright bar: seconds and minutes near a surface, days and months inside a planet's system, years in the Solar System (ARCHITECTURE 3.2). Among the stars the clock rates are replaced by the deep-time dial.

### 3.5 The honesty tag

- One tag, top corner, opposite "where you are". It is text with a small shape, never colour alone.
- It shows the weakest of what is on screen, in this order: Real data, Real data (approximate), Model, Illustration.
- **Tapping it lists what set it**, weakest first: "Illustration: the sky's colour near the horizon. Model: Phobos (place along its orbit is approximate). Real data: everything else."
- "The Rambam's calculation" is a separate tag. It appears beside the main tag whenever a number or a mark from the Rambam's reckoning is on screen. It is never merged with the others.
- A Journey may not set the tag. A Journey's file may **assert** the tag it expects for a beat. If the engine computes a different one, the build fails. So a beat that claims "Real data" cannot quietly contain a Model.

### 3.6 Your eyes

One line, bottom edge: "Your eyes are set for: sunlit ground. Stars fainter than magnitude 1 are hidden." Beside it, the button **Shade your eyes** (הצל על העיניים), which leaves the brightest single source out, as a raised hand does. Both are defined in ARCHITECTURE 5.5. The magnitude in the sentence is computed each time; the "1" above is only the example that section gives.

This line answers the most common question in every space picture: "Why are there no stars?"

### 3.7 Speed

In Fly the HUD shows speed as a multiple of the speed of light: "0.02 c", "1 c", "3,000 c". Above 1 c the tag becomes "Illustration: faster than light". The ride on a beam is fixed at 1 c exactly.

### 3.8 Small screens and reduced motion

- On a narrow phone the ladder folds to its two markers and the two nearest rungs. A tap unfolds it.
- "Eyes" and "speed" share one line; speed wins while you are moving.
- With "reduce motion" on, the gold arrow does not pulse and the ladder's bar jumps instead of sliding.

### 3.9 Tests

- `whereAmI` is table-driven: one row per pattern above, in both languages.
- `ladderMarkers(observer, jd)` returns the two powers of ten; its test uses the rungs above as fixed points.
- The tag test builds scenes from lists of things and checks the weakest wins.
- An end-to-end test stands on the Moon and reads "1.26" in the Home line `[J1-Moon]`.

## 4. The eight features

These are the eight features of UNIVERSE-PLAN section 2.1, in its order. Each has the same five lines: what the learner does, what the app does, why it lands, when it ships, and what CI checks.

### 4.1 Stand here (עמוד כאן)

| | |
|---|---|
| **You do** | Tap a world and choose "Look from here", or tap a spot on its globe and choose "Land here". Then look around by dragging. |
| **The app does** | Puts your eye 1.7 m above that spot `[LAD-person]`, turning with the world. The sky is that world's sky at the clock's instant. The HUD names the place. |
| **Moving about** | You do not walk. A small globe of the world sits in a corner with a mark where you stand. Tap the globe to stand somewhere else. One more button: **Follow the sunrise line**, which carries you along the edge of day so the Sun stays on your horizon. |
| **Why it lands** | The first look up from another world is the moment the app is for. On Mars the Sun is two thirds as wide as at home: 20.98′ against 31.97′ `[J3-sun-Mars]` `[J3-sun-Earth]`. Nobody has to be told. They see it. |
| **Phase** | U1 on the Earth. U2 on every world with a rotation model. |
| **Checks** | The Sun's width from each world `[J3-sun-*]`; the eye height; a test that the horizon is level and that the point the sky turns about stays put while the clock runs. |

Changes from the plan: walking is replaced by the globe (a phone has no good way to walk a planet, and a planet is too big to walk). "Float at the cloud tops" replaces landing on the four giants. Both are in ARCHITECTURE 1.2, row 8.

### 4.2 The sky from there (השמיים משם)

| | |
|---|---|
| **You do** | Go anywhere: another planet, another star, a point in empty space. Look around. Switch **Home sky** on or off. |
| **The app does** | Draws every star and planet where it would stand from that place, with the brightness it would have there. With "Home sky" on, the constellation lines of home stay as faint ghosts, and the real stars slide away from them. |
| **Why it lands** | The ghosts make the change visible. Without them a changed sky is just another sky. |
| **Phase** | U2 inside the Solar System. U3 among the stars. |
| **Checks** | Below. |

**A correction to the plan.** UNIVERSE-PLAN says that from 20 light-years away Orion is unrecognisable. The numbers do not support that. Orion's seven bright stars lie between 252 and 1,977 light-years from us `[J5-depth]`. They are far, so a short trip barely moves them:

| Sideways step | Largest change in the angle between any two of the seven | Id |
|---|---|---|
| 4.32 light-years (the distance of Alpha Centauri) | 0.5° | `[J5-side-4.32]` |
| 20 light-years | 2.2° | `[J5-side-20]` |
| 100 light-years | 9.9° | `[J5-side-100]` |
| 500 light-years | 40.8° | `[J5-side-500]` |

The belt of Orion is 2.74° long `[J5-belt]`. So at 20 light-years the figure has shifted by less than its own belt.

What does change on a short trip is the **near** stars. At Alpha Centauri, Sirius has moved 27.0° across the sky `[J4-sirius-shift]`. From home it stands 27.1° from Betelgeuse; from there, 1.4° `[J4-sirius-betelgeuse]`. Orion is whole, and it has gained a brilliant new star at its shoulder. And the Sun has become a star in Cassiopeia `[J4-sun-in]`.

That is a better lesson than the one the plan hoped for: **the nearest stars are the ones that move.** Journeys 4 and 5 are built on it.

### 4.3 The thread home (החוט הביתה)

| | |
|---|---|
| **You do** | Nothing. It is always there. Tap it to go home, or to ask what time it is at home. |
| **The app does** | Draws the gold line to the hilltop and shows its length and light-time (section 3.3). |
| **Why it lands** | Nobody is ever lost. And the light-time number, seen again and again at every scale, quietly teaches the size of things. |
| **Phase** | U1. |
| **Checks** | The table of section 3.3. A test that the line ends on Jerusalem's place on the turning Earth, not on the Earth's centre. |

### 4.4 Light takes time (לאור לוקח זמן)

| | |
|---|---|
| **You do** | Flip one switch: **As it is now** / **As you would see it**. Or choose "Ride along" on a beam of light. |
| **The app does** | In "as you would see it", draws each body where it was when the light now reaching you left it (ARCHITECTURE 3.3). Each body keeps a faint **echo**: a ghost at the place where it is now. A label gives the gap between the two as a time. |
| **Why it lands** | The echo. One switch and the whole sky splits in two, a little for the Moon, more for the planets. Looking is always looking back. |
| **Phase** | U2. |
| **Checks** | The Moon is seen 1.26 seconds late `[J1-Moon]`. Sunlight takes 499.005 seconds to cross one AU, which is 8 minutes 19 seconds `[J1-AU]`. From Mars on 12 September 2026 the Earth is seen 14.9 minutes late `[J3-mars-lighttime]`. The switch never changes the clock or any number in the Calculator (ARCHITECTURE 3.3). |

Two small corrections to the plan. It gives the Sun's light 8 minutes 20 seconds to reach the Earth; at one AU it is 8 minutes 19 seconds. It gives Neptune "about 4 hours"; on the date of Journey 1 it is 248.86 minutes, which is 4 hours 9 minutes `[J1-Neptune]`.

### 4.5 A calendar anywhere (לוח שנה בכל מקום)

Section 5.

### 4.6 Same motion, other eyes (אותה תנועה, עיניים אחרות)

| | |
|---|---|
| **You do** | Switch a trail on for a planet. Then press **Swap eyes** to stand somewhere else. |
| **The app does** | Draws the planet's path as seen from where you stand. The trail is computed from the ephemeris, not recorded, so it is there at once, forwards and backwards in time (ARCHITECTURE 6.3). On "Swap eyes" the same months of motion are redrawn from the new place while you watch. |
| **Why it lands** | The backward loop of a planet is an old puzzle. Here it comes undone in one tap. |
| **Phase** | U2. |
| **Checks** | Below. |

The scene, computed. Start on the hilltop on 12 September 2026 and trail Mars for 400 days.

| What you see | Value | Id |
|---|---|---|
| Mars stops and turns backward along the zodiac | 10 January 2027 | `[F6-mars-loop]` |
| The Earth overtakes Mars | 19 February 2027 | `[F6-mars-opposition]` |
| Mars turns forward again | 1 April 2027 | `[F6-mars-loop]` |
| How far it went backward, and for how long | 19.5° in 81 days | `[F6-mars-loop-size]` |
| Days in the same 400 on which Mars moves backward as seen from the Sun | 0 | `[F6-mars-helio]` |

"Swap eyes" to the Sun and the loop opens into a plain curve. The overtaking sits in the middle of the loop. The learner can say why before the narration does: we pass Mars on the inside lane.

This is the "Two models, one sky" switch of Lesson 3, freed from the lesson (ARCHITECTURE section 8).

### 4.7 Instruments (מכשירים)

Five instruments. Four are overlays; the telescope is the field of view (ARCHITECTURE 6.3).

| Instrument | You do | The app shows | A computed example | Phase |
|---|---|---|---|---|
| **Telescope** (טלסקופ) | Pinch, or turn the wheel, with "telescope" on | A narrower view. Fainter stars appear, because that is what a telescope does. | Narrowing the view 10 times gains 5 magnitudes; 100 times gains 10 `[F7-telescope]` | U2 |
| **Ruler** (סרגל) | "Measure from here" on one thing, tap another | The angle between them from where you stand, and the distance between them | Betelgeuse to Rigel: 18.6° from home `[J5-orion-height]`. The Earth and the Moon seen from Mars on 12 September 2026: 4.6′ apart `[J3-mars-earth-moon-sep]` | U2 |
| **Trails** (שובלים) | "Trail" on a body | Its path from your anchor | Section 4.6 | U2 |
| **Shadow cones** (חרוטי צל) | Switch on near any world | The dark cone and the half-dark cone behind it | 8 April 2024: the Moon's dark cone was 374,196 km long and the Earth was 359,803 km away, so its tip reached the ground `[J2-se-umbra-len]` `[J2-se-moon-dist]` | U2 |
| **Star card** (כרטיס כוכב) | "Card" on a star | Distance, how old its light is, colour, temperature, brightness from here and from home | Sirius: 8.6 light-years; colour index 0.009; about 10,010 K; magnitude −1.44 from home `[F7-sirius-card]`. The Sun on the same card: colour index 0.656, about 5,757 K `[F7-sun-card]` | U3 |

Each instrument carries its own tag. A ruler between two Real-data bodies is Real data. A ruler to a moon from the fitted table is Model.

### 4.8 Powers of ten (חזקות של עשר)

| | |
|---|---|
| **You do** | Hold the top of the scale ladder. |
| **The app does** | Pulls back from where you stand in one unbroken move, rung by rung (section 3.4). At each rung it slows, and one line names the size. Let go and you stay there. Hold the bottom and you fall back in along the Thread. |
| **Why it lands** | The learner sets the pace. The film "Powers of Ten" is watched; this is held. |
| **Phase** | U1 for the rungs that exist. Complete in U4, where it is the gate of ARCHITECTURE 12.5: one unbroken flight from the hilltop to the cosmic web and back. |
| **Checks** | Every rung's size `[LAD-*]`. A test that the flight never cuts: the observer's place is continuous across every change of frame (ARCHITECTURE test T-F5). |

One sentence per rung, all from computed sizes: from a person (10⁰·² m) to the width of the Earth (10⁷·¹) to the Moon's orbit (10⁸·⁶) to the Sun (10¹¹·²) to Neptune (10¹²·⁷) to one day of light (10¹³·⁴) to the nearest star (10¹⁶·⁶) to the reach of the naked eye (10¹⁹·⁰) to the centre of the Galaxy (10²⁰·⁴).

## 5. A calendar anywhere

### 5.1 The idea

Every world has three clocks.

| Clock | What turns | On Earth we call it |
|---|---|---|
| The spin | The world, under its sun | The day |
| The moon | A moon, through its phases | The month |
| The orbit | The world, round its sun | The year |

The three never divide evenly. A calendar is the craft of making them meet anyway. The nineteen-year cycle is the Earth's answer for the Moon and the Sun. Other worlds have the same problem with other numbers, and so they have other answers. Seeing those answers is the fastest way to see that ours is an answer at all.

### 5.2 The panel "Months and years here"

Opened from the tap menu on any world, or from the HUD while standing on one.

1. **Three rings**, one inside the other, turning at the clock's rate: day, month, year. They are the three clocks, live.
2. **One sentence:** "In one year here there are ⟨N⟩ days and ⟨M⟩ months."
3. **Make them meet.** A slider: "years in a cycle". A bar shows what is left over after that many years, when whole months are fitted into them. The bar shrinks and grows as you slide. The best cycles snap. For the Earth, 19 glows gold.
4. **Compare with home.** A switch that puts the Earth's row beside this world's.
5. **Pick a moon**, where a world has several.
6. **A fixed line at the foot:** "This is arithmetic. It is not halacha. The Torah's calendar belongs to one sky." (wording for the reviewer, section 8)

Part 3 is the calendar designer of Lesson 7, beat 5, given another world's two numbers. It is the same code: the calendar lab of `packages/physics` (ARCHITECTURE 7.5). For the Earth its answer must equal vector `CYC-02`.

A world with no moon (Mercury, Venus) shows two rings and says: "No moon. No month."

### 5.3 How the numbers are computed

| Quantity | Rule |
|---|---|
| Day | Sunrise to sunrise, from the NSSDC fact sheet |
| Year | The year of the seasons (the tropical year) where NSSDC gives one; for Pluto it gives none, so the year round the stars stands in |
| Month | New moon to new moon as seen from the planet: `synodic_period(moon's trip round the planet, planet's year round the stars)`, SPEC-SKY section 11 |
| Best cycles | The continued-fraction steps of (year ÷ month): each is the best fit for its size |
| Left over | (years × year) − (months × month), in Earth days. Plus: the months fall short, and a leap month is owed. Minus: the months run over. |

Three moons circle backwards: Titania, Triton and Charon. Their orbits are tilted 97.8°, 130.2° and 112.9° to the plane of the planets `[CA-retrograde]`. For them the month is shorter than the moon's trip round the planet, and SPEC-SKY 11 gives the form of the rule to use.

All periods are long-run averages. The moons' periods come from the fitted table of SPEC-SKY section 10, so every month here carries the tag Model.

### 5.4 Each world's days, months and years

| World and moon | Year (Earth days) | Day (hours) | Days in a year | Month (Earth days) | Month (local days) | Months in a year | Id |
|---|---|---|---|---|---|---|---|
| **Earth** and the Moon | 365.242 | 24.0 | 365.24 | 29.5306 | 29.531 | 12.368 | `[CA-Earth-Moon]` |
| **Mars** and Phobos | 686.972 | 24.66 | 668.59 | 0.3191 | 0.311 | 2,153.124 | `[CA-Mars-Phobos]` |
| **Mars** and Deimos | 686.972 | 24.66 | 668.59 | 1.2648 | 1.231 | 543.162 | `[CA-Mars-Deimos]` |
| **Jupiter** and Io | 4,330.595 | 9.926 | 10,471.02 | 1.7699 | 4.279 | 2,446.857 | `[CA-Jupiter-Io]` |
| **Jupiter** and Ganymede | 4,330.595 | 9.926 | 10,471.02 | 7.1664 | 17.328 | 604.293 | `[CA-Jupiter-Ganymede]` |
| **Jupiter** and Callisto | 4,330.595 | 9.926 | 10,471.02 | 16.7536 | 40.509 | 258.488 | `[CA-Jupiter-Callisto]` |
| **Saturn** and Titan | 10,746.94 | 10.656 | 24,204.82 | 15.9691 | 35.966 | 672.982 | `[CA-Saturn-Titan]` |
| **Uranus** and Titania | 30,588.74 | 17.24 | 42,582.93 | 8.7034 | 12.116 | 3,514.574 | `[CA-Uranus-Titania]` |
| **Neptune** and Triton | 59,799.9 | 16.11 | 89,087.37 | 5.8762 | 8.754 | 10,176.702 | `[CA-Neptune-Triton]` |
| **Pluto** and Charon | 90,560.0 | 153.282 | 14,179.36 | 6.3868 | 1.0 | 14,179.308 | `[CA-Pluto-Charon]` |

Worlds where the day is the strange one:

| World | Year (Earth days) | Day, sunrise to sunrise (Earth days) | Days in a year | Id |
|---|---|---|---|---|
| Mercury | 87.969 | 175.94 | 0.5 | `[CA-Mercury]` |
| Venus | 224.701 | 116.75 | 1.925 | `[CA-Venus]` |
| The Moon, as a world | 365.242 | 29.530589 | 12.3683 | `[CA-Moon]` |

### 5.5 Each world's best leap cycles

Months to years, with what is left over in Earth days. The script gives six steps for each world; the table shows the ones a calendar-maker would use.

| World and moon | First steps: months in years (left over) | Id |
|---|---|---|
| **Earth** and the Moon | 12 in 1 (+10.8751) · 37 in 3 (+3.0948) · 99 in 8 (−1.5907) · 136 in 11 (+1.504) · **235 in 19 (−0.0867)** | `[CA-Earth-Moon-cycles]` |
| Mars and Phobos | 2,153 in 1 (+0.0397) · 17,225 in 8 (−0.0014) | `[CA-Mars-Phobos-cycles]` |
| Mars and Deimos | 543 in 1 (+0.2046) · 3,259 in 6 (−0.0373) · 16,838 in 31 (+0.0182) | `[CA-Mars-Deimos-cycles]` |
| Jupiter and Io | 2,447 in 1 (−0.2535) · 17,128 in 7 (−0.0048) | `[CA-Jupiter-Io-cycles]` |
| Jupiter and Ganymede | 604 in 1 (+2.0971) · 1,813 in 3 (−0.8752) · 4,230 in 7 (+0.3468) | `[CA-Jupiter-Ganymede-cycles]` |
| Jupiter and Callisto | 258 in 1 (+8.179) · 517 in 2 (−0.3955) · 10,598 in 41 (+0.269) | `[CA-Jupiter-Callisto-cycles]` |
| Saturn and Titan | 672 in 1 (+15.6885) · 673 in 1 (−0.2806) · 37,687 in 56 (+0.2533) | `[CA-Saturn-Titan-cycles]` |
| Uranus and Titania | 3,514 in 1 (+4.9966) · 7,029 in 2 (+1.2898) · 24,602 in 7 (+0.1625) | `[CA-Uranus-Titania-cycles]` |
| Neptune and Triton | 10,177 in 1 (−1.7494) · 30,530 in 3 (+0.6281) · 101,767 in 10 (+0.1349) | `[CA-Neptune-Triton-cycles]` |
| Pluto and Charon | 14,179 in 1 (+1.9654) · 42,538 in 3 (−0.4907) · 184,331 in 13 (+0.0025) | `[CA-Pluto-Charon-cycles]` |

Days to years, for a calendar of the Sun alone:

| World | First steps: days in years (left over, Earth days) | Id |
|---|---|---|
| Earth | 365 in 1 (+0.2422) · 1,461 in 4 (−0.0312) · 12,053 in 33 (−0.0074) · 46,751 in 128 (+0.0016) | `[CA-Earth-days-cycles]` |
| Mars | 669 in 1 (−0.4171) · 1,337 in 2 (+0.1932) · 3,343 in 5 (−0.0307) | `[CA-Mars-days-cycles]` |

### 5.6 What each world teaches

One sentence each. These are the lines the panel shows under the rings.

| World | The lesson in it | Ids |
|---|---|---|
| **Earth** | Twelve months fall 10.8751 days short of a year. Nineteen years hold 235 months with 0.0867 of a day left over, about two hours. With the Rambam's month of 29.530594 days it is 2.11 hours. | `[CA-Earth-Moon-cycles]` `[CA-Earth-rambam]` |
| **Earth, days only** | 1,461 days in 4 years is a year of 365¼ days. That is the year of Shmuel, used for Birkat HaChamah (Lesson 9). The next steps are finer. | `[CA-Earth-days-cycles]` |
| **Mars, Phobos** | A month shorter than a day: 0.311 of a Mars day. There are 2,153 of them in a year. A month you cannot count by days cannot carry a calendar. | `[CA-Mars-Phobos]` |
| **Mars, Deimos** | A month of 1.231 Mars days. Six Mars years hold 3,259 months to within 0.0373 of a day. The fit is good. The month is too short to live by. | `[CA-Mars-Deimos]` `[CA-Mars-Deimos-cycles]` |
| **Mars, days only** | 668.59 days in a year. A Mars calendar needs leap days, as ours does: 3,343 days in 5 years fits to 0.0307 of a day. | `[CA-Mars-days-cycles]` |
| **Jupiter** | Three big moons, three months, none of them fitting the year. And they keep step with each other instead (Journey 3). | `[CA-Jupiter-*]` |
| **Saturn, Titan** | 672.982 months in a year. Call it 673 and the months run over by 0.2806 of a day in one Saturn year, which is 29.45 of ours. Titan nearly has what the Earth lacks: a year that is a whole number of months. (Titan circles Saturn in 15.945 days; from new moon to new moon is 15.9691.) | `[CA-Saturn-Titan]` `[CA-Saturn-Titan-cycles]` `[CA-Titan-days]` `[J3-year-Saturn]` |
| **Uranus, Titania** | The planet lies on its side, and the moon's orbit stands almost upright to the planet's path round the Sun: 97.8°. "Month" is only an average here. | `[CA-retrograde]` `[J3-tilt-uranus]` |
| **Neptune, Triton** | A large moon that orbits against its planet's turn (retrograde). Its month is shorter than its orbit. | `[CA-Neptune-Triton]` |
| **Pluto, Charon** | The month is exactly one day. Pluto turns once in 6.3872 days and Charon circles once in 6.3872 days. From the side that faces it, Charon hangs in one place in the sky and never sets. On Pluto there is no month to count. | `[CA-Pluto-lock]` `[CA-Pluto-Charon]` |
| **Mercury** | The day is two years long. | `[CA-Mercury]` |
| **Venus** | Fewer than two days in a year. | `[CA-Venus]` |
| **The Moon** | The Moon's day is our month: 29.530589 Earth days from sunrise to sunrise. A year holds 12.3683 of them. So a calendar kept on the Moon by days has exactly our problem, and exactly our answer: 235 days in 19 years. | `[CA-Moon]` `[CA-Earth-Moon-cycles]` |

The last row is the hinge of the whole section. It is where "a calendar anywhere" hands over to "the molad seen from the Moon".

### 5.7 The full Earth, seen from the Moon at the molad

The set piece. It is beat 3 of Journey 2, and it can also be reached from the panel on the Moon by the button **Show me the molad from here**.

Stand on the Moon, in the middle of the side that faces the Earth. (The numbers below are computed from the Moon's centre; from the ground the Earth is slightly nearer and wider.) Set the clock to the molad of Tishrei 5787. In the fixed calendar that molad is `54776713303` chalakim (ARCHITECTURE 7.6), which is 11 September 2026 at 18:38 UT `[J2-molad-civil]`.

| What you see | Value | Id |
|---|---|---|
| The Earth, lit | 99.47% | `[J2-earth-lit]` |
| The Moon, lit, seen from the hilltop at that moment | 0.53% | `[J2-moon-lit]` |
| The two together | 100.0% | `[J2-sum]` |
| The Earth's width in the Moon's sky | 1.927° | `[J2-earth-diam]` |
| The Moon's width in our sky that evening | 0.525° | `[J2-moon-diam]` |
| The Earth is wider by | 3.67 times; 13.5 times the area | `[J2-width-ratio]` `[J2-area-ratio]` |
| The Earth's brightness | magnitude −16.95 | `[J2-earth-mag]` |
| Earthlight on the ground at your feet | 15.31 lux | `[J2-earth-lux]` |
| Full moonlight on the ground at home | 0.31 lux | `[J2-moon-lux]` |
| The full Earth is brighter than the full Moon by | 48.8 times | `[J2-ratio]` |
| The Moon's distance from the Sun in our sky at that moment | 8.36° | `[J2-elong]` |

**The two phases always add up to a whole.** When the Moon is new for us, the Earth is full for the Moon. When we see a thin crescent, the Moon sees an Earth with a thin slice missing. The witness on the hilltop and a watcher on the Moon are looking at one fact from its two ends.

**The molad is not the true new Moon.** That month the true new Moon came at 03:27 UT, 15.18 hours before the molad `[J2-true-new]` `[J2-molad-minus-new]`. At the true new Moon the Earth was 99.98% lit and the Moon passed 1.68° from the centre of the Sun `[J2-new-earth-lit]` `[J2-new-elong]`. The molad is the average; the sky runs early or late around it (Lesson 2).

**The two evenings after it,** 20 minutes after sunset in Jerusalem, which is the instant the Calculator is pinned to:

| Evening that begins | Instant (UT) | Hours since the true new Moon | Moon from Sun | Moon lit | Earth lit, from the Moon | The Rambam's reckoning | Ids |
|---|---|---|---|---|---|---|---|
| 1 Tishrei 5787 | 11 Sep 2026, 16:10 | 12.7 | 7.09° | 0.38% | 99.62% | First longitude 7° 02′. Not visible, by the quick rule. | `[J2-eve-5787-7-1]` `[J2-rambam-5787-7-1]` |
| 2 Tishrei 5787 | 12 Sep 2026, 16:08 | 36.7 | 19.43° | 2.86% | 97.15% | First longitude 19° 13′; arc of vision 9° 13′. Visible. | `[J2-eve-5787-7-2]` `[J2-rambam-5787-7-2]` |

The modern angle and the Rambam's first longitude are different quantities, measured in different ways, and they sit within a quarter of a degree of each other on both evenings. Both are shown, each with its own tag.

Tags for this scene: the Earth and Moon are Real data. The brightness of the Earth is Model (SPEC-SKY section 5). The grey of the lunar ground under earthlight is Illustration.

### 5.8 Checks

| Statement | Engine call | Id |
|---|---|---|
| Each world's month | `sky.synodicPeriod` with the body table | `[CA-⟨world⟩-⟨moon⟩]` |
| Each world's cycles | `physics.calendarLab(year, month)` | `[CA-⟨world⟩-⟨moon⟩-cycles]` |
| The Earth's cycles equal the vector | `physics.calendarLab` against `CYC-02` | `CYC-02` |
| The molad of Tishrei 5787 | `calendar.molad(5787, 0)` equals `54776713303` | `[J2-molad-jd]` |
| Phases from the Moon | `sky.phaseAngleDeg`, then (1 + cos) ÷ 2 | `[J2-earth-lit]` `[J2-moon-lit]` |
| Brightness of the Earth and the Moon | `sky.planetMagnitude("Earth", …)`, `sky.moonMagnitude`, `sky.magnitudeToLux` | `[J2-earth-mag]` `[J2-earth-lux]` `[J2-moon-lux]` |
| The Rambam's verdict on the two evenings | `calendar.visibility` | `[J2-rambam-*]` |

## 6. The seven Journeys

Same beat tables as STORYBOARDS. "Camera and time" says where the observer is and what the clock does; in the lesson file it becomes an `ObserverCue` and a `TimeCue` (ARCHITECTURE 7.6). Every Journey starts and ends on the hilltop near Jerusalem.

| # | Journey | Hebrew (draft) | Phase | Minutes | The surprise |
|---|---|---|---|---|---|
| 1 | Ride a beam of light | רוכבים על קרן אור | U2 | 5 | You never see the sky as it is |
| 2 | The molad seen from the Moon | המולד במבט מהלבנה | U2 | 7 | When the Moon is new for us, the Earth is full for the Moon |
| 3 | Grand tour of the planets | מסע בין כוכבי הלכת | U2 | 7 | Every world has a day and a year; the month is the rare one |
| 4 | The Sun as a star | השמש ככוכב | U3 | 6 | Far enough away, the Sun joins someone else's constellation |
| 5 | Orion falls apart | אוריון מתפרק | U3 | 6 | It takes hundreds of light-years, and the near stars give the game away first |
| 6 | Inside the Milky Way | בתוך שביל החלב | U4 | 6 | Every star you have ever seen is in a small bubble around home |
| 7 | Where the galaxies hide | היכן מסתתרות הגלקסיות | U4 | 6 | The map of the universe has a hole shaped like our own Galaxy |

### Journey 1 — Ride a beam of light (רוכבים על קרן אור)

**Aha:** You never see the sky as it is. You see each thing as it was, and each at its own "was".

**The date:** the planets stand where they stood on 4 October 2021, the day the light-times below were computed for. *Real data* for the places. *Illustration* for the ride itself: at the speed of light the view would be distorted, and that is not drawn.

| Beat | Camera and time | The learner | Narration, in outline |
|---|---|---|---|
| 1 | Hilltop. The Sun is on the horizon. | **Guess first:** "Is the Sun where you see it?" Taps yes or no. | Light is fast and the Sun is far. The light in your eye left the Sun 8 minutes and 19 seconds ago. |
| 2 | Up to the Sun. "Ride along" on one beam aimed at the Earth. Speed reads 1 c. A stopwatch runs. | Chooses the pace: real time, or sixty times faster. Looks around while riding. | Nothing can travel faster than this. Watch how long nothing happens. |
| 3 | The beam crosses Mercury's distance at 3.07 minutes and Venus's at 6.06. | Taps each marker as it passes. | Three minutes to Mercury's road. Six to Venus's. Most of the trip crosses empty space. |
| 4 | Arrival. The last stretch, from the Moon's distance to the ground, takes 1.26 seconds. The Earth's whole width would take 42.6 thousandths of a second. | Watches the hilltop rush up. | The sunset you see is this light, 8 minutes and 19 seconds old. |
| 5 | Back at the Sun. Eight beams wait, one aimed at each planet. | **Guess first:** "How long until the last one lands?" 8 minutes, 4 hours, or 4 days. Then fires them and runs the clock. | See the table below. The last beam reaches Neptune after 4 hours and 9 minutes. |
| 6 | Hilltop again. The switch "As you would see it" turns on. Each body gets its echo. | Flips the switch back and forth. | The Moon you see is 1.26 seconds old. Everything else is older. Looking is always looking back. |
| 7 | Out along the Thread to Voyager 1 on 8 December 2026. Then the ladder shows the nearest star. | Reads the Thread: 24.03 light-hours. | The farthest thing people have made is one day of light away. The nearest star is 4.32 years of light away. |
| 8 | Back down the Thread to the hilltop, 20 minutes after sunset. | | The witnesses told the court what they saw. What they saw was already a moment old. The calendar was built on seeing. |

**The race of beat 5** (minutes after leaving the Sun, 4 October 2021):

| Mercury | Venus | Earth | Mars | Jupiter | Saturn | Uranus | Neptune |
|---|---|---|---|---|---|---|---|
| 3.07 | 6.06 | 8.32 | 13.58 | 41.69 | 82.65 | 164.13 | 248.86 |

**Sources:** SPEC-SKY section 6 (light-time). **Hands on:** "The Moon's light is 1.26 seconds old. What does the Earth look like from there?"

**Checks:** the eight light-times `[J1-Mercury]` `[J1-Venus]` `[J1-Earth]` `[J1-Mars]` `[J1-Jupiter]` `[J1-Saturn]` `[J1-Uranus]` `[J1-Neptune]`; one AU in 499.005 seconds `[J1-AU]`; Moon to Earth 1.2616 seconds, vector `LT-05` `[J1-Moon]`; the Earth's width in 42.6 milliseconds `[J1-EarthWidth]`; Voyager 1 at 24.0321 light-hours on 8 December 2026, vector `LT-04` `[J1-Voyager]`; one light-day is 173.14 AU `[J1-lightday]`; Alpha Centauri at 4.32 light-years `[J1-AlphaCen]`. The tag asserted for beats 2 to 4 is Illustration.

### Journey 2 — The molad seen from the Moon (המולד במבט מהלבנה)

**Aha:** When the Moon is new for us, the Earth is full for the Moon. The first crescent is the first sliver missing from a full Earth.

**The month:** Tishrei 5787, September 2026. *Real data*, with *The Rambam's calculation* beside it in beats 1 and 8.

| Beat | Camera and time | The learner | Narration, in outline |
|---|---|---|---|
| 1 | Hilltop, the evening that begins 1 Tishrei 5787, 20 minutes after sunset. The Moon is 7.09° from the Sun and 0.38% lit. | Searches the western sky. | It is Rosh Hashanah by the fixed calendar. Can you find the Moon? By the Rambam's reckoning it cannot be seen tonight. |
| 2 | The Thread appears, pointing at a Moon that cannot be seen. Fly up it. "Look from here": stand on the Moon, facing the Earth. The clock moves to the molad, 18:38 UT. | **Guess first:** "What will the Earth look like?" A thin crescent, a half, or full. | You could not see the Moon from the hill. Turn around and look at the hill. |
| 3 | The Earth, 99.47% lit, 1.927° wide. Beside it, a small picture of the Moon as the hilltop sees it: 0.53% lit. | Drags the day back and forth. The two pictures change together. | The two always add up to a whole. A new Moon for us is a full Earth for the Moon. |
| 4 | The ground at your feet, lit by the Earth. A light meter: 15.31 lux here, 0.31 lux under a full Moon at home. | Presses "Shade your eyes" against the Earth, then lets go. | The full Earth is 48.8 times as bright as our full Moon. From the hill, this is the grey glow inside the crescent. |
| 5 | Time runs fast. The Sun crosses the Moon's sky once in 29.53 days. The Earth stays where it is and only rocks: about 8° east and west, about 7° north and south. | Runs a month. Taps the Earth: the Thread finds Jerusalem turning past. | On the Moon the day is the month. The Earth never rises and never sets. It turns, and shows its phases. |
| 6 | Back to that month's true new Moon, 03:27 UT, 15.18 hours before the molad. The Earth is 99.98% lit. | Steps between the true new Moon and the molad. | The molad is the average meeting of Sun and Moon. The sky ran 15 hours early this month. |
| 7 | Two eclipses, seen from here. 14 March 2025: the Earth covers the Sun. 8 April 2024: a small dark spot crosses the Earth. Shadow cones on. | Scrubs each. | An eclipse of the Moon is an eclipse of the Sun, seen from the Moon. An eclipse of the Sun is a dot of shadow, seen from the Moon. |
| 8 | Down the Thread to the hilltop, the next evening: the Moon is 19.43° from the Sun, 2.86% lit, and by the Rambam's reckoning it will be seen. Then the Rambam's own evening, 2 Iyar 4938: 1.09% lit, with the Earth 98.91% lit above it. | Looks up. Finds it. | The witnesses were not looking for something new. They were looking for the first sliver gone from a full Earth. |

**Sources:** Rambam 6:1 (the molad as the meeting of Sun and Moon), 6:3 (the month), chapter 17 (the limits of seeing). **Hands on:** "By the reckoning, a Moon 12.7 hours old is not seen and a Moon 36.7 hours old is. Is it age that decides?" (Lesson 3 answers: no.)

**Checks:** everything in the tables of section 5.7; libration over the following year, longitude −7.93° to +7.68° and latitude −6.81° to +6.87° `[J2-libration-lon]` `[J2-libration-lat]`; the Moon's day `[CA-Moon]`; the Sun's width that evening, 0.531° `[J2-sun-diam]`. Lunar eclipse of 14 March 2025 from the Moon: the Earth's disc has radius 0.910°, the Sun's 0.267°, their centres are 0.316° apart, so the Sun is wholly covered `[J2-le-earth-radius]` `[J2-le-sun-radius]` `[J2-le-sep]` `[J2-le-covered]`. Solar eclipse of 8 April 2024: the Moon's dark cone is 374,196 km long, the Earth 359,803 km away; the spot is about 193 km wide and 1.9′ across as seen from the Moon `[J2-se-umbra-len]` `[J2-se-moon-dist]` `[J2-se-umbra-width]` `[J2-se-spot-angle]`. The Rambam's evening: 20 April 1178 (Julian), 16:35 UT; the Moon 11.98° from the Sun; first longitude 11° 27′, arc of vision 11° 11′, visible `[J2-example-civil]` `[J2-example-elong]` `[J2-example-moon-lit]` `[J2-example-earth-lit]` `[J2-rambam-4938-2-2]`.

Notes for the builder. Sizes and phases are computed from the Moon's centre; from the ground on the near side the Earth is slightly nearer and wider, and the checks use the centre. The width of the eclipse spot is rough: the script ignores how far the shadow's axis passes from the Earth's centre. In beat 7 the ring of red light round the eclipsed Earth comes out of the `scattering` air only in a view close to the Earth; from the Moon's distance it is under a pixel and is not seen, and the eclipsed Moon's red stays decision S11's numbers. No close view is added now; if one is added later, it comes with a test that shows the ring.

### Journey 3 — Grand tour of the planets (מסע בין כוכבי הלכת)

**Aha:** Every world has a day and a year. A month you can count by is the rare thing, and we have one.

**The Sun from each stop** (at the world's mean distance):

| From | Width of the Sun | Sunlight, in full Moons | Id |
|---|---|---|---|
| Mercury | 82.6′ | 2,718,998 | `[J3-sun-Mercury]` |
| Venus | 44.2′ | 778,693 | `[J3-sun-Venus]` |
| Earth | 31.97′ | 407,427 | `[J3-sun-Earth]` |
| Mars | 20.98′ | 175,468 | `[J3-sun-Mars]` |
| Jupiter | 6.14′ | 15,046 | `[J3-sun-Jupiter]` |
| Saturn | 3.34′ | 4,446 | `[J3-sun-Saturn]` |
| Uranus | 1.67′ | 1,109 | `[J3-sun-Uranus]` |
| Neptune | 1.06′ | 447 | `[J3-sun-Neptune]` |
| Pluto | 0.81′ | 265 | `[J3-sun-Pluto]` |

*Real data* for the planets. *Model* for every moon.

| Beat | Camera and time | The learner | Narration, in outline |
|---|---|---|---|
| 1 | Hilltop, the day of the molad of Tishrei 5787. A ruler is laid across the Sun: 0.531°. Then across the Moon, drawn in outline: 0.525°. | Measures both. | Here the Sun and the Moon are the same width. Keep that in mind. Now compare the other worlds. |
| 2 | Stand on Mercury. The Sun is 82.6′ wide. Time runs. | **Guess first:** "Which is longer here, a day or a year?" Then runs the clock. | The year is 88 days. The day, from sunrise to sunrise, is 176. Here the day is two years long. |
| 3 | Stand on Mars. The Sun is 20.98′ wide. The telescope finds the Earth: on 12 September 2026 the Earth and the Moon are 4.6′ apart. The Thread reads 14.9 light-minutes. | Uses the telescope and the ruler on home. | From here our whole story is two points of light. At its best the Earth shines at magnitude −2.5. |
| 4 | Still on Mars. Phobos rises in the west and crosses the sky. It circles Mars in 7.65 hours, faster than Mars turns. | Opens "Months and years here". Runs a night. | Phobos comes round every 11.11 hours. There are 2,153 of its months in a year. Nobody could keep a calendar by that. |
| 5 | Above Jupiter's pole. The Sun is 6.14′ wide. Io, Europa and Ganymede circle below. A counter ticks: four laps, two laps, one lap. | Runs the clock and watches the counter. | These moons do not keep step with the Sun. They keep step with each other: two to one, and two to one again. |
| 6 | Saturn, with Titan. The Sun is 3.34′ wide. The year is 29.45 of ours. | Opens "Months and years here" and slides the cycle bar. | Titan gives Saturn 672.98 months in a year. Almost a whole number. Almost no leap months. The Earth's Moon gives no such fit. |
| 7 | Uranus, lying on its side: tilted 97.77°, against the Earth's 23.44° and Mars's 25.19°. Its year is 84.01 of ours. | Runs a year and watches where the Sun goes. | Tilt makes the seasons. Here the tilt is almost everything. |
| 8 | Neptune, then Pluto. | **Guess first:** "At Neptune the Sun is…" too faint to see, like a bright star, or hundreds of full Moons. | The Sun is 1.06′ wide and still as bright as 447 full Moons. Neptune's year is 164.79 of ours. On Pluto the month and the day are the same. |
| 9 | Home. The hilltop at the molad. | | A day you can live by. A month of 29½ days, long enough to count, short enough for twelve in a year. A Sun and a Moon the same width. The Torah calls them the two great lights. |

**Sources:** Bereshit 1:14–16 (the lights, for signs and seasons, days and years); SPEC-SKY sections 5, 10 and 11. **Hands on:** "Nine suns of nine sizes. How far away must you go before ours is only a star?"

**Checks:** the table above; Mercury's day and year `[CA-Mercury]`; the Earth at its brightest from Mars, magnitude −2.549 on 30 July 2005 `[J3-earth-from-mars]`; Mars to Earth 1.787 AU, 4.6′, 14.9 minutes `[J3-mars-earth-dist]` `[J3-mars-earth-moon-sep]` `[J3-mars-lighttime]`; Phobos's period 7.65 hours and 11.11 hours from rise to rise; Deimos 131.4 hours from rise to rise `[J3-phobos-period]` `[J3-phobos-rise]` `[J3-deimos-rise]`; Europa's period over Io's 2.0073, Ganymede's over Europa's 2.0147 `[J3-io-europa]`; Io's daily motion, less three times Europa's, plus twice Ganymede's, leaves 0.0° out of Io's 203.49° a day `[J3-laplace]`; Titan `[CA-Saturn-Titan]`; years `[J3-year-Mars]` `[J3-year-Jupiter]` `[J3-year-Saturn]` `[J3-year-Uranus]` `[J3-year-Neptune]`; tilts `[J3-tilt-uranus]` `[J3-tilt-earth-mars]`; Pluto `[CA-Pluto-lock]`; the widths of the Sun and Moon at home `[J2-sun-diam]` `[J2-moon-diam]`.

Note. The rise-to-rise times of Phobos and Deimos come from their periods and the length of the Mars day alone. They are for a watcher on the equator and ignore the size of Mars.

### Journey 4 — The Sun as a star (השמש ככוכב)

**Aha:** The Sun is a star seen from close by. Go far enough and it takes its place in someone else's constellation.

*Real data* for the stars' places and brightness (no dust is modelled, SPEC-SKY decision S5). The flight is *Illustration: faster than light*.

| Beat | Camera and time | The learner | Narration, in outline |
|---|---|---|---|
| 1 | Hilltop at noon. A meter on the Sun reads magnitude −26.74. | **Guess first:** "How far before the Sun is just one more star?" To Neptune, a thousand times as far as the Earth, or nearly two light-years. | Every star is a sun. So how far must we go before our Sun is a star? |
| 2 | Fly straight out, holding the ladder. The meter falls: −19.35 at Neptune's distance, −16.74 at 100 AU, −11.74 at 1,000 AU, −6.74 at 10,000 AU. | Holds to climb. Lets go to stop and look. | Ten times as far, five magnitudes fainter. Every time. |
| 3 | Stop at 1.82 light-years. The Sun and Sirius are marked. Both read −1.44. | Taps one, then the other. | Here the Sun is exactly as bright as Sirius looks from home. We are not yet halfway to the nearest star. |
| 4 | Arrive at Alpha Centauri, 4.32 light-years out. "Home sky" is on. Look back. | Finds the Sun: magnitude +0.44, in Cassiopeia. | There is home. One more star in Cassiopeia. Nothing marks it as special. |
| 5 | Turn round. Sirius has moved 27.0° and now stands 1.4° from Betelgeuse. The rest of Orion has moved less than 0.5°. | Switches "Home sky" on and off. | The near stars jump. The far ones stay. That is how distance shows. |
| 6 | The Thread reads 4.32 light-years. "As you would see it" turns on. | Taps the Thread: "What time is it at home?" | Look home on 1 Tishrei 5787 and you see the light of Iyar 5782. From here, home is always four years and four months ago. |
| 7 | On to Sirius: the Sun is +1.94, in Hercules. Then out to 70.4 light-years: the Sun reaches magnitude 6.5 and fades from sight. | Watches the Sun go out. | Seventy light-years. Beyond this no eye could find the Sun at all. |
| 8 | Back down the Thread. Hilltop at noon. | | Shnat hachamah, the year of the Sun, is one lap round this one star. From seventy light-years away, nobody could see that the star is there. |

**Sources:** SPEC-SKY sections 3 and 4. **Hands on:** "The Sun moved into Cassiopeia. Did Cassiopeia itself change?"

**Checks:** the Sun's magnitude at 1, 30.07, 100, 1,000 and 10,000 AU `[J4-sun-1]` `[J4-sun-30.07]` `[J4-sun-100]` `[J4-sun-1000]` `[J4-sun-10000]`; as bright as Sirius at 0.557 parsecs, 1.82 light-years `[J4-as-sirius]`; Alpha Centauri at 4.32 light-years `[J4-acen-ly]`; the Sun from there, +0.441, vector `STAR-02`, in Cassiopeia at right ascension 2.66 h, declination +60.8° `[J4-sun-from-acen]` `[J4-sun-in]`; Sirius from there, magnitude −1.22, in Orion, moved 27.0°, and 1.4° from Betelgeuse against 27.1° from home `[J4-sirius-from-acen]` `[J4-sirius-in]` `[J4-sirius-shift]` `[J4-sirius-betelgeuse]`; Orion's own change at that distance `[J5-side-4.32]`; the light seen there on 12 September 2026 left home on 17 May 2022, 17 Iyar 5782 `[J4-seen-date]`; the Sun from Sirius, +1.936, vector `STAR-06`, in Hercules `[J4-sun-from-sirius]` `[J4-sun-in-from-sirius]`; the Sun at magnitude 6.5 at 21.6 parsecs, 70.4 light-years `[J4-limit]`.

Note on beat 6. The date moves by 3.65 days for each hundredth of a light-year in the star's distance. So the narration names the month, not the day.

### Journey 5 — Orion falls apart (אוריון מתפרק)

**Aha:** A constellation is not a thing. It is a view, from one place, in one age. It takes hundreds of light-years to break Orion, and the near stars give the game away long before.

*Real data* for today's places. *Model* under the deep-time dial.

| Beat | Camera and time | The learner | Narration, in outline |
|---|---|---|---|
| 1 | Hilltop, a winter night. Orion stands in the south. The ruler reads 18.6° from Betelgeuse to Rigel, and 2.74° along the belt. | **Guess first:** "How far must you travel before Orion looks wrong?" To the nearest star, 20 light-years, or hundreds of light-years. | Seven bright stars that we join into one figure. Is the figure really there? |
| 2 | Step sideways, with "Home sky" on. A slider sets the distance. A readout shows the largest change in the figure. | Slides: 4.32 light-years, 20, 100, 500. | At the nearest star, half a degree. At twenty light-years, two degrees. Orion will not break. Why not? |
| 3 | Swing round and see Orion from the side. Seven markers on a line of distance. | Taps each star for its card. | Because they are far, and not together. The nearest is 252 light-years away. The farthest, 1,977. The belt's middle star is more than twice as far as its neighbours. |
| 4 | Keep sliding: 100 light-years, 9.9°. 500 light-years, 40.8°. The ghost of Orion hangs where it was; the stars have left it. | Slides to 500. | Now it is gone. Orion was never a thing. It was a view from home. |
| 5 | The Big Dipper, from the side. Five stars sit between 80 and 86 light-years. Alkaid is at 104, Dubhe at 123. | Steps 100 light-years sideways: it changes by 11.2°. | This one is closer. Five of its stars are almost the same distance from us. The two ends are not. |
| 6 | Home again. The deep-time dial turns 100,000 years forward. The planets are hidden. The Dipper's lines bend. | Turns the dial. | Stay home and wait, and it breaks anyway. From Dubhe to Alkaid is 25.7° tonight. In a hundred thousand years, 27.2°. |
| 7 | Hilltop, tonight. The twelve mazalot along the Sun's road light up, one by one. | | The mazalot are a view too: from this place, in this age. The calendar is kept by the Sun and the Moon. The stars are the backdrop, and the backdrop is ours alone. |

**Orion's seven stars** (HYG v4.1):

| Star | Bellatrix | Betelgeuse | Saiph | Mintaka | Alnitak | Rigel | Alnilam |
|---|---|---|---|---|---|---|---|
| Light-years | 252 | 498 | 647 | 692 | 736 | 863 | 1,977 |

**Sources:** SPEC-SKY section 3 (stars from anywhere, and through time). **Hands on:** "If every figure in the sky is a view from home, how much of the Galaxy does home really see?"

**Checks:** the seven distances `[J5-dist-Bellatrix]` `[J5-dist-Betelgeuse]` `[J5-dist-Saiph]` `[J5-dist-Mintaka]` `[J5-dist-Alnitak]` `[J5-dist-Rigel]` `[J5-dist-Alnilam]`; nearest, farthest and their ratio of 7.8 `[J5-depth]`; the ruler `[J5-orion-height]` `[J5-belt]`; the four sideways steps `[J5-side-4.32]` `[J5-side-20]` `[J5-side-100]` `[J5-side-500]`; the Dipper's seven distances, Merak 80, Megrez 81, Alioth 83, Phecda 83, Mizar 86, Alkaid 104, Dubhe 123 light-years `[J5-dipper-dist-*]`; its change after 100 light-years `[J5-dipper-100]`; Dubhe to Alkaid, 25.709° now and 27.177° in 100,000 years, vector `MOT-04` `[J5-dipper-time]`. The tag asserted for beat 6 is Model.

Note. A step of 1,000 light-years changes Orion by 41.0° `[J5-side-1000]`, hardly more than 500 does. By then the observer is among the stars of the figure, and "the figure" has no meaning. The slider stops at 500.

### Journey 6 — Inside the Milky Way (בתוך שביל החלב)

**Aha:** Every star you have ever seen with your own eyes is in a small bubble around home. The Galaxy is everything else.

*Real data* for the stars. *Model* for the shape of the Milky Way and for the distance to its centre.

| Beat | Camera and time | The learner | Narration, in outline |
|---|---|---|---|
| 1 | Hilltop, a dark summer night. The Milky Way crosses the sky. | **Guess first:** "The stars you can see with your eyes: how far do they reach?" Across the Galaxy, halfway to its centre, or a twentieth of the way. | On a dark night you can see a few thousand stars. How much of the Galaxy is that? |
| 2 | Rise slowly. Only the naked-eye stars are lit: 8,714 with a measured distance. A sphere grows around home. | Slides the sphere's size. A counter shows the share inside. | Half of them are within 396 light-years. Nine in ten are within 1,069. |
| 3 | Pull back until the centre of the Galaxy is in view. The Thread reads 26,700 light-years. The bubble is a dot on it. | Holds the ladder to climb. | The centre is 26,700 light-years away. Your bubble reaches four hundredths of the way. Everything the eye has ever seen is that dot. |
| 4 | Back on the hilltop. The centre is marked: in Sagittarius, 5.54° south of the Sun's road. A year runs. | Runs the year. Stops when the Sun passes the mark. | Once a year the Sun passes the centre of the Galaxy in our sky. In 2026 that is 19 December, 9 Tevet. |
| 5 | Up out of the disc, far enough to see the whole of it. Home is marked. | Looks down. Taps the tag. | Nobody has seen this. No ship has left the disc. This picture is built from measurements made inside it. The tag says Model. |
| 6 | Deep time runs. The Sun creeps along its own orbit round the centre. | Turns the dial to its end. | The Sun has a year too. It is far longer than this dial can turn. |
| 7 | Down the Thread. Hilltop, the same dark night. | | The year is the Earth's lap round the Sun. The Sun has its own lap. The hilltop rides on both, and counts by the nearer one. |

**Sources:** SPEC-SKY section 3; ARCHITECTURE 4.1 (the distance to the centre used by the frame tree). **Hands on:** "The Milky Way wraps all the way round the sky. What is behind it?"

**Checks:** the count `[J6-eye-count]`; the three shares, 396, 1,069 and 2,434 light-years `[J6-eye-50]` `[J6-eye-90]` `[J6-eye-99]`; the centre at 26,700 light-years `[J6-centre-ly]`; the bubble as 4.0% of that `[J6-eye-share]`; the centre in Sagittarius at ecliptic longitude 266.84°, latitude −5.54° `[J6-centre-in]` `[J6-centre-ecl]` `[J6-sun-miss]`; the Sun's longitude equals the centre's (267.22° by the equinox of the date) on 19 December 2026 at 03:15 UT, 9 Tevet 5787 `[J6-sun-at-centre]`. The tag asserted for beats 5 and 6 is Model.

Note on beat 6. The length of the Sun's lap round the Galaxy is not computed in this file (section 7). The beat states no number until one is sourced and checked.

**As built in U4** (content/journeys/j6-milky-way). Eight beats: beat 4's date is its own beat ("date"), so the answer shows after the clock is stopped. Beat 2's sphere is drawn at the nine-in-ten radius (LAD-eye) and is not a slider. Beat 4 watches from beside the Earth, on its night side, not from the hilltop: a year run at a day a second on the hilltop flashes day and night once a second. Beat 6 now states the lap, about 200 million years `[J6-lap]`, and how far the dial's 200,000 years move the Sun, 0.35° `[J6-dial]` (SPEC-SKY 17.2, Model). The engine tags beat 5 Model, as asserted; beat 6 it tags Illustration, because stars carried 200,000 years along straight lines are an Illustration past 100,000 years (STATUS, U4-A7). The places out in the Galaxy are computed (apps/web world/farPlaces.ts), not typed.

### Journey 7 — Where the galaxies hide (היכן מסתתרות הגלקסיות)

**Aha:** The map of the universe has a hole in it, and the hole has the shape of our own Galaxy. We map everything else through the gaps in home.

*Real data* for the galaxies that are drawn. The empty stripe is left empty and labelled.

| Beat | Camera and time | The learner | Narration, in outline |
|---|---|---|---|
| 1 | Hilltop. Three lines are drawn on the sky: the horizon, the Sun's road, the middle of the Milky Way. | Switches each on and off. | The Milky Way is tilted 60° to the Sun's road. The two cross where the Sun stands at midsummer and midwinter. |
| 2 | Pull back, out past the Galaxy. The Milky Way layer is switched off. Galaxies come on as dots, all round. An empty stripe runs through them. | **Guess first:** "Why is the stripe empty?" No galaxies there, something is in the way, or nobody has looked. | Galaxies in every direction. Except one stripe. |
| 3 | The Milky Way layer comes back on, seen from home. It lies exactly on the stripe. | Fades the layer in and out. | Something is in the way. It is us. Our own Galaxy hides whatever lies behind it. |
| 4 | Fly out and turn. In depth the missing part is a disc that is thin at home and thickens outward. Seen edge-on it is two wedges with their points at home. | Orbits the map. | The hole points at us from every side. It is the shadow of home on our own map. |
| 5 | Home again. Look straight out of the disc, toward Coma Berenices, where the view is clearest. Then at a field on the Milky Way. | Counts the galaxies in each field with the telescope. | Look where the Milky Way is not, and the universe opens. |
| 6 | The stripe, close up. Its label reads "Not mapped here". | Taps the tag. | The app draws only the galaxies its catalogues list. It will not paint in the ones nobody has listed. |
| 7 | Hilltop, evening. The Moon's road joins the three lines. | | The horizon makes the day. The Sun's road makes the year. The Moon's road makes the month. The Milky Way measures nothing here. It only shows where home is. |

**Sources:** ARCHITECTURE section 9 (the galaxy catalogues) and 12.5 (the zone left empty and labelled). **Hands on:** the last pull-back of Lesson 10, or the Sandbox.

**Checks:** the tilt of 60.19° between the plane of the Galaxy and the plane of the planets `[J7-plane-tilt]`; the crossings at ecliptic longitudes 90.02° and 270.02°, in the coordinates of the year 2000 `[J7-crossings]`; the Galaxy's north pole in Coma Berenices `[J7-pole-in]`. The galaxy counts of beats 2 and 5 are not in this file; they are computed from the catalogues when U4 builds them, and become checks then (section 7).

**As built in U4** (content/journeys/j7-galaxies-hide). Eight beats: beat 5 is two, the field at the pole and the field on the plane. The counts are checks on the galaxies drawn (apps/web/public/data/galaxies): within 10° of the mid-line lie 2,927 of them, 3.3%, in 17.4% of the sky `[J7-band]`; within 5° of the Galaxy's north pole, 717 `[J7-field-pole]`; within 5° of the mid-line at galactic longitude 90°, in Cygnus `[J7-field-plane-in]`, 1 `[J7-field-plane]`. Beat 1 draws the two lines with the Milky Way and does not yet offer switches for each; beat 5 states the counts rather than asking the learner to count with the telescope.

## 7. What this file could not compute

Stated plainly, so nobody mistakes a gap for a fact.

| What | Why not | What happens instead |
|---|---|---|
| The length of the Sun's lap round the Galaxy (Journey 6, beat 6) | Needs the Sun's speed round the centre. No value was read from a source in this session. | The beat states no number. U4 sources the speed, adds it to SPEC-SKY with a vector, and then the narration may quote it. **Done in U4:** Bland-Hawthorn & Gerhard (2016), about 200 million years (SPEC-SKY 17.2, GAL-09 … 12). |
| The far rungs of the ladder: the nearest large galaxy, the cosmic web, the observable universe | No distance for them was computed or read. | The rungs stay dark until U4 computes them from the Local Group table and the catalogues. |
| How many galaxies lie inside and outside the Milky Way's stripe (Journey 7) | The catalogues were not downloaded in this session. | A build-time check, `catalog.countInBand`, written in U4. |
| Which constellation "toward ⟨constellation⟩" names for any given place | It is computed live. No example value is asserted here. | A test of `whereAmI` with fixed directions. |
| The pole of the Galaxy, right ascension 192.85948°, declination +27.12825° | Typed into the script from memory as the standard definition. It was not read from a source. | Every `J7-` number depends on it. U4 must confirm it against the published definition before Journey 7 ships. **Done in U4:** confirmed against the Hipparcos Catalogue's definition as ERFA gives it (SPEC-SKY 17.1, GAL-01 … 08); the `J7-` numbers stand. |
| The width of the Moon's shadow on the Earth, 193 km `[J2-se-umbra-width]` | A rough figure. The script ignores how far the axis of the shadow passes from the Earth's centre. | The check's tolerance is wide. `sky.shadowAt` gives the true figure in U2, and the JSON is regenerated. |
| Where Jezero crater is | Its coordinates were not looked up. | The site table of U2 needs a source for every named site. |
| The size of the Earth's ring of sunset light during a lunar eclipse | It depends on the air. | Comes out of the `scattering` air, tagged Model, only in a view close to the Earth; from the Moon's distance it is under a pixel and is not seen. The eclipsed Moon's red stays decision S11's numbers. No number stated. |
| Whether the Earth is an evening or a morning star from Mars on 12 September 2026 | Not computed. | The narration of Journey 3 does not say which. |

Also to know:

- **Tropical years.** NSSDC lists none for Pluto. Its year round the stars stands in. The rows for Mercury and Venus in section 5.4 also give the year round the stars; the two kinds of year differ there by less than 0.01 of a day.
- **The Moon's sidereal month** (27.321662 days) and the Earth's year lengths are the inputs of vector `CYC-01`.
- **The rise-to-rise times on Mars** assume a watcher on the equator and a moon on a circle.
- **4 October 2021** has no meaning for the calendar. It is the date the light-times of Journey 1 were computed for. Any date would do; the numbers would change a little.

## 8. Points for the owner and the reviewer

### 8.1 Where this file departs from UNIVERSE-PLAN

ARCHITECTURE section 1.2 lists the departures in the engine. These are the departures in the design.

| # | UNIVERSE-PLAN says | This file says | Why |
|---|---|---|---|
| 1 | "From 20 light-years away Orion is unrecognisable" | At 20 light-years Orion changes by 2.2°. It takes about 500. What changes at once is the near stars: Sirius moves 27.0° on the way to Alpha Centauri. | The numbers (section 4.2). The true story is the better lesson. |
| 2 | The Sun's light reaches the Earth in 8 minutes 20 seconds; Neptune in about 4 hours | 8 minutes 19 seconds at one AU; 4 hours 9 minutes on the Journey's date | Computed `[J1-AU]` `[J1-Neptune]` |
| 3 | Tap menu: Fly to, Orbit, Land, Look from here, Ride along | Those five, plus Measure, Trail, Card, "Months and years here" and "Take me home". Greyed actions say why. | One menu for everything is simpler than a menu plus toolbars. |
| 4 | Land on any world | The four giants offer "Float at the cloud tops" | They have no ground. |
| 5 | Walking on a world | A globe in the corner to tap, and "Follow the sunrise line" | ARCHITECTURE 1.2, row 8 |
| 6 | (not in the plan) | **Guess first**: a tap before every reveal | A learner who has guessed looks harder at the answer. |
| 7 | (not in the plan) | **Ghosts**: the home constellation lines under "The sky from there"; the echo of each body under "Light takes time" | A change is only visible beside what it changed from. |
| 8 | One marker on the scale ladder | Two: the scale of your view, and how far you are from home | Standing on Mars is small and far at once. One marker cannot say both. |
| 9 | "A calendar anywhere": months, years, best leap cycle | The same, plus leap-day cycles, the worlds with no moon, and the Moon as a world | The Moon's own calendar has our 19-year cycle in it. That ties the feature to the rest of the app. |
| 10 | Seven Journeys, as a list | The same seven, in the same order; each now starts and ends on the hilltop | The one idea of STORYBOARDS 1.1 |
| 11 | Journey 7 shows where the galaxies hide | It also shows the hole from outside, as wedges pointing at home, and refuses to fill it | It is true, it is striking, and it is the honesty rule made visible. |

### 8.2 For the owner to decide

1. **The line at the foot of the calendar panel** (section 5.2, part 6). Is "This is arithmetic. It is not halacha." the right sentence, and should it be there at all?
2. **Journey 2, beats 1 and 8.** They show the Rambam's verdict for two evenings of Tishrei 5787 next to a sky the learner is searching. Is that the right use of the Calculator's numbers outside the Calculator?
3. **Journey 3, beat 9.** It quotes "the two great lights" (Bereshit 1:16) beside a measurement. Keep, reword or drop?
4. **Journey 5, beat 7.** It calls the mazalot "a view from this place, in this age". The lessons use the mazalot as the Rambam does. Is the sentence acceptable?
5. **Hebrew names.** All the Hebrew in this file is a draft. In particular: אוריון or כסיל for Orion; הצל על העיניים for "Shade your eyes"; קח אותי הביתה for "Take me home".
6. **"Float at the cloud tops".** An invented platform, tagged Illustration. Keep it, or offer only Orbit at the giants?
7. **How long a ride on a beam may last.** Real time is 8 minutes 19 seconds of nothing, which is the point. The design offers real time or sixty times faster. Is real time worth offering?

### 8.3 For the reviewer of the teaching

1. Section 5.7 and Journey 2, beat 6: the molad described as "the average meeting of Sun and Moon", with the true new Moon 15.18 hours earlier that month. This leans on the same convention as STORYBOARDS section 5, point 1 (the molad in Jerusalem mean time).
2. Journey 1, beat 8, and Journey 2, beat 8: what the witnesses "were looking for". Tone.
3. Journey 4, beat 8: "nobody could see that the star is there". Tone.
4. Journey 7, beat 7: three roads and what each "makes".

### 8.4 What the builder must not do

- Do not type a number into a Journey file. Cite the id; the build reads the JSON.
- Do not set the honesty tag by hand. Assert it, and let the build fail if the engine disagrees.
- Do not add a rung, a site or a world to the menus before the layer behind it draws.
- Do not let any action of the tap menu write the clock while the Calculator holds it.
