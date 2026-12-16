"""Reference implementation for SPEC-RAMBAM-MODEL.md (the geometry behind the Rambam's tables).

Standard library only. Reads the calendar's values from rambam_ref.py (frozen, read-only)
and never writes to it. Floating point is allowed here: nothing in this file is a number
shown as the Rambam's. Every Rambam figure in the output is copied from rambam_ref.py as an
integer and is marked "calendar".

Run:
    python3 docs/reference/rambam_model_ref.py           # writes rambam-model-vectors.json
    python3 docs/reference/rambam_model_ref.py --check   # fails if the file on disk differs

The output is deterministic: the same bytes on every run.
"""
import json
import math
import os
import sys

sys.dont_write_bytecode = True   # leave no __pycache__ beside the frozen reference
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import rambam_ref as R  # noqa: E402  (frozen reference for SPEC-RAMBAM; read only)

OUT = os.path.join(HERE, "rambam-model-vectors.json")

# ------------------------------------------------------------------ constants (SPEC 2)
PARTS = 60.0                              # the reference radius, in parts
E_SUN = (2 * 3600 + 4 * 60 + 54) / 3600           # 2;04,54  the Sun's eccentricity, from table 13:4 (sun_eccentricity_from_table)
R_EPI = 5 + 15 / 60                       # 5;15     radius of the Moon's small sphere (Almagest)
S_MOON = 10 + 19 / 60                     # 10;19    offset of the carrying circle's centre (Almagest)
R_DEF = 49 + 41 / 60                      # 49;41    radius of the carrying circle (Almagest)
RHO_TABLE = 58 + 36 / 60                  # 58;36    the one distance behind table 15:6 (fitted, SPEC 4.2)
TILT = 5.0                                # degrees  greatest latitude (16:9)
OBLIQUITY = 23.5                          # degrees  "about 23 1/2" (19:6)
PHI = 32.0                                # degrees  "about 32" (11:17)
SIGHTING_TURN = 5.0                       # degrees of the daily turn in a third of an hour (14:6)

ENLARGE = {"sun": 6.0, "moon": 2.0, "tilt": 3.0}      # SPEC 8
DISPLAY = {"moonUnit": 60.0, "sunRadius": 150.0, "mazalotRadius": 240.0}   # SPEC 7, parts; Illustration

TOL = {
    "sunEquationFit_arcmin": 1.0,
    "latitudeFit_arcmin": 1.0,
    "courseAddFit_deg": 0.75,
    "moonEquationFit_arcmin": 3.0,
    "sunClosure_arcmin": 2.5,
    "moonClosure_arcmin": 5.5,
    "latitudeClosure_arcmin": 4.0,
    "arcSphericalB1_arcmin": 15.0,
    "vector_abs": 1e-6,
}

SWEEP = [(0, 60000), (300000, 320000)]    # [first, last) day counts for the closure sweep

FULL = R.FULL
D = R.D

rad = math.radians
deg = math.degrees


def wrap180(x):
    """degrees into [-180, 180)"""
    return (x + 180.0) % 360.0 - 180.0


def wrap360(x):
    return x % 360.0


def u(theta):
    return (math.cos(rad(theta)), math.sin(rad(theta)))


def add(a, b):
    return (a[0] + b[0], a[1] + b[1])


def sub(a, b):
    return (a[0] - b[0], a[1] - b[1])


def mul(k, a):
    return (k * a[0], k * a[1])


def norm(a):
    return math.hypot(a[0], a[1])


def ang(a):
    return wrap360(deg(math.atan2(a[1], a[0])))


# ------------------------------------------------------------------ SPEC 3  the Sun
def sun_equation(c, e=E_SUN):
    """q_S(c), degrees, for a course c in degrees: the angle at the Earth between the mean and true Sun."""
    return deg(math.atan2(e * math.sin(rad(c)), PARTS + e * math.cos(rad(c))))


def sun_model(v, k=1.0):
    e = E_SUN * k
    A = float(v["apogee"]) / (D * 60)          # thirds -> degrees
    Lm = v["meanSun"] / D
    lam = v["trueSun"] / D
    centre = mul(e, u(A))
    body = add(centre, mul(PARTS, u(Lm)))
    lam_geo = ang(body)
    closure = wrap180(lam_geo - lam) * 3600.0   # arcseconds
    return {
        "eccentricity": e,
        "centre": centre,
        "apogeePoint": add(centre, mul(PARTS, u(A))),
        "perigeePoint": add(centre, mul(PARTS, u(A + 180.0))),
        "body": body,
        "distance": norm(body),
        "geoLongitude": lam_geo,
        "closureArcsec": closure,
        "missParts": norm(body) * abs(math.sin(rad(closure / 3600.0))),
        "arcs": [
            arc("sun.apogee", "earth", 0.0, A, v["apogee"], "thirds", "apogee"),
            arc("sun.mean", "sunCentre", 0.0, Lm, v["meanSun"], "arcsec", "meanSun"),
            arc("sun.course", "sunCentre", A, wrap360(A + float(v["sunCourse"]) / (D * 60)), v["sunCourse"], "thirds", "sunCourse"),
            arc("sun.equation", "earth", Lm, Lm + v["sunEq"] / D, v["sunEq"], "arcsec", "sunEq", signed=True),
            arc("sun.true", "earth", 0.0, lam, v["trueSun"], "arcsec", "trueSun"),
        ],
    }


def arc(aid, at, frm, to, value, unit, field, signed=False, clockwise=False, kind="calendar"):
    """An arc to draw. `sweep` is the signed turn in degrees, counter-clockwise positive."""
    if signed:
        sweep = to - frm
    elif clockwise:
        sweep = -wrap360(frm - to)
    else:
        sweep = wrap360(to - frm)
    return {"id": aid, "at": at, "from": wrap360(frm), "sweep": sweep, "value": value, "unit": unit,
            "field": field, "kind": kind}


# ------------------------------------------------------------------ SPEC 4  the Moon
def moon_equation(alpha, rho, r=R_EPI):
    """degrees: the angle at the Earth between the small sphere's centre and the Moon."""
    return deg(math.atan2(r * math.sin(rad(alpha)), rho + r * math.cos(rad(alpha))))


def rho_full(d):
    """Distance Earth -> centre of the small sphere in the full construction, double elongation d degrees."""
    return S_MOON * math.cos(rad(d)) + math.sqrt(R_DEF ** 2 - (S_MOON * math.sin(rad(d))) ** 2)


def course_add_geo(d):
    """p(d), degrees: the turn from the mean far point to the true far point of the small sphere."""
    return deg(math.atan2(S_MOON * math.sin(rad(d)), rho_full(d) + S_MOON * math.cos(rad(d))))


def moon_table_model(v, k=1.0):
    """The table construction (SPEC 4.2). Only for status OK."""
    r = R_EPI * k
    Mm = v["meanMoon"] / D
    Sm = v["meanSun"] / D
    lam = v["trueMoon"] / D
    cc = v["correctCourse"] / D
    K = mul(RHO_TABLE, u(Mm))
    body = add(K, mul(r, u(Mm - cc)))
    lam_geo = ang(body)
    closure = wrap180(lam_geo - lam) * 3600.0
    start_mean = Mm - v["courseAdd"]
    return {
        "epicycleRadius": r,
        "carrierRadius": RHO_TABLE,
        "epicycleCentre": K,
        "farPoint": add(K, mul(r, u(Mm))),
        "meanCourseStart": add(K, mul(r, u(start_mean))),
        "body": body,
        "distance": norm(body),
        "geoLongitude": lam_geo,
        "closureArcsec": closure,
        "missParts": norm(body) * abs(math.sin(rad(closure / 3600.0))),
        "arcs": [
            arc("moon.mean", "earth", 0.0, Mm, v["meanMoon"], "arcsec", "meanMoon"),
            arc("moon.elong", "earth", Sm, Mm, v["elong"], "arcsec", "elong"),
            arc("moon.courseAdd", "epicycleCentre", Mm, start_mean, v["courseAdd"], "deg", "courseAdd", clockwise=True),
            arc("moon.meanCourse", "epicycleCentre", start_mean, start_mean - v["meanCourse"] / D, v["meanCourse"], "arcsec", "meanCourse", clockwise=True),
            arc("moon.correctCourse", "epicycleCentre", Mm, Mm - cc, v["correctCourse"], "arcsec", "correctCourse", clockwise=True),
            arc("moon.equation", "earth", Mm, Mm + v["moonEq"] / D, v["moonEq"], "arcsec", "moonEq", signed=True),
            arc("moon.true", "earth", 0.0, lam, v["trueMoon"], "arcsec", "trueMoon"),
        ],
    }


def moon_full_model(v, mean_node, k=1.0):
    """The full classical construction (SPEC 4.3). Defined on every evening."""
    r = R_EPI * k
    Mm = v["meanMoon"] / D
    am = v["meanCourse"] / D
    dbl = (2 * v["elong"]) % FULL                  # arcseconds, integer
    d = dbl / D
    LamA = Mm - d                                  # direction of the carrying circle's far point
    Dc = mul(S_MOON, u(LamA))                      # centre of the carrying circle
    N = mul(-1.0, Dc)                              # the far-side point
    rho = rho_full(d)
    K = mul(rho, u(Mm))
    th_ma = ang(sub(K, N))                         # direction of the mean far point of the small sphere
    p = wrap180(Mm - th_ma)
    body = add(K, mul(r, u(th_ma - am)))
    lam = ang(body)
    node = ((FULL - mean_node) % FULL) / D
    out = {
        "epicycleRadius": r,
        "twiceElongArcsec": dbl,  # the construction's own input; not a calendar field (R0 re-audit)
        "deferentCentre": Dc,
        "deferentFarPoint": add(Dc, mul(R_DEF, u(LamA))),
        "farSidePoint": N,
        "rho": rho,
        "epicycleCentre": K,
        "meanFarPoint": add(K, mul(r, u(th_ma))),
        "trueFarPoint": add(K, mul(r, u(Mm))),
        "courseAddGeo": p,
        "body": body,
        "distance": norm(body),
        "longitude": lam,
        "equation": wrap180(lam - Mm),
        "latitude": TILT * math.sin(rad(lam - node)),
        "arcs": [
            # B1 (R0 audit): the arc is the calendar's exactly when visibilityForN returns dblElong;
            # otherwise it is drawn from the construction with no value and no field name.
            (arc("moonFull.dblElong", "earth", LamA, Mm, v["dblElong"], "arcsec", "dblElong")
             if "dblElong" in v else
             arc("moonFull.dblElong", "earth", LamA, Mm, None, "arcsec", None, kind="model")),
            arc("moonFull.meanCourse", "epicycleCentre", th_ma, th_ma - am, v["meanCourse"], "arcsec", "meanCourse", clockwise=True),
            arc("moonFull.courseAdd", "epicycleCentre", th_ma, th_ma + p, None, "deg", None, signed=True, kind="model"),
            arc("moonFull.equation", "earth", Mm, Mm + wrap180(lam - Mm), None, "deg", None, signed=True, kind="model"),
        ],
    }
    if v.get("status") == "OK":
        out["minusCalendarArcsec"] = wrap180(lam - v["trueMoon"] / D) * 3600.0
    return out


# ------------------------------------------------------------------ SPEC 5  the inclined circle
def latitude_table_form(w, tilt=TILT):
    return tilt * math.sin(rad(w))


def latitude_circle_form(w, tilt=TILT):
    """Latitude of the point of the tilted great circle whose longitude is w past the head."""
    return deg(math.atan(math.tan(rad(tilt)) * math.sin(rad(w))))


def inclined_model(v, k=1.0):
    tilt = TILT * k
    node = v["node"] / D
    w = v["latCourse"] / D
    b_geo = latitude_table_form(w, tilt)
    return {
        "tilt": tilt,
        "head": node,
        "tail": wrap360(node + 180.0),
        "normal": [math.sin(rad(tilt)) * math.sin(rad(node)), -math.sin(rad(tilt)) * math.cos(rad(node)), math.cos(rad(tilt))],
        "moonLongitude": v["trueMoonMin"] / D,
        "moonLatitude": v["lat1"] / D,
        "geoLatitude": b_geo,
        "closureArcsec": (b_geo - v["lat1"] / D) * 3600.0,
        "arcs": [
            arc("lat.head", "earth", 0.0, node, v["node"], "arcsec", "node"),
            arc("lat.course", "earth", v["nodeMin"] / D, v["trueMoonMin"] / D, v["latCourse"], "arcsec", "latCourse"),
            arc("lat.lat1", "moonFoot", 0.0, v["lat1"] / D, v["lat1"], "arcsec", "lat1", signed=True),
        ],
    }


# ------------------------------------------------------------------ SPEC 6  the western horizon
def equatorial(lam, beta, eps=OBLIQUITY):
    """ecliptic longitude and latitude -> right ascension and declination, degrees"""
    l, b, e = rad(lam), rad(beta), rad(eps)
    dec = math.asin(math.sin(b) * math.cos(e) + math.cos(b) * math.sin(e) * math.sin(l))
    ra = math.atan2(math.sin(l) * math.cos(e) - math.tan(b) * math.sin(e), math.cos(l))
    return wrap360(deg(ra)), deg(dec)


def setting_turn(lam, beta, phi=PHI, eps=OBLIQUITY):
    """The turn of the sphere (degrees) at which the point sets: right ascension + half its day arc."""
    ra, dec = equatorial(lam, beta, eps)
    return ra + deg(math.acos(-math.tan(rad(dec)) * math.tan(rad(phi))))


def alt_az(lam, beta, turn, phi=PHI, eps=OBLIQUITY):
    """Altitude, and azimuth from north through east, when the sphere's turn (sidereal angle) is `turn`."""
    ra, dec = equatorial(lam, beta, eps)
    H = rad(turn - ra)
    d, f = rad(dec), rad(phi)
    alt = math.asin(math.sin(f) * math.sin(d) + math.cos(f) * math.cos(d) * math.cos(H))
    az = math.atan2(-math.cos(d) * math.sin(H), math.sin(d) * math.cos(f) - math.cos(d) * math.sin(f) * math.cos(H))
    return deg(alt), wrap360(deg(az))


def horizon_model(v):
    """Status OK only. Chart values are the calendar's; the sphere's values are Model."""
    ts = v["trueSunMin"] / D
    l1, b1 = v["long1"] / D, v["lat1"] / D
    l2, b2 = v["long2"] / D, v["lat2"] / D
    sunset = setting_turn(ts, 0.0)
    turn = sunset + SIGHTING_TURN
    arc_sph = wrap180(setting_turn(ts + l2, b2) - sunset)
    return {
        "chart": {                                      # degrees east of the true Sun, degrees north
            "sun": [0.0, 0.0],
            "moonTrue": [l1, b1],
            "moonSeen": [l2, b2],
        },
        "ladder": [                                     # bars on one scale, calendar values in arcseconds
            {"id": "long1", "value": v["long1"]},
            {"id": "long2", "value": v["long2"], "step": v["long2"] - v["long1"]},
            {"id": "long3", "value": v["long3"], "step": v["long3"] - v["long2"]},
            {"id": "long4", "value": v["long4"], "step": v["adj4"]},
            {"id": "arc", "value": v["arc"], "step": v["geo"]},
        ],
        "sphere": {
            "sunsetTurn": wrap360(sunset),
            "turn": wrap360(turn),
            "sunAltAz": alt_az(ts, 0.0, turn),
            "moonTrueAltAz": alt_az(ts + l1, b1, turn),
            "moonSeenAltAz": alt_az(ts + l2, b2, turn),
            "eclipticAltAz": [[kk, alt_az(ts + kk, 0.0, turn)] for kk in (-10, 0, 10, 20, 30)],
            "arcSpherical": arc_sph,
            "arcSphericalMinusCalendarArcmin": (arc_sph - v["arc"] / D) * 60.0,
        },
    }


# ------------------------------------------------------------------ SPEC 7  the spheres in 3D
def spheres_3d(sun, moon_longitude, moon_distance, node, k_tilt=1.0):
    """Illustration radii. The Moon is put on the tilted great circle at its own longitude."""
    tilt = TILT * k_tilt
    ks = DISPLAY["sunRadius"] / PARTS
    beta = latitude_circle_form(moon_longitude - node, tilt)
    cb = math.cos(rad(beta))
    lx, ly = u(moon_longitude)
    return {
        "sunCentre": [ks * sun["centre"][0], ks * sun["centre"][1], 0.0],
        "sun": [ks * sun["body"][0], ks * sun["body"][1], 0.0],
        "moon": [moon_distance * cb * lx, moon_distance * cb * ly, moon_distance * math.sin(rad(beta))],
        "moonLatitudeOnCircle": beta,
        "inclinedNormal": [math.sin(rad(tilt)) * math.sin(rad(node)), -math.sin(rad(tilt)) * math.cos(rad(node)), math.cos(rad(tilt))],
        "headDirection": [math.cos(rad(node)), math.sin(rad(node)), 0.0],
    }


# ------------------------------------------------------------------ SPEC 10  fits
def table_add(d):
    for hi, a in R.DE_ADD:
        if d <= hi:
            return a
    return None


def sun_eccentricity_from_table():
    """Of all sizes to a second of a part from 2;00 to 2;10, the one whose worst difference from table 13:4 is least."""
    best, best_max = None, float("inf")
    for s in range(120 * 60, 130 * 60 + 1):  # seconds of a part
        e = s / 3600
        m = max(abs(sun_equation(10 * i, e) * 60 - R.SUN_EQ[i]) for i in range(19))
        if m < best_max - 1e-12:
            best, best_max = e, m
    return best


def fits():
    assert sun_eccentricity_from_table() == E_SUN, "E_SUN must be the size that fits table 13:4 best"
    sun = [sun_equation(10 * i) * 60 - R.SUN_EQ[i] for i in range(19)]
    lat = [latitude_table_form(10 * i) * 60 - R.LAT[i] for i in range(10)]
    lat_c = [latitude_circle_form(10 * i) * 60 - R.LAT[i] for i in range(10)]
    moon = [moon_equation(10 * i, RHO_TABLE) * 60 - R.MOON_EQ[i] for i in range(19)]
    cadd = [course_add_geo(d) - table_add(d) for d in range(0, 64)]

    def worst(xs, step, first=0):
        i = max(range(len(xs)), key=lambda j: abs(xs[j]))
        return {"max": abs(xs[i]), "at": first + i * step, "residuals": xs}

    out = {
        "sunEquation": dict(worst(sun, 10), unit="arcmin", table="SUN_EQ", tolerance=TOL["sunEquationFit_arcmin"]),
        "latitude": dict(worst(lat, 10), unit="arcmin", table="LATITUDE", tolerance=TOL["latitudeFit_arcmin"]),
        "latitudeCircleForm": dict(worst(lat_c, 10), unit="arcmin", table="LATITUDE", tolerance=TOL["latitudeFit_arcmin"]),
        "courseAdd": dict(worst(cadd, 1), unit="deg", table="COURSE_ADD", tolerance=TOL["courseAddFit_deg"]),
        "moonEquation": dict(worst(moon, 10), unit="arcmin", table="MOON_EQ", tolerance=TOL["moonEquationFit_arcmin"]),
    }
    for name, f in out.items():
        assert f["max"] <= f["tolerance"], (name, f["max"])
    # the distance at which the full construction equals the table construction
    lo, hi = 0.0, 90.0
    for _ in range(80):
        mid = (lo + hi) / 2
        if rho_full(mid) > RHO_TABLE:
            lo = mid
        else:
            hi = mid
    out["moonEquation"]["doubleElongationOfTableDistance"] = lo
    out["moonEquation"]["greatestEquationOfConstruction"] = deg(math.asin(R_EPI / RHO_TABLE)) * 60
    out["sunEquation"]["greatestEquationOfConstruction"] = deg(math.asin(E_SUN / PARTS)) * 60
    return out


# ------------------------------------------------------------------ calendar values, with the TypeScript field names
RENAME = {"seasonAdj": "seasonalAdj", "meanAnom": "meanCourse", "long4Adj": "adj4", "geoAdj": "geo"}
SKIP = {"circuitFrac"}


def calendar_values(n):
    """rambam_ref.visibility(n) with the field names of packages/calendar (VisibilityResult)."""
    o = R.visibility(n)
    v = {"N": n}
    for key, val in o.items():
        if key in SKIP:
            continue
        key = RENAME.get(key, key)
        if key == "apogee":
            val = val * 60                       # arcseconds (Fraction) -> thirds
            assert val.denominator == 1
            val = int(val)
        elif key == "sunCourse":
            val = val * 60
            assert val.denominator == 1
            val = int(val)
        v[key] = val
    if "circuitFrac" in o:
        fr = o["circuitFrac"]
        v["circuitFraction"] = {"num": fr.numerator, "den": fr.denominator}
        f4 = R.FOURTH[o["moonSign"]]
        v["fourthFraction"] = {"num": f4.numerator, "den": f4.denominator}
    return v


def mean_node(n):
    return R.mean(R.NODE, n)


# ------------------------------------------------------------------ closures over many evenings
def sweep():
    worst = {"sun": (0.0, None), "moon": (0.0, None), "lat": (0.0, None), "full": (0.0, None)}
    full_abs = []
    sph = []
    count = ok = 0
    for a, b in SWEEP:
        for n in range(a, b):
            v = calendar_values(n)
            count += 1
            c = abs(sun_model(v)["closureArcsec"]) / 60
            if c > worst["sun"][0]:
                worst["sun"] = (c, n)
            if v["status"] != "OK":
                continue
            ok += 1
            c = abs(moon_table_model(v)["closureArcsec"]) / 60
            if c > worst["moon"][0]:
                worst["moon"] = (c, n)
            c = abs(inclined_model(v)["closureArcsec"]) / 60
            if c > worst["lat"][0]:
                worst["lat"] = (c, n)
            c = abs(moon_full_model(v, v["meanNode"])["minusCalendarArcsec"]) / 60
            full_abs.append(c)
            if c > worst["full"][0]:
                worst["full"] = (c, n)
            if 9 * D < v["arc"] <= 14 * D:
                sph.append(abs(horizon_model(v)["sphere"]["arcSphericalMinusCalendarArcmin"]))
    full_abs.sort()
    sph.sort()
    out = {
        "ranges": [[a, b] for a, b in SWEEP],
        "evenings": count,
        "eveningsWithStatusOK": ok,
        "sunClosure": {"max": worst["sun"][0], "atN": worst["sun"][1], "unit": "arcmin", "tolerance": TOL["sunClosure_arcmin"]},
        "moonClosure": {"max": worst["moon"][0], "atN": worst["moon"][1], "unit": "arcmin", "tolerance": TOL["moonClosure_arcmin"]},
        "latitudeClosure": {"max": worst["lat"][0], "atN": worst["lat"][1], "unit": "arcmin", "tolerance": TOL["latitudeClosure_arcmin"]},
        "fullConstructionMinusCalendar": {"max": worst["full"][0], "atN": worst["full"][1], "median": full_abs[len(full_abs) // 2],
                                          "unit": "arcmin", "tolerance": None},
        "arcSphericalMinusCalendar": {"evenings": len(sph), "median": sph[len(sph) // 2], "max": sph[-1], "unit": "arcmin",
                                      "tolerance": None, "note": "evenings with 9 deg < arc <= 14 deg; reported, not gated"},
    }
    for key in ("sunClosure", "moonClosure", "latitudeClosure"):
        assert out[key]["max"] <= out[key]["tolerance"], (key, out[key])
    return out


# ------------------------------------------------------------------ vectors
EVENINGS = [
    ("E-B1", 4938, 2, 2, "The Rambam's example, 15:8-9, 16:19, 17:13-14, 17:22 (SPEC-RAMBAM vector B1)"),
    ("E-T1", 4938, 4, 14, "The Rambam's Sun example, 13:9-10. Near full moon: no rule for the Moon (15:2)"),
    ("E-P1", 4938, 1, 3, "The epoch evening, N = 0"),
    ("E-B3", None, None, None, "SPEC-RAMBAM vector B3"),
    ("E-B4", None, None, None, "SPEC-RAMBAM vector B4"),
    ("E-B5", None, None, None, "SPEC-RAMBAM vector B5"),
    ("E-B8", None, None, None, "SPEC-RAMBAM vector B8"),
    ("E-B10", None, None, None, "SPEC-RAMBAM vector B10"),
    ("E-B12", None, None, None, "SPEC-RAMBAM vector B12"),
    ("E-B15", None, None, None, "SPEC-RAMBAM vector B15: the Moon behind the Sun"),
    ("E-B16", None, None, None, "SPEC-RAMBAM vector B16: double elongation too large"),
]


def frozen_vectors():
    with open(os.path.join(HERE, "rambam-vectors.json"), encoding="utf-8") as fh:
        return {v["id"]: v for v in json.load(fh)["visibility"]}


def check_arcs(arcs):
    """Every calendar arc turns by exactly the calendar's figure (SPEC 2.3)."""
    per = {"arcsec": 3600.0, "thirds": 216000.0, "deg": 1.0}
    for a in arcs:
        if a["kind"] != "calendar":
            continue
        want = a["value"] / per[a["unit"]]
        got = abs(a["sweep"]) if a["id"] in ("moon.courseAdd", "moon.meanCourse", "moon.correctCourse", "moonFull.meanCourse") else a["sweep"]
        if a["id"] in ("sun.equation", "moon.equation", "lat.lat1"):
            assert abs(got - want) < 1e-9, a
        else:
            assert abs(wrap180(got - want)) < 1e-9, a


def evening(eid, n, note, frozen):
    v = calendar_values(n)
    y, m, dd = R.eday_to_heb(R.EPOCH_EDAY + n)
    ref = eid[2:]
    if ref in frozen:                           # the frozen vectors must agree with what is used here
        fz = frozen[ref]
        assert fz["n"] == n
        for key in ("meanSun", "trueSun", "meanMoon", "trueMoon", "lat1", "arc", "verdict"):
            if key in fz:
                assert fz[key] == v[key], (eid, key)
    mn = mean_node(n)
    sun = sun_model(v)
    out = {"id": eid, "note": note, "hebrewDate": [y, m, dd], "calendar": v, "meanNode": mn, "sun": sun}
    check_arcs(sun["arcs"])
    full = moon_full_model(v, mn)
    check_arcs(full["arcs"])
    out["moonFull"] = full
    node = ((FULL - mn) % FULL) / D
    if v["status"] == "OK":
        mt = moon_table_model(v)
        inc = inclined_model(v)
        check_arcs(mt["arcs"])
        check_arcs(inc["arcs"])
        out["moonTable"] = mt
        out["inclined"] = inc
        out["horizon"] = horizon_model(v)
        out["spheres3d"] = spheres_3d(sun, v["trueMoon"] / D, mt["distance"], node)
    else:
        out["moonTable"] = None
        out["inclined"] = None
        out["horizon"] = None
        out["spheres3d"] = spheres_3d(sun, full["longitude"], full["distance"], node)
    return out


def enlarged(eid, n):
    v = calendar_values(n)
    sun = sun_model(v, ENLARGE["sun"])
    out = {"id": eid + "-enlarged", "N": n, "factors": ENLARGE,
           "sun": {key: sun[key] for key in ("eccentricity", "centre", "body", "geoLongitude")}}
    if v["status"] == "OK":
        mt = moon_table_model(v, ENLARGE["moon"])
        inc = inclined_model(v, ENLARGE["tilt"])
        out["moonTable"] = {key: mt[key] for key in ("epicycleRadius", "epicycleCentre", "body", "geoLongitude")}
        out["inclined"] = {"tilt": inc["tilt"], "geoLatitude": inc["geoLatitude"], "normal": inc["normal"]}
    full = moon_full_model(v, mean_node(n), ENLARGE["moon"])
    out["moonFull"] = {key: full[key] for key in ("epicycleRadius", "epicycleCentre", "body", "longitude")}
    return out


def clean(x):
    """Round floats so the file is the same on every machine; keep integers as integers."""
    if isinstance(x, bool) or x is None or isinstance(x, (int, str)):
        return x
    if isinstance(x, float):
        r = round(x, 9)
        return 0.0 if r == 0 else r
    if isinstance(x, dict):
        return {k: clean(val) for k, val in x.items()}
    if isinstance(x, (list, tuple)):
        return [clean(val) for val in x]
    raise TypeError(type(x))


def build():
    frozen = frozen_vectors()
    evs = []
    for eid, y, m, dd, note in EVENINGS:
        n = R.days_from_epoch(y, m, dd) if y else frozen[eid[2:]]["n"]
        evs.append(evening(eid, n, note, frozen))
    b1 = evs[0]
    assert b1["calendar"]["N"] == 29 and b1["calendar"]["arc"] == R.dms(11, 11) and b1["calendar"]["trueMoon"] == R.dms(48, 35, 39)
    assert evs[1]["calendar"]["N"] == 100 and evs[1]["calendar"]["trueSun"] == R.dms(104, 59, 25)
    assert abs(b1["horizon"]["sphere"]["arcSphericalMinusCalendarArcmin"]) <= TOL["arcSphericalB1_arcmin"]
    return clean({
        "meta": {
            "spec": "docs/SPEC-RAMBAM-MODEL.md",
            "version": "1.0",
            "generator": "docs/reference/rambam_model_ref.py",
            "note": "Fields marked calendar are integers copied from docs/reference/rambam_ref.py. "
                    "Everything else is float64 geometry rounded to 9 decimals; compare within tolerances.vector_abs. "
                    "Lengths are in parts (60 = the reference radius), directions in degrees from the start of Aries, "
                    "counter-clockwise seen from the north.",
        },
        "tolerances": TOL,
        "constants": {
            "parts": PARTS, "sunEccentricity": E_SUN, "moonEpicycleRadius": R_EPI, "moonOffset": S_MOON,
            "moonDeferentRadius": R_DEF, "moonTableDistance": RHO_TABLE, "tiltDeg": TILT,
            "obliquityDeg": OBLIQUITY, "latitudeDeg": PHI, "sightingTurnDeg": SIGHTING_TURN,
            "enlarge": ENLARGE, "display": DISPLAY,
        },
        "fits": fits(),
        "sweep": sweep(),
        "functions": {
            "sunEquation": [[c, sun_equation(c)] for c in (0, 19, 65, 90, 135, 180)],
            "moonEquationTableDistance": [[a, moon_equation(a, RHO_TABLE)] for a in (0, 45, 100, 108, 180)],
            "rhoFull": [[dd, rho_full(dd)] for dd in (0, 5, 36, 62, 90, 180)],
            "courseAddGeo": [[dd, course_add_geo(dd)] for dd in (0, 5, 6, 18, 36, 62, 63, 90, 180, 270)],
            "latitudeTableForm": [[w, latitude_table_form(w)] for w in (0, 30, 53, 90, 231)],
            "latitudeCircleForm": [[w, latitude_circle_form(w)] for w in (0, 30, 53, 90, 231)],
            "equatorial": [[lam, beta, equatorial(lam, beta)] for lam, beta in ((0, 0), (49, 0), (90, 0), (49, -4.05), (200, 5))],
            "settingTurn": [[lam, beta, setting_turn(lam, beta)] for lam, beta in ((37.15, 0), (47.6, -4.05), (180, 0))],
        },
        "evenings": evs,
        "enlarged": [enlarged("E-B1", 29), enlarged("E-T1", 100)],
    })


def main():
    text = json.dumps(build(), ensure_ascii=False, indent=1) + "\n"
    if "--check" in sys.argv:
        with open(OUT, encoding="utf-8") as fh:
            if fh.read() != text:
                sys.exit("rambam-model-vectors.json is not what this script produces")
        print("ok: rambam-model-vectors.json matches")
        return
    with open(OUT, "w", encoding="utf-8") as fh:
        fh.write(text)
    data = json.loads(text)
    for name, f in data["fits"].items():
        print(f"fit {name}: max {f['max']:.4f} {f['unit']} at {f['at']} (tolerance {f['tolerance']})")
    for name, s in data["sweep"].items():
        if isinstance(s, dict):
            print(f"sweep {name}: {s}")
    print("wrote", OUT)


if __name__ == "__main__":
    main()
