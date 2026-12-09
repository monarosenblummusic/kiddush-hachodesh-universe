# SPEC-SKY — what the sky looks like from anywhere

Version 1.0 · 8 December 2026 · for `packages/sky` (Universe phases U1–U4)

This document does for `packages/sky` what `SPEC-RAMBAM.md` does for `packages/calendar`.
It fixes the formulas, the units and the conventions. A reference implementation and test
vectors come with it:

| File | What it is |
|---|---|
| `docs/reference/sky_ref.py` | Every formula below, in plain Python (standard library only). |
| `docs/reference/sky-vectors.json` | 108 test vectors. `expected` is the reference output. `check` is an outside value it was compared with. |
| `docs/reference/sky_fit_moons.py` | The script that fitted the moon orbits to JPL Horizons (section 10). Needs the network. |

The TypeScript must reproduce every `expected` value within that vector's `tolerance`.
Never change an `expected` value to make a test pass. Stop and flag it in `STATUS.md`.

This spec does **not** touch `packages/calendar`, `SPEC-RAMBAM.md`, or the Calculator. The
Jerusalem sky of Phases 1–3 keeps using `packages/ephemeris` (astronomy-engine). See
section 16.

---

## 0. How this spec was checked

1. Every formula was typed into `sky_ref.py` from a source that was opened and read on
   8 December 2026. The sources are listed at the end.
2. `sky_ref.py` builds the vectors. For each vector it also holds a published value, where one
   exists, and fails if the two differ by more than the stated tolerance.
3. Result on 8 December 2026: **108 vectors, 0 failed checks.**

| Status in the JSON | Meaning | Count |
|---|---|---|
| `verified` | Agrees with a published value from an opened source (JPL Horizons, NASA eclipse catalogues, the Mallama & Hilton paper, NASA fact sheets, Wikipedia star data). | 75 |
| `code-checked` | Agrees with an independent program (ERFA, colour-science, astronomy-engine) or with exact geometry. | 17 |
| `computed-only` | No published value was found. The number is the reference output only. | 16 |

Positions that go **into** the vectors (planets, the Moon, eclipses, moons) were taken from JPL
Horizons on 8 December 2026 and are stored inside `sky_ref.py`, so the file runs offline.

Things that could not be verified are listed in section 15. Read that section before trusting
a number.

---

## 1. Conventions

| Item | Rule |
|---|---|
| Numbers | float64 everywhere. (Integer-only arithmetic is a rule of `packages/calendar`, not of this package.) |
| Axes | J2000 ecliptic, right-handed: x to the J2000 equinox, z to the J2000 ecliptic pole. The same axes as `packages/frames`. |
| Catalogues | Star catalogues are ICRS (equatorial). Rotate to the ecliptic about x by ε₀ = 84381.406″. The 0.02″ offset between ICRS and J2000 is ignored. |
| Units | AU inside the Solar System. Parsecs for stars. Kilometres for moons and eclipse geometry. Degrees at every function boundary. |
| Time | Julian Date (days) for Solar System work. Julian year number for stars and precession: `2000 + (jd − 2451545.0) / 365.25`. Year 0 is 1 BCE. |
| Time scale | The functions take "a time". The caller passes the app clock (UT). The difference from TDB (about 70 s today) changes no result here by more than its stated tolerance, except eclipse timing, which this package does not do. |
| Magnitudes | Johnson V, outside any atmosphere. Smaller is brighter. |
| Pure | No imports of three, React or the DOM. No clock reads. Same input, same output. |

---

## 2. Constants

| Name | Value | Source |
|---|---|---|
| `C_KM_S` | 299792.458 km/s (exact) | SI |
| `AU_KM` | 149597870.7 km (exact) | IAU 2012; JPL Astrodynamic Parameters |
| `LIGHT_S_PER_AU` | 499.004783836 s | derived; JPL lists the same value (CON-02) |
| `C_AU_DAY` | 173.1446326742 AU/day | derived (CON-01) |
| `PC_AU` | 648000/π = 206264.806247 AU (exact) | IAU 2015 definition of the parsec |
| `PC_LY` | 3.261563777 light-years | derived, Julian year (CON-03) |
| `K_PM` | 4.740470464 km/s for 1″/yr at 1 pc | derived (CON-04) |
| `EPS0` | 84381.406″ | IAU 2006; ERFA `obl06.c` |
| `M_V_SUN` | +4.83 | NASA Sun Fact Sheet |
| `V_SUN_1AU` | −26.742 | derived from `M_V_SUN`; fact sheet says −26.74; Horizons agrees to 0.001 (STAR-04) |
| `E0_LUX` | 2.54 × 10⁻⁶ lux for V = 0 | Wikipedia "Lux", citing Schlyter. See decision S3. |
| `SUN_RADIUS_KM` | 695700 | IAU 2015 nominal; astronomy-engine uses the same |
| `MOON_RADIUS_KM` | 1737.4 | astronomy-engine |
| `EARTH_EQ_RADIUS_KM` | 6378.137 | WGS-84 |
| `EARTH_SHADOW_RADIUS_KM` | 1.01 × 6378.137 = 6441.918 | Danjon's rule. See section 9.4. |

The Sun's brightness enters in one place only: `M_V_SUN`. The brightness of the Sun from
1 AU, of the Sun from Alpha Centauri, and of every planet by the generic formula all follow
from that one number.

---

## 3. Stars

### 3.1 From a catalogue row to a position and a velocity

Input: right ascension α and declination δ (degrees), parallax ϖ (mas), proper motions
μα* = μα·cos δ and μδ (mas/yr), radial velocity v_r (km/s). All at the catalogue epoch.

```
d      = 1000 / ϖ                                  parsecs
r̂      = ( cos δ cos α,  cos δ sin α,  sin δ )
p̂      = ( −sin α,       cos α,        0     )     east
q̂      = ( −sin δ cos α, −sin δ sin α, cos δ )     north
v_km/s = K_PM·d·(μα*/1000)·p̂ + K_PM·d·(μδ/1000)·q̂ + v_r·r̂
r0     = rotate( d·r̂ )                             parsecs, J2000 ecliptic, origin = SSB
v      = rotate( v_km/s ) × 1.0227121651e-6        parsecs per Julian year
```

`rotate` is the equatorial-to-ecliptic rotation of section 1. A missing radial velocity is
taken as 0. A missing or non-positive parallax means the star has no 3-D position and is
left out of the 3-D catalogue.

### 3.2 Where the star is at another time (proper motion)

```
r(t) = r0 + v · (t − epoch)            t and epoch in Julian years
```

A straight line in space. This is the whole proper-motion model. It gives the change of
direction, the change of distance and the change of brightness together.

Closest approach to the Sun: `t = −(r0·v)/(v·v)` years after the epoch, at distance
`|r0 + v·t|`.

| Use | Range | Honesty tag |
|---|---|---|
| Star positions | epoch ± 100,000 years | Model |
| Beyond that | any | Illustration (stars orbit the Galaxy; a straight line is no longer true) |

### 3.3 How bright a star looks from any point

```
m = M + 5·log10( |r_star − r_observer| / 10 pc )
M = m_catalogue − 5·log10( d_catalogue / 10 pc )
```

No dust (decision S5). The Sun is a star like any other with M = `M_V_SUN`.

### 3.4 Colour

```
B−V → T :  T = 4600 · ( 1/(0.92·(B−V) + 1.7) + 1/(0.92·(B−V) + 0.62) )      kelvin
           B−V clamped to [−0.4, 2.0]
T → (x, y) CIE 1931, T clamped to [1667, 25000] K:
   x = −0.2661239e9/T³ − 0.2343589e6/T² + 0.8776956e3/T + 0.179910     T ≤ 4000
   x = −3.0258469e9/T³ + 2.1070379e6/T² + 0.2226347e3/T + 0.240390     T > 4000
   y = −1.1063814x³ − 1.34811020x² + 2.18555832x − 0.20219683          T ≤ 2222
   y = −0.9549476x³ − 1.37418593x² + 2.09137015x − 0.16748867          2222 < T ≤ 4000
   y = +3.0817580x³ − 5.87338670x² + 3.75112997x − 0.37001483          T > 4000
(x, y) → linear sRGB:  X = x/y, Y = 1, Z = (1−x−y)/y
   R =  3.2406X − 1.5372Y − 0.4986Z
   G = −0.9689X + 1.8758Y + 0.0415Z
   B =  0.0557X − 0.2040Y + 1.0570Z
   negative channels → 0, then divide by the largest channel
```

The result is a hue with its largest channel equal to 1. Brightness comes from the
magnitude, never from the colour. A star with no colour index gets B−V = 0.65 (Sun-like).

### 3.5 From magnitude to light

```
E = E0_LUX · 10^(−0.4·m)        lux
```

The renderer works in these units (ARCHITECTURE section 5). Check: the Sun at 1 AU gives
126,382 lux; the published solar illuminance constant is 128,000 lux (COL-14).

### 3.6 Gaia magnitudes

The data pipeline converts Gaia DR3 (G, BP−RP) to (V, B−V) once, at build time:

```
G − V   = −0.02704 + 0.01424c − 0.2156c² + 0.01426c³            c = BP−RP,  σ = 0.030
BP − RP = 0.06483 + 1.575b − 0.7815b² + 0.5707b³ − 0.176b⁴ + 0.01916b⁵     b = B−V, σ = 0.066
```

The second line is solved for b by bisection on [−0.3, 2.0]. Outside −0.5 < c < 5.0 the
first line is still used and the star is flagged in the tile.

### 3.7 How big a star is (added in U3)

Added on 9 December 2026 for ARCHITECTURE section 14, question 10. Used by the star card and
wherever a star is drawn as a sphere. Vectors RAD-01 … 11 are in `sky-radius-vectors.json`
(made by `sky_ref.py --radius`), so the 108 of section 14 are unchanged.

```
T          = bv_to_temperature(B−V)                          section 3.4
BC_V(T)    = a + b·x + c·x² + …     x = log10 T              Flower (1996), coefficients of
                                                             Torres (2010) Table 1, three ranges
                                                             split at x = 3.70 and 3.90
L / L_sun  = 10^(−0.4·[(M_V + BC_V(T)) − (M_V_SUN + BC_V(T_SUN))])
R / R_sun  = √(L / L_sun) · (T_SUN / T)²                     T_SUN = 5772 K (IAU 2015 B3)
```

The Sun's bolometric correction is taken from the same table (Torres 2010, section 3: once a
table of BC_V is chosen, the Sun's bolometric magnitude is no longer free). No bolometric
magnitude of the Sun is assumed.

| Star | Rule | Published | |
|---|---|---|---|
| Sun (M_V 4.83, B−V 0.656) | 1.007 | 1 | RAD-05 |
| Sirius A | 1.70 | 1.714 ± 0.009 | RAD-06 |
| Vega | 2.49 | 2.42 polar, 2.73 equatorial | RAD-07 |
| Arcturus | 28.0 | 25.4 ± 0.2 | RAD-08, 10% large |
| Alpha Centauri A | 1.35 | 1.223 | RAD-09, 10% large |
| Barnard's Star | 0.109 | 0.194 | RAD-10, half: B−V gives 3,691 K for a 3,200 K star |
| Betelgeuse | 509 | about 640 to 764 | RAD-11, two thirds |

| Use | Range | Honesty tag |
|---|---|---|
| Radius | 4,000 K ≤ T ≤ 12,000 K and M_V ≥ −2 | Model (about 10%) |
| Radius | otherwise: red dwarfs, supergiants, the hottest stars | Illustration |

---

## 4. The Sun and any sunlit ball

```
V_sun(d)  = V_SUN_1AU + 5·log10(d / 1 AU)
α         = angle Sun–body–observer                       (phase angle)
Φ(α)      = ( sin α + (π − α)·cos α ) / π                 Lambert sphere, α in radians
V_body    = V_SUN_1AU − 2.5·log10( p·Φ(α) ) − 5·log10(R / 1 AU) + 5·log10(r·d)
```

p = geometric albedo, R = radius, r = Sun–body distance and d = observer–body distance in
AU. α is capped at 179.99°. This generic formula is used for every moon, dwarf planet and
small body that has no formula of its own. Check: Earth with p = 0.434 gives −3.98 at
r = d = 1 AU; the fact sheet says −3.99 (BODY-01).

---

## 5. The planets and the Moon

### 5.1 Planets — Mallama & Hilton (2018)

`V = 5·log10(r·d) + V₁₀(α, …)`. α in degrees. These are the formulas of *The Astronomical
Almanac*. Each was read from the paper.

| Planet | V₁₀ | Published range |
|---|---|---|
| Mercury | −0.613 + 6.3280e-2 α − 1.6336e-3 α² + 3.3644e-5 α³ − 3.4265e-7 α⁴ + 1.6893e-9 α⁵ − 3.0334e-12 α⁶ | observed 2.1°–169.5° |
| Venus | α ≤ 163.7: −4.384 − 1.044e-3 α + 3.687e-4 α² − 2.814e-6 α³ + 8.938e-9 α⁴ · α > 163.7: 236.05828 − 2.81914 α + 8.39034e-3 α² | to 179° |
| Earth | −3.99 − 1.060e-3 α + 2.054e-4 α² | modelled, not observed |
| Mars | α ≤ 50: −1.601 + 0.02267 α − 0.0001302 α² · α > 50: −0.367 − 0.02573 α + 0.0003445 α² | observed to 50° |
| Jupiter | α ≤ 12: −9.395 − 3.7e-4 α + 6.16e-4 α² · α > 12: −9.428 − 2.5·log10(1 − 1.507u − 0.363u² − 0.062u³ + 2.809u⁴ − 1.876u⁵), u = α/180 | to 130° |
| Saturn | α ≤ 6.5: −8.914 − 1.825 sin β + 0.026 α − 0.378 sin β·e^(−2.25α) | α ≤ 6.5°, β ≤ 27° |
| Saturn, globe only | −8.94 + 2.446e-4 α + 2.672e-4 α² − 1.505e-6 α³ + 4.767e-9 α⁴ | 6°–150° |
| Uranus | −7.110 − 8.4e-4 φ′ + (6.587e-3 α + 1.045e-4 α²) | to 154° |
| Neptune | V₀(year) + (7.944e-3 α + 9.617e-5 α²), V₀ = clamp(−6.89 − 0.0054·(year − 1980), −7.00, −6.89) | to 133° |

**Saturn's rings.** β_obs and β_sun are the latitudes, above the ring plane, of the observer
and of the Sun as seen from Saturn: `β = asin( pole · unit(target − Saturn) )`. Pole:
RA 40.589°, Dec 83.537° (ICRS). If the two have the same sign, β = √(β_obs·β_sun);
otherwise β = 0 (the observer sees the unlit side).

**Uranus.** φ′ = (|φ_obs| + |φ_sun|)/2, the same latitudes with Uranus's pole:
RA 257.311°, Dec −15.175°.

### 5.2 What this spec adds to the paper (decision S6)

The paper is written for observers on Earth. This project stands anywhere. Four rules fill
the gaps. Every result carries a flag `extrapolated` so the HUD can say so.

| Case | Rule |
|---|---|
| α beyond a formula's range (Earth > 170°, Jupiter > 130°, Saturn > 150°, Uranus > 154°, Neptune > 133°) | Continue with the Lambert curve, joined at the limit: `V₁₀(α) = V₁₀(limit) − 2.5·log10( Φ(α)/Φ(limit) )`. Flag it. |
| Saturn, 6.5° < α ≤ 150° | `V₁₀ = ring formula at 6.5° + globe(α) − globe(6.5°)`. Continuous at 6.5°. Flag it. |
| Uranus and Neptune phase terms | Zero for α ≤ 3.1° (Uranus) and α ≤ 1.9° (Neptune), as the Almanac does. Above: `f(α) − f(limit)`. Continuous. |
| Venus beyond 179°, Mercury outside 2.1°–169.5°, Mars beyond 120°, Saturn with β > 27° | Use the formula as it stands. Flag it. |

Mars: the paper adds two small terms for which face of Mars is turned to the observer and
for the Martian season. They are left out (decision S7). The error is up to 0.06 magnitude.

### 5.3 The Moon

```
V = −12.717 + 1.49·|α| + 0.0431·α⁴ + 5·log10( r · d / 385000.6 km )      α in radians
```

r = Sun–Moon distance in AU, d = observer–Moon distance in km. Used to α = 170°; beyond
that the Lambert rule of 5.2. Earthshine is not included. JPL Horizons gives the same
value to 0.001 magnitude at α = 147° and at α = 168° (BODY-06, BODY-07).

The full Earth seen from the Moon: Earth's formula with d = the Moon's distance gives
V = −16.94. That is 49 times the light of a full Moon (BODY-03, BODY-05).

---

## 6. Light-time

Light from a body left it at an earlier time. To draw what the observer **sees**:

```
τ₀ = 0
τₖ₊₁ = | r_body(t − τₖ) − r_observer(t) | / c          c = C_AU_DAY
stop when |τₖ₊₁ − τₖ| < 1e-10 day, at most 10 rounds
seen position = r_body(t − τ)
```

| Rule | Detail |
|---|---|
| What is retarded | The body only. The observer is where the observer is now. |
| Sunlight on the body | Not retarded a second time. The phase is computed from the body's retarded position and the Sun's position at the same retarded time. |
| Aberration | Ignored. It is at most 20″ for an observer moving with Earth. |
| Bending of light, relativistic delay | Ignored. |
| Stars | No iteration. A catalogue already holds each star as seen from the Sun. An observer at **o** sees the star where the catalogue would put it at `t + (|r| − |r − o|)/c` (in years: parsecs × 3.2616). Moving 1 pc towards a star shows it 3.26 years "newer" (MOT-05). |
| Galaxies | No light-time. Their positions are a map, not an ephemeris. |

Checks against JPL Horizons, 4 October 2021: Neptune 241.008 min, Jupiter 35.697 min,
Sun 8.320 min, Moon 1.262 s (LT-01 … LT-05). Voyager 1 on 8 December 2026: 24.03 hours.

---

## 7. Precession

Model: Vondrák, Capitaine & Wallace (2011), long-term. No nutation. Coefficients were copied
by script from the ERFA source (`ltpecl.c`, `ltpequ.c`). Valid for ±200,000 years.

With T = (year − 2000)/100, each pole is a cubic in T plus periodic terms
`C·cos(2πT/P) + S·sin(2πT/P)`. The tables are in `sky_ref.py` (8 terms for the ecliptic
pole, 14 for the equator pole).

```
P_A, Q_A  →  ecliptic pole of date (equatorial J2000 axes):
             ( P, −Q·cos ε₀ − w·sin ε₀, −Q·sin ε₀ + w·cos ε₀ ),  w = √(1 − P² − Q²)
X_A, Y_A  →  equator pole of date:  ( X, Y, √(1 − X² − Y²) )
equinox   =  unit( equator pole × ecliptic pole )
matrix    =  rows [ equinox,  equator pole × equinox,  equator pole ]      v_date = M · v_J2000
```

`precession_matrix_ecl` gives the same rotation for ecliptic coordinates.

| Check | Result |
|---|---|
| Matrix against ERFA `eraLtp`, eight epochs from 10,000 BCE to 100,000 CE | equal to 1e-11 (PRE-01 … 08) |
| Obliquity in 1900 and 2100 against the IAU 2006 polynomial | within 0.0006″ (PRE-09, 10) |
| Polaris nearest the pole | 2102, 0.460° away. Published: "around 2100, less than half a degree" (PRE-11) |
| Thuban nearest the pole | 2796 BCE, 0.098°. Published: "around 4800 years ago, 0.1°" (PRE-12) |
| Vega highest | 13,594 CE, declination +84.32°. Published values disagree with each other; see section 15 (PRE-13) |

**Where this is used.** Only for skies far from today: pole-star Journeys, the sky of
3000 BCE, "Orion falls apart". The Jerusalem sky between 1600 and 2200 keeps using
astronomy-engine, which also has nutation. The two agree at J2000 by construction.

---

## 8. Proper motion

Covered by 3.2. Checks: Barnard's Star, speed 142.6 km/s (published 142.6 ± 0.2);
closest approach in 11,720 CE at 3.77 light-years (published: "around 11,800 CE, about
3.75"); Arcturus moves 1.267° in 2,000 years (MOT-01 … 03).

---

## 9. Eclipse and shadow geometry

The same few functions serve a solar eclipse on Earth, a lunar eclipse, Io's shadow on
Jupiter, and the Sun going behind Earth as seen from the Moon.

### 9.1 Two discs on the sky

From the observer, a light source of radius R_s at distance d_s and an occulter of radius
R_o at distance d_o:

```
θ_s = asin(R_s/d_s),  θ_o = asin(R_o/d_o),  σ = angle between their centres
no eclipse   σ ≥ θ_s + θ_o   (or the occulter is the farther body)
partial      |θ_o − θ_s| < σ < θ_s + θ_o      magnitude = (θ_s + θ_o − σ) / (2θ_s)
total        σ ≤ θ_o − θ_s                    magnitude = θ_o/θ_s,  obscuration = 1
annular      σ ≤ θ_s − θ_o                    magnitude = θ_o/θ_s,  obscuration = (θ_o/θ_s)²
```

Obscuration in the partial case is the area of the lens shared by the two discs:

```
a₁ = acos( (σ² + θ_s² − θ_o²) / (2σθ_s) ),   a₂ = acos( (σ² + θ_o² − θ_s²) / (2σθ_o) )
obscuration = [ θ_s²(a₁ − sin a₁ cos a₁) + θ_o²(a₂ − sin a₂ cos a₂) ] / (π θ_s²)
```

Magnitude is the fraction of the source's **diameter** covered. Obscuration is the fraction
of its **area**. This is NASA's usage.

### 9.2 Shadow cones

D = distance between the centres of source and occulter.

```
umbra length behind the occulter   L = D·R_o / (R_s − R_o)          (R_s > R_o)
umbra half-angle                   f_u = asin( (R_s − R_o)/D )
penumbra half-angle                f_p = asin( (R_s + R_o)/D )
at axial distance x behind the occulter:
   umbra radius      ρ_u = ( R_o/sin f_u − x )·tan f_u      negative = past the tip (antumbra)
   penumbra radius   ρ_p = ( R_o/sin f_p + x )·tan f_p
```

Checks: Earth's umbra is 1,384,195 km long (published: "roughly 1.4 million km"); the
Moon's is 373,570 km at new moon (ECL-11, ECL-12).

### 9.3 Is a point in shadow?

For a point P: x = (P − occulter)·axis, s = distance of P from the axis, with
axis = unit(occulter − source). Then P is in the umbra if x > 0 and s < ρ_u, in the
penumbra if s < ρ_p. The renderer uses the same numbers to darken a surface.

### 9.4 Lunar eclipses

Positions geocentric, light-time corrected (section 6).

```
shadow radius of Earth = EARTH_SHADOW_RADIUS_KM         (Danjon's rule: +1 %)
umbral magnitude    = ( ρ_u + R_moon − s ) / ( 2·R_moon )
penumbral magnitude = ( ρ_p + R_moon − s ) / ( 2·R_moon )
gamma               = s / 6378.137
total if umbral ≥ 1 · partial if umbral > 0 · penumbral if penumbral > 0
```

Earth's atmosphere makes the shadow larger than plain geometry. NASA's page gives two
rules: Chauvenet (shadow × 1.02) and Danjon (Earth × 1.01). NASA's catalogue uses Danjon.
So does this spec (decision S11). Five eclipses from 2022 to 2029 agree with the catalogue
to 0.0006 in umbral magnitude and 0.0001 in gamma (ECL-01 … 05).

### 9.5 Solar eclipses

`gamma = shadow_axis_miss(Sun, Moon, Earth centre) / 6378.137` — the least distance from
Earth's centre to the line from the Sun through the Moon. What a person sees is section 9.1
with positions measured from where that person stands. Four eclipses, 2017 to 2027: gamma
agrees with NASA to 0.0001; magnitude at NASA's point of greatest eclipse is 0.0009 higher
than NASA's every time (ECL-06 … 09; see section 15).

This package does **not** predict when eclipses happen. It only describes the geometry at
the instant it is given. Finding eclipses stays with `packages/ephemeris`.

---

## 10. The moons' orbits

### 10.1 What was tried first, and why it was dropped

UNIVERSE-PLAN section 3 says to use the JPL table of satellite mean elements. That was
tested against JPL Horizons at the table's own epoch.

| Group | Result with the table as printed |
|---|---|
| Earth's Moon, Phobos, Deimos, Jupiter's moons, Charon, Nereid | correct at the epoch (within 0.1°) |
| Saturn's, Uranus's and Neptune's inner moons | wrong at the epoch by 5° to 165°. Titan is near its farthest point at J2000; the table's mean anomaly puts it near its nearest. |
| Phobos, Deimos, Amalthea, Proteus | period printed to 4 digits: the position is lost within a few months |

JPL itself warns on the page: "These mean orbital parameters are not intended for ephemeris
computation." So the table is not used for positions.

### 10.2 The model

A precessing ellipse **in the J2000 ecliptic frame, centred on the planet**, fitted to JPL
Horizons. Seven numbers and three rates per moon, with t in days from J2000:

```
node = node₀ + node_rate·t                 longitude of the ascending node
ϖ    = peri₀ + peri_rate·t                 longitude of periapsis
L    = L₀ + L_rate·t                       mean longitude
ω = ϖ − node,   M = L − ϖ
solve  E − e·sin E = M                     Newton, start E = M (E = π if e ≥ 0.8), stop at 1e-14
x′ = a(cos E − e),   y′ = a·√(1 − e²)·sin E
x = (cos node cos ω − sin node sin ω cos i)x′ + (−cos node sin ω − sin node cos ω cos i)y′
y = (sin node cos ω + cos node sin ω cos i)x′ + (−sin node sin ω + cos node cos ω cos i)y′
z = (sin ω sin i)x′ + (cos ω sin i)y′
```

Moons with mean eccentricity below 0.003 are stored as circles (e = 0, ϖ = node).

### 10.3 How the numbers were fitted

`sky_fit_moons.py` asks Horizons for osculating elements at 67 instants between mid-1990 and
2042, spaced in a geometric series around J2000 (0.05 day, then × 1.45 each step). The
spacing lets each angle be followed without losing count of whole turns. a, e and i are
means. node, ϖ and L are straight-line fits. The result is the `MOONS` table in `sky_ref.py`.

### 10.4 Measured accuracy

Each fit was then compared with Horizons at 40 other instants between 1970 and 2050.
"Angle" is the worst error in direction seen from the planet.

| Moon | a (km) | e | Period of L (days) | Worst angle (°) | Worst distance (%) |
|---|---|---|---|---|---|
| Moon | 382,721 | 0.0579 | 27.321682 | 2.7 | 2.52 |
| Phobos | 9,379 | 0.01522 | 0.318910 | 2.29 | 0.07 |
| Deimos | 23,459 | 0 | 1.262441 | 3.38 | 0.04 |
| Io | 422,031 | 0.00423 | 1.769138 | 0.08 | 0.08 |
| Europa | 671,267 | 0.00948 | 3.551181 | 0.74 | 0.08 |
| Ganymede | 1,070,619 | 0 | 7.154553 | 0.35 | 0.23 |
| Callisto | 1,882,927 | 0.00738 | 16.689016 | 0.11 | 0.03 |
| Amalthea | 181,994 | 0.0046 | 0.498179 | 0.79 | 0.43 |
| **Himalia** | 11,404,533 | 0.15988 | 250.561871 | **12.85** | 7.34 |
| **Mimas** | 186,020 | 0.01954 | 0.942434 | **83.32** | 2.77 |
| Enceladus | 238,412 | 0.00502 | 1.370218 | 0.56 | 0.2 |
| Tethys | 294,976 | 0 | 1.887800 | 4.25 | 0.12 |
| Dione | 377,651 | 0 | 2.736916 | 0.29 | 0.29 |
| Rhea | 527,231 | 0 | 4.517503 | 0.59 | 0.14 |
| Titan | 1,221,944 | 0.02865 | 15.945450 | 0.07 | 0.02 |
| **Hyperion** | 1,483,157 | 0.12119 | 21.277066 | **23.06** | 7.89 |
| Iapetus | 3,562,018 | 0.02823 | 79.331136 | 0.45 | 0.11 |
| Phoebe | 12,938,101 | 0.16394 | 548.855115 | 3.21 | 2.71 |
| **Miranda** | 129,873 | 0 | 1.413481 | **6.73** | 0.17 |
| Ariel | 190,945 | 0 | 2.520379 | 0.49 | 0.17 |
| Umbriel | 266,004 | 0.004 | 4.144177 | 0.18 | 0.15 |
| Titania | 436,291 | 0 | 8.705868 | 0.34 | 0.24 |
| Oberon | 583,528 | 0 | 13.463242 | 0.33 | 0.23 |
| Triton | 354,766 | 0 | 5.876731 | 2.17 | 0.01 |
| Proteus | 117,674 | 0 | 1.122315 | 0.16 | 0.07 |
| **Nereid** | 5,514,541 | 0.75 | 360.108541 | **8.57** | 11.16 |
| Charon | 19,596 | 0 | 6.387222 | 0.02 | 0.02 |

### 10.5 Rules that follow

| Rule | Detail |
|---|---|
| Earth's Moon | Always from `packages/ephemeris`. Its row above is for "a calendar anywhere" comparisons only. |
| Jupiter's four large moons | From astronomy-engine (`JupiterMoons`) when the clock is inside its range; the fit otherwise. |
| Worst angle ≤ 5° | Tag "Model". Good for standing on the moon and looking around. |
| Worst angle > 5° (Mimas, Hyperion, Miranda, Nereid, Himalia) | Tag "Model — place along the orbit is approximate". The orbit drawn is right; the moon's place on it is not. No lesson claim may depend on it. |
| Outside 1970–2050 | Tag "Illustration" for every moon in the table. |
| Re-fitting | Run `sky_fit_moons.py`. Never edit a number by hand. |

Mimas fails because its place along the orbit does not advance at a steady rate: the
error of the straight-line fit swings by tens of degrees over the decades. An extra
periodic term would fix it; that is left for U2 (section 15).

---

## 11. Cycles: months, years, leap rules

For "a calendar anywhere" (JOURNEYS section 5).

```
synodic period = 1 / | 1/P_inner − 1/P_outer |        both turn the same way
synodic period = 1 / ( 1/P_inner + 1/P_outer )        they turn opposite ways
convergents(x) = the continued-fraction approximations h/k of x
```

For a moon with sidereal period P_m around a planet with year Y, the month by phases is
`synodic_period(P_m, Y)`. Y is the planet's sidereal year. A moon whose orbit is tilted
more than 90° to the plane of the planets (section 10: Titania and the other moons of
Uranus, Triton, Charon, Phoebe) circles against its planet's motion round the Sun. For it
the second form applies, and the month by phases is shorter than the trip round the planet.
The tilt in the table is measured from the ecliptic, not from the planet's own orbit; for
these moons the difference cannot change which side of 90° they are on. The retrograde
form has no vector of its own in `sky-vectors.json`; its checks are the entries
`CA-Uranus-Titania`, `CA-Neptune-Triton` and `CA-Pluto-Charon` of `journeys-numbers.json`.
The best leap cycles are the convergents of (year ÷ month), where this year is the year of
the seasons (the tropical year) when the body table has one.
Earth: 29.530589 days; 12, 25/2, 37/3, 99/8, 136/11, **235/19**, 4131/334 (CYC-01, CYC-02).
`packages/physics` already owns the continued-fraction code (ARCHITECTURE 7.5);
`packages/sky` calls it and does not copy it.

---

## 12. Suggested TypeScript surface

```ts
// packages/sky/src/index.ts — imports @khu/time and @khu/frames only
export type Vec3 = readonly [number, number, number];

// stars
export function starState(row: { raDeg: number; decDeg: number; parallaxMas: number;
  pmRaMasYr: number; pmDecMasYr: number; rvKmS: number }): { r0Pc: Vec3; vPcPerYr: Vec3 };
export function starPosition(r0Pc: Vec3, vPcPerYr: Vec3, epochYear: number, year: number): Vec3;
export function apparentMagnitude(absMag: number, starPc: Vec3, observerPc: Vec3): number;
export function closestApproach(r0Pc: Vec3, vPcPerYr: Vec3): { years: number; distancePc: number };
export function starTimeShiftYears(starPc: Vec3, observerPc: Vec3): number;
export function bvToTemperature(bv: number): number;
export function starColour(bv: number): Vec3;                 // linear sRGB, max channel 1
export function magnitudeToLux(v: number): number;

// Sun, planets, Moon, any ball
export type Brightness = { v: number; extrapolated: boolean };
export function sunMagnitude(distanceAu: number): number;
export function phaseAngleDeg(body: Vec3, sun: Vec3, observer: Vec3): number;
export function bodyMagnitude(albedo: number, radiusKm: number, rAu: number, dAu: number, alphaDeg: number): number;
export function planetMagnitude(planet: PlanetName, g: { rAu: number; dAu: number; alphaDeg: number;
  year?: number; subObserverLatDeg?: number; subSunLatDeg?: number }): Brightness;
export function moonMagnitude(rSunMoonAu: number, dObserverMoonKm: number, alphaDeg: number): Brightness;
export function subLatitudeDeg(poleRaDec: readonly [number, number], body: Vec3, target: Vec3): number;

// light-time
export function lightTimeDays(bodyAt: (jd: number) => Vec3, observerAu: Vec3, jd: number):
  { tauDays: number; seen: Vec3 };

// precession
export function precessionMatrixEcl(year: number): readonly [Vec3, Vec3, Vec3];
export function declinationOfDateDeg(dirEcl: Vec3, year: number): number;

// shadows
export function discOverlap(thetaSrc: number, thetaOcc: number, sep: number):
  { kind: "none" | "partial" | "annular" | "total"; magnitude: number; obscuration: number };
export function eclipseFrom(observer: Vec3, source: Vec3, rSource: number, occulter: Vec3, rOcculter: number):
  ReturnType<typeof discOverlap>;
export function shadowAt(source: Vec3, rSource: number, occulter: Vec3, rOcculter: number, point: Vec3):
  { behind: number; offAxis: number; umbraRadius: number; penumbraRadius: number };
export function lunarEclipse(sunKm: Vec3, moonKm: Vec3):
  { umbral: number; penumbral: number; gamma: number; kind: "total" | "partial" | "penumbral" | "none" };

// moons
export function moonPositionKm(moon: MoonName, jd: number): Vec3;   // planet-centred, J2000 ecliptic
export const MOON_ACCURACY: Record<MoonName, { worstAngleDeg: number; from: number; to: number }>;
```

Names are suggestions. The numbers are not.

---

## 13. Decisions

| ID | Decision | Why | Effect if changed |
|---|---|---|---|
| S1 | All positions in J2000 ecliptic axes. Catalogues are rotated once by ε₀. | One frame for the whole app, the same as `packages/frames`. | Every vector with a position changes. |
| S2 | The Sun's brightness is one constant, M_V = +4.83. | NASA fact sheet. Horizons agrees to 0.001 mag. | Every planet magnitude from the generic formula and STAR-02…06 shift together. |
| S3 | V = 0 means 2.54 × 10⁻⁶ lux. | It gives the Sun 126,382 lux; the published constant is 128,000. The other value in print (the formula with −14.18 in Wikipedia "Illuminance") gives 106,000 lux for the Sun and 2.13 µlx for V = 0, close to the 2.08 µlx quoted for a star seen through clear air. | Exposure in the renderer shifts by 0.2 mag. Nothing else. |
| S4 | Star colour: B−V → temperature (Ballesteros) → black-body colour → sRGB. | Three short formulas; smooth; good to a few hundred kelvin for Sun-like stars. | Star tints change slightly. |
| S5 | No interstellar dust. | Inside 100 pc it is small. Beyond, the catalogue's own magnitudes already include it from Earth, and removing it needs a 3-D dust map. | Distant stars would brighten a little as you fly towards them. |
| S6 | Outside the published range, planet formulas continue with the Lambert curve and are flagged. | The paper is for Earth. A smooth, honest continuation is better than "unknown". | Brightness of crescent giant planets seen from behind. |
| S7 | Mars: no rotation or season terms. | Needs Mars's rotation state for ±0.06 mag. | Mars magnitudes move by up to 0.06. |
| S8 | Uranus: planetocentric latitude, not planetographic. | The difference is under 0.002 mag. The paper prints a flattening (0.0022927) that looks ten times too small; this avoids the question. | Nothing visible. |
| S9 | Light-time: retard the body, not the observer; no aberration; stars by a time shift. | Shows "what you see" correctly to 20″ with one small loop. | Apparent places move by up to 20″. |
| S10 | Proper motion is a straight line in space; no nutation in long-term precession. | Enough for ±100,000 years, which is what the Journeys need. | Far-future skies change. |
| S11 | Earth's shadow: Danjon's rule (Earth's radius × 1.01). | It is what NASA's catalogue uses; five eclipses match to 0.0006. | Lunar-eclipse magnitudes move by about 0.006 (umbral) and 0.026 (penumbral). |
| S12 | Moons: ellipses fitted to JPL Horizons in the ecliptic frame, with the measured error published. | The JPL mean-element table did not reproduce Horizons (section 10.1). | Moon positions. |
| S13 | The Moon uses the classical phase law, to 170°. | Horizons prints the same values. | Moon brightness near new moon. |

---

## 14. Test vectors

All 108 are in `sky-vectors.json`, grouped as below. The star-radius vectors of section 3.7 (RAD-01 … 11, added in U3) are in their own file, `sky-radius-vectors.json`, and the Galaxy's of section 17 (GAL-01 … 13, added in U4) in `sky-galaxy-vectors.json`. Every record has `id`, `what`, `fn`,
`input`, `expected`, `tolerance` and `check`.

| Group | IDs | Count | Checked against |
|---|---|---|---|
| constants | CON-01 … 05 | 5 | JPL, NASA, astronomy-engine |
| stars | STAR-01 … 07 | 7 | Bright Star Catalogue values, Sky & Telescope, NASA, Horizons |
| motion | MOT-01 … 05 | 5 | published Barnard's Star and Arcturus values |
| colour | COL-01 … 15 | 15 | star temperatures, colour-science, published lux values |
| bodies | BODY-01 … 07 | 7 | NASA fact sheets, Horizons |
| planets | PLA-01 … 25 | 25 | Horizons (7), Mallama & Hilton tables and text (13), none (5) |
| light_time | LT-01 … 05 | 5 | Horizons |
| precession | PRE-01 … 13 | 13 | ERFA (8), IAU 2006 (2), pole-star dates (3) |
| eclipses | ECL-01 … 12 | 12 | NASA eclipse catalogues (9), exact geometry, published umbra lengths |
| moons | MOON-01 … 12 | 12 | Horizons vectors for 1 January 2030 |
| cycles | CYC-01 … 02 | 2 | synodic month, Metonic cycle |

A few to know by heart:

| ID | What | Reference | Published | Tolerance |
|---|---|---|---|---|
| STAR-01 | Sirius from the Sun | −1.44 | −1.46 | 0.03 |
| STAR-02 | the Sun from Alpha Centauri | +0.44 | +0.5 | 0.1 |
| LT-01 | light-time Neptune → Earth, 4 Oct 2021 | 241.008 min | 241.008 min | 0.003 |
| LT-04 | light-time Voyager 1 → Earth, 8 Dec 2026 | 24.032 h | 24.032 h | 0.001 |
| PLA-09 | Venus at its brightest, 19 Dec 1989 | −4.918 | −4.92 | 0.02 |
| PLA-13 | Saturn at its brightest, 25 Dec 2032 | −0.552 | −0.55 | 0.03 |
| ECL-01 | lunar eclipse of 14 March 2025, umbral magnitude | 1.1789 | 1.1784 | 0.004 |
| ECL-06 | solar eclipse of 8 April 2024, gamma | 0.3431 | 0.3431 | 0.003 |
| PRE-11 | Polaris nearest the pole | 2102 | "around 2100" | 10 years |
| MOT-02 | Barnard's Star nearest the Sun | 11,720 CE, 3.77 ly | ~11,800 CE, ~3.75 ly | 150 yr, 0.05 ly |

---

## 15. For the human reviewer — what could not be verified

| # | Item | State |
|---|---|---|
| 1 | The Moon's phase law (5.3). | Taken from the astronomy-engine source. The original (Allen, *Astrophysical Quantities*) was not opened. Horizons output agrees at two phases. |
| 2 | Vega as pole star (PRE-13). | Reference: 13,594 CE, +84.32°. Wikipedia "Vega" says 13,724 CE, +84°14′. Wikipedia "Pole star" says about 14,500 CE, 5° from the pole. The two pages disagree. No primary source was opened. |
| 3 | Vondrák, Capitaine & Wallace (2011). | The journal blocked the download. The coefficients come from the ERFA source code, which names the paper. |
| 4 | Kim et al. colour-temperature fit (3.4). | Coefficients from Wikipedia "Planckian locus"; they match the colour-science library to 1e-6. The paper itself was not opened. |
| 5 | The rules of 5.2 (planets seen from outside Earth's range of angles). | These are this spec's own. No observations exist to check them against. They are flagged at run time. |
| 6 | Star temperatures for hot stars. | Ballesteros gives Vega 10,138 K; published 8,910–10,070 K. Fine for a colour, not for physics. |
| 7 | Solar-eclipse magnitude (ECL-06 … 09). | Always 0.0009 above NASA. Probably the Sun and Moon radii NASA uses, which the catalogue page does not state. Not confirmed. |
| 8 | Mars (PLA-17). | The paper's −2.94 for 2050 includes the terms left out here. Reference: −2.918. |
| 9 | Mimas, Hyperion, Miranda, Nereid, Himalia. | Position along the orbit is poor (table 10.4). The cause was not studied. Needs extra terms or a different fit in U2. |
| 10 | Geometric albedos of the moons. | Not collected yet. Each must come from an opened source when the catalogue is built (U2). |
| 11 | Gaia colour conversions (3.6). | Formulas read from the Gaia DR3 documentation. No star was run through them and compared with a measured V. |
| 12 | Uranus's flattening in the paper. | Printed as 0.0022927. Looks like a misprint for 0.022927. Decision S8 makes it irrelevant. |
| 13 | Time scales. | Horizons inputs are TDB; the app clock is UT. The 70-second difference is ignored. It matters for none of the tolerances above. |
| 14 | Star radii (3.7, added in U3). | Flower's coefficients from Torres (2010) Table 1, read in the arXiv copy. Flower (1996) itself was not opened. Published radii from Wikipedia starboxes, each naming its paper; the papers were not opened. Red dwarfs and supergiants disagree and are tagged Illustration. |
| 15 | The Galaxy (17, added in U4). | The Hipparcos Catalogue's section 1.5.3 itself was not opened; its three angles and matrix were read in ERFA's `icrs2g.c`, which cites it. Sgr A*'s l and b (GAL-04) are compared only with values from memory. Bland-Hawthorn & Gerhard (2016) was read in the arXiv copy. |

Also for the reviewer: the JPL mean-elements finding (10.1) contradicts a line of
UNIVERSE-PLAN. Please confirm the measured table before U2 begins.

---

## 16. Out of scope

- The calendar, the molad, the Rambam's visibility rules: `SPEC-RAMBAM.md`. Untouched.
- Where the planets and the Moon **are**: `packages/ephemeris`.
- Sunset, moonset, the crescent tests, eclipse **times**: `packages/ephemeris`.
- The Calculator's pinned sky. This package has no clock and cannot move one.
- Atmospheric extinction, refraction and sky brightness on the ground: the renderer
  (ARCHITECTURE section 5).
- Nutation, aberration, relativity.
- Rotation of planets and moons (which way a surface faces): `packages/ephemeris`
  (astronomy-engine `RotationAxis`), see ARCHITECTURE 4.6.
- Dust, variable stars, double-star orbits.

---

## 17. The Galaxy (added in U4)

Added on 9 December 2026 for U4 (JOURNEYS 6 and 7, and JOURNEYS section 7's two open items:
the pole of the Galaxy, and the Sun's lap). Vectors GAL-01 … 13 are in `sky-galaxy-vectors.json`
(made by `sky_ref.py --galaxy`), so the 108 of section 14 and the RAD vectors are unchanged.

### 17.1 The galactic frame

The Hipparcos Catalogue (ESA SP-1200, 1997, vol. 1, section 1.5.3) defines galactic coordinates in
the ICRS by three angles, held exact: the north galactic pole at right ascension 192.85948° and
declination +27.12825°, and the ascending node of the galactic equator on the ICRS equator at
galactic longitude 32.93192°. The same three angles, and the same matrix, are in SOFA/ERFA
`eraIcrs2g`, read in liberfa/erfa `src/icrs2g.c` on 9 December 2026.

```
M_gal = R3(−32.93192°) · R1(90° − 27.12825°) · R3(90° + 192.85948°)     ICRS → galactic
(l, b) = lon/lat of M_gal · unit(ra, dec)
galactic axes in the J2000 ecliptic = equ_to_ecl(M_galᵀ · eᵢ)              section 1
```

This confirms the pole JOURNEYS section 7 had typed from memory: the `J7-` numbers stand
(GAL-06 to 08 agree with `journeys-numbers.json` to 0.005°).

| | Value | ID |
|---|---|---|
| The matrix | ERFA's to 1e-11 | GAL-01 |
| The pole, from its own right ascension and declination | b = 90° | GAL-02 |
| l = 0, b = 0 in the ICRS | 266.40500°, −28.93617° (the frame tree's direction to the centre) | GAL-03 |
| Sgr A* (Reid & Brunthaler 2004 position) | l = 359.9443°, b = −0.0462° | GAL-04 |
| The north galactic pole in J2000 ecliptic | longitude 180.023°, latitude +29.811° | GAL-05 |
| The zero of longitude in J2000 ecliptic | longitude 266.840°, latitude −5.536° | GAL-06 |
| Tilt of the galactic plane to the ecliptic | 60.189° | GAL-07 |
| Where the galactic equator crosses the ecliptic | 90.023° and 270.023° | GAL-08 |

The frame tree's GALAXY frame keeps J2000 ecliptic axes (ARCHITECTURE 4.1); the galactic axes
above are a direction table inside it, used to lay the disc. The centre of the frame is the zero
of galactic coordinates, not Sgr A* itself, which lies 0.07° from it: at 8.2 kpc that is 10 pc,
far below anything drawn at the Galaxy's scale. The Sun is put in the galactic plane; it is in
fact about 25 pc north of it (Bland-Hawthorn & Gerhard 2016, z0 = 25 ± 5 pc), which is left out.

### 17.2 The Sun round the centre

From Bland-Hawthorn & Gerhard (2016), *The Galaxy in Context*, ARA&A 54, 529 (arXiv:1602.07702,
read 9 December 2026): R0 = 8.2 ± 0.1 kpc (section 3.2); the Sun's angular speed round the
centre, from the proper motion of Sgr A*, Ω_g,⊙ = 30.24 ± 0.12 km s⁻¹ kpc⁻¹, so
V_g,⊙ = 248 ± 3 km s⁻¹ (section 6.4.1); a circular orbit at the Sun, Θ0 = 238 ± 15 km s⁻¹ and
Ω0 = 29.0 ± 1.8 km s⁻¹ kpc⁻¹ (section 6.4.2).

```
V          = R0 · Ω_g,⊙                                        247.97 km/s       GAL-09
lap        = 2π / Ω_g,⊙                                        203.2 million years GAL-10
lap (circular orbit at R0) = 2π / Ω0                           211.8 million years GAL-11
arc in t years = R0 · Ω_g,⊙ · t                                200,000 years: 50.7 pc, 0.354°  GAL-12
R0 in light-years                                              26,744.8           GAL-13
```

The Sun's lap is quoted as about 200 million years (Model). Its error from Ω_g,⊙ alone is
±0.8 million years; the Sun's orbit is not a circle, and a circular orbit at R0 takes 200 to 225
million years, so no more than two figures are claimed. The deep-time dial (±200,000 years)
turns the Sun through 0.35° of its lap, one part in a thousand.

| Use | Honesty tag |
|---|---|
| Galactic coordinates of a direction | Real data (a definition) |
| The Sun's distance to the centre, its speed and its lap | Model |

---

## Sources

All opened on 8 December 2026.

- Mallama, A. & Hilton, J. L. (2018). *Computing Apparent Planetary Magnitudes for The Astronomical Almanac.* arXiv:1808.01973. Equations 2–17, tables 1–8.
- Ballesteros, F. J. (2012). *New insights into black bodies.* arXiv:1201.1809. Equation 14.
- ERFA source code: `ltp.c`, `ltpecl.c`, `ltpequ.c`, `obl06.c` (github.com/liberfa/erfa). Run through pyerfa 2.0.1.5.
- JPL Horizons API, ssd.jpl.nasa.gov/api/horizons.api — vectors, osculating elements and observer tables.
- JPL Solar System Dynamics: *Astrodynamic Parameters*; *Planetary Satellite Mean Elements*; *Planetary Satellite Physical Parameters*.
- NASA GSFC eclipse site (Espenak & Meeus): *Enlargement of Earth's Shadows*; *Five Millennium Catalog of Lunar Eclipses 2001–2100*; *Five Millennium Catalog of Solar Eclipses 2001–2100*.
- NASA NSSDC planetary fact sheets: Sun, Moon, Earth, Mars, Jupiter, Neptune.
- Gaia DR3 documentation, section 5.5.1, tables 5.7–5.10 (gea.esac.esa.int).
- HYG star database v4.1 (github.com/astronexus/HYG-Database), CC BY-SA 4.0.
- astronomy-engine 2.1.19 source, `astronomy.ts` (constants, Moon magnitude, rotation axes).
- Skyfield source, `magnitudelib.py` and its test (a second implementation of Mallama & Hilton).
- colour-science 0.4.7 (`CCT_to_xy_Kang2002`).
- Wikipedia, read as raw text: Sirius; Alpha Centauri; Barnard's Star; Arcturus; Vega; Betelgeuse; Polaris; Thuban; Pole star; Planckian locus; sRGB; Lux; Illuminance; Sunlight; Absolute magnitude; Umbra, penumbra and antumbra; Metonic cycle; Voyager 1.
- Torres, G. (2010), "On the use of empirical bolometric corrections for stars", AJ 140, 1158, arXiv:1008.3913 — Table 1 (Flower 1996 coefficients, corrected), read 9 December 2026
- Bland-Hawthorn, J. & Gerhard, O. (2016), "The Galaxy in Context", ARA&A 54, 529, arXiv:1602.07702 — sections 3.2, 6.4.1, 6.4.2, read 9 December 2026
- ERFA source code: `icrs2g.c` (the Hipparcos Catalogue's galactic frame, Perryman & ESA 1997, ESA SP-1200), read 9 December 2026
