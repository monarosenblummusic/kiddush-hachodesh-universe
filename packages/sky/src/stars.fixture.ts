/**
 * Catalogue rows the U3 vectors name (docs/reference/sky_ref.py STARS, copied by script).
 * Sources as in sky_ref.py: HYG v4.1, except Barnard's Star (see its source field).
 */
export type StarRow = {
  readonly source: string;
  readonly hip: string;
  readonly ra_deg: number;
  readonly dec_deg: number;
  readonly dist_pc: number;
  readonly pmra: number;
  readonly pmdec: number;
  readonly rv: number;
  readonly mag: number;
  readonly absmag: number;
  readonly ci: number;
  readonly epoch: number;
};

export const REF_STARS: Readonly<Record<string, StarRow>> = {
  "Sol": {
    "source": "HYG v4.1",
    "hip": "",
    "ra_deg": 0.0,
    "dec_deg": 0.0,
    "dist_pc": 0.0,
    "pmra": 0.0,
    "pmdec": 0.0,
    "rv": 0.0,
    "mag": -26.7,
    "absmag": 4.85,
    "ci": 0.656,
    "epoch": 2000.0
  },
  "Polaris": {
    "source": "HYG v4.1",
    "hip": "11767",
    "ra_deg": 37.94625,
    "dec_deg": 89.264109,
    "dist_pc": 132.626,
    "pmra": 44.22,
    "pmdec": -11.74,
    "rv": -17.0,
    "mag": 1.97,
    "absmag": -3.643,
    "ci": 0.636,
    "epoch": 2000.0
  },
  "Betelgeuse": {
    "source": "HYG v4.1",
    "hip": "27989",
    "ra_deg": 88.792935,
    "dec_deg": 7.407063,
    "dist_pc": 152.6718,
    "pmra": 27.33,
    "pmdec": 10.86,
    "rv": 21.0,
    "mag": 0.45,
    "absmag": -5.469,
    "ci": 1.5,
    "epoch": 2000.0
  },
  "Sirius": {
    "source": "HYG v4.1",
    "hip": "32349",
    "ra_deg": 101.287215,
    "dec_deg": -16.716116,
    "dist_pc": 2.6371,
    "pmra": -546.01,
    "pmdec": -1223.08,
    "rv": -9.4,
    "mag": -1.44,
    "absmag": 1.454,
    "ci": 0.009,
    "epoch": 2000.0
  },
  "Dubhe": {
    "source": "HYG v4.1",
    "hip": "54061",
    "ra_deg": 165.932325,
    "dec_deg": 61.751033,
    "dist_pc": 37.679,
    "pmra": -136.46,
    "pmdec": -35.25,
    "rv": -9.0,
    "mag": 1.81,
    "absmag": -1.07,
    "ci": 1.061,
    "epoch": 2000.0
  },
  "Alkaid": {
    "source": "HYG v4.1",
    "hip": "67301",
    "ra_deg": 206.88531,
    "dec_deg": 49.313265,
    "dist_pc": 31.8674,
    "pmra": -121.23,
    "pmdec": -15.56,
    "rv": -11.0,
    "mag": 1.85,
    "absmag": -0.667,
    "ci": -0.099,
    "epoch": 2000.0
  },
  "Thuban": {
    "source": "HYG v4.1",
    "hip": "68756",
    "ra_deg": 211.097475,
    "dec_deg": 64.37585,
    "dist_pc": 92.9368,
    "pmra": -56.52,
    "pmdec": 17.19,
    "rv": -13.0,
    "mag": 3.67,
    "absmag": -1.171,
    "ci": -0.049,
    "epoch": 2000.0
  },
  "Arcturus": {
    "source": "HYG v4.1",
    "hip": "69673",
    "ra_deg": 213.91545,
    "dec_deg": 19.18241,
    "dist_pc": 11.2575,
    "pmra": -1093.45,
    "pmdec": -1999.4,
    "rv": -5.0,
    "mag": -0.05,
    "absmag": -0.307,
    "ci": 1.239,
    "epoch": 2000.0
  },
  "Rigil Kentaurus": {
    "source": "HYG v4.1",
    "hip": "71683",
    "ra_deg": 219.911475,
    "dec_deg": -60.833976,
    "dist_pc": 1.3248,
    "pmra": -3678.19,
    "pmdec": 481.84,
    "rv": -26.2,
    "mag": -0.01,
    "absmag": 4.379,
    "ci": 0.71,
    "epoch": 2000.0
  },
  "Barnard's Star": {
    "source": "position HYG v4.1; parallax, proper motion, radial velocity Gaia DR3 as quoted in Wikipedia 'Barnard's Star'",
    "hip": "87937",
    "ra_deg": 269.45208,
    "dec_deg": 4.693388,
    "dist_pc": 1.828234,
    "pmra": -801.551,
    "pmdec": 10362.394,
    "rv": -110.47,
    "mag": 9.54,
    "absmag": 13.235,
    "ci": 1.57,
    "epoch": 2000.0
  },
  "Vega": {
    "source": "HYG v4.1",
    "hip": "91262",
    "ra_deg": 279.2346,
    "dec_deg": 38.783692,
    "dist_pc": 7.6787,
    "pmra": 201.02,
    "pmdec": 287.46,
    "rv": -12.1,
    "mag": 0.03,
    "absmag": 0.604,
    "ci": -0.001,
    "epoch": 2000.0
  }
};
