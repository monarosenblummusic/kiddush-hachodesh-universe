#!/usr/bin/env python3
"""journeys_numbers.py — every number quoted in docs/JOURNEYS.md, computed.

Run from the repository root:

    python3 docs/reference/journeys_numbers.py --hyg PATH/hygdata_v41.csv --write
    python3 docs/reference/journeys_numbers.py            # re-computes and compares with the JSON

It needs three things:
  * sky_ref.py and rambam_ref.py, in this folder (the reference code of SPEC-SKY and SPEC-RAMBAM);
  * the Python package `astronomy-engine` (pip install astronomy-engine). It is the same
    library, by the same author, that packages/ephemeris wraps in TypeScript;
  * for the star numbers only, the HYG v4.1 catalogue file (CC BY-SA 4.0). Without --hyg
    those entries are taken from the JSON as they are and reported as "not re-computed".

Output: docs/reference/journeys-numbers.json. Each entry is one number a Journey states:
    { "id", "what", "value", "unit", "how", "tolerance" }
"how" names the engine call that will become the lesson's `check` (ARCHITECTURE 7.6).
Nobody edits a value by hand. Change the code or the inputs and run with --write.
"""
import csv
import json
import struct
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import sky_ref as S          # noqa: E402
import rambam_ref as R       # noqa: E402
import astronomy as A        # noqa: E402

OUT = os.path.join(HERE, "journeys-numbers.json")
AU_KM = 149597870.7
C_KM_S = 299792.458
PC_LY = 3.085677581491367e13 / 9460730472580.8
DEG = math.pi / 180.0
J2000 = 2451545.0

# ---------------------------------------------------------------------------------------
# Inputs that are not computed here. Each has its source.
# ---------------------------------------------------------------------------------------

# NASA NSSDC planetary fact sheets, read 8 December 2026.
#   year_d: sidereal orbit period, days.  trop_d: tropical orbit period, days (the year of the seasons;
#   NSSDC gives none for Pluto, so its sidereal period stands in).  day_h: length of the solar day, hours.
#   rot_h: sidereal rotation period, hours (negative = backwards).  tilt: obliquity to orbit, degrees.
#   a_mkm: semi-major axis, million km.  r_km: volumetric mean radius.
NSSDC = {
    "Mercury": dict(trop_d=87.968, year_d=87.969,    day_h=4222.6,   rot_h=1407.6,    tilt=0.034,  a_mkm=57.909,   r_km=2439.7),
    "Venus":   dict(trop_d=224.695, year_d=224.701,   day_h=2802.0,   rot_h=-5832.6,   tilt=177.36, a_mkm=108.210,  r_km=6051.8),
    "Mars":    dict(trop_d=686.972, year_d=686.980,   day_h=24.6597,  rot_h=24.6229,   tilt=25.19,  a_mkm=227.956,  r_km=3389.5),
    "Jupiter": dict(trop_d=4330.595, year_d=4332.589,  day_h=9.9259,   rot_h=9.9250,    tilt=3.13,   a_mkm=778.479,  r_km=69911.0),
    "Saturn":  dict(trop_d=10746.94, year_d=10755.699, day_h=10.656,   rot_h=10.656,    tilt=26.73,  a_mkm=1432.041, r_km=58232.0),
    "Uranus":  dict(trop_d=30588.74, year_d=30685.400, day_h=17.24,    rot_h=-17.24,    tilt=97.77,  a_mkm=2867.043, r_km=25362.0),
    "Neptune": dict(trop_d=59799.9, year_d=60189.018, day_h=16.11,    rot_h=16.11,     tilt=28.32,  a_mkm=4514.953, r_km=24622.0),
    "Pluto":   dict(trop_d=90560.0, year_d=90560.0,   day_h=153.2820, rot_h=-153.2928, tilt=119.51, a_mkm=5869.656, r_km=1188.0),
}
# The Earth: sidereal year and month as in sky-vectors.json CYC-01; tropical year as in STORYBOARDS Lesson 10.
EARTH = dict(year_d=365.256363, tropical_d=365.2422, day_h=24.0, r_km=6371.0)
R_SUN_KM = 695700.0          # as in sky-vectors.json ECL-11
R_EARTH_EQ_KM = 6378.137
R_MOON_KM = 1737.4

# Galactic centre direction, exactly as packages/ephemeris/src/index.ts has it (Sgr A*), and the
# Sun's distance from it, as SUN_GALACTOCENTRIC_PC there.
GC_RA_DEG, GC_DEC_DEG = 266.40499, -28.93617
SUN_GALACTOCENTRIC_PC = 8200.0

# The molad of Tishrei 5787 in chalakim, as quoted in ARCHITECTURE 7.6; re-computed below with rambam_ref.
MOLAD_TISHREI_5787 = 54776713303
JER_LON_DEG = 35.2354        # ARCHITECTURE section 3

ORION = ["Betelgeuse", "Rigel", "Bellatrix", "Saiph", "Alnitak", "Alnilam", "Mintaka"]
DIPPER = ["Dubhe", "Merak", "Phecda", "Megrez", "Alioth", "Mizar", "Alkaid"]

# ---------------------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------------------

entries = []


def put(id_, what, value, unit, how, tol):
    entries.append(dict(id=id_, what=what, value=value, unit=unit, how=how, tolerance=tol))


def t_of(jd_ut):
    return A.Time(jd_ut - J2000)


def jd_of(time):
    return time.ut + J2000


def civil(jd_ut):
    """Gregorian from 15 October 1582, Julian before, labelled (ARCHITECTURE section 3)."""
    if jd_ut >= 2299160.5:
        u = t_of(jd_ut).Utc()
        return "%04d-%02d-%02d %02d:%02d UT" % (u.year, u.month, u.day, u.hour, u.minute)
    jdn = int(math.floor(jd_ut + 0.5))
    y, m, d = R.jdn_to_julian(jdn)[:3]
    minutes = int(round(((jd_ut + 0.5) - jdn) * 1440.0))
    return "%04d-%02d-%02d %02d:%02d UT (Julian calendar)" % (y, m, d, minutes // 60, minutes % 60)


def vec(v):
    return (v.x, v.y, v.z)


def moon_synodic(p_moon_d, year_d, retrograde=False):
    """Days from one 'new moon' to the next, seen from the planet. SPEC-SKY section 11."""
    return S.synodic_period(p_moon_d, year_d, retrograde)


def moon_row(name):
    return [m for m in S.MOONS if m["name"] == name][0]


def moon_period(name):
    """Days for the moon's mean longitude to go once round (SPEC-SKY 10.4). Always positive."""
    for m in S.MOONS:
        if m["name"] == name:
            return 360.0 / abs(m["L_rate"])
    raise KeyError(name)


def cf_with_error(x, count, unit_d):
    """Convergents p/q of x, with how far q*x is from p, in days."""
    out = []
    for p, q in S.convergents(x, count):
        out.append([int(p), int(q), round((q * x - p) * unit_d, 4)])
    return out


# ---------------------------------------------------------------------------------------
# J1  Ride a beam of light
# ---------------------------------------------------------------------------------------

def journey_1():
    jd = 2459491.5                                  # 4 October 2021, 0h UT: the date of vectors LT-01..05
    t = t_of(jd)
    for body in ["Mercury", "Venus", "Earth", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune"]:
        r = A.HelioDistance(getattr(A.Body, body), t)
        put("J1-" + body, "light-time from the Sun to %s, 4 Oct 2021" % body, round(r * AU_KM / C_KM_S / 60.0, 2),
            "minutes", "length(ephemeris.bodyPosition(%s) - Sun) / c" % body, 0.02)
    put("J1-AU", "light-time across exactly 1 AU", round(AU_KM / C_KM_S, 3), "seconds", "sky.lightTimeSeconds(1)", 0.001)
    put("J1-Moon", "light-time from the Moon to the Earth, 4 Oct 2021 (vector LT-05)", 1.2616, "seconds", "sky-vectors LT-05", 0.0005)
    put("J1-Voyager", "light-time from Voyager 1 to the Earth, 8 Dec 2026 (vector LT-04)", 24.0321, "hours", "sky-vectors LT-04", 0.001)
    put("J1-lightday", "one light-day", round(C_KM_S * 86400.0 / AU_KM, 2), "AU", "c * 86400 s", 0.01)
    ac = S.STARS["Rigil Kentaurus"]
    put("J1-AlphaCen", "light-time from the Sun to Alpha Centauri (HYG v4.1 distance)", round(ac["dist_pc"] * PC_LY, 2),
        "years", "catalog distance in parsecs * 3.2616", 0.01)
    # how long the beam needs for one Earth diameter and for the Earth-Moon distance
    put("J1-EarthWidth", "light-time across the Earth's diameter", round(2 * R_EARTH_EQ_KM / C_KM_S * 1000.0, 1), "milliseconds",
        "2 * 6378.137 km / c", 0.1)


# ---------------------------------------------------------------------------------------
# J2  The molad seen from the Moon
# ---------------------------------------------------------------------------------------

def elong_and_geometry(jd):
    t = t_of(jd)
    moon = vec(A.GeoMoon(t))                         # Earth -> Moon, AU, J2000 equator
    sun = vec(A.GeoVector(A.Body.Sun, t, False))     # Earth -> Sun, geometric
    e = S.angle_between(moon, sun) / DEG             # the Moon's elongation = the Earth's phase angle seen from the Moon
    d_km = S.v_norm(moon) * AU_KM
    r_sun_moon_au = S.v_norm(S.v_sub(sun, moon))
    # phase angle of the Moon seen from the Earth's centre: angle at the Moon between Sun and Earth
    a_moon = S.angle_between(S.v_sub(sun, moon), S.v_scale(moon, -1.0)) / DEG
    return e, d_km, r_sun_moon_au, a_moon, S.v_norm(sun)


def journey_2():
    assert R.molad(5787, 0) == MOLAD_TISHREI_5787
    jd_molad = 347996.25 + MOLAD_TISHREI_5787 / 25920.0 - JER_LON_DEG / 360.0
    put("J2-molad-jd", "the molad of Tishrei 5787 on the real timeline (ARCHITECTURE section 3)", round(jd_molad, 4),
        "JD (UT)", "time.jdFromChalakim(calendar.molad(5787, 0))", 0.0001)
    put("J2-molad-civil", "the same instant as a civil date", civil(jd_molad), "text", "time.civilFromJd", 0)
    new = A.SearchMoonPhase(0.0, t_of(jd_molad - 3.0), 6.0)
    jd_new = jd_of(new)
    put("J2-true-new", "the true new Moon nearest that molad", civil(jd_new), "text", "ephemeris.nextNewMoon", 0)
    put("J2-molad-minus-new", "molad minus true new Moon", round((jd_molad - jd_new) * 24.0, 2), "hours",
        "time.jdFromChalakim(calendar.molad(5787,0)) - ephemeris.nextNewMoon", 0.02)

    e0 = elong_and_geometry(jd_new)[0]
    put("J2-new-elong", "the Moon's distance from the Sun's centre at the true new Moon (it passed north or south of the Sun)", round(e0, 2), "degrees",
        "angle(Moon, Sun) at ephemeris.nextNewMoon", 0.02)
    put("J2-new-earth-lit", "share of the Earth lit, seen from the Moon at the true new Moon", round(50.0 * (1.0 + math.cos(e0 * DEG)), 2), "percent",
        "(1 + cos(phase angle)) / 2", 0.02)
    obs = A.Observer(31.778, 35.2354, 750.0)
    for hd in [(5787, 7, 1), (5787, 7, 2)]:
        start = 347996.25 + R.heb_to_eday(*hd) - JER_LON_DEG / 360.0 - 0.25
        ss = A.SearchRiseSet(A.Body.Sun, obs, A.Direction.Set, t_of(start), 1.0)
        jd_e = jd_of(ss) + 20.0 / 1440.0
        ee, _, _, aa, _ = elong_and_geometry(jd_e)
        put("J2-eve-%d-%d-%d" % hd, "the evening that begins %d Tishrei 5787, 20 min after sunset in Jerusalem: instant, hours since the true new Moon, "
            "Moon-Sun distance, share of the Moon lit, share of the Earth lit seen from the Moon" % hd[2],
            [civil(jd_e), round((jd_e - jd_new) * 24.0, 1), round(ee, 2), round(50.0 * (1.0 + math.cos(aa * DEG)), 2), round(50.0 * (1.0 + math.cos(ee * DEG)), 2)],
            "text, hours, degrees, percent, percent", "the Calculator's pin; angle(Moon, Sun); phase", [0, 0.1, 0.02, 0.02, 0.02])

    def dm(arcsec):
        return "%d° %02d′" % (abs(arcsec) // 3600, abs(arcsec) % 3600 // 60)
    for hd in [(5787, 7, 1), (5787, 7, 2), (4938, 2, 2)]:
        v = R.visibility(R.days_from_epoch(*hd))
        put("J2-rambam-%d-%d-%d" % hd, "the Rambam's reckoning for the evening that begins %d-%d-%d: first longitude, arc of vision (reached only when the quick rule does not decide), verdict, deciding stage" % hd,
            [dm(v["long1"]), dm(v["arc"]) if v["stage"] != "QUICK_RULE" else "not reached", v["verdict"], v["stage"]],
            "degrees and minutes, degrees and minutes, text, text", "calendar.visibility (SPEC-RAMBAM; rambam_ref.visibility)", 0)

    e, d_km, r_sm, a_moon, r_sun = elong_and_geometry(jd_molad)
    k_earth = (1.0 + math.cos(e * DEG)) / 2.0
    k_moon = (1.0 + math.cos(a_moon * DEG)) / 2.0
    put("J2-elong", "the Moon's distance from the Sun in the sky at the molad, from the Earth's centre", round(e, 2), "degrees",
        "angle(ephemeris Moon, ephemeris Sun) at the molad", 0.02)
    put("J2-earth-lit", "share of the Earth's disc that is lit, seen from the Moon at the molad", round(100.0 * k_earth, 2), "percent",
        "(1 + cos(phase angle)) / 2", 0.02)
    put("J2-moon-lit", "share of the Moon's disc that is lit, seen from the Earth at the molad", round(100.0 * k_moon, 2), "percent",
        "(1 + cos(phase angle)) / 2", 0.02)
    put("J2-sum", "the two lit shares added", round(100.0 * (k_earth + k_moon), 2), "percent", "sum of the two", 0.05)
    v_earth = S.planet_magnitude("Earth", r_sun, d_km / AU_KM, e)[0]
    put("J2-earth-mag", "the Earth's magnitude seen from the Moon at the molad", round(v_earth, 2), "magnitude",
        "sky.planetMagnitude('Earth', ...)", 0.02)
    put("J2-earth-lux", "earthlight on the Moon's ground at the molad", round(S.magnitude_to_lux(v_earth), 2), "lux",
        "sky.magnitudeToLux", 0.05)
    put("J2-moon-lux", "full moonlight on the Earth's ground (vector BODY-04)", round(S.magnitude_to_lux(-12.717), 3), "lux",
        "sky.magnitudeToLux(-12.717)", 0.005)
    put("J2-ratio", "full Earth over full Moon in brightness (vector BODY-05)", 48.8, "times", "sky-vectors BODY-05", 0.1)
    earth_diam = 2.0 * math.asin(R_EARTH_EQ_KM / d_km) / DEG
    moon_diam = 2.0 * math.asin(R_MOON_KM / d_km) / DEG
    sun_diam = 2.0 * math.asin(R_SUN_KM / (r_sm * AU_KM)) / DEG
    put("J2-earth-diam", "width of the Earth in the Moon's sky at the molad", round(earth_diam, 3), "degrees", "2 asin(R/d)", 0.005)
    put("J2-moon-diam", "width of the Moon in the Earth's sky at the same instant (from the centre)", round(moon_diam, 3), "degrees", "2 asin(R/d)", 0.005)
    put("J2-sun-diam", "width of the Sun in the Moon's sky at the molad", round(sun_diam, 3), "degrees", "2 asin(R/d)", 0.005)
    put("J2-width-ratio", "Earth's width over Moon's width", round(R_EARTH_EQ_KM / R_MOON_KM, 2), "times", "radius ratio", 0.01)
    put("J2-area-ratio", "Earth's disc area over Moon's disc area", round((R_EARTH_EQ_KM / R_MOON_KM) ** 2, 1), "times", "radius ratio squared", 0.1)

    # the first evening the Rambam's own example treats: 2 Iyar 4938, 20 minutes after sunset in Jerusalem
    eday = R.heb_to_eday(4938, 2, 2)
    start = 347996.25 + eday - JER_LON_DEG / 360.0 - 0.25          # about noon UT before that evening
    sunset = A.SearchRiseSet(A.Body.Sun, obs, A.Direction.Set, t_of(start), 1.0)
    jd_eve = jd_of(sunset) + 20.0 / 1440.0
    e2, d2, _, a2, _ = elong_and_geometry(jd_eve)
    put("J2-example-civil", "20 minutes after sunset in Jerusalem on the evening of 2 Iyar 4938", civil(jd_eve), "text",
        "ephemeris.sunset + 20 min (the Calculator's pin)", 0)
    put("J2-example-elong", "the Moon's distance from the Sun that evening (modern, geocentric)", round(e2, 2), "degrees",
        "angle(Moon, Sun)", 0.02)
    put("J2-example-moon-lit", "share of the Moon lit that evening, seen from the Earth", round(50.0 * (1.0 + math.cos(a2 * DEG)), 2), "percent",
        "(1 + cos(phase angle)) / 2", 0.02)
    put("J2-example-earth-lit", "share of the Earth lit that evening, seen from the Moon", round(50.0 * (1.0 + math.cos(e2 * DEG)), 2), "percent",
        "(1 + cos(phase angle)) / 2", 0.02)

    # the Earth hangs in one place: libration over a year
    lons, lats = [], []
    for i in range(0, 366 * 4):
        lib = A.Libration(t_of(jd_molad + i / 4.0))
        lons.append(lib.elon)
        lats.append(lib.elat)
    put("J2-libration-lon", "how far the Earth wanders east-west in the Moon's sky over the year after that molad", [round(min(lons), 2), round(max(lons), 2)],
        "degrees", "ephemeris libration in longitude, min and max over 366 days", 0.05)
    put("J2-libration-lat", "how far it wanders north-south", [round(min(lats), 2), round(max(lats), 2)], "degrees",
        "ephemeris libration in latitude, min and max over 366 days", 0.05)

    return jd_molad


def journey_2_eclipses():
    # 14 March 2025, greatest eclipse (inputs of vector ECL-01): the Earth covers the Sun, seen from the Moon
    v = json.load(open(os.path.join(HERE, "sky-vectors.json")))
    ecl = {x["id"]: x for x in v["eclipses"]}
    sun, moon = ecl["ECL-01"]["input"]["sun_km"], ecl["ECL-01"]["input"]["moon_km"]
    d_me = S.v_norm(moon)
    d_ms = S.v_norm(S.v_sub(sun, moon))
    earth_r = math.asin(R_EARTH_EQ_KM / d_me) / DEG
    sun_r = math.asin(R_SUN_KM / d_ms) / DEG
    sep = S.angle_between(S.v_scale(moon, -1.0), S.v_sub(sun, moon)) / DEG
    put("J2-le-earth-radius", "radius of the Earth's disc from the Moon's centre, 14 Mar 2025", round(earth_r, 3), "degrees", "asin(R/d)", 0.003)
    put("J2-le-sun-radius", "radius of the Sun's disc from there", round(sun_r, 3), "degrees", "asin(R/d)", 0.003)
    put("J2-le-sep", "distance between their centres at greatest eclipse", round(sep, 3), "degrees", "angle(Earth, Sun) from the Moon", 0.003)
    put("J2-le-covered", "is the whole Sun behind the Earth? (separation + Sun radius < Earth radius)", bool(sep + sun_r < earth_r), "yes/no",
        "sky.eclipseFrom(moon, Sun, Earth).kind == 'total'", 0)
    # 8 April 2024 (inputs of vector ECL-06): the Moon's shadow on the Earth, seen from the Moon
    sun, moon = ecl["ECL-06"]["input"]["sun_km"], ecl["ECL-06"]["input"]["moon_km"]
    cones = S.shadow_cones(R_SUN_KM, R_MOON_KM, S.v_norm(S.v_sub(sun, moon)))
    umbra_len = cones[0]
    d_me = S.v_norm(moon)
    put("J2-se-umbra-len", "length of the Moon's dark shadow cone, 8 Apr 2024", round(umbra_len), "km", "sky.shadowCones", 50)
    put("J2-se-moon-dist", "distance from the Moon's centre to the Earth's centre then", round(d_me), "km", "ephemeris", 50)
    # width of the umbra where it meets the Earth's surface nearest the Moon (centre distance minus the Earth's radius; shadow axis offset ignored)
    half = math.atan(R_MOON_KM / umbra_len)
    width = 2.0 * (umbra_len - (d_me - R_EARTH_EQ_KM)) * math.tan(half)
    put("J2-se-umbra-width", "width of the dark shadow where the cone reaches the Earth's near side (rough: axis offset ignored)", round(width), "km",
        "2 (L - (d - R_earth)) tan(half angle)", 30)
    put("J2-se-spot-angle", "that spot's width seen from the Moon", round(2.0 * math.atan(width / 2.0 / (d_me - R_EARTH_EQ_KM)) / DEG * 60.0, 1), "arcminutes",
        "2 atan(w / 2d)", 0.5)


# ---------------------------------------------------------------------------------------
# J3  Grand tour of the planets
# ---------------------------------------------------------------------------------------

def journey_3():
    full_moon_lux = S.magnitude_to_lux(-12.717)
    for name in ["Mercury", "Venus", "Earth", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune", "Pluto"]:
        a_au = 1.0 if name == "Earth" else NSSDC[name]["a_mkm"] * 1e6 / AU_KM
        mag = S.sun_magnitude(a_au)
        diam = 2.0 * math.asin(R_SUN_KM / (a_au * AU_KM)) / DEG * 60.0
        lux = S.magnitude_to_lux(mag)
        put("J3-sun-" + name, "the Sun from %s at its mean distance (%.3f AU): magnitude, width, light, light in full Moons" % (name, a_au),
            [round(mag, 2), round(diam, 2), round(lux, 1) if lux > 10 else round(lux, 2), round(lux / full_moon_lux)],
            "magnitude, arcminutes, lux, times", "sky.sunMagnitude, 2 asin(R/d), sky.magnitudeToLux", [0.01, 0.02, 0.5, 5])
    put("J3-earth-from-mars", "the Earth at its brightest from Mars, 30 July 2005 (vector PLA, Earth from Mars)", -2.549, "magnitude", "sky-vectors planets group", 0.01)

    # Earth and Moon as a double star from Mars on the Journey's date
    jd = 2461295.5          # 12 September 2026, 0h UT = the day of 1 Tishrei 5787
    t = t_of(jd)
    e = vec(A.HelioVector(A.Body.Earth, t)); m = vec(A.HelioVector(A.Body.Mars, t)); mo = vec(A.GeoMoon(t))
    d_au = S.v_norm(S.v_sub(e, m))
    sep = S.angle_between(S.v_sub(e, m), S.v_sub(S.v_add(e, mo), m)) / DEG * 60.0
    put("J3-mars-earth-dist", "Mars to Earth, 12 Sep 2026", round(d_au, 3), "AU", "ephemeris", 0.002)
    put("J3-mars-earth-moon-sep", "gap between the Earth and the Moon in Mars's sky then", round(sep, 1), "arcminutes", "angle(Earth, Moon) from Mars", 0.2)
    put("J3-mars-lighttime", "light-time Mars to Earth then", round(d_au * AU_KM / C_KM_S / 60.0, 1), "minutes", "distance / c", 0.1)

    # Phobos: a moon that rises in the west
    p_ph = moon_period("Phobos"); p_de = moon_period("Deimos")
    rot_d = NSSDC["Mars"]["rot_h"] / 24.0
    put("J3-phobos-period", "Phobos, once round Mars (fitted, SPEC-SKY 10.4)", round(p_ph * 24.0, 2), "hours", "sky MOONS table", 0.01)
    put("J3-phobos-rise", "time from one Phobos-rise to the next on Mars (it outruns the planet's spin, so it rises in the west)",
        round(1.0 / (1.0 / p_ph - 1.0 / rot_d) * 24.0, 2), "hours", "1 / (1/P_phobos - 1/P_spin)", 0.02)
    put("J3-deimos-rise", "time from one Deimos-rise to the next on Mars (it rises in the east, slowly)",
        round(1.0 / (1.0 / rot_d - 1.0 / p_de) * 24.0, 1), "hours", "1 / (1/P_spin - 1/P_deimos)", 0.2)
    for name in ["Mars", "Jupiter", "Saturn", "Uranus", "Neptune"]:
        put("J3-year-" + name, "%s's year in Earth years" % name, round(NSSDC[name]["year_d"] / EARTH["year_d"], 2), "Earth years",
            "NSSDC sidereal period / 365.256363", 0.01)
    put("J3-tilt-uranus", "Uranus's tilt (NSSDC)", NSSDC["Uranus"]["tilt"], "degrees", "body table", 0.01)
    put("J3-tilt-earth-mars", "tilt of Mars (NSSDC); the Earth's in 2000 (IAU value used by SPEC-SKY)", [NSSDC["Mars"]["tilt"], round(S.obliquity_of_date_deg(2000.0), 2)], "degrees",
        "body table; sky.obliquityOfDate(2000)", 0.01)
    # Jupiter's three inner large moons keep step
    io, eu, ga = moon_period("Io"), moon_period("Europa"), moon_period("Ganymede")
    lap = abs(360.0 / io - 3.0 * 360.0 / eu + 2.0 * 360.0 / ga)
    put("J3-laplace", "Io, Europa, Ganymede: daily motions n1 - 3 n2 + 2 n3, size of what is left (zero means they keep perfect step); and n1 itself",
        [round(lap, 4), round(360.0 / io, 2)], "degrees per day", "from the fitted periods", [0.002, 0.01])
    put("J3-io-europa", "Europa's period over Io's; Ganymede's over Europa's", [round(eu / io, 4), round(ga / eu, 4)], "ratio", "fitted periods", 0.0005)


# ---------------------------------------------------------------------------------------
# J4  The Sun as a star          J5  Orion falls apart          (stars)
# ---------------------------------------------------------------------------------------

def star_vec(row):
    """Heliocentric position in parsecs, J2000 equatorial axes."""
    return S.v_scale(S.radec_to_unit(row["ra_deg"], row["dec_deg"]), row["dist_pc"])


def constellation_of(direction):
    ra = math.atan2(direction[1], direction[0]) / DEG % 360.0
    dec = math.asin(direction[2] / S.v_norm(direction)) / DEG
    c = A.Constellation(ra / 15.0, dec)
    return c.name, round(ra / 15.0, 2), round(dec, 1)


def journey_4():
    m_sun = 4.83
    for au in [1.0, 30.07, 100.0, 1000.0, 10000.0]:
        put("J4-sun-%g" % au, "the Sun's magnitude from %g AU" % au, round(S.sun_magnitude(au), 2), "magnitude", "sky.sunMagnitude", 0.01)
    d_sirius = 10.0 ** ((-1.44 - m_sun) / 5.0 + 1.0)
    d_limit = 10.0 ** ((6.5 - m_sun) / 5.0 + 1.0)
    put("J4-as-sirius", "distance at which the Sun looks as bright as Sirius does from home (magnitude -1.44)",
        [round(d_sirius, 3), round(d_sirius * PC_LY, 2)], "parsecs, light-years", "solve sky.apparentMagnitude(4.83, d) = -1.44", 0.01)
    put("J4-limit", "distance at which the Sun fades to magnitude 6.5, the naked-eye limit",
        [round(d_limit, 1), round(d_limit * PC_LY, 1)], "parsecs, light-years", "solve sky.apparentMagnitude(4.83, d) = 6.5", 0.1)
    ac = star_vec(S.STARS["Rigil Kentaurus"]); si = star_vec(S.STARS["Sirius"])
    put("J4-sun-from-acen", "the Sun from Alpha Centauri (vector STAR-02)", 0.441, "magnitude", "sky-vectors STAR-02", 0.005)
    put("J4-sun-in", "constellation the Sun is in, seen from Alpha Centauri; its RA (hours) and Dec (degrees) there",
        list(constellation_of(S.v_scale(ac, -1.0))), "name, hours, degrees", "direction = -(star position); ephemeris constellation lookup", 0)
    put("J4-sirius-from-acen", "Sirius from Alpha Centauri (vector STAR-05)", -1.22, "magnitude", "sky-vectors STAR-05", 0.005)
    put("J4-sirius-in", "constellation Sirius is in, seen from Alpha Centauri", list(constellation_of(S.v_sub(si, ac))), "name, hours, degrees",
        "direction = Sirius - Alpha Centauri", 0)
    put("J4-sirius-shift", "how far Sirius has moved on the sky between home and Alpha Centauri",
        round(S.angle_between(si, S.v_sub(si, ac)) / DEG, 1), "degrees", "angle between the two directions", 0.1)
    be = star_vec(S.STARS["Betelgeuse"])
    put("J4-sirius-betelgeuse", "seen from Alpha Centauri, the gap between Sirius and Betelgeuse (from home it is the first number, from there the second)",
        [round(S.angle_between(si, be) / DEG, 1), round(S.angle_between(S.v_sub(si, ac), S.v_sub(be, ac)) / DEG, 1)], "degrees",
        "angle between directions, from the Sun and from the star", [0.1, 0.1])
    put("J4-sun-from-sirius", "the Sun from Sirius (vector STAR-06)", 1.936, "magnitude", "sky-vectors STAR-06", 0.005)
    put("J4-sun-in-from-sirius", "constellation the Sun is in, seen from Sirius", list(constellation_of(S.v_scale(si, -1.0))), "name, hours, degrees",
        "direction = -(star position)", 0)
    ly = S.STARS["Rigil Kentaurus"]["dist_pc"] * PC_LY
    put("J4-acen-ly", "Alpha Centauri's distance (HYG v4.1)", round(ly, 2), "light-years", "catalog", 0.01)
    # what day it "is" at home, seen from there on 1 Tishrei 5787
    jd_now = 2461295.5
    jd_seen = jd_now - ly * 365.25
    e = int(math.floor((jd_seen + JER_LON_DEG / 360.0 - 347996.25)))
    y, mth, d = R.eday_to_heb(e)
    put("J4-seen-date", "the day at home whose light reaches Alpha Centauri on 12 Sep 2026 (1 Tishrei 5787)",
        [civil(jd_seen)[:10], "%d-%d-%d" % (y, mth, d)], "civil date, Hebrew year-month-day (months counted from Nisan)", "jd - distance in light-years * 365.25; calendar.edayToHebrew", 0)


def separation(a, b):
    return S.angle_between(a, b) / DEG


def journey_5(hyg):
    if hyg is None:
        return False
    rows = {}
    stats = []
    with open(hyg, newline="") as fh:
        for r in csv.DictReader(fh):
            if r["proper"] == "Sol":
                continue
            d = float(r["dist"])
            if r["proper"] in ORION + DIPPER + ["Sirius", "Rigil Kentaurus"]:
                rows[r["proper"]] = (float(r["x"]), float(r["y"]), float(r["z"]), d, float(r["mag"]), float(r["absmag"]))
            if d < 100000 and float(r["mag"]) <= 6.5:
                stats.append(d)
    for n in ORION:
        put("J5-dist-" + n, "%s: distance (HYG v4.1)" % n, [round(rows[n][3], 1), round(rows[n][3] * PC_LY)], "parsecs, light-years", "catalog", [0.1, 1])
    near = min(rows[n][3] for n in ORION); far = max(rows[n][3] for n in ORION)
    put("J5-depth", "Orion's seven bright stars: nearest, farthest, and the ratio", [round(near * PC_LY), round(far * PC_LY), round(far / near, 1)],
        "light-years, light-years, times", "catalog", [1, 1, 0.1])
    # step sideways from the Sun, at right angles to the direction of Orion's belt centre, and watch the figure change
    centre = S.v_unit(tuple(sum(rows[n][i] for n in ["Alnitak", "Alnilam", "Mintaka"]) for i in range(3)))
    side = S.v_unit(S.v_cross(centre, (0.0, 0.0, 1.0)))
    for ly in [round(S.STARS["Rigil Kentaurus"]["dist_pc"] * PC_LY, 2), 20.0, 100.0, 500.0, 1000.0]:
        obs = S.v_scale(side, ly / PC_LY)
        worst = 0.0
        shifts = {}
        for n in ORION:
            p = rows[n][:3]
            s = separation(p, S.v_sub(p, obs))
            shifts[n] = s
        # change of shape: largest change in the angle between any two of the seven
        for i, a in enumerate(ORION):
            for b in ORION[i + 1:]:
                pa, pb = rows[a][:3], rows[b][:3]
                before = separation(pa, pb)
                after = separation(S.v_sub(pa, obs), S.v_sub(pb, obs))
                worst = max(worst, abs(after - before))
        put("J5-side-%g" % ly, "step %g light-years sideways: the largest change in the angle between any two of Orion's seven stars" % ly,
            round(worst, 1), "degrees", "sky.starPosition and angles from the new place", 0.1)
    put("J5-orion-height", "Betelgeuse to Rigel on the sky from home", round(separation(rows["Betelgeuse"][:3], rows["Rigel"][:3]), 1), "degrees", "angle", 0.1)
    put("J5-belt", "the belt from home: Alnitak to Mintaka", round(separation(rows["Alnitak"][:3], rows["Mintaka"][:3]), 2), "degrees", "angle", 0.02)
    # the Dipper, by place
    obs = S.v_scale(side, 100.0 / PC_LY)
    worst = 0.0
    for i, a in enumerate(DIPPER):
        for b in DIPPER[i + 1:]:
            pa, pb = rows[a][:3], rows[b][:3]
            worst = max(worst, abs(separation(S.v_sub(pa, obs), S.v_sub(pb, obs)) - separation(pa, pb)))
    put("J5-dipper-100", "the same 100 light-year step: the largest change between any two of the Big Dipper's seven stars", round(worst, 1), "degrees", "as above", 0.1)
    for n in DIPPER:
        put("J5-dipper-dist-" + n, "%s: distance (HYG v4.1)" % n, round(rows[n][3] * PC_LY), "light-years", "catalog", 1)
    put("J5-dipper-time", "Dubhe to Alkaid: now, and in 100,000 years (vector MOT-04)", [25.709, 27.177], "degrees", "sky-vectors MOT-04", 0.005)
    # J6: the bubble of naked-eye stars
    stats.sort()
    n = len(stats)
    put("J6-eye-count", "stars of magnitude 6.5 or brighter with a measured distance (HYG v4.1)", n, "stars", "catalog", 0)
    for q in (50, 90, 99):
        dpc = stats[min(n - 1, int(n * q / 100.0))]
        put("J6-eye-%d" % q, "%d%% of them are nearer than" % q, [round(dpc), round(dpc * PC_LY)], "parsecs, light-years", "catalog", [1, 3])
    d90 = stats[int(n * 0.9)]
    put("LAD-eye", "nine in ten naked-eye stars are within", [float("%.3g" % (d90 * 3.085677581491367e16)), round(math.log10(d90 * 3.085677581491367e16), 1)],
        "metres, power of ten", "catalog", [1e17, 0.1])
    put("J6-eye-share", "that 90% distance as a share of the way to the Galaxy's centre", round(100.0 * d90 / SUN_GALACTOCENTRIC_PC, 1), "percent",
        "d90 / 8,200 pc", 0.1)
    return True


# ---------------------------------------------------------------------------------------
# J6  Inside the Milky Way          J7  Where the galaxies hide
# ---------------------------------------------------------------------------------------

def journey_6_7():
    put("J6-centre-ly", "the Sun to the centre of the Galaxy (the app's model value, 8,200 pc)", round(SUN_GALACTOCENTRIC_PC * PC_LY, -2), "light-years",
        "SUN_GALACTOCENTRIC_PC * 3.2616", 100)
    gc = S.radec_to_unit(GC_RA_DEG, GC_DEC_DEG)
    gc_ecl = S.equ_to_ecl(gc)
    lon, lat = S.unit_to_lonlat(gc_ecl)
    put("J6-centre-ecl", "the Galaxy's centre in ecliptic longitude and latitude (J2000)", [round(lon, 2), round(lat, 2)], "degrees",
        "frames: GALACTIC_CENTRE_DIR", 0.01)
    c = A.Constellation(GC_RA_DEG / 15.0, GC_DEC_DEG)
    put("J6-centre-in", "constellation of the Galaxy's centre", c.name, "name", "ephemeris constellation lookup", 0)
    # the day each year the Sun stands nearest the centre's direction
    # The Sun's longitude is measured from the equinox of the date, so carry the centre's direction to that equinox first.
    t0 = A.Time.Make(2026, 12, 18, 12, 0, 0)
    rot = A.Rotation_EQJ_ECT(t0)
    v = A.RotateVector(rot, A.Vector(gc[0], gc[1], gc[2], t0))
    lon_date = math.atan2(v.y, v.x) / DEG % 360.0
    t = A.SearchSunLongitude(lon_date, A.Time.Make(2026, 12, 1, 0, 0, 0), 40.0)
    jd = jd_of(t)
    e = int(math.floor(jd + JER_LON_DEG / 360.0 - 347996.25))   # the Hebrew day runs from evening to evening
    y, mth, d = R.eday_to_heb(e)
    put("J6-sun-at-centre", "in 2026, the instant the Sun's longitude equals the longitude of the Galaxy's centre (equinox of the date), "
        "that longitude, and the Hebrew day at that instant in Jerusalem",
        [civil(jd), round(lon_date, 2), "%d-%d-%d" % (y, mth, d)], "text, degrees, Hebrew year-month-day (months counted from Nisan; the day begins at evening)",
        "ephemeris: Sun's longitude of date = the centre's longitude of date", [0, 0.01, 0])
    put("J6-sun-miss", "how far south of the Sun's path the centre lies", round(abs(lat), 2), "degrees", "ecliptic latitude of the centre", 0.01)
    # the plane of the Galaxy against the plane of the planets
    # North galactic pole (IAU 1958 definition, J2000 form): RA 192.85948, Dec +27.12825
    ngp = S.equ_to_ecl(S.radec_to_unit(192.85948, 27.12825))
    tilt = S.angle_between(ngp, (0.0, 0.0, 1.0)) / DEG
    put("J7-plane-tilt", "angle between the plane of the Galaxy and the plane of the planets", round(tilt, 2), "degrees", "angle(galactic pole, ecliptic pole)", 0.02)
    node = S.v_unit(S.v_cross((0.0, 0.0, 1.0), ngp))
    l1 = math.atan2(node[1], node[0]) / DEG % 360.0
    put("J7-crossings", "ecliptic longitudes where the Milky Way's mid-line crosses the Sun's path", [round(min(l1, (l1 + 180) % 360), 2), round(max(l1, (l1 + 180) % 360), 2)],
        "degrees", "cross(ecliptic pole, galactic pole)", 0.02)
    pole = A.Constellation(192.85948 / 15.0, 27.12825)
    put("J7-pole-in", "constellation of the Galaxy's north pole, where the view out is clearest", pole.name, "name", "ephemeris constellation lookup", 0)
    # U4: the Sun's lap round the centre (SPEC-SKY 17.2, Bland-Hawthorn & Gerhard 2016), as Journey 6 beat 6 says it, and
    # how far the deep-time dial's whole reach, 200,000 years, carries the Sun round (vector GAL-12).
    put("J6-lap", "the Sun's lap round the centre of the Galaxy, in millions of years, to the nearest ten", round(S.lap_years(S.GAL_OMEGA_SUN) / 1e6, -1),
        "millions of years", "sky_ref.lap_years(GAL_OMEGA_SUN), Model", 10)
    put("J6-dial", "how far round the centre the Sun goes in the deep-time dial's 200,000 years", round(S.sun_path_in_years(200000.0)[1], 2), "degrees",
        "sky_ref.sun_path_in_years, Model", 0.01)
    # U4: the galaxies the app draws (apps/web/public/data/galaxies/galaxies.bin, the merged catalogues), by galactic latitude.
    with open(os.path.join(DATA, "galaxies.bin"), "rb") as fh:
        b = fh.read()
    n = struct.unpack_from("<III", b, 0)[2]
    xyz = struct.unpack_from("<%df" % (4 * n), b, 12)
    gx, gy, gz = S.galactic_axes_ecl()
    dirs = []
    for i in range(n):
        v = (xyz[4 * i], xyz[4 * i + 1], xyz[4 * i + 2])
        d = math.sqrt(v[0] ** 2 + v[1] ** 2 + v[2] ** 2)
        dirs.append((v[0] / d, v[1] / d, v[2] / d))
    inside = sum(1 for u in dirs if abs(S.v_dot(u, gz)) < math.sin(10 * DEG))
    put("J7-band", "galaxies drawn within 10 degrees of the Milky Way's mid-line: how many, their share of all, and that stripe's share of the sky",
        [inside, round(100.0 * inside / n, 1), round(100.0 * math.sin(10 * DEG), 1)], "galaxies, percent, percent", "galaxies.bin, |b| < 10 degrees", [0, 0.1, 0.1])
    def field(axis, name):
        k = sum(1 for u in dirs if S.v_dot(u, axis) >= math.cos(5 * DEG))
        put("J7-field-" + name, "galaxies drawn within 5 degrees of the %s" % ("Galaxy's north pole" if name == "pole" else "Milky Way's mid-line at galactic longitude 90 degrees"),
            k, "galaxies", "galaxies.bin, a cone of 5 degrees", 0)
        return k
    field(gz, "pole")
    field(gy, "plane")
    ra, dec = S.radec_from_galactic(90.0, 0.0)
    put("J7-field-plane-in", "constellation of the Milky Way's mid-line at galactic longitude 90 degrees", A.Constellation(ra / 15.0, dec).name, "name",
        "ephemeris constellation lookup", 0)


# ---------------------------------------------------------------------------------------
# Section 5  A calendar anywhere
# ---------------------------------------------------------------------------------------

def calendar_anywhere():
    worlds = [
        # world, year (d), solar day (d), moon
        ("Earth",   EARTH["tropical_d"],          1.0,                              "Moon"),   # year of the seasons
        ("Mars",    NSSDC["Mars"]["trop_d"],      NSSDC["Mars"]["day_h"] / 24.0,    "Phobos"),
        ("Mars",    NSSDC["Mars"]["trop_d"],      NSSDC["Mars"]["day_h"] / 24.0,    "Deimos"),
        ("Jupiter", NSSDC["Jupiter"]["trop_d"],   NSSDC["Jupiter"]["day_h"] / 24.0, "Io"),
        ("Jupiter", NSSDC["Jupiter"]["trop_d"],   NSSDC["Jupiter"]["day_h"] / 24.0, "Ganymede"),
        ("Jupiter", NSSDC["Jupiter"]["trop_d"],   NSSDC["Jupiter"]["day_h"] / 24.0, "Callisto"),
        ("Saturn",  NSSDC["Saturn"]["trop_d"],    NSSDC["Saturn"]["day_h"] / 24.0,  "Titan"),
        ("Uranus",  NSSDC["Uranus"]["trop_d"],    NSSDC["Uranus"]["day_h"] / 24.0,  "Titania"),
        ("Neptune", NSSDC["Neptune"]["trop_d"],   NSSDC["Neptune"]["day_h"] / 24.0, "Triton"),
        ("Pluto",   NSSDC["Pluto"]["trop_d"],     NSSDC["Pluto"]["day_h"] / 24.0,   "Charon"),
    ]
    for world, year, day, moon in worlds:
        p = 27.321662 if moon == "Moon" else moon_period(moon)
        # A moon whose orbit is tilted more than 90 degrees to the plane of the planets circles against
        # its planet's motion round the Sun. Its month by phases is then shorter than its trip round the planet.
        retro = moon_row(moon)["i_deg"] > 90.0
        year_for_month = EARTH["year_d"] if world == "Earth" else NSSDC[world]["year_d"]     # sidereal, for the chase round the sky
        month = moon_synodic(p, year_for_month, retro)
        per_year = year / month
        put("CA-%s-%s" % (world, moon), "%s with %s: year (Earth days), local day (hours), days in a year, month (Earth days), month in local days, months in a year"
            % (world, moon),
            [round(year, 3), round(day * 24.0, 3), round(year / day, 2), round(month, 4), round(month / day, 3), round(per_year, 3)],
            "days, hours, days, days, local days, months", "body table; sky.synodicPeriod", [0.001, 0.001, 0.01, 0.0001, 0.001, 0.001])
        put("CA-%s-%s-cycles" % (world, moon), "%s with %s: best leap cycles as [months, years, left over in Earth days]" % (world, moon),
            cf_with_error(per_year, 6, month), "list", "physics.calendarLab(year, month)", 0)
    # sun-only calendars: whole days in a year
    for world, year, day in [("Earth", EARTH["tropical_d"], 1.0), ("Mars", NSSDC["Mars"]["trop_d"], NSSDC["Mars"]["day_h"] / 24.0)]:
        put("CA-%s-days-cycles" % world, "%s: best leap-day cycles as [days, years, left over in Earth days]" % world,
            cf_with_error(year / day, 6, day), "list", "physics.calendarLab(year, day)", 0)
    # worlds where the day is the odd one
    for world in ["Mercury", "Venus"]:
        put("CA-%s" % world, "%s: year, solar day, days in a year" % world,
            [NSSDC[world]["year_d"], round(NSSDC[world]["day_h"] / 24.0, 2), round(NSSDC[world]["year_d"] / (NSSDC[world]["day_h"] / 24.0), 3)],
            "Earth days, Earth days, local days", "body table", [0.001, 0.01, 0.001])
    # the Moon as a world
    syn = S.synodic_period(27.321662, EARTH["year_d"])
    put("CA-Moon", "the Moon as a world: its day (sunrise to sunrise), and days in a year", [round(syn, 6), round(EARTH["tropical_d"] / syn, 4)],
        "Earth days, lunar days", "sky.synodicPeriod (vector CYC-01)", [1e-6, 1e-4])
    put("CA-Earth-rambam", "the Rambam's month in days (29d 12h 793p), and 235 of them minus 19 tropical years",
        [round(765433 / 25920.0, 6), round((235 * 765433 / 25920.0 - 19 * EARTH["tropical_d"]) * 24.0, 2)], "days, hours",
        "calendar MONTH / 25920; 235 months - 19 years", [1e-6, 0.01])
    put("CA-Pluto-lock", "Pluto: its spin (NSSDC) and Charon's period (fitted)", [round(abs(NSSDC["Pluto"]["rot_h"]) / 24.0, 4), round(moon_period("Charon"), 4)],
        "Earth days", "body table; sky MOONS", 0.0005)
    put("CA-retrograde", "tilt of the orbits of Titania, Triton and Charon to the plane of the planets (more than 90 means they circle backwards)",
        [round(moon_row(n)["i_deg"], 1) for n in ["Titania", "Triton", "Charon"]], "degrees", "sky MOONS (fitted, SPEC-SKY 10)", 0.1)
    put("CA-Titan-days", "Titan: one trip round Saturn", round(moon_period("Titan"), 3), "Earth days", "sky MOONS", 0.001)


# ---------------------------------------------------------------------------------------
# The scale ladder (JOURNEYS section 3.3)
# ---------------------------------------------------------------------------------------

DATA = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "apps", "web", "public", "data", "galaxies")


def ladder():
    def rung(id_, what, metres, how):
        put("LAD-" + id_, what, [float("%.3g" % metres), round(math.log10(metres), 1)], "metres, power of ten", how, [0.01 * metres, 0.1])
    rung("person", "a person's height (the eye height of Stand, 1.7 m)", 1.7, "ARCHITECTURE 4.4")
    rung("earth", "the Earth's diameter", 2 * R_EARTH_EQ_KM * 1e3, "body table")
    rung("moon-orbit", "the Earth to the Moon (mean, as vector BODY-04)", 385000.6e3, "sky-vectors BODY-04")
    rung("au", "the Earth to the Sun", AU_KM * 1e3, "1 AU")
    rung("neptune", "the Sun to Neptune (mean)", NSSDC["Neptune"]["a_mkm"] * 1e9, "body table")
    rung("lightday", "one light-day; Voyager 1 passed it in 2026 (vector LT-04)", C_KM_S * 86400.0 * 1e3, "c * 86400 s")
    rung("acen", "the Sun to Alpha Centauri", S.STARS["Rigil Kentaurus"]["dist_pc"] * 3.085677581491367e16, "catalog")
    rung("centre", "the Sun to the centre of the Galaxy (model value)", SUN_GALACTOCENTRIC_PC * 3.085677581491367e16, "SUN_GALACTOCENTRIC_PC")
    # U4: the far rungs. The nearest large galaxy from the Local Group table the app draws (McConnachie 2012).
    lg = json.load(open(os.path.join(DATA, "local-group.json")))
    m31 = next(g for g in lg["galaxies"] if g["name"] == "Andromeda")
    rung("andromeda", "the Sun to the Andromeda Galaxy, the nearest large galaxy (Local Group table)", m31["dKpc"] * 1e3 * 3.085677581491367e16,
         "local-group.json dKpc")
    # The cosmic web: how far the map of galaxies reaches; nine in ten of the galaxies the app draws are nearer than this.
    with open(os.path.join(DATA, "galaxies.bin"), "rb") as fh:
        b = fh.read()
    magic, version, n = struct.unpack_from("<III", b, 0)
    assert version == 1 and n > 80000
    xyz = struct.unpack_from("<%df" % (4 * n), b, 12)
    d = sorted(math.sqrt(xyz[4 * i] ** 2 + xyz[4 * i + 1] ** 2 + xyz[4 * i + 2] ** 2) for i in range(n))
    rung("web", "nine in ten mapped galaxies are within (the cosmic web as the catalogues map it)", d[int(0.9 * n)] * 1e6 * 3.085677581491367e16,
         "galaxies.bin, 90th percentile of distance")
    # The observable universe: the comoving distance light has come since the beginning (the particle horizon), for
    # Planck 2018's cosmology (TT,TE,EE+lowE+lensing+BAO: H0 67.66, matter 0.3111, radiation from T_CMB 2.7255 K and three
    # neutrino species, flat).
    h0, om, t_cmb = 67.66, 0.3111, 2.7255
    h = h0 / 100.0
    og = 2.469e-5 * (t_cmb / 2.7255) ** 4 / h ** 2
    orad = og * (1.0 + 0.2271 * 3.046)
    ol = 1.0 - om - orad
    # integral over a of da / (a^2 E(a)), with u = sqrt(a) to tame the start (Simpson, 200,000 steps)
    def f(u):
        a = u * u
        return 2.0 * u / (a * a * math.sqrt(orad / a ** 4 + om / a ** 3 + ol)) if u > 0 else 2.0 / math.sqrt(orad)
    steps = 200000
    hstep = 1.0 / steps
    tot = f(0.0) + f(1.0) + sum((4 if k % 2 else 2) * f(k * hstep) for k in range(1, steps))
    integral = tot * hstep / 3.0
    horizon_m = C_KM_S / h0 * integral * 1e6 * 3.085677581491367e16
    rung("universe", "the edge of the observable universe today (the particle horizon, Planck 2018)", horizon_m, "Planck 2018, flat, integral of c dt / a")


def features():
    # Feature 6, "Same motion, other eyes": Mars's backward loop of 2027 seen from the Earth
    def lon(jd):
        return A.Ecliptic(A.GeoVector(A.Body.Mars, t_of(jd), True)).elon
    def helio_lon(jd):
        v = vec(A.HelioVector(A.Body.Mars, t_of(jd)))
        return S.unit_to_lonlat(S.equ_to_ecl(S.v_unit(v)))[0]
    def rate(jd, f):
        d = (f(jd + 0.5) - f(jd - 0.5) + 540.0) % 360.0 - 180.0
        return d
    jd0 = 2461295.5
    turns = []
    prev = rate(jd0, lon)
    backward_helio = 0
    for i in range(1, 400):
        jd = jd0 + i
        r = rate(jd, lon)
        if (r < 0) != (prev < 0):
            lo, hi = jd - 1.0, jd
            for _ in range(30):
                mid = (lo + hi) / 2.0
                if (rate(mid, lon) < 0) == (prev < 0):
                    lo = mid
                else:
                    hi = mid
            turns.append(lo)
        prev = r
        if rate(jd, helio_lon) < 0:
            backward_helio += 1
    put("F6-mars-loop", "Mars seen from the Earth turns backward, then forward again (first loop after 12 Sep 2026)",
        [civil(turns[0])[:10], civil(turns[1])[:10]], "civil dates", "trails: sign of d(longitude)/dt from ephemeris, Earth anchor", 0)
    put("F6-mars-loop-size", "how far back it goes along the zodiac, and for how many days",
        [round((lon(turns[0]) - lon(turns[1]) + 360.0) % 360.0, 1), round(turns[1] - turns[0])], "degrees, days", "as above", [0.1, 1])
    put("F6-mars-helio", "days in the same 400 on which Mars moves backward seen from the Sun", backward_helio, "days", "trails, Sun anchor", 0)
    opp = A.SearchRelativeLongitude(A.Body.Mars, 0.0, t_of(jd0))
    put("F6-mars-opposition", "the Earth overtakes Mars (opposition) on", civil(jd_of(opp))[:10], "civil date", "ephemeris", 0)
    # Feature 7, the star card: Sirius
    si = S.STARS["Sirius"]
    put("F7-sirius-card", "Sirius: distance, light-time, colour index B-V, temperature from it, magnitude from home",
        [round(si["dist_pc"] * PC_LY, 2), round(si["dist_pc"] * PC_LY, 2), si["ci"], round(S.bv_to_temperature(si["ci"]), -1), si["mag"]],
        "light-years, years, magnitudes, kelvin, magnitude", "catalog; sky.bvToTemperature", [0.01, 0.01, 0.001, 20, 0.01])
    put("F7-sun-card", "the Sun on the same card: B-V and temperature (vector COL, Sun)", [0.656, 5756.6], "magnitudes, kelvin", "sky-vectors colour group", [0.001, 1])
    put("F7-telescope", "gain in faintest star for a telescope that magnifies 10 and 100 times and fills the eye's pupil", [5.0, 10.0], "magnitudes",
        "5 log10(N), ARCHITECTURE 5.5", 0)


# ---------------------------------------------------------------------------------------
# Journey 8  Rocks and ice (U5): the asteroid file and the comet table the app draws
# ---------------------------------------------------------------------------------------
SMALL = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "apps", "web", "public", "data", "smallbodies")
COMETS_TS = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "packages", "ephemeris", "src", "data", "comets.data.ts")
# Pitjeva and Pitjev 2018 (Astronomy Letters 44, 554): the main belt's mass, kg. NSSDC Moon sheet: mass, kg; distance
# (mean of perigee 363,300 km and apogee 405,500 km), km.
BELT_MASS_KG = 2.39e21
MOON_MASS_KG = 0.07346e24
MOON_DIST_KM = (363300.0 + 405500.0) / 2
GAUSS_K = 0.01720209895
J8_AUG = 2461265.375      # 2026-08-12 21:00 UT, midnight in Jerusalem (Journey 8 beats 1 to 4, 7)


def comet_rows():
    import re
    rows = {}
    for line in open(COMETS_TS):
        m = re.search(r'id: "(\w+)"', line)
        if not m:
            continue
        num = lambda k: float(re.search(k + r": (-?[\d.e+-]+)", line).group(1))
        per = re.search(r"periodDays: (null|[\d.e+-]+)", line).group(1)
        rows[m.group(1)] = dict(q=num("qAu"), e=num("e"), i=num("iDeg") * DEG, node=num("nodeDeg") * DEG, w=num("periArgDeg") * DEG,
                                tp=num("tpJd"), P=None if per == "null" else float(per))
    return rows


def orbit_point(c, nu):
    """Heliocentric ecliptic place (AU) and velocity (AU/day) at true anomaly nu, two-body."""
    p = c["q"] * (1 + c["e"])
    r = p / (1 + c["e"] * math.cos(nu))
    x, y = r * math.cos(nu), r * math.sin(nu)
    h = GAUSS_K * math.sqrt(p)
    vx, vy = -GAUSS_K / math.sqrt(p) * math.sin(nu), GAUSS_K / math.sqrt(p) * (c["e"] + math.cos(nu))
    def rot(a, b):
        cO, sO, cw, sw, ci, si = math.cos(c["node"]), math.sin(c["node"]), math.cos(c["w"]), math.sin(c["w"]), math.cos(c["i"]), math.sin(c["i"])
        return ((cO * cw - sO * sw * ci) * a + (-cO * sw - sO * cw * ci) * b,
                (sO * cw + cO * sw * ci) * a + (-sO * sw + cO * cw * ci) * b,
                sw * si * a + cw * si * b)
    return rot(x, y), rot(vx, vy)


def ecl_of(body, jd):
    v = A.HelioVector(body, t_of(jd))
    e = A.RotateVector(A.Rotation_EQJ_ECL(), v)
    return (e.x, e.y, e.z)


def journey_8():
    rows = comet_rows()
    st = rows["SwiftTuttle"]
    # The Earth's closest pass to Swift-Tuttle's orbit in 2026: the orbit as 20,000 straight pieces by true anomaly
    # (the half of it near the Sun), the Earth's distance to the nearest piece, smallest over 11 to 14 August.
    N = 20000
    nus = [(-math.pi / 2) + k * (math.pi / N) for k in range(N + 1)]
    pts = [orbit_point(st, nu) for nu in nus]
    def to_orbit(E):
        best = (9.0, 0)
        for k in range(N):
            a, b = pts[k][0], pts[k + 1][0]
            ab = [b[j] - a[j] for j in range(3)]
            t = max(0.0, min(1.0, sum(ab[j] * (E[j] - a[j]) for j in range(3)) / sum(x * x for x in ab)))
            d = math.dist([a[j] + t * ab[j] for j in range(3)], E)
            if d < best[0]:
                best = (d, k)
        return best
    f = lambda jd: to_orbit(ecl_of(A.Body.Earth, jd))[0]
    lo, hi = 2461263.5, 2461266.5
    for _ in range(60):
        m1, m2 = lo + (hi - lo) / 3, hi - (hi - lo) / 3
        if f(m1) < f(m2):
            hi = m2
        else:
            lo = m1
    jdm = (lo + hi) / 2
    d, k = to_orbit(ecl_of(A.Body.Earth, jdm))
    u = t_of(jdm).Utc()
    put("J8-crossing", "the Earth's closest pass to Comet Swift-Tuttle's orbit in 2026: the date (UT), and the distance in Moon distances",
        ["%04d-%02d-%02d" % (u.year, u.month, u.day), round(d * AU_KM / MOON_DIST_KM, 2)], "date, Moon distances",
        "Earth (astronomy-engine) against the comet's two-body orbit", [0, 0.02])
    # The radiant: where the grains seem to come from, seen from the Earth (minus their velocity relative to the
    # Earth), its height and bearing from the hilltop at midnight, and how fast the grains meet the Earth.
    vm = pts[k][1]
    e0 = ecl_of(A.Body.Earth, jdm - 0.5)
    e1 = ecl_of(A.Body.Earth, jdm + 0.5)
    rel = tuple(a - (b1 - b0) for a, b0, b1 in zip(vm, e0, e1))
    speed = math.sqrt(sum(x * x for x in rel)) * AU_KM / 86400.0
    t = t_of(J8_AUG)
    eqj = A.RotateVector(A.Rotation_ECL_EQJ(), A.Vector(-rel[0], -rel[1], -rel[2], t))
    sph = A.SphereFromVector(eqj)
    eqd = A.EquatorFromVector(A.RotateVector(A.Rotation_EQJ_EQD(t), eqj))
    hor = A.Horizon(t, A.Observer(31.778, JER_LON_DEG, 750.0), eqd.ra, eqd.dec, A.Refraction.Airless)
    put("J8-radiant", "the Perseids' radiant: right ascension and declination (J2000, degrees), the speed at which the grains meet the Earth (km/s), and its bearing and height from the hilltop at midnight (degrees)",
        [round(sph.lon), round(sph.lat), round(speed), round(hor.azimuth), round(hor.altitude)], "degrees, degrees, km/s, degrees, degrees",
        "minus the grain's velocity relative to the Earth, two-body; astronomy-engine Horizon", [1, 1, 1, 1, 1])
    # How empty the belt is, and how heavy (asteroids.json, written at build from all the numbered asteroids).
    info = json.load(open(os.path.join(SMALL, "asteroids.json")))
    sp = info["spacing"]["medianNearestKm"]
    put("J8-spacing", "numbered main-belt asteroids, the median distance to the nearest (km, to the 100,000), and that in Moon distances",
        [info["numberedMainBelt"], int(round(sp / 1e5) * 1e5), round(sp / MOON_DIST_KM)], "count, km, Moon distances", "asteroids.json spacing", [0, 0, 0])
    put("J8-mass", "the main belt's mass as a share of the Moon's, percent", round(100 * BELT_MASS_KG / MOON_MASS_KG), "percent", "Pitjeva and Pitjev 2018; NSSDC", 0.5)
    # The gaps: where an orbit takes p laps for q of Jupiter's (Kepler's third law, NSSDC's semi-major axis).
    aj = NSSDC["Jupiter"]["a_mkm"] * 1e6 / AU_KM
    put("J8-gaps", "the orbit sizes, AU, of the 3:1, 5:2, 7:3 and 2:1 laps with Jupiter",
        [round(aj * (q / p) ** (2.0 / 3.0), 2) for p, q in [(3, 1), (5, 2), (7, 3), (2, 1)]], "AU", "a_J (q/p)^(2/3)", 0.01)
    g = info["gaps"]
    kk = int((aj * (1 / 3) ** (2 / 3) - g["fromAu"]) / g["binAu"])
    side = [g["counts"][kk + j] for j in (-8, -7, -6, -5, 5, 6, 7, 8)]
    put("J8-gap-31", "at the 3:1 gap: the asteroids in its 0.01 AU bin, percent of the mean of bins 0.05 to 0.08 AU either side",
        round(100 * g["counts"][kk] / (sum(side) / len(side))), "percent", "asteroids.json gaps", 1)
    # The Trojans: how far ahead of and behind Jupiter, by longitude, in the file, on 12 August 2026.
    with open(os.path.join(SMALL, "asteroids.bin"), "rb") as fh:
        b = fh.read()
    n = struct.unpack_from("<I", b, 8)[0]
    cols = [struct.unpack_from("<%df" % n, b, 16 + 4 * n * j) for j in range(8)]
    cls = b[16 + 32 * n: 16 + 33 * n]
    J = ecl_of(A.Body.Jupiter, J8_AUG)
    lj = math.atan2(J[1], J[0])
    ahead, behind = [], []
    for r in range(n):
        if cls[r] != 1:
            continue
        a, e, i, O, w, m0, ep = (cols[j][r] for j in range(7))
        M = (m0 + GAUSS_K / a ** 1.5 * (J8_AUG - 2461000.5 - ep)) % (2 * math.pi)
        E = M
        for _ in range(50):
            E -= (E - e * math.sin(E) - M) / (1 - e * math.cos(E))
        xp, yp = a * (math.cos(E) - e), a * math.sqrt(1 - e * e) * math.sin(E)
        x = (math.cos(O) * math.cos(w) - math.sin(O) * math.sin(w) * math.cos(i)) * xp + (-math.cos(O) * math.sin(w) - math.sin(O) * math.cos(w) * math.cos(i)) * yp
        y = (math.sin(O) * math.cos(w) + math.cos(O) * math.sin(w) * math.cos(i)) * xp + (-math.sin(O) * math.sin(w) + math.cos(O) * math.cos(w) * math.cos(i)) * yp
        dl = (math.atan2(y, x) - lj + math.pi) % (2 * math.pi) - math.pi
        (ahead if dl > 0 else behind).append(abs(dl) / DEG)
    med = lambda v: sorted(v)[len(v) // 2]
    put("J8-trojans", "Jupiter's Trojans in the file on 12 August 2026: how many ahead of Jupiter and behind, and the median angle ahead and behind (degrees)",
        [len(ahead), len(behind), round(med(ahead)), round(med(behind))], "count, count, degrees, degrees", "asteroids.bin, two-body; Jupiter by astronomy-engine", [0, 0, 1, 1])
    # Where the Sun, Jupiter and a point make a triangle of equal sides: 60 degrees ahead of and behind Jupiter.
    put("J8-lagrange", "the angle at the Sun between Jupiter and the point that makes an equilateral triangle with them", round(math.degrees(math.atan2(math.sqrt(3) / 2, 0.5))), "degrees", "geometry", 0.01)
    # Halley and Swift-Tuttle, from their JPL elements (comets.data.ts).
    h = rows["Halley"]
    def month(jd):
        u = t_of(jd).Utc()
        return "%04d-%02d" % (u.year, u.month)
    put("J8-halley", "Halley's Comet: closest to the Sun (AU), farthest (AU), one lap (years), the month of its farthest point before 1986 and of its closest",
        [round(h["q"], 2), round(h["q"] * (1 + h["e"]) / (1 - h["e"]), 1), round(h["P"] / 365.25), month(h["tp"] - h["P"] / 2), month(h["tp"])],
        "AU, AU, years, month, month", "comets.data.ts (JPL SBDB, 1968 elements)", [0.01, 0.1, 1, 0, 0])
    put("J8-swift", "Comet Swift-Tuttle: one lap (years) and the month it was last closest to the Sun",
        [round(st["P"] / 365.25), month(st["tp"])], "years, month", "comets.data.ts (JPL SBDB)", [1, 0])


# Journey 9, "Day, month, year" (U6, docs/U5-PLAN.md section 5): the three clocks of the calendar in motion.
J9_NEW_MOON_FROM = 2461412.5  # 7 January 2027, 00:00 UT


def journey_9():
    # A turn against the stars (IERS: 86,164.0905 s) and how much longer the mean solar day is.
    sid_s = 86164.0905
    put("J9-turn", "one turn of the Earth against the stars: hours and minutes; and the mean solar day's excess over it, minutes",
        [int(sid_s // 3600), int((sid_s % 3600) // 60), round((86400 - sid_s) / 60, 2)], "h, min, min", "IERS sidereal day", [0, 0, 0.01])
    # The month that starts at the new Moon of 7 January 2027: to the same star (sidereal) and to the Sun (synodic).
    nm = jd_of(A.SearchMoonPhase(0, t_of(J9_NEW_MOON_FROM), 40))
    def moon_lon(jd):
        v = A.GeoMoon(t_of(jd))
        e = A.RotateVector(A.Rotation_EQJ_ECL(), v)
        return math.atan2(e.y, e.x)
    target = moon_lon(nm)
    a, b = nm + 20, nm + 35
    f = lambda t: (moon_lon(t) - target + math.pi) % (2 * math.pi) - math.pi
    for _ in range(60):
        m = (a + b) / 2
        if f(a) * f(m) <= 0:
            b = m
        else:
            a = m
    nm2 = jd_of(A.SearchMoonPhase(0, t_of(nm + 0.01), 40))
    put("J9-month", "from the new Moon of 7 January 2027: days to the Moon's return to the same star, and to the next new Moon; the mean month (Meeus ch. 49)",
        [round((a + b) / 2 - nm, 1), round(nm2 - nm, 1), round(29.530588853, 2)], "days", "astronomy-engine; Meeus", [0.05, 0.05, 0.01])
    # The real months that begin in 2027: the shortest and the longest, new Moon to new Moon.
    t = jd_of(A.SearchMoonPhase(0, t_of(2461406.5), 40))
    lens = []
    while t < 2461771.5:
        n2 = jd_of(A.SearchMoonPhase(0, t_of(t + 0.01), 40))
        lens.append(n2 - t)
        t = n2
    put("J9-real-months", "the months that begin in 2027, new Moon to new Moon: how many, the shortest and the longest (days)",
        [len(lens), round(min(lens), 2), round(max(lens), 2)], "count, days, days", "astronomy-engine", [0, 0.01, 0.01])
    # The year: equinox to equinox (Meeus's mean tropical year for 2027) and the month of perihelion.
    T = (2027 - 2000) / 100
    trop = 365.2421896698 - 6.15359e-6 * T - 7.29e-10 * T * T + 2.64e-10 * T ** 3
    peri = A.SearchPlanetApsis(A.Body.Earth, t_of(2461406.5 - 30))
    while peri.kind != A.ApsisKind.Pericenter:
        peri = A.NextPlanetApsis(A.Body.Earth, peri)
    pu = peri.time.Utc()
    put("J9-year", "the solar year, equinox to equinox, in 2027 (days); the month the Earth is nearest the Sun in 2027",
        [round(trop, 2), "%04d-%02d" % (pu.year, pu.month)], "days, month", "Meeus ch. 27 mean tropical year; astronomy-engine", [0.01, 0])
    # Twelve months against the year, and the nineteen-year cycle: molad months (Rambam 6:3) against the real year.
    month_d = R.MONTH / (24 * 1080)
    put("J9-molad", "the molad's month (Rambam 6:3): days, hours and chalakim",
        [R.MONTH // (24 * 1080), (R.MONTH % (24 * 1080)) // 1080, R.MONTH % 1080], "d, h, chalakim", "rambam_ref.MONTH", [0, 0, 0])
    put("J9-cycle", "twelve molad months (days), the solar year (days, rounded), the days left over, the years of the cycle, its months, the months added, hours between 235 molad months and 19 solar years of 2027",
        [round(12 * month_d), round(trop), round(trop - 12 * month_d), 19, 235, 7, round((235 * month_d - 19 * trop) * 24)],
        "days, days, days, years, count, count, hours", "rambam_ref.MONTH; Meeus", [0, 0, 0, 0, 0, 0, 0])
    put("J9-planets", "one lap round the Sun: Mercury (days), Neptune (years)",
        [round(87.969), round(60182 / 365.25)], "days, years", "ORBITAL_PERIOD_DAYS (packages/ephemeris)", [0, 0])


def main():
    args = sys.argv[1:]
    hyg = args[args.index("--hyg") + 1] if "--hyg" in args else None
    if "--only" in args:
        # One Journey's numbers, computed again and merged into the JSON (the full run takes about half an hour).
        name = args[args.index("--only") + 1]
        globals()[name]()
        old = json.load(open(OUT))
        ids = {e["id"] for e in entries}
        merged = [e for e in old["numbers"] if e["id"] not in ids] + entries
        doc = {"meta": {**old["meta"], "count": len(merged)}, "numbers": sorted(merged, key=lambda e: e["id"])}
        if "--write" in args:
            with open(OUT, "w") as fh:
                json.dump(doc, fh, indent=1, ensure_ascii=False)
                fh.write("\n")
            print("wrote", len(merged), "numbers;", len(entries), "from", name)
        else:
            same = json.dumps(old, sort_keys=True) == json.dumps(doc, sort_keys=True)
            print(len(entries), "numbers from", name + ";", "identical to the JSON" if same else "DIFFERENT from the JSON")
            return 0 if same else 1
        return 0
    journey_1()
    journey_2()
    journey_2_eclipses()
    journey_3()
    journey_4()
    have_stars = journey_5(hyg)
    journey_6_7()
    calendar_anywhere()
    ladder()
    features()
    journey_8()
    journey_9()
    old = json.load(open(OUT)) if os.path.exists(OUT) else None
    if not have_stars and old:
        kept = [e for e in old["numbers"] if e["id"].startswith("J5-") or e["id"].startswith("J6-eye") or e["id"] == "LAD-eye"]
        entries.extend(kept)
        print("star numbers (J5-*, J6-eye-*, LAD-eye): not re-computed, no --hyg given")
    doc = {"meta": {"what": "Numbers quoted in docs/JOURNEYS.md. Generated by journeys_numbers.py. Do not edit by hand.",
                    "count": len(entries)},
           "numbers": sorted(entries, key=lambda e: e["id"])}
    if "--write" in args:
        with open(OUT, "w") as fh:
            json.dump(doc, fh, indent=1, ensure_ascii=False)
            fh.write("\n")
        print("wrote", len(entries), "numbers")
    else:
        if old is None:
            print("no JSON yet; run with --write")
            return 1
        same = json.dumps(old, sort_keys=True) == json.dumps(doc, sort_keys=True)
        print(len(entries), "numbers;", "identical to the JSON" if same else "DIFFERENT from the JSON")
        return 0 if same else 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
