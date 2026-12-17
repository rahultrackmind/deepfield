/**
 * Solar System bodies and a few extreme objects.
 * Masses, radii, day lengths and mean temperatures: NASA Planetary Fact Sheet
 * (https://nssdc.gsfc.nasa.gov/planetary/factsheet/, checked 2026-12-17); radii are
 * mean radii from the individual NASA fact sheets.
 * Orbits: J2000 mean elements (Standish 1992 / JPL "approximate positions"),
 * a in AU, P in days, L0 = mean longitude at J2000.0 in degrees.
 */
export type BodyKind = 'star' | 'planet' | 'dwarf' | 'moon' | 'remnant';

export interface CelestialBody {
  id: string;
  name: string;
  kind: BodyKind;
  /** kg */
  mass: number;
  /** mean radius, km */
  radiusKm: number;
  color: string;
  orbit?: {
    aAU: number;
    e: number;
    periodDays: number;
    L0: number;
    parent: 'sun' | 'earth' | 'jupiter' | 'saturn';
  };
  /** length of the solar day in hours, where meaningful */
  dayHours?: number;
  /** mean surface temperature, °C, where meaningful */
  tempC?: number;
  note?: string;
}

export const SUN: CelestialBody = {
  id: 'sun',
  name: 'Sun',
  kind: 'star',
  mass: 1.98847e30,
  radiusKm: 695_700,
  color: '#ffd27a',
  tempC: 5505,
  note: 'Photosphere; you cannot stand on it.',
};

export const PLANETS: CelestialBody[] = [
  {
    id: 'mercury',
    name: 'Mercury',
    kind: 'planet',
    mass: 3.3011e23,
    radiusKm: 2439.7,
    color: '#a39d95',
    dayHours: 4222.6,
    tempC: 167,
    orbit: {
      aAU: 0.387098,
      e: 0.20563,
      periodDays: 87.969,
      L0: 252.25084,
      parent: 'sun',
    },
  },
  {
    id: 'venus',
    name: 'Venus',
    kind: 'planet',
    mass: 4.8675e24,
    radiusKm: 6051.8,
    color: '#e6c48f',
    dayHours: 2802,
    tempC: 464,
    orbit: {
      aAU: 0.723332,
      e: 0.00677,
      periodDays: 224.701,
      L0: 181.97973,
      parent: 'sun',
    },
  },
  {
    id: 'earth',
    name: 'Earth',
    kind: 'planet',
    mass: 5.9722e24,
    radiusKm: 6371.0,
    color: '#4f8fe8',
    dayHours: 24,
    tempC: 15,
    orbit: {
      aAU: 1.000001,
      e: 0.01671,
      periodDays: 365.256,
      L0: 100.46435,
      parent: 'sun',
    },
  },
  {
    id: 'mars',
    name: 'Mars',
    kind: 'planet',
    mass: 6.4171e23,
    radiusKm: 3389.5,
    color: '#d0704a',
    dayHours: 24.66,
    tempC: -65,
    orbit: {
      aAU: 1.523679,
      e: 0.0934,
      periodDays: 686.98,
      L0: 355.45332,
      parent: 'sun',
    },
  },
  {
    id: 'jupiter',
    name: 'Jupiter',
    kind: 'planet',
    mass: 1.89819e27,
    radiusKm: 69_911,
    color: '#d9b38c',
    dayHours: 9.93,
    tempC: -110,
    orbit: {
      aAU: 5.2044,
      e: 0.0489,
      periodDays: 4332.59,
      L0: 34.40438,
      parent: 'sun',
    },
    note: 'No solid surface: values at the 1-bar cloud level.',
  },
  {
    id: 'saturn',
    name: 'Saturn',
    kind: 'planet',
    mass: 5.6834e26,
    radiusKm: 58_232,
    color: '#e8d29a',
    dayHours: 10.66,
    tempC: -140,
    orbit: {
      aAU: 9.5826,
      e: 0.0565,
      periodDays: 10_759.22,
      L0: 49.94432,
      parent: 'sun',
    },
    note: 'No solid surface: values at the 1-bar cloud level.',
  },
  {
    id: 'uranus',
    name: 'Uranus',
    kind: 'planet',
    mass: 8.681e25,
    radiusKm: 25_362,
    color: '#9fd9e0',
    dayHours: 17.24,
    tempC: -195,
    orbit: {
      aAU: 19.2184,
      e: 0.0457,
      periodDays: 30_685.4,
      L0: 313.23218,
      parent: 'sun',
    },
    note: 'No solid surface: values at the 1-bar cloud level.',
  },
  {
    id: 'neptune',
    name: 'Neptune',
    kind: 'planet',
    mass: 1.02413e26,
    radiusKm: 24_622,
    color: '#5577e0',
    dayHours: 16.11,
    tempC: -200,
    orbit: {
      aAU: 30.11,
      e: 0.0113,
      periodDays: 60_189,
      L0: 304.88003,
      parent: 'sun',
    },
    note: 'No solid surface: values at the 1-bar cloud level.',
  },
];

export const SMALL_BODIES: CelestialBody[] = [
  {
    id: 'moon',
    name: 'Moon',
    kind: 'moon',
    mass: 7.342e22,
    radiusKm: 1737.4,
    color: '#c9c5bd',
    dayHours: 708.7,
    tempC: -20,
  },
  {
    id: 'io',
    name: 'Io',
    kind: 'moon',
    mass: 8.9319e22,
    radiusKm: 1821.6,
    color: '#e8d36a',
  },
  {
    id: 'europa',
    name: 'Europa',
    kind: 'moon',
    mass: 4.7998e22,
    radiusKm: 1560.8,
    color: '#d8cbb5',
  },
  {
    id: 'ganymede',
    name: 'Ganymede',
    kind: 'moon',
    mass: 1.4819e23,
    radiusKm: 2634.1,
    color: '#a89d8d',
  },
  {
    id: 'titan',
    name: 'Titan',
    kind: 'moon',
    mass: 1.3452e23,
    radiusKm: 2574.7,
    color: '#d9a44e',
    tempC: -179,
  },
  {
    id: 'pluto',
    name: 'Pluto',
    kind: 'dwarf',
    mass: 1.303e22,
    radiusKm: 1188.3,
    color: '#d9c3a8',
    tempC: -225,
    orbit: {
      aAU: 39.482,
      e: 0.2488,
      periodDays: 90_560,
      L0: 238.92881,
      parent: 'sun',
    },
  },
  {
    id: 'ceres',
    name: 'Ceres',
    kind: 'dwarf',
    mass: 9.3839e20,
    radiusKm: 469.7,
    color: '#8f8a82',
  },
];

/**
 * Compact objects. Sirius B: Bond et al. 2017 (1.018 M☉, 0.0081 R☉).
 * Neutron star: typical 1.4 M☉ and 12 km (NICER measurements give 11–13 km).
 */
export const REMNANTS: CelestialBody[] = [
  {
    id: 'sirius-b',
    name: 'Sirius B (white dwarf)',
    kind: 'remnant',
    mass: 1.018 * 1.98847e30,
    radiusKm: 0.0081 * 695_700,
    color: '#dfe8ff',
    note: 'Earth-sized star with the Sun’s mass.',
  },
  {
    id: 'neutron-star',
    name: 'Neutron star (typical)',
    kind: 'remnant',
    mass: 1.4 * 1.98847e30,
    radiusKm: 12,
    color: '#b9c8ff',
    note: 'A city-sized ball denser than an atomic nucleus.',
  },
];

export const ALL_BODIES: CelestialBody[] = [
  SUN,
  ...PLANETS,
  ...SMALL_BODIES,
  ...REMNANTS,
];

export const bodyById = (id: string): CelestialBody | undefined =>
  ALL_BODIES.find((b) => b.id === id);

/** J2000.0 epoch as a JS timestamp (2000-01-01T12:00:00Z). */
export const J2000 = Date.UTC(2000, 0, 1, 12);

/** Mean longitude (degrees, 0–360) of a body on a circular-orbit model at a date. */
export function meanLongitude(b: CelestialBody, date: Date): number {
  if (!b.orbit) return 0;
  const d = (date.getTime() - J2000) / 86_400_000;
  return (((b.orbit.L0 + (360 * d) / b.orbit.periodDays) % 360) + 360) % 360;
}

/** Black holes used in the "go there" experiments. Sgr A*: EHT 2022 (4.3 × 10⁶ M☉). */
export const BLACK_HOLES = [
  { id: 'stellar-bh', name: 'Stellar black hole (10 M☉)', massSun: 10 },
  { id: 'sgr-a', name: 'Sagittarius A* (Milky Way centre)', massSun: 4.3e6 },
  { id: 'm87', name: 'M87* (first imaged black hole)', massSun: 6.5e9 },
];
