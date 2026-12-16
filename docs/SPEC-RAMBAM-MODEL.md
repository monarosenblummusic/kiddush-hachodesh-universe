# SPEC-RAMBAM-MODEL — the geometry behind the Rambam's tables

Spec version 1.0 · 16 December 2026 · for `packages/rambam-model` (Rambam section, phases R1–R4) · Status: **draft, awaiting the owner's review and the Fable audit of phase R0**.

This file does for `packages/rambam-model` what `SPEC-RAMBAM.md` does for `packages/calendar`. It fixes the frame, the sizes, the formulas, the tolerances and the test vectors of the circles the Rambam section draws.

| File | What it is |
|---|---|
| `docs/reference/rambam_model_ref.py` | Every formula below, in plain Python (standard library only). It reads the calendar's values from `rambam_ref.py` and changes nothing there. |
| `docs/reference/rambam-model-vectors.json` | The fits, the sweep and eleven evenings, written by that script. The same bytes on every run (`--check` proves it). |

The TypeScript must reproduce every float in the JSON within `tolerances.vector_abs` (1e-6) and every integer exactly. Never change a value in the JSON to make a test pass. Stop and flag it in `STATUS.md`.

**The one rule that governs this package.** `packages/calendar` computes; `packages/rambam-model` draws. Every number shown on screen as the Rambam's is an integer taken from `packages/calendar`. Nothing computed here in floating point is ever shown as his figure, rounded into his figure, or fed back into his calculation. This package does not touch `packages/calendar`, `SPEC-RAMBAM.md`, `rambam_ref.py`, `rambam-vectors.json` or the Calculator.

## 0. How this spec was checked

- The Rambam's statements cited here were read on 16 December 2026 in the Hebrew Wikisource text of Hilchot Kiddush HaChodesh and Yesodei HaTorah (chapter and halacha as divided there; Sefaria's two Hebrew versions have the same number of halachot in every chapter). Section 12 lists where `RAMBAM-SECTION-PLAN.md` cited a different halacha.
- Every formula is in `rambam_model_ref.py`. The script builds the vectors, asserts each fit and each closure against its tolerance, and asserts that every calendar arc turns by exactly the calendar's figure.
- The calendar values used here were compared with the frozen `rambam-vectors.json` for the evenings B1, B3, B4, B5, B8, B10, B12, B15 and B16. They agree.
- The sizes in section 2.2 (Ptolemy's three sizes for the Moon; until 16 December 2026 also al-Battani's eccentricity of the Sun, now taken from table 13:4) were **written from memory and not read in an opened source in this session**. Their agreement with the Rambam's tables is measured in section 10 and does not depend on that memory: the eccentricity that fits table 13:4 best is 2;04,54, nine seconds of a part from al-Battani's. Section 13 lists what must be read in a source before R1 closes.
- Which passage of the Peirush, the Ralbach or Sefer HaTechunah states each mechanism was not established here. That is the work of `content/sources/` and `docs/R0-SOURCES-REPORT.md`. Section 9.3 gives the rule that keeps a chip from naming a sefer before its passage is recorded.

## 1. Conventions

### 1.1 Numbers and units

| Item | Rule |
|---|---|
| Numbers | float64 for geometry. Integers from the calendar stay integers and are passed through untouched. |
| Lengths | **Parts.** The reference radius of each construction is 60 parts, as in the sources. The Sun's construction and the Moon's are each in their own parts; their relative size is not given in these chapters (section 7.2). |
| Angles out | Degrees, float64. |
| Angles in | The calendar's units: arcseconds (integer), and thirds for `apogee` and `sunCourse` (1″ = 60 thirds). `deg(a) = a / 3600`; `deg(thirds) = thirds / 216000`. |
| `wrap360(x)` | `x mod 360`, never negative. |
| `wrap180(x)` | `((x + 180) mod 360) − 180`, in [−180, 180). |
| `u(θ)` | The unit vector `(cos θ, sin θ)`. |
| `atan2` | Every direction of a point is `wrap360(atan2(y, x))`. |
| Pure | No imports except `packages/calendar`. No three, React or DOM. No clock reads. Same input, same output. |

Sexagesimal sizes are written `a;b,c` = a + b/60 + c/3600.

### 1.2 The frame

- The origin **E** is the centre of the Earth. The plane `z = 0` is the plane of the Sun's circle (the circle through the middle of the mazalot).
- The x axis points to the start of mazal Taleh, the point from which the Rambam counts (11:7). Longitude grows counter-clockwise as seen from the north, in the order of the mazalot (11:9). The y axis points to the start of Sartan (90°). The z axis points north of the Sun's circle.
- A longitude λ is the direction `u(λ)` from E. The circle of the mazalot is a circle about E; its drawn radius is the app's choice and carries no meaning.
- Mapping to the screen (which way is up, mirroring for the page) belongs to `apps/web`. This package returns mathematical coordinates only.

### 1.3 Inputs

The package takes its inputs from these exports of `packages/calendar` (file `rambam.ts`), by these exact names:

| Export | Used for |
|---|---|
| `visibilityForN(n)`, `visibility(y, m, d)` → `VisibilityResult` | Every evening's figures |
| `meanPositions(n)` → `{ meanSun, apogee, meanMoon, meanCourse, meanNode }` | `meanNode` on evenings whose status is not `OK` (the result omits it there) |
| `daysFromEpoch(y, m, d)`, `EPOCH_EDAY` | The section's day count |
| `SUN_EQ`, `MOON_EQ`, `LATITUDE`, `COURSE_ADD`, `equation(table, c)` | The fit tests; the Rambam's equation for a dragged course (section 9.4) |
| `DEG`, `MIN`, `FULL` | Unit constants |

Fields of `VisibilityResult` read by this package: `N`, `status`, `meanSun`, `apogee` (thirds), `sunCourse` (thirds), `sunEq`, `trueSun`, `trueSunMin`, `meanMoon` (after the seasonal adjustment), `meanCourse`, `elong`, `dblElong` when `status` is `OK` or the elongation is too large (whenever `visibilityForN` returns it; R0 audit B1), and, when `status` is `OK`: `courseAdd` (whole degrees), `correctCourse`, `moonEq`, `trueMoon`, `trueMoonMin`, `meanNode`, `node`, `nodeMin`, `latCourse`, `lat1`, `long1`, `long2`, `lat2`, `long3`, `adj4`, `long4`, `geo`, `arc`.

Note on time. The calendar's `meanMoon` is the mean Moon at the time of sighting (14:5–6); `meanSun`, `meanCourse` and the node are the values for the start of the night. The Rambam combines them as they are, and so does every arc here.

## 2. Sizes, and the rule for what is drawn

### 2.1 What the Rambam states

| Place | Statement | What it allows this package to draw |
|---|---|---|
| 11:13–15 | Each body moves evenly in its own sphere; the sphere surrounds the world, "ואין הארץ באמצעו"; measured in the sphere of the mazalot, whose centre is the Earth, the motion is uneven; the even motion is the mean, the motion in the mazalot the true | An eccentric circle; the mean and the true place |
| 12:2 | A point of the Sun's sphere at which the Sun is highest above the Earth, the govah; it moves "בכל שבעים שנה בקירוב מעלה אחת" | The far point of the eccentric, and its motion |
| 13:1–4 | Course = mean Sun less govah; the equation is subtracted below 180° and added above; the table (13:4) | The course as an angle at the circle's centre |
| 14:1 | The Moon goes round "בגלגל קטן שאינו מקיף את העולם"; the small sphere goes round "בגלגל גדול המקיף את העולם" | A small circle whose centre is carried round the Earth |
| 15:1–3 | The double elongation; the degrees added to the course; the correct course | The quantities. No mechanism. |
| 15:4–6 | The Moon's equation; the table (15:6) | The equation as an angle at the Earth |
| 16:1 | The Moon's circle is inclined to the Sun's, half north and half south; they meet at the head and the tail; the head moves evenly backward through the mazalot | A tilted circle and its two crossing points |
| 16:9 | The latitude never exceeds 5° | The tilt |
| 17:1–14 | The first longitude and latitude; the change of sight; the Moon's circuit; the third and fourth longitudes; the share of the land's latitude; the arc of vision | Each as a named length. No construction. |
| 11:17; 14:6; 19:6 | Jerusalem lies about 32° north; the calculation is for about a third of an hour after sunset; the Sun's circle is inclined to the equator by about 23½° | The three inputs of the horizon picture (section 6) |
| Yesodei HaTorah 3:1–5 | Nine spheres; each of the eight is divided into many; small spheres that do not surround the Earth | The 3D view's shells (section 7) |

### 2.2 Sizes

| Name | Value | Parts | Source | Stated by the Rambam? |
|---|---|---|---|---|
| `SUN_ECC` | 2;04,54 | 2.0816666… | The Rambam's table 13:4: the size, to a second of a part, whose worst difference from the table is least (section 10.1; owner's decision, 16 December 2026) | No: it is taken from his table |
| `MOON_EPI` | 5;15 | 5.25 | Almagest IV–V | No |
| `MOON_OFFSET` | 10;19 | 10.316666… | Almagest V | No |
| `MOON_DEFERENT` | 49;41 | 49.683333… | Almagest V (49;41 + 10;19 = 60) | No |
| `MOON_TABLE_DISTANCE` | 58;36 | 58.6 | **Fitted here** to table 15:6 (section 4.2). No source gives it. | No |
| `TILT` | 5° | — | 16:9 | Yes |
| `OBLIQUITY` | 23°30′ | — | 19:6 ("בקירוב") | Yes |
| `LATITUDE_DEG` | 32° | — | 11:17 ("בכמו ל״ב מעלות") | Yes |
| `SIGHTING_TURN` | 5° | — | A third of an hour (14:6) of a turn of 360° in 24 hours | Derived |

Ptolemy (2nd century) is an ancient author. (Al-Battani, died 929, is no longer named: the Sun's size comes from the Rambam's table.) Naming them on a chip is within the owner's rule that only authors older than 100 years appear in the app.

### 2.3 The drawing rule: arcs carry the calendar's figures; bodies sit on the construction

The calendar rounds a course to a whole degree, reads a table that is printed to the minute, and interpolates in a straight line. A circle does none of these. So the construction and the calendar agree only to a minute or two, and one of them has to give way on screen. The rule:

1. **Every arc and ray that carries one of the Rambam's figures is drawn at exactly that figure.** Its start direction and its turn are computed from the calendar's integers by division alone. The reference script asserts, for every such arc, that the turn equals the figure to 1e-9 of a degree. These arcs have `kind: "calendar"`.
2. **Each body is drawn at the construction's point**, computed from the calendar's *mean* values (angles at a centre) and the sizes of 2.2.
3. The ray from the Earth at the calendar's true longitude therefore passes the body's centre at a small angle, the **closure**. It is returned with each construction, in arcseconds, with the matching distance in parts (`missParts`). Section 10.5 gives its measured size and the tolerance that CI holds it to. At true proportions it is under a tenth of a part; a body drawn with a radius of half a part or more covers it.
4. An arc whose size comes from the construction and not from the calendar has `kind: "model"` and `value: null`. It is never labelled with a figure of the Rambam's.

An arc is returned as:

```
Arc = {
  id:     string            // table of ids in sections 3–5
  at:     point name        // the centre the arc is drawn about
  from:   degrees           // start direction, in [0, 360)
  sweep:  degrees           // signed turn; counter-clockwise positive
  value:  integer | null    // the calendar's figure, untouched
  unit:   "arcsec" | "thirds" | "deg"
  field:  name of the VisibilityResult field, or null
  kind:   "calendar" | "model"
  toScale?: false           // present only in an enlarged view (section 8)
}
```

## 3. The Sun (chapters 12–13)

### 3.1 Construction

```
A   = deg(apogee)                       // govah, from thirds
Lm  = deg(meanSun)
C   = SUN_ECC × u(A)                    // centre of the Sun's circle
P   = C + 60 × u(Lm)                    // the Sun: even motion about C
far = C + 60 × u(A)                     // the govah, 62;04,54 from the Earth
near= C + 60 × u(A + 180°)              // 57;55,15 from the Earth
```

The Sun's circle has radius 60 and centre C. The mean Sun is the direction `u(Lm)`: the radius from C to the Sun, and the parallel ray from E. The true Sun is the direction of P from E.

```
sunEquation(c) = atan2( SUN_ECC × sin c , 60 + SUN_ECC × cos c )      // degrees; c the course
geoLongitude   = wrap360(atan2(P.y, P.x))  =  Lm − sunEquation(deg(sunCourse))
closure        = wrap180(geoLongitude − deg(trueSun)) × 3600          // arcseconds
missParts      = |P| × |sin(closure)|
```

The greatest equation of the construction is `asin(SUN_ECC / 60)` = 1°59′18″. The Rambam's table has 1°59′ at 90°.

### 3.2 Arcs

| id | at | from | turn | field | States it |
|---|---|---|---|---|---|
| `sun.apogee` | E | 0° | to A | `apogee` (thirds) | 12:2 |
| `sun.mean` | C | 0° | to Lm | `meanSun` | 12:1–2 |
| `sun.course` | C | A | counter-clockwise by the course | `sunCourse` (thirds) | 13:1 |
| `sun.equation` | E | Lm | by `sunEq`, signed | `sunEq` | 13:2–4 |
| `sun.true` | E | 0° | to the true Sun | `trueSun` | 13:2 |

`sun.course` ends exactly at Lm, because the calendar computes `sunCourse = meanSun − apogee` in thirds. `sun.equation` ends exactly at the direction of `sun.true`, because `trueSun = meanSun + sunEq`.

### 3.3 The Rambam's two examples

| | 14 Tammuz 4938 (N = 100; 13:9–10) | 2 Iyar 4938 (N = 29) |
|---|---|---|
| A | 86°45′23″ | 86°45′12.35″ |
| C (parts) | (0.117642, 2.075836) | (0.117749, 2.075830) |
| P (parts) | (−16.041360, 59.858936) | (48.877874, 37.039386) |
| Distance of the Sun | 61.971102 | 61.326688 |
| True Sun, calendar | 104°59′25″ | 37°08′33″ |
| Direction of P | 105°00′07″ | 37°09′17″ |
| Closure | +42.1″ (0.0126 part) | +43.7″ (0.0130 part) |

## 4. The Moon (chapters 14–15)

### 4.1 Two constructions, and why

The Rambam's rule has two steps. He adds whole degrees to the course according to the double elongation (15:3), and he reads one table of equations (15:6). The table is the equation of a small circle whose centre stands at **one** distance from the Earth. In the full classical construction that distance changes with the double elongation: 59.95 parts at 5°, 53.68 at 62°. Inside the Rambam's own window (15:2) the full construction and his rule therefore differ by a typical 4′ and by up to 32′ in the Moon's place (section 10.6). He says he approximates on purpose where it does not change the sighting (11:5–6).

One drawing cannot honour both. So there are two:

- **The table construction** (4.2) is the default. It uses only what the Rambam states (a small circle carried round the Earth) at the one distance his table embodies. Every arc in it carries his figure, and the Moon sits within 3.7′ of his true place.
- **The full construction** (4.3) is the commentaries' layer, off by default. It shows where the double elongation and the added degrees come from. Its Moon is the construction's own, tagged Model, and stands up to half a degree from the Rambam's figure. It is also the only Moon the package has on evenings outside the window, where the Rambam gives no rule.

When the full construction is shown, the calendar's true Moon stays marked on the circle of the mazalot (`moon.true`), so both are visible and the gap is labelled.

### 4.2 The table construction (status `OK` only)

```
Mm  = deg(meanMoon)                         // at the time of sighting
Sm  = deg(meanSun)
cc  = deg(correctCourse)
K   = MOON_TABLE_DISTANCE × u(Mm)           // centre of the small circle
far = K + MOON_EPI × u(Mm)                  // the point of the small circle farthest from the Earth
M   = K + MOON_EPI × u(Mm − cc)             // the Moon: the course runs clockwise from the far point
```

The course is counted clockwise because a course under 180° puts the true Moon behind the mean Moon (15:4).

```
moonEquation(α, ρ) = atan2( MOON_EPI × sin α , ρ + MOON_EPI × cos α )     // degrees
geoLongitude = wrap360(atan2(M.y, M.x)) = Mm − moonEquation(cc, 58.6)
closure      = wrap180(geoLongitude − deg(trueMoon)) × 3600
```

The carrying circle of this construction is the circle of radius 58;36 about E. **This is a deliberate simplification and the chip must say so**: the Rambam says the Earth is not at the centre of the spheres (11:13); for the Moon's great sphere he gives no offset, and his table uses one distance; the offset and its motion are in the full construction.

58;36 is the distance that makes the worst entry of table 15:6 fit best (section 10.4). It equals the full construction's distance at a double elongation of 27°33′, near the middle of the window. The greatest equation of the construction is `asin(5.25 / 58.6)` = 5°08.4′. The Rambam's table has 5°08′ at 100°.

Arcs:

| id | at | from | turn | field | States it |
|---|---|---|---|---|---|
| `moon.mean` | E | 0° | to Mm | `meanMoon` | 14:1–6 |
| `moon.elong` | E | Sm | counter-clockwise to Mm | `elong` | 15:1 |
| `moon.courseAdd` | K | Mm | clockwise by the added degrees | `courseAdd` (deg) | 15:3 |
| `moon.meanCourse` | K | Mm − courseAdd | clockwise by the mean course | `meanCourse` | 14:3–4 |
| `moon.correctCourse` | K | Mm | clockwise to the Moon | `correctCourse` | 15:3 |
| `moon.equation` | E | Mm | by `moonEq`, signed | `moonEq` | 15:4–6 |
| `moon.true` | E | 0° | to the true Moon | `trueMoon` | 15:4 |

`moon.meanCourse` ends exactly at the Moon, because `correctCourse = meanCourse + courseAdd × 1°`. The double elongation has no arc in this construction: the Rambam gives the number and the rule, and no place where it lies. It appears in the arithmetic line as twice `moon.elong`.

### 4.3 The full construction (every evening)

```
d    = deg((2 × elong) mod 360°)            // the double elongation; equals dblElong whenever the calendar returns it.
                                           // Returned as `twiceElongArcsec`, never under the name `dblElong` (R0 re-audit)
ΛA   = Mm − d                               // direction of the carrying circle's far point
D    = MOON_OFFSET × u(ΛA)                  // centre of the carrying circle; it goes round E
N    = −D                                   // the far-side point
ρ(d) = MOON_OFFSET × cos d + sqrt( MOON_DEFERENT² − (MOON_OFFSET × sin d)² )
K    = ρ(d) × u(Mm)                         // centre of the small circle; |K − D| = MOON_DEFERENT
θma  = direction of (K − N)                 // the mean far point of the small circle faces away from N
p(d) = wrap180(Mm − θma) = atan2( MOON_OFFSET × sin d , ρ(d) + MOON_OFFSET × cos d )
M    = K + MOON_EPI × u(θma − deg(meanCourse))
longitude = wrap360(atan2(M.y, M.x)) = Mm − moonEquation(deg(meanCourse) + p(d), ρ(d))
latitude  = TILT × sin(longitude − deg(360° − meanNode))        // section 5; Model
```

In words. The centre of the carrying circle goes round the Earth so that its far point stands as far behind the mean Sun as the small circle's centre stands ahead of it. The small circle is therefore farthest from the Earth at conjunction and opposition (ρ = 60) and nearest at the half-moons (ρ = 39;22). The mean course is counted from the point of the small circle that faces away from N, not from the point that faces away from the Earth. The turn between those two points is p(d). Counting the course from the Earth's side instead adds p(d) to it. That is the Rambam's "add to the course": p(5°) = 0.73°, p(36°) = 5.25°, p(62°) = 8.85°.

Arcs:

| id | at | from | turn | kind | field |
|---|---|---|---|---|---|
| `moonFull.dblElong` | E | ΛA | counter-clockwise to Mm | calendar exactly when `visibilityForN` returns `dblElong` (status `OK`, or the elongation too large); otherwise model with `value: null` and `field: null` | `dblElong` or none |
| `moonFull.meanCourse` | K | θma | clockwise by the mean course | calendar | `meanCourse` |
| `moonFull.courseAdd` | K | θma | by p(d), signed | model | — (shown beside the Rambam's `courseAdd`) |
| `moonFull.equation` | E | Mm | to the construction's Moon, signed | model | — |

On an evening whose elongation is too large the arc carries the calendar's own `dblElong`, and its chip reads "The Rambam's figure; he gives no rule for an evening this far from the Sun (15:2)". The mean Sun's ray bisects `moonFull.dblElong`. When status is `OK` the construction also returns `minusCalendarArcsec = wrap180(longitude − deg(trueMoon)) × 3600`, the gap the app labels.

### 4.4 The Rambam's example, 2 Iyar 4938 (N = 29)

| | Table construction | Full construction |
|---|---|---|
| Distance of the small circle's centre | 58.6 | 57.666073 |
| K (parts) | (34.765428, 47.173351) | (34.211360, 46.421534) |
| Added to the course | 5° (calendar) | 5.240059° (construction) |
| Moon (parts) | (37.795295, 42.885880) | (37.223236, 42.121406) |
| Direction of the Moon | 48°36′37″ | 48°31′57″ |
| True Moon, calendar | 48°35′39″ | 48°35′39″ |
| Difference | closure +58.1″ (0.0161 part) | −3′42″ |

On 14 Tammuz 4938 the mean Moon is 163°46′ ahead of the mean Sun. The status is `ELONGATION_TOO_LARGE`, the table construction returns nothing, and the full construction puts the Moon at 273.3445°, tagged Model.

## 5. The inclined circle (chapter 16)

```
Ω   = deg(node)                          // the head; node = 360° − meanNode (16:3). The tail is Ω + 180°.
ω   = deg(latCourse)                     // maslul harochav = trueMoonMin − nodeMin (16:10)
latitudeTableForm(ω)  = TILT × sin ω                         // the form the table follows
latitudeCircleForm(ω) = atan( tan TILT × sin ω )             // a tilted great circle, at the point whose longitude is Ω + ω
closure = (latitudeTableForm(ω) − deg(lat1)) × 3600          // arcseconds
normal  = ( sin TILT × sin Ω , −sin TILT × cos Ω , cos TILT )    // of the tilted circle's plane
```

The band view (diagram 3) is flat: longitude across, latitude up. The Moon's circle is the curve `latitudeTableForm(λ − Ω)`; the Moon is drawn at (`trueMoonMin`, `lat1`), the calendar's figures. The two forms differ by at most 0.3′. The 3D view uses the circle form, so that the Moon lies on the tilted circle (section 7).

The Rambam counts the latitude course along the Sun's circle, not along the Moon's. So does this package. The difference between the two never exceeds 6.6′ of longitude and no figure of his depends on it.

Arcs:

| id | at | from | turn | field | States it |
|---|---|---|---|---|---|
| `lat.head` | E | 0° | to Ω | `node` | 16:2–3 |
| `lat.course` | E | `deg(nodeMin)` | counter-clockwise to `deg(trueMoonMin)` | `latCourse` | 16:10 |
| `lat.lat1` | the foot of the Moon on the Sun's circle | 0° | north positive | `lat1` | 16:9–11 |

Example, N = 29: Ω = 177°30′23″, latitude course 231°06′, `lat1` = −3°53′ (south); the table form gives −3.891216°; closure −28.4″.

## 6. The western horizon (chapter 17)

The Rambam gives chapter 17 as arithmetic. He names each quantity and says what to add or take away, and in 17:24 he sends the reader to the books of astronomy for the reasons. This section fixes what may be drawn without inventing a construction for him.

### 6.1 The chart: the calendar's figures, to scale

A flat chart in degrees. Across: degrees along the Sun's circle, counted from the true Sun toward the Moon. Up: degrees north of the Sun's circle.

| Point | Across | Up | States it |
|---|---|---|---|
| Sun | 0 | 0 | 17:1 |
| The Moon's true place | `long1` | `lat1` | 17:1–2 |
| The Moon as seen | `long2` | `lat2` | 17:5–9 |

The step from the true place to the seen place is the change of sight: `long2 − long1` across and `lat2 − lat1` up. Both are the calendar's.

### 6.2 The ladder: five lengths on one scale

| Bar | Length | Step from the bar above | States it |
|---|---|---|---|
| First longitude | `long1` | — | 17:1 |
| Second longitude | `long2` | `long2 − long1` (the change of sight) | 17:5–6 |
| Third longitude | `long3` | `long3 − long2` (the Moon's circuit, signed) | 17:10–11 |
| Fourth longitude | `long4` | `adj4` | 17:12 |
| Arc of vision | `arc` | `geo` (the share of the land's latitude) | 17:12 |

These are bars, not a construction. Each has the calendar's length and the calendar's sign. Tag: The Rambam's calculation.

The limits chart (arc of vision against first longitude) is drawn by `apps/web` straight from the calendar's `LIMITS` and the two quick rules of 17:3–4. It needs nothing from this package.

### 6.3 The sphere: a Model layer

What the steps amount to, by the geometry of the sphere for Jerusalem. Off by default. Tag Model; never shown as the Rambam's figure.

```
equatorial(λ, β):                         // ε = OBLIQUITY
    δ = asin( sin β cos ε + cos β sin ε sin λ )
    α = atan2( sin λ cos ε − tan β sin ε , cos λ )
settingTurn(λ, β) = α + acos( −tan δ × tan φ )            // φ = LATITUDE_DEG; the turn of the sphere at which the point sets
altAz(λ, β, θ):                           // θ = the turn of the sphere at the moment drawn
    H   = θ − α
    alt = asin( sin φ sin δ + cos φ cos δ cos H )
    az  = atan2( −cos δ sin H , sin δ cos φ − cos δ sin φ cos H )       // from north through east
```

With `ts = deg(trueSunMin)`:

```
sunsetTurn   = settingTurn(ts, 0)
turn         = sunsetTurn + SIGHTING_TURN                 // a third of an hour after sunset (14:6)
sunAltAz     = altAz(ts, 0, turn)
moonTrueAltAz= altAz(ts + deg(long1), deg(lat1), turn)
moonSeenAltAz= altAz(ts + deg(long2), deg(lat2), turn)
arcSpherical = wrap180( settingTurn(ts + deg(long2), deg(lat2)) − sunsetTurn )
```

`arcSpherical` is the arc of the equator that sets between the Sun and the Moon as seen. For the Rambam's example it is 11°02′; his arc of vision is 11°11′. Over 1,142 evenings whose arc of vision lies between 9° and 14° the two differ by a median of 22′ and by up to 3°31′ (section 10.7). His fractions are stepped by mazal and by ten degrees, so that is expected. The layer explains what the arc of vision measures. It cannot stand in for his figure, and the verdict never reads it.

Example, N = 29: Sun 4.04° below the horizon at azimuth 289.19°; the Moon's true place 5.97° up at 282.41°; as seen, 4.96° up at 282.52°.

### 6.4 What is not drawn

The change of sight is not derived here from the Moon's distance and the observer's place. The Rambam's twelve values of 17:5 and 17:8 are drawn as he gives them. A parallax triangle from the Earth's radius may be shown only as an Illustration with no numbers, until a spec and a fit exist for it (section 13).

## 7. The spheres in 3D

### 7.1 Geometry

The 3D view shows the same points in the frame of 1.2.

```
moon direction:  longitude λ, latitude β = latitudeCircleForm(λ − Ω)
moon = dist × ( cos β cos λ , cos β sin λ , sin β )
```

`λ` and `dist` come from the construction in use: `deg(trueMoon)` and the table construction's distance when status is `OK` and the default layer is on; otherwise the full construction's `longitude` and `distance`. The Moon then lies exactly on the tilted circle whose normal is given in section 5, and its longitude is exactly λ. Its latitude differs from the calendar's `lat1` by the latitude closure plus the 0.3′ between the two forms; the label shows `lat1`.

The head is the direction `(cos Ω, sin Ω, 0)`. The small circle and the carrying circle are drawn in the tilted plane: each plane point of section 4 is carried to the direction of its own longitude on the tilted circle, at its own distance.

### 7.2 Display radii (Illustration)

These chapters give no distances. The view therefore draws each construction true within itself and sets the constructions inside one another at chosen radii:

| Item | Radius in the view | Tag |
|---|---|---|
| The Moon's construction | its own parts (60 = 60) | Model |
| The Sun's circle | 150 (its own parts × 2.5) | Model for the circle's shape; Illustration for its size beside the Moon's |
| The sphere of the mazalot | 240 | Illustration |
| The Moon's shell | from 34;07 (= 49;41 − 10;19 − 5;15) to 65;15 | Illustration |
| The Sun's shell | from 150 × (1 − SUN_ECC/60) to 150 × (1 + SUN_ECC/60) | Illustration |

`sun3d = 2.5 × (P.x, P.y, 0)`. Shells have thickness, colour and opacity chosen by `apps/web`. Any shell on screen makes the view's tag Illustration (the weakest item wins). The remaining spheres of Yesodei HaTorah 3 belong to phase R7.

## 8. Enlarged drawing

At true proportions the Sun's circle is offset by 3.5% of its radius and the Moon's small circle is under 9% of its carrying circle. The enlarged view multiplies three sizes:

| Factor | Default | Becomes |
|---|---|---|
| `enlarge.sun` | 6 | eccentricity 12;28,30 |
| `enlarge.moon` | 2 | small circle 10;30 |
| `enlarge.tilt` | 3 | tilt 15° |

Rules:

1. Any factor other than 1 makes the diagram's tag **Illustration**, with the chip "Drawn for clarity; not to scale."
2. Angles at a circle's centre stay exact: the mean places, the govah, the courses, the added degrees, the double elongation.
3. Angles at the Earth do not: the body moves, so the equation and the true place as drawn are larger than the Rambam's. Arcs `sun.equation`, `sun.true`, `moon.equation`, `moon.true` and `lat.lat1` are then drawn to the enlarged body and marked `toScale: false`. Their labels still show the calendar's figures.
4. **No arc is drawn between the Sun and the Moon in an enlarged view** (no first longitude, no elongation between true places). Enlarging moves the two bodies by different amounts and can put the Moon on the wrong side of the Sun: for N = 29 the enlarged true Sun stands at 43.80° and the enlarged Moon at 43.39°.
5. The chart and ladder of section 6 are never enlarged.
6. Constraint on the factors: `enlarge.moon × MOON_EPI + MOON_OFFSET < MOON_DEFERENT`, `enlarge.sun × SUN_ECC < 30`, and `enlarge.tilt × TILT < 30°` (R1 audit S3).
7. Closures and the miss in parts (section 10) are reported only at true scale. In an enlarged view, where the body is moved on purpose, they are `null`; the full construction's latitude uses the enlarged tilt (R1 audit S3).

## 9. Honesty tags and source chips

### 9.1 Tags

The order is the app's (ARCHITECTURE 6.6): Real data, Real data (approximate), Model, Illustration; "The Rambam's calculation" stands beside them and is never merged. The Rambam section shows no Real data. The diagram's tag is computed from what is on screen:

- only calendar figures (numbers, `kind: "calendar"` arcs, the chart and the ladder): **The Rambam's calculation**;
- any circle, body or `kind: "model"` arc: **Model**;
- any enlarged size, any shell, any display radius of 7.2: **Illustration**.

### 9.2 Items

| Item | Tag | Chip: who states it | Chip: sizes and limits |
|---|---|---|---|
| Any figure from `packages/calendar`; every `kind: "calendar"` arc | The Rambam's calculation | Chapter and halacha (the "States it" columns above) | — |
| The Sun's circle, its centre off the Earth | Model | The Rambam, 11:13–15 | Offset 2;04,54, taken from the Rambam's table 13:4, which it reproduces to within 1′ |
| The govah as a point of the circle, and its motion | Model | The Rambam, 12:2 | Its place and rate are the calendar's |
| The Sun on its circle | Model | The Rambam, 11:13–15, 13:1–2 | Stands within 2.5′ of his true Sun |
| The small circle on a carrying circle (table construction) | Model | The Rambam, 14:1 | Sizes 5;15 (Almagest) and 58;36 (fitted to table 15:6, to within 3′). The offset of the great sphere is in the commentaries' layer. |
| The Moon on the small circle (table construction) | Model | The Rambam, 14:1, 15:3–4 | Stands within 5.5′ of his true Moon |
| The moving centre, the far-side point, the mean far point, `moonFull.courseAdd` | Model | The Almagest, book V; the Peirush / the Ralbach / Sefer HaTechunah where 9.3 allows. "Not in the Rambam's text." | Sizes 10;19 and 49;41; reproduces the added degrees of 15:3 to within 0.75° |
| The Moon by the full construction, inside the window | Model | As the row above | "Stands N′ from the Rambam's figure tonight" (`minusCalendarArcsec`) |
| The Moon by the full construction, outside the window | Model | As above | "The Rambam gives no rule for this evening (15:2)." |
| The tilted circle, head and tail, the head's backward motion | Model | The Rambam, 16:1 | Tilt 5° (16:9); reproduces table 16:11 to within 1′ |
| The horizon, the Sun's circle against it, altitudes and azimuths, `arcSpherical` | Model | The Almagest; the Peirush / the Ralbach where 9.3 allows. "Not in the Rambam's text." | Latitude 32° (11:17), inclination 23½° (19:6), a third of an hour (14:6). Typical gap to his arc of vision 22′. |
| Anything enlarged; shells; display radii; colours | Illustration | "Drawn for clarity; not to scale." | — |

### 9.3 When a chip may name a sefer

A chip names the Peirush, the Ralbach, Sefer HaTechunah or any other work only when `content/sources/` holds the passage that states the item, with its edition and page, and the passage is linked from the chip. Until then the chip names the Almagest or al-Battani alone. A chip never names an author who lived after 1926. The `source` of each item is therefore data in `content/sources/`, not a constant of this package; the package returns only the item's id and its tag.

### 9.4 Dragging

While the learner drags a point, the section has an angle that belongs to no evening. During the drag:

- circles and bodies follow the construction's functions (`sunEquation`, `moonEquation`, `latitudeTableForm`) and are tagged Model;
- a figure labelled as the Rambam's is shown only if it comes from the calendar: `equation(SUN_EQ, c)`, `equation(MOON_EQ, c)` or `equation(LATITUDE, c)` for the dragged course rounded to a whole degree, as he rounds it. No float is shown as his.

On release the section finds the evening and every figure is the calendar's again.

## 10. Fits, closures and tolerances

All numbers in this section are produced and asserted by `rambam_model_ref.py` and stored under `fits` and `sweep` in the JSON. CI repeats them in TypeScript against the calendar's exported tables.

### 10.1 The Sun's equation, table 13:4 — `sunEquationFit`

`residual(k) = sunEquation(10k°) × 60 − SUN_EQ[k]`, k = 0 … 18, in minutes.

| Tolerance | Measured | Where |
|---|---|---|
| ≤ 1′ | **0.50′** | at 60° (and −0.50′ at 20°) |

Residuals, 0° to 180°, at 2;04,54: 0.00, +0.03, −0.50, −0.11, −0.33, +0.35, +0.50, −0.27, −0.29, +0.22, +0.12, +0.38, +0.08, +0.43, −0.25, +0.48, +0.17, +0.44, 0.00. `sunEccentricityFromTable()` (and `sun_eccentricity_from_table()` in the reference) searches every size from 2;00 to 2;10 by seconds of a part and returns the one whose worst residual is least; the reference asserts it is `E_SUN`. Until 16 December 2026 the size was al-Battani's 2;04,45 (worst residual 0.54′); the owner chose to take it from the Rambam's own table instead, so no outside author is needed for it. With Ptolemy's eccentricity (2;30) the worst residual is 24′.

### 10.2 The latitude, table 16:11 — `latitudeFit`

`residual(k) = latitudeTableForm(10k°) × 60 − LATITUDE[k]`, k = 0 … 9.

| Tolerance | Measured | Where |
|---|---|---|
| ≤ 1′ | **0.44′** | at 80° (construction 295.44′, table 4°55′) |

The circle form of section 5 fits to 0.46′, also at 80°.

### 10.3 The degrees added to the course, 15:3 — `courseAddFit`

`residual(d) = p(d) − (the degrees COURSE_ADD gives for d)`, for every whole d from 0 to 63.

| Tolerance | Measured | Where |
|---|---|---|
| ≤ 0.75° | **0.734°** | at 5° (construction 0.73°, the Rambam adds nothing: "חמש מעלות או קרוב לחמש אין חוששין לתוספת") |

From 6° to 63° the worst is 0.638°, at 18°. The margin at 5° is 0.016°; the tolerance is not to be tightened.

### 10.4 The Moon's equation, table 15:6 — `moonEquationFit`

`residual(k) = moonEquation(10k°, 58.6) × 60 − MOON_EQ[k]`, k = 0 … 18, with the corrected readings of SPEC-RAMBAM section 7.

| Tolerance | Measured | Where |
|---|---|---|
| ≤ 3′ | **2.17′** | at 90° (construction 307.17′, table 5°05′) |

Residuals, 0° to 180°: 0.00, −0.86, −0.87, −1.18, −0.92, −1.23, −1.18, −0.81, −2.08, +2.17, −0.72, −1.18, −1.38, −1.09, −0.71, −1.18, −1.02, −0.35, 0.00. The entries at 80° and 90° stand about 2′ from a smooth curve, in opposite directions; every other entry lies about 1′ below the construction. No single distance does better than 2.13′ (at 58.608). This is noted for the reviewer and changes nothing: the calendar reads the table, not the circle.

### 10.5 Closures — the calendar's ray against the construction's body

Swept over 80,000 evenings: N = 0 … 59,999 (4938 to about 5102) and N = 300,000 … 319,999 (about 5759 to 5814). 7,059 of them have status `OK`.

| Closure | Tolerance | Measured | At N |
|---|---|---|---|
| Sun (`sun.true` against P) | ≤ 2.5′ | **1.86′** | 311,843 |
| Moon, table construction (`moon.true` against M) | ≤ 5.5′ | **3.61′** | 39,274 |
| Latitude (`lat1` against the table form) | ≤ 4′ | **3.09′** | 20,611 |

Each tolerance is the sum of what can separate the two: the table's fit, half a degree of course at the table's steepest slope (the calendar rounds the course to a whole degree), half a minute of rounding, and the straight-line interpolation. Sun: 0.54 + 1.04 + 0.5 + 0.1. Moon: 2.17 + 2.6 + 0.5 + 0.1. Latitude: 0.44 + 2.6 + 0.5 + 0.1.

### 10.6 The full construction against the Rambam's rule (reported, not gated)

Over the same 7,059 evenings, |`minusCalendarArcsec`|: median **4.4′**, greatest **31.6′** (N = 10,484, double elongation 63°). It is the price of one table at one distance, and it grows toward the edge of the window. The app shows tonight's value on the chip.

### 10.7 The sphere's arc against the arc of vision (reported, not gated)

| | Measured |
|---|---|
| The Rambam's example (N = 29) | `arcSpherical` − `arc` = **−9.0′** (CI holds this one to ≤ 15′) |
| 1,142 evenings with 9° < `arc` ≤ 14° | median **21.6′**, greatest **210.6′** |

### 10.8 The test that every drawn angle is the calendar's

For each of the eleven evenings, and for every arc with `kind: "calendar"`: `value` is identical (`===`) to the named field of `visibilityForN(N)`, and the turn equals `value` in its unit to 1e-9 of a degree (modulo 360° for arcs that are not signed). For N = 29 this covers `sun.apogee`, `sun.mean`, `sun.course`, `sun.equation`, `sun.true`, `moon.mean`, `moon.elong`, `moon.courseAdd`, `moon.meanCourse`, `moon.correctCourse`, `moon.equation`, `moon.true`, `moonFull.dblElong`, `moonFull.meanCourse`, `lat.head`, `lat.course`, `lat.lat1`, and the chart and ladder values of section 6.

## 11. Test vectors

`docs/reference/rambam-model-vectors.json`:

| Key | Contents |
|---|---|
| `meta`, `tolerances`, `constants` | Units; every tolerance of section 10; every size of 2.2, 7.2 and 8 |
| `fits` | The five fits of 10.1–10.4 with all residuals |
| `sweep` | The closures of 10.5 and the two reports of 10.6 and 10.7 |
| `functions` | Spot values of `sunEquation`, `moonEquation`, `rhoFull`, `courseAddGeo`, both latitude forms, `equatorial`, `settingTurn` |
| `evenings` | Eleven evenings. Each has `calendar` (the integers, with the field names of `VisibilityResult`), `meanNode`, `sun`, `moonFull`, and, when status is `OK`, `moonTable`, `inclined`, `horizon`; and `spheres3d` |
| `enlarged` | The two example evenings at the default factors of section 8 |

| id | Evening | N | Status | Why it is here |
|---|---|---|---|---|
| E-B1 | 2 Iyar 4938 | 29 | OK, visible | The Rambam's example (SPEC-RAMBAM B1) |
| E-T1 | 14 Tammuz 4938 | 100 | elongation too large | His Sun example (13:9–10); the full construction outside the window, with p(d) negative (d = 327°31′) |
| E-P1 | 3 Nisan 4938 | 0 | OK | The epoch |
| E-B3, E-B4, E-B5, E-B8, E-B10, E-B12 | SPEC-RAMBAM vectors | 307,354 … 310,838 | OK | Both verdicts, all three stages, both halves of the mazalot, north and south latitude |
| E-B15 | 16 Tishrei 5787 | 309,907 | Moon behind the Sun | Just past the full moon: the elongation is above 180° and d has gone once round |
| E-B16 | 4 Tishrei 5787 | 309,895 | elongation too large | Just past the window |

Floats are rounded to 9 decimals. Compare within 1e-6.

## 12. Where the plan's halacha numbers were off

Checked against the Hebrew Wikisource text. None changes a value.

| RAMBAM-SECTION-PLAN | Says | The text has |
|---|---|---|
| 3.1 row "16:1–3" | Inclined circle, head and tail, backward motion | All of it is 16:1. 16:2 is the head's rates; 16:3 is the rule "take the mean from 360°". |
| 3.1 row "16:9–10" | Greatest latitude 5° | 16:9. 16:10 defines the latitude course. |
| Unit F, beat F2 "17:5–6" | Change of sight in longitude and latitude | Longitude 17:5–6; latitude 17:7–9 |
| Beat F3 "17:7–9" | The Moon's circuit, third longitude | 17:10–11 |
| Beat F4 "17:10–11" | Fourth longitude | 17:12, first half |
| Beat F5 "17:12–14" | Share of the land's latitude, arc of vision | 17:12, second half; the worked example is 17:13–14 |
| Beat F7 "17:22" | His example completed | The arc's example is 17:13–14; 17:22 applies the limits to it |
| 3.2 "Ptolemy's geometry gives 0.9° to 9.0° … agrees to within 0.75°" | The fit of 15:3 | Confirmed; the worst case is at 5° (0.734°), which the plan's range 6°–63° left out |
| 3.2 "a double elongation near 27° … about 2′" | The fit of 15:6 | Confirmed: 27°33′, 2.17′ |

Correct as written in the plan: 11:13–15, 12:2, 13:4 (Sun's table), 13:9–10, 14:1, 14:5–6, 15:1–3, 15:6, 15:8–9, 16:11 (latitude table), 17:1–4, 17:15–21, 17:24.

Two notes for the owner and for `STATUS.md`, with no change made:

- The frozen `SPEC-RAMBAM.md` (section 4.4) and the comments in `packages/calendar/src/rambam.ts` cite the Sun's table as 13:3 and the latitude table as 16:9. In the text they are 13:4 and 16:11. No value is affected. The files are frozen and were not touched.
- The Wikisource transcription has two slips that the other Sefaria Hebrew version does not: 14:5 gives 15 parts for the Sun between the start of Te'omim and the start of Aryeh (the calendar and Torat Emet have 30), and 13:9 gives the mean Sun's sign as ק״ה ל״ז כ״ח (12:2 and Torat Emet have כ״ה). These belong to the proofreading of `content/sources/`.

## 13. Open points

1. **Sizes not read in a source this session.** *R1 audit (16 December 2026): narrowed.* The Moon's 5;15, 10;19 and 49;41 match arXiv:1001.1432 note 8 (citing Toomer's Almagest, pp. 251 and 259: 5;10, 38;43 and 59 Earth radii, the same proportions), and Wikipedia's "Hipparchus" gives 60 : 5¼. *Closed for the Sun, 16 December 2026:* the owner chose to take the Sun's eccentricity from the Rambam's own table 13:4 (2;04,54, section 10.1), so al-Battani's 2;04,45 no longer needs a reading (R0-4 closed). The Moon's 5;15, 10;19 and 49;41 (Almagest) are still to be read in a printed source.
2. **58;36 is this spec's own number.** It is a fitted distance with no source. The chip says "fitted". The owner may prefer that the default layer draw no carrying circle at all, only the small circle and its centre's direction.
3. **Which construction is the default.** This spec makes the table construction the default and the full one the commentaries' layer, because only the first can carry the Rambam's figures. The alternative, one eccentric construction with the Moon up to half a degree from his figure, was rejected. Owner to confirm after seeing R3.
4. **The Peirush's own construction.** If the Peirush or the Ralbach explains 15:3 or chapter 17 with a different figure from Ptolemy's, the commentaries' layer must follow the passage, and section 4.3 or 6.3 gets a new version. Not known until the passages are transcribed.
5. **The change of sight.** No fit of the twelve values of 17:5 and 17:8 was made. Section 6.4 keeps the parallax triangle to an unnumbered Illustration until one exists.
6. **The sphere's arc.** It agrees with the example to 9′ and typically to 22′, with outliers of degrees. Whether a layer with that spread helps the learner is for the owner to judge in R4.
7. **Enlargement factors.** 6, 2 and 3 are first values. The owner chooses the defaults after seeing R2.
8. **Chapter 19.** The inclination of 23½° is read from 19:6 for the horizon layer only. Nothing else of chapter 19 is specified here.

## 14. TypeScript surface (for phase R1)

```
// packages/rambam-model — imports "calendar" only
type Vec2 = readonly [number, number];
type Vec3 = readonly [number, number, number];
type Enlarge = { sun: number; moon: number; tilt: number };        // default { 1, 1, 1 }

sunModel(v: VisibilityResult, enlarge?: Enlarge): SunModel
moonTableModel(v: VisibilityResult, enlarge?: Enlarge): MoonTableModel | null     // null unless status is "OK"
moonFullModel(v: VisibilityResult, meanNode: number, enlarge?: Enlarge): MoonFullModel
inclinedModel(v: VisibilityResult, enlarge?: Enlarge): InclinedModel | null
horizonModel(v: VisibilityResult): HorizonModel | null
spheres3d(v: VisibilityResult, meanNode: number, layer: "table" | "full", enlarge?: Enlarge): Spheres3d
evening(n: number, enlarge?: Enlarge): { calendar: VisibilityResult; sun; moonTable; moonFull; inclined; horizon; spheres3d }

sunEquation(courseDeg: number): number
moonEquation(courseDeg: number, distance: number): number
rhoFull(dblElongDeg: number): number
courseAddGeo(dblElongDeg: number): number
latitudeTableForm(courseDeg: number): number
latitudeCircleForm(courseDeg: number): number

// checks for the check runner (RAMBAM-SECTION-PLAN section 6)
sunEquationFit(), latitudeFit(), courseAddFit(), moonEquationFit():
    { max: number; at: number; tolerance: number; ok: boolean }
moonGeometry(): { epicycle: 5.25; offset: 10.316…; deferent: 49.683…; tableDistance: 58.6 }
```

The result objects have the fields of the JSON's `sun`, `moonTable`, `moonFull`, `inclined`, `horizon` and `spheres3d`, by the same names.

Tests in R1: the vectors; the four fits against the calendar's exported tables; the three closures over the sweep of 10.5; the test of 10.8; a lint row that `rambam-model` imports `calendar` only; and a test that no export of this package returns a value whose name is a field of `VisibilityResult` unless it is the calendar's own integer.

## Appendix A. Amendment to ARCHITECTURE (to be applied in R0)

The owner approved decisions R1–R6 of `RAMBAM-SECTION-PLAN.md` on 16 December 2026. The text below is exact. It adds, except that section 14 item 3 is rewritten.

**Applied in R0, with the R0 audit's S3–S5 (16 December 2026).** As applied, ARCHITECTURE also gains a row in section 9 (the Wikisource transcription, CC BY-SA), `rambam` in the `mode` row of 6.5, the new folders in 13, and section 14 item 3 reads "chosen, not yet closed" instead of A.6's "closed". Where this appendix and ARCHITECTURE differ, ARCHITECTURE as applied is the text.

### A.0 Version note (add under the title line, after the "Order of authority" paragraph)

> **Amendment of 16 December 2026 (Rambam section).** Sections 1.1 (row 2), 2, 6.4, 6.6 and 8 gain the text marked "Rambam section" below. `docs/SPEC-RAMBAM-MODEL.md` is the specification of `packages/rambam-model`; in the order of authority it stands after SPEC-SKY and before this file, for the formulas and numbers of that package only. Nothing else in this file changes.

### A.1 Section 1.1, row 2 (append to the "Why" cell)

> **Rambam section (16 December 2026).** In the Rambam section (`docs/RAMBAM-SECTION-PLAN.md`) the eccentric circle, the small sphere on its carrying sphere and the inclined circle, which the Rambam states in Kiddush HaChodesh 11:13–15, 14:1 and 16:1, are drawn at sizes that reproduce his tables, and so are the mechanisms that the classic commentaries and the Almagest supply. Each is tagged Model and carries a source chip that says who states it (section 6.6; SPEC-RAMBAM-MODEL section 9). Outside that section this row stands as written.

### A.2 Section 2

Add to the diagram:

```
  rmodel["packages/rambam-model<br/>the geometry behind the Rambam's tables (SPEC-RAMBAM-MODEL)"]
  web --> rmodel
  rmodel --> cal
```

Add to the rules:

> - **Rambam section.** `packages/rambam-model` imports `packages/calendar` and nothing else. It may use floating point. It draws; it does not compute the Rambam's figures: no value it returns is shown as the Rambam's, and nothing it returns feeds `packages/calendar`. `packages/calendar` imports nothing from it and stays frozen. New row for `ARROWS`: `"rambam-model": ["calendar"]`; the row for `web` gains `"rambam-model"`. No other row changes. The lint tests gain cases; none is removed.

### A.3 Section 6.4 (add one row to the table, and one sentence under it)

| Mode | World it uses | Time | Place | Can the user move bodies? |
|---|---|---|---|---|
| Rambam | None. Its own diagrams, from `packages/calendar` and `packages/rambam-model`. No ephemeris and no modern data. | Its own whole number of days from the epoch (3 Nisan 4938). It neither reads nor moves the app clock. | Jerusalem, fixed (Kiddush HaChodesh 11:17) | No. Dragging a point chooses another evening; the figures are recomputed by `packages/calendar`. |

> The Rambam mode draws in SVG and DOM under `apps/web/src/modes/rambam/`, is loaded on demand, and imports nothing from the 3D renderer except its own small scene for the spheres view. While it is open the universe's canvas is paused. Because it never touches the app clock, the Calculator's lock (section 3.1) is unaffected.

### A.4 Section 6.6 (add these rows to the tag table, and the paragraph after it)

| Thing | Tag |
|---|---|
| Rambam section: any figure from `packages/calendar`, and any arc drawn at exactly that figure | The Rambam's calculation; chip: chapter and halacha |
| Rambam section: a circle or point the Rambam names (the eccentric, the govah, the small sphere, the carrying circle, the inclined circle, head and tail), at sizes that reproduce his tables | Model; chip: the halacha that states it, the source of the size, and the tolerance of the fit |
| Rambam section: a mechanism he does not state (the moving centre and the far-side point behind the double elongation; the sphere's geometry behind chapter 17) | Model; chip: the Almagest or the commentary that states it, and "Not in the Rambam's text" |
| Rambam section: the Moon by the full classical construction on an evening outside the Rambam's window | Model; chip: "The Rambam gives no rule for this evening (15:2)" |
| Rambam section: any enlarged eccentricity, small sphere or tilt; shells with thickness; display radii; colours | Illustration; chip: "Drawn for clarity; not to scale" |

> **The source chip (Rambam section).** The tag says how far a thing can be trusted. The chip says who states it. Every drawn item in the Rambam section carries both. A chip names a sefer only when `content/sources/` holds the passage, with its edition and page. Only authors who lived more than 100 years ago are named in the app (owner's rule, 16 December 2026). The weakest item on screen still sets the tag. The fits that back each Model chip, and their tolerances, are in SPEC-RAMBAM-MODEL section 10 and are tests.

### A.5 Section 8 (add one bullet under "What version 2 adds, and what it does not")

> - **Rambam section.** The Calculator and the Rambam section link to each other for the same evening and share no screen. The Calculator compares the Rambam's result with the measured sky; the Rambam section shows his calculation in his own frame, with no modern data. The Calculator's numbers, steps, lock and tests are unchanged.

### A.6 Section 14 (close item 3)

> 3. *Closed 16 December 2026.* The edition of record is the Warsaw–Vilna printed Mishneh Torah (decision R4 of RAMBAM-SECTION-PLAN); the details are in `docs/R0-SOURCES-REPORT.md`.
