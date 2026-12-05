/**
 * Antimatter: annihilation energy, pair production and particle tracks.
 */
import {
  C,
  ELECTRON_MASS,
  ELEMENTARY_CHARGE,
  KILOTON_J,
  MEV,
  TNT_J_PER_KG,
} from './constants';

/** Rest energy of an electron or positron, MeV (0.511). */
export const ELECTRON_REST_MEV = (ELECTRON_MASS * C * C) / MEV;

/** Minimum photon energy to make an electron–positron pair near a nucleus, MeV (1.022). */
export const PAIR_THRESHOLD_MEV = 2 * ELECTRON_REST_MEV;

/** Minimum photon energy for pair production in the field of an electron (triplet), MeV (2.044). */
export const TRIPLET_THRESHOLD_MEV = 4 * ELECTRON_REST_MEV;

/**
 * Energy from annihilating `antimatterKg` of antimatter with the same mass of matter:
 * E = 2 m c² (J).
 */
export const annihilationEnergy = (antimatterKg: number): number =>
  2 * antimatterKg * C * C;

/** Energy as kilograms of TNT. */
export const tntKg = (joules: number): number => joules / TNT_J_PER_KG;

/** Energy in kilotons of TNT. */
export const kilotons = (joules: number): number => joules / KILOTON_J;

/**
 * Fraction of fuel mass turned into energy, per process.
 * Chemical: TNT (4.184 MJ/kg). Fission: U-235, ~200 MeV per 235 u (≈8.2e13 J/kg).
 * Fusion: D–T, 17.6 MeV per 5 u (≈3.4e14 J/kg). Annihilation: all of the rest mass,
 * though in proton–antiproton annihilation roughly half ends up in neutrinos
 * from pion decay, which escape.
 */
export const MASS_ENERGY_EFFICIENCY = {
  chemical: TNT_J_PER_KG / (C * C),
  fission: 8.2e13 / (C * C),
  fusion: 3.38e14 / (C * C),
  annihilation: 1,
} as const;

/** Positronium lifetimes in vacuum (s). */
export const POSITRONIUM = {
  paraLifetime: 125e-12,
  orthoLifetime: 142e-9,
} as const;

/**
 * Baryon asymmetry: baryons per photon today, η ≈ 6.1e-10 (Planck 2018 / BBN).
 * Roughly one extra matter particle survived for every billion matter–antimatter pairs.
 */
export const BARYON_TO_PHOTON = 6.1e-10;

/** Gyro-radius of a charged particle in a magnetic field: r = p / (|q| B) (m). p in MeV/c. */
export function gyroRadius(pMeV: number, bTesla: number, charge = 1): number {
  const p = (pMeV * MEV) / C;
  return p / (Math.abs(charge) * ELEMENTARY_CHARGE * bTesla);
}

/** Photon energies from an electron–positron annihilation at rest (2 × 0.511 MeV, back to back). */
export const annihilationPhotonsAtRest = (): [number, number] => [
  ELECTRON_REST_MEV,
  ELECTRON_REST_MEV,
];

/** Rest energies, MeV. */
export const REST_MEV = {
  electron: ELECTRON_REST_MEV,
  muon: 105.658,
  pion: 139.57,
  proton: 938.272,
} as const;

/**
 * Trace a charged particle through a uniform magnetic field B (pointing into
 * the screen) in a medium where it loses energy at a constant rate, like a
 * bubble chamber filled with liquid hydrogen (≈0.28 MeV/cm for fast particles).
 * Curvature: 1/r = 0.29979 · B[T] / p[MeV/c] per mm. Positive charges turn
 * counter-clockwise (in a y-up frame), negative ones clockwise.
 * Returns points in millimetres and the momentum left at the end.
 */
export function traceParticle(o: {
  x: number;
  y: number;
  angle: number;
  pMeV: number;
  charge: number;
  massMeV: number;
  bTesla: number;
  dEdxMeVPerMm?: number;
  stepMm?: number;
  maxLengthMm?: number;
}): { pts: Array<[number, number]>; pEnd: number; angleEnd: number } {
  const ds = o.stepMm ?? 0.5,
    loss = o.dEdxMeVPerMm ?? 0.028,
    max = o.maxLengthMm ?? 4000;
  let { x, y, angle } = o,
    p = o.pMeV;
  let E = Math.sqrt(p * p + o.massMeV * o.massMeV);
  const pts: Array<[number, number]> = [[x, y]];
  for (let s = 0; s < max; s += ds) {
    angle += (o.charge * 0.29979 * o.bTesla * ds) / p;
    x += Math.cos(angle) * ds;
    y += Math.sin(angle) * ds;
    pts.push([x, y]);
    E -= loss * ds;
    if (E <= o.massMeV * 1.0005) {
      p = 0;
      break;
    }
    p = Math.sqrt(E * E - o.massMeV * o.massMeV);
  }
  return { pts, pEnd: p, angleEnd: angle };
}
