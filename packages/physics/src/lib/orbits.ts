import { DAY, G0 } from './constants';

/** Vis-viva: speed at distance r on an orbit of semi-major axis a around μ = GM (m/s). */
export const visViva = (mu: number, r: number, a: number): number =>
  Math.sqrt(mu * (2 / r - 1 / a));

/** Solve Kepler's equation M = E − e sin E for E (radians), Newton's method. */
export function solveKepler(M: number, e: number, tol = 1e-12): number {
  let E = e < 0.8 ? M : Math.PI;
  for (let i = 0; i < 50; i++) {
    const d = (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
    E -= d;
    if (Math.abs(d) < tol) break;
  }
  return E;
}

/** Position in the orbital plane (m) for mean anomaly M. Periapsis on +x. */
export function orbitPosition(
  a: number,
  e: number,
  M: number,
): { x: number; y: number; r: number; nu: number } {
  const E = solveKepler(M, e);
  const x = a * (Math.cos(E) - e);
  const y = a * Math.sqrt(1 - e * e) * Math.sin(E);
  return { x, y, r: Math.hypot(x, y), nu: Math.atan2(y, x) };
}

export interface Hohmann {
  /** first burn (m/s) */
  dv1: number;
  /** second burn (m/s) */
  dv2: number;
  dvTotal: number;
  /** time of flight (s) — half the transfer ellipse */
  tof: number;
  /** semi-major axis of the transfer ellipse (m) */
  aTransfer: number;
  /**
   * Angle the target must lead the departure body by at launch (radians),
   * so the two meet at the far end of the transfer.
   */
  phaseAngle: number;
}

/** Hohmann transfer between circular coplanar orbits r1 → r2 around μ. */
export function hohmann(mu: number, r1: number, r2: number): Hohmann {
  const a = (r1 + r2) / 2;
  const v1 = Math.sqrt(mu / r1),
    v2 = Math.sqrt(mu / r2);
  const vp = visViva(mu, r1, a),
    va = visViva(mu, r2, a);
  const dv1 = Math.abs(vp - v1),
    dv2 = Math.abs(v2 - va);
  const tof = Math.PI * Math.sqrt((a * a * a) / mu);
  const n2 = Math.sqrt(mu / (r2 * r2 * r2));
  let phase = Math.PI - n2 * tof;
  phase = (((phase % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI)) - Math.PI;
  return { dv1, dv2, dvTotal: dv1 + dv2, tof, aTransfer: a, phaseAngle: phase };
}

/** Synodic period: how often the same planet alignment repeats (s). */
export const synodicPeriod = (p1: number, p2: number): number =>
  Math.abs(1 / (1 / p1 - 1 / p2));

/**
 * Speed needed at periapsis radius rp to leave with hyperbolic excess speed vinf
 * (patched conics), and the burn from a circular parking orbit there.
 */
export function departureBurn(mu: number, rp: number, vinf: number) {
  const vp = Math.sqrt(vinf * vinf + (2 * mu) / rp);
  return { vPeriapsis: vp, dv: vp - Math.sqrt(mu / rp) };
}

/** Tsiolkovsky rocket equation: Δv = Isp g0 ln(m0 / mf) (m/s). */
export const rocketDeltaV = (isp: number, m0: number, mf: number): number =>
  isp * G0 * Math.log(m0 / mf);

/** Mass ratio m0/mf needed for Δv at a given Isp. */
export const massRatio = (dv: number, isp: number): number =>
  Math.exp(dv / (isp * G0));

export const secondsToDays = (s: number): number => s / DAY;
