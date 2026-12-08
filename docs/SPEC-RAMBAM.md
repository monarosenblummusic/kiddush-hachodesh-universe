# SPEC-RAMBAM — Calendar and crescent-visibility algorithms

Source text: Rambam, Mishneh Torah, Hilchot Kiddush HaChodesh, chapters 6–10 (fixed calendar and tekufot) and 11–17 (astronomical calculation of the new crescent).

Spec version 1.0 · 7 December 2026 · Status: **draft, awaiting human review** (see section 9).

This file is the single source of truth for `packages/calendar`. Code must match it exactly. If the code and this file disagree, the code is wrong. If this file and the Rambam disagree, this file is wrong: fix it here first, then the code.

## 0. How this spec was checked

- Every constant and table value was read from the Sefaria edition (Hebrew text with the Touger English translation and notes) of chapters 6–17. Where the printed Hebrew and the corrected reading differ, section 7 lists both.
- A reference implementation (`docs/reference/rambam_ref.py`, integer arithmetic only) follows this spec line by line. All test vectors in section 8 were produced by it. They are also in `docs/reference/rambam-vectors.json`.
- The fixed calendar (Part A) was compared with two independent libraries (pyluach and convertdate) for every year from 1 to 6000: Rosh Hashanah day, leap status, every month length and every molad of Tishrei. There were zero mismatches.
- The astronomy (Part B) reproduces both of the Rambam's worked examples to the last printed digit: the sun on 14 Tammuz 4938 (end of chapter 13) and the full visibility calculation for 2 Iyar 4938 (ends of chapters 15, 16 and 17).
- Part B vectors other than those two examples are **computed by the reference implementation, not printed by the Rambam**. They pin down behavior. They are only as right as the decisions in section 6.
- Halacha numbers in this file follow the division shown on Sefaria. Other editions divide chapters 11–17 differently, so a reference may be off by a halacha or two. References to chapter 17 are by chapter only.
- Not yet done: comparison with a critical edition (Frankel or Rav Kapach) and review by a person fluent in these chapters. Section 9 lists what the reviewer should check.

## 1. Conventions

### 1.1 Numbers

All arithmetic is exact integer arithmetic. No floating point anywhere in `packages/calendar`.

- **Time** is counted in chalakim (parts). 1 hour = 1080 chalakim. 1 day = 24 hours = 25,920 chalakim. Rav Ada's tekufot also use regaim: 1 chelek = 76 regaim.
- **Angles** are integers in arcseconds. 1° = 3600″, 1′ = 60″, full circle = 1,296,000″. The one exception is the sun's apogee, which moves in thirds (1″ = 60 thirds) and is held in thirds.
- `mod` always returns a non-negative result.
- `R(x)` rounds a non-negative rational to the nearest integer, halves up: `R(x) = floor(x + 1/2)`. For a signed value, round the magnitude and keep the sign.
- `toMinute(a)` = `R(a / 60) × 60` (angle in arcseconds rounded to a whole minute). `toDegree(a)` = `R(a / 3600)` (whole degrees).

### 1.2 Days and time of day

- The Hebrew day starts at nightfall. Following the Rambam, the calendar treats nightfall as a fixed nominal 6:00 pm, Jerusalem local time. "5 hours of the night" is 11:00 pm. "5 hours of the day" is hour 17 of the Hebrew day, 11:00 am.
- `eday` is an integer day count. `eday` 0 is the Sunday whose night begins the week of molad BaHaRaD. 1 Tishrei of year 1 is `eday` 1.
- `t` is a moment in chalakim since the start of the night of `eday` 0. Day `e` covers `e × 25920 ≤ t < (e + 1) × 25920`.
- Weekday: `wd = eday mod 7`, with 0 = Sunday … 6 = Shabbat. The Rambam's weekday number is `wd + 1`.
- Civil link: the daytime of Hebrew day `eday` falls on Julian Day Number `JDN = eday + 347997`. The Hebrew day begins on the evening of the civil day before. As a continuous Julian Date (nominal Jerusalem time): `JD = 347996.25 + t / 25920`. This is for display only.
- Gregorian dates in this file are proleptic Gregorian, shown only for years 1 CE and later.

### 1.3 Months and years

- Month numbers: Nisan = 1, Iyar = 2, Sivan = 3, Tammuz = 4, Av = 5, Elul = 6, Tishrei = 7, Cheshvan = 8, Kislev = 9, Tevet = 10, Shevat = 11, Adar = 12, Adar II = 13. In a leap year month 12 is Adar I. This matches `@hebcal/core`.
- The year number changes at Tishrei. Order of months within year `y`: 7, 8, 9, 10, 11, 12, (13 in a leap year), 1, 2, 3, 4, 5, 6.
- Valid input: year `y ≥ 1`.

## 2. Part A — Fixed calendar (chapters 6–8)

### 2.1 Constants (6:2–6:12)

| Name | Value | Chalakim |
|---|---|---|
| `HOUR` | 1080 chalakim | 1,080 |
| `DAY` | 24 hours | 25,920 |
| `MONTH` (6:3) | 29 days 12 hours 793 chalakim | 765,433 |
| `BAHARAD` (6:8) | weekday 2, 5 hours, 204 chalakim = 1 day 5 h 204 p after `t = 0` | 31,524 |
| 12 months (6:4) | 354 d 8 h 876 p | 9,185,196 |
| 13 months (6:4) | 383 d 21 h 589 p | 9,950,629 |

Remainders after removing whole weeks, for checking (6:5, 6:12): month 1-12-793; regular year 4-8-876; leap year 5-21-589; 19-year cycle 2-16-595. (Format: days-hours-chalakim.)

### 2.2 Leap years (6:10–6:11)

A 19-year cycle has 235 months. Years 3, 6, 8, 11, 14, 17 and 19 of each cycle are leap years (13 months).

```
isLeap(y)        = ((7 × y + 1) mod 19) < 7
monthsBefore(y)  = floor((235 × y − 234) / 19)      // months from BaHaRaD to Tishrei of year y
```

### 2.3 Molad (6:6–6:15)

```
molad(y, k) = BAHARAD + MONTH × (monthsBefore(y) + k)     // k = 0 for Tishrei, 1 Cheshvan, ...
```

`k` counts months from Tishrei of year `y`. Nisan is `k = 6` in a regular year and `k = 7` in a leap year.

To display a molad: `day = floor(t / DAY)`, `weekday = (day mod 7) + 1`, `hours = floor((t mod DAY) / HOUR)`, `chalakim = t mod HOUR`.

### 2.4 Rosh Hashanah and the four dechiyot (7:1–7:6)

```
roshHashanah(y):
    t  = molad(y, 0)
    d  = floor(t / DAY)
    p  = t mod DAY
    wd = d mod 7                                    // 0 = Sunday

    if p ≥ 18 × HOUR:                               // molad zaken: noon or later (7:2)
        d = d + 1
    else if wd = 2 and p ≥ 9 × HOUR + 204 and not isLeap(y):          // GaTRaD (7:4)
        d = d + 1
    else if wd = 1 and p ≥ 15 × HOUR + 589 and isLeap(y − 1):         // BeTUTaKPaT (7:5)
        d = d + 1

    if (d mod 7) is 0, 3 or 5:                      // lo ADU Rosh: not Sunday, Wednesday, Friday (7:1, 7:3)
        d = d + 1

    return d                                        // eday of 1 Tishrei
```

Notes:

- The thresholds are inclusive. A molad at exactly 18 h 0 p is postponed. 17 h 1079 p is not.
- GaTRaD moves Tuesday to Wednesday, and the ADU rule then moves it to Thursday.
- BeTUTaKPaT moves Monday to Tuesday. The Rambam states the threshold as 3 hours 589 chalakim of the day in 7:5, which is 15 h 589 p. (7:6 in the Touger translation says "fourth hour", meaning during the fourth hour.)
- At most one of the first three rules applies, because they need different weekdays or hours.

### 2.5 Year and month lengths (8:5–8:10)

```
yearLength(y) = roshHashanah(y + 1) − roshHashanah(y)
```

The result is always one of 353, 354, 355 (regular year) or 383, 384, 385 (leap year). Any other value is a bug.

| Year type | Regular | Leap | Cheshvan | Kislev |
|---|---|---|---|---|
| Chaser (lacking) | 353 | 383 | 29 | 29 |
| Kesidran (in order) | 354 | 384 | 29 | 30 |
| Shalem (complete) | 355 | 385 | 30 | 30 |

All other months are fixed: Tishrei 30, Tevet 29, Shevat 30, Adar 29 (in a leap year Adar I 30 and Adar II 29), Nisan 30, Iyar 29, Sivan 30, Tammuz 29, Av 30, Elul 29.

### 2.6 Date conversion

```
hebrewToEday(y, m, d):
    e = roshHashanah(y)
    for each month mm in the order of year y:
        if mm = m: return e + d − 1                 // require 1 ≤ d ≤ length(mm)
        e = e + length(y, mm)

edayToHebrew(e):
    find y with roshHashanah(y) ≤ e < roshHashanah(y + 1)
    walk the months of y, subtracting lengths, until the remainder fits
```

Civil dates come from `JDN = eday + 347997` with any standard JDN-to-Gregorian routine. Remember that the Hebrew date starts the evening before the civil date.

## 3. Tekufot (chapters 9–10)

Tekufot are indexed `q` within Hebrew year `y`: 0 = Tishrei (autumn, at the start of year `y`), 1 = Tevet, 2 = Nisan, 3 = Tammuz.

### 3.1 Tekufat Shmuel (chapter 9)

- Solar year: 365 days 6 hours = 9,467,280 chalakim.
- Between tekufot: 91 days 7½ hours = 2,366,820 chalakim.
- The first tekufat Nisan came 7 days 9 hours 642 chalakim before the molad of Nisan of year 1 (9:3). That molad is `molad(1, 6)` = 4,624,122, so the tekufah is at `t` = 4,432,320 = 171 days exactly: the start of the night of Wednesday.

```
tekufaShmuel(y, q) = 171 × DAY + (y − 1) × 9467280 + (q − 2) × 2366820        // chalakim
```

### 3.2 Tekufat Rav Ada (chapter 10)

- Solar year: 365 days 5 hours 997 chalakim 48 regaim = 719,507,020 regaim.
- Between tekufot: 91 days 7 hours 519 chalakim 31 regaim = 179,876,755 regaim. Four of these equal one year exactly.
- Nineteen of these years equal 235 months exactly, which is why the 19-year cycle closes.
- The first tekufat Nisan came 9 hours 642 chalakim before the molad of Nisan of year 1: `t` = 4,613,760 chalakim = 178 days exactly, also the start of the night of Wednesday.

```
tekufaAda(y, q) = 178 × DAY × 76 + (y − 1) × 719507020 + (q − 2) × 179876755  // regaim
```

Divide by 76 for chalakim. The remainder is regaim.

### 3.3 Derived dates (not in these chapters)

These use Tekufat Shmuel. They are included because the app needs them. The halachic details come from other sources and are for the reviewer to confirm.

- **Birkat HaChamah** (Berachot 59b): the tekufat Nisan of Shmuel falls at the start of the night of Wednesday, with zero hours, when `(y − 1) mod 28 = 0`. The blessing is said that Wednesday morning, on `eday = floor(tekufaShmuel(y, 2) / DAY)`.
- **Tal u'matar outside Israel** (Taanit 10a): the request starts on the 60th day of Tekufat Tishrei, counting the day of the tekufah as day 1. Let `e = floor(tekufaShmuel(y, 0) / DAY)`. The 60th day is `eday = e + 59`, and the first request is at Maariv on the evening that begins it, which is the evening of civil `JDN = e + 59 + 347997 − 1`.

## 4. Part B — The Rambam's astronomical calculation (chapters 11–17)

### 4.1 Scope

Given a Hebrew date, Part B answers one question the Rambam's way: on the evening that begins this date, could the new crescent be seen from the Jerusalem region? It returns every intermediate value so the Calculator can show each step.

The method is the Rambam's own approximation, built for the evenings around the new moon and for the region of Jerusalem (about 32° north, chapter 11). It is not a general ephemeris. The app's `packages/ephemeris` handles real positions. The Rambam himself says some values are deliberately approximate because the difference does not change the result (chapter 11).

### 4.2 Epoch and day count (chapter 11)

The epoch is the start of the night of Thursday, 3 Nisan 4938 (Wednesday evening, 22 March 1178, Julian). `EPOCH_EDAY = hebrewToEday(4938, 1, 3) = 1803407`.

```
N = hebrewToEday(y, m, d) − 1803407
```

`N` is the number of whole days from the epoch evening to the evening that begins the target date. Require `N ≥ 0`. The Rambam's tables run forward only, and this spec does not define earlier dates.

The 12 signs are 30° each, starting from Aries at 0° (chapter 11): Aries 0, Taurus 1, Gemini 2, Cancer 3, Leo 4, Virgo 5, Libra 6, Scorpio 7, Sagittarius 8, Capricorn 9, Aquarius 10, Pisces 11. `sign(a) = floor(a / 30°)`.

### 4.3 Mean motion tables (12:1–2, 14:1–4, 16:2)

All values are after removing whole circles. The node moves backward, which step 4.7 handles.

| Period (days) | Sun | Moon | Course (anomaly) | Node (head) |
|---|---|---|---|---|
| Position at epoch | 7°03′32″ | 31°14′43″ | 84°28′42″ | 180°57′28″ |
| 1 | 0°59′08″ | 13°10′35″ | 13°03′54″ | 0°03′11″ |
| 10 | 9°51′23″ | 131°45′50″ | 130°39′00″ | 0°31′47″ |
| 29 | 28°35′01″ | 22°06′56″ | 18°53′04″ | 1°32′09″ |
| 100 | 98°33′53″ | 237°38′23″ | 226°29′53″ | 5°17′43″ |
| 1000 | 265°38′50″ | 216°23′50″ | 104°58′50″ | 52°57′10″ |
| 10000 | 136°28′20″ | 3°58′20″ | 329°48′20″ | 169°31′40″ |
| 354 (reference only, not used) | 348°55′15″ | 344°26′43″ | 305°00′13″ | 18°44′42″ |

```
meanPosition(body, N):
    a = epoch[body]
    for k in [10000, 1000, 100, 29, 10, 1]:         // in this order
        q = floor(N / k);  N = N − q × k
        a = a + q × table[body][k]
    return a mod 360°
```

This is decision D1 in section 6. It uses only numbers the Rambam printed, and it reproduces both worked examples to the second (they need the 100-day and 29-day entries).

**Sun's apogee (govah, 12:2).** It moves 1½ seconds in 10 days, which is exactly 9 thirds per day. Epoch position 86°45′08″ (26°45′08″ of Gemini).

```
apogee(N) = 86°45′08″ + 9 × N thirds                // keep in thirds
```

### 4.4 True sun (chapter 13)

```
meanSun    = meanPosition(SUN, N)
course     = (meanSun − apogee(N)) mod 360°         // maslul hashemesh
c          = toDegree(course) mod 360               // whole degrees (chapter 13)
if c ≤ 180:  sunEq = −equation(SUN_EQ, c)           // subtract (13:1)
else:        sunEq = +equation(SUN_EQ, 360 − c)     // add
trueSun    = (meanSun + sunEq) mod 360°             // seconds kept
trueSunMin = toMinute(trueSun)                      // used from step 4.8 on
```

`equation(table, c)` for whole degrees `c` between 0 and 180 (interpolation rule of chapters 13 and 15):

```
lo = floor(c / 10);  u = c mod 10
if u = 0: return table[lo]
return R(table[lo] + (table[lo + 1] − table[lo]) × u / 10)       // whole minutes
```

Equation tables, in degrees and minutes (13:3 for the sun, 15:6 for the moon):

| Course | Sun equation | Moon equation |
|---|---|---|
| 0° | 0°00′ | 0°00′ |
| 10° | 0°20′ | 0°50′ |
| 20° | 0°40′ | 1°38′ |
| 30° | 0°58′ | 2°24′ |
| 40° | 1°15′ | 3°06′ |
| 50° | 1°29′ | 3°44′ |
| 60° | 1°41′ | 4°16′ |
| 70° | 1°51′ | 4°41′ |
| 80° | 1°57′ | 5°00′ |
| 90° | 1°59′ | 5°05′ |
| 100° | 1°58′ | 5°08′ |
| 110° | 1°53′ | 4°59′ |
| 120° | 1°45′ | 4°40′ |
| 130° | 1°33′ | 4°11′ |
| 140° | 1°19′ | 3°33′ |
| 150° | 1°01′ | 2°48′ |
| 160° | 0°42′ | 1°56′ |
| 170° | 0°21′ | 0°59′ |
| 180° | 0°00′ | 0°00′ |

### 4.5 Mean moon at the time of sighting (14:1–6)

```
meanMoonSunset = meanPosition(MOON, N)
meanMoon       = (meanMoonSunset + seasonalAdjustment(meanSun)) mod 360°
meanCourse     = meanPosition(COURSE, N)            // emtza hamaslul
```

The seasonal adjustment moves the mean moon from the nominal 6 pm to about 20 minutes after the real sunset (14:5–6):

| Mean sun λ (lower bound included) | Adjustment |
|---|---|
| 345° ≤ λ < 15° (wraps through 0°) | 0′ |
| 15° ≤ λ < 60° | +15′ |
| 60° ≤ λ < 120° | +30′ |
| 120° ≤ λ < 165° | +15′ |
| 165° ≤ λ < 195° | 0′ |
| 195° ≤ λ < 240° | −15′ |
| 240° ≤ λ < 300° | −30′ |
| 300° ≤ λ < 345° | −15′ |

### 4.6 True moon (chapter 15)

```
elong = (meanMoon − meanSun) mod 360°

if elong ≥ 180°:           stop with status MOON_BEHIND_SUN
dbl    = 2 × elong                                  // merchak kaful (15:1)
dblDeg = toDegree(dbl)
add    = lookup in the table below; if dblDeg ≥ 64 stop with status ELONGATION_TOO_LARGE
correctCourse = (meanCourse + add × 1°) mod 360°    // maslul hanachon (15:3)
c      = toDegree(correctCourse) mod 360
if c ≤ 180:  moonEq = −equation(MOON_EQ, c)         // subtract (15:4)
else:        moonEq = +equation(MOON_EQ, 360 − c)   // add
trueMoon    = (meanMoon + moonEq) mod 360°          // seconds kept
trueMoonMin = toMinute(trueMoon)
```

| Double elongation (whole degrees) | Add to course |
|---|---|
| 0–5 | 0° |
| 6–11 | 1° |
| 12–18 | 2° |
| 19–24 | 3° |
| 25–31 | 4° |
| 32–38 | 5° |
| 39–45 | 6° |
| 46–51 | 7° |
| 52–59 | 8° |
| 60–63 | 9° |
| 64 or more | out of range |

The Rambam says that on the night of sighting the double elongation is never below 5° or above 62° (15:2). The two stop conditions cover evenings outside that window, where his procedure does not apply. Both return verdict `NOT_APPLICABLE`.

### 4.7 Node and latitude (chapter 16)

```
meanNode = meanPosition(NODE, N)
node     = (360° − meanNode) mod 360°               // position of the head, rosh (16:3)
nodeMin  = toMinute(node)

latCourse = (trueMoonMin − nodeMin) mod 360°        // maslul harochav (16:10)
c = toDegree(latCourse) mod 360
if      c ≤ 90:   r = c;        dir = +1            // north
else if c ≤ 180:  r = 180 − c;  dir = +1
else if c ≤ 270:  r = c − 180;  dir = −1            // south
else:             r = 360 − c;  dir = −1
lat1 = dir × equation(LAT, r)                       // rochav rishon, signed: north +, south −
```

When `c` is 0 or 180 the latitude is zero (16:10).

| Latitude course | Latitude |
|---|---|
| 0° | 0°00′ |
| 10° | 0°52′ |
| 20° | 1°43′ |
| 30° | 2°30′ |
| 40° | 3°13′ |
| 50° | 3°50′ |
| 60° | 4°20′ |
| 70° | 4°42′ |
| 80° | 4°55′ |
| 90° | 5°00′ |

### 4.8 Visibility (chapter 17)

All values from here on are in whole minutes.

```
long1 = trueMoonMin − trueSunMin                    // orech rishon; bring into −180°..+180°
s     = sign(trueMoonMin)                           // 0..11
northHalf = s is one of 9, 10, 11, 0, 1, 2          // Capricorn through Gemini

long2 = long1 − longitudeParallax[s]                // orech sheni
lat2  = lat1 − latitudeParallax[s]                  // rochav sheni, signed

p     = trueMoonMin mod 180°
circuit = R(|lat2| × circuitFraction(p))            // ma'gal hayareach, whole minutes
if northHalf:  long3 = long2 − sgn(lat2) × circuit  // north: subtract; south: add
else:          long3 = long2 + sgn(lat2) × circuit  // north: add; south: subtract

f     = fourthFraction[s]
adj4  = sgn(long3) × sgn(f) × R(|long3| × |f|)
long4 = long3 + adj4                                // orech revi'i

geo   = R(|lat1| × 2/3), with the sign of lat1      // menat govah hamedinah
arc   = long4 + geo                                 // keshet hare'iyah
```

On the latitude parallax: the Rambam says to subtract it from a northern latitude and add it to a southern one. With signed values that is one line, `lat2 = lat1 − parallax`. A small northern latitude can become southern.

Parallax and fourth-longitude table:

| # | Sign | Range | Longitude parallax | Latitude parallax | Fourth-longitude fraction |
|---|---|---|---|---|---|
| 0 | Aries | 0°–30° | 0°59′ | 0°09′ | +1/6 |
| 1 | Taurus | 30°–60° | 1°00′ | 0°10′ | +1/5 |
| 2 | Gemini | 60°–90° | 0°58′ | 0°16′ | +1/6 |
| 3 | Cancer | 90°–120° | 0°52′ | 0°27′ | 0 |
| 4 | Leo | 120°–150° | 0°43′ | 0°38′ | −1/5 |
| 5 | Virgo | 150°–180° | 0°37′ | 0°44′ | −1/3 |
| 6 | Libra | 180°–210° | 0°34′ | 0°46′ | −1/3 |
| 7 | Scorpio | 210°–240° | 0°34′ | 0°45′ | −1/5 |
| 8 | Sagittarius | 240°–270° | 0°36′ | 0°44′ | 0 |
| 9 | Capricorn | 270°–300° | 0°44′ | 0°36′ | +1/6 |
| 10 | Aquarius | 300°–330° | 0°53′ | 0°27′ | +1/5 |
| 11 | Pisces | 330°–360° | 0°58′ | 0°12′ | +1/6 |

Circuit fractions. The table repeats every 180°, so Libra–Pisces use the same rows as Aries–Virgo:

| Moon position p = trueMoon mod 180° (lower bound included) | Fraction |
|---|---|
| 0° ≤ p < 20° | 2/5 |
| 20° ≤ p < 40° | 1/3 |
| 40° ≤ p < 50° | 1/4 |
| 50° ≤ p < 60° | 1/5 |
| 60° ≤ p < 70° | 1/6 |
| 70° ≤ p < 80° | 1/12 |
| 80° ≤ p < 85° | 1/24 |
| 85° ≤ p < 95° | 0 |
| 95° ≤ p < 100° | 1/24 |
| 100° ≤ p < 110° | 1/12 |
| 110° ≤ p < 120° | 1/6 |
| 120° ≤ p < 130° | 1/5 |
| 130° ≤ p < 140° | 1/4 |
| 140° ≤ p < 160° | 1/3 |
| 160° ≤ p < 180° | 2/5 |

### 4.9 Verdict

```
if northHalf:  lo = 9°;   hi = 15°                  // moon in Capricorn..Gemini
else:          lo = 10°;  hi = 24°                  // moon in Cancer..Sagittarius

if long1 ≤ lo:       verdict = NOT_VISIBLE, stage = QUICK_RULE
else if long1 > hi:  verdict = VISIBLE,     stage = QUICK_RULE
else if arc ≤ 9°:    verdict = NOT_VISIBLE, stage = ARC
else if arc > 14°:   verdict = VISIBLE,     stage = ARC
else:                                                               // kitzei hare'iyah
    visible if any of:
        arc >  9° and long1 ≥ 13°
        arc > 10° and long1 ≥ 12°
        arc > 11° and long1 ≥ 11°
        arc > 12° and long1 ≥ 10°
        arc > 13° and long1 ≥  9°
    stage = LIMITS
```

The engine always computes every step through `arc`, even when a quick rule decides, so the Calculator can show them.

`VISIBLE` means "would certainly be seen in clear weather" in the Rambam's terms. It is a statement about his model, not a modern prediction.

### 4.10 Output

`visibility(y, m, d)` returns every named value above: `N`, `meanSun`, `apogee`, `sunCourse`, `sunEq`, `trueSun`, `meanMoonSunset`, `seasonalAdj`, `meanMoon`, `meanCourse`, `elong`, `dblElong`, `courseAdd`, `correctCourse`, `moonEq`, `trueMoon`, `meanNode`, `node`, `latCourse`, `lat1`, `long1`, `moonSign`, `long2`, `lat2`, `circuitFraction`, `circuit`, `long3`, `adj4`, `long4`, `geo`, `arc`, `stage`, `verdict`, plus `status` (`OK`, `MOON_BEHIND_SUN` or `ELONGATION_TOO_LARGE`). Angles are integers in arcseconds. `apogee` is in thirds.

## 5. Suggested TypeScript surface

```ts
// packages/calendar — all integers; bigint not needed below year 6000 (max t ≈ 5.7e10)
isLeap(y: number): boolean
molad(y: number, k: number): number                 // chalakim
roshHashanah(y: number): { eday: number; rules: Dechiyah[] }
yearLength(y: number): 353 | 354 | 355 | 383 | 384 | 385
monthLength(y: number, m: number): 29 | 30
hebrewToEday(y: number, m: number, d: number): number
edayToHebrew(eday: number): { y: number; m: number; d: number }
tekufaShmuel(y: number, q: 0 | 1 | 2 | 3): number   // chalakim
tekufaAda(y: number, q: 0 | 1 | 2 | 3): number      // regaim
visibility(y: number, m: number, d: number): VisibilityResult
```

`tekufaAda` reaches about 4.3 × 10¹² regaim by year 6000, which is inside the safe integer range of a JavaScript number. Do not divide before the last step.

## 6. Decisions

Each of these is a choice this spec makes where the text allows more than one reading. They are the first things the reviewer should look at. Changing one means changing this file and regenerating the vectors.

| ID | Decision | Why | Effect if changed |
|---|---|---|---|
| D1 | Mean positions are built from the printed table entries for 10000, 1000, 100, 29, 10 and 1 days, largest first. The 354-day entries are not used. | The Rambam's entries are not multiples of one another (for the sun, the 100-day entry is 3″ more than ten 10-day entries). This rule uses only printed numbers and matches both worked examples exactly. The 354-day entries differ from the others by up to 9″. | A few arcseconds in mean positions. Almost never changes a verdict. |
| D2 | Courses are rounded to whole degrees, table results to whole minutes, true positions to whole minutes before chapters 16–17, all halves up. | Chapter 13 gives the rule, and the worked examples follow it (5°0.8′ becomes 5°1′; 48°35′39″ becomes 48°36′). | Up to 1′ in intermediate values. |
| D3 | The seasonal adjustment (14:5) is chosen by the mean sun, and each range includes its lower bound. | The text says "the sun" without saying mean or true. The mean sun is already known at that step. | Changes the mean moon by 15′ on a few boundary days a year. |
| D4 | Double elongation is rounded to whole degrees before the lookup. 0–5 adds nothing. 64 or more is out of range. | The ranges in 15:3 are whole degrees. The Rambam says "5 or near it" adds nothing. | Changes the course by 1° at range edges. |
| D5 | The direction of the circuit correction (chapter 17) follows the sign of the second latitude. | The text says "if the moon's latitude is northern" at a point where the second latitude was just computed. The two readings differ only when a small northern first latitude turns southern after parallax (vector B13). | A few minutes of arc in rare cases. |
| D6 | The fourth-longitude fraction (chapter 17) is chosen by the sign the moon is in. | The translation reads "the constellation in which the third longitude is located", but the third longitude is an elongation, not a position. The worked example uses the moon's sign (Taurus). | None in the worked example. Reviewer to confirm. |
| D7 | Zodiac ranges include their lower bound and exclude their upper bound, tested on the moon's position in whole minutes. | The text gives ranges as "from the start of Aries to 20°". | Only at exact boundaries. |
| D8 | The quick rules at the start of chapter 17 decide the verdict whenever they apply, as the text says. | Over all 28,231 in-range evenings from the epoch to about year 5814, the quick rule and the full calculation disagree twice. In both, the quick rule says not visible and the full calculation says visible (vector B14). | Two evenings in 876 years. |
| D9 | Five table values use the corrected reading instead of the common printed one (section 7). | The corrected values make the tables smooth, and the worked example needs the correct 100°–110° values. | Large: see section 7. |

## 7. Text variants

Edition used: Sefaria's Mishneh Torah text, with the Touger translation and its notes on manuscript readings. The values below differ between the printed Hebrew shown there and the corrected reading. This spec uses the corrected reading in every case.

| Place | Printed Hebrew | Used here | Basis |
|---|---|---|---|
| 15:6, moon equation at 120° | 4°20′ | 4°40′ | Translator's note cites manuscripts and early printings. 4°20′ would also break the smooth fall from 4°59′ to 4°11′. |
| 15:6, moon equation at 150° | 3°48′ | 2°48′ | Translator's note calls the printed value an error. It must lie between 3°33′ (140°) and 1°56′ (160°). |
| 15:6, moon equation at 170° | 1°59′ | 0°59′ | Must lie between 1°56′ (160°) and 0 (180°). The English has 59′. No note in the edition. |
| Ch. 17, longitude parallax in Cancer | 43′ | 52′ | Bracketed correction in the Hebrew, from manuscripts. |
| Ch. 17, latitude parallax in Aquarius | 24′ | 27′ | Bracketed correction in the Hebrew, from manuscripts. |

Misprints in the worked examples that do not affect the algorithm: the example at the end of chapter 15 prints the correct course as 180 where 108 is meant, and the result as 48°33′ where the arithmetic gives 48°35′39″. The last halacha of chapter 17 calls 10°27′ the first longitude. It is the second. The first is 11°27′.

This list covers only what the Sefaria edition shows. A comparison with the Frankel or Kapach edition may find more.

## 8. Test vectors

IDs are stable. Every implementation must reproduce every value. The same data is in `rambam-vectors.json`.

### 8.1 Arithmetic identities (Part A)

| ID | Check | Expected |
|---|---|---|
| I1 | `MONTH mod (7 × DAY)` | 1 d 12 h 793 p |
| I2 | `12 × MONTH` | 354 d 8 h 876 p |
| I3 | `13 × MONTH` | 383 d 21 h 589 p |
| I4 | `(235 × MONTH) mod (7 × DAY)` | 2 d 16 h 595 p |
| I5 | Shmuel year − `12 × MONTH` (6:4) | 10 d 21 h 204 p |
| I6 | 19 Shmuel years − `235 × MONTH` (9:2) | 1 h 485 p |
| I7 | 19 Rav Ada years − `235 × MONTH` (chapter 10) | 0 |
| I8 | Rav Ada year − `12 × MONTH` (chapter 10) | 10 d 21 h 121 p 48 regaim |
| I9 | Molad 1-17-107 plus one month (6:7) | 3-5-900 |

On I9: the Rambam's example is a molad of Nisan on Sunday at 5 hours 107 chalakim of the day, which is hour 17 of the Hebrew day. The next molad is Tuesday night at 5 hours 900 chalakim.

### 8.2 Molad, dechiyot and Rosh Hashanah

Molad is shown as weekday-hours-chalakim. Weekday numbers are 1 = Sunday … 7 = Shabbat.

| ID | Year | Leap | Molad Tishrei (weekday-h-p) | Molad `t` | Rules | RH `eday` | RH weekday | RH civil (Gregorian) | Length |
|---|---|---|---|---|---|---|---|---|---|
| A1 | 1 | no | 2-5-204 | 31524 | none | 1 | 2 (Mon) | — | 355 |
| A2 | 2 | no | 6-14-0 | 9216720 | ADU | 356 | 7 (Shabbat) | — | 355 |
| A3 | 3 | yes | 3-22-876 | 18401916 | ZAKEN, ADU | 711 | 5 (Thu) | — | 383 |
| A4 | 2995 | no | 2-15-587 | 28344780947 | none | 1093548 | 2 (Mon) | — | 355 |
| A5 | 4280 | no | 3-9-136 | 40509807616 | none | 1562878 | 3 (Tue) | 0519-09-12 | 354 |
| A6 | 4938 | yes | 6-8-570 | 46738901370 | ADU | 1803199 | 7 (Shabbat) | 1177-09-03 | 383 |
| A7 | 5745 | no | 3-17-976 | 54379453576 | GATRAD, ADU | 2097974 | 5 (Thu) | 1984-09-27 | 354 |
| A8 | 5765 | yes | 3-19-287 | 54568515527 | ZAKEN, ADU | 2105268 | 5 (Thu) | 2004-09-16 | 383 |
| A9 | 5766 | no | 2-16-876 | 54578466156 | BETUTAKPAT | 2105651 | 3 (Tue) | 2005-10-04 | 354 |
| A10 | 5785 | no | 5-9-391 | 54758342911 | none | 2112590 | 5 (Thu) | 2024-10-03 | 355 |
| A11 | 5786 | no | 2-18-187 | 54767528107 | ZAKEN | 2112945 | 3 (Tue) | 2025-09-23 | 354 |
| A12 | 5787 | yes | 7-2-1063 | 54776713303 | none | 2113299 | 7 (Shabbat) | 2026-09-12 | 385 |
| A13 | 5788 | no | 6-0-572 | 54786663932 | ADU | 2113684 | 7 (Shabbat) | 2027-10-02 | 355 |
| A14 | 5789 | no | 3-9-368 | 54795849128 | GATRAD, ADU | 2114039 | 5 (Thu) | 2028-09-21 | 354 |
| A15 | 5790 | yes | 7-18-164 | 54805034324 | ZAKEN, ADU | 2114393 | 2 (Mon) | 2029-09-10 | 383 |
| A16 | 6000 | no | 1-5-818 | 56793629258 | ADU | 2191113 | 2 (Mon) | 2239-09-30 | 353 |

A4 and A5 are the nearest misses in years 1–6000: 2995 is 2 chalakim short of BeTUTaKPaT, and 4280 is 68 short of GaTRaD. A9 (5766) is the only BeTUTaKPaT year between 5700 and 5900.

| ID | Month | Molad (weekday-h-p) | Molad `t` |
|---|---|---|---|
| M1 | Tishrei 5787 | 7-2-1063 | 54776713303 |
| M2 | Kislev 5787 | 3-4-489 | 54778244169 |
| M3 | Nisan 5787 (leap year: k=7) | 3-20-134 | 54782071334 |
| M4 | Nisan 5788 (k=6) | 1-4-1010 | 54791256530 |
| M5 | Nisan of year 1 | 4-9-642 | 4624122 |

### 8.3 Date conversion

| ID | Hebrew date | (y, m, d) | `eday` | Weekday | JDN | Gregorian |
|---|---|---|---|---|---|---|
| D1 | 3 Nisan 4938 | (4938, 1, 3) | 1803407 | 5 (Thu) | 2151404 | 1178-03-30 |
| D2 | 2 Iyar 4938 | (4938, 2, 2) | 1803436 | 6 (Fri) | 2151433 | 1178-04-28 |
| D3 | 14 Tammuz 4938 | (4938, 4, 14) | 1803507 | 7 (Shabbat) | 2151504 | 1178-07-08 |
| D4 | 14 Nisan 5769 | (5769, 1, 14) | 2106933 | 4 (Wed) | 2454930 | 2009-04-08 |
| D5 | 30 Adar I 5784 | (5784, 12, 30) | 2112383 | 1 (Sun) | 2460380 | 2024-03-10 |
| D6 | 29 Adar II 5784 | (5784, 13, 29) | 2112412 | 2 (Mon) | 2460409 | 2024-04-08 |
| D7 | 30 Cheshvan 5785 | (5785, 8, 30) | 2112649 | 1 (Sun) | 2460646 | 2024-12-01 |
| D8 | 30 Kislev 5786 | (5786, 9, 30) | 2113033 | 7 (Shabbat) | 2461030 | 2025-12-20 |
| D9 | 1 Tishrei 5787 | (5787, 7, 1) | 2113299 | 7 (Shabbat) | 2461296 | 2026-09-12 |
| D10 | 29 Kislev 5787 | (5787, 9, 29) | 2113387 | 4 (Wed) | 2461384 | 2026-12-09 |
| D11 | 1 Adar II 5787 | (5787, 13, 1) | 2113478 | 4 (Wed) | 2461475 | 2027-03-10 |
| D12 | 15 Nisan 5787 | (5787, 1, 15) | 2113521 | 5 (Thu) | 2461518 | 2027-04-22 |
| D13 | 1 Tishrei 5788 | (5788, 7, 1) | 2113684 | 7 (Shabbat) | 2461681 | 2027-10-02 |
| D14 | 29 Elul 5790 | (5790, 6, 29) | 2114775 | 6 (Fri) | 2462772 | 2030-09-27 |

### 8.4 Tekufot

S2–S6 are the Rambam's own example for the year 4930 (chapter 9): tekufat Nisan at midnight of Thursday night on 8 Nisan, Tammuz on Thursday 1½ hours into the day, Tishrei on Thursday 9 hours into the day, Tevet on Friday night at 4½ hours, and the next Nisan at daybreak on Friday. S7 and S8 are Birkat HaChamah (8 April 2009 and 8 April 2037).

| ID | Tekufah | `t` (chalakim) | Weekday-h-p | Hebrew day | Gregorian (daytime of that Hebrew day) |
|---|---|---|---|---|---|
| S1 | Shmuel, Nisan 1 | 4432320 | 4-0-0 | 22 Adar 1 | — |
| S2 | Shmuel, Nisan 4930 | 46668655440 | 5-6-0 | 8 Nisan 4930 | 1170-04-02 |
| S3 | Shmuel, Tammuz 4930 | 46671022260 | 5-13-540 | 10 Tammuz 4930 | 1170-07-02 |
| S4 | Shmuel, Tishrei 4931 | 46673389080 | 5-21-0 | 13 Tishrei 4931 | 1170-10-01 |
| S5 | Shmuel, Tevet 4931 | 46675755900 | 6-4-540 | 15 Tevet 4931 | 1171-01-01 |
| S6 | Shmuel, Nisan 4931 | 46678122720 | 6-12-0 | 18 Nisan 4931 | 1171-04-02 |
| S7 | Shmuel, Nisan 5769 | 54611703360 | 4-0-0 | 14 Nisan 5769 | 2009-04-08 |
| S8 | Shmuel, Nisan 5797 | 54876787200 | 4-0-0 | 23 Nisan 5797 | 2037-04-08 |
| S9 | Shmuel, Tishrei 5787 | 54777380760 | 4-21-0 | 26 Tishrei 5787 | 2026-10-07 |
| S10 | Shmuel, Tishrei 5788 | 54786848040 | 6-3-0 | 7 Tishrei 5788 | 2027-10-08 |
| S11 | Shmuel, Nisan 5787 | 54782114400 | 5-12-0 | 1 Nisan 5787 | 2027-04-08 |
| R1 | Rav Ada, Nisan 1 | 4613760 + 0 regaim | 4-0-0 (+0r) | 29 Adar 1 | — |
| R2 | Rav Ada, Nisan 4930 | 46668430886 + 4 regaim | 3-14-86 (+4r) | 28 Adar 4930 | 1170-03-24 |
| R3 | Rav Ada, Tishrei 5787 | 54777085657 + 38 regaim | 7-11-817 (+38r) | 15 Tishrei 5787 | 2026-09-26 |
| R4 | Rav Ada, Nisan 5787 | 54781819256 + 24 regaim | 1-2-776 (+24r) | 19 Adar II 5787 | 2027-03-28 |
| R5 | Rav Ada, Nisan 5788 | 54791286453 + 72 regaim | 2-8-693 (+72r) | 29 Adar 5788 | 2028-03-27 |

| ID | Civil year | Tekufat Tishrei (Shmuel) Hebrew day | Tal u'matar begins at Maariv on the evening of |
|---|---|---|---|
| T1 | 2026 | `eday` 2113324 (2026-10-07) | 2026-12-04 (`eday` 2113383) |
| T2 | 2027 | `eday` 2113690 (2027-10-08) | 2027-12-05 (`eday` 2113749) |
| T3 | 2028 | `eday` 2114055 (2028-10-07) | 2028-12-04 (`eday` 2114114) |

### 8.5 Mean positions (Part B)

The apogee is shown to thirds. The mean moon is before the seasonal adjustment. P4 and P7 feed the Rambam's two worked examples. P8 shows decision D1: with the 354-day entry the mean sun would be 355°58′47″.

| ID | N (days) | Mean sun | Apogee | Mean moon (before seasonal adj.) | Mean course | Mean node |
|---|---|---|---|---|---|---|
| P1 | 0 | 7°03′32″ | 86°45′08″00‴ | 31°14′43″ | 84°28′42″ | 180°57′28″ |
| P2 | 1 | 8°02′40″ | 86°45′08″09‴ | 44°25′18″ | 97°32′36″ | 181°00′39″ |
| P3 | 10 | 16°54′55″ | 86°45′09″30‴ | 163°00′33″ | 215°07′42″ | 181°29′15″ |
| P4 | 29 | 35°38′33″ | 86°45′12″21‴ | 53°21′39″ | 103°21′46″ | 182°29′37″ |
| P5 | 58 | 64°13′34″ | 86°45′16″42‴ | 75°28′35″ | 122°14′50″ | 184°01′46″ |
| P6 | 99 | 104°38′14″ | 86°45′22″51‴ | 255°42′31″ | 297°54′42″ | 186°12′04″ |
| P7 | 100 | 105°37′25″ | 86°45′23″00‴ | 268°53′06″ | 310°58′35″ | 186°15′11″ |
| P8 | 354 | 355°58′38″ | 86°46′01″06‴ | 15°41′23″ | 29°28′55″ | 199°42′15″ |
| P9 | 1000 | 272°42′22″ | 86°47′38″00‴ | 247°38′33″ | 189°27′32″ | 233°54′38″ |
| P10 | 10000 | 143°31′52″ | 87°10′08″00‴ | 35°13′03″ | 54°17′02″ | 350°29′08″ |
| P11 | 123456 | 11°07′17″ | 91°53′46″24‴ | 256°32′26″ | 234°43′06″ | 238°17′50″ |
| P12 | 309892 | 171°14′49″ | 99°39′51″48‴ | 171°20′00″ | 257°25′58″ | 30°36′04″ |

### 8.6 Visibility, with every step

B1 is the Rambam's own worked example and must match the text digit for digit. B2–B16 are computed by the reference implementation. The date in the second row is the Hebrew date that begins on that evening. The Gregorian date is the civil date of the evening itself. Equations and adjustments are in degrees and minutes with their sign. The apogee is cut to whole seconds for display. Latitude is positive north, negative south.

| Step | B1 | B2 | B3 | B4 | B5 | B6 |
|---|---|---|---|---|---|---|
| N | 29 | 307353 | 307354 | 307382 | 307383 | 307414 |
| Hebrew date (evening begins) | 2 Iyar 4938 | 1 Tishrei 5780 | 2 Tishrei 5780 | 30 Tishrei 5780 | 1 Cheshvan 5780 | 2 Kislev 5780 |
| Evening of (Gregorian) | 1178-04-27 | 2019-09-29 | 2019-09-30 | 2019-10-28 | 2019-10-29 | 2019-11-29 |
| Mean sun | 35°38′33″ | 188°41′20″ | 189°40′28″ | 217°16′21″ | 218°15′29″ | 248°48′49″ |
| Apogee | 86°45′12″ | 99°33′30″ | 99°33′31″ | 99°33′35″ | 99°33′35″ | 99°33′40″ |
| Sun course (rounded) | 309 | 89 | 90 | 118 | 119 | 149 |
| Sun equation | 1°30′ | -1°59′ | -1°59′ | -1°47′ | -1°46′ | -1°03′ |
| True sun | 37°08′33″ | 186°42′20″ | 187°41′28″ | 215°29′21″ | 216°29′29″ | 247°45′49″ |
| Mean moon at sunset | 53°21′39″ | 196°27′38″ | 209°38′13″ | 218°34′34″ | 231°45′09″ | 280°13′15″ |
| Seasonal adj. | 0°15′ | 0°00′ | 0°00′ | -0°15′ | -0°15′ | -0°30′ |
| Mean moon (sighting) | 53°36′39″ | 196°27′38″ | 209°38′13″ | 218°19′34″ | 231°30′09″ | 279°43′15″ |
| Mean course | 103°21′46″ | 205°26′51″ | 218°30′45″ | 224°19′55″ | 237°23′49″ | 282°24′40″ |
| Double elongation | 35°56′12″ | 15°32′36″ | 39°55′30″ | 2°06′26″ | 26°29′20″ | 61°48′52″ |
| Added to course | 5 | 2 | 6 | 0 | 4 | 9 |
| Correct course (rounded) | 108 | 207 | 225 | 224 | 241 | 291 |
| Moon equation | -5°01′ | 2°32′ | 3°52′ | 3°48′ | 4°42′ | 4°39′ |
| True moon | 48°35′39″ | 198°59′38″ | 213°30′13″ | 222°07′34″ | 236°12′09″ | 284°22′15″ |
| Node (head) | 177°30′23″ | 103°50′46″ | 103°47′35″ | 102°18′37″ | 102°15′26″ | 100°36′59″ |
| Latitude course (rounded) | 231 | 95 | 110 | 120 | 134 | 184 |
| First latitude (+N / −S) | -3°53′ | 4°58′ | 4°42′ | 4°20′ | 3°35′ | -0°21′ |
| First longitude | 11°27′ | 12°18′ | 25°49′ | 6°39′ | 19°43′ | 36°36′ |
| Moon sign (0=Aries) | 1 | 6 | 7 | 7 | 7 | 9 |
| Second longitude | 10°27′ | 11°44′ | 25°15′ | 6°05′ | 19°09′ | 35°52′ |
| Second latitude | -4°03′ | 4°12′ | 3°57′ | 3°35′ | 2°50′ | -0°57′ |
| Circuit fraction | 1/4 | 2/5 | 1/3 | 1/4 | 1/5 | 1/12 |
| Circuit | 1°01′ | 1°41′ | 1°19′ | 0°54′ | 0°34′ | 0°05′ |
| Third longitude | 11°28′ | 13°25′ | 26°34′ | 6°59′ | 19°43′ | 35°57′ |
| Fourth-longitude adj. | 2°18′ | -4°28′ | -5°19′ | -1°24′ | -3°57′ | 6°00′ |
| Fourth longitude | 13°46′ | 8°57′ | 21°15′ | 5°35′ | 15°46′ | 41°57′ |
| Geographic adj. | -2°35′ | 3°19′ | 3°08′ | 2°53′ | 2°23′ | -0°14′ |
| Arc of vision | 11°11′ | 12°16′ | 24°23′ | 8°28′ | 18°09′ | 41°43′ |
| Stage | LIMITS | LIMITS | QUICK_RULE | QUICK_RULE | ARC | QUICK_RULE |
| Verdict | VISIBLE | VISIBLE | VISIBLE | NOT_VISIBLE | VISIBLE | VISIBLE |

| Step | B7 | B8 | B9 | B10 | B11 | B12 |
|---|---|---|---|---|---|---|
| N | 307441 | 307501 | 307531 | 307855 | 308830 | 310838 |
| Hebrew date (evening begins) | 29 Kislev 5780 | 30 Shevat 5780 | 1 Nisan 5780 | 1 Adar 5781 | 1 Cheshvan 5784 | 30 Nisan 5789 |
| Evening of (Gregorian) | 2019-12-26 | 2020-02-24 | 2020-03-25 | 2021-02-12 | 2023-10-15 | 2029-04-14 |
| Mean sun | 275°25′34″ | 334°33′55″ | 4°08′04″ | 323°29′01″ | 204°29′25″ | 23°40′09″ |
| Apogee | 99°33′44″ | 99°33′53″ | 99°33′57″ | 99°34′46″ | 99°37′12″ | 99°42′13″ |
| Sun course (rounded) | 176 | 235 | 265 | 224 | 105 | 284 |
| Sun equation | -0°08′ | 1°39′ | 1°59′ | 1°25′ | -1°56′ | 1°55′ |
| True sun | 275°17′34″ | 336°12′55″ | 6°07′04″ | 324°54′01″ | 202°33′25″ | 25°35′09″ |
| Mean moon at sunset | 275°59′01″ | 346°34′03″ | 21°51′34″ | 331°00′43″ | 217°59′58″ | 36°12′18″ |
| Seasonal adj. | -0°30′ | -0°15′ | 0°00′ | -0°15′ | -0°15′ | 0°15′ |
| Mean moon (sighting) | 275°29′01″ | 346°19′03″ | 21°51′34″ | 330°45′43″ | 217°44′58″ | 36°27′18″ |
| Mean course | 275°09′56″ | 339°03′51″ | 11°00′49″ | 284°04′04″ | 62°25′24″ | 16°54′16″ |
| Double elongation | 0°06′54″ | 23°30′16″ | 35°27′00″ | 14°33′24″ | 26°31′06″ | 25°34′18″ |
| Added to course | 0 | 3 | 5 | 2 | 4 | 4 |
| Correct course (rounded) | 275 | 342 | 16 | 286 | 66 | 21 |
| Moon equation | 5°03′ | 1°28′ | -1°19′ | 4°49′ | -4°31′ | -1°43′ |
| True moon | 280°32′01″ | 347°47′03″ | 20°32′34″ | 335°34′43″ | 213°13′58″ | 34°44′18″ |
| Node (head) | 99°11′12″ | 96°00′36″ | 94°25′16″ | 77°15′49″ | 25°38′08″ | 279°18′20″ |
| Latitude course (rounded) | 181 | 252 | 286 | 258 | 188 | 115 |
| First latitude (+N / −S) | -0°05′ | -4°45′ | -4°47′ | -4°52′ | -0°42′ | 4°31′ |
| First longitude | 5°14′ | 11°34′ | 14°26′ | 10°41′ | 10°41′ | 9°09′ |
| Moon sign (0=Aries) | 9 | 11 | 0 | 11 | 7 | 1 |
| Second longitude | 4°30′ | 10°36′ | 13°27′ | 9°43′ | 10°07′ | 8°09′ |
| Second latitude | -0°41′ | -4°57′ | -4°56′ | -5°04′ | -1°27′ | 4°21′ |
| Circuit fraction | 1/12 | 2/5 | 1/3 | 1/3 | 1/3 | 1/3 |
| Circuit | 0°03′ | 1°59′ | 1°39′ | 1°41′ | 0°29′ | 1°27′ |
| Third longitude | 4°33′ | 12°35′ | 15°06′ | 11°24′ | 9°38′ | 6°42′ |
| Fourth-longitude adj. | 0°46′ | 2°06′ | 2°31′ | 1°54′ | -1°56′ | 1°20′ |
| Fourth longitude | 5°19′ | 14°41′ | 17°37′ | 13°18′ | 7°42′ | 8°02′ |
| Geographic adj. | -0°03′ | -3°10′ | -3°11′ | -3°15′ | -0°28′ | 3°01′ |
| Arc of vision | 5°16′ | 11°31′ | 14°26′ | 10°03′ | 7°14′ | 11°03′ |
| Stage | QUICK_RULE | LIMITS | ARC | LIMITS | ARC | LIMITS |
| Verdict | NOT_VISIBLE | VISIBLE | VISIBLE | NOT_VISIBLE | NOT_VISIBLE | NOT_VISIBLE |

| Step | B13 | B14 | B15 | B16 |
|---|---|---|---|---|
| N | 312462 | 109439 | 309907 | 309895 |
| Hebrew date (evening begins) | 2 Tishrei 5794 | 1 Kislev 5238 | 16 Tishrei 5787 | 4 Tishrei 5787 |
| Evening of (Gregorian) | 2033-09-24 | 1477-11-15 | 2026-09-26 | 2026-09-14 |
| Mean sun | 184°21′38″ | 235°18′18″ | 186°01′55″ | 174°12′13″ |
| Apogee | 99°46′17″ | 91°18′43″ | 99°39′54″ | 99°39′52″ |
| Sun course (rounded) | 85 | 144 | 86 | 75 |
| Sun equation | -1°58′ | -1°12′ | -1°58′ | -1°54′ |
| True sun | 182°23′38″ | 234°06′18″ | 184°03′55″ | 172°18′13″ |
| Mean moon at sunset | 194°40′27″ | 242°58′51″ | 8°58′45″ | 210°51′45″ |
| Seasonal adj. | 0°00′ | -0°15′ | 0°00′ | 0°00′ |
| Mean moon (sighting) | 194°40′27″ | 242°43′51″ | 8°58′45″ | 210°51′45″ |
| Mean course | 354°25′58″ | 342°53′08″ | 93°24′27″ | 296°37′40″ |
| Double elongation | 20°37′38″ | 14°51′06″ | — | 73°19′04″ |
| Added to course | 3 | 2 | — | — |
| Correct course (rounded) | 357 | 345 | — | — |
| Moon equation | 0°15′ | 1°14′ | — | — |
| True moon | 194°55′27″ | 243°57′51″ | — | — |
| Node (head) | 193°18′38″ | 143°56′34″ | — | — |
| Latitude course (rounded) | 2 | 100 | — | — |
| First latitude (+N / −S) | 0°10′ | 4°55′ | — | — |
| First longitude | 12°31′ | 9°52′ | — | — |
| Moon sign (0=Aries) | 6 | 8 | — | — |
| Second longitude | 11°57′ | 9°16′ | — | — |
| Second latitude | -0°36′ | 4°11′ | — | — |
| Circuit fraction | 2/5 | 1/6 | — | — |
| Circuit | 0°14′ | 0°42′ | — | — |
| Third longitude | 11°43′ | 9°58′ | — | — |
| Fourth-longitude adj. | -3°54′ | 0°00′ | — | — |
| Fourth longitude | 7°49′ | 9°58′ | — | — |
| Geographic adj. | 0°07′ | 3°17′ | — | — |
| Arc of vision | 7°56′ | 13°15′ | — | — |
| Stage | ARC | QUICK_RULE | MOON_BEHIND_SUN | ELONGATION_TOO_LARGE |
| Verdict | NOT_VISIBLE | NOT_VISIBLE | NOT_APPLICABLE | NOT_APPLICABLE |


Notes on particular vectors:

- **B4, B7:** double elongation under 5°, so nothing is added to the course.
- **B13:** first latitude north (+0°10′), second latitude south (−0°36′). Exercises decision D5.
- **B14:** a quick-rule conflict (decision D8). The first longitude is 9°52′ with the moon in Sagittarius, so the quick rule says not visible. The full calculation gives arc 13°15′, which the limits would pass.
- **B15, B16:** out of range. Verdict `NOT_APPLICABLE`.

### 8.7 The Rambam's examples in his own figures

For 14 Tammuz 4938, N = 100 (end of chapter 13): mean sun 105°37′25″, apogee 86°45′23″, course 18°52′02″ rounded to 19°, equation 38′, true sun 104°59′25″.

For 2 Iyar 4938, N = 29 (ends of chapters 15, 16 and 17): mean sun 35°38′33″; mean moon at sighting 53°36′39″; mean course 103°21′46″; elongation 17°58′06″; double elongation 35°56′12″; add 5°; correct course 108°; equation 5°01′; true moon 48°35′39″, taken as 18°36′ of Taurus; mean node 182°29′37″; head at 177°30′23″; latitude course 231°06′; latitude 3°53′ south; true sun 7°09′ of Taurus; first longitude 11°27′; second longitude 10°27′; second latitude 4°03′; circuit 1°01′; third longitude 11°28′; add one fifth, 2°18′; fourth longitude 13°46′; two thirds of the latitude 2°35′; arc of vision 11°11′; first longitude is at least 11°, so the moon will be seen.

## 9. For the human reviewer

Please check, in this order:

1. The five corrected table values in section 7 against a critical edition.
2. Decisions D3, D5 and D6. These are readings of the text, not arithmetic.
3. The tal u'matar and Birkat HaChamah rules in section 3.3.
4. Whether the Calculator should show the quick-rule verdict or the full-calculation verdict in the two conflict cases (D8).

## 10. Out of scope

- Chapters 18–19 (how the court uses the calculation, and the direction of the crescent's horns). A later spec can add 19.
- Any modern astronomical visibility criterion. That belongs to `packages/ephemeris`.
- Dates before the epoch (3 Nisan 4938) for Part B.

## Sources

- [Mishneh Torah, Sanctification of the New Month (Sefaria)](https://www.sefaria.org/Mishneh_Torah,_Sanctification_of_the_New_Month), chapters 6–17, Hebrew text and Touger translation with notes.
- Cross-check libraries: pyluach and convertdate (Python).
