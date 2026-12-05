/**
 * Galaxy rotation curves: visible matter, dark-matter halos and MOND.
 * Units: radius in kpc, speed in km/s, mass in solar masses.
 */
import { C, G, G_GAL, KPC, M_SUN } from './constants';
import { i0e, i1e, k0e, k1e } from './bessel';

/** Hubble constant used for halo definitions (Planck 2018), km/s/Mpc. */
export const H0 = 67.7;
/** Critical density of the Universe for H0, M_sun / kpc^3 (≈127). */
export const RHO_CRIT = (3 * (H0 / 1000) ** 2) / (8 * Math.PI * G_GAL);
/** MOND acceleration scale a0, m/s^2 (Milgrom; McGaugh et al. 2016 fit 1.2e-10). */
export const A0_MOND = 1.2e-10;

/** Hernquist bulge: v = sqrt(G M r) / (r + a). */
export function vHernquist(r: number, M: number, a: number): number {
  return Math.sqrt(G_GAL * M * r) / (r + a);
}

/**
 * Razor-thin exponential disc (Freeman 1970):
 * v² = 4πGΣ0 Rd y² [I0(y)K0(y) − I1(y)K1(y)], y = R / 2Rd, Σ0 = Md / 2πRd².
 */
export function vExpDisk(r: number, Md: number, Rd: number): number {
  if (r <= 0) return 0;
  const y = r / (2 * Rd);
  const sigma0 = Md / (2 * Math.PI * Rd * Rd);
  const v2 =
    4 *
    Math.PI *
    G_GAL *
    sigma0 *
    Rd *
    y *
    y *
    (i0e(y) * k0e(y) - i1e(y) * k1e(y));
  return Math.sqrt(Math.max(v2, 0));
}

export interface NfwHalo {
  /** virial mass inside r200, M_sun */
  m200: number;
  /** concentration r200 / rs */
  c: number;
}

/** Radius inside which the mean density is 200× critical (kpc). */
export const r200 = (m200: number): number =>
  Math.cbrt((3 * m200) / (4 * Math.PI * 200 * RHO_CRIT));

/** NFW halo mass inside r (M_sun). */
export function massNfw(r: number, h: NfwHalo): number {
  const rs = r200(h.m200) / h.c;
  const f = (x: number) => Math.log(1 + x) - x / (1 + x);
  return (h.m200 * f(r / rs)) / f(h.c);
}

/** NFW circular velocity (km/s). */
export const vNfw = (r: number, h: NfwHalo): number =>
  r <= 0 ? 0 : Math.sqrt((G_GAL * massNfw(r, h)) / r);

/** Cored isothermal halo: v = v∞ sqrt(1 − (rc/r) atan(r/rc)). */
export const vIsothermal = (r: number, vInf: number, rc: number): number =>
  r <= 0 ? 0 : vInf * Math.sqrt(1 - (rc / r) * Math.atan(r / rc));

/**
 * MOND with the "simple" interpolating function μ(x) = x / (1 + x):
 * g = gN/2 + sqrt(gN²/4 + gN a0). Takes the Newtonian speed of the visible matter.
 */
export function vMond(r: number, vNewton: number, a0 = A0_MOND): number {
  if (r <= 0) return 0;
  const rm = r * KPC,
    vn = vNewton * 1000;
  const gN = (vn * vn) / rm;
  const g = gN / 2 + Math.sqrt((gN * gN) / 4 + gN * a0);
  return Math.sqrt(g * rm) / 1000;
}

export interface GalaxyModel {
  name: string;
  bulge?: { M: number; a: number };
  disk: { M: number; Rd: number };
  gas?: { M: number; Rd: number };
  halo: NfwHalo;
  /** radius range to plot, kpc */
  rMax: number;
}

/** Quadrature sum of components: v² = Σ vᵢ². */
export const addInQuadrature = (...v: number[]): number =>
  Math.sqrt(v.reduce((s, x) => s + x * x, 0));

export interface RotationPoint {
  r: number;
  bulge: number;
  disk: number;
  gas: number;
  visible: number;
  halo: number;
  total: number;
  mond: number;
  /** fraction of mass inside r that is dark */
  darkFraction: number;
}

export function rotationCurve(
  g: GalaxyModel,
  n = 120,
  haloScale = 1,
): RotationPoint[] {
  const out: RotationPoint[] = [];
  for (let i = 1; i <= n; i++) {
    const r = (g.rMax * i) / n;
    const bulge = g.bulge ? vHernquist(r, g.bulge.M, g.bulge.a) : 0;
    const disk = vExpDisk(r, g.disk.M, g.disk.Rd);
    const gas = g.gas ? vExpDisk(r, g.gas.M, g.gas.Rd) : 0;
    const visible = addInQuadrature(bulge, disk, gas);
    const halo =
      haloScale > 0
        ? vNfw(r, { m200: g.halo.m200 * haloScale, c: g.halo.c })
        : 0;
    const total = addInQuadrature(visible, halo);
    out.push({
      r,
      bulge,
      disk,
      gas,
      visible,
      halo,
      total,
      mond: vMond(r, visible),
      darkFraction: total > 0 ? (halo * halo) / (total * total) : 0,
    });
  }
  return out;
}

/**
 * Milky Way circular speed measured from ~23,000 red giants with Gaia and APOGEE
 * (Eilers et al. 2019, ApJ 871, 120): v = 229.0 − 1.7 (R − 8.122) km/s, valid 5–25 kpc,
 * systematic uncertainty about 2–5%.
 */
export const milkyWayEilers2019 = (r: number): number =>
  229.0 - 1.7 * (r - 8.122);

/** Einstein radius of a point lens (radians). Distances in metres, mass in kg. */
export function einsteinRadius(
  mass: number,
  dLens: number,
  dSource: number,
): number {
  const dLs = dSource - dLens;
  return Math.sqrt(((4 * G * mass) / (C * C)) * (dLs / (dLens * dSource)));
}

/** Point-lens equation: source angle β for image angle θ (same units as θE). */
export const lensSourceAngle = (theta: number, thetaE: number): number =>
  theta - (thetaE * thetaE) / theta;

/** The two image positions and total magnification for a source at angle β. */
export function pointLensImages(beta: number, thetaE: number) {
  const s = Math.sqrt(beta * beta + 4 * thetaE * thetaE);
  const u = Math.abs(beta) / thetaE;
  const mu = u > 0 ? (u * u + 2) / (u * Math.sqrt(u * u + 4)) : Infinity;
  return {
    thetaPlus: (beta + s) / 2,
    thetaMinus: (beta - s) / 2,
    magnification: mu,
  };
}

/** Planck 2018 (TT,TE,EE+lowE+lensing) energy budget of today's Universe. */
export const COSMIC_BUDGET = {
  darkEnergy: 0.6847,
  darkMatter: 0.2607,
  ordinaryMatter: 0.0493,
} as const;

/** Mass in M_sun from kg. */
export const toSolarMasses = (kg: number) => kg / M_SUN;
