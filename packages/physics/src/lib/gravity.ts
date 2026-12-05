import { C, DAY, G, GM_EARTH, R_EARTH } from './constants';

/** Surface gravity g = GM / R^2 (m/s^2). */
export const surfaceGravity = (mass: number, radius: number): number =>
  (G * mass) / (radius * radius);

/** Escape velocity v = sqrt(2GM / r) (m/s). */
export const escapeVelocity = (mass: number, r: number): number =>
  Math.sqrt((2 * G * mass) / r);

/** Speed of a circular orbit of radius r (m/s). */
export const circularVelocity = (mass: number, r: number): number =>
  Math.sqrt((G * mass) / r);

/** Kepler's third law: period of an orbit with semi-major axis a around mass M (s). */
export const orbitalPeriod = (a: number, mass: number): number =>
  2 * Math.PI * Math.sqrt((a * a * a) / (G * mass));

/** Height reached by a jump with take-off speed v0, no air (m). */
export const jumpHeight = (v0: number, g: number): number =>
  (v0 * v0) / (2 * g);

/** Time to fall height h from rest, no air (s). */
export const fallTime = (h: number, g: number): number =>
  Math.sqrt((2 * h) / g);

/** Speed after falling height h from rest, no air (m/s). */
export const impactSpeed = (h: number, g: number): number =>
  Math.sqrt(2 * g * h);

/**
 * Period of a frictionless fall through a straight tunnel through a uniform-density body.
 * Independent of the tunnel's chord: T = 2π sqrt(R^3 / GM).
 */
export const gravityTrainPeriod = (mass: number, radius: number): number =>
  2 * Math.PI * Math.sqrt((radius * radius * radius) / (G * mass));

/** Hill sphere radius of a body of mass m orbiting mass M at distance a (m). */
export const hillRadius = (a: number, m: number, M: number, e = 0): number =>
  a * (1 - e) * Math.cbrt(m / (3 * M));

/** Fluid-body Roche limit d ≈ 2.44 R_primary (ρ_primary/ρ_satellite)^(1/3) (m). */
export const rocheLimitFluid = (
  rPrimary: number,
  rhoPrimary: number,
  rhoSatellite: number,
): number => 2.44 * rPrimary * Math.cbrt(rhoPrimary / rhoSatellite);

/**
 * Tidal (stretching) acceleration across a length L at distance r from mass M,
 * first-order: Δa = 2GML / r^3 (m/s^2).
 */
export const tidalAcceleration = (
  mass: number,
  r: number,
  length: number,
): number => (2 * G * mass * length) / (r * r * r);

/** Schwarzschild radius r_s = 2GM / c^2 (m). */
export const schwarzschildRadius = (mass: number): number =>
  (2 * G * mass) / (C * C);

/**
 * Gravitational time dilation for a static clock at radius r outside a
 * non-rotating mass: dτ/dt = sqrt(1 - r_s / r).
 */
export const clockRate = (mass: number, r: number): number => {
  const rs = schwarzschildRadius(mass);
  return r <= rs ? 0 : Math.sqrt(1 - rs / r);
};

/** Mean density of a sphere (kg/m^3). */
export const meanDensity = (mass: number, radius: number): number =>
  mass / ((4 / 3) * Math.PI * radius ** 3);

/**
 * How much faster a clock in a circular orbit of radius r ticks than one on
 * the Earth's equator, in seconds per day (weak-field approximation).
 * Positive = orbit clock runs fast. GPS (r ≈ 26,560 km) gives about +38 μs/day.
 */
export function orbitClockDrift(
  r: number,
  gm = GM_EARTH,
  rSurface = R_EARTH,
  surfaceSpeed = 465.1,
) {
  const c2 = C * C;
  const v2 = gm / r;
  const gravitational = (gm / c2) * (1 / rSurface - 1 / r);
  const velocity = -(v2 - surfaceSpeed * surfaceSpeed) / (2 * c2);
  return {
    gravitational: gravitational * DAY,
    velocity: velocity * DAY,
    total: (gravitational + velocity) * DAY,
  };
}
