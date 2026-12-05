import { describe, expect, it } from 'vitest';
import { ALL_BODIES, MISSIONS, PLANETS, meanLongitude } from '../index';

describe('data', () => {
  it('has unique body ids and positive masses and radii', () => {
    expect(new Set(ALL_BODIES.map((b) => b.id)).size).toBe(ALL_BODIES.length);
    for (const b of ALL_BODIES) {
      expect(b.mass).toBeGreaterThan(0);
      expect(b.radiusKm).toBeGreaterThan(0);
    }
  });
  it('orders planets by distance from the Sun', () => {
    const a = PLANETS.map((p) => p.orbit!.aAU);
    expect([...a].sort((x, y) => x - y)).toEqual(a);
  });
  it('mission events are in time order and dates parse', () => {
    for (const m of MISSIONS) {
      const t = m.events.map((e) => Date.parse(e.date));
      t.forEach((v) => expect(Number.isNaN(v)).toBe(false));
      expect([...t].sort((x, y) => x - y)).toEqual(t);
    }
  });
  it('Earth is at its J2000 mean longitude on 2000-01-01 12:00 UTC', () => {
    expect(
      meanLongitude(PLANETS[2], new Date(Date.UTC(2000, 0, 1, 12))),
    ).toBeCloseTo(100.46435, 5);
  });
});
