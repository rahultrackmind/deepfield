import { describe, expect, it } from 'vitest';
import { bodyToEcliptic, gmst, julianDate, moonPosition, obliquity, planetPosition } from './ephemeris';

const norm = (v: number[]) => Math.hypot(v[0], v[1], v[2]);

describe('ephemeris (JPL approximate elements)', () => {
  it('Earth–Moon barycentre at J2000 is at (−0.177, 0.967, 0) AU', () => {
    const p = planetPosition('earth', 2451545.0);
    expect(p[0]).toBeCloseTo(-0.1771, 3);
    expect(p[1]).toBeCloseTo(0.9672, 3);
    expect(Math.abs(p[2])).toBeLessThan(1e-4);
  });
  it('Earth is ~0.983 AU from the Sun at January perihelion and ~1.017 AU in July', () => {
    expect(norm(planetPosition('earth', julianDate(new Date(Date.UTC(2026, 0, 3)))))).toBeCloseTo(0.9833, 3);
    expect(norm(planetPosition('earth', julianDate(new Date(Date.UTC(2026, 6, 6)))))).toBeCloseTo(1.0167, 3);
  });
  it('planet distances stay within perihelion and aphelion (NASA fact sheet)', () => {
    const jd = julianDate(new Date(Date.UTC(2026, 11, 17)));
    const AU = 149.598; // million km
    const range: Record<string, [number, number]> = { mercury: [46.0, 69.8], mars: [206.7, 249.3], jupiter: [740.6, 816.4], neptune: [4471.1, 4558.9] };
    for (const [id, [lo, hi]] of Object.entries(range)) {
      const r = norm(planetPosition(id, jd)) * AU;
      // approximate elements differ slightly from the fact sheet's osculating values
      expect(r).toBeGreaterThan(lo * 0.995);
      expect(r).toBeLessThan(hi * 1.005);
    }
  });
  it('Moon stays between perigee and apogee distances', () => {
    for (let k = 0; k < 60; k++) {
      const r = norm(moonPosition(2461000 + k * 0.7));
      expect(r).toBeGreaterThan(356_000);
      expect(r).toBeLessThan(407_000);
    }
  });
});

describe('orientation (IAU rotation models)', () => {
  const jd = 2451545.0;
  it('axial tilts match the NASA fact sheet', () => {
    expect(obliquity('earth', jd)).toBeCloseTo(23.44, 1);
    expect(obliquity('mars', jd)).toBeCloseTo(25.19, 0);
    expect(obliquity('jupiter', jd)).toBeCloseTo(3.1, 0);
    expect(obliquity('saturn', jd)).toBeCloseTo(26.7, 0);
    expect(obliquity('uranus', jd)).toBeCloseTo(97.8, 0);
    expect(obliquity('neptune', jd)).toBeCloseTo(28.3, 0);
    expect(obliquity('venus', jd)).toBeCloseTo(177.4, 0);
  });
  it('GMST at J2000 is 280.46°', () => {
    expect(gmst(2451545.0)).toBeCloseTo(280.46, 2);
  });
  it('body rotation matrices are orthonormal', () => {
    const m = bodyToEcliptic('mars', jd + 123.4);
    for (let i = 0; i < 3; i++) expect(Math.hypot(m[i * 3], m[i * 3 + 1], m[i * 3 + 2])).toBeCloseTo(1, 10);
  });
});

describe('Earth day and night', () => {
  // Sub-solar point = where the Sun is overhead. Checked against the equation of time:
  // on 17 Dec 2026 at 12:00 UTC the Sun is overhead near 1°W, 23.4°S.
  it('puts the Sun overhead at the right place', () => {
    const jd = julianDate(new Date('2026-12-17T12:00:00Z'));
    const e = planetPosition('earth', jd);
    const toSun: Vec3 = [-e[0], -e[1], -e[2]];
    const m = bodyToEcliptic('earth', jd);
    // transpose = ecliptic → body
    const b: Vec3 = [m[0] * toSun[0] + m[3] * toSun[1] + m[6] * toSun[2], m[1] * toSun[0] + m[4] * toSun[1] + m[7] * toSun[2], m[2] * toSun[0] + m[5] * toSun[1] + m[8] * toSun[2]];
    const r = Math.hypot(...b);
    const lat = (Math.asin(b[2] / r) * 180) / Math.PI;
    const lon = (Math.atan2(b[1], b[0]) * 180) / Math.PI;
    expect(lat).toBeCloseTo(-23.4, 0);
    expect(Math.abs(lon + 1)).toBeLessThan(1.5);
  });
});
