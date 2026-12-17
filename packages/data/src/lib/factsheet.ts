/**
 * NASA Planetary Fact Sheet — metric values exactly as published.
 * Source: https://nssdc.gsfc.nasa.gov/planetary/factsheet/ (NSSDCA, checked 2026-12-17).
 * Moon orbital values are about Earth, not the Sun. Negative rotation = retrograde.
 */
export interface PlanetFacts {
  /** 10^24 kg */
  mass: number;
  /** km */
  diameter: number;
  /** kg/m^3 */
  density: number;
  /** m/s^2 */
  gravity: number;
  /** km/s */
  escapeVelocity: number;
  /** hours (sidereal) */
  rotationPeriod: number;
  /** hours (solar day) */
  lengthOfDay: number;
  /** 10^6 km (Moon: from Earth) */
  distance: number;
  perihelion: number;
  aphelion: number;
  /** days */
  orbitalPeriod: number;
  /** km/s */
  orbitalVelocity: number;
  /** degrees */
  orbitalInclination: number;
  orbitalEccentricity: number;
  /** degrees */
  obliquity: number;
  /** °C */
  meanTemperature: number;
  /** bar; null = no solid surface (unknown) */
  surfacePressure: number | null;
  moons: number;
  rings: boolean;
}

export const FACT_SHEET_URL = 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/';

export const FACT_SHEET: Record<string, PlanetFacts> = {
  mercury: { mass: 0.33, diameter: 4879, density: 5429, gravity: 3.7, escapeVelocity: 4.3, rotationPeriod: 1407.6, lengthOfDay: 4222.6, distance: 57.9, perihelion: 46.0, aphelion: 69.8, orbitalPeriod: 88.0, orbitalVelocity: 47.4, orbitalInclination: 7.0, orbitalEccentricity: 0.206, obliquity: 0.034, meanTemperature: 167, surfacePressure: 0, moons: 0, rings: false },
  venus: { mass: 4.87, diameter: 12104, density: 5243, gravity: 8.9, escapeVelocity: 10.4, rotationPeriod: -5832.5, lengthOfDay: 2802.0, distance: 108.2, perihelion: 107.5, aphelion: 108.9, orbitalPeriod: 224.7, orbitalVelocity: 35.0, orbitalInclination: 3.4, orbitalEccentricity: 0.007, obliquity: 177.4, meanTemperature: 464, surfacePressure: 92, moons: 0, rings: false },
  earth: { mass: 5.97, diameter: 12756, density: 5514, gravity: 9.8, escapeVelocity: 11.2, rotationPeriod: 23.9, lengthOfDay: 24.0, distance: 149.6, perihelion: 147.1, aphelion: 152.1, orbitalPeriod: 365.2, orbitalVelocity: 29.8, orbitalInclination: 0.0, orbitalEccentricity: 0.017, obliquity: 23.4, meanTemperature: 15, surfacePressure: 1, moons: 1, rings: false },
  moon: { mass: 0.073, diameter: 3475, density: 3340, gravity: 1.6, escapeVelocity: 2.4, rotationPeriod: 655.7, lengthOfDay: 708.7, distance: 0.384, perihelion: 0.363, aphelion: 0.406, orbitalPeriod: 27.3, orbitalVelocity: 1.0, orbitalInclination: 5.1, orbitalEccentricity: 0.055, obliquity: 6.7, meanTemperature: -20, surfacePressure: 0, moons: 0, rings: false },
  mars: { mass: 0.642, diameter: 6792, density: 3934, gravity: 3.7, escapeVelocity: 5.0, rotationPeriod: 24.6, lengthOfDay: 24.7, distance: 228.0, perihelion: 206.7, aphelion: 249.3, orbitalPeriod: 687.0, orbitalVelocity: 24.1, orbitalInclination: 1.8, orbitalEccentricity: 0.094, obliquity: 25.2, meanTemperature: -65, surfacePressure: 0.01, moons: 2, rings: false },
  jupiter: { mass: 1898, diameter: 142984, density: 1326, gravity: 23.1, escapeVelocity: 59.5, rotationPeriod: 9.9, lengthOfDay: 9.9, distance: 778.5, perihelion: 740.6, aphelion: 816.4, orbitalPeriod: 4331, orbitalVelocity: 13.1, orbitalInclination: 1.3, orbitalEccentricity: 0.049, obliquity: 3.1, meanTemperature: -110, surfacePressure: null, moons: 95, rings: true },
  saturn: { mass: 568, diameter: 120536, density: 687, gravity: 9.0, escapeVelocity: 35.5, rotationPeriod: 10.7, lengthOfDay: 10.7, distance: 1432.0, perihelion: 1357.6, aphelion: 1506.5, orbitalPeriod: 10747, orbitalVelocity: 9.7, orbitalInclination: 2.5, orbitalEccentricity: 0.052, obliquity: 26.7, meanTemperature: -140, surfacePressure: null, moons: 274, rings: true },
  uranus: { mass: 86.8, diameter: 51118, density: 1270, gravity: 8.7, escapeVelocity: 21.3, rotationPeriod: -17.2, lengthOfDay: 17.2, distance: 2867.0, perihelion: 2732.7, aphelion: 3001.4, orbitalPeriod: 30589, orbitalVelocity: 6.8, orbitalInclination: 0.8, orbitalEccentricity: 0.047, obliquity: 97.8, meanTemperature: -195, surfacePressure: null, moons: 28, rings: true },
  neptune: { mass: 102, diameter: 49528, density: 1638, gravity: 11.0, escapeVelocity: 23.5, rotationPeriod: 16.1, lengthOfDay: 16.1, distance: 4515.0, perihelion: 4471.1, aphelion: 4558.9, orbitalPeriod: 59800, orbitalVelocity: 5.4, orbitalInclination: 1.8, orbitalEccentricity: 0.01, obliquity: 28.3, meanTemperature: -200, surfacePressure: null, moons: 16, rings: true },
  pluto: { mass: 0.013, diameter: 2376, density: 1850, gravity: 0.6, escapeVelocity: 1.2, rotationPeriod: -153.3, lengthOfDay: 153.3, distance: 5906.4, perihelion: 4436.8, aphelion: 7375.9, orbitalPeriod: 90560, orbitalVelocity: 4.7, orbitalInclination: 17.2, orbitalEccentricity: 0.244, obliquity: 119.5, meanTemperature: -225, surfacePressure: 0.00001, moons: 5, rings: false },
};

/**
 * Major moons: mean radius (km), semi-major axis (km), sidereal period (days, negative =
 * retrograde). Values from NASA/JPL Solar System Dynamics planetary satellite tables
 * (https://ssd.jpl.nasa.gov/sats/phys_par/ and /sats/elem/).
 */
export interface MoonFacts { id: string; name: string; parent: string; radius: number; a: number; period: number; texture?: string; note?: string }

export const MAJOR_MOONS: MoonFacts[] = [
  { id: 'phobos', name: 'Phobos', parent: 'mars', radius: 11.1, a: 9376, period: 0.31891 },
  { id: 'deimos', name: 'Deimos', parent: 'mars', radius: 6.2, a: 23463, period: 1.26244 },
  { id: 'io', name: 'Io', parent: 'jupiter', radius: 1821.6, a: 421700, period: 1.769, note: 'The most volcanically active world known.' },
  { id: 'europa', name: 'Europa', parent: 'jupiter', radius: 1560.8, a: 671034, period: 3.551, note: 'A salty ocean lies under its ice shell.' },
  { id: 'ganymede', name: 'Ganymede', parent: 'jupiter', radius: 2634.1, a: 1070412, period: 7.155, note: 'The largest moon in the Solar System.' },
  { id: 'callisto', name: 'Callisto', parent: 'jupiter', radius: 2410.3, a: 1882709, period: 16.689 },
  { id: 'mimas', name: 'Mimas', parent: 'saturn', radius: 198.2, a: 185539, period: 0.942 },
  { id: 'enceladus', name: 'Enceladus', parent: 'saturn', radius: 252.1, a: 238042, period: 1.37, note: 'Jets of water vapour erupt from its south pole.' },
  { id: 'tethys', name: 'Tethys', parent: 'saturn', radius: 531.1, a: 294672, period: 1.888 },
  { id: 'dione', name: 'Dione', parent: 'saturn', radius: 561.4, a: 377415, period: 2.737 },
  { id: 'rhea', name: 'Rhea', parent: 'saturn', radius: 763.8, a: 527068, period: 4.518 },
  { id: 'titan', name: 'Titan', parent: 'saturn', radius: 2574.7, a: 1221870, period: 15.945, note: 'The only moon with a thick atmosphere, and lakes of methane.' },
  { id: 'iapetus', name: 'Iapetus', parent: 'saturn', radius: 734.5, a: 3560820, period: 79.331 },
  { id: 'miranda', name: 'Miranda', parent: 'uranus', radius: 235.8, a: 129390, period: 1.413 },
  { id: 'ariel', name: 'Ariel', parent: 'uranus', radius: 578.9, a: 191020, period: 2.52 },
  { id: 'umbriel', name: 'Umbriel', parent: 'uranus', radius: 584.7, a: 266000, period: 4.144 },
  { id: 'titania', name: 'Titania', parent: 'uranus', radius: 788.4, a: 435910, period: 8.706 },
  { id: 'oberon', name: 'Oberon', parent: 'uranus', radius: 761.4, a: 583520, period: 13.463 },
  { id: 'triton', name: 'Triton', parent: 'neptune', radius: 1353.4, a: 354759, period: -5.877, note: 'Orbits backwards — probably a captured Kuiper Belt object.' },
  { id: 'charon', name: 'Charon', parent: 'pluto', radius: 606, a: 19591, period: 6.387 },
];
