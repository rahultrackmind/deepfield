export interface NavItem {
  path: string;
  label: string;
  short: string;
  icon: string;
  blurb: string;
}

/** Icons are inline SVG path data (24×24, stroke). */
export const NAV: NavItem[] = [
  {
    path: '/explore',
    label: 'Explore',
    short: 'Explore',
    icon: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm4 5-2.5 5.5L8 16l2.5-5.5L16 8Z',
    blurb:
      'Fly from the Milky Way to the surface of real planets, with real maps and the real night sky.',
  },
  {
    path: '/gravity',
    label: 'Gravity lab',
    short: 'Gravity',
    icon: 'M12 3v10m0 0-4-4m4 4 4-4M5 17c2 2.5 4.3 4 7 4s5-1.5 7-4',
    blurb:
      'Weigh yourself on other worlds, run N-body experiments, and fall towards a black hole.',
  },
  {
    path: '/dark-matter',
    label: 'Dark matter lab',
    short: 'Dark matter',
    icon: 'M12 12m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0M4 12c0-4 3.6-7 8-7M20 12c0 4-3.6 7-8 7M7 5.5C4.5 7 3 9.4 3 12M17 18.5c2.5-1.5 4-3.9 4-6.5',
    blurb:
      'See why galaxies spin too fast, switch dark matter off, and bend light with gravity.',
  },
  {
    path: '/antimatter',
    label: 'Antimatter lab',
    short: 'Antimatter',
    icon: 'M7 7l10 10M17 7 7 17M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0-18 0',
    blurb:
      'Annihilate matter, make particle pairs from light, and track them in a magnetic field.',
  },
  {
    path: '/missions',
    label: 'Missions',
    short: 'Missions',
    icon: 'M5 19c1-4 3-7 7-11l4-4 4 0 0 4-4 4c-4 4-7 6-11 7Zm4-4-3-3m9-3a1 1 0 1 0 0-.01',
    blurb:
      'Replay Chandrayaan-3, Apollo 11, Mangalyaan, Voyager and Webb, and plan your own transfer.',
  },
];
