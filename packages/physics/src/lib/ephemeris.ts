/**
 * Where things are in the Solar System at a given moment.
 *
 * Frames: heliocentric ecliptic of J2000 (x → vernal equinox, z → ecliptic north),
 * distances in AU unless stated. Accuracy is about what a planetarium needs:
 * arcminutes for the planets (1800–2050), ~0.3° for the Moon.
 *
 * Sources
 * - Planets: E. M. Standish, "Keplerian Elements for Approximate Positions of the
 *   Major Planets", JPL Solar System Dynamics, Table 1 (valid 1800 AD – 2050 AD).
 *   https://ssd.jpl.nasa.gov/planets/approx_pos.html
 * - Moon: low-precision series from the Astronomical Almanac (section D).
 * - Orientation: IAU WGCCRE report 2015 (Archinal et al. 2018), pole and prime
 *   meridian (librations and small periodic terms omitted).
 */
import { solveKepler } from './orbits';

const DEG = Math.PI / 180;
/** Julian date of J2000.0 (2000-01-01 12:00 TT). */
export const JD_J2000 = 2451545.0;
/** Obliquity of the ecliptic at J2000, degrees. */
export const OBLIQUITY_J2000 = 23.43928;

/** Julian date for a JS Date (UTC; the ~69 s TT−UTC difference is ignored). */
export const julianDate = (d: Date): number => d.getTime() / 86_400_000 + 2440587.5;

export type Vec3 = [number, number, number];

/** a [AU], e, I, L, ϖ (long. of perihelion), Ω — values at J2000 and rates per Julian century. */
type Elements = [number, number, number, number, number, number];
export const PLANET_ELEMENTS: Record<string, { at: Elements; rate: Elements }> = {
  mercury: { at: [0.38709927, 0.20563593, 7.00497902, 252.2503235, 77.45779628, 48.33076593], rate: [0.00000037, 0.00001906, -0.00594749, 149472.67411175, 0.16047689, -0.12534081] },
  venus: { at: [0.72333566, 0.00677672, 3.39467605, 181.9790995, 131.60246718, 76.67984255], rate: [0.0000039, -0.00004107, -0.0007889, 58517.81538729, 0.00268329, -0.27769418] },
  earth: { at: [1.00000261, 0.01671123, -0.00001531, 100.46457166, 102.93768193, 0], rate: [0.00000562, -0.00004392, -0.01294668, 35999.37244981, 0.32327364, 0] },
  mars: { at: [1.52371034, 0.0933941, 1.84969142, -4.55343205, -23.94362959, 49.55953891], rate: [0.00001847, 0.00007882, -0.00813131, 19140.30268499, 0.44441088, -0.29257343] },
  jupiter: { at: [5.202887, 0.04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909], rate: [-0.00011607, -0.00013253, -0.00183714, 3034.74612775, 0.21252668, 0.20469106] },
  saturn: { at: [9.53667594, 0.05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448], rate: [-0.0012506, -0.00050991, 0.00193609, 1222.49362201, -0.41897216, -0.28867794] },
  uranus: { at: [19.18916464, 0.04725744, 0.77263783, 313.23810451, 170.9542763, 74.01692503], rate: [-0.00196176, -0.00004397, -0.00242939, 428.48202785, 0.40805281, 0.04240589] },
  neptune: { at: [30.06992276, 0.00859048, 1.77004347, -55.12002969, 44.96476227, 131.78422574], rate: [0.00026291, 0.00005105, 0.00035372, 218.45945325, -0.32241464, -0.00508664] },
  pluto: { at: [39.48211675, 0.2488273, 17.14001206, 238.92903833, 224.06891629, 110.30393684], rate: [-0.00031596, 0.0000517, 0.00004818, 145.20780515, -0.04062942, -0.01183482] },
};

/** Heliocentric ecliptic J2000 position of a planet (AU). "earth" is the Earth–Moon barycentre. */
export function planetPosition(id: string, jd: number): Vec3 {
  const el = PLANET_ELEMENTS[id];
  if (!el) throw new Error(`no elements for ${id}`);
  const T = (jd - JD_J2000) / 36525;
  const [a, e, I, L, w, O] = el.at.map((v, i) => v + el.rate[i] * T);
  const om = (w - O) * DEG, Om = O * DEG, inc = I * DEG;
  let M = ((L - w) % 360) * DEG;
  if (M > Math.PI) M -= 2 * Math.PI;
  if (M < -Math.PI) M += 2 * Math.PI;
  const E = solveKepler(M, e);
  const xp = a * (Math.cos(E) - e), yp = a * Math.sqrt(1 - e * e) * Math.sin(E);
  const co = Math.cos(om), so = Math.sin(om), cO = Math.cos(Om), sO = Math.sin(Om), cI = Math.cos(inc), sI = Math.sin(inc);
  return [
    (co * cO - so * sO * cI) * xp + (-so * cO - co * sO * cI) * yp,
    (co * sO + so * cO * cI) * xp + (-so * sO + co * cO * cI) * yp,
    so * sI * xp + co * sI * yp,
  ];
}

/** Unit vector of an orbit's angular momentum (orbit normal) in the ecliptic frame. */
export function orbitNormal(id: string, jd: number): Vec3 {
  const el = PLANET_ELEMENTS[id];
  const T = (jd - JD_J2000) / 36525;
  const I = (el.at[2] + el.rate[2] * T) * DEG, O = (el.at[5] + el.rate[5] * T) * DEG;
  return [Math.sin(I) * Math.sin(O), -Math.sin(I) * Math.cos(O), Math.cos(I)];
}

/** Geocentric ecliptic position of the Moon (km), low-precision series. */
export function moonPosition(jd: number): Vec3 {
  const T = (jd - JD_J2000) / 36525;
  const s = (deg: number) => Math.sin(deg * DEG), c = (deg: number) => Math.cos(deg * DEG);
  const lam = 218.32 + 481267.881 * T + 6.29 * s(135.0 + 477198.87 * T) - 1.27 * s(259.3 - 413335.36 * T) + 0.66 * s(235.7 + 890534.22 * T) + 0.21 * s(269.9 + 954397.74 * T) - 0.19 * s(357.5 + 35999.05 * T) - 0.11 * s(186.5 + 966404.03 * T);
  const bet = 5.13 * s(93.3 + 483202.02 * T) + 0.28 * s(228.2 + 960400.89 * T) - 0.28 * s(318.3 + 6003.15 * T) - 0.17 * s(217.6 - 407332.21 * T);
  const pi = 0.9508 + 0.0518 * c(135.0 + 477198.87 * T) + 0.0095 * c(259.3 - 413335.36 * T) + 0.0078 * c(235.7 + 890534.22 * T) + 0.0028 * c(269.9 + 954397.74 * T);
  const r = 6378.14 / Math.sin(pi * DEG);
  return [r * c(bet) * c(lam), r * c(bet) * s(lam), r * s(bet)];
}

/** Greenwich mean sidereal time, degrees (IAU 1982 expression, UT ≈ UTC). */
export function gmst(jd: number): number {
  const d = jd - JD_J2000, T = d / 36525;
  const g = 280.46061837 + 360.98564736629 * d + 0.000387933 * T * T - (T * T * T) / 38710000;
  return ((g % 360) + 360) % 360;
}

/**
 * IAU rotation model: right ascension and declination of the north pole (degrees,
 * ICRF) and prime meridian angle W (degrees), with d = days and T = centuries from J2000.
 */
export const IAU_ROTATION: Record<string, (d: number, T: number) => { ra: number; dec: number; W: number }> = {
  sun: (d) => ({ ra: 286.13, dec: 63.87, W: 84.176 + 14.1844 * d }),
  mercury: (d, T) => ({ ra: 281.0103 - 0.0328 * T, dec: 61.4155 - 0.0049 * T, W: 329.5988 + 6.1385108 * d }),
  venus: (d) => ({ ra: 272.76, dec: 67.16, W: 160.2 - 1.4813688 * d }),
  // IAU measures W from the equator's ascending node (RA α+90°), so for Earth W = GMST − 90°.
  earth: (d) => ({ ra: 0, dec: 90, W: gmst(d + JD_J2000) - 90 }),
  moon: (d) => ({ ra: 269.9949, dec: 66.5392, W: 38.3213 + 13.17635815 * d }),
  mars: (d, T) => ({ ra: 317.68143 - 0.1061 * T, dec: 52.8865 - 0.0609 * T, W: 176.63 + 350.89198226 * d }),
  jupiter: (d, T) => ({ ra: 268.056595 - 0.006499 * T, dec: 64.495303 + 0.002413 * T, W: 284.95 + 870.536 * d }),
  saturn: (d, T) => ({ ra: 40.589 - 0.036 * T, dec: 83.537 - 0.004 * T, W: 38.9 + 810.7939024 * d }),
  uranus: (d) => ({ ra: 257.311, dec: -15.175, W: 203.81 - 501.1600928 * d }),
  neptune: (d) => ({ ra: 299.36, dec: 43.46, W: 249.978 + 541.1397757 * d }),
  pluto: (d) => ({ ra: 132.993, dec: -6.163, W: 302.695 + 56.3625225 * d }),
};

/** Row-major 3×3 matrix. */
export type Mat3 = [number, number, number, number, number, number, number, number, number];

const mul = (a: Mat3, b: Mat3): Mat3 => {
  const r = new Array(9).fill(0) as Mat3;
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) r[i * 3 + j] += a[i * 3 + k] * b[k * 3 + j];
  return r;
};
const rx = (t: number): Mat3 => [1, 0, 0, 0, Math.cos(t), -Math.sin(t), 0, Math.sin(t), Math.cos(t)];
const rz = (t: number): Mat3 => [Math.cos(t), -Math.sin(t), 0, Math.sin(t), Math.cos(t), 0, 0, 0, 1];
export const applyMat3 = (m: Mat3, v: Vec3): Vec3 => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];

/**
 * Rotation taking body-fixed coordinates (x → 0° longitude on the equator, z → north
 * pole, y → 90° east) to the ecliptic J2000 frame.
 */
export function bodyToEcliptic(id: string, jd: number): Mat3 {
  const f = IAU_ROTATION[id];
  if (!f) throw new Error(`no rotation model for ${id}`);
  const d = jd - JD_J2000, { ra, dec, W } = f(d, d / 36525);
  // body → ICRF: Rz(90°+α) · Rx(90°−δ) · Rz(W); ICRF → ecliptic: Rx(−ε)
  const toIcrf = mul(mul(rz((90 + ra) * DEG), rx((90 - dec) * DEG)), rz((W % 360) * DEG));
  return mul(rx(-OBLIQUITY_J2000 * DEG), toIcrf);
}

/**
 * Axial tilt: angle between a body's spin axis (right-hand rule, so retrograde
 * rotators like Venus and Uranus exceed 90°) and its orbit normal, degrees.
 */
export function obliquity(id: string, jd: number): number {
  const m = bodyToEcliptic(id, jd);
  const f = IAU_ROTATION[id];
  const spin = Math.sign(f(1, 0).W - f(0, 0).W) || 1;
  const pole: Vec3 = [m[2] * spin, m[5] * spin, m[8] * spin];
  const n = orbitNormal(id, jd);
  return Math.acos(Math.max(-1, Math.min(1, pole[0] * n[0] + pole[1] * n[1] + pole[2] * n[2]))) / DEG;
}

/** Equatorial (RA/Dec, degrees) direction converted to an ecliptic unit vector. */
export function raDecToEcliptic(raDeg: number, decDeg: number): Vec3 {
  const ra = raDeg * DEG, dec = decDeg * DEG;
  const eq: Vec3 = [Math.cos(dec) * Math.cos(ra), Math.cos(dec) * Math.sin(ra), Math.sin(dec)];
  return applyMat3(rx(-OBLIQUITY_J2000 * DEG), eq);
}

/** Body-fixed unit vector for planetographic latitude/longitude (east-positive), degrees. */
export const surfaceDirection = (latDeg: number, lonDeg: number): Vec3 => [
  Math.cos(latDeg * DEG) * Math.cos(lonDeg * DEG),
  Math.cos(latDeg * DEG) * Math.sin(lonDeg * DEG),
  Math.sin(latDeg * DEG),
];
