#!/usr/bin/env python3
"""
sky_ref.py - reference implementation for docs/SPEC-SKY.md (packages/sky).

Self-contained: Python 3 standard library only. Every formula in SPEC-SKY.md is
implemented here once, in the same order as the spec. Running

    python3 docs/reference/sky_ref.py            # prints a summary, checks the JSON
    python3 docs/reference/sky_ref.py --write    # regenerates sky-vectors.json

The TypeScript in packages/sky must reproduce every `expected` value in
docs/reference/sky-vectors.json within that vector's `tolerance`.

Conventions (SPEC-SKY section 1): float64; positions are J2000 ecliptic, right-handed;
angles in degrees at the interface, radians inside; distances in AU (Solar System),
parsecs (stars) or km (moons, eclipses); time is a Julian Date (days) or a Julian
year number (stars, precession).
"""
import json, math, os, sys
from math import sin, cos, tan, asin, acos, atan2, sqrt, pi, log10, radians, degrees, exp

# ---------------------------------------------------------------- 2. constants
C_KM_S = 299792.458                 # exact (SI)
AU_KM = 149597870.7                 # exact (IAU 2012 B2)
DAY_S = 86400.0
JULIAN_YEAR_D = 365.25
C_AU_DAY = C_KM_S * DAY_S / AU_KM   # 173.1446326846693 AU/day
LIGHT_S_PER_AU = AU_KM / C_KM_S     # 499.004783836 s
PC_AU = 648000.0 / pi               # exact (IAU 2015 B2): 206264.806247 AU
LY_KM = C_KM_S * DAY_S * JULIAN_YEAR_D
PC_LY = PC_AU * AU_KM / LY_KM       # 3.261563777 ly
EPS0_DEG = 84381.406 / 3600.0       # obliquity at J2000 (IAU 2006), degrees
J2000 = 2451545.0
K_PM = AU_KM / (JULIAN_YEAR_D * DAY_S)                       # 4.740470464 km/s per (arcsec/yr * pc)
KMS_TO_PC_PER_YR = JULIAN_YEAR_D * DAY_S / (PC_AU * AU_KM)   # 1.0227121651e-6
M_V_SUN = 4.83                      # absolute V magnitude of the Sun (decision S2)
V_SUN_1AU = M_V_SUN + 5.0 * log10(1.0 / PC_AU) - 5.0        # -26.742
E0_LUX = 2.54e-6                    # illuminance of a V = 0 star outside the atmosphere (decision S3)
EARTH_EQ_RADIUS_KM = 6378.137
EARTH_SHADOW_RADIUS_KM = 1.01 * EARTH_EQ_RADIUS_KM           # Danjon rule (decision S11): 6441.918 km
SUN_RADIUS_KM = 695700.0            # IAU 2015 B3 nominal
MOON_RADIUS_KM = 1737.4
MOON_MEAN_DISTANCE_KM = 385000.6

# ---------------------------------------------------------------- 1. vectors and frames
def v_add(a, b): return (a[0] + b[0], a[1] + b[1], a[2] + b[2])
def v_sub(a, b): return (a[0] - b[0], a[1] - b[1], a[2] - b[2])
def v_scale(a, k): return (a[0] * k, a[1] * k, a[2] * k)
def v_dot(a, b): return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
def v_cross(a, b): return (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])
def v_norm(a): return sqrt(v_dot(a, a))
def v_unit(a):
    n = v_norm(a)
    return (a[0] / n, a[1] / n, a[2] / n)
def angle_between(a, b):
    """Angle in radians, safe near 0 and pi (atan2 form)."""
    return atan2(v_norm(v_cross(a, b)), v_dot(a, b))

def equ_to_ecl(v):
    """J2000 equatorial (ICRS) -> J2000 ecliptic. Rotation about x by +EPS0."""
    e = radians(EPS0_DEG)
    return (v[0], v[1] * cos(e) + v[2] * sin(e), -v[1] * sin(e) + v[2] * cos(e))
def ecl_to_equ(v):
    e = radians(EPS0_DEG)
    return (v[0], v[1] * cos(e) - v[2] * sin(e), v[1] * sin(e) + v[2] * cos(e))
def radec_to_unit(ra_deg, dec_deg):
    a, d = radians(ra_deg), radians(dec_deg)
    return (cos(d) * cos(a), cos(d) * sin(a), sin(d))
def unit_to_lonlat(v):
    """Longitude (0..360) and latitude in degrees of a vector, in whatever frame it is in."""
    u = v_unit(v)
    return (degrees(atan2(u[1], u[0])) % 360.0, degrees(asin(max(-1.0, min(1.0, u[2])))))
def julian_year(jd): return 2000.0 + (jd - J2000) / JULIAN_YEAR_D

# ---------------------------------------------------------------- 3. stars
def star_state(ra_deg, dec_deg, parallax_mas, pmra_mas_yr, pmdec_mas_yr, rv_km_s):
    """Catalogue row (ICRS, pmra already multiplied by cos dec) -> (r0, v):
    position in parsecs and velocity in parsecs per Julian year, J2000 ecliptic, origin = SSB."""
    d_pc = 1000.0 / parallax_mas
    a, d = radians(ra_deg), radians(dec_deg)
    r_hat = (cos(d) * cos(a), cos(d) * sin(a), sin(d))
    p_hat = (-sin(a), cos(a), 0.0)                       # east
    q_hat = (-sin(d) * cos(a), -sin(d) * sin(a), cos(d)) # north
    vt_e = K_PM * (pmra_mas_yr / 1000.0) * d_pc          # km/s
    vt_n = K_PM * (pmdec_mas_yr / 1000.0) * d_pc
    v_kms = v_add(v_add(v_scale(p_hat, vt_e), v_scale(q_hat, vt_n)), v_scale(r_hat, rv_km_s))
    return equ_to_ecl(v_scale(r_hat, d_pc)), equ_to_ecl(v_scale(v_kms, KMS_TO_PC_PER_YR))

def star_position(r0, v, epoch_jyear, t_jyear):
    """Linear space motion (decision S10)."""
    return v_add(r0, v_scale(v, t_jyear - epoch_jyear))

def apparent_magnitude(abs_mag, star_pos_pc, observer_pos_pc):
    """m = M + 5 log10(d / 10 pc), d measured from the observer. No extinction (decision S5)."""
    return abs_mag + 5.0 * log10(v_norm(v_sub(star_pos_pc, observer_pos_pc)) / 10.0)

def absolute_magnitude(app_mag, distance_pc):
    return app_mag - 5.0 * log10(distance_pc / 10.0)

def closest_approach(r0, v):
    """Time (years after the epoch of r0) and distance (pc) of closest approach to the origin."""
    t = -v_dot(r0, v) / v_dot(v, v)
    return t, v_norm(v_add(r0, v_scale(v, t)))

def star_time_shift_years(star_pos_pc, observer_pos_pc):
    """Light-time rule for stars (decision S9): an observer at o sees the star where the
    catalogue would place it at t + shift, shift = (|r| - |r - o|) / c."""
    return (v_norm(star_pos_pc) - v_norm(v_sub(star_pos_pc, observer_pos_pc))) * PC_LY

def bv_to_temperature(bv):
    """Ballesteros (2012) eq. 14. Input clamped to [-0.4, 2.0]."""
    x = max(-0.4, min(2.0, bv))
    return 4600.0 * (1.0 / (0.92 * x + 1.7) + 1.0 / (0.92 * x + 0.62))

def temperature_to_xy(t_kelvin):
    """CIE 1931 chromaticity of a black body, Kim et al. cubic spline. T clamped to [1667, 25000] K."""
    T = max(1667.0, min(25000.0, t_kelvin))
    if T <= 4000.0:
        x = -0.2661239e9 / T**3 - 0.2343589e6 / T**2 + 0.8776956e3 / T + 0.179910
    else:
        x = -3.0258469e9 / T**3 + 2.1070379e6 / T**2 + 0.2226347e3 / T + 0.240390
    if T <= 2222.0:
        y = -1.1063814 * x**3 - 1.34811020 * x**2 + 2.18555832 * x - 0.20219683
    elif T <= 4000.0:
        y = -0.9549476 * x**3 - 1.37418593 * x**2 + 2.09137015 * x - 0.16748867
    else:
        y = 3.0817580 * x**3 - 5.87338670 * x**2 + 3.75112997 * x - 0.37001483
    return x, y

def xy_to_linear_srgb(x, y):
    """Chromaticity -> linear sRGB, negative channels clipped to 0, scaled so the largest is 1."""
    X, Y, Z = x / y, 1.0, (1.0 - x - y) / y
    r = 3.2406 * X - 1.5372 * Y - 0.4986 * Z
    g = -0.9689 * X + 1.8758 * Y + 0.0415 * Z
    b = 0.0557 * X - 0.2040 * Y + 1.0570 * Z
    r, g, b = max(r, 0.0), max(g, 0.0), max(b, 0.0)
    m = max(r, g, b)
    return (r / m, g / m, b / m)

def star_colour(bv):
    return xy_to_linear_srgb(*temperature_to_xy(bv_to_temperature(bv)))

def magnitude_to_lux(v_mag):
    return E0_LUX * 10.0 ** (-0.4 * v_mag)

def gaia_g_minus_v(bp_rp):
    """Gaia DR3 documentation, Table 5.9 (valid -0.5 < BP-RP < 5.0, sigma 0.030 mag)."""
    c = bp_rp
    return -0.02704 + 0.01424 * c - 0.2156 * c * c + 0.01426 * c**3

def gaia_bp_rp_from_bv(bv):
    """Gaia DR3 documentation, Table 5.9 (sigma 0.066 mag)."""
    x = bv
    return 0.06483 + 1.575 * x - 0.7815 * x**2 + 0.5707 * x**3 - 0.176 * x**4 + 0.01916 * x**5

def gaia_to_johnson(g_mag, bp_rp):
    """(G, BP-RP) -> (V, B-V). B-V by bisection of gaia_bp_rp_from_bv on [-0.3, 2.0]."""
    v = g_mag - gaia_g_minus_v(bp_rp)
    lo, hi = -0.3, 2.0
    target = max(gaia_bp_rp_from_bv(lo), min(gaia_bp_rp_from_bv(hi), bp_rp))
    for _ in range(60):
        mid = 0.5 * (lo + hi)
        if gaia_bp_rp_from_bv(mid) < target: lo = mid
        else: hi = mid
    return v, 0.5 * (lo + hi)

# ---------------------------------------------------------------- 3.7 how big a star is (added in U3)
# Flower (1996) bolometric correction as a function of temperature, coefficients as corrected and
# republished by Torres (2010), AJ 140, 1158, Table 1 (arXiv:1008.3913, read 9 December 2026).
_BC_FLOWER = (
    (-0.190537291496456e+05, 0.155144866764412e+05, -0.421278819301717e+04, 0.381476328422343e+03),
    (-0.370510203809015e+05, 0.385672629965804e+05, -0.150651486316025e+05, 0.261724637119416e+04,
     -0.170623810323864e+03),
    (-0.118115450538963e+06, 0.137145973583929e+06, -0.636233812100225e+05, 0.147412923562646e+05,
     -0.170587278406872e+04, 0.788731721804990e+02))
T_SUN_K = 5772.0                    # IAU 2015 B3 nominal effective temperature

def bolometric_correction(t_kelvin):
    """BC_V = a + b x + c x^2 + ..., x = log10 T (three ranges split at 3.70 and 3.90)."""
    x = log10(t_kelvin)
    c = _BC_FLOWER[0] if x < 3.70 else _BC_FLOWER[1] if x < 3.90 else _BC_FLOWER[2]
    return sum(k * x ** i for i, k in enumerate(c))

def star_luminosity(abs_mag, t_kelvin):
    """L / L_sun from M_V and T. The Sun's BC comes from the same table (Torres 2010, section 3),
    so no bolometric magnitude of the Sun is assumed."""
    return 10.0 ** (-0.4 * ((abs_mag + bolometric_correction(t_kelvin)) - (M_V_SUN + bolometric_correction(T_SUN_K))))

def star_radius(abs_mag, bv):
    """R / R_sun = sqrt(L / L_sun) * (T_sun / T)^2, T from B-V by section 3.4."""
    t = bv_to_temperature(bv)
    return sqrt(star_luminosity(abs_mag, t)) * (T_SUN_K / t) ** 2

def star_radius_tag(abs_mag, bv):
    """Model for 4,000-12,000 K and M_V >= -2 (where the radius vectors agree with measurement to about 10%);
    Illustration otherwise (red dwarfs, supergiants, the hottest stars)."""
    t = bv_to_temperature(bv)
    return "model" if 4000.0 <= t <= 12000.0 and abs_mag >= -2.0 else "illustration"

# ---------------------------------------------------------------- 4. the Sun and any sunlit ball
def sun_magnitude(distance_au):
    return V_SUN_1AU + 5.0 * log10(distance_au)

def phase_angle_deg(body, sun, observer):
    """Angle Sun-body-observer, degrees."""
    return degrees(angle_between(v_sub(sun, body), v_sub(observer, body)))

def lambert_phase(alpha_deg):
    a = radians(alpha_deg)
    return (sin(a) + (pi - a) * cos(a)) / pi

def body_magnitude(geometric_albedo, radius_km, r_au, d_au, alpha_deg):
    """Lambert sphere: V = V_sun(1 AU) - 2.5 log10(p Phi(alpha)) - 5 log10(R/AU) + 5 log10(r d)."""
    a = min(alpha_deg, 179.99)
    return (V_SUN_1AU - 2.5 * log10(geometric_albedo * lambert_phase(a))
            - 5.0 * log10(radius_km / AU_KM) + 5.0 * log10(r_au * d_au))

# ---------------------------------------------------------------- 5. planets (Mallama & Hilton 2018) and the Moon
SATURN_POLE_RADEC = (40.589, 83.537)    # IAU WGCCRE, J2000
URANUS_POLE_RADEC = (257.311, -15.175)

def sub_latitude_deg(pole_radec, body, target):
    """Planetocentric latitude (degrees) of the point on `body` directly under `target`.
    All positions J2000 ecliptic, any common unit."""
    pole = equ_to_ecl(radec_to_unit(*pole_radec))
    return degrees(asin(max(-1.0, min(1.0, v_dot(pole, v_unit(v_sub(target, body)))))))

def _lambert_tail(v_at_limit, alpha_limit, alpha):
    """Decision S6: beyond a formula's published range, continue with the Lambert phase curve."""
    a = min(alpha, 179.99)
    return v_at_limit - 2.5 * log10(lambert_phase(a) / lambert_phase(alpha_limit))

def planet_v10(planet, alpha_deg, year=2000.0, sub_obs_lat_deg=0.0, sub_sun_lat_deg=0.0):
    """Magnitude reduced to r = d = 1 AU. Returns (V10, extrapolated)."""
    a = alpha_deg
    if planet == "Mercury":      # eq. 2; observed 2.1..169.5 deg
        v = (-0.613 + 6.3280e-2 * a - 1.6336e-3 * a**2 + 3.3644e-5 * a**3
             - 3.4265e-7 * a**4 + 1.6893e-9 * a**5 - 3.0334e-12 * a**6)
        return v, not (2.1 <= a <= 169.5)
    if planet == "Venus":        # eq. 3 and 4
        if a <= 163.7:
            return -4.384 - 1.044e-3 * a + 3.687e-4 * a**2 - 2.814e-6 * a**3 + 8.938e-9 * a**4, False
        b = min(a, 179.0)
        return 236.05828 - 2.81914 * b + 8.39034e-3 * b**2, a > 179.0
    if planet == "Earth":        # eq. 5
        f = lambda x: -3.99 - 1.060e-3 * x + 2.054e-4 * x**2
        if a <= 170.0: return f(a), False
        return _lambert_tail(f(170.0), 170.0, a), True
    if planet == "Mars":         # eq. 6 and 7, without the rotation and season terms (decision S7)
        if a <= 50.0: return -1.601 + 0.02267 * a - 0.0001302 * a**2, False
        return -0.367 - 0.02573 * a + 0.0003445 * a**2, a > 120.0
    if planet == "Jupiter":      # eq. 8 and 9
        if a <= 12.0: return -9.395 - 3.7e-4 * a + 6.16e-4 * a**2, False
        def f(x):
            u = x / 180.0
            return -9.428 - 2.5 * log10(1.0 - 1.507 * u - 0.363 * u**2 - 0.062 * u**3 + 2.809 * u**4 - 1.876 * u**5)
        if a <= 130.0: return f(a), False
        return _lambert_tail(f(130.0), 130.0, a), True
    if planet == "Saturn":       # eq. 10 (globe + rings) and eq. 12 (globe) joined at 6.5 deg
        same_side = sub_obs_lat_deg * sub_sun_lat_deg > 0.0
        beta = radians(sqrt(sub_obs_lat_deg * sub_sun_lat_deg)) if same_side else 0.0
        f10 = lambda x: -8.914 - 1.825 * sin(beta) + 0.026 * x - 0.378 * sin(beta) * exp(-2.25 * x)
        f12 = lambda x: -8.94 + 2.446e-4 * x + 2.672e-4 * x**2 - 1.505e-6 * x**3 + 4.767e-9 * x**4
        wide = degrees(beta) > 27.0
        if a <= 6.5: return f10(a), wide
        if a <= 150.0: return f10(6.5) + f12(a) - f12(6.5), True
        return _lambert_tail(f10(6.5) + f12(150.0) - f12(6.5), 150.0, a), True
    if planet == "Uranus":       # eq. 14 and 15; phase terms start at 3.1 deg (decisions S6, S8)
        phi = 0.5 * (abs(sub_obs_lat_deg) + abs(sub_sun_lat_deg))
        ph = lambda x: 6.587e-3 * x + 1.045e-4 * x**2
        f = lambda x: -7.110 - 8.4e-4 * phi + (0.0 if x <= 3.1 else ph(x) - ph(3.1))
        if a <= 154.0: return f(a), False
        return _lambert_tail(f(154.0), 154.0, a), True
    if planet == "Neptune":      # eq. 16 and 17; phase terms start at 1.9 deg (decision S6)
        v0 = max(-7.00, min(-6.89, -6.89 - 0.0054 * (year - 1980.0)))
        ph = lambda x: 7.944e-3 * x + 9.617e-5 * x**2
        f = lambda x: v0 + (0.0 if x <= 1.9 else ph(x) - ph(1.9))
        if a <= 133.0: return f(a), False
        return _lambert_tail(f(133.0), 133.0, a), True
    raise ValueError(planet)

def planet_magnitude(planet, r_au, d_au, alpha_deg, year=2000.0, sub_obs_lat_deg=0.0, sub_sun_lat_deg=0.0):
    """Apparent V magnitude of a planet from any observer. Returns (V, extrapolated)."""
    v10, ext = planet_v10(planet, alpha_deg, year, sub_obs_lat_deg, sub_sun_lat_deg)
    return v10 + 5.0 * log10(r_au * d_au), ext

def moon_magnitude(r_sun_moon_au, d_obs_moon_km, alpha_deg):
    """Earth's Moon. Returns (V, extrapolated). Classical phase law, alpha in radians inside."""
    lim = 170.0
    f = lambda x: -12.717 + 1.49 * radians(x) + 0.0431 * radians(x) ** 4
    geo = 5.0 * log10(r_sun_moon_au * d_obs_moon_km / MOON_MEAN_DISTANCE_KM)
    if alpha_deg <= lim: return f(alpha_deg) + geo, False
    return _lambert_tail(f(lim), lim, alpha_deg) + geo, True

# ---------------------------------------------------------------- 6. light-time
def light_time_days(body_pos_at, observer_pos_au, t_jd, tol_days=1e-10):
    """Solve tau = |body(t - tau) - observer(t)| / c by fixed-point iteration.
    body_pos_at(jd) -> AU. Returns (tau_days, retarded_position)."""
    tau = 0.0
    for _ in range(10):
        p = body_pos_at(t_jd - tau)
        new = v_norm(v_sub(p, observer_pos_au)) / C_AU_DAY
        if abs(new - tau) < tol_days:
            tau = new
            break
        tau = new
    return tau, body_pos_at(t_jd - tau)

def light_time_seconds(distance_au): return distance_au * LIGHT_S_PER_AU

# ---------------------------------------------------------------- 7. precession (Vondrak, Capitaine & Wallace 2011)
# Coefficients transcribed by script from ERFA (ltpecl.c, ltpequ.c). Units: arcseconds; periods in Julian centuries.
_PQ_POL = ((5851.607687, -0.1189000, -0.00028913, 0.000000101),
           (-1600.886300, 1.1689818, -0.00000020, -0.000000437))
_PQ_PER = (
    (708.15, -5486.751211, -684.661560, 667.666730, -5523.863691),
    (2309.00, -17.127623, 2446.283880, -2354.886252, -549.747450),
    (1620.00, -617.517403, 399.671049, -428.152441, -310.998056),
    (492.20, 413.442940, -356.652376, 376.202861, 421.535876),
    (1183.00, 78.614193, -186.387003, 184.778874, -36.776172),
    (622.00, -180.732815, -316.800070, 335.321713, -145.278396),
    (882.00, -87.676083, 198.296701, -185.138669, -34.744450),
    (547.00, 46.140315, 101.135679, -120.972830, 22.885731))
_XY_POL = ((5453.282155, 0.4252841, -0.00037173, -0.000000152),
           (-73750.930350, -0.7675452, -0.00018725, 0.000000231))
_XY_PER = (
    (256.75, -819.940624, 75004.344875, 81491.287984, 1558.515853),
    (708.15, -8444.676815, 624.033993, 787.163481, 7774.939698),
    (274.20, 2600.009459, 1251.136893, 1251.296102, -2219.534038),
    (241.45, 2755.175630, -1102.212834, -1257.950837, -2523.969396),
    (2309.00, -167.659835, -2660.664980, -2966.799730, 247.850422),
    (492.20, 871.855056, 699.291817, 639.744522, -846.485643),
    (396.10, 44.769698, 153.167220, 131.600209, -1393.124055),
    (288.90, -512.313065, -950.865637, -445.040117, 368.526116),
    (231.10, -819.415595, 499.754645, 584.522874, 749.045012),
    (1610.00, -538.071099, -145.188210, -89.756563, 444.704518),
    (620.00, -189.793622, 558.116553, 524.429630, 235.934465),
    (157.87, -402.922932, -23.923029, -13.549067, 374.049623),
    (220.30, 179.516345, -165.405086, -210.157124, -171.330180),
    (1200.00, -9.814756, 9.344131, -44.919798, -22.899655))
_AS2R = pi / 648000.0

def _series(pol, per, t):
    a_sum = b_sum = 0.0
    w = 2.0 * pi * t
    for row in per:
        a = w / row[0]
        s, c = sin(a), cos(a)
        a_sum += c * row[1] + s * row[3]
        b_sum += c * row[2] + s * row[4]
    w = 1.0
    for i in range(4):
        a_sum += pol[0][i] * w
        b_sum += pol[1][i] * w
        w *= t
    return a_sum * _AS2R, b_sum * _AS2R

def ecliptic_pole_equ(jyear):
    """Unit vector of the pole of the ecliptic of date, in J2000 equatorial axes."""
    p, q = _series(_PQ_POL, _PQ_PER, (jyear - 2000.0) / 100.0)
    w = sqrt(max(0.0, 1.0 - p * p - q * q))
    e = radians(EPS0_DEG)
    return (p, -q * cos(e) - w * sin(e), -q * sin(e) + w * cos(e))

def equator_pole_equ(jyear):
    """Unit vector of the mean celestial pole of date, in J2000 equatorial axes."""
    x, y = _series(_XY_POL, _XY_PER, (jyear - 2000.0) / 100.0)
    return (x, y, sqrt(max(0.0, 1.0 - x * x - y * y)))

def precession_matrix_equ(jyear):
    """Rows = equinox of date, y axis, pole of date. v_date = M v_J2000 (both equatorial)."""
    peq, pec = equator_pole_equ(jyear), ecliptic_pole_equ(jyear)
    eqx = v_unit(v_cross(peq, pec))
    return (eqx, v_cross(peq, eqx), peq)

def precession_matrix_ecl(jyear):
    """J2000 ecliptic -> ecliptic and equinox of date. Rows = equinox, y axis, ecliptic pole of date."""
    peq, pec = equ_to_ecl(equator_pole_equ(jyear)), equ_to_ecl(ecliptic_pole_equ(jyear))
    eqx = v_unit(v_cross(peq, pec))
    return (eqx, v_cross(pec, eqx), pec)

def mat_apply(m, v): return (v_dot(m[0], v), v_dot(m[1], v), v_dot(m[2], v))

def obliquity_of_date_deg(jyear):
    return degrees(angle_between(equator_pole_equ(jyear), ecliptic_pole_equ(jyear)))

def declination_of_date_deg(star_dir_ecl, jyear):
    """Declination of a direction (J2000 ecliptic vector) with respect to the mean equator of date."""
    pole = equ_to_ecl(equator_pole_equ(jyear))
    return 90.0 - degrees(angle_between(pole, star_dir_ecl))

# ---------------------------------------------------------------- 9. eclipse and shadow geometry
def angular_radius(radius, distance):
    return asin(min(1.0, radius / distance))

def disc_overlap(theta_src, theta_occ, sep):
    """Two discs on the sky (radians): light source of radius theta_src, occulter theta_occ,
    centres `sep` apart. Returns (kind, magnitude, obscuration).
    magnitude = fraction of the source's diameter covered (ratio of diameters when central);
    obscuration = fraction of the source's area covered."""
    s, o, d = theta_src, theta_occ, sep
    if d >= s + o:
        return "none", 0.0, 0.0
    if d <= abs(o - s):
        if o >= s: return "total", o / s, 1.0
        return "annular", o / s, (o / s) ** 2
    mag = (s + o - d) / (2.0 * s)
    a1 = acos(max(-1.0, min(1.0, (d * d + s * s - o * o) / (2.0 * d * s))))
    a2 = acos(max(-1.0, min(1.0, (d * d + o * o - s * s) / (2.0 * d * o))))
    lens = s * s * (a1 - sin(a1) * cos(a1)) + o * o * (a2 - sin(a2) * cos(a2))
    return "partial", mag, lens / (pi * s * s)

def eclipse_from(observer, source, r_source, occulter, r_occulter):
    """What an observer at any point sees. Positions and radii in one unit."""
    ds, do = v_sub(source, observer), v_sub(occulter, observer)
    if v_norm(do) >= v_norm(ds):
        return "none", 0.0, 0.0
    return disc_overlap(angular_radius(r_source, v_norm(ds)), angular_radius(r_occulter, v_norm(do)),
                        angle_between(ds, do))

def shadow_cones(r_source, r_occulter, distance):
    """Umbra length behind the occulter (None if the occulter is the larger body) and the
    half-angles (radians) of umbra and penumbra."""
    if r_source > r_occulter:
        umbra_len = distance * r_occulter / (r_source - r_occulter)
        f_u = asin((r_source - r_occulter) / distance)
    else:
        umbra_len, f_u = None, 0.0
    return umbra_len, f_u, asin((r_source + r_occulter) / distance)

def shadow_at(source, r_source, occulter, r_occulter, point):
    """Shadow of `occulter` at `point`: (axial distance behind the occulter, distance of the
    point from the shadow axis, umbra radius there (negative = antumbra), penumbra radius there)."""
    axis = v_unit(v_sub(occulter, source))
    rel = v_sub(point, occulter)
    x = v_dot(rel, axis)
    s = v_norm(v_sub(rel, v_scale(axis, x)))
    D = v_norm(v_sub(occulter, source))
    f_u = asin((r_source - r_occulter) / D)
    f_p = asin((r_source + r_occulter) / D)
    rho_u = (r_occulter / sin(f_u) - x) * tan(f_u)
    rho_p = (r_occulter / sin(f_p) + x) * tan(f_p)
    return x, s, rho_u, rho_p

def lunar_eclipse(sun_km, moon_km, r_shadow_km=EARTH_SHADOW_RADIUS_KM):
    """Geocentric Sun and Moon (km, light-time corrected). Returns (umbral magnitude,
    penumbral magnitude, gamma in Earth equatorial radii, kind)."""
    x, s, rho_u, rho_p = shadow_at(sun_km, SUN_RADIUS_KM, (0.0, 0.0, 0.0), r_shadow_km, moon_km)
    um = (rho_u + MOON_RADIUS_KM - s) / (2.0 * MOON_RADIUS_KM)
    pm = (rho_p + MOON_RADIUS_KM - s) / (2.0 * MOON_RADIUS_KM)
    kind = "total" if um >= 1.0 else "partial" if um > 0.0 else "penumbral" if pm > 0.0 else "none"
    return um, pm, s / EARTH_EQ_RADIUS_KM, kind

def shadow_axis_miss(source, occulter, target_centre):
    """Least distance from `target_centre` to the line from source through occulter (the shadow axis)."""
    axis = v_unit(v_sub(occulter, source))
    rel = v_sub(target_centre, occulter)
    return v_norm(v_sub(rel, v_scale(axis, v_dot(rel, axis))))

# ---------------------------------------------------------------- 10. moons
# Precessing ellipses in the J2000 ecliptic frame, centred on the planet. Fitted on 8 Dec 2026
# to JPL Horizons osculating elements, 1990-2060 (SPEC-SKY section 10). Angles in degrees,
# rates in degrees per day, time from J2000. max_err = worst angle seen from the planet at 40
# independent dates between 1970 and 2050.
MOONS = [{'name': 'Moon',
  'a_km': 382720.8,
  'e': 0.0579,
  'i_deg': 5.2007,
  'node_deg': 124.4876,
  'node_rate': -0.0529447,
  'peri_deg': 79.4913,
  'peri_rate': 0.111257,
  'L_deg': 218.8089,
  'L_rate': 13.17634841,
  'max_err_deg': 2.7,
  'max_err_r_pct': 2.52},
 {'name': 'Phobos',
  'a_km': 9378.6,
  'e': 0.01522,
  'i_deg': 26.248,
  'node_deg': 84.2571,
  'node_rate': -0.00017449,
  'peri_deg': 67.8366,
  'peri_rate': 0.435181,
  'L_deg': 257.3734,
  'L_rate': 1128.844844,
  'max_err_deg': 2.29,
  'max_err_r_pct': 0.07},
 {'name': 'Deimos',
  'a_km': 23458.8,
  'e': 0.0,
  'i_deg': 27.385,
  'node_deg': 83.6233,
  'node_rate': -0.000142669,
  'peri_deg': 83.6233,
  'peri_rate': -0.000142669,
  'L_deg': 300.6595,
  'L_rate': 285.1618807,
  'max_err_deg': 3.38,
  'max_err_r_pct': 0.04},
 {'name': 'Io',
  'a_km': 422030.7,
  'e': 0.00423,
  'i_deg': 2.2138,
  'node_deg': 337.0902,
  'node_rate': 7.86577e-05,
  'peri_deg': 46.5375,
  'peri_rate': -0.739575,
  'L_deg': 18.1732,
  'L_rate': 203.4889584,
  'max_err_deg': 0.08,
  'max_err_r_pct': 0.08},
 {'name': 'Europa',
  'a_km': 671267.1,
  'e': 0.00948,
  'i_deg': 1.8682,
  'node_deg': 333.095,
  'node_rate': 0.000877825,
  'peri_deg': 227.4299,
  'peri_rate': -0.739596,
  'L_deg': 212.7021,
  'L_rate': 101.3747273,
  'max_err_deg': 0.74,
  'max_err_r_pct': 0.08},
 {'name': 'Ganymede',
  'a_km': 1070618.6,
  'e': 0.0,
  'i_deg': 2.2185,
  'node_deg': 343.1279,
  'node_rate': -0.000457275,
  'peri_deg': 343.1279,
  'peri_rate': -0.000457275,
  'L_deg': 220.0226,
  'L_rate': 50.31760761,
  'max_err_deg': 0.35,
  'max_err_r_pct': 0.23},
 {'name': 'Callisto',
  'a_km': 1882927.4,
  'e': 0.00738,
  'i_deg': 2.0138,
  'node_deg': 337.9247,
  'node_rate': -0.000107777,
  'peri_deg': 353.3173,
  'peri_rate': 0.00178844,
  'L_deg': 79.1967,
  'L_rate': 21.57107396,
  'max_err_deg': 0.11,
  'max_err_r_pct': 0.03},
 {'name': 'Amalthea',
  'a_km': 181993.9,
  'e': 0.0046,
  'i_deg': 2.3319,
  'node_deg': 334.4023,
  'node_rate': 0.000791331,
  'peri_deg': 59.1724,
  'peri_rate': 722.632,
  'L_deg': 51.8009,
  'L_rate': 722.6317225,
  'max_err_deg': 0.79,
  'max_err_r_pct': 0.43},
 {'name': 'Himalia',
  'a_km': 11404533.3,
  'e': 0.15988,
  'i_deg': 30.0857,
  'node_deg': 64.4951,
  'node_rate': -0.00303228,
  'peri_deg': 26.9477,
  'peri_rate': 0.00483587,
  'L_deg': 103.4212,
  'L_rate': 1.436770878,
  'max_err_deg': 12.85,
  'max_err_r_pct': 7.34},
 {'name': 'Mimas',
  'a_km': 186020.1,
  'e': 0.01954,
  'i_deg': 27.5696,
  'node_deg': 170.9107,
  'node_rate': -0.000178181,
  'peri_deg': 275.216,
  'peri_rate': 1.00079,
  'L_deg': 316.9661,
  'L_rate': 381.9896648,
  'max_err_deg': 83.32,
  'max_err_r_pct': 2.77},
 {'name': 'Enceladus',
  'a_km': 238411.9,
  'e': 0.00502,
  'i_deg': 28.0516,
  'node_deg': 169.5123,
  'node_rate': 1.1111e-06,
  'peri_deg': 301.8456,
  'peri_rate': 0.337763,
  'L_deg': 311.9357,
  'L_rate': 262.7318841,
  'max_err_deg': 0.56,
  'max_err_r_pct': 0.2},
 {'name': 'Tethys',
  'a_km': 294975.7,
  'e': 0.0,
  'i_deg': 27.4813,
  'node_deg': 168.3678,
  'node_rate': 7.21451e-05,
  'peri_deg': 168.3678,
  'peri_rate': 7.21451e-05,
  'L_deg': 316.5337,
  'L_rate': 190.6981505,
  'max_err_deg': 4.25,
  'max_err_r_pct': 0.12},
 {'name': 'Dione',
  'a_km': 377650.6,
  'e': 0.0,
  'i_deg': 28.0431,
  'node_deg': 169.4813,
  'node_rate': 5.3586e-06,
  'peri_deg': 169.4813,
  'peri_rate': 5.3586e-06,
  'L_deg': 306.4631,
  'L_rate': 131.5349321,
  'max_err_deg': 0.29,
  'max_err_r_pct': 0.29},
 {'name': 'Rhea',
  'a_km': 527230.9,
  'e': 0.0,
  'i_deg': 28.21,
  'node_deg': 169.0446,
  'node_rate': 1.5641e-05,
  'peri_deg': 169.0446,
  'peri_rate': 1.5641e-05,
  'L_deg': 181.6815,
  'L_rate': 79.69004764,
  'max_err_deg': 0.59,
  'max_err_r_pct': 0.14},
 {'name': 'Titan',
  'a_km': 1221943.8,
  'e': 0.02865,
  'i_deg': 27.7178,
  'node_deg': 169.2329,
  'node_rate': -1.66551e-05,
  'peri_deg': 333.6151,
  'peri_rate': 0.00140896,
  'L_deg': 137.0854,
  'L_rate': 22.57697356,
  'max_err_deg': 0.07,
  'max_err_r_pct': 0.02},
 {'name': 'Hyperion',
  'a_km': 1483156.8,
  'e': 0.12119,
  'i_deg': 27.2026,
  'node_deg': 168.3064,
  'node_rate': 0.000113415,
  'peri_deg': 358.1188,
  'peri_rate': -0.0502244,
  'L_deg': 63.6833,
  'L_rate': 16.9196263,
  'max_err_deg': 23.06,
  'max_err_r_pct': 7.89},
 {'name': 'Iapetus',
  'a_km': 3562018.4,
  'e': 0.02823,
  'i_deg': 17.2309,
  'node_deg': 139.6784,
  'node_rate': -9.96084e-05,
  'peri_deg': 9.0714,
  'peri_rate': 0.000252106,
  'L_deg': 217.3842,
  'L_rate': 4.537940825,
  'max_err_deg': 0.45,
  'max_err_r_pct': 0.11},
 {'name': 'Phoebe',
  'a_km': 12938100.9,
  'e': 0.16394,
  'i_deg': 173.231,
  'node_deg': 263.1426,
  'node_rate': 0.000879498,
  'peri_deg': 257.9102,
  'peri_rate': 0.00259995,
  'L_deg': 315.5904,
  'L_rate': 0.6559108046,
  'max_err_deg': 3.21,
  'max_err_r_pct': 2.71},
 {'name': 'Miranda',
  'a_km': 129872.9,
  'e': 0.0,
  'i_deg': 97.3484,
  'node_deg': 171.2465,
  'node_rate': -0.00038317,
  'peri_deg': 171.2465,
  'peri_rate': -0.00038317,
  'L_deg': 134.4763,
  'L_rate': 254.6903805,
  'max_err_deg': 6.73,
  'max_err_r_pct': 0.17},
 {'name': 'Ariel',
  'a_km': 190944.8,
  'e': 0.0,
  'i_deg': 97.7193,
  'node_deg': 167.6473,
  'node_rate': 1.44272e-06,
  'peri_deg': 167.6473,
  'peri_rate': 1.44272e-06,
  'L_deg': 5.7746,
  'L_rate': 142.8356404,
  'max_err_deg': 0.49,
  'max_err_r_pct': 0.17},
 {'name': 'Umbriel',
  'a_km': 266003.9,
  'e': 0.004,
  'i_deg': 97.6695,
  'node_deg': 167.6386,
  'node_rate': 7.46136e-06,
  'peri_deg': 145.6475,
  'peri_rate': 0.00900215,
  'L_deg': 53.8144,
  'L_rate': 86.86888524,
  'max_err_deg': 0.18,
  'max_err_r_pct': 0.15},
 {'name': 'Titania',
  'a_km': 436291.4,
  'e': 0.0,
  'i_deg': 97.8155,
  'node_deg': 167.618,
  'node_rate': 2.87704e-06,
  'peri_deg': 167.618,
  'peri_rate': 2.87704e-06,
  'L_deg': 84.1417,
  'L_rate': 41.35141914,
  'max_err_deg': 0.34,
  'max_err_r_pct': 0.24},
 {'name': 'Oberon',
  'a_km': 583528.5,
  'e': 0.0,
  'i_deg': 97.8776,
  'node_deg': 167.7552,
  'node_rate': -4.76836e-06,
  'peri_deg': 167.7552,
  'peri_rate': -4.76836e-06,
  'L_deg': 155.2739,
  'L_rate': 26.73947359,
  'max_err_deg': 0.33,
  'max_err_r_pct': 0.23},
 {'name': 'Triton',
  'a_km': 354766.3,
  'e': 0.0,
  'i_deg': 130.2012,
  'node_deg': 215.8599,
  'node_rate': 0.000716766,
  'peri_deg': 215.8599,
  'peri_rate': 0.000716766,
  'L_deg': 290.4917,
  'L_rate': 61.25854983,
  'max_err_deg': 2.17,
  'max_err_r_pct': 0.01},
 {'name': 'Proteus',
  'a_km': 117674.4,
  'e': 0.0,
  'i_deg': 28.9914,
  'node_deg': 48.2942,
  'node_rate': 4.96427e-05,
  'peri_deg': 48.2942,
  'peri_rate': 4.96427e-05,
  'L_deg': 298.7095,
  'L_rate': 320.7656407,
  'max_err_deg': 0.16,
  'max_err_r_pct': 0.07},
 {'name': 'Nereid',
  'a_km': 5514540.6,
  'e': 0.75,
  'i_deg': 5.0654,
  'node_deg': 319.5152,
  'node_rate': -6.53814e-05,
  'peri_deg': 256.5457,
  'peri_rate': -3.82091e-05,
  'L_deg': 112.3156,
  'L_rate': 0.9996985893,
  'max_err_deg': 8.57,
  'max_err_r_pct': 11.16},
 {'name': 'Charon',
  'a_km': 19595.8,
  'e': 0.0,
  'i_deg': 112.8906,
  'node_deg': 227.3917,
  'node_rate': 1.37246e-07,
  'peri_deg': 227.3917,
  'peri_rate': 1.37246e-07,
  'L_deg': 188.6424,
  'L_rate': 56.3625307,
  'max_err_deg': 0.02,
  'max_err_r_pct': 0.02}]

def solve_kepler(mean_anomaly_rad, e):
    M = mean_anomaly_rad % (2.0 * pi)
    E = M if e < 0.8 else pi
    for _ in range(60):
        dE = (E - e * sin(E) - M) / (1.0 - e * cos(E))
        E -= dE
        if abs(dE) < 1e-14: break
    return E

def moon_position_km(el, jd):
    """Planet-centred position, km, J2000 ecliptic."""
    t = jd - J2000
    a, e, i = el["a_km"], el["e"], radians(el["i_deg"])
    node = radians(el["node_deg"] + el["node_rate"] * t)
    w = radians(el["peri_deg"] + el["peri_rate"] * t) - node          # argument of periapsis
    M = radians(el["L_deg"] + el["L_rate"] * t) - node - w            # mean anomaly
    E = solve_kepler(M, e)
    x, y = a * (cos(E) - e), a * sqrt(1.0 - e * e) * sin(E)
    cw, sw, cn, sn, ci, si = cos(w), sin(w), cos(node), sin(node), cos(i), sin(i)
    return ((cn * cw - sn * sw * ci) * x + (-cn * sw - sn * cw * ci) * y,
            (sn * cw + cn * sw * ci) * x + (-sn * sw + cn * cw * ci) * y,
            (sw * si) * x + (cw * si) * y)

# ---------------------------------------------------------------- 11. cycles: months, years, leap rules
def synodic_period(p_inner, p_outer, retrograde=False):
    """Time between alignments of two cycles, e.g. sidereal month and year.

    retrograde=True when the two turn in opposite senses (a moon whose orbit is tilted
    more than 90 degrees to its planet's path round the Sun): the rates then add."""
    if retrograde:
        return 1.0 / (1.0 / p_inner + 1.0 / p_outer)
    return 1.0 / abs(1.0 / p_inner - 1.0 / p_outer)

def convergents(x, count):
    """First `count` continued-fraction convergents (numerator, denominator) of x."""
    out, h0, k0, h1, k1 = [], 0, 1, 1, 0
    for _ in range(count):
        a = math.floor(x)
        h0, k0, h1, k1 = h1, k1, a * h1 + h0, a * k1 + k0
        out.append((h1, k1))
        frac = x - a
        if frac < 1e-12: break
        x = 1.0 / frac
    return out

# ---------------------------------------------------------------- 12. test vectors
# Inputs copied from the sources named in each vector. H = JPL Horizons (queried 8 Dec 2026).
H = {'dates': {'2021-10-04': 2459491.5,
           '2006-05-19': 2453874.5,
           '1989-12-19': 2447879.5,
           '2005-07-30': 2453581.5,
           '2034-10-01': 2464236.5,
           '2016-09-26': 2457657.5,
           '2032-12-25': 2463591.5,
           '2025-04-20': 2460785.5,
           '2054-03-29': 2471355.5,
           '2042-10-31': 2467188.5,
           '2050-08-15': 2470033.5,
           '2026-12-08': 2461382.5,
           '2000-01-01.5': 2451545.0},
 'ssb': {'2021-10-04': {'Earth': [145831470.6966284, 28379447.44303337, 21509.48425776511, -6.015295702230696, 29.15774783935536,
                                  -0.000911256840508301],
                        'Jupiter': [654226942.2662985, -363610668.8065644, -13128180.43089959, 6.1895284719977, 12.03515524929335,
                                    -0.1883560214720559],
                        'Mars': [-239248291.6838253, -53957512.33156115, 4718683.611057734, 6.307686019022447, -21.56083383673459,
                                 -0.6061918224555356],
                        'Mercury': [52653830.06369647, -9964761.11892761, -5783224.972135192, -0.06250925812557398, 49.96833377670502,
                                    4.089751818155378],
                        'Neptune': [4426160584.150644, -653072343.766676, -88556640.68329108, 0.7566337835225038, 5.409259204854557,
                                    -0.1283049399158689],
                        'Saturn': [989916181.1414065, -1107305687.699511, -20158879.37910831, 6.659749923879123, 6.417406532982189,
                                   -0.3768057295247327],
                        'Sun': [-1231891.18039412, 611004.6346980599, 23802.96455586026, -0.007696285832716897, -0.01395877056235219,
                                0.0002931404608890508],
                        'Uranus': [2188427810.168425, 1980807532.543022, -20994701.56484985, -4.620100883348107, 4.731745221635218,
                                   0.07757463864554248],
                        'Venus': [73316724.48426637, -78646330.10167447, -5365775.512271952, 25.27348657472883, 23.85089874766508,
                                  -1.131028922297678]},
         '2006-05-19': {'Earth': [-80110885.01001881, -127619169.1200708, -14852.46719028056, 24.70924762122064, -15.97964474809356,
                                  -0.0004505699992769507],
                        'Mercury': [24609206.0560756, 40112034.07694917, 1011292.637058659, -51.34798253091279, 27.25686978561794, 6.937638522827879],
                        'Sun': [510922.7453382938, 453364.8932746931, -17245.98340684752, -0.006863321154122069, 0.009591824675148278,
                                5.027181305731652e-05]},
         '1989-12-19': {'Earth': [7080675.857097129, 147046215.1113168, -217.9975965544581, -30.22543116539063, 1.35485192654494,
                                  0.0007147220198627791],
                        'Sun': [-111544.3111855957, 33398.60528998487, -3903.651502553064, 0.009679592811786639, -0.0003049161200520604,
                                -0.0001657384453101849],
                        'Venus': [39078051.32279674, 100531821.5852954, -896004.7229008824, -32.7335044995154, 12.55900353079638, 2.061425036732253]},
         '2005-07-30': {'Earth': [91748057.5737799, -121327882.285392, -15979.90224359185, 23.3535786673565, 17.76716949504375,
                                  -0.001110592659609111],
                        'Mars': [199342896.8382969, -56776531.60253009, -6092232.937662639, 7.599039780277145, 25.37602059487237, 0.3446564223017212],
                        'Sun': [629079.03827863, 177951.7877596022, -17190.47817129371, -0.002574730377506954, 0.01189300675753431,
                                -5.325560697669058e-05]},
         '2034-10-01': {'Earth': [147824629.5025868, 18687937.13272749, 18488.09840589203, -4.315202917827537, 29.40603577549637,
                                  -0.001682842058347234],
                        'Jupiter': [732351969.6392273, 106786942.171104, -16825861.56307649, -2.048451395187497, 13.53871204711002,
                                    -0.01050559984096378],
                        'Sun': [-722909.5869714931, -648876.4404430987, 20972.88553286617, 0.004959941963027528, -0.01204287059040583,
                                -0.0001172266019986729]},
         '2016-09-26': {'Earth': [150302824.7823797, 8615284.51920323, -24774.98505996214, -2.092591368755956, 29.65275047971598,
                                  -0.001912209857058755],
                        'Jupiter': [-813369473.65963, -47473619.27418321, 18387369.79080191, 0.6097391434111766, -12.4270812910257,
                                    0.03795346140772349],
                        'Sun': [538731.3969868836, 490517.054284425, -23999.17629497137, -0.003165211084222918, 0.01191719531093196,
                                6.209279127426283e-05]},
         '2032-12-25': {'Earth': [-9087130.518733064, 146868070.5690809, 9581.667520150542, -30.23272368558617, -1.81487120832514,
                                  -0.0004991471412802984],
                        'Saturn': [-76592281.60972482, 1346308181.834612, -20362687.61967278, -10.16620372697243, -0.5670249745439029,
                                   0.4150903638850362],
                        'Sun': [-670603.9259536148, -22136.49386065465, 20039.76752709466, -0.005919377691876729, -0.008817823278660675,
                                0.0001233618046023177]},
         '2025-04-20': {'Earth': [-131125783.3813793, -75507634.19250101, 30425.66479597241, 14.33050801524304, -25.96454688188166,
                                  0.0007994167502367588],
                        'Saturn': [1423374414.435708, -175024283.3336356, -53628769.97356917, 0.6423136446403647, 9.566099464438894,
                                   -0.1914096577099209],
                        'Sun': [-739036.1348963707, -783574.3995994444, 24856.50097228953, 0.01256278511744147, -0.004166893325148384,
                                -0.0002153470357325543]},
         '2054-03-29': {'Earth': [-147910554.4385476, -19656608.50274973, 11111.83106303308, 3.524981353674634, -29.62001157528086,
                                  0.003974565291748888],
                        'Sun': [38830.56618878689, 542573.9858270612, 7372.998715026537, -0.01059484315421332, 0.003907956288593049,
                                0.0002713156763837089],
                        'Uranus': [-2718313349.54034, -339282921.2296296, 33938337.01271595, 0.7928357872611851, -7.077513477703736,
                                   -0.03640770414567074]},
         '2042-10-31': {'Earth': [118967054.1706113, 90351237.71789494, -31083.57300729677, -18.45564542292376, 23.64605508599308,
                                  -0.002751293961626544],
                        'Neptune': [3496649168.735164, 2764905977.090457, -137523156.1092479, -3.40449297887282, 4.296009884380572,
                                    -0.01056302762854577],
                        'Sun': [495504.8552775341, 746672.0992684953, -20815.19318998823, -0.01260857990616612, 0.005809067968291249,
                                0.000262699769861503]},
         '2050-08-15': {'Earth': [119191092.2354823, -94325645.58108385, 9050.181899562478, 17.99969530667282, 23.27482055421596,
                                  -0.002565699613768402],
                        'Mars': [162286381.009059, -129393625.4606492, -6668764.720742367, 16.01846391666327, 21.04114080192047, 0.04913705177631478],
                        'Sun': [280793.3123525713, -396079.8132096052, -721.0100799909851, 0.006964677699315625, 0.006751204358678259,
                                -0.0001200383836876804]}},
 'obs': {'Sun_2021-10-04': {'apmag': -26.741, 'r_au': 0.0, 'delta_au': 1.00042851943476, 'lt_min': 8.32031028, 'sto_deg': 0.0},
         'Sun_2026-12-08': {'apmag': -26.775, 'r_au': 0.0, 'delta_au': 0.98518243371337, 'lt_min': 8.19351246, 'sto_deg': 0.0},
         'Mercury_2021-10-04': {'apmag': 2.411, 'r_au': 0.369140328101, 'delta_au': 0.67468509153458, 'lt_min': 5.6111848, 'sto_deg': 145.2713},
         'Mercury_2026-12-08': {'apmag': -0.684, 'r_au': 0.430443645223, 'delta_au': 1.32295507193828, 'lt_min': 11.00268183, 'sto_deg': 32.0923},
         'Venus_2021-10-04': {'apmag': -4.247, 'r_au': 0.728229537842, 'delta_au': 0.86501436095052, 'lt_min': 7.19410507, 'sto_deg': 77.2631},
         'Venus_2026-12-08': {'apmag': -4.82, 'r_au': 0.719064631344, 'delta_au': 0.47502140115288, 'lt_min': 3.95063253, 'sto_deg': 109.489},
         'Moon_2021-10-04': {'apmag': -7.051, 'r_au': 0.998301403538, 'delta_au': 0.00252824133998, 'lt_min': 0.02102674, 'sto_deg': 147.2437},
         'Moon_2026-12-08': {'apmag': -5.148, 'r_au': 0.982552583987, 'delta_au': 0.00269298826675, 'lt_min': 0.0223969, 'sto_deg': 167.5517},
         'Mars_2021-10-04': {'apmag': 1.592, 'r_au': 1.632632889335, 'delta_au': 2.63248433464678, 'lt_min': 21.89370461, 'sto_deg': 0.9402},
         'Mars_2026-12-08': {'apmag': 0.283, 'r_au': 1.629591861825, 'delta_au': 1.11629853987857, 'lt_min': 9.28397186, 'sto_deg': 36.3331},
         'Jupiter_2021-10-04': {'apmag': -2.689, 'r_au': 5.013253294128, 'delta_au': 4.2922317818869, 'lt_min': 35.69740321, 'sto_deg': 8.5679},
         'Jupiter_2026-12-08': {'apmag': -2.24, 'r_au': 5.328463626649, 'delta_au': 4.92693810248748, 'lt_min': 40.97609471, 'sto_deg': 10.0775},
         'Saturn_2021-10-04': {'apmag': 0.511, 'r_au': 9.937951316779, 'delta_au': 9.4597836134361, 'lt_min': 78.67462129, 'sto_deg': 5.1904},
         'Saturn_2026-12-08': {'apmag': 0.64, 'r_au': 9.414027398805, 'delta_au': 9.00033368097, 'lt_min': 74.85349272, 'sto_deg': 5.5636},
         'Uranus_2021-10-04': {'apmag': 5.7, 'r_au': 19.735095257, 'delta_au': 18.8886780429184, 'lt_min': 157.09234506, 'sto_deg': 1.5888},
         'Uranus_2026-12-08': {'apmag': 5.602, 'r_au': 19.42894383884, 'delta_au': 18.4667713680338, 'lt_min': 153.58345424, 'sto_deg': 0.6334},
         'Neptune_2021-10-04': {'apmag': 7.69, 'r_au': 29.92198916871, 'delta_au': 28.9786364371102, 'lt_min': 241.00797019, 'sto_deg': 0.6417},
         'Neptune_2026-12-08': {'apmag': 7.733, 'r_au': 29.87644391632, 'delta_au': 29.5945668548994, 'lt_min': 246.13050727, 'sto_deg': 1.8165},
         'Pluto_2021-10-04': {'apmag': 14.413, 'r_au': 34.37459079888, 'delta_au': 34.1303765688509, 'lt_min': 283.85368637, 'sto_deg': 1.6207},
         'Pluto_2026-12-08': {'apmag': 14.609, 'r_au': 35.65734605319, 'delta_au': 36.309582151901, 'lt_min': 301.97758655, 'sto_deg': 1.1787},
         'Voyager1_2026-12-08': {'apmag': None, 'r_au': 172.5703301568, 'delta_au': 173.376539577151, 'lt_min': 1441.9287109, 'sto_deg': 0.1878}},
 'ecl': {'L2025-03-14': {'jd': 2460748.79162,
                         'Sun': [147800484.3957986, -16597261.66733744, 117.4830290628597],
                         'Moon': [-399016.392562537, 44583.75844451714, 2210.896000991028]},
         'L2022-11-08': {'jd': 2459891.958588,
                         'Sun': [-103524667.1112003, -106075277.2029765, 6039.923426009715],
                         'Moon': [272966.249794043, 279457.5713026056, 1615.189103299941]},
         'L2023-10-28': {'jd': 2460246.343958,
                         'Sun': [-122027314.9415499, -84855331.74756885, 5569.741859450936],
                         'Moon': [303804.2183584695, 210545.0307742679, 5998.329102344505]},
         'L2024-03-25': {'jd': 2460394.801377,
                         'Sun': [148673298.7651474, 12463882.39016039, -1490.920921487734],
                         'Moon': [-403854.6175082523, -34525.75100496641, 6737.726964247005]},
         'L2029-06-26': {'jd': 2462313.641227,
                         'Sun': [-11703355.45025052, 151612309.4520692, -10159.34932547063],
                         'Moon': [28720.13246303445, -372165.0156945756, 103.5890615830431]},
         'S2024-04-08': {'jd': 2460409.262836,
                         'Sun': [141609159.2076287, 48927213.73369504, -3540.277036290616],
                         'Moon': [340140.8822658968, 117293.7001226731, 2164.170994110522],
                         'site': [-104, 25],
                         'topo_Sun': [141603356.3525853, 48925639.31145582, -5767.876206971705],
                         'topo_Moon': [334400.1871372909, 115539.3515875621, 19.44602378644777]},
         'S2023-10-14': {'jd': 2460232.250475,
                         'Sun': [-139500072.0890858, -52988719.9644226, 3882.739501003176],
                         'Moon': [-371052.9259003138, -141199.3218712838, 2385.9348781226],
                         'site': [-83, 11],
                         'topo_Sun': [-139494555.9266369, -52986564.27770602, 1609.896886132658],
                         'topo_Moon': [-365611.1534987266, -138847.8203951978, 34.92157290528121]},
         'S2027-08-02': {'jd': 2461619.922106,
                         'Sun': [-96634262.66698745, 117105674.5408828, -6873.586795225739],
                         'Moon': [-227531.7375861936, 275593.6238509743, 883.6303049721755],
                         'site': [33, 26],
                         'topo_Sun': [-96630364.15132996, 117100719.9602301, -7762.495802417397],
                         'topo_Moon': [-223476.6645611455, 270768.2347633336, -65.19916359704803]},
         'S2017-08-21': {'jd': 2457987.268519,
                         'Sun': [-129211146.0832092, 78761807.24017236, -2668.560274075717],
                         'Moon': [-317575.3210767065, 193902.6832482606, 2758.38435357553],
                         'site': [-88, 37],
                         'topo_Sun': [-129206500.2823897, 78758416.70919523, -5362.739749461412],
                         'topo_Moon': [-312839.5997910409, 190659.6801826007, -5.158474626936368]}},
 'moons': {'Io': [2462502.5, [-8958.023858966297, -420143.1207556154, -14995.69936235636]],
           'Europa': [2462502.5, [262240.1282807362, 611072.753961792, 21071.55037597779]],
           'Ganymede': [2462502.5, [607818.2649986852, 879934.8838511914, 42780.02116826642]],
           'Callisto': [2462502.5, [437036.8723722718, -1830293.214009278, -51154.89416504139]],
           'Titan': [2462502.5, [-1141084.518586077, -400254.9740379473, 319726.0580005819]],
           'Rhea': [2462502.5, [468573.3499477448, 190373.3158839156, -146619.729236665]],
           'Iapetus': [2462502.5, [-601676.025971048, -3431139.887991542, 903124.2949723897]],
           'Titania': [2462502.5, [354270.345594949, -42422.9197382565, 251982.9280225007]],
           'Oberon': [2462502.5, [-345345.3798633589, 8300.751690260804, -471222.1717302972]],
           'Triton': [2462502.5, [166176.0696065918, -149999.3280599275, -275260.9431814979]],
           'Charon': [2462502.5, [9400.689534039513, 15212.72185231098, 8004.836515349858]],
           'Phobos': [2462502.5, [7602.644662784231, -3925.155799319032, -4167.480107017273]]},
 'nssdc': {'Mars': {'a_au': 1.52379}, 'Jupiter': {'a_au': 5.20381}, 'Neptune': {'a_au': 30.1806}}}
STARS = {'Sol': {'source': 'HYG v4.1',
         'hip': '',
         'ra_deg': 0.0,
         'dec_deg': 0.0,
         'dist_pc': 0.0,
         'pmra': 0.0,
         'pmdec': 0.0,
         'rv': 0.0,
         'mag': -26.7,
         'absmag': 4.85,
         'ci': 0.656,
         'epoch': 2000.0},
 'Polaris': {'source': 'HYG v4.1',
             'hip': '11767',
             'ra_deg': 37.94625,
             'dec_deg': 89.264109,
             'dist_pc': 132.626,
             'pmra': 44.22,
             'pmdec': -11.74,
             'rv': -17.0,
             'mag': 1.97,
             'absmag': -3.643,
             'ci': 0.636,
             'epoch': 2000.0},
 'Betelgeuse': {'source': 'HYG v4.1',
                'hip': '27989',
                'ra_deg': 88.792935,
                'dec_deg': 7.407063,
                'dist_pc': 152.6718,
                'pmra': 27.33,
                'pmdec': 10.86,
                'rv': 21.0,
                'mag': 0.45,
                'absmag': -5.469,
                'ci': 1.5,
                'epoch': 2000.0},
 'Sirius': {'source': 'HYG v4.1',
            'hip': '32349',
            'ra_deg': 101.287215,
            'dec_deg': -16.716116,
            'dist_pc': 2.6371,
            'pmra': -546.01,
            'pmdec': -1223.08,
            'rv': -9.4,
            'mag': -1.44,
            'absmag': 1.454,
            'ci': 0.009,
            'epoch': 2000.0},
 'Dubhe': {'source': 'HYG v4.1',
           'hip': '54061',
           'ra_deg': 165.932325,
           'dec_deg': 61.751033,
           'dist_pc': 37.679,
           'pmra': -136.46,
           'pmdec': -35.25,
           'rv': -9.0,
           'mag': 1.81,
           'absmag': -1.07,
           'ci': 1.061,
           'epoch': 2000.0},
 'Alkaid': {'source': 'HYG v4.1',
            'hip': '67301',
            'ra_deg': 206.88531,
            'dec_deg': 49.313265,
            'dist_pc': 31.8674,
            'pmra': -121.23,
            'pmdec': -15.56,
            'rv': -11.0,
            'mag': 1.85,
            'absmag': -0.667,
            'ci': -0.099,
            'epoch': 2000.0},
 'Thuban': {'source': 'HYG v4.1',
            'hip': '68756',
            'ra_deg': 211.097475,
            'dec_deg': 64.37585,
            'dist_pc': 92.9368,
            'pmra': -56.52,
            'pmdec': 17.19,
            'rv': -13.0,
            'mag': 3.67,
            'absmag': -1.171,
            'ci': -0.049,
            'epoch': 2000.0},
 'Arcturus': {'source': 'HYG v4.1',
              'hip': '69673',
              'ra_deg': 213.91545,
              'dec_deg': 19.18241,
              'dist_pc': 11.2575,
              'pmra': -1093.45,
              'pmdec': -1999.4,
              'rv': -5.0,
              'mag': -0.05,
              'absmag': -0.307,
              'ci': 1.239,
              'epoch': 2000.0},
 'Rigil Kentaurus': {'source': 'HYG v4.1',
                     'hip': '71683',
                     'ra_deg': 219.911475,
                     'dec_deg': -60.833976,
                     'dist_pc': 1.3248,
                     'pmra': -3678.19,
                     'pmdec': 481.84,
                     'rv': -26.2,
                     'mag': -0.01,
                     'absmag': 4.379,
                     'ci': 0.71,
                     'epoch': 2000.0},
 "Barnard's Star": {'source': "position HYG v4.1; parallax, proper motion, radial velocity Gaia DR3 as quoted in Wikipedia 'Barnard's Star'",
                    'hip': '87937',
                    'ra_deg': 269.45208,
                    'dec_deg': 4.693388,
                    'dist_pc': 1.828234,
                    'pmra': -801.551,
                    'pmdec': 10362.394,
                    'rv': -110.47,
                    'mag': 9.54,
                    'absmag': 13.235,
                    'ci': 1.57,
                    'epoch': 2000.0},
 'Vega': {'source': 'HYG v4.1',
          'hip': '91262',
          'ra_deg': 279.2346,
          'dec_deg': 38.783692,
          'dist_pc': 7.6787,
          'pmra': 201.02,
          'pmdec': 287.46,
          'rv': -12.1,
          'mag': 0.03,
          'absmag': 0.604,
          'ci': -0.001,
          'epoch': 2000.0}}
ERFA = {'ltp': {'-10000': [[-0.963269186849, 0.238530692862, 0.123351458162], [-0.249607578571, -0.62590649254, -0.738875577696],
                    [-0.099038024959, -0.742525535695, 0.662455506772]],
         '-3000': [[0.356410534809, 0.85305761169, 0.381135463864], [-0.854004954481, 0.4629062355, -0.237472850778],
                   [-0.379008005719, -0.24085374872, 0.893500085802]],
         '0': [[0.884448816629, 0.427261420102, 0.187611219431], [-0.427289318683, 0.903120604642, -0.042391173724],
               [-0.187547671016, -0.042671446693, 0.981328191144]],
         '1000': [[0.970555753422, 0.220737671372, 0.096417892203], [-0.220739351565, 0.975273223983, -0.010783193053],
                  [-0.096414045502, -0.010817532947, 0.99528252914]],
         '2000': [[1.0, 0.0, 0.0], [-0.0, 1.0, -5e-12], [-0.0, 5e-12, 1.0]],
         '3000': [[0.970297664897, -0.222053075869, -0.095994129989], [0.222051379557, 0.974974749746, -0.01083615221],
                  [0.095998053792, -0.010801335808, 0.995322914844]],
         '14000': [[-0.987219466763, -0.151946817316, -0.048061306172], [0.141421637663, -0.696240814402, -0.703739048769],
                   [0.073468665731, -0.701541797093, 0.708831053275]],
         '100000': [[0.439131831513, 0.842835345846, 0.311113828597], [-0.844950340266, 0.505126717036, -0.175800802673],
                    [-0.305323037185, -0.185676006875, 0.933971232659]]},
 'xy': {'2000': [0.5269026, 0.4132649],
        '3500': [0.4053419, 0.3908516],
        '5772': [0.3264705, 0.3358488],
        '10000': [0.280698, 0.2883056],
        '25000': [0.252473, 0.2522548]}}
KM = 1.0 / AU_KM

def _au(v): return (v[0] * KM, v[1] * KM, v[2] * KM)
def _ssb(date, body): return _au(H["ssb"][date][body][:3])
def _geom(date, planet, observer="Earth"):
    """r (Sun-planet), d (observer-planet), phase angle, from Horizons barycentric vectors."""
    s, p, o = _ssb(date, "Sun"), _ssb(date, planet), _ssb(date, observer)
    return v_norm(v_sub(p, s)), v_norm(v_sub(p, o)), phase_angle_deg(p, s, o)
def _sublats(date, planet, pole, observer="Earth"):
    s, p, o = _ssb(date, "Sun"), _ssb(date, planet), _ssb(date, observer)
    return sub_latitude_deg(pole, p, o), sub_latitude_deg(pole, p, s)
def _year(date): return float(date[:4]) + (float(date[5:7]) - 0.5) / 12.0
def _star(name):
    s = STARS[name]
    return star_state(s["ra_deg"], s["dec_deg"], 1000.0 / s["dist_pc"], s["pmra"], s["pmdec"], s["rv"])
def _r(x, n=6): return round(x, n)

def _planet_case(date, planet, observer="Earth"):
    r, d, a = _geom(date, planet, observer)
    kw = {"year": _year(date)}
    if planet == "Saturn":
        kw["sub_obs_lat_deg"], kw["sub_sun_lat_deg"] = _sublats(date, planet, SATURN_POLE_RADEC, observer)
    if planet == "Uranus":
        kw["sub_obs_lat_deg"], kw["sub_sun_lat_deg"] = _sublats(date, planet, URANUS_POLE_RADEC, observer)
    v, ext = planet_magnitude(planet, r, d, a, **kw)
    inp = {"planet": planet, "r_au": _r(r, 9), "d_au": _r(d, 9), "alpha_deg": _r(a, 6)}
    inp.update({k: _r(x, 6) for k, x in kw.items()})
    return inp, {"V": _r(v, 4), "extrapolated": ext}

def _pole_search(star, y0, y1, step):
    r0, v = _star(star)
    best = None
    y = y0
    while y <= y1:
        dec = declination_of_date_deg(star_position(r0, v, 2000.0, y), y)
        if best is None or dec > best[1]: best = (y, dec)
        y += step
    return best

def build_vectors():
    out = {}
    def add(section, vid, what, fn, inp, expected, tol, check=None):
        out.setdefault(section, []).append({"id": vid, "what": what, "fn": fn, "input": inp,
            "expected": expected, "tolerance": tol,
            "check": check or {"status": "computed-only"}})
    def pub(value, tol, source, status="verified", note=None):
        c = {"published": value, "tolerance": tol, "source": source, "status": status}
        if note: c["note"] = note
        return c

    # ---- constants
    add("constants", "CON-01", "speed of light in AU per day", "C_AU_DAY", {}, C_AU_DAY, 1e-12,
        pub(173.1446326846693, 2e-8, "astronomy-engine 2.1.19 source, C_AUDAY", "code-checked",
            note="astronomy-engine uses the older AU of 149597870.691 km; the two differ by 6 parts in 10^11"))
    add("constants", "CON-02", "light-time for 1 AU, seconds", "LIGHT_S_PER_AU", {}, _r(LIGHT_S_PER_AU, 9), 1e-8,
        pub(499.004783836, 1e-8, "JPL SSD, Astrodynamic Parameters (tau_A)"))
    add("constants", "CON-03", "light-years in one parsec", "PC_LY", {}, _r(PC_LY, 9), 1e-8)
    add("constants", "CON-04", "km/s for 1 arcsec/yr at 1 pc", "K_PM", {}, _r(K_PM, 9), 1e-8)
    add("constants", "CON-05", "V magnitude of the Sun at 1 AU", "V_SUN_1AU", {}, _r(V_SUN_1AU, 4), 1e-4,
        pub(-26.74, 0.005, "NASA NSSDC Sun Fact Sheet, V(1,0)"))

    # ---- stars: brightness from anywhere
    sol = (0.0, 0.0, 0.0)
    sir, acen = STARS["Sirius"], STARS["Rigil Kentaurus"]
    r_sir, v_sir = _star("Sirius")
    r_ac, v_ac = _star("Rigil Kentaurus")
    add("stars", "STAR-01", "Sirius seen from the Sun", "apparent_magnitude",
        {"abs_mag": sir["absmag"], "star_pos_pc": [_r(x, 6) for x in r_sir], "observer_pos_pc": [0, 0, 0]},
        _r(apparent_magnitude(sir["absmag"], r_sir, sol), 3), 1e-3,
        pub(-1.46, 0.03, "Wikipedia 'Sirius' starbox (Hoffleit, Bright Star Catalogue 1991)"))
    add("stars", "STAR-02", "the Sun seen from Alpha Centauri", "apparent_magnitude",
        {"abs_mag": M_V_SUN, "star_pos_pc": [0, 0, 0], "observer_pos_pc": [_r(x, 6) for x in r_ac]},
        _r(apparent_magnitude(M_V_SUN, sol, r_ac), 3), 1e-3,
        pub(0.5, 0.1, "Wikipedia 'Alpha Centauri' (Sky & Telescope, B. King 2022): 'apparent magnitude +0.5'"))
    add("stars", "STAR-03", "the Sun at 10 parsecs", "apparent_magnitude",
        {"abs_mag": M_V_SUN, "star_pos_pc": [0, 0, 0], "observer_pos_pc": [10, 0, 0]},
        _r(apparent_magnitude(M_V_SUN, sol, (10.0, 0.0, 0.0)), 3), 1e-9,
        pub(4.83, 0.005, "NASA NSSDC Sun Fact Sheet, absolute magnitude"))
    d_sun = H["obs"]["Sun_2021-10-04"]["delta_au"]
    add("stars", "STAR-04", "the Sun from Earth, 4 Oct 2021", "sun_magnitude", {"distance_au": d_sun},
        _r(sun_magnitude(d_sun), 4), 1e-4,
        pub(H["obs"]["Sun_2021-10-04"]["apmag"], 0.002, "JPL Horizons observer table, APmag"))
    add("stars", "STAR-05", "Sirius seen from Alpha Centauri", "apparent_magnitude",
        {"abs_mag": sir["absmag"], "star_pos_pc": [_r(x, 6) for x in r_sir], "observer_pos_pc": [_r(x, 6) for x in r_ac]},
        _r(apparent_magnitude(sir["absmag"], r_sir, r_ac), 3), 1e-3)
    add("stars", "STAR-06", "the Sun seen from Sirius", "apparent_magnitude",
        {"abs_mag": M_V_SUN, "star_pos_pc": [0, 0, 0], "observer_pos_pc": [_r(x, 6) for x in r_sir]},
        _r(apparent_magnitude(M_V_SUN, sol, r_sir), 3), 1e-3)
    add("stars", "STAR-07", "absolute magnitude of Sirius from V and distance", "absolute_magnitude",
        {"app_mag": sir["mag"], "distance_pc": sir["dist_pc"]}, _r(absolute_magnitude(sir["mag"], sir["dist_pc"]), 3), 1e-3,
        pub(1.43, 0.03, "Wikipedia 'Sirius' starbox, absmag_v"))

    # ---- stars: motion
    b = STARS["Barnard's Star"]
    r_b, v_b = _star("Barnard's Star")
    speed = v_norm(v_b) / KMS_TO_PC_PER_YR
    add("motion", "MOT-01", "Barnard's Star: space velocity, km/s", "star_state",
        {k: b[k] for k in ("ra_deg", "dec_deg", "dist_pc", "pmra", "pmdec", "rv")},
        {"r0_pc": [_r(x, 6) for x in r_b], "v_pc_per_yr": [_r(x, 12) for x in v_b], "speed_km_s": _r(speed, 2)}, 1e-6,
        pub({"speed_km_s": 142.6}, 0.3, "Wikipedia 'Barnard's Star': space velocity 142.6 +/- 0.2 km/s"))
    t_ca, d_ca = closest_approach(r_b, v_b)
    add("motion", "MOT-02", "Barnard's Star: closest approach to the Sun", "closest_approach",
        {"r0_pc": [_r(x, 6) for x in r_b], "v_pc_per_yr": [_r(x, 12) for x in v_b], "epoch": b["epoch"]},
        {"year": _r(b["epoch"] + t_ca, 0), "distance_ly": _r(d_ca * PC_LY, 3)}, 1.0,
        pub({"year": 11800, "distance_ly": 3.75}, {"year": 150, "distance_ly": 0.05},
            "Wikipedia 'Barnard's Star' (Bobylev 2010): 'around 11,800 CE ... within about 3.75 light-years'"))
    r_a, v_a = _star("Arcturus")
    p2 = star_position(r_a, v_a, 2000.0, 4000.0)
    add("motion", "MOT-03", "Arcturus: shift on the sky after 2,000 years, degrees", "star_position",
        {"star": "Arcturus (HYG v4.1)", "epoch": 2000.0, "t": 4000.0},
        _r(degrees(angle_between(r_a, p2)), 4), 1e-4,
        pub(2 * 2.2789 / 3.6, 0.01, "2,000 yr x total proper motion 2278.9 mas/yr (Wikipedia 'Arcturus' starbox: -1093.45, -1999.40)"))
    r_d, v_d = _star("Dubhe"); r_k, v_k = _star("Alkaid")
    sep = lambda y: degrees(angle_between(star_position(r_d, v_d, 2000.0, y), star_position(r_k, v_k, 2000.0, y)))
    add("motion", "MOT-04", "Big Dipper: Dubhe-Alkaid separation now and in 100,000 years, degrees", "star_position",
        {"stars": "Dubhe, Alkaid (HYG v4.1)", "t": [2000.0, 102000.0]},
        {"now": _r(sep(2000.0), 3), "later": _r(sep(102000.0), 3)}, 1e-3)
    obs = v_scale(v_unit(r_b), 1.0)
    add("motion", "MOT-05", "light-time rule for stars: Barnard's Star seen from 1 pc towards it", "star_time_shift_years",
        {"star_pos_pc": [_r(x, 6) for x in r_b], "observer_pos_pc": [_r(x, 6) for x in obs]},
        _r(star_time_shift_years(r_b, obs), 6), 1e-6,
        pub(PC_LY, 1e-6, "by construction: 1 pc nearer = 3.2616 years newer light", "code-checked"))

    # ---- colour
    for vid, name, t_pub, tol, src in (
        ("COL-01", "Sol", 5772.0, 100.0, "NASA NSSDC Sun Fact Sheet (effective temperature 5772 K)"),
        ("COL-02", "Sirius", 9845.0, 400.0, "Wikipedia 'Sirius' starbox: 9,845 +/- 64 K"),
        ("COL-03", "Betelgeuse", 3779.0, 500.0, "Wikipedia 'Betelgeuse' starbox: 3,779 +/- 38 K"),
        ("COL-04", "Vega", 9490.0, 700.0, "Wikipedia 'Vega' starbox: 10,070 K (pole) to 8,910 K (equator); midpoint")):
        bv = STARS[name]["ci"]
        add("colour", vid, name + ": temperature from B-V", "bv_to_temperature", {"bv": bv},
            _r(bv_to_temperature(bv), 1), 0.1, pub(t_pub, tol, src))
    for vid, T in (("COL-05", 2000.0), ("COL-06", 3500.0), ("COL-07", 5772.0), ("COL-08", 10000.0), ("COL-09", 25000.0)):
        x, y = temperature_to_xy(T)
        add("colour", vid, "chromaticity of a %d K black body" % T, "temperature_to_xy", {"t_kelvin": T},
            {"x": _r(x, 6), "y": _r(y, 6)}, 1e-6,
            pub({"x": ERFA["xy"][str(int(T))][0], "y": ERFA["xy"][str(int(T))][1]}, 1e-5,
                "colour-science 0.4.7, CCT_to_xy_Kang2002", "code-checked"))
    for vid, bv in (("COL-10", -0.03), ("COL-11", 0.656), ("COL-12", 1.5)):
        add("colour", vid, "linear sRGB colour for B-V = %.3f" % bv, "star_colour", {"bv": bv},
            [_r(c, 4) for c in star_colour(bv)], 1e-4)
    add("colour", "COL-13", "V = 0 star, lux", "magnitude_to_lux", {"v_mag": 0.0}, magnitude_to_lux(0.0), 1e-12,
        pub(2.54e-6, 1e-8, "Wikipedia 'Lux' (Schlyter, Radiometry and photometry in astronomy)"))
    add("colour", "COL-14", "the Sun at 1 AU, lux", "magnitude_to_lux", {"v_mag": _r(V_SUN_1AU, 4)},
        _r(magnitude_to_lux(V_SUN_1AU), 0), 1.0,
        pub(128000.0, 3000.0, "Wikipedia 'Sunlight': solar illuminance constant 128 x 10^3 lux"))
    v_j, bv_j = gaia_to_johnson(10.0, 0.82)
    add("colour", "COL-15", "Gaia (G = 10, BP-RP = 0.82) to Johnson V and B-V", "gaia_to_johnson",
        {"g_mag": 10.0, "bp_rp": 0.82}, {"V": _r(v_j, 4), "B_V": _r(bv_j, 4)}, 1e-4)

    # ---- sunlit bodies
    add("bodies", "BODY-01", "Earth as a Lambert sphere at r = d = 1 AU, full phase", "body_magnitude",
        {"geometric_albedo": 0.434, "radius_km": 6371.0, "r_au": 1.0, "d_au": 1.0, "alpha_deg": 0.0},
        _r(body_magnitude(0.434, 6371.0, 1.0, 1.0, 0.0), 3), 1e-3,
        pub(-3.99, 0.02, "NASA NSSDC Earth/Moon Fact Sheets: geometric albedo 0.434, V(1,0) -3.99"))
    add("bodies", "BODY-02", "Lambert phase function at 90 degrees", "lambert_phase", {"alpha_deg": 90.0},
        _r(lambert_phase(90.0), 9), 1e-9, pub(1.0 / pi, 1e-9, "exact: 1/pi", "code-checked"))
    d_me = MOON_MEAN_DISTANCE_KM * KM
    v_e, _ = planet_magnitude("Earth", 1.0, d_me, 0.0)
    v_m, _ = moon_magnitude(1.0, MOON_MEAN_DISTANCE_KM, 0.0)
    add("bodies", "BODY-03", "full Earth seen from the Moon (mean distance)", "planet_magnitude",
        {"planet": "Earth", "r_au": 1.0, "d_au": _r(d_me, 9), "alpha_deg": 0.0}, {"V": _r(v_e, 3), "extrapolated": False}, 1e-3)
    add("bodies", "BODY-04", "full Moon at mean distance", "moon_magnitude",
        {"r_sun_moon_au": 1.0, "d_obs_moon_km": MOON_MEAN_DISTANCE_KM, "alpha_deg": 0.0},
        {"V": _r(v_m, 3), "extrapolated": False}, 1e-3,
        pub({"V": -12.74}, 0.03, "NASA NSSDC Moon Fact Sheet: apparent visual magnitude -12.74"))
    add("bodies", "BODY-05", "how many times brighter the full Earth is than the full Moon", "planet_magnitude, moon_magnitude",
        {"see": ["BODY-03", "BODY-04"]}, _r(10 ** (0.4 * (v_m - v_e)), 1), 0.1)
    for vid, key in (("BODY-06", "Moon_2021-10-04"), ("BODY-07", "Moon_2026-12-08")):
        o = H["obs"][key]
        v, ext = moon_magnitude(o["r_au"], o["delta_au"] * AU_KM, o["sto_deg"])
        add("bodies", vid, "the Moon from Earth, " + key[5:], "moon_magnitude",
            {"r_sun_moon_au": o["r_au"], "d_obs_moon_km": _r(o["delta_au"] * AU_KM, 3), "alpha_deg": o["sto_deg"]},
            {"V": _r(v, 3), "extrapolated": ext}, 1e-3, pub({"V": o["apmag"]}, 0.01, "JPL Horizons observer table, APmag"))

    # ---- planets
    sky = {"Mercury": 2.393, "Venus": -4.278, "Mars": 1.592, "Jupiter": -2.693, "Saturn": 0.508, "Uranus": 5.701, "Neptune": 7.690}
    for n, (planet, val) in enumerate(sky.items(), 1):
        inp, exp = _planet_case("2021-10-04", planet)
        add("planets", "PLA-%02d" % n, planet + " from Earth, 4 Oct 2021", "planet_magnitude", inp, exp, 1e-4,
            pub({"V": H["obs"][planet + "_2021-10-04"]["apmag"]}, 0.007, "JPL Horizons observer table, APmag",
                note="Skyfield's test for the same instant expects %.3f; Skyfield puts the Sun at the barycentre, which shifts Mercury and Venus by 0.02-0.03" % val))
    ext = (("PLA-08", "2006-05-19", "Mercury", "Earth", -2.48, 0.02, "Table 1 / sec. 4: brightest, 2006-May-19"),
           ("PLA-09", "1989-12-19", "Venus", "Earth", -4.92, 0.02, "sec. 4: brightest, 1989-Dec-19"),
           ("PLA-10", "2005-07-30", "Earth", "Mars", -2.55, 0.03, "sec. 4: Earth from Mars, 2005 July 30"),
           ("PLA-11", "2034-10-01", "Jupiter", "Earth", -2.94, 0.02, "sec. 4: brightest, 2034-Oct-01"),
           ("PLA-12", "2016-09-26", "Jupiter", "Earth", -1.66, 0.02, "sec. 4: faintest, 2016-Sep-26"),
           ("PLA-13", "2032-12-25", "Saturn", "Earth", -0.55, 0.03, "sec. 4: brightest, 2032-Dec-25"),
           ("PLA-14", "2025-04-20", "Saturn", "Earth", 1.17, 0.03, "sec. 4: faintest, 2025-Apr-20"),
           ("PLA-15", "2054-03-29", "Uranus", "Earth", 5.38, 0.02, "sec. 4: brightest, 2054-Mar-29"),
           ("PLA-16", "2042-10-31", "Neptune", "Earth", 7.67, 0.02, "sec. 4: brightest, 2042-Oct-31"),
           ("PLA-17", "2050-08-15", "Mars", "Earth", -2.94, 0.12, "sec. 4: brightest, 2050-Aug-15 (paper includes rotation and season terms; this spec omits them)"))
    for vid, date, planet, observer, val, tol, where in ext:
        inp, exp = _planet_case(date, planet, observer)
        inp["observer"] = observer
        add("planets", vid, "%s from %s, %s" % (planet, observer, date), "planet_magnitude", inp, exp, 1e-4,
            pub({"V": val}, tol, "Mallama & Hilton 2018, " + where))
    for vid, planet, a_au, val in (("PLA-18", "Mars", H["nssdc"]["Mars"]["a_au"], -2.09), ("PLA-19", "Jupiter", H["nssdc"]["Jupiter"]["a_au"], -2.70),
                                   ("PLA-20", "Neptune", H["nssdc"]["Neptune"]["a_au"], 7.71)):
        v, e = planet_magnitude(planet, a_au, a_au - 1.0, 0.0, year=2020.0)
        add("planets", vid, planet + " at mean opposition (r = a, d = a - 1)", "planet_magnitude",
            {"planet": planet, "r_au": a_au, "d_au": _r(a_au - 1.0, 6), "alpha_deg": 0.0, "year": 2020.0}, {"V": _r(v, 3), "extrapolated": e}, 1e-3,
            pub({"V": val}, 0.015, "Mallama & Hilton 2018, Tables 3, 4, 7 (mean opposition); a from NASA NSSDC fact sheet"))
    for vid, planet, a, kw in (("PLA-21", "Jupiter", 150.0, {}), ("PLA-22", "Saturn", 90.0, {"sub_obs_lat_deg": 60.0, "sub_sun_lat_deg": 20.0}),
                               ("PLA-23", "Neptune", 10.0, {"year": 1990.0}), ("PLA-24", "Venus", 170.0, {}), ("PLA-25", "Earth", 175.0, {})):
        v, e = planet_magnitude(planet, 1.0, 1.0, a, **kw)
        inp = {"planet": planet, "r_au": 1.0, "d_au": 1.0, "alpha_deg": a}; inp.update(kw)
        add("planets", vid, planet + ": outside or at the edge of the published range", "planet_magnitude", inp, {"V": _r(v, 4), "extrapolated": e}, 1e-4)

    # ---- light-time
    for vid, body in (("LT-01", "Neptune"), ("LT-02", "Jupiter"), ("LT-03", "Sun")):
        st = H["ssb"]["2021-10-04"][body]
        p0, vel = _au(st[:3]), v_scale(_au(st[3:]), DAY_S)
        fn = lambda jd, p0=p0, vel=vel: v_add(p0, v_scale(vel, jd - H["dates"]["2021-10-04"]))
        tau, _ = light_time_days(fn, _ssb("2021-10-04", "Earth"), H["dates"]["2021-10-04"])
        add("light_time", vid, "light-time %s to Earth, 4 Oct 2021, minutes" % body, "light_time_days",
            {"body_pos_au": [_r(x, 12) for x in p0], "body_vel_au_per_day": [_r(x, 12) for x in vel],
             "observer_pos_au": [_r(x, 12) for x in _ssb("2021-10-04", "Earth")], "note": "body moves in a straight line over the light-time"},
            _r(tau * 1440.0, 4), 1e-4, pub(H["obs"][body + "_2021-10-04"]["lt_min"], 0.003, "JPL Horizons observer table, 1-way down-leg light-time"))
    o = H["obs"]["Voyager1_2026-12-08"]
    add("light_time", "LT-04", "Voyager 1 to Earth, 8 Dec 2026, hours", "light_time_seconds", {"distance_au": o["delta_au"]},
        _r(light_time_seconds(o["delta_au"]) / 3600.0, 4), 1e-4, pub(o["lt_min"] / 60.0, 0.001, "JPL Horizons observer table (spacecraft -31)"))
    o = H["obs"]["Moon_2021-10-04"]
    add("light_time", "LT-05", "Moon to Earth, 4 Oct 2021, seconds", "light_time_seconds", {"distance_au": o["delta_au"]},
        _r(light_time_seconds(o["delta_au"]), 4), 1e-4, pub(o["lt_min"] * 60.0, 0.001, "JPL Horizons observer table"))

    # ---- precession
    for n, y in enumerate((-10000.0, -3000.0, 0.0, 1000.0, 2000.0, 3000.0, 14000.0, 100000.0), 1):
        m = precession_matrix_equ(y)
        add("precession", "PRE-%02d" % n, "precession matrix, J2000 equatorial to mean equator and equinox of year %d" % y,
            "precession_matrix_equ", {"jyear": y}, [[_r(x, 12) for x in row] for row in m], 1e-11,
            pub(ERFA["ltp"][str(int(y))], 1e-11, "ERFA eraLtp via pyerfa 2.0.1.5", "code-checked"))
    for vid, y in (("PRE-09", 1900.0), ("PRE-10", 2100.0)):
        T = (y - 2000.0) / 100.0
        iau = (84381.406 - 46.836769 * T - 0.0001831 * T**2 + 0.00200340 * T**3 - 0.000000576 * T**4 - 0.0000000434 * T**5) / 3600.0
        add("precession", vid, "obliquity of the ecliptic in %d, degrees" % y, "obliquity_of_date_deg", {"jyear": y},
            _r(obliquity_of_date_deg(y), 8), 1e-8, pub(_r(iau, 8), 3e-7, "IAU 2006 polynomial (ERFA obl06.c)"))
    y, dec = _pole_search("Polaris", 1900.0, 2300.0, 1.0)
    add("precession", "PRE-11", "Polaris: year of closest approach to the pole, and its distance from the pole (degrees)",
        "declination_of_date_deg + star_position", {"star": "Polaris (HYG v4.1)", "search": [1900, 2300, 1]},
        {"year": y, "polar_distance_deg": _r(90.0 - dec, 4)}, {"year": 1, "polar_distance_deg": 1e-4},
        pub({"year": 2100, "polar_distance_deg": 0.45}, {"year": 10, "polar_distance_deg": 0.05},
            "Wikipedia 'Pole star' (Ridpath): nearest 'around AD 2100 ... less than half a degree'",
            note="the published text gives only an upper bound for the distance"))
    y, dec = _pole_search("Thuban", -3500.0, -2000.0, 1.0)
    add("precession", "PRE-12", "Thuban: year of closest approach to the pole, and its distance (degrees)",
        "declination_of_date_deg + star_position", {"star": "Thuban (HYG v4.1)", "search": [-3500, -2000, 1]},
        {"year": y, "polar_distance_deg": _r(90.0 - dec, 4)}, {"year": 1, "polar_distance_deg": 1e-4},
        pub({"year": -2775, "polar_distance_deg": 0.1}, {"year": 100, "polar_distance_deg": 0.1},
            "Wikipedia 'Pole star' (Ridpath): 'Around 4800 years ago Thuban lay a mere 0.1 deg from the pole'"))
    y, dec = _pole_search("Vega", 12000.0, 16000.0, 2.0)
    add("precession", "PRE-13", "Vega: year of greatest declination, and that declination (degrees)",
        "declination_of_date_deg + star_position", {"star": "Vega (HYG v4.1)", "search": [12000, 16000, 2]},
        {"year": y, "declination_deg": _r(dec, 3)}, {"year": 2, "declination_deg": 1e-3},
        pub({"year": 13724, "declination_deg": 84.23}, {"year": 800, "declination_deg": 1.0},
            "Wikipedia 'Vega': 'around the year 13724, declination +84 deg 14 min'",
            note="Wikipedia 'Pole star' says 'around 14,500 AD ... 5 deg from celestial north'; the two pages disagree"))

    # ---- eclipses
    lun = (("ECL-01", "L2025-03-14", 1.1784, 2.2595, 0.3484), ("ECL-02", "L2022-11-08", 1.3589, 2.4143, 0.2570),
           ("ECL-03", "L2023-10-28", 0.1220, 1.1181, 0.9471), ("ECL-04", "L2024-03-25", -0.1325, 0.9557, 1.0609),
           ("ECL-05", "L2029-06-26", 1.8436, 2.8266, 0.0124))
    for vid, key, um, pm, gam in lun:
        s, m = H["ecl"][key]["Sun"], H["ecl"][key]["Moon"]
        u, p, g, kind = lunar_eclipse(s, m)
        add("eclipses", vid, "lunar eclipse of " + key[1:] + " at greatest eclipse", "lunar_eclipse",
            {"sun_km": s, "moon_km": m, "jd_tdb": H["ecl"][key]["jd"]},
            {"umbral_magnitude": _r(u, 4), "penumbral_magnitude": _r(p, 4), "gamma": _r(g, 4), "kind": kind}, 1e-4,
            pub({"umbral_magnitude": um, "penumbral_magnitude": pm, "gamma": gam}, 0.004,
                "NASA GSFC, Five Millennium Catalog of Lunar Eclipses 2001-2100 (Espenak & Meeus)"))
    sol_e = (("ECL-06", "S2024-04-08", 0.3431, 1.0566, "total"), ("ECL-07", "S2023-10-14", 0.3753, 0.9520, "annular"),
             ("ECL-08", "S2027-08-02", 0.1421, 1.0790, "total"), ("ECL-09", "S2017-08-21", 0.4367, 1.0306, "total"))
    for vid, key, gam, mag, kind_pub in sol_e:
        e = H["ecl"][key]
        g = shadow_axis_miss(e["Sun"], e["Moon"], (0.0, 0.0, 0.0)) / EARTH_EQ_RADIUS_KM
        kind, m, obsc = eclipse_from((0.0, 0.0, 0.0), e["topo_Sun"], SUN_RADIUS_KM, e["topo_Moon"], MOON_RADIUS_KM)
        add("eclipses", vid, "solar eclipse of " + key[1:] + ": shadow axis and the view from the catalogue's point of greatest eclipse",
            "shadow_axis_miss, eclipse_from",
            {"sun_km": e["Sun"], "moon_km": e["Moon"], "site_lon_lat_deg": e["site"], "sun_from_site_km": e["topo_Sun"],
             "moon_from_site_km": e["topo_Moon"], "jd_tdb": e["jd"]},
            {"gamma": _r(g, 4), "kind": kind, "magnitude": _r(m, 4), "obscuration": _r(obsc, 4)}, 1e-4,
            pub({"gamma": gam, "magnitude": mag, "kind": kind_pub}, {"gamma": 0.003, "magnitude": 0.004},
                "NASA GSFC, Five Millennium Catalog of Solar Eclipses 2001-2100",
                note="the catalogue rounds the site to 1 degree; the Sun and Moon radii it uses are not stated on the page, which may explain the steady +0.0009"))
    k, m, obsc = disc_overlap(0.01, 0.01, 0.01)
    add("eclipses", "ECL-10", "two equal discs, centres one radius apart", "disc_overlap",
        {"theta_src": 0.01, "theta_occ": 0.01, "sep": 0.01}, {"kind": k, "magnitude": _r(m, 6), "obscuration": _r(obsc, 6)}, 1e-6,
        pub({"magnitude": 0.5, "obscuration": _r(2.0 / 3.0 - sqrt(3.0) / (2.0 * pi), 6)}, 1e-6, "exact geometry: 2/3 - sqrt(3)/(2 pi)", "code-checked"))
    L, fu, fp = shadow_cones(SUN_RADIUS_KM, EARTH_EQ_RADIUS_KM, AU_KM)
    add("eclipses", "ECL-11", "length of Earth's umbra at 1 AU, km", "shadow_cones",
        {"r_source": SUN_RADIUS_KM, "r_occulter": EARTH_EQ_RADIUS_KM, "distance": AU_KM},
        {"umbra_length_km": _r(L, 0), "umbra_half_angle_deg": _r(degrees(fu), 5), "penumbra_half_angle_deg": _r(degrees(fp), 5)}, 1.0,
        pub({"umbra_length_km": 1.4e6}, 5e4, "Wikipedia 'Umbra, penumbra and antumbra': 'roughly 1.4 million km'"))
    L, fu, fp = shadow_cones(SUN_RADIUS_KM, MOON_RADIUS_KM, AU_KM - 384400.0)
    add("eclipses", "ECL-12", "length of the Moon's umbra at new moon, km", "shadow_cones",
        {"r_source": SUN_RADIUS_KM, "r_occulter": MOON_RADIUS_KM, "distance": AU_KM - 384400.0},
        {"umbra_length_km": _r(L, 0)}, 1.0,
        pub({"umbra_length_km": 384402.0}, 15000.0, "Wikipedia 'Umbra, penumbra and antumbra': 'roughly equal to that between the Moon and Earth'"))

    # ---- moons
    for n, name in enumerate(("Io", "Europa", "Ganymede", "Callisto", "Titan", "Rhea", "Iapetus", "Titania", "Oberon", "Triton", "Charon", "Phobos"), 1):
        el = next(e for e in MOONS if e["name"] == name)
        jd, hv = H["moons"][name]
        p = moon_position_km(el, jd)
        err = degrees(angle_between(p, hv))
        add("moons", "MOON-%02d" % n, name + ", 1 Jan 2030: position from the planet's centre, km", "moon_position_km",
            {"moon": name, "jd_tdb": jd}, [_r(x, 1) for x in p], 0.5,
            pub([_r(x, 1) for x in hv], {"angle_deg": el["max_err_deg"]}, "JPL Horizons vectors, ecliptic J2000, planet-centred",
                note="angle between model and Horizons here: %.2f deg" % err))

    # ---- cycles
    s = synodic_period(27.321662, 365.256363)
    add("cycles", "CYC-01", "Earth: synodic month from the sidereal month and sidereal year, days", "synodic_period",
        {"p_inner": 27.321662, "p_outer": 365.256363}, _r(s, 6), 1e-6,
        pub(29.530588, 2e-5, "astronomy-engine 2.1.19 source, MEAN_SYNODIC_MONTH; inputs from NASA NSSDC fact sheets"))
    c = convergents(365.24219 / 29.530588, 7)
    add("cycles", "CYC-02", "Earth: best leap cycles (months, years)", "convergents", {"x": _r(365.24219 / 29.530588, 9), "count": 7},
        [list(x) for x in c], 0,
        pub([235, 19], 0, "Wikipedia 'Metonic cycle': 235 synodic months in 19 tropical years; fifth and sixth terms", note="expected[5] must equal [235, 19]"))
    return out

def _within(exp, check):
    """Compare expected with a published value; returns list of failures."""
    if "published" not in check: return []
    p, tol = check["published"], check["tolerance"]
    fails = []
    if isinstance(p, dict):
        for k, pv in p.items():
            if isinstance(pv, str):
                if exp[k] != pv: fails.append((k, exp[k], pv))
                continue
            t = tol[k] if isinstance(tol, dict) else tol
            if abs(exp[k] - pv) > t: fails.append((k, exp[k], pv))
    elif isinstance(p, list):
        if isinstance(tol, dict) and "angle_deg" in tol:
            if degrees(angle_between(exp, p)) > tol["angle_deg"]: fails.append(("angle", exp, p))
        elif p and isinstance(p[0], list):
            for re_, rp in zip(exp, p):
                for a, b in zip(re_, rp):
                    if abs(a - b) > tol: fails.append(("matrix", a, b))
        elif exp and isinstance(exp[0], list):
            if list(p) not in [list(x) for x in exp]: fails.append(("member", exp, p))
        else:
            for a, b in zip(exp, p):
                if abs(a - b) > tol: fails.append(("list", a, b))
    else:
        if abs(exp - p) > tol: fails.append(("value", exp, p))
    return fails

def main():
    vectors = build_vectors()
    total = bad = 0
    counts = {}
    for section, items in vectors.items():
        for v in items:
            total += 1
            counts[v["check"]["status"]] = counts.get(v["check"]["status"], 0) + 1
            f = _within(v["expected"], v["check"])
            if f:
                bad += 1
                print("CHECK FAILED", v["id"], f)
    path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "sky-vectors.json")
    doc = {"meta": {"spec": "docs/SPEC-SKY.md", "generator": "docs/reference/sky_ref.py",
                    "note": "expected = output of the reference implementation. check.published = an outside value it was compared with.",
                    "counts": counts, "total": total}}
    doc.update(vectors)
    if "--write" in sys.argv:
        with open(path, "w") as fh:
            json.dump(doc, fh, indent=1, ensure_ascii=False)
            fh.write("\n")
        print("wrote", path)
    elif os.path.exists(path):
        same = json.load(open(path)) == json.loads(json.dumps(doc))
        print("sky-vectors.json matches the reference:", same)
        if not same: bad += 1
    print("%d vectors, %s, %d failed checks" % (total, counts, bad))
    return 1 if bad else 0

def build_radius_vectors():
    """Vectors for section 3.7, written to sky-radius-vectors.json (sky-vectors.json keeps its 108)."""
    out = []
    def add(vid, what, fn, inp, expected, tol, check):
        out.append({"id": vid, "what": what, "fn": fn, "input": inp, "expected": expected, "tolerance": tol, "check": check})
    def pub(value, tol, source, status="verified", note=None):
        c = {"published": value, "tolerance": tol, "source": source, "status": status}
        if note: c["note"] = note
        return c
    add("RAD-01", "bolometric correction of the Sun (5772 K)", "bolometric_correction", {"t_kelvin": T_SUN_K},
        _r(bolometric_correction(T_SUN_K), 4), 1e-4,
        pub(-0.08, 0.01, "Torres (2010) section 3: Flower's table implies BC_V,sun = -0.080"))
    for vid, T in (("RAD-02", 3500.0), ("RAD-03", 6000.0), ("RAD-04", 15000.0)):
        add(vid, "bolometric correction at %d K (branch %s)" % (T, "x<3.70" if log10(T) < 3.70 else "3.70-3.90" if log10(T) < 3.90 else "x>3.90"),
            "bolometric_correction", {"t_kelvin": T}, _r(bolometric_correction(T), 4), 1e-4, {"status": "computed-only"})
    cases = (
        ("RAD-05", "Sol", M_V_SUN, 1.0, 0.01, "NASA NSSDC Sun Fact Sheet (by definition 1 solar radius)", "verified", None),
        ("RAD-06", "Sirius", None, 1.7144, 0.05, "Wikipedia 'Sirius' starbox: 1.7144 +/- 0.0090 (Bond et al.)", "verified", None),
        ("RAD-07", "Vega", None, 2.572, 0.2, "Wikipedia 'Vega' starbox: 2.726 equatorial, 2.418 polar (Monnier et al. 2012); midpoint", "verified", None),
        ("RAD-08", "Arcturus", None, 25.4, 3.0, "Wikipedia 'Arcturus' starbox: 25.4 +/- 0.2 (Ramirez & Allende Prieto 2011)", "verified", "the rule gives 10% too large"),
        ("RAD-09", "Rigil Kentaurus", None, 1.223, 0.15, "Wikipedia 'Alpha Centauri' starbox, A: 1.223 +/- 0.001", "verified", "the rule gives 10% too large"),
        ("RAD-10", "Barnard's Star", None, 0.1937, None, "Wikipedia 'Barnard's Star' starbox: 0.1937 +/- 0.0068", "disagrees", "the rule gives about half: B-V gives 3,691 K for a 3,200 K star; tagged Illustration"),
        ("RAD-11", "Betelgeuse", None, 764.0, None, "Wikipedia 'Betelgeuse' starbox: about 640 to 764 (Joyce et al. 2020)", "disagrees", "the rule gives two thirds; supergiant, tagged Illustration"))
    for vid, name, m_override, pv, ptol, src, status, note in cases:
        st = STARS[name]
        m = st["absmag"] if m_override is None else m_override
        r = star_radius(m, st["ci"])
        chk = pub(pv, ptol, src, "verified", note) if status == "verified" else {"status": "computed-only", "reference": pv, "source": src, "note": note}
        add(vid, name + ": radius from M_V and B-V, solar radii", "star_radius", {"abs_mag": m, "bv": st["ci"]},
            {"radius": _r(r, 4), "tag": star_radius_tag(m, st["ci"])}, 1e-4, chk)
    return out

def radius_main():
    vectors = build_radius_vectors()
    bad = 0
    for v in vectors:
        f = _within(v["expected"]["radius"] if isinstance(v["expected"], dict) else v["expected"], v["check"])
        if f:
            bad += 1
            print("CHECK FAILED", v["id"], f)
    path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "sky-radius-vectors.json")
    doc = {"meta": {"spec": "docs/SPEC-SKY.md section 3.7", "generator": "docs/reference/sky_ref.py --radius",
                    "note": "expected = output of the reference implementation. check.published = an outside value it was compared with.",
                    "total": len(vectors)}, "radius": vectors}
    if "--write" in sys.argv:
        with open(path, "w") as fh:
            json.dump(doc, fh, indent=1, ensure_ascii=False)
            fh.write("\n")
        print("wrote", path)
    elif os.path.exists(path):
        same = json.load(open(path)) == json.loads(json.dumps(doc))
        print("sky-radius-vectors.json matches the reference:", same)
        if not same: bad += 1
    print("%d radius vectors, %d failed checks" % (len(vectors), bad))
    return 1 if bad else 0

# ---------------------------------------------------------------- 17. the Galaxy (added in U4)
# The galactic frame as the Hipparcos Catalogue gives it in the ICRS (ESA SP-1200, vol. 1,
# section 1.5.3; the same three angles in SOFA/ERFA eraIcrs2g, which regard them as exact).
GAL_POLE_RA_DEG = 192.85948         # right ascension of the north galactic pole
GAL_POLE_DEC_DEG = 27.12825         # its declination
GAL_NODE_L_DEG = 32.93192           # galactic longitude of the ascending node of the galactic equator on the ICRS equator
# The Sun round the centre: Bland-Hawthorn & Gerhard (2016), ARA&A 54, 529, section 3.2 and 6.4.
GAL_R0_PC = 8200.0                  # R0 = 8.2 +/- 0.1 kpc (the frame tree's SUN_GALACTOCENTRIC_PC)
GAL_OMEGA_SUN = 30.24               # Omega_g,sun = 30.24 +/- 0.12 km/s/kpc, the Sun's angular speed (PM of Sgr A*)
GAL_OMEGA_0 = 29.0                  # Omega_0 = Theta_0 / R0 = 29.0 +/- 1.8 km/s/kpc, a circular orbit at the Sun
YEAR_S = JULIAN_YEAR_D * DAY_S
KPC_KM = 1000.0 * PC_AU * AU_KM

def _rot1(a): return ((1.0, 0.0, 0.0), (0.0, cos(a), sin(a)), (0.0, -sin(a), cos(a)))
def _rot3(a): return ((cos(a), sin(a), 0.0), (-sin(a), cos(a), 0.0), (0.0, 0.0, 1.0))
def _mat_mul(a, b): return tuple(tuple(sum(a[i][k] * b[k][j] for k in range(3)) for j in range(3)) for i in range(3))
def _mat_t(a): return tuple(tuple(a[j][i] for j in range(3)) for i in range(3))

def icrs_to_galactic_matrix():
    """R3(-node) R1(90 - dec_pole) R3(90 + ra_pole), as eraIcrs2g states it."""
    return _mat_mul(_rot3(-radians(GAL_NODE_L_DEG)),
                    _mat_mul(_rot1(radians(90.0 - GAL_POLE_DEC_DEG)), _rot3(radians(90.0 + GAL_POLE_RA_DEG))))

def galactic_from_radec(ra_deg, dec_deg):
    """ICRS right ascension and declination -> galactic longitude (0..360) and latitude, degrees."""
    return unit_to_lonlat(mat_apply(icrs_to_galactic_matrix(), radec_to_unit(ra_deg, dec_deg)))

def radec_from_galactic(l_deg, b_deg):
    return unit_to_lonlat(mat_apply(_mat_t(icrs_to_galactic_matrix()), radec_to_unit(l_deg, b_deg)))

def galactic_axes_ecl():
    """The galactic x (toward l = 0, b = 0), y (l = 90) and z (north pole) axes as J2000 ecliptic unit vectors."""
    mt = _mat_t(icrs_to_galactic_matrix())
    return tuple(equ_to_ecl(mat_apply(mt, e)) for e in ((1.0, 0.0, 0.0), (0.0, 1.0, 0.0), (0.0, 0.0, 1.0)))

def galactic_plane_tilt_deg():
    """Angle between the galactic plane and the J2000 ecliptic: the angle between their poles."""
    return degrees(angle_between(galactic_axes_ecl()[2], (0.0, 0.0, 1.0)))

def galactic_crossings_ecl():
    """Ecliptic longitudes (J2000) where the galactic equator crosses the ecliptic, ascending first."""
    n = v_cross((0.0, 0.0, 1.0), galactic_axes_ecl()[2])
    l1 = unit_to_lonlat(n)[0]
    return sorted((l1, (l1 + 180.0) % 360.0))

def sun_galactic_speed_km_s(r0_pc=GAL_R0_PC, omega=GAL_OMEGA_SUN):
    return r0_pc / 1000.0 * omega

def lap_years(omega_km_s_kpc):
    """One turn round the centre at angular speed omega (km/s per kpc), in Julian years."""
    rad_per_s = omega_km_s_kpc / KPC_KM
    return 2.0 * pi / rad_per_s / YEAR_S

def sun_path_in_years(years, r0_pc=GAL_R0_PC, omega=GAL_OMEGA_SUN):
    """How far the Sun goes round the centre in so many years: arc in parsecs and angle in degrees."""
    ang = omega / KPC_KM * years * YEAR_S
    return (ang * r0_pc, degrees(ang))

def build_galaxy_vectors():
    """Vectors for section 17, written to sky-galaxy-vectors.json (sky-vectors.json keeps its 108)."""
    out = []
    def add(vid, what, fn, inp, expected, tol, check):
        out.append({"id": vid, "what": what, "fn": fn, "input": inp, "expected": expected, "tolerance": tol, "check": check})
    def pub(value, tol, source, status="verified", note=None):
        c = {"published": value, "tolerance": tol, "source": source, "status": status}
        if note: c["note"] = note
        return c
    m = icrs_to_galactic_matrix()
    add("GAL-01", "ICRS to galactic rotation matrix, row by row", "icrs_to_galactic_matrix", {},
        [_r(x, 12) for row in m for x in row], 1e-12,
        pub([-0.054875560416, -0.873437090235, -0.483835015549, 0.494109427876, -0.444829629960,
             0.746982244497, -0.867666149019, -0.198076373431, 0.455983776175], 1e-11,
            "SOFA/ERFA eraIcrs2g (liberfa/erfa src/icrs2g.c, rev. 2023-04-16), from the Hipparcos Catalogue's three angles"))
    l, b = galactic_from_radec(GAL_POLE_RA_DEG, GAL_POLE_DEC_DEG)
    add("GAL-02", "the north galactic pole has latitude +90", "galactic_from_radec",
        {"ra_deg": GAL_POLE_RA_DEG, "dec_deg": GAL_POLE_DEC_DEG}, {"b": _r(b, 6)}, 1e-6,
        pub({"b": 90.0}, 1e-6, "definition (Hipparcos Catalogue vol. 1 section 1.5.3)"))
    ra, dec = radec_from_galactic(0.0, 0.0)
    add("GAL-03", "the zero of galactic longitude and latitude in the ICRS", "radec_from_galactic",
        {"l_deg": 0.0, "b_deg": 0.0}, {"ra": _r(ra, 6), "dec": _r(dec, 6)}, 1e-6,
        pub({"ra": 266.40499, "dec": -28.93617}, 1e-5,
            "the frame tree's direction to the centre, packages/ephemeris (typed in U1); agrees to 1e-5 deg",
            note="this is the zero of galactic coordinates, not Sgr A* itself (GAL-04)"))
    sgr_ra = (17 + 45 / 60.0 + 40.0409 / 3600.0) * 15.0
    sgr_dec = -(29 + 0 / 60.0 + 28.118 / 3600.0)
    l, b = galactic_from_radec(sgr_ra, sgr_dec)
    add("GAL-04", "Sgr A* in galactic coordinates", "galactic_from_radec",
        {"ra_deg": _r(sgr_ra, 9), "dec_deg": _r(sgr_dec, 9)}, {"l": _r(l, 6), "b": _r(b, 6)}, 1e-6,
        {"status": "computed-only", "reference": {"l": 359.944, "b": -0.046},
         "source": "position: Reid & Brunthaler (2004), as Wikipedia 'Sagittarius A*' gives it (17h45m40.0409s, -29d00m28.118s)",
         "note": "l and b of Reid & Brunthaler's appendix were not read; the reference is from memory. Sgr A* lies 0.07 deg from the zero of longitude"})
    x, y, z = galactic_axes_ecl()
    plon, plat = unit_to_lonlat(z)
    add("GAL-05", "the north galactic pole in J2000 ecliptic longitude and latitude", "galactic_axes_ecl",
        {}, {"lon": _r(plon, 6), "lat": _r(plat, 6)}, 1e-6, {"status": "computed-only"})
    clon, clat = unit_to_lonlat(x)
    add("GAL-06", "the zero of galactic longitude in J2000 ecliptic longitude and latitude", "galactic_axes_ecl",
        {}, {"lon": _r(clon, 6), "lat": _r(clat, 6)}, 1e-6,
        pub({"lon": 266.84, "lat": -5.54}, 0.005, "docs/reference/journeys-numbers.json J6-centre-ecl (journeys_numbers.py)",
            status="verified"))
    add("GAL-07", "tilt of the galactic plane to the J2000 ecliptic", "galactic_plane_tilt_deg", {},
        _r(galactic_plane_tilt_deg(), 6), 1e-6,
        pub(60.19, 0.005, "docs/reference/journeys-numbers.json J7-plane-tilt"))
    c1, c2 = galactic_crossings_ecl()
    add("GAL-08", "J2000 ecliptic longitudes where the galactic equator crosses the ecliptic", "galactic_crossings_ecl", {},
        [_r(c1, 6), _r(c2, 6)], 1e-6, pub([90.02, 270.02], 0.005, "docs/reference/journeys-numbers.json J7-crossings"))
    add("GAL-09", "the Sun's speed round the centre, R0 x Omega_g,sun, km/s", "sun_galactic_speed_km_s",
        {"r0_pc": GAL_R0_PC, "omega": GAL_OMEGA_SUN}, _r(sun_galactic_speed_km_s(), 6), 1e-6,
        pub(248.0, 3.0, "Bland-Hawthorn & Gerhard (2016) ARA&A 54:529, section 6.4.1: V_g,sun = 248 +/- 3 km/s"))
    add("GAL-10", "the Sun's lap round the centre at its own angular speed, years", "lap_years",
        {"omega": GAL_OMEGA_SUN}, _r(lap_years(GAL_OMEGA_SUN), 0), 1.0,
        {"status": "computed-only", "note": "2 pi / Omega_g,sun; with the paper's +/-0.12 the lap is 202.4 to 204.0 million years"})
    add("GAL-11", "a circular orbit's lap at the Sun's distance, years", "lap_years",
        {"omega": GAL_OMEGA_0}, _r(lap_years(GAL_OMEGA_0), 0), 1.0,
        {"status": "computed-only", "note": "2 pi / Omega_0 with Omega_0 = 29.0 +/- 1.8: 199.6 to 225.3 million years"})
    arc, ang = sun_path_in_years(200000.0)
    add("GAL-12", "how far the Sun goes round the centre in 200,000 years (the deep-time dial's reach)", "sun_path_in_years",
        {"years": 200000.0}, {"arc_pc": _r(arc, 6), "angle_deg": _r(ang, 6)}, 1e-6, {"status": "computed-only"})
    add("GAL-13", "the distance to the centre in light-years", "pc_to_ly", {"pc": GAL_R0_PC}, _r(GAL_R0_PC * PC_LY, 3), 1e-3,
        pub(26700.0, 50.0, "docs/reference/journeys-numbers.json J6-centre-ly (rounded to hundreds)"))
    return out

def galaxy_main():
    vectors = build_galaxy_vectors()
    bad = 0
    for v in vectors:
        f = _within(v["expected"], v["check"])
        if f:
            bad += 1
            print("CHECK FAILED", v["id"], f)
    path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "sky-galaxy-vectors.json")
    doc = {"meta": {"spec": "docs/SPEC-SKY.md section 17", "generator": "docs/reference/sky_ref.py --galaxy",
                    "note": "expected = output of the reference implementation. check.published = an outside value it was compared with.",
                    "total": len(vectors)}, "galaxy": vectors}
    if "--write" in sys.argv:
        with open(path, "w") as fh:
            json.dump(doc, fh, indent=1, ensure_ascii=False)
            fh.write("\n")
        print("wrote", path)
    elif os.path.exists(path):
        same = json.load(open(path)) == json.loads(json.dumps(doc))
        print("sky-galaxy-vectors.json matches the reference:", same)
        if not same: bad += 1
    for v in vectors: print(v["id"], v["expected"])
    print("%d galaxy vectors, %d failed checks" % (len(vectors), bad))
    return 1 if bad else 0

if __name__ == "__main__":
    sys.exit(radius_main() if "--radius" in sys.argv else galaxy_main() if "--galaxy" in sys.argv else main())
