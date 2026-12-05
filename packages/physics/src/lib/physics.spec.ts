import { describe, expect, it } from 'vitest';
import {
  AU,
  DAY,
  GM_SUN,
  M_EARTH,
  M_SUN,
  R_EARTH,
  surfaceGravity,
  escapeVelocity,
  orbitalPeriod,
  orbitClockDrift,
  schwarzschildRadius,
  gravityTrainPeriod,
  NBody,
  hohmann,
  synodicPeriod,
  rocketDeltaV,
  solveKepler,
  besselI0,
  besselI1,
  besselK0,
  besselK1,
  RHO_CRIT,
  vExpDisk,
  vMond,
  rotationCurve,
  milkyWayEilers2019,
  einsteinRadius,
  pointLensImages,
  annihilationEnergy,
  kilotons,
  PAIR_THRESHOLD_MEV,
  gyroRadius,
  G_GAL,
} from '../index';
import { MILKY_WAY_MODEL } from './presets';

describe('gravity', () => {
  it('matches Earth surface gravity and escape speed', () => {
    expect(surfaceGravity(M_EARTH, R_EARTH)).toBeCloseTo(9.8, 1);
    expect(escapeVelocity(M_EARTH, R_EARTH) / 1000).toBeCloseTo(11.19, 1);
  });
  it('gives the Moon a ~27.4 day period around a point Earth', () => {
    expect(orbitalPeriod(3.844e8, M_EARTH) / DAY).toBeCloseTo(27.4, 0);
  });
  it('reproduces the GPS clock offset (~+38 μs/day)', () => {
    const d = orbitClockDrift(26_560e3);
    expect(d.total * 1e6).toBeGreaterThan(37.5);
    expect(d.total * 1e6).toBeLessThan(39.5);
    expect(d.velocity * 1e6).toBeCloseTo(-7.1, 0);
  });
  it('Sun Schwarzschild radius ≈ 2.95 km', () => {
    expect(schwarzschildRadius(M_SUN)).toBeCloseTo(2953, -1);
  });
  it('gravity train through a uniform Earth takes ~42 min one way', () => {
    expect(gravityTrainPeriod(M_EARTH, R_EARTH) / 2 / 60).toBeCloseTo(42.2, 0);
  });
});

describe('N-body', () => {
  it('keeps a circular orbit closed and conserves energy', () => {
    const v = Math.sqrt(GM_SUN / AU);
    const sim = new NBody([
      {
        name: 'Sun',
        m: M_SUN,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        r: 7e8,
        color: '#fff',
        fixed: true,
      },
      {
        name: 'Earth',
        m: M_EARTH,
        x: AU,
        y: 0,
        vx: 0,
        vy: v,
        r: 6.4e6,
        color: '#4af',
      },
    ]);
    const e0 = sim.energy();
    const T = 2 * Math.PI * Math.sqrt(AU ** 3 / GM_SUN);
    sim.advance(T, 20_000);
    const earth = sim.bodies[1];
    expect(Math.hypot(earth.x - AU, earth.y) / AU).toBeLessThan(1e-3);
    expect(Math.abs((sim.energy() - e0) / e0)).toBeLessThan(1e-6);
  });
  it('merges colliding bodies and conserves momentum', () => {
    const sim = new NBody(
      [
        { name: 'a', m: 2, x: -1, y: 0, vx: 1, vy: 0, r: 0.6, color: '' },
        { name: 'b', m: 1, x: 1, y: 0, vx: -1, vy: 0, r: 0.6, color: '' },
      ],
      { g: 0 },
    );
    sim.step(0.5);
    expect(sim.bodies.length).toBe(1);
    expect(sim.bodies[0].m).toBe(3);
    expect(sim.bodies[0].vx).toBeCloseTo(1 / 3, 10);
  });
});

describe('orbits', () => {
  const rE = AU,
    rM = 1.523679 * AU;
  it('Earth→Mars Hohmann: ~259 days, ~5.6 km/s, Mars ~44° ahead', () => {
    const h = hohmann(GM_SUN, rE, rM);
    expect(h.tof / DAY).toBeCloseTo(259, -1);
    expect(h.dv1 / 1000).toBeCloseTo(2.94, 1);
    expect(h.dv2 / 1000).toBeCloseTo(2.65, 1);
    expect((h.phaseAngle * 180) / Math.PI).toBeCloseTo(44.3, 0);
  });
  it('Earth–Mars synodic period ≈ 780 days', () => {
    expect(synodicPeriod(365.256, 686.98)).toBeCloseTo(779.9, 0);
  });
  it('rocket equation and Kepler solver', () => {
    expect(rocketDeltaV(300, 100, 100 / Math.E)).toBeCloseTo(300 * 9.80665, 6);
    const E = solveKepler(1, 0.5);
    expect(E - 0.5 * Math.sin(E)).toBeCloseTo(1, 12);
  });
});

describe('Bessel approximations', () => {
  it('match tabulated values', () => {
    expect(besselI0(1)).toBeCloseTo(1.2660659, 6);
    expect(besselI1(1)).toBeCloseTo(0.5651591, 6);
    expect(besselK0(1)).toBeCloseTo(0.4210244, 6);
    expect(besselK1(1)).toBeCloseTo(0.6019072, 6);
    expect(besselK0(3)).toBeCloseTo(0.0347395, 6);
    expect(besselI0(5)).toBeCloseTo(27.239872, 3);
  });
});

describe('dark matter', () => {
  it('critical density ≈ 127 M☉/kpc³', () => {
    expect(RHO_CRIT).toBeCloseTo(127, -1);
  });
  it('exponential disc peaks near 2.2 scale lengths', () => {
    let best = 0,
      rBest = 0;
    for (let r = 0.1; r < 10; r += 0.01) {
      const v = vExpDisk(r, 5e10, 1);
      if (v > best) {
        best = v;
        rBest = r;
      }
    }
    expect(rBest).toBeCloseTo(2.15, 1);
  });
  it('MOND curve flattens at v⁴ = G M a0', () => {
    const M = 1e11,
      vN = Math.sqrt((G_GAL * M) / 300);
    const vFlat = Math.pow(6.6743e-11 * M * 1.98847e30 * 1.2e-10, 0.25) / 1000;
    expect(vMond(300, vN)).toBeCloseTo(vFlat, -1);
  });
  it('Milky Way model sits on the Gaia curve (Eilers+2019) within 10%', () => {
    const c = rotationCurve(MILKY_WAY_MODEL, 250);
    for (const R of [6, 8.122, 12, 18, 24]) {
      const p = c.reduce((a, b) =>
        Math.abs(b.r - R) < Math.abs(a.r - R) ? b : a,
      );
      expect(
        Math.abs(p.total - milkyWayEilers2019(R)) / milkyWayEilers2019(R),
      ).toBeLessThan(0.1);
    }
  });
  it('without its halo the Milky Way curve falls well below what is measured at 20 kpc', () => {
    const c = rotationCurve(MILKY_WAY_MODEL, 250);
    const p = c.find((q) => q.r >= 20)!;
    expect(p.visible).toBeLessThan(0.75 * milkyWayEilers2019(20));
  });
  it('Einstein radius of the Sun-mass lens at 4 kpc, source at 8 kpc ≈ 1 mas', () => {
    const kpc = 3.085677581491367e19;
    const mas =
      ((einsteinRadius(M_SUN, 4 * kpc, 8 * kpc) * 180) / Math.PI) * 3.6e6;
    expect(mas).toBeCloseTo(1.0, 0);
    expect(pointLensImages(1, 1).magnification).toBeCloseTo(1.342, 2);
  });
});

describe('antimatter', () => {
  it('1 g of antimatter + 1 g matter ≈ 43 kilotons', () => {
    expect(annihilationEnergy(1e-3)).toBeCloseTo(1.7975e14, -11);
    expect(kilotons(annihilationEnergy(1e-3))).toBeCloseTo(43, 0);
  });
  it('pair-production threshold is 1.022 MeV', () => {
    expect(PAIR_THRESHOLD_MEV).toBeCloseTo(1.022, 3);
  });
  it('1 GeV/c particle in a 1 T field curls with r ≈ 3.34 m', () => {
    expect(gyroRadius(1000, 1)).toBeCloseTo(3.336, 2);
  });
});
