"""Reference implementation for SPEC-RAMBAM.md (integer arithmetic only)."""
from fractions import Fraction

# ---------------------------------------------------------------- Part A
HOUR = 1080
DAY = 24 * HOUR
MONTH = 29 * DAY + 12 * HOUR + 793          # 765433
BAHARAD = 1 * DAY + 5 * HOUR + 204          # 31524
JDN_OFFSET = 347997                         # JDN = eday + 347997
REGA = 76


def is_leap(y):
    return (7 * y + 1) % 19 < 7


def months_before(y):
    return (235 * y - 234) // 19


def molad(y, k=0):
    """Molad of the k-th month counted from Tishrei of year y (k=0 Tishrei)."""
    return BAHARAD + MONTH * (months_before(y) + k)


def split(t):
    d, p = divmod(t, DAY)
    h, c = divmod(p, HOUR)
    return d, h, c


def rosh_hashanah(y):
    t = molad(y)
    d, p = divmod(t, DAY)
    wd = d % 7                               # 0=Sunday .. 6=Shabbat
    rule = []
    if p >= 18 * HOUR:
        d += 1
        rule.append("ZAKEN")
    elif wd == 2 and p >= 9 * HOUR + 204 and not is_leap(y):
        d += 1
        rule.append("GATRAD")
    elif wd == 1 and p >= 15 * HOUR + 589 and is_leap(y - 1):
        d += 1
        rule.append("BETUTAKPAT")
    if d % 7 in (0, 3, 5):
        d += 1
        rule.append("ADU")
    return d, rule


def rh(y):
    return rosh_hashanah(y)[0]


def year_length(y):
    return rh(y + 1) - rh(y)


def month_lengths(y):
    """dict month number (Nisan=1 .. Adar=12, AdarII=13) -> length."""
    L = year_length(y)
    leap = is_leap(y)
    base = L - (30 if leap else 0)           # 353/354/355
    m = {7: 30, 8: 30 if base == 355 else 29, 9: 29 if base == 353 else 30,
         10: 29, 11: 30, 1: 30, 2: 29, 3: 30, 4: 29, 5: 30, 6: 29}
    if leap:
        m[12] = 30
        m[13] = 29
    else:
        m[12] = 29
    return m


def month_order(y):
    return [7, 8, 9, 10, 11, 12] + ([13] if is_leap(y) else []) + [1, 2, 3, 4, 5, 6]


def heb_to_eday(y, m, d):
    e = rh(y)
    ml = month_lengths(y)
    for mm in month_order(y):
        if mm == m:
            assert 1 <= d <= ml[mm], (y, m, d)
            return e + d - 1
        e += ml[mm]
    raise ValueError


def eday_to_heb(e):
    y = int(e / 365.2468) + 1
    while rh(y) > e:
        y -= 1
    while rh(y + 1) <= e:
        y += 1
    r = e - rh(y)
    ml = month_lengths(y)
    for mm in month_order(y):
        if r < ml[mm]:
            return y, mm, r + 1
        r -= ml[mm]


def jdn_to_gregorian(j):
    a = j + 32044
    b = (4 * a + 3) // 146097
    c = a - 146097 * b // 4
    d = (4 * c + 3) // 1461
    e = c - 1461 * d // 4
    m = (5 * e + 2) // 153
    return (100 * b + d - 4800 + m // 10, m + 3 - 12 * (m // 10), e - (153 * m + 2) // 5 + 1)


def jdn_to_julian(j):
    c = j + 32082
    d = (4 * c + 3) // 1461
    e = c - 1461 * d // 4
    m = (5 * e + 2) // 153
    return (d - 4800 + m // 10, m + 3 - 12 * (m // 10), e - (153 * m + 2) // 5 + 1)


WD = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Shabbat"]

# tekufot -------------------------------------------------------------
SHMUEL_YEAR = 365 * DAY + 6 * HOUR                       # chalakim
SHMUEL_NISAN_1 = 171 * DAY
SHMUEL_Q = 91 * DAY + 7 * HOUR + 540

ADA_YEAR_R = (365 * DAY + 5 * HOUR + 997) * REGA + 48    # regaim
ADA_NISAN_1_R = 178 * DAY * REGA
ADA_Q_R = (91 * DAY + 7 * HOUR + 519) * REGA + 31


def tekufa_shmuel(y, q):
    """q: 0 Tishrei, 1 Tevet, 2 Nisan, 3 Tammuz of Hebrew year y. chalakim."""
    return SHMUEL_NISAN_1 + (y - 1) * SHMUEL_YEAR + (q - 2) * SHMUEL_Q


def tekufa_ada(y, q):
    """regaim (integer). 4 quarters = 1 year exactly."""
    return ADA_NISAN_1_R + (y - 1) * ADA_YEAR_R + (q - 2) * ADA_Q_R


# ---------------------------------------------------------------- Part B
S = 1                      # arcsecond
M = 60
D = 3600
FULL = 360 * D


def dms(d, m=0, s=0):
    return d * D + m * M + s


def fmt(a, sec=True):
    a = int(a)
    sign = "-" if a < 0 else ""
    a = abs(a)
    d, r = divmod(a, D)
    m, s = divmod(r, M)
    return f"{sign}{d}°{m:02d}′{s:02d}″" if sec else f"{sign}{d}°{m:02d}′"


def rnd(x):
    """round half up, Fraction/int -> int"""
    x = Fraction(x)
    return (x.numerator * 2 + x.denominator) // (2 * x.denominator)


def to_min(a):
    """round arcseconds to whole minutes (result in arcseconds)"""
    return rnd(Fraction(a, 60)) * 60


def to_deg(a):
    return rnd(Fraction(a, 3600))


EPOCH_EDAY = heb_to_eday(4938, 1, 3)

TABLE_DAYS = [10000, 1000, 100, 29, 10, 1]
SUN = dict(epoch=dms(7, 3, 32), t={10000: dms(136, 28, 20), 1000: dms(265, 38, 50), 100: dms(98, 33, 53),
                                   29: dms(28, 35, 1), 10: dms(9, 51, 23), 1: dms(0, 59, 8)}, year=dms(348, 55, 15))
MOON = dict(epoch=dms(31, 14, 43), t={10000: dms(3, 58, 20), 1000: dms(216, 23, 50), 100: dms(237, 38, 23),
                                      29: dms(22, 6, 56), 10: dms(131, 45, 50), 1: dms(13, 10, 35)}, year=dms(344, 26, 43))
ANOM = dict(epoch=dms(84, 28, 42), t={10000: dms(329, 48, 20), 1000: dms(104, 58, 50), 100: dms(226, 29, 53),
                                      29: dms(18, 53, 4), 10: dms(130, 39, 0), 1: dms(13, 3, 54)}, year=dms(305, 0, 13))
NODE = dict(epoch=dms(180, 57, 28), t={10000: dms(169, 31, 40), 1000: dms(52, 57, 10), 100: dms(5, 17, 43),
                                       29: dms(1, 32, 9), 10: dms(0, 31, 47), 1: dms(0, 3, 11)}, year=dms(18, 44, 42))
APOGEE_EPOCH = dms(86, 45, 8)


def mean(body, n):
    assert n >= 0
    a = body["epoch"]
    for k in TABLE_DAYS:
        q, n = divmod(n, k)
        a += q * body["t"][k]
    return a % FULL


def apogee(n):
    """exact: 9 thirds per day -> Fraction arcseconds"""
    return APOGEE_EPOCH + Fraction(9 * n, 60)


SUN_EQ = [0, 20, 40, 58, 75, 89, 101, 111, 117, 119, 118, 113, 105, 93, 79, 61, 42, 21, 0]            # minutes
MOON_EQ = [0, 50, 98, 144, 186, 224, 256, 281, 300, 305, 308, 299, 280, 251, 213, 168, 116, 59, 0]
LAT = [0, 52, 103, 150, 193, 230, 260, 282, 295, 300]
PAR_LONG = [59, 60, 58, 52, 43, 37, 34, 34, 36, 44, 53, 58]
PAR_LAT = [9, 10, 16, 27, 38, 44, 46, 45, 44, 36, 27, 12]
DE_ADD = [(5, 0), (11, 1), (18, 2), (24, 3), (31, 4), (38, 5), (45, 6), (51, 7), (59, 8), (63, 9)]
MAGAL = [(20, Fraction(2, 5)), (40, Fraction(1, 3)), (50, Fraction(1, 4)), (60, Fraction(1, 5)),
         (70, Fraction(1, 6)), (80, Fraction(1, 12)), (85, Fraction(1, 24)), (95, Fraction(0)),
         (100, Fraction(1, 24)), (110, Fraction(1, 12)), (120, Fraction(1, 6)), (130, Fraction(1, 5)),
         (140, Fraction(1, 4)), (160, Fraction(1, 3)), (180, Fraction(2, 5))]
FOURTH = [Fraction(1, 6), Fraction(1, 5), Fraction(1, 6), Fraction(0), Fraction(-1, 5), Fraction(-1, 3),
          Fraction(-1, 3), Fraction(-1, 5), Fraction(0), Fraction(1, 6), Fraction(1, 5), Fraction(1, 6)]
SEASON = [(15, 0), (60, 15), (120, 30), (165, 15), (195, 0), (240, -15), (300, -30), (345, -15), (360, 0)]


def interp(table, deg):
    """deg integer 0..(len-1)*10 ; result whole minutes (int), half-up"""
    lo, u = divmod(deg, 10)
    if u == 0:
        return table[lo]
    return rnd(table[lo] + Fraction((table[lo + 1] - table[lo]) * u, 10))


def sun(n):
    o = {}
    o["meanSun"] = ms = mean(SUN, n)
    o["apogee"] = ap = apogee(n)
    course = (ms - ap) % FULL
    o["sunCourse"] = course
    o["sunCourseDeg"] = cd = to_deg(course) % 360
    if cd <= 180:
        eq = -interp(SUN_EQ, cd) * 60
    else:
        eq = interp(SUN_EQ, 360 - cd) * 60
    o["sunEq"] = eq
    o["trueSun"] = (ms + eq) % FULL
    o["trueSunMin"] = to_min(o["trueSun"]) % FULL
    return o


def moon(n):
    o = sun(n)
    ms = o["meanSun"]
    mm0 = mean(MOON, n)
    o["meanMoonSunset"] = mm0
    for hi, adj in SEASON:
        if ms < hi * D:
            break
    o["seasonAdj"] = adj * 60
    mm = (mm0 + adj * 60) % FULL
    o["meanMoon"] = mm
    o["meanAnom"] = an = mean(ANOM, n)
    el = (mm - ms) % FULL
    o["elong"] = el
    if el >= 180 * D:
        o["status"] = "MOON_BEHIND_SUN"
        return o
    de = 2 * el
    o["dblElong"] = de
    o["dblElongDeg"] = ded = to_deg(de)
    add = None
    for hi, a in DE_ADD:
        if ded <= hi:
            add = a
            break
    if add is None:
        o["status"] = "ELONGATION_TOO_LARGE"
        return o
    o["courseAdd"] = add
    cc = (an + add * D) % FULL
    o["correctCourse"] = cc
    o["correctCourseDeg"] = cd = to_deg(cc) % 360
    if cd <= 180:
        eq = -interp(MOON_EQ, cd) * 60
    else:
        eq = interp(MOON_EQ, 360 - cd) * 60
    o["moonEq"] = eq
    o["trueMoon"] = (mm + eq) % FULL
    o["trueMoonMin"] = tm = to_min(o["trueMoon"]) % FULL
    mn = mean(NODE, n)
    o["meanNode"] = mn
    o["node"] = (FULL - mn) % FULL
    o["nodeMin"] = nm = to_min(o["node"]) % FULL
    la = (tm - nm) % FULL
    o["latCourse"] = la
    o["latCourseDeg"] = ld = to_deg(la) % 360
    if ld <= 90:
        r, sg = ld, 1
    elif ld <= 180:
        r, sg = 180 - ld, 1
    elif ld <= 270:
        r, sg = ld - 180, -1
    else:
        r, sg = 360 - ld, -1
    o["lat1"] = sg * interp(LAT, r) * 60        # signed, north positive
    o["status"] = "OK"
    return o


def visibility(n):
    o = moon(n)
    if o["status"] != "OK":
        o["verdict"] = "NOT_APPLICABLE"
        o["stage"] = o["status"]
        return o
    tm, ts, b1 = o["trueMoonMin"], o["trueSunMin"], o["lat1"]
    L1 = (tm - ts) % FULL
    if L1 >= 180 * D:
        L1 -= FULL
    o["long1"] = L1
    sign = tm // (30 * D)
    o["moonSign"] = sign
    northHalf = sign in (9, 10, 11, 0, 1, 2)     # Capricorn..Gemini
    o["long2"] = L2 = L1 - PAR_LONG[sign] * 60
    o["lat2"] = b2 = b1 - PAR_LAT[sign] * 60
    pos = Fraction(tm % (180 * D), D)
    for hi, fr in MAGAL:
        if pos < hi:
            break
    o["circuitFrac"] = fr
    circ = rnd(Fraction(abs(b2), 60) * fr) * 60
    o["circuit"] = circ
    sgn_b2 = 1 if b2 > 0 else -1
    L3 = L2 - sgn_b2 * circ if northHalf else L2 + sgn_b2 * circ
    o["long3"] = L3
    f4 = FOURTH[sign]
    adj4 = rnd(Fraction(abs(L3), 60) * abs(f4)) * 60
    adj4 = adj4 if (f4 > 0) == (L3 >= 0) else -adj4
    if f4 == 0:
        adj4 = 0
    o["long4Adj"] = adj4
    o["long4"] = L4 = L3 + adj4
    g = rnd(Fraction(abs(b1), 60) * Fraction(2, 3)) * 60
    g = g if b1 >= 0 else -g
    o["geoAdj"] = g
    o["arc"] = arc = L4 + g
    # verdict
    lo, hi = (9, 15) if northHalf else (10, 24)
    if L1 <= lo * D:
        o["verdict"], o["stage"] = "NOT_VISIBLE", "QUICK_RULE"
    elif L1 > hi * D:
        o["verdict"], o["stage"] = "VISIBLE", "QUICK_RULE"
    elif arc <= 9 * D:
        o["verdict"], o["stage"] = "NOT_VISIBLE", "ARC"
    elif arc > 14 * D:
        o["verdict"], o["stage"] = "VISIBLE", "ARC"
    else:
        ok = any(arc > (9 + k) * D and L1 >= (13 - k) * D for k in range(5))
        o["verdict"], o["stage"] = ("VISIBLE" if ok else "NOT_VISIBLE"), "LIMITS"
    return o


def days_from_epoch(y, m, d):
    return heb_to_eday(y, m, d) - EPOCH_EDAY
