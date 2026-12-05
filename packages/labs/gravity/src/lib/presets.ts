import { AU, DAY, G, GM_SUN, M_SUN, Body, YEAR } from '@deepfield/physics';
import { PLANETS, SUN } from '@deepfield/data';

export type PresetId =
  'inner' | 'jupiter' | 'slingshot' | 'figure8' | 'binary' | 'free';

export interface Preset {
  id: PresetId;
  label: string;
  /** what to look for */
  prompt: string;
  bodies: () => Body[];
  g: number;
  /** half-width of the view, in simulation length units */
  view: number;
  /** default simulated seconds per real second */
  speed: number;
  speedRange: [number, number];
  /** unit names for the readouts */
  lengthUnit: { name: string; size: number };
  timeUnit: { name: string; size: number };
  /** body to follow at the centre of the view, or the centre of mass */
  centre: 'com' | string;
  /** body whose speed is plotted against local escape speed */
  probe?: string;
}

const circ = (
  name: string,
  m: number,
  aAU: number,
  rKm: number,
  color: string,
  phaseDeg = 0,
): Body => {
  const a = aAU * AU,
    v = Math.sqrt(GM_SUN / a),
    th = (phaseDeg * Math.PI) / 180;
  return {
    name,
    m,
    x: a * Math.cos(th),
    y: a * Math.sin(th),
    vx: -v * Math.sin(th),
    vy: v * Math.cos(th),
    r: rKm * 1e3,
    color,
  };
};
const sun = (): Body => ({
  name: 'Sun',
  m: M_SUN,
  x: 0,
  y: 0,
  vx: 0,
  vy: 0,
  r: SUN.radiusKm * 1e3,
  color: SUN.color,
});
const planet = (id: string, phase: number) => {
  const p = PLANETS.find((q) => q.id === id)!;
  return circ(p.name, p.mass, p.orbit!.aAU, p.radiusKm, p.color, phase);
};

/** Chenciner & Montgomery (2000) figure-eight: three equal masses chasing each other (G = m = 1). */
const fig8 = (): Body[] => {
  const p = [0.97000436, -0.24308753],
    v3 = [-0.93240737, -0.86473146];
  return [
    {
      name: 'A',
      m: 1,
      x: p[0],
      y: p[1],
      vx: -v3[0] / 2,
      vy: -v3[1] / 2,
      r: 0.02,
      color: '#ffb46b',
    },
    {
      name: 'B',
      m: 1,
      x: -p[0],
      y: -p[1],
      vx: -v3[0] / 2,
      vy: -v3[1] / 2,
      r: 0.02,
      color: '#9cc8ff',
    },
    {
      name: 'C',
      m: 1,
      x: 0,
      y: 0,
      vx: v3[0],
      vy: v3[1],
      r: 0.02,
      color: '#7be0a6',
    },
  ];
};

/**
 * Gravity assist: a probe crosses Jupiter's orbit and passes behind the planet,
 * about 14 Jupiter radii from its centre, at 10 km/s relative speed.
 */
const slingshot = (): Body[] => {
  const j = planet('jupiter', 0);
  const vInf = 10e3,
    mu = G * j.m,
    rp = 14 * 69_911e3;
  const b = rp * Math.sqrt(1 + (2 * mu) / (rp * vInf * vInf));
  const lead = 3.0e10;
  return [
    sun(),
    j,
    {
      name: 'Probe',
      m: 800,
      x: j.x - lead,
      y: j.y - b,
      vx: j.vx + vInf,
      vy: j.vy,
      r: 1,
      color: '#ffffff',
    },
  ];
};

/** Two Sun-like stars 0.2 AU apart with a planet circling both (like Kepler-16b). */
const binary = (): Body[] => {
  const m = 0.7 * M_SUN,
    d = 0.2 * AU,
    v = Math.sqrt((G * 2 * m) / d) / 2;
  const aP = 0.75 * AU,
    vP = Math.sqrt((G * 2 * m) / aP);
  return [
    {
      name: 'Star A',
      m,
      x: d / 2,
      y: 0,
      vx: 0,
      vy: v,
      r: 4.5e8,
      color: '#ffd27a',
    },
    {
      name: 'Star B',
      m,
      x: -d / 2,
      y: 0,
      vx: 0,
      vy: -v,
      r: 4.5e8,
      color: '#ff9e6b',
    },
    {
      name: 'Planet',
      m: 5.7e25,
      x: 0,
      y: aP,
      vx: -vP,
      vy: 0,
      r: 5e7,
      color: '#9cc8ff',
    },
  ];
};

export const PRESETS: Preset[] = [
  {
    id: 'inner',
    label: 'Inner planets',
    g: G,
    view: 1.8 * AU,
    speed: 40 * DAY,
    speedRange: [DAY, YEAR],
    centre: 'Sun',
    lengthUnit: { name: 'AU', size: AU },
    timeUnit: { name: 'days', size: DAY },
    prompt:
      'The real Sun, Mercury, Venus, Earth and Mars on circular orbits. Press “Remove the Sun” and watch every planet fly off in a straight line.',
    bodies: () => [
      sun(),
      planet('mercury', 30),
      planet('venus', 150),
      planet('earth', 260),
      planet('mars', 10),
    ],
  },
  {
    id: 'jupiter',
    label: 'Heavier Jupiter',
    g: G,
    view: 7 * AU,
    speed: 2 * YEAR,
    speedRange: [0.1 * YEAR, 20 * YEAR],
    centre: 'com',
    lengthUnit: { name: 'AU', size: AU },
    timeUnit: { name: 'years', size: YEAR },
    prompt:
      'Sun, Earth and Jupiter. Turn Jupiter’s mass up. Around 1,000× it is a second Sun, and Earth’s orbit stops being stable.',
    bodies: () => [sun(), planet('earth', 0), planet('jupiter', 120)],
  },
  {
    id: 'slingshot',
    label: 'Gravity assist',
    g: G,
    view: 0.25 * AU,
    speed: 6 * DAY,
    speedRange: [0.5 * DAY, 60 * DAY],
    centre: 'Jupiter',
    probe: 'Probe',
    lengthUnit: { name: 'AU', size: AU },
    timeUnit: { name: 'days', size: DAY },
    prompt:
      'A probe passes behind Jupiter. In Jupiter’s frame it leaves as fast as it came, but relative to the Sun it gains speed — enough to escape the Solar System, like Voyager.',
    bodies: slingshot,
  },
  {
    id: 'figure8',
    label: 'Three-body figure 8',
    g: 1,
    view: 1.4,
    speed: 1,
    speedRange: [0.1, 5],
    centre: 'com',
    lengthUnit: { name: 'units', size: 1 },
    timeUnit: { name: 'units', size: 1 },
    prompt:
      'A rare stable three-body orbit found in 2000. Nudge it with “Perturb” — most three-body systems are chaotic, and this one soon falls apart.',
    bodies: fig8,
  },
  {
    id: 'binary',
    label: 'Two suns',
    g: G,
    view: 1.3 * AU,
    speed: 20 * DAY,
    speedRange: [DAY, YEAR],
    centre: 'com',
    lengthUnit: { name: 'AU', size: AU },
    timeUnit: { name: 'days', size: DAY },
    prompt:
      'A planet orbiting two stars, like Kepler-16b (“Tatooine”). Its orbit wobbles because the pull it feels changes as the stars swing round.',
    bodies: binary,
  },
  {
    id: 'free',
    label: 'Sandbox',
    g: G,
    view: 2.5 * AU,
    speed: 40 * DAY,
    speedRange: [DAY, 2 * YEAR],
    centre: 'Sun',
    lengthUnit: { name: 'AU', size: AU },
    timeUnit: { name: 'days', size: DAY },
    prompt:
      'Drag anywhere to throw a planet: the drag sets its speed and direction. Throw slowly to fall into the Sun, fast to escape.',
    bodies: () => [sun()],
  },
];
