/**
 * Text and facts for the explorer's info panel. Numbers come from NASA fact
 * sheets and mission pages; each entry names its source.
 */
import { FACT_SHEET, FACT_SHEET_URL, MAJOR_MOONS } from '@deepfield/data';
import { byId } from './engine/catalog';

export interface Fact { label: string; value: string }
export interface Info { subtitle: string; blurb: string; facts: Fact[]; source: { title: string; url: string }; approx?: string }

const n = (v: number, d = 0) => v.toLocaleString(undefined, { maximumFractionDigits: d });
const sci = (v: number) => {
  const e = Math.floor(Math.log10(Math.abs(v)));
  const sup = String(e).split('').map((c) => '⁻⁰¹²³⁴⁵⁶⁷⁸⁹'['-0123456789'.indexOf(c)]).join('');
  return `${(v / 10 ** e).toFixed(2)} × 10${sup}`;
};

const BLURB: Record<string, string> = {
  sun: 'A middle-aged yellow dwarf star that holds 99.86% of the Solar System’s mass. Its light takes about 8 minutes 20 seconds to reach Earth.',
  mercury: 'The smallest planet and the closest to the Sun. With almost no air to hold heat, it swings from about 430 °C by day to −180 °C at night.',
  venus: 'Earth’s near-twin in size, hidden under clouds of sulphuric acid. Its thick carbon-dioxide air makes it the hottest planet. It spins backwards, very slowly.',
  earth: 'The only world known to have life and liquid water on its surface. Day and night here follow the real date and time.',
  moon: 'Earth’s only natural satellite. It always shows us the same face because its spin matches its orbit.',
  mars: 'A cold desert with the largest volcano (Olympus Mons) and the longest canyon (Valles Marineris) in the Solar System. Rovers are exploring it right now.',
  jupiter: 'The largest planet, more than twice as massive as all the others combined. Its Great Red Spot is a storm wider than Earth.',
  saturn: 'A gas giant less dense than water, circled by bright rings made mostly of water ice, from dust grains to house-sized boulders.',
  uranus: 'An ice giant tipped on its side, so each pole gets about 42 years of sunlight and then 42 years of darkness.',
  neptune: 'The farthest planet, found by mathematics before it was seen. It has the fastest winds measured in the Solar System.',
  pluto: 'A dwarf planet in the Kuiper Belt with a heart-shaped nitrogen-ice plain, visited by New Horizons in 2015.',
  iss: 'A research laboratory built by five space agencies, with people living aboard continuously since November 2000. It circles Earth about every 93 minutes.',
  hubble: 'A 2.4 m space telescope launched in 1990, serviced by astronauts five times, still making discoveries above the blur of the atmosphere.',
  jwst: 'The largest space telescope, a 6.5 m infrared observatory. Its tennis-court-sized sunshield keeps it at about −233 °C.',
  voyager1: 'Launched in 1977, it flew past Jupiter and Saturn and in 2012 became the first spacecraft in interstellar space. On 18 November 2026 it reached one light-day from Earth.',
  apollo11: 'Eagle carried Neil Armstrong and Buzz Aldrin to the first crewed Moon landing on 20 July 1969. Its descent stage stayed behind as their launch platform.',
  perseverance: 'A car-sized rover exploring an ancient river delta in Jezero Crater, collecting rock samples for a possible return to Earth.',
};

const SPACECRAFT_FACTS: Record<string, { facts: Fact[]; source: { title: string; url: string } }> = {
  iss: { facts: [{ label: 'First module launched', value: '20 Nov 1998' }, { label: 'Crewed since', value: '2 Nov 2000' }, { label: 'Altitude', value: '≈ 420 km' }, { label: 'Orbit', value: '≈ 93 min' }, { label: 'Speed', value: '≈ 7.66 km/s' }, { label: 'Span', value: '109 m' }], source: { title: 'NASA – International Space Station', url: 'https://www.nasa.gov/international-space-station/' } },
  hubble: { facts: [{ label: 'Launched', value: '24 Apr 1990' }, { label: 'Mirror', value: '2.4 m' }, { label: 'Length', value: '13.2 m' }, { label: 'Mass', value: '12,200 kg' }, { label: 'Altitude', value: '≈ 480 km (2026)' }], source: { title: 'STScI – Hubble overview and status', url: 'https://hst-docs.stsci.edu/hstos' } },
  jwst: { facts: [{ label: 'Launched', value: '25 Dec 2021' }, { label: 'Arrived at L2', value: '24 Jan 2022' }, { label: 'Mirror', value: '6.5 m' }, { label: 'Launch mass', value: '≈ 6,200 kg' }, { label: 'From Earth', value: '≈ 1.5 million km' }], source: { title: 'NASA – Webb', url: 'https://science.nasa.gov/mission/webb/' } },
  voyager1: { facts: [{ label: 'Launched', value: '5 Sep 1977' }, { label: 'Interstellar space', value: 'Aug 2012' }, { label: 'One light-day from Earth', value: '18 Nov 2026' }, { label: 'Speed', value: '≈ 17 km/s (38,000 mph)' }], source: { title: 'NASA – Voyager 1 reaches one light-day', url: 'https://www.nasa.gov/news-release/nasas-voyager-1-makes-history-reaching-one-light-day-from-earth/' } },
  apollo11: { facts: [{ label: 'Landed', value: '20 Jul 1969, 20:17 UTC' }, { label: 'Site', value: '0.674°N 23.473°E' }, { label: 'Crew on surface', value: 'Armstrong, Aldrin' }], source: { title: 'NASA – Apollo 11', url: 'https://www.nasa.gov/mission/apollo-11/' } },
  perseverance: { facts: [{ label: 'Landed', value: '18 Feb 2021' }, { label: 'Site', value: 'Jezero Crater, 18.445°N 77.451°E' }, { label: 'Mass', value: '1,025 kg' }, { label: 'Length', value: '3 m' }], source: { title: 'NASA – Mars 2020 Perseverance', url: 'https://science.nasa.gov/mission/mars-2020-perseverance/' } },
};

export function infoFor(id: string): Info {
  const e = byId.get(id)!;
  if (id === 'sun') {
    return {
      subtitle: 'G2 V yellow dwarf star',
      blurb: BLURB['sun'],
      facts: [
        { label: 'Radius', value: '695,700 km' }, { label: 'Mass', value: '1.989 × 10³⁰ kg' }, { label: 'Surface temperature', value: '5,772 K' },
        { label: 'Surface gravity', value: '274 m/s²' }, { label: 'Escape velocity', value: '617.6 km/s' }, { label: 'Rotation (equator)', value: '25.4 days' },
        { label: 'Luminosity', value: '3.828 × 10²⁶ W' }, { label: 'Age', value: '≈ 4.6 billion years' },
      ],
      source: { title: 'NASA Sun Fact Sheet', url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/sunfact.html' },
    };
  }
  const fs = FACT_SHEET[id];
  if (fs) {
    const day = Math.abs(fs.lengthOfDay) > 72 ? `${n(fs.lengthOfDay / 24, 1)} days` : `${n(fs.lengthOfDay, 1)} hours`;
    const year = fs.orbitalPeriod > 1000 ? `${n(fs.orbitalPeriod / 365.25, 1)} years` : `${n(fs.orbitalPeriod, 1)} days`;
    return {
      subtitle: e.kind === 'dwarf' ? 'Dwarf planet' : id === 'moon' ? 'Natural satellite of Earth' : ['jupiter', 'saturn'].includes(id) ? 'Gas giant' : ['uranus', 'neptune'].includes(id) ? 'Ice giant' : 'Rocky planet',
      blurb: BLURB[id] ?? '',
      facts: [
        { label: 'Diameter', value: `${n(fs.diameter)} km` },
        { label: 'Mass', value: `${sci(fs.mass * 1e24)} kg` },
        { label: 'Gravity', value: `${fs.gravity} m/s²` },
        { label: 'Escape velocity', value: `${fs.escapeVelocity} km/s` },
        { label: 'Day (sunrise to sunrise)', value: day + (fs.rotationPeriod < 0 ? ' · spins backwards' : '') },
        { label: id === 'moon' ? 'Orbit around Earth' : 'Year', value: year },
        { label: id === 'moon' ? 'Distance from Earth' : 'Distance from Sun', value: id === 'moon' ? `${n(fs.distance * 1e6)} km` : `${n(fs.distance, 1)} million km` },
        { label: 'Axial tilt', value: `${fs.obliquity}°` },
        { label: 'Mean temperature', value: `${fs.meanTemperature} °C` },
        { label: 'Surface pressure', value: fs.surfacePressure === null ? 'No solid surface' : fs.surfacePressure === 0 ? '≈ 0 (no real air)' : `${fs.surfacePressure} bar` },
        { label: 'Known moons', value: n(fs.moons) },
        { label: 'Rings', value: fs.rings ? 'Yes' : 'No' },
      ],
      source: { title: 'NASA Planetary Fact Sheet', url: FACT_SHEET_URL },
    };
  }
  const moon = MAJOR_MOONS.find((m) => m.id === id);
  if (moon) {
    const parent = byId.get(moon.parent)!.name;
    return {
      subtitle: `Moon of ${parent}`,
      blurb: moon.note ?? `One of ${parent}’s major moons. The surface map is from NASA spacecraft images.`,
      facts: [
        { label: 'Diameter', value: `${n(moon.radius * 2, 1)} km` },
        { label: `Distance from ${parent}`, value: `${n(moon.a)} km` },
        { label: 'Orbit', value: `${n(Math.abs(moon.period), 3)} days${moon.period < 0 ? ' · backwards' : ''}` },
      ],
      source: { title: 'NASA/JPL – planetary satellite parameters', url: 'https://ssd.jpl.nasa.gov/sats/phys_par/' },
      approx: e.approx,
    };
  }
  const sc = SPACECRAFT_FACTS[id];
  return {
    subtitle: 'Spacecraft · NASA 3D model',
    blurb: BLURB[id] ?? '',
    facts: sc?.facts ?? [],
    source: sc?.source ?? { title: 'NASA', url: 'https://www.nasa.gov' },
    approx: e.approx,
  };
}

/** Groups for the navigator. */
export const NAV_GROUPS: Array<{ title: string; ids: string[] }> = [
  { title: 'Sun and planets', ids: ['sun', 'mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'] },
  { title: 'Moons', ids: ['moon', 'phobos', 'deimos', 'io', 'europa', 'ganymede', 'callisto', 'mimas', 'enceladus', 'tethys', 'dione', 'rhea', 'titan', 'iapetus', 'miranda', 'ariel', 'umbriel', 'titania', 'oberon', 'triton', 'charon'] },
  { title: 'Spacecraft', ids: ['iss', 'hubble', 'jwst', 'voyager1', 'apollo11', 'perseverance'] },
];
