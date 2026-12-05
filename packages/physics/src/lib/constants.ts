/**
 * Physical constants in SI units.
 * Values: CODATA 2018 and IAU 2015 nominal values unless stated.
 */
export const G = 6.6743e-11; // m^3 kg^-1 s^-2
export const C = 299_792_458; // m/s (exact)
export const G0 = 9.80665; // standard gravity, m/s^2 (exact)

export const AU = 1.495978707e11; // m (exact, IAU 2012)
export const LIGHT_YEAR = 9.4607304725808e15; // m
export const PARSEC = 3.085677581491367e16; // m
export const KPC = 1e3 * PARSEC;

export const DAY = 86_400; // s
export const YEAR = 365.25 * DAY; // Julian year, s

export const M_SUN = 1.98847e30; // kg
export const R_SUN = 6.957e8; // m (IAU nominal)
export const L_SUN = 3.828e26; // W (IAU nominal)
export const M_EARTH = 5.9722e24; // kg
export const R_EARTH = 6.3781e6; // m equatorial (IAU nominal)
export const GM_EARTH = 3.986004418e14; // m^3/s^2
export const GM_SUN = 1.32712440018e20; // m^3/s^2

export const ELECTRON_MASS = 9.1093837015e-31; // kg
export const PROTON_MASS = 1.67262192369e-27; // kg
export const ELEMENTARY_CHARGE = 1.602176634e-19; // C (exact)
export const EV = ELEMENTARY_CHARGE; // J
export const MEV = 1e6 * EV;

/** Energy released by one kilogram of TNT (convention), J. */
export const TNT_J_PER_KG = 4.184e6;
/** One kiloton of TNT, J. */
export const KILOTON_J = 4.184e12;

/** G in galactic units: kpc (km/s)^2 / M_sun. */
export const G_GAL = 4.30091e-6;
