import { GalaxyModel } from './dark-matter';

/**
 * A simple Milky Way mass model (Hernquist bulge + exponential disc + NFW halo)
 * with parameters in the range of published models (e.g. Bovy 2015 MWPotential2014,
 * McMillan 2017). Tuned so the total curve follows Eilers et al. 2019 within ~10%.
 * Teaching model, not a fit.
 */
export const MILKY_WAY_MODEL: GalaxyModel = {
  name: 'Milky Way',
  bulge: { M: 1.0e10, a: 0.6 },
  disk: { M: 5.0e10, Rd: 2.6 },
  gas: { M: 1.0e10, Rd: 5.0 },
  halo: { m200: 1.0e12, c: 10 },
  rMax: 30,
};

/**
 * An illustrative gas-rich dwarf galaxy: little visible mass, so dark matter
 * dominates almost everywhere (as seen in galaxies like DDO 154).
 */
export const DWARF_MODEL: GalaxyModel = {
  name: 'Gas-rich dwarf (illustrative)',
  disk: { M: 3e7, Rd: 0.7 },
  gas: { M: 3e8, Rd: 1.8 },
  halo: { m200: 3e10, c: 9 },
  rMax: 8,
};

/** An illustrative massive spiral, similar in scale to Andromeda (M31). */
export const LARGE_SPIRAL_MODEL: GalaxyModel = {
  name: 'Large spiral (M31-like, illustrative)',
  bulge: { M: 3.0e10, a: 1.0 },
  disk: { M: 7.0e10, Rd: 5.5 },
  gas: { M: 6e9, Rd: 9 },
  halo: { m200: 1.3e12, c: 12 },
  rMax: 40,
};

export const GALAXY_PRESETS = [
  MILKY_WAY_MODEL,
  LARGE_SPIRAL_MODEL,
  DWARF_MODEL,
];
