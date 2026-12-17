/**
 * Real missions used as worked scenarios. Dates in UTC, from the agencies'
 * mission pages (NASA, ISRO, ESA). Keep entries factual; anything modelled
 * lives in the missions lab, not here.
 */
export interface MissionEvent {
  /** ISO date (UTC) */
  date: string;
  label: string;
  detail?: string;
}

export type ScenarioKind = 'interplanetary' | 'lunar' | 'lagrange' | 'flyby';

export interface Mission {
  id: string;
  name: string;
  agency: string;
  vehicle: string;
  target: string;
  kind: ScenarioKind;
  /** for interplanetary transfers: departure and arrival planet ids */
  from?: string;
  to?: string;
  summary: string;
  events: MissionEvent[];
  /** a question that the lab lets the learner answer with the physics */
  question: string;
  sources: Array<{ title: string; url: string }>;
  /** landing site, if any (degrees) */
  site?: { body: string; lat: number; lon: number; name: string };
}

export const MISSIONS: Mission[] = [
  {
    id: 'chandrayaan-3',
    name: 'Chandrayaan-3',
    agency: 'ISRO',
    vehicle: 'LVM3-M4',
    target: 'Moon (south polar region)',
    kind: 'lunar',
    summary:
      'India’s first soft landing on the Moon, and the first landing close to the lunar south pole. Instead of one big push to the Moon, the spacecraft raised its Earth orbit step by step and was then captured by the Moon.',
    events: [
      {
        date: '2023-07-14T09:05:17Z',
        label: 'Launch from Sriharikota',
        detail: 'Placed into an elliptical Earth parking orbit.',
      },
      {
        date: '2023-08-01T00:00:00Z',
        label: 'Trans-lunar injection',
        detail: 'After five orbit-raising burns near perigee.',
      },
      { date: '2023-08-05T00:00:00Z', label: 'Lunar orbit insertion' },
      {
        date: '2023-08-17T00:00:00Z',
        label: 'Lander separates from propulsion module',
      },
      {
        date: '2023-08-23T12:33:00Z',
        label: 'Vikram lands; Pragyan rover deployed',
        detail: 'Site later named Shiv Shakti point.',
      },
    ],
    question:
      'Why take about 40 days when Apollo reached the Moon in about 3? Compare the Δv of a direct transfer with step-by-step orbit raising.',
    site: {
      body: 'moon',
      lat: -69.373,
      lon: 32.32,
      name: 'Statio Shiv Shakti (IAU, 2024)',
    },
    sources: [
      {
        title: 'ISRO – Chandrayaan-3 landing brochure',
        url: 'https://www.isro.gov.in/NSPD2024/assets/pdf/CH3%20Landing%20Brochure-Pagewise.pdf',
      },
      {
        title: 'USGS/IAU Gazetteer – Statio Shiv Shakti',
        url: 'https://planetarynames.wr.usgs.gov/Feature/16272',
      },
    ],
  },
  {
    id: 'apollo-11',
    name: 'Apollo 11',
    agency: 'NASA',
    vehicle: 'Saturn V',
    target: 'Moon (Sea of Tranquility)',
    kind: 'lunar',
    summary:
      'The first crewed Moon landing. Neil Armstrong and Buzz Aldrin landed while Michael Collins stayed in lunar orbit.',
    events: [
      {
        date: '1969-07-16T13:32:00Z',
        label: 'Launch from Kennedy Space Center',
      },
      {
        date: '1969-07-16T16:22:00Z',
        label: 'Trans-lunar injection',
        detail: 'One burn of the S-IVB stage, about 3.1 km/s.',
      },
      { date: '1969-07-19T17:21:00Z', label: 'Lunar orbit insertion' },
      {
        date: '1969-07-20T20:17:40Z',
        label: 'Eagle lands at Tranquility Base',
      },
      { date: '1969-07-24T16:50:35Z', label: 'Splashdown in the Pacific' },
    ],
    question:
      'How much of the Saturn V’s mass was fuel? Use the rocket equation to see why it had to be so big.',
    site: { body: 'moon', lat: 0.674, lon: 23.473, name: 'Tranquility Base' },
    sources: [
      {
        title: 'NASA – Apollo 11',
        url: 'https://www.nasa.gov/mission/apollo-11/',
      },
    ],
  },
  {
    id: 'mangalyaan',
    name: 'Mars Orbiter Mission (Mangalyaan)',
    agency: 'ISRO',
    vehicle: 'PSLV-C25',
    target: 'Mars orbit',
    kind: 'interplanetary',
    from: 'earth',
    to: 'mars',
    summary:
      'India’s first interplanetary mission, and the first to reach Mars orbit on the first attempt. A small launcher meant the spacecraft raised its Earth orbit in several burns before leaving for Mars.',
    events: [
      { date: '2013-11-05T09:08:00Z', label: 'Launch from Sriharikota' },
      {
        date: '2013-12-01T00:00:00Z',
        label: 'Trans-Mars injection',
        detail: 'Leaves Earth’s sphere of influence a few days later.',
      },
      {
        date: '2014-09-24T01:47:32Z',
        label: 'Mars orbit insertion',
        detail: 'First attempt; India became the fourth to reach Mars orbit.',
      },
    ],
    question:
      'Its cruise took about 298 days. A Hohmann transfer takes about 259. Why do real missions differ, and when is the next window?',
    sources: [
      {
        title: 'ISRO – Mars Orbiter Mission',
        url: 'https://www.isro.gov.in/Mars%20Orbiter%20Mission.html',
      },
      {
        title: 'NASA – Mars Orbiter Mission',
        url: 'https://science.nasa.gov/mission/mom/',
      },
    ],
  },
  {
    id: 'perseverance',
    name: 'Mars 2020 Perseverance',
    agency: 'NASA',
    vehicle: 'Atlas V 541',
    target: 'Jezero Crater, Mars',
    kind: 'interplanetary',
    from: 'earth',
    to: 'mars',
    summary:
      'A rover collecting rock samples in an ancient river delta, with the Ingenuity helicopter on board.',
    events: [
      { date: '2020-07-30T11:50:00Z', label: 'Launch from Cape Canaveral' },
      {
        date: '2021-02-18T20:55:00Z',
        label: 'Landing in Jezero Crater',
        detail: '“Seven minutes of terror” from atmosphere to surface.',
      },
      {
        date: '2021-04-19T00:00:00Z',
        label: 'Ingenuity’s first powered flight on another planet',
      },
    ],
    question:
      'Mars’ air is about 1% as dense as Earth’s. How does that change parachutes and a helicopter’s rotor speed?',
    site: {
      body: 'mars',
      lat: 18.4447,
      lon: 77.4508,
      name: 'Octavia E. Butler Landing',
    },
    sources: [
      {
        title: 'NASA – Mars 2020',
        url: 'https://science.nasa.gov/mission/mars-2020-perseverance/',
      },
    ],
  },
  {
    id: 'voyager-1',
    name: 'Voyager 1',
    agency: 'NASA / JPL',
    vehicle: 'Titan IIIE–Centaur',
    target: 'Jupiter, Saturn, interstellar space',
    kind: 'flyby',
    summary:
      'Used gravity assists at Jupiter and Saturn to gain enough speed to leave the Solar System. The most distant human-made object.',
    events: [
      { date: '1977-09-05T12:56:00Z', label: 'Launch from Cape Canaveral' },
      { date: '1979-03-05T00:00:00Z', label: 'Closest approach to Jupiter' },
      {
        date: '1980-11-12T00:00:00Z',
        label: 'Closest approach to Saturn',
        detail: 'Also a close pass of Titan.',
      },
      { date: '1990-02-14T00:00:00Z', label: '“Pale Blue Dot” photo of Earth' },
      {
        date: '2012-08-25T00:00:00Z',
        label: 'Crosses the heliopause into interstellar space',
      },
    ],
    question:
      'How can flying past a planet speed you up without using fuel? Try the gravity-assist experiment in the Gravity lab.',
    sources: [
      {
        title: 'NASA JPL – Voyager',
        url: 'https://science.nasa.gov/mission/voyager/',
      },
    ],
  },
  {
    id: 'jwst',
    name: 'James Webb Space Telescope',
    agency: 'NASA / ESA / CSA',
    vehicle: 'Ariane 5 ECA',
    target: 'Sun–Earth L2',
    kind: 'lagrange',
    summary:
      'An infrared observatory parked around the second Sun–Earth Lagrange point, about 1.5 million km beyond Earth, where its sunshield can block the Sun, Earth and Moon at once.',
    events: [
      { date: '2021-12-25T12:20:00Z', label: 'Launch from Kourou' },
      { date: '2022-01-08T00:00:00Z', label: 'Mirror fully deployed' },
      { date: '2022-01-24T19:05:00Z', label: 'Arrives in orbit around L2' },
      { date: '2022-07-12T00:00:00Z', label: 'First science images released' },
    ],
    question:
      'Why does a telescope 1% farther from the Sun than Earth still take exactly one year to orbit? Find L2 yourself.',
    sources: [
      { title: 'NASA – Webb', url: 'https://science.nasa.gov/mission/webb/' },
      {
        title: 'ESA – Webb has arrived at L2',
        url: 'https://www.esa.int/Science_Exploration/Space_Science/Webb/Webb_has_arrived_at_L2',
      },
    ],
  },
];
