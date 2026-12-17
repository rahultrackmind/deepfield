/**
 * Everything the Solar System explorer can show, with where it is at a Julian date.
 * Positions: heliocentric ecliptic J2000, kilometres.
 */
import { MAJOR_MOONS } from '@deepfield/data';
import {
  AU, Mat3, Vec3, applyMat3, bodyToEcliptic, moonPosition, planetPosition, raDecToEcliptic, surfaceDirection,
  OBLIQUITY_J2000, JD_J2000,
} from '@deepfield/physics';

const AU_KM = AU / 1000;
const DEG = Math.PI / 180;
export type Kind = 'star' | 'planet' | 'dwarf' | 'moon' | 'spacecraft';

export interface Ring { inner: number; outer: number; texture: string }
export interface CatalogEntry {
  id: string;
  name: string;
  kind: Kind;
  parent?: string;
  /** mean radius, km (spacecraft: half their largest size) */
  radius: number;
  /** base name of the surface map in assets/textures (or textures/moons/…) */
  texture?: string;
  textureSizes?: Array<'2k' | '4k'>;
  /** rotation model id for bodyToEcliptic, if it has one */
  rotation?: string;
  atmosphere?: { color: [number, number, number]; strength: number; thickness: number };
  ring?: Ring;
  /** NASA glTF model (cleaned with tools/blender/prepare_model.py); `size` is its longest side in km */
  model?: { file: string; size: number };
  /** heliocentric position, km */
  position: (jd: number, at: (id: string) => Vec3) => Vec3;
  /** body→ecliptic orientation (for tidally locked moons and surface objects) */
  orientation?: (jd: number, at: (id: string) => Vec3) => Mat3;
  /** shown in the info panel when positions are simplified */
  approx?: string;
  colour: string;
}

const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const scale = (a: Vec3, k: number): Vec3 => [a[0] * k, a[1] * k, a[2] * k];
const norm = (a: Vec3): Vec3 => scale(a, 1 / Math.hypot(a[0], a[1], a[2]));
const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const vec = { add, sub, scale, norm, cross, len: (a: Vec3) => Math.hypot(a[0], a[1], a[2]) };

/** Earth–Moon barycentre offset: Earth sits 1/82.3 of the way towards… the other side. */
const MOON_MASS_RATIO = 1 / 82.30057;
const earthPos = (jd: number): Vec3 => add(scale(planetPosition('earth', jd), AU_KM), scale(moonPosition(jd), -MOON_MASS_RATIO / (1 + MOON_MASS_RATIO)));
const helio = (id: string) => (jd: number): Vec3 => scale(planetPosition(id, jd), AU_KM);

/** Equatorial (ICRF) → ecliptic rotation, for Earth satellites. */
const EQ_TO_ECL: Mat3 = (() => {
  const e = OBLIQUITY_J2000 * DEG, c = Math.cos(e), s = Math.sin(e);
  return [1, 0, 0, 0, c, s, 0, -s, c];
})();

/** Circular orbit of radius a (km) and period P (days) in a parent's equatorial plane. */
function equatorialOrbit(parentRot: string, a: number, period: number, phase0: number) {
  return (jd: number): Vec3 => {
    const m = bodyToEcliptic(parentRot, JD_J2000); // pole direction (spin excluded below)
    const pole: Vec3 = [m[2], m[5], m[8]];
    const node = norm(cross([0, 0, 1], pole));
    const third = cross(pole, node);
    const u = phase0 + (2 * Math.PI * (jd - JD_J2000)) / period;
    return add(scale(node, a * Math.cos(u)), scale(third, a * Math.sin(u)));
  };
}

/** Orientation for a tidally locked moon: 0° longitude faces its planet. */
function lockedTo(id: string, parent: string, parentRot: string) {
  return (jd: number, at: (id: string) => Vec3): Mat3 => {
    const toParent = norm(sub(at(parent), at(id)));
    const m = bodyToEcliptic(parentRot, JD_J2000);
    const pole = norm([m[2], m[5], m[8]]);
    const x = toParent, y = norm(cross(pole, x)), z = cross(x, y);
    return [x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]];
  };
}

/** Satellite on a circular orbit around Earth (representative, not from live TLEs). */
function earthOrbit(altKm: number, incDeg: number, raanDeg: number, phase: number) {
  const r = 6378.1 + altKm, P = (2 * Math.PI * Math.sqrt(r ** 3 / 398600.4418)) / 86400;
  const i = incDeg * DEG, O = raanDeg * DEG;
  return (jd: number, at: (id: string) => Vec3): Vec3 => {
    const u = phase + (2 * Math.PI * (jd - JD_J2000)) / P;
    const eq: Vec3 = [
      r * (Math.cos(u) * Math.cos(O) - Math.sin(u) * Math.cos(i) * Math.sin(O)),
      r * (Math.cos(u) * Math.sin(O) + Math.sin(u) * Math.cos(i) * Math.cos(O)),
      r * Math.sin(u) * Math.sin(i),
    ];
    return add(at('earth'), applyMat3(EQ_TO_ECL, eq));
  };
}

/** A point fixed on a body's surface. */
function onSurface(body: string, rot: string, radius: number, lat: number, lon: number, lift = 0) {
  return (jd: number, at: (id: string) => Vec3): Vec3 => add(at(body), applyMat3(bodyToEcliptic(rot, jd), scale(surfaceDirection(lat, lon), radius + lift)));
}
const surfaceFrame = (rot: string, lat: number, lon: number) => (jd: number): Mat3 => {
  const m = bodyToEcliptic(rot, jd);
  const up = applyMat3(m, surfaceDirection(lat, lon));
  const north = applyMat3(m, [0, 0, 1]);
  const east = norm(cross(north, up)), n2 = cross(up, east);
  // model frame: y up, x east, z north (glTF y-up)
  return [east[0], up[0], n2[0], east[1], up[1], n2[1], east[2], up[2], n2[2]];
};

const TEX_MOONS = new Set(['phobos', 'deimos', 'io', 'europa', 'ganymede', 'callisto', 'mimas', 'enceladus', 'tethys', 'dione', 'rhea', 'titan', 'iapetus', 'miranda', 'ariel', 'umbriel', 'titania', 'oberon', 'triton', 'charon']);
const MOON_ROT: Record<string, string> = { mars: 'mars', jupiter: 'jupiter', saturn: 'saturn', uranus: 'uranus', neptune: 'neptune', pluto: 'pluto' };

/** Voyager 1: heading RA 17h13m, Dec +12° (NASA/JPL); 1 light-day from the Sun around 2027-02-03; ~17 km/s. */
const V1_DIR = raDecToEcliptic(258.25, 12.0);
const V1_T0 = 2461439.5; // 2027-02-03
const LIGHT_DAY_KM = 25.9e9;

export const CATALOG: CatalogEntry[] = [
  { id: 'sun', name: 'Sun', kind: 'star', radius: 695_700, texture: 'sun', textureSizes: ['2k', '4k'], rotation: 'sun', position: () => [0, 0, 0], colour: '#ffb648' },
  { id: 'mercury', name: 'Mercury', kind: 'planet', radius: 2439.7, texture: 'mercury', textureSizes: ['2k', '4k'], rotation: 'mercury', position: helio('mercury'), colour: '#a39d95' },
  { id: 'venus', name: 'Venus', kind: 'planet', radius: 6051.8, texture: 'venus-atmosphere', textureSizes: ['2k'], rotation: 'venus', atmosphere: { color: [1, 0.9, 0.7], strength: 0.9, thickness: 0.03 }, position: helio('venus'), colour: '#e6c48f' },
  { id: 'earth', name: 'Earth', kind: 'planet', radius: 6371.0, texture: 'earth-day', textureSizes: ['2k', '4k'], rotation: 'earth', atmosphere: { color: [0.35, 0.6, 1], strength: 1.2, thickness: 0.025 }, position: (jd) => earthPos(jd), colour: '#4f8fe8' },
  { id: 'moon', name: 'Moon', kind: 'moon', parent: 'earth', radius: 1737.4, texture: 'moon', textureSizes: ['2k', '4k'], rotation: 'moon', position: (jd, at) => add(at('earth'), moonPosition(jd)), colour: '#c9c5bd' },
  { id: 'mars', name: 'Mars', kind: 'planet', radius: 3389.5, texture: 'mars', textureSizes: ['2k', '4k'], rotation: 'mars', atmosphere: { color: [0.95, 0.6, 0.4], strength: 0.45, thickness: 0.015 }, position: helio('mars'), colour: '#d0704a' },
  { id: 'jupiter', name: 'Jupiter', kind: 'planet', radius: 69_911, texture: 'jupiter', textureSizes: ['2k', '4k'], rotation: 'jupiter', atmosphere: { color: [0.9, 0.8, 0.65], strength: 0.35, thickness: 0.012 }, position: helio('jupiter'), colour: '#d9b38c' },
  { id: 'saturn', name: 'Saturn', kind: 'planet', radius: 58_232, texture: 'saturn', textureSizes: ['2k', '4k'], rotation: 'saturn', atmosphere: { color: [0.95, 0.85, 0.6], strength: 0.3, thickness: 0.012 }, ring: { inner: 74_500, outer: 140_220, texture: 'saturn-ring-2k.png' }, position: helio('saturn'), colour: '#e8d29a' },
  { id: 'uranus', name: 'Uranus', kind: 'planet', radius: 25_362, texture: 'uranus', textureSizes: ['2k'], rotation: 'uranus', atmosphere: { color: [0.6, 0.9, 1], strength: 0.6, thickness: 0.015 }, position: helio('uranus'), colour: '#9fd9e0' },
  { id: 'neptune', name: 'Neptune', kind: 'planet', radius: 24_622, texture: 'neptune', textureSizes: ['2k'], rotation: 'neptune', atmosphere: { color: [0.4, 0.6, 1], strength: 0.7, thickness: 0.015 }, position: helio('neptune'), colour: '#5577e0' },
  { id: 'pluto', name: 'Pluto', kind: 'dwarf', radius: 1188.3, texture: 'moons/pluto', rotation: 'pluto', position: helio('pluto'), colour: '#d9c3a8' },
  ...MAJOR_MOONS.map((m, i): CatalogEntry => ({
    id: m.id, name: m.name, kind: 'moon', parent: m.parent, radius: m.radius,
    texture: TEX_MOONS.has(m.id) ? `moons/${m.id}` : undefined,
    position: (jd, at) => add(at(m.parent), equatorialOrbit(MOON_ROT[m.parent], m.a, m.period, i * 1.7)(jd)),
    orientation: lockedTo(m.id, m.parent, MOON_ROT[m.parent]),
    approx: 'Orbit size and period are real; the moon is placed on a circular orbit, so its position along the orbit is approximate.',
    colour: '#c9c5bd',
  })),
  { id: 'iss', name: 'International Space Station', kind: 'spacecraft', parent: 'earth', radius: 0.0545, model: { file: 'iss.glb', size: 0.109 }, position: earthOrbit(420, 51.64, 0, 0), approx: 'Real altitude (~420 km) and inclination (51.6°); not tracked live, so where it is along its orbit is illustrative.', colour: '#ffb648' },
  { id: 'hubble', name: 'Hubble Space Telescope', kind: 'spacecraft', parent: 'earth', radius: 0.0066, model: { file: 'hubble.glb', size: 0.0132 }, position: earthOrbit(480, 28.5, 90, 2), approx: 'Real altitude (~480 km, STScI) and inclination (28.5°); position along the orbit is illustrative.', colour: '#ffb648' },
  {
    id: 'jwst', name: 'James Webb Space Telescope', kind: 'spacecraft', parent: 'earth', radius: 0.0106, model: { file: 'jwst.glb', size: 0.0212 },
    position: (jd, at) => { const e = at('earth'); return add(e, scale(norm(e), 1.5e6)); },
    approx: 'Shown at the Sun–Earth L2 point, 1.5 million km beyond Earth; the real telescope loops around it on a halo orbit up to ~800,000 km wide.', colour: '#ffb648',
  },
  {
    id: 'voyager1', name: 'Voyager 1', kind: 'spacecraft', radius: 0.0025, model: { file: 'voyager.glb', size: 0.005 },
    position: (jd) => scale(V1_DIR, LIGHT_DAY_KM + 16.9 * 86400 * (jd - V1_T0)),
    approx: 'Direction and speed from NASA/JPL; distance extrapolated from the one-light-day milestone (Nov 2026), so it is accurate to a few hundred thousand km.', colour: '#ffb648',
  },
  {
    id: 'apollo11', name: 'Apollo 11 Lunar Module (Eagle)', kind: 'spacecraft', parent: 'moon', radius: 0.0047, model: { file: 'apollo-lm.glb', size: 0.0094 },
    position: onSurface('moon', 'moon', 1737.4, 0.674, 23.473, 0.002), orientation: surfaceFrame('moon', 0.674, 23.473),
    approx: 'The descent stage still stands at Tranquility Base (0.674°N 23.473°E). Lunar surface heights are not modelled, so it sits on a smooth sphere.', colour: '#ffb648',
  },
  {
    id: 'perseverance', name: 'Perseverance rover', kind: 'spacecraft', parent: 'mars', radius: 0.0015, model: { file: 'perseverance.glb', size: 0.003 },
    position: onSurface('mars', 'mars', 3389.5, 18.4447, 77.4508, 0.001), orientation: surfaceFrame('mars', 18.4447, 77.4508),
    approx: 'Placed at its landing site in Jezero Crater (18.445°N 77.451°E); it has since driven tens of kilometres. Terrain heights are not modelled.', colour: '#ffb648',
  },
];

export const byId = new Map(CATALOG.map((c) => [c.id, c]));
